// Pan both views in normalized picture coordinates. A and B can have different
// source dimensions but the comparison uses the display aspect ratio of A.
window.CutFenceInspector = function (canvases, zoom, recenter) {
  'use strict';
  const { width, height } = canvases[0];
  let sources, box, fitW, fitH, x, y, factor, drag;
  function paint() {
    if (!sources) return;
    const w = fitW * factor,
      h = fitH * factor;
    // Keep the viewport inside the image. An axis with letterboxing stays centered.
    const bound = (v, size, extent) => {
      const margin = Math.min(0.5, size / (2 * extent));
      return Math.min(1 - margin, Math.max(margin, v));
    };
    x = bound(x, width, w);
    y = bound(y, height, h);
    for (const [i, canvas] of canvases.entries()) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, width, height);
      ctx.imageSmoothingQuality = 'high';
      // A paused video is used directly to preserve details above the preview grid.
      ctx.drawImage(sources[i], width / 2 - x * w, height / 2 - y * h, w, h);
      canvas.classList.toggle('pannable', factor > 1);
    }
  }
  function center() {
    if (!sources) return;
    drag = null;
    x = box.x + box.w / 2;
    y = box.y + box.h / 2;
    const fitted = Math.min(width / (box.w * fitW), height / (box.h * fitH));
    factor = zoom.value === 'auto' ? Math.max(1, Math.min(2.25, fitted * 0.62)) : +zoom.value;
    paint();
  }
  zoom.onchange = center;
  recenter.onclick = () => {
    zoom.value = 'auto';
    center();
  };
  for (const canvas of canvases) {
    canvas.onpointerdown = (e) => {
      if (!sources || drag || e.button !== 0 || factor <= 1) return;
      canvas.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, px: e.clientX, py: e.clientY, x, y };
    };
    canvas.onpointermove = (e) => {
      if (drag?.id !== e.pointerId) return;
      const rect = canvas.getBoundingClientRect();
      x = drag.x - ((e.clientX - drag.px) * width) / (rect.width * fitW * factor);
      y = drag.y - ((e.clientY - drag.py) * height) / (rect.height * fitH * factor);
      paint();
    };
    canvas.onlostpointercapture = (e) => {
      if (drag?.id === e.pointerId) drag = null;
    };
    canvas.onkeydown = (e) => {
      if (!sources || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
      e.preventDefault();
      if (e.key === 'ArrowLeft') x -= 0.1 / factor;
      if (e.key === 'ArrowRight') x += 0.1 / factor;
      if (e.key === 'ArrowUp') y -= 0.1 / factor;
      if (e.key === 'ArrowDown') y += 0.1 / factor;
      paint();
    };
  }
  return {
    set(frames, target, meta) {
      sources = frames;
      box = target;
      const fit = Math.min(width / meta.width, height / meta.height);
      fitW = fit * meta.width;
      fitH = fit * meta.height;
      zoom.value = 'auto';
      center();
    },
    clear() {
      sources = drag = null;
      for (const c of canvases) c.getContext('2d').clearRect(0, 0, width, height);
    },
  };
};

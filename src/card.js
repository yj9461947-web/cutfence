// Draw a portable review card from the current video frames and scan data.
// A card deliberately omits file names and includes the two visible images.
window.CutFenceCard = function (views, sample, report, en) {
  const canvas = document.createElement('canvas');
  const c = canvas.getContext('2d');
  const mint = '#80ebc2',
    coral = '#ff776a',
    white = '#f2f3f5',
    soft = '#bbc1cd';
  const frameWidth = 750;
  const h = Math.min(1000, Math.round((frameWidth * views[0].height) / views[0].width));
  const b = Math.round((h * views[0].width) / views[0].height);
  const pad = 38,
    gap = 24,
    top = 146,
    bottom = top + h;
  const width = (canvas.width = (Math.max(560, b) + pad) * 2 + gap);
  const height = (canvas.height = bottom + 143);
  const frame = (width - 2 * pad - gap) / 2;
  const text = (s, x, y, size, color, bold = false, right = false) => {
    c.fillStyle = color;
    c.textAlign = right ? 'right' : 'left';
    c.font = (bold ? 'bold ' : '') + size + 'px Arial, "Microsoft YaHei", sans-serif';
    c.fillText(s, x, y);
  };
  c.fillStyle = '#15171c';
  c.fillRect(0, 0, width, height);
  text('CutFence', pad, 62, 42, mint, true);
  text(en ? 'Video review' : '视频改动检查', pad + 226, 60, 28, white);
  text(CutFence.clock(sample.t), width - pad, 60, 32, white, true, true);
  text(en ? 'A    Original' : 'A    原版', pad, 120, 24, soft, true);
  text(en ? 'B    Revision' : 'B    修改版', pad + frame + gap, 120, 24, soft, true);
  const label = (en ? 'Outside change   ' : '框外变化   ') + sample.percent.toFixed(3) + '%';
  text(label, width - pad, 120, 24, sample.flagged ? coral : soft, true, true);
  function border(r, left, allowed) {
    c.save();
    c.strokeStyle = allowed ? mint : coral;
    c.lineWidth = 4;
    c.shadowColor = '#13181d';
    c.shadowBlur = 3;
    if (allowed) c.setLineDash([10, 5]);
    c.strokeRect(left + r.x * b, top + r.y * h, r.w * b, r.h * h);
    c.restore();
  }
  views.forEach((view, i) => {
    const x = pad + i * (frame + gap) + (frame - b) / 2;
    c.drawImage(view, x, top, b, h);
    for (const r of report.rules.regions) if (CutFence.active(r, sample.t)) border(r, x, true);
    if (i && sample.flagged) for (const b of sample.boxes) border(b, x, false);
  });
  const scale = (width - 2 * pad) / report.grid.duration;
  const y = bottom + 62;
  const peak = report.samples.reduce((m, s) => Math.max(m, s.percent), 0.01);
  for (const s of report.samples) {
    const width = scale * Math.min(1 / report.rules.sampleHz, report.grid.duration - s.t);
    c.fillStyle = s.flagged ? coral : s.ignored ? '#468c78' : '#555963';
    const hh = s.flagged ? 10 + 24 * Math.sqrt(s.percent / peak) : 5;
    c.fillRect(pad + scale * s.t, y - hh, Math.max(1, width - (width > 7 ? 2 : 0)), hh);
  }
  c.fillStyle = white;
  c.fillRect(pad + scale * sample.t - 2, y - 42, 4, 49);
  text(en ? 'Allowed edit' : '允许改动', pad, y + 48, 23, mint, true);
  text(en ? 'Review' : '需复核', pad + 182, y + 48, 23, coral, true);
  const stats =
    report.rules.sampleHz +
    ' Hz   /   ' +
    report.total +
    (en ? ' samples' : ' 个采样点') +
    '   /   ' +
    report.spans.length +
    (en ? ' flagged intervals' : ' 段需复核');
  text(stats, width - pad, y + 48, 22, soft, false, true);
  return canvas;
};

/* Shared browser / Node engine. Keep I/O and presentation out of this module. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CutFence = factory();
})(globalThis, function () {
  'use strict';
  const defaults = Object.freeze({
    version: 2,
    sampleHz: 4,
    maxEdge: 384,
    delta: 36,
    minPercent: 0.2,
    minCluster: 1,
    offsetMs: 0,
    audio: false,
    regions: Object.freeze([]),
  });
  const limit = 100000;
  function check(value, name, min, max, integer = false) {
    if (!Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value)))
      throw new Error(name + ' ∉ [' + min + ', ' + max + ']' + (integer ? ' (integer)' : ''));
    return value;
  }
  function allowedKeys(obj, keys, name) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj))
      throw new Error(name + ' must be an object');
    for (const key of Object.keys(obj))
      if (!keys.includes(key)) throw new Error('Unknown ' + name + ' field: ' + key);
  }
  function rules(input = {}) {
    allowedKeys(input, Object.keys(defaults), 'rule');
    const cfg = { ...defaults, ...input };
    check(cfg.version, 'version', 1, 2, true);
    cfg.version = 2;
    check(cfg.sampleHz, 'sampleHz', 1, 60, true);
    check(cfg.maxEdge, 'maxEdge', 64, 1280, true);
    check(cfg.delta, 'delta', 1, 255, true);
    check(cfg.minPercent, 'minPercent', 0.001, 100);
    check(cfg.minCluster, 'minCluster', 1, 1280 * 1280, true);
    check(cfg.offsetMs, 'offsetMs', -86400000, 86400000, true);
    if (typeof cfg.audio !== 'boolean') throw new Error('audio must be boolean');
    if (!Array.isArray(cfg.regions) || cfg.regions.length > 32)
      throw new Error('Expected 0–32 regions');
    cfg.regions = cfg.regions.map((r, i) => {
      allowedKeys(r, ['x', 'y', 'w', 'h', 'start', 'end', 'requiredPixels'], 'region ' + (i + 1));
      for (const key of ['x', 'y', 'w', 'h']) check(r[key], key, 0, 1);
      if (!r.w || !r.h || r.x + r.w > 1.00000001 || r.y + r.h > 1.00000001)
        throw new Error('Invalid rectangle #' + (i + 1));
      const { x, y, w, h, start = 0, end = null, requiredPixels = 0 } = r;
      check(start, 'start', 0, 86400);
      if (end !== null && check(end, 'end', 0, 86400) <= start) throw new Error('end ≤ start');
      check(requiredPixels, 'requiredPixels', 0, 1280 * 1280, true);
      return { x, y, w, h, start, end, requiredPixels };
    });
    return cfg;
  }
  function size(width, height, edge) {
    const k = Math.min(1, edge / Math.max(width, height));
    return [Math.max(1, Math.round(width * k)), Math.max(1, Math.round(height * k))];
  }
  function count(duration, hz) {
    return Math.max(1, Math.ceil(duration * hz - 1e-7));
  }
  function active(r, t) {
    return t >= r.start && (r.end === null || t < r.end);
  }
  function bounds(width, height, r) {
    return [
      Math.ceil(r.x * width - 0.5),
      Math.ceil(r.y * height - 0.5),
      Math.ceil((r.x + r.w) * width - 0.5),
      Math.ceil((r.y + r.h) * height - 0.5),
    ];
  }
  function maskFor(width, height, regions, t) {
    const mask = new Uint8Array(width * height);
    for (const r of regions) {
      if (!active(r, t)) continue;
      const [x, y, u, v] = bounds(width, height, r);
      for (let j = y; j < v; j++) mask.fill(1, j * width + x, j * width + u);
    }
    return mask;
  }
  function normalized(x, y, right, bottom, w, h) {
    return { x: x / w, y: y / h, w: (right + 1 - x) / w, h: (bottom + 1 - y) / h };
  }
  // One byte per sampled pixel. 1 = allowed, 2 = outside change, 3 = allowed change.
  // An iterative flood fill avoids recursion on full-screen transitions.
  function patches(mask, width, height, minimum, overlay) {
    let changed = 0,
      totalPatches = 0,
      left = width,
      top = height,
      right = -1,
      bottom = -1;
    const boxes = [];
    let queue;
    for (let i = 0; i < mask.length; i++) {
      if (mask[i] !== 2) continue;
      if (!queue) queue = new Uint32Array(mask.length);
      let begin = 0,
        end = 1,
        x0 = width,
        y0 = height,
        x1 = -1,
        y1 = -1;
      queue[0] = i;
      mask[i] = 4;
      while (begin < end) {
        const p = queue[begin++],
          x = p % width,
          y = Math.floor(p / width);
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
        const first = Math.max(0, x - 1),
          last = Math.min(width - 1, x + 1);
        for (let row = Math.max(0, y - 1); row <= Math.min(height - 1, y + 1); row++) {
          for (let n = row * width + first; n <= row * width + last; n++) {
            if (mask[n] === 2) {
              mask[n] = 4;
              queue[end++] = n;
            }
          }
        }
      }
      if (end < minimum) continue;
      if (overlay)
        for (let k = 0; k < end; k++) {
          const j = queue[k] * 4;
          overlay[j] = 255;
          overlay[j + 1] = 68;
          overlay[j + 2] = 62;
          overlay[j + 3] = 188;
        }
      totalPatches++;
      changed += end;
      left = Math.min(left, x0);
      top = Math.min(top, y0);
      right = Math.max(right, x1);
      bottom = Math.max(bottom, y1);
      if (boxes.length < 12 || end > boxes[11].pixels) {
        boxes.push({ ...normalized(x0, y0, x1, y1, width, height), pixels: end });
        boxes.sort((a, b) => b.pixels - a.pixels);
        if (boxes.length > 12) boxes.pop();
      }
    }
    return {
      changed,
      totalPatches,
      boxes,
      box: changed ? normalized(left, top, right, bottom, width, height) : null,
    };
  }
  function diff(a, b, width, height, cfg, t, overlay) {
    const pixels = width * height;
    if (a.length !== pixels * 4 || b.length !== a.length || (overlay && overlay.length !== a.length))
      throw new Error('Wrong RGBA buffer size');
    const mask = maskFor(width, height, cfg.regions, t);
    let rawChanged = 0,
      ignored = 0,
      protectedPixels = 0;
    if (overlay) overlay.fill(0);
    for (let p = 0, j = 0; p < pixels; p++, j += 4) {
      if (!mask[p]) protectedPixels++;
      const delta = Math.max(
        Math.abs(a[j] - b[j]),
        Math.abs(a[j + 1] - b[j + 1]),
        Math.abs(a[j + 2] - b[j + 2]),
      );
      if (delta < cfg.delta) continue;
      if (mask[p]) {
        ignored++;
        mask[p] = 3;
        if (overlay) {
          overlay[j] = 66;
          overlay[j + 1] = 250;
          overlay[j + 2] = 192;
          overlay[j + 3] = 188;
        }
      } else {
        rawChanged++;
        mask[p] = 2;
      }
    }
    // Measure inside each region separately. Overlapping regions can both be satisfied.
    const hits = cfg.regions.map((r) => {
      if (!active(r, t)) return null;
      const [x, y, u, v] = bounds(width, height, r);
      if (x === u || y === v) return null;
      let value = 0;
      if (ignored)
        for (let j = y; j < v; j++)
          for (let k = j * width + x; k < j * width + u; k++) if (mask[k] === 3) value++;
      return value;
    });
    const result = patches(mask, width, height, cfg.minCluster, overlay);
    const percent = (100 * result.changed) / pixels;
    return {
      t,
      rawChanged,
      ignored,
      protectedPixels,
      percent,
      hits,
      ...result,
      flagged: percent >= cfg.minPercent,
    };
  }
  function summarize(samples, duration, cfg, times = null) {
    if (!samples.length || samples.length !== (times ? times.length : count(duration, cfg.sampleHz)))
      throw new Error('Incomplete sample set');
    const spans = [];
    let span = null,
      unprotected = 0,
      allowedSamples = 0,
      flagged = 0;
    const coverage = cfg.regions.map((r, i) => ({
      region: i + 1,
      samples: 0,
      peakPixels: 0,
      peak: null,
      requiredPixels: r.requiredPixels,
    }));
    samples.forEach((s, i) => {
      const expected = times ? times[i] : i / cfg.sampleHz;
      if (
        !Number.isFinite(s.t) ||
        s.t < 0 ||
        s.t >= duration ||
        Math.abs(s.t - expected) > 1e-6 ||
        (i && s.t <= samples[i - 1].t)
      )
        throw new Error('Sample time mismatch');
      if (!s.protectedPixels) unprotected++;
      if (s.ignored) allowedSamples++;
      coverage.forEach((c, j) => {
        const n = s.hits[j];
        if (n === null) return;
        c.samples++;
        if (n > c.peakPixels || c.peak === null) {
          c.peakPixels = n;
          c.peak = s.t;
        }
      });
      if (!s.flagged) {
        span = null;
        return;
      }
      flagged++;
      if (!span) {
        span = { start: s.t, end: s.t, peak: s.t, peakPercent: -1 };
        spans.push(span);
      }
      span.end = i + 1 < samples.length ? samples[i + 1].t : duration;
      if (s.percent > span.peakPercent) {
        span.peak = s.t;
        span.peakPercent = s.percent;
        span.box = s.box;
        span.boxes = s.boxes;
        span.totalPatches = s.totalPatches;
      }
    });
    for (const c of coverage)
      c.status = !c.samples ? 'inactive' : c.peakPixels < c.requiredPixels ? 'missing' : 'ok';
    return { spans, flagged, unprotected, allowedSamples, total: samples.length, coverage };
  }
  function plan(a, b, cfg) {
    for (const m of [a, b]) {
      check(m.width, 'width', 1, 100000, true);
      check(m.height, 'height', 1, 100000, true);
      check(m.duration, 'duration', 1e-6, 86400);
    }
    const trimA = Math.max(0, -cfg.offsetMs / 1000),
      trimB = Math.max(0, cfg.offsetMs / 1000);
    const duration = Math.min(a.duration - trimA, b.duration - trimB);
    if (duration < 1e-6) throw new Error('No overlapping video at this offset');
    const [width, height] = size(a.width, a.height, cfg.maxEdge);
    const warnings = [];
    if (a.width !== b.width || a.height !== b.height) warnings.push('dimensions');
    if (Math.abs(a.duration - b.duration) > 0.001) warnings.push('duration');
    if (cfg.offsetMs) warnings.push('offset');
    if (cfg.minCluster > width * height) warnings.push('clusterTooLarge');
    const total = count(duration, cfg.sampleHz);
    if (total > limit) throw new Error('Too many samples. Trim the files or reduce sampleHz.');
    return { width, height, trimA, trimB, duration, warnings, total, mode: 'sampled' };
  }
  function report(a, b, cfg, samples, engine, options = {}) {
    const times = options.times || null,
      grid = plan(a, b, times ? { ...cfg, sampleHz: 1 } : cfg);
    if (times) {
      grid.mode = 'every-frame';
      grid.total = times.length;
    }
    const summary = summarize(samples, grid.duration, cfg, times);
    if (summary.unprotected) grid.warnings.push('unprotected');
    if (summary.coverage.some((c) => c.status === 'inactive')) grid.warnings.push('inactive');
    if (summary.coverage.some((c) => c.status === 'missing')) grid.warnings.push('missing');
    const audio = options.audio || {
      mode: cfg.audio ? 'unavailable' : 'off',
      spans: [],
      warnings: cfg.audio ? ['unavailable'] : [],
    };
    if (audio.warnings.length || audio.spans.length) grid.warnings.push('audio');
    return {
      format: 'cutfence/2',
      engine,
      baseline: a,
      revision: b,
      rules: cfg,
      grid,
      audio,
      status: summary.flagged || grid.warnings.length ? 'review' : 'clear',
      ...summary,
      samples,
    };
  }
  function clock(t) {
    const ms = Math.round(t * 1000);
    const pad = (n, k = 2) => String(n).padStart(k, '0');
    return (
      pad(Math.floor(ms / 60000)) + ':' + pad(Math.floor(ms / 1000) % 60) + '.' + pad(ms % 1000, 3)
    );
  }
  return { defaults, limit, rules, size, count, active, maskFor, diff, summarize, plan, report, clock };
});

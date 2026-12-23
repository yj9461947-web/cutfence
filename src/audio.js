// RMS envelope comparison. All times refer to the overlap after trimming.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CutFenceAudio = factory();
})(globalThis, function () {
  'use strict';
  const rate = 16000,
    block = 1600,
    limit = 600;
  function levels(pcm, trim, duration) {
    const start = Math.round(trim * rate);
    const stop = Math.min(pcm.length, start + Math.round(duration * rate));
    const data = [];
    for (let i = start; i < stop; i += block) {
      const end = Math.min(stop, i + block);
      let sum = 0;
      for (let n = i; n < end; n++) sum += pcm[n] * pcm[n];
      if (!Number.isFinite(sum)) throw new Error('Invalid PCM samples');
      data.push(10 * Math.log10(Math.max(1e-10, sum / (end - i))));
    }
    return { data, duration: Math.max(0, stop - start) / rate };
  }
  function compare(a, b, duration) {
    const warnings = [],
      spans = [];
    if (!a.data.length || !b.data.length) warnings.push('noSamples');
    if (Math.abs(a.duration - b.duration) > 0.05 || Math.min(a.duration, b.duration) < duration - 0.15)
      warnings.push('coverage');
    let span;
    const windows = Math.min(a.data.length, b.data.length);
    for (let i = 0; i < windows; i++) {
      const x = a.data[i],
        y = b.data[i],
        d = Math.abs(y - x);
      if (Math.max(x, y) < -48 || d < 8) {
        span = null;
        continue;
      }
      const kind = x > y ? 'quieter' : 'louder';
      if (!span || span.kind !== kind) {
        span = { start: i / 10, end: 0, peak: i / 10, deltaDb: 0, kind };
        spans.push(span);
      }
      span.end = Math.min((i + 1) / 10, duration, a.duration, b.duration);
      if (d > span.deltaDb) {
        span.peak = i / 10;
        span.deltaDb = d;
        span.aDb = x;
        span.bDb = y;
      }
    }
    return { mode: 'levels', windows, warnings, spans };
  }
  async function browser(files, grid) {
    const fail = (key) => ({ mode: 'unavailable', spans: [], warnings: [key] });
    if (files.some((file) => !file)) return fail('noTrack');
    if (
      grid.duration + Math.max(grid.trimA, grid.trimB) > limit ||
      files.some((file) => file.size > 96 * 1024 * 1024)
    )
      return fail('tooLong');
    const data = [];
    for (const [i, file] of files.entries()) {
      try {
        const ctx = new OfflineAudioContext(1, rate, rate);
        const audio = await ctx.decodeAudioData(await file.arrayBuffer());
        const pcm = new Float32Array(audio.length);
        for (let ch = 0; ch < audio.numberOfChannels; ch++) {
          const source = audio.getChannelData(ch);
          for (let k = 0; k < pcm.length; k++) pcm[k] += source[k] / audio.numberOfChannels;
        }
        data.push(levels(pcm, i ? grid.trimB : grid.trimA, grid.duration));
      } catch {
        return fail(i ? 'unreadableB' : 'unreadableA');
      }
    }
    return compare(data[0], data[1], grid.duration);
  }
  return { rate, block, limit, levels, compare, browser };
});

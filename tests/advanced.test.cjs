'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const cf = require('../src/core.js');
const audio = require('../src/audio.js');
const render = require('../src/report.js');
const meta = { name: 'clip.mov', width: 12, height: 8, duration: 1 };
const a = new Uint8Array(12 * 8 * 4);
const rect = { x: 0, y: 0, w: 0.5, h: 1, requiredPixels: 2 };
function sample(indices = [], options = {}, t = 0) {
  const b = a.slice();
  for (const p of indices) b[p * 4 + 2] = 150;
  const cfg = cf.rules({ sampleHz: 1, ...options });
  return cf.diff(a, b, 12, 8, cfg, t);
}
function report(indices = [], options = {}, extra = {}) {
  const cfg = cf.rules({ sampleHz: 1, ...options });
  return cf.report(meta, meta, cfg, [sample(indices, cfg)], 'test', extra);
}

test('compatible v1 rules acquire safe v2 defaults', () => {
  const cfg = cf.rules({ version: 1, regions: [{ x: 0.2, y: 0.1, w: 0.1, h: 0.1 }] });
  assert.equal(cfg.version, 2);
  assert.equal(cfg.offsetMs, 0);
  assert.equal(cfg.regions[0].requiredPixels, 0);
  assert.equal(cfg.audio, false);
});
test('invalid requirements and settings fail before pixel processing', () => {
  for (const cfg of [
    { audio: 'false' },
    { offsetMs: 0.1 },
    { minCluster: 0 },
    { sampleHz: 61 },
    { regions: [{ ...rect, requiredPixels: -1 }] },
    { regions: [{ ...rect, requiredPixels: 1.5 }] },
  ])
    assert.throws(() => cf.rules(cfg));
});
test('a required edit missing inside the allowed area cannot clear', () => {
  const r = report([0], { regions: [rect] });
  assert.equal(r.flagged, 0);
  assert.equal(r.coverage[0].peakPixels, 1);
  assert.equal(r.coverage[0].status, 'missing');
  assert.equal(r.status, 'review');
});
test('overlap can satisfy two requirements without double-counting masked pixels', () => {
  const r = report([0, 1], { regions: [rect, rect] });
  assert.equal(r.status, 'clear');
  assert.equal(r.samples[0].ignored, 2);
  assert.deepEqual(
    r.coverage.map((c) => c.peakPixels),
    [2, 2],
  );
});
test('a region between sample points has no coverage', () => {
  const r = report([], { regions: [{ ...rect, start: 0.01, end: 0.15 }] });
  assert.equal(r.coverage[0].status, 'inactive');
  assert.deepEqual(r.grid.warnings, ['inactive']);
});
test('an area smaller than the detection grid is not silently accepted', () => {
  assert.equal(report([], { regions: [{ ...rect, w: 0.001 }] }).status, 'review');
});
test('separate patches retain distinct boxes and a backwards compatible union', () => {
  const s = sample([0, 1, 12, 94, 95]);
  assert.equal(s.totalPatches, 2);
  assert.deepEqual(
    s.boxes.map((b) => b.pixels),
    [3, 2],
  );
  assert.equal(s.box.w, 1);
  assert.equal(s.boxes[0].w, 2 / 12);
});
test('8-way connectivity accepts diagonal pixels, excludes isolated noise', () => {
  const s = sample([0, 13, 26, 95], { minCluster: 3 });
  assert.equal(s.changed, 3);
  assert.equal(s.rawChanged, 4);
  assert.equal(s.totalPatches, 1);
  assert.equal(report([0, 5, 95], { minCluster: 2 }).status, 'clear');
});
test('a mask splits a patch and hides only its own changes', () => {
  const s = sample([0, 1, 2, 3, 4], { regions: [{ x: 2 / 12, y: 0, w: 1 / 12, h: 1 }] });
  assert.deepEqual([s.ignored, s.changed, s.totalPatches], [1, 4, 2]);
});
test('bound box count without losing the total area', () => {
  const points = [];
  for (let y = 0; y < 8; y += 2) for (let x = 0; x < 12; x += 2) points.push(y * 12 + x);
  const s = sample(points);
  assert.equal(s.totalPatches, 24);
  assert.equal(s.boxes.length, 12);
  assert.equal(s.changed, 24);
});
test('offset direction and overlap are explicit', () => {
  for (const d of [-200, 200]) {
    const p = cf.plan(meta, meta, cf.rules({ offsetMs: d }));
    assert.equal(p.duration, 0.8);
    assert.equal(p.trimB - p.trimA, d / 1000);
    assert.ok(p.warnings.includes('offset'));
  }
  assert.throws(() => cf.plan(meta, meta, cf.rules({ offsetMs: 1000 })), /overlapping/);
});
test('native frame spans use actual non-uniform timestamps', () => {
  const times = [0, 0.03, 0.12, 0.125, 0.4];
  const samples = times.map((t, i) => sample(i === 2 ? [1, 2] : [], {}, t));
  const r = cf.report(meta, meta, cf.rules(), samples, 'test', { times });
  assert.equal(r.grid.mode, 'every-frame');
  assert.equal(r.spans[0].start, 0.12);
  assert.equal(r.spans[0].end, 0.125);
});
test('RMS windows keep changes in both directions separate', () => {
  const v = audio.compare(
    { duration: 0.3, data: [-20, -20, -45] },
    { duration: 0.3, data: [-28, -30, -20] },
    0.3,
  );
  assert.deepEqual(
    v.spans.map((s) => [s.kind, s.start, s.end]),
    [
      ['quieter', 0, 0.2],
      ['louder', 0.2, 0.3],
    ],
  );
});
test('near-silence is ignored and invalid samples are rejected', () => {
  assert.equal(
    audio.compare({ duration: 0.1, data: [-82] }, { duration: 0.1, data: [-58] }, 0.1).spans.length,
    0,
  );
  assert.throws(() => audio.levels([NaN], 0, 1));
  assert.equal(audio.levels(new Float32Array(audio.rate), 0.2, 0.4).data.length, 4);
});
test('audio-only issues and unavailable audio both require review', () => {
  const r = report(
    [],
    { audio: true },
    {
      audio: {
        mode: 'levels',
        warnings: [],
        spans: [{ start: 0, end: 0.2, deltaDb: 9, kind: 'quieter' }],
      },
    },
  );
  assert.equal(r.status, 'review');
  assert.equal(r.spans.length, 0);
  assert.equal(report([], { audio: true }).status, 'review');
});
test('review HTML escapes names, notes and refuses non-JPEG embeds', () => {
  const r = report([0, 1]);
  r.baseline = { ...meta, name: 'a<img src=x>' };
  r.spans[0].review = { decision: 'fix', note: '</blockquote><script>boo</script>' };
  const html = render.html(r, true, ['data:text/html,unsafe']);
  assert.ok(!html.includes('<script>'));
  assert.ok(!html.includes('<img'));
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /&lt;img/);
});
test('agent brief excludes approved intervals and source names', () => {
  const r = report([0, 1]);
  r.spans[0].review = { decision: 'keep', note: 'Leave this icon' };
  assert.doesNotMatch(render.markdown(r, true), /Leave this icon|clip\.mov/);
  assert.match(render.markdown(r, true, true), /Leave this icon/);
});

test('SRT maps visual decisions back to B, skipping Keep without renumbering issue IDs', () => {
  const r = report([0, 1]);
  const peak = r.spans[0];
  const times = (start, end, decision, note) => ({
    ...peak,
    start,
    end,
    review: { decision, note },
  });
  r.grid.trimB = 0.2;
  r.spans = [
    times(0, 0.1, 'keep', 'Do not include me'),
    times(0.25, 1.5, 'fix', '修正左上角的价格'),
    { ...peak, start: 3599.7999, end: 3600.205 },
  ];
  const expected = [
    '1',
    '00:00:00,450 --> 00:00:01,700',
    '#02 · 需修复 · 左上',
    '修正左上角的价格',
    '',
    '2',
    '01:00:00,000 --> 01:00:00,405',
    '#03 · 待判断 · 左上',
    '',
    '',
  ].join('\r\n');
  assert.equal(render.srt(r), expected);
  assert.match(require('..').srt(r, true), /#03 · Pending · top left/);
  assert.equal(r.spans.length, 3);
});

test('a negative offset trims A only, even for a sub-millisecond visual interval', () => {
  const r = report([95], { offsetMs: -200 });
  r.spans[0].end = 0.0002;
  assert.match(
    render.srt(r, true),
    /00:00:00,000 --> 00:00:00,001\r\n#01 · Pending · bottom right/,
  );
});

test('SRT uses one plain note line, with no injected cues, tags or formatting commands', () => {
  const r = report([0, 1]);
  r.spans[0].review = {
    decision: 'fix',
    note: 'one\r\n\r\n2\n00:00:00,001 --> 00:00:01,000\u2028<i>text</i> {\\b1}\\N\u202E🚀',
  };
  const s = render.srt(r, true);
  assert.equal(s.split('-->').length, 2);
  assert.equal(s.trim().split('\r\n').length, 4);
  assert.doesNotMatch(s, /[<{}\\\u2028\u202E]|clip\.mov/);
  assert.match(s, /text.*🚀/);
});
test('no open visual findings produces no subtitle data, even with warnings', () => {
  const r = report([0]);
  r.spans[0].review = { decision: 'keep', note: 'OK' };
  assert.equal(render.srt(r), '');
  assert.equal(render.srt(report([], { audio: true })), '');
});

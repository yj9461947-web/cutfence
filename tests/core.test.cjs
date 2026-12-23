'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const cf = require('../src/core.js');

const cfg = cf.rules({ sampleHz: 2, delta: 20, minPercent: 25 });
const left = { x: 0, y: 0, w: 0.5, h: 1, start: 1, end: 2 };
const base = new Uint8Array(16);
function difference(changes, rule = cfg, t = 0, heat) {
  const frame = base.slice();
  for (const [idx, value] of changes) frame[idx] = value;
  return cf.diff(base, frame, 2, 2, rule, t, heat);
}
const meta = { name: 'clip', width: 1920, height: 1080, duration: 2 };

test('keep aspect ratio for portrait and landscape, never upscale', () => {
  assert.deepEqual(cf.size(1920, 1080, 384), [384, 216]);
  assert.deepEqual(cf.size(720, 1280, 384), [216, 384]);
  assert.deepEqual(cf.size(80, 45, 384), [80, 45]);
});
test('thresholds include equality, ignore alpha and do not cancel color changes', () => {
  assert.equal(
    difference([
      [1, 19],
      [3, 255],
    ]).changed,
    0,
  );
  const diff = difference([[2, 20]]);
  assert.equal(diff.percent, 25);
  assert.equal(diff.flagged, true);
  assert.deepEqual(diff.box, { x: 0, y: 0, w: 0.5, h: 0.5 });
});
test('region enables at start and expires at end', () => {
  const rule = cf.rules({ ...cfg, regions: [left] });
  assert.equal(difference([[0, 90]], rule, 0.999).flagged, true);
  assert.equal(difference([[0, 90]], rule, 1).flagged, false);
  assert.equal(difference([[0, 90]], rule, 2).flagged, true);
});
test('overlapping masks count only once, area uses the whole frame', () => {
  const rule = cf.rules({ ...cfg, regions: [left, left, { ...left, w: 1, h: 0.5 }] });
  const heat = new Uint8Array(16);
  const diff = difference(
    [
      [0, 100],
      [4, 100],
      [8, 100],
      [12, 100],
    ],
    rule,
    1,
    heat,
  );
  assert.equal(diff.changed, 1);
  assert.equal(diff.ignored, 3);
  assert.equal(diff.protectedPixels, 1);
  assert.equal(diff.percent, 25);
  assert.deepEqual(diff.box, { x: 0.5, y: 0.5, w: 0.5, h: 0.5 });
  assert.notDeepEqual(heat.slice(0, 4), heat.slice(12));
});
test('centers on edges belong to the rectangle on the right', () => {
  const { regions } = cf.rules({ regions: [{ x: 0.25, y: 0.25, w: 0.5, h: 0.5 }] });
  assert.deepEqual([...cf.maskFor(2, 2, regions, 0)], [1, 0, 0, 0]);
});
test('disjoint differences produce a single inclusive bounding box', () => {
  assert.deepEqual(
    difference([
      [1, 80],
      [14, 96],
    ]).box,
    { x: 0, y: 0, w: 1, h: 1 },
  );
});
test('consecutive flags form spans and the peak carries its own box', () => {
  const frames = [
    [[0, 25]],
    [
      [4, 45],
      [12, 46],
    ],
    [],
    [[2, 50]],
  ];
  const list = frames.map((d, i) => difference(d, cfg, i / 2));
  const result = cf.summarize(list, 1.65, cfg);
  assert.equal(result.flagged, 3);
  assert.deepEqual(
    result.spans.map((s) => [s.start, s.end, s.peak]),
    [
      [0, 1, 0.5],
      [1.5, 1.65, 1.5],
    ],
  );
  assert.deepEqual(result.spans[0].box, { x: 0.5, y: 0, w: 0.5, h: 1 });
});
test('partial sample intervals, floating-point jitter and timestamp carry', () => {
  assert.equal(cf.count(1.00000000001, 4), 4);
  assert.equal(cf.count(1.01, 4), 5);
  assert.equal(cf.count(0.02, 4), 1);
  assert.equal(cf.clock(59.9999), '01:00.000');
  assert.equal(cf.clock(3770.201), '62:50.201');
});
test('reject missing frames, mismatched buffers and shuffled samples', () => {
  assert.throws(() => cf.summarize([], 1, cfg), /Incomplete/);
  assert.throws(() => cf.summarize([{ t: 1 }], 0.5, cfg), /time mismatch/);
  assert.throws(() => cf.diff(base, base, 4, 4, cfg, 0), /RGBA/);
});
test('an unprotected sample cannot silently clear the review', () => {
  const rule = cf.rules({ ...cfg, regions: [{ x: 0, y: 0, w: 1, h: 1 }] });
  const clip = { ...meta, duration: 0.5 };
  const res = cf.report(clip, clip, rule, [difference([], rule, 0)], 'test');
  assert.deepEqual(res.grid.warnings, ['unprotected']);
  assert.equal(res.status, 'review');
});
test('metadata mismatches compare only overlap and require review', () => {
  const res = cf.report(meta, { ...meta, width: 1600, duration: 0.25 }, cfg, [difference([])], 'test');
  assert.deepEqual(res.grid.warnings, ['dimensions', 'duration']);
  assert.equal(res.grid.duration, 0.25);
  assert.equal(res.status, 'review');
});
test('do not accept misspelled rules or out-of-bounds regions', () => {
  for (const rule of [
    { sampleHz: 1.5 },
    { sampleHz: 0 },
    { maxEdge: 8000 },
    { delta: 0 },
    { minPercent: NaN },
    { version: 3 },
    { regons: [] },
    { regions: null },
    { regions: [null] },
    { regions: Array(33).fill(left) },
    { regions: [{ ...left, start: 2 }] },
    { regions: [{ ...left, x: 0.51 }] },
    { regions: [{ ...left, h: 0 }] },
    { regions: [{ ...left, until: 3 }] },
  ])
    assert.throws(() => cf.rules(rule));
});
test('fixture rules round trip and do not mutate the caller', () => {
  const example = require('../examples/rules.json');
  const parsed = cf.rules(example);
  assert.deepEqual(parsed, example);
  parsed.regions[0].start = 3;
  assert.equal(example.regions[0].start, 1);
});

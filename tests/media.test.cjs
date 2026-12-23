const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path');
const { spawnSync } = require('node:child_process');
const { compareFiles } = require('../src/media.cjs');
const fixtures = require('./fixtures.cjs');
const haveTools = ['ffmpeg', 'ffprobe'].every((name) => spawnSync(name, ['-version']).status === 0);
const video = (name, fn) =>
  test(name, { skip: haveTools ? false : 'FFmpeg and ffprobe required', timeout: 90000 }, fn);
let dir;
const file = (name) => path.join(dir, name + '.mkv');
const compare = (name, opts) => compareFiles(file('original'), file(name), opts);
before(() => {
  if (!haveTools) return;
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cutfence review '));
  fixtures(dir);
});
after(() => {
  if (dir) fs.rmSync(dir, { recursive: true, force: true });
});
video('a 40 ms change missed at 4 Hz is located by native mode', async () => {
  assert.equal((await compare('glitch')).flagged, 0);
  const r = await compare('glitch', { everyFrame: true });
  assert.equal(r.total, 75);
  assert.equal(r.flagged, 1);
  assert.deepEqual([r.spans[0].start, r.spans[0].end], [0.12, 0.16]);
});
video('a removed audio track is flagged even in metadata mode', async () => {
  const r = await compare('lost');
  assert.equal(r.status, 'review');
  assert.ok(r.audio.warnings.includes('trackCount'));
});
video('a silent second produces a level change without a visual change', async () => {
  const r = await compare('quiet', { rules: { audio: true } });
  assert.equal(r.flagged, 0);
  assert.equal(r.audio.spans.length, 1);
  assert.deepEqual([r.audio.spans[0].start, r.audio.spans[0].end], [1, 2]);
});
video('unchanged audio with video changes and two distinct patch locations', async () => {
  const r = await compare('two', { rules: { audio: true } });
  assert.equal(r.audio.spans.length, 0);
  assert.equal(r.spans[0].boxes.length, 2);
});
video('trim and align without declaring unexamined content clear', async () => {
  const r = await compare('delayed', { rules: { offsetMs: 200, audio: true } });
  assert.equal(r.flagged, 0);
  assert.equal(r.status, 'review');
  assert.equal(r.audio.spans.length, 0);
  const reversed = await compareFiles(file('delayed'), file('original'), { rules: { offsetMs: -200 } });
  assert.equal(reversed.flagged, 0);
});
video('native mode refuses to pair different presentation timestamps', async () => {
  await assert.rejects(compare('vfr', { everyFrame: true }), /timelines differ/);
  await assert.rejects(
    compare('delayed', { everyFrame: true, rules: { offsetMs: 200 } }),
    /zero offset/,
  );
});
video('matching VFR files compare every available frame', async () => {
  const r = await compareFiles(file('vfr'), file('vfr'), { everyFrame: true });
  assert.equal(r.total, 74);
  assert.equal(r.status, 'clear');
  assert.equal(r.samples[1].t, 0.08);
});
video('batch results keep going after one input error and fail closed', () => {
  const jobs = [
    { original: 'missing', revision: 'lost.mkv' },
    { original: 'original.mkv', revision: 'lost.mkv' },
    { original: 'original.mkv', revision: 'original.mkv' },
  ];
  const list = path.join(dir, 'jobs.json');
  fs.writeFileSync(list, JSON.stringify(jobs));
  const p = spawnSync(
    process.execPath,
    [path.join(__dirname, '../bin/cutfence.cjs'), '--batch', list, '--json'],
    { encoding: 'utf8' },
  );
  assert.equal(p.status, 2, p.stderr);
  const result = JSON.parse(p.stdout);
  assert.deepEqual(
    result.jobs.map((s) => s.status),
    ['error', 'review', 'clear'],
  );
});

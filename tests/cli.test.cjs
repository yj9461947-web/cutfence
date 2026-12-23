'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');

const ffmpeg = ['ffmpeg', 'ffprobe'].every((name) => spawnSync(name, ['-version']).status === 0);
const needsVideo = {
  skip: ffmpeg ? false : 'Install FFmpeg and ffprobe to run the media integration tests.',
};
const base = 'examples/baseline.webm';
const rev = 'examples/revision.webm';
const rules = ['--rules', 'examples/rules.json'];
const cli = (...args) =>
  spawnSync(process.execPath, ['bin/cutfence.cjs', ...args], {
    cwd: path.join(__dirname, '..'),
    encoding: 'utf8',
    timeout: 60000,
  });

test('bad arguments are distinct from a finding', () => {
  assert.equal(cli('--bad-option').status, 2);
  assert.equal(cli(base, rev, '--rules', 'package.json').status, 2);
  assert.equal(cli('missing.webm', base).status, 2);
});
test('same-file control clears with all 32 samples', needsVideo, () => {
  const p = cli(base, base, '--json');
  assert.equal(p.status, 0, p.stderr);
  const r = JSON.parse(p.stdout);
  assert.equal(r.samples.length, 32);
  assert.equal(r.flagged, 0);
  assert.equal(r.status, 'clear');
  assert.equal(r.baseline.name, 'baseline.webm');
});
test('real encoded clips isolate exactly two off-brief changes', needsVideo, () => {
  const p = cli(base, rev, ...rules, '--json');
  assert.equal(p.status, 1, p.stderr);
  const r = JSON.parse(p.stdout);
  assert.equal(r.flagged, 10);
  assert.equal(r.status, 'review');
  assert.deepEqual(
    r.spans.map((s) => [s.start, s.end]),
    [
      [2, 3.5],
      [5.5, 6.5],
    ],
  );
  assert.equal(r.samples.find((s) => s.t === 1.5).changed, 0);
  assert.ok(r.samples.find((s) => s.t === 1.5).ignored > 0);
});
test('non-video input cannot return success or a partial report', needsVideo, () => {
  const p = cli('package.json', base, '--json');
  assert.equal(p.status, 2, p.stderr);
  assert.equal(p.stdout, '');
});

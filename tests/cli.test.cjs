'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');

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

test('sample subtitle tracks stay aligned and contain two reviewed edits in each language', () => {
  for (const suffix of ['', '.zh-CN']) {
    const track = fs.readFileSync(
      path.join(__dirname, '../examples/review' + suffix + '.srt'),
      'utf8',
    );
    assert.deepEqual(
      track.split(/\r?\n/).filter((line) => line.includes('-->')),
      ['00:00:02,000 --> 00:00:03,500', '00:00:05,500 --> 00:00:06,500'],
    );
    assert.match(track, suffix ? /#02 · 需修复 · 左侧/ : /#02 · Fix · left/);
    assert.match(track, /Soliel.*Soleil/);
  }
});
test('subtitle export is a single-pair format', () => {
  for (const args of [['--json'], ['--markdown'], ['--batch', 'examples/batch.json']]) {
    const p = cli('--srt', ...args);
    assert.equal(p.status, 2);
    assert.equal(p.stdout, '');
    assert.match(p.stderr, /format|manifest/);
  }
});
test(
  'SRT round-trips through ffprobe with exact revision times and no diagnostic text',
  needsVideo,
  () => {
    const p = cli(base, rev, ...rules, '--srt');
    assert.equal(p.status, 1, p.stderr);
    // Node itself can write warnings to stderr, independently of the CLI.
    assert.doesNotMatch(p.stderr, /^CutFence:/m);
    assert.equal(
      p.stdout,
      '1\r\n00:00:02,000 --> 00:00:03,500\r\n#01 · Pending · right\r\n\r\n' +
        '2\r\n00:00:05,500 --> 00:00:06,500\r\n#02 · Pending · left\r\n\r\n',
    );
    const read = spawnSync(
      'ffprobe',
      [
        '-v',
        'error',
        '-f',
        'srt',
        '-i',
        'pipe:0',
        '-show_entries',
        'packet=pts_time,duration_time',
        '-of',
        'json',
      ],
      { input: p.stdout, encoding: 'utf8' },
    );
    assert.equal(read.status, 0, read.stderr);
    assert.deepEqual(
      JSON.parse(read.stdout).packets.map((x) => [+x.pts_time, +x.duration_time]),
      [
        [2, 1.5],
        [5.5, 1],
      ],
    );
    const clean = cli(base, base, '--srt');
    assert.equal(clean.status, 0);
    assert.equal(clean.stdout, '');
    const warning = cli(base, base, '--srt', '--audio');
    assert.equal(warning.status, 1);
    assert.equal(warning.stdout, '');
    assert.match(warning.stderr, /check audio/);
  },
);

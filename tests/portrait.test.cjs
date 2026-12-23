'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path');
const { compareFiles } = require('..');
const encoders = spawnSync('ffmpeg', ['-hide_banner', '-encoders'], { encoding: 'utf8' }).stdout || '';
const ready =
  encoders.includes('libx264') &&
  encoders.includes(' aac ') &&
  spawnSync('ffprobe', ['-version']).status === 0;
const media = { skip: ready ? false : 'FFmpeg with libx264, AAC and ffprobe required' };
test('9:16 MP4 with a Chinese name isolates a subtitle change at 30 fps', media, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cutfence 短片 '));
  const file = (name) => path.join(dir, name + '.mp4');
  const encode = (...args) =>
    execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-n', ...args], { timeout: 45000 });
  try {
    const a = file('竖屏 原片'),
      b = file('修订');
    encode(
      '-f',
      'lavfi',
      '-i',
      'testsrc2=size=360x640:rate=30:duration=2',
      '-f',
      'lavfi',
      '-i',
      'sine=f=1000:d=2:r=48000',
      '-c:v',
      'libx264',
      '-threads',
      '2',
      '-crf',
      '16',
      '-preset',
      'fast',
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'aac',
      a,
    );
    encode(
      '-i',
      a,
      '-vf',
      "drawbox=x=30:y=550:w=290:h=50:t=fill:color=black:enable='between(t,0.5,1.5)'",
      '-c:v',
      'libx264',
      '-crf',
      '16',
      '-preset',
      'fast',
      '-c:a',
      'copy',
      '-threads',
      '2',
      b,
    );
    const ref = await compareFiles(a, b, { everyFrame: true, rules: { audio: true } });
    assert.equal(ref.total, 60);
    assert.equal(ref.flagged, 31);
    assert.equal(ref.audio.spans.length, 0);
    const allow = await compareFiles(a, b, {
      everyFrame: true,
      rules: { audio: true, regions: [{ x: 0, y: 0.8, w: 1, h: 0.2, requiredPixels: 300 }] },
    });
    assert.equal(allow.flagged, 0);
    assert.equal(allow.status, 'clear');
    assert.equal(allow.coverage[0].status, 'ok');
    const c = file('旋转');
    const help = spawnSync('ffmpeg', ['-hide_banner', '-h', 'full'], {
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
    }).stdout;
    if (help?.includes('-display_rotation'))
      encode('-display_rotation:v:0', '90', '-i', a, '-c', 'copy', c);
    else encode('-i', a, '-metadata:s:v:0', 'rotate=90', '-c', 'copy', c);
    const rotated = await compareFiles(c, c);
    assert.deepEqual([rotated.baseline.width, rotated.baseline.height], [640, 360]);
    assert.equal(rotated.status, 'clear');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

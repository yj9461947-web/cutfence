'use strict';
// This adapter never interpolates input paths into shell or workflow commands.
const fs = require('node:fs');
const { compareFiles } = require('../src/media.cjs');
const { clock } = require('../src/core.js');

function flag(name, fallback = false) {
  const value = process.env['INPUT_' + name];
  if (!value) return fallback;
  if (!['true', 'false'].includes(value)) throw new Error(name + ' must be true or false');
  return value === 'true';
}
function output(key, value) {
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, key + '=' + value + '\n');
}
async function main() {
  const { INPUT_ORIGINAL: a, INPUT_REVISION: b, INPUT_RULES: file } = process.env;
  if (!a || !b) throw new Error('Supply both original and revision');
  const rules = file ? JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')) : {};
  if (flag('AUDIO')) rules.audio = true;
  const fail = flag('FAIL_ON_REVIEW', true);
  const r = await compareFiles(a, b, { rules, everyFrame: flag('EVERY_FRAME') });
  output('status', r.status);
  output('intervals', r.spans.length);
  output('audio_intervals', r.audio.spans.length);
  output('flagged_samples', r.flagged);
  const summary = [
    '## CutFence · ' + r.status.toUpperCase(),
    '',
    r.flagged +
      ' of ' +
      r.total +
      ' visual samples flagged · ' +
      r.spans.length +
      ' visual intervals · ' +
      r.audio.spans.length +
      ' audio intervals.',
    '',
    'Mode ' + r.grid.mode + ' · ' + r.grid.width + ' × ' + r.grid.height + ' · audio ' + r.audio.mode,
    '',
    ...r.grid.warnings.map((w) => '- Check ' + w),
    ...r.audio.warnings.map((w) => '- Audio ' + w),
    ...r.coverage
      .filter((c) => c.status !== 'ok')
      .map((c) => '- Region ' + c.region + ' · ' + c.status),
    ...r.spans
      .slice(0, 25)
      .map(
        (s) =>
          '- ' +
          clock(s.start) +
          ' – ' +
          clock(s.end) +
          ' · ' +
          s.peakPercent.toFixed(3) +
          '% at ' +
          clock(s.peak),
      ),
    ...r.audio.spans
      .slice(0, 25)
      .map(
        (s) =>
          '- ' +
          clock(s.start) +
          ' – ' +
          clock(s.end) +
          ' · ' +
          s.kind +
          ' by ' +
          s.deltaDb.toFixed(1) +
          ' dB',
      ),
    '',
    'Showing up to 25 intervals per stream. Source paths and frames are omitted.',
    '',
  ].join('\n');
  console.log(summary);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
  if (fail && r.status === 'review') process.exitCode = 1;
}
main().catch((err) => {
  output('status', 'error');
  console.error(
    'CutFence error · ' +
      String(err.message)
        .replace(/[\r\n]+/g, ' ')
        .slice(0, 400),
  );
  process.exitCode = 2;
});

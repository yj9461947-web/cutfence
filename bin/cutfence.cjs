#!/usr/bin/env node
'use strict';
const path = require('node:path');
const fs = require('node:fs');
const { parseArgs } = require('node:util');
const { compareFiles } = require('../src/media.cjs');
const { clock } = require('../src/core.js');
const { markdown, srt } = require('../src/report.js');
const version = require('../package.json').version;
const help = [
  'CutFence ' + version + '  ·  Compare two local video renders',
  '',
  '  cutfence A B [--rules file.json] [--audio] [--every-frame] [--offset-ms=200]',
  '  cutfence --batch manifest.json [--audio] [--every-frame]',
  '',
  '  --audio           Also compare 100 ms RMS levels on the first audio track',
  '  --every-frame     Require matching frame timelines and compare every frame',
  '  --offset-ms=N     Trim N ms from B, negative values trim A (sampled only)',
  '  --json            Structured report on stdout',
  '  --markdown        Readable review brief on stdout',
  '  --srt             Visual findings on the revision timeline as UTF-8 SubRip',
  '  --version         Print version',
  '  --help            Show this help',
  '',
  'Exit 0 = clear, 1 = review, 2 = input or execution error.',
].join('\n');

function read(file) {
  if (!fs.statSync(file).isFile() || fs.statSync(file).size > 1048576)
    throw new Error('Expected JSON file up to 1 MiB');
  return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
}
function optionsFor(values, rulesFile) {
  const rules = rulesFile ? read(rulesFile) : {};
  if (values.audio) rules.audio = true;
  if (values['offset-ms'] !== undefined) {
    if (!/^-?\d+$/.test(values['offset-ms'])) throw new Error('Expected integer --offset-ms');
    rules.offsetMs = Number(values['offset-ms']);
  }
  return { rules, everyFrame: values['every-frame'] };
}
function lines(report) {
  const { grid, audio } = report;
  const detail = [
    'CutFence | ' +
      report.status.toUpperCase() +
      ' | ' +
      grid.mode +
      ' | ' +
      report.flagged +
      '/' +
      report.total +
      ' flagged',
    ...grid.warnings.map((code) => 'Check: ' + code),
    ...report.coverage
      .filter((c) => c.status !== 'ok')
      .map((c) => 'Area ' + c.region + ' ' + c.status + ' (' + c.peakPixels + ' pixels)'),
    ...report.spans.map(
      (s) =>
        clock(s.start) +
        ' – ' +
        clock(s.end) +
        '   peak ' +
        s.peakPercent.toFixed(3) +
        '% at ' +
        clock(s.peak),
    ),
    'Audio: ' + audio.mode,
    ...audio.warnings.map((code) => 'Audio: ' + code),
    ...audio.spans.map(
      (s) =>
        clock(s.start) +
        ' – ' +
        clock(s.end) +
        '   ' +
        s.kind +
        ' by up to ' +
        s.deltaDb.toFixed(1) +
        ' dB',
    ),
  ];
  return detail.join('\n');
}
async function batch(file, values) {
  const manifest = read(file);
  if (!Array.isArray(manifest) || !manifest.length || manifest.length > 100)
    throw new Error('Expected 1–100 batch jobs');
  const dir = path.dirname(path.resolve(file)),
    jobs = [];
  for (const [index, item] of manifest.entries()) {
    try {
      if (
        !item ||
        typeof item !== 'object' ||
        Object.keys(item).some((k) => !['original', 'revision', 'rules'].includes(k))
      )
        throw new Error('Expected original, revision and optional rules');
      for (const key of ['original', 'revision', 'rules']) {
        if (key === 'rules' && !(key in item)) continue;
        if (typeof item[key] !== 'string' || !item[key]) throw new Error('Invalid ' + key);
      }
      const opts = optionsFor(values, item.rules ? path.resolve(dir, item.rules) : null);
      const r = await compareFiles(
        path.resolve(dir, item.original),
        path.resolve(dir, item.revision),
        opts,
      );
      const { samples, ...summary } = r;
      jobs.push({ index: index + 1, ...summary });
    } catch (err) {
      jobs.push({ index: index + 1, status: 'error', error: err.message.slice(0, 600) });
    }
  }
  const code = jobs.some((j) => j.status === 'error')
    ? 2
    : jobs.some((j) => j.status === 'review')
      ? 1
      : 0;
  const out = { format: 'cutfence-batch/1', status: ['clear', 'review', 'error'][code], jobs };
  if (values.json) console.log(JSON.stringify(out, null, 2));
  else
    for (const job of jobs) {
      console.log('Job ' + job.index);
      console.log(job.status === 'error' ? 'Error: ' + job.error : lines(job));
    }
  return code;
}

async function main() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      help: { type: 'boolean', short: 'h' },
      version: { type: 'boolean', short: 'v' },
      rules: { type: 'string' },
      batch: { type: 'string' },
      'offset-ms': { type: 'string' },
      audio: { type: 'boolean' },
      'every-frame': { type: 'boolean' },
      json: { type: 'boolean' },
      markdown: { type: 'boolean' },
      srt: { type: 'boolean' },
    },
  });
  if (values.help || values.version) {
    console.log(values.help ? help : version);
    return 0;
  }
  if ([values.json, values.markdown, values.srt].filter(Boolean).length > 1)
    throw new Error('Choose a single output format');
  if (values.batch !== undefined) {
    if (positionals.length || values.rules !== undefined || values.markdown || values.srt)
      throw new Error('Pass file paths and rules in the manifest. Use --json for batch output.');
    return batch(values.batch, values);
  }
  if (positionals.length !== 2 || values.rules === '') throw new Error(help);
  const r = await compareFiles(...positionals, optionsFor(values, values.rules));
  if (values.srt) {
    // A blank visual track can still require review for audio or coverage.
    process.stdout.write(srt(r, true));
    for (const reason of r.grid.warnings) console.error('CutFence: check ' + reason);
  } else {
    console.log(
      values.json
        ? JSON.stringify(r, null, 2)
        : values.markdown
          ? markdown(r, true, true)
          : lines(r),
    );
  }
  return r.status === 'clear' ? 0 : 1;
}
main()
  .then((code) => {
    process.exitCode = code;
  })
  .catch((e) => {
    console.error('CutFence: ' + e.message);
    process.exitCode = 2;
  });

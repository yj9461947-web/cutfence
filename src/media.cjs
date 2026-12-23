'use strict';
const { spawn, execFileSync } = require('node:child_process');
const { statSync } = require('node:fs');
const path = require('node:path');
const api = require('./core.js');
const audio = require('./audio.js');
const mediaOptions = [
  '-v',
  'error',
  '-protocol_whitelist',
  'file',
  '-format_whitelist',
  'mov,matroska,avi,flv,mpegts,mpeg,ogg,asf',
];
function probe(file) {
  if (!statSync(file).isFile()) throw new Error('Expected a regular file');
  const args = [
    ...mediaOptions,
    '-show_entries',
    'stream=codec_type,width,height,duration,start_time,channels:stream_disposition=attached_pic:stream_side_data=rotation:format=duration',
    '-of',
    'json',
    file,
  ];
  const data = JSON.parse(execFileSync('ffprobe', args, { encoding: 'utf8', timeout: 30000 }));
  const stream = data.streams.find((s) => s.codec_type === 'video' && !s.disposition?.attached_pic);
  const tracks = data.streams.filter((s) => s.codec_type === 'audio');
  if (!stream) throw new Error('Missing video stream in ' + path.basename(file));
  const rotation = stream.side_data_list?.find((s) => s.rotation !== undefined)?.rotation || 0;
  const rotated = Math.abs(rotation) % 180 === 90;
  const duration = Number(stream.duration) || Number(data.format.duration);
  return {
    name: path.basename(file),
    audioTracks: tracks.length,
    channels: tracks[0]?.channels || 0,
    audioStart: tracks.length
      ? Number(tracks[0].start_time || 0) - Number(stream.start_time || 0)
      : null,
    width: rotated ? stream.height : stream.width,
    height: rotated ? stream.width : stream.height,
    duration,
  };
}

// Keep one complete frame per input in memory. Never substitute the last
// frame for a failed decode. Incomplete comparisons must not report "clear".
async function* frames(file, grid, hz, trim, everyFrame) {
  const { width, height, total } = grid;
  const filter = [
    ...(everyFrame
      ? []
      : [
          'setpts=PTS-STARTPTS-' + trim + '/TB',
          'fps=fps=' + hz + ':start_time=0:round=up:eof_action=pass',
        ]),
    'scale=' + width + ':' + height + ':flags=area',
    'format=rgba',
  ].join(',');
  const proc = spawn(
    'ffmpeg',
    [
      '-nostdin',
      ...mediaOptions,
      '-xerror',
      '-threads',
      '2',
      '-i',
      file,
      '-map',
      '0:V:0',
      '-vf',
      filter,
      '-filter_threads',
      '1',
      ...(everyFrame ? ['-fps_mode', 'passthrough'] : ['-frames:v', String(total)]),
      '-c:v',
      'rawvideo',
      '-threads',
      '1',
      '-f',
      'rawvideo',
      'pipe:1',
    ],
    { stdio: ['ignore', 'pipe', 'pipe'] },
  );
  let errors = '';
  proc.stderr.setEncoding('utf8');
  proc.stderr.on('data', (s) => {
    errors = (errors + s).slice(-2048);
  });
  const end = new Promise((resolve) => {
    proc.once('error', (err) => resolve(err));
    proc.once('close', (code) =>
      resolve(code === 0 ? null : new Error(errors.trim() || 'ffmpeg failed')),
    );
  });
  const length = width * height * 4;
  let buf = Buffer.allocUnsafe(length),
    filled = 0,
    n = 0;
  try {
    for await (const chunk of proc.stdout) {
      let at = 0;
      while (at < chunk.length) {
        const copied = chunk.copy(buf, filled, at, at + Math.min(length - filled, chunk.length - at));
        at += copied;
        filled += copied;
        if (filled === length) {
          n++;
          yield buf;
          buf = Buffer.allocUnsafe(length);
          filled = 0;
        }
      }
    }
    const error = await end;
    if (error) throw error;
    if (n !== total || filled)
      throw new Error('Incomplete decode for ' + path.basename(file) + ' (' + n + '/' + total + ')');
  } finally {
    if (proc.exitCode === null) proc.kill();
  }
}

function timestamps(file) {
  const args = [
    ...mediaOptions,
    '-select_streams',
    'V:0',
    '-show_entries',
    'frame=best_effort_timestamp_time',
    '-of',
    'json',
    file,
  ];
  const { frames } = JSON.parse(
    execFileSync('ffprobe', args, { encoding: 'utf8', timeout: 180000, maxBuffer: 48 * 1024 * 1024 }),
  );
  if (!frames?.length || frames.length > api.limit) throw new Error('Invalid or excessive frame count');
  const pts = frames.map((f) => Number(f.best_effort_timestamp_time));
  if (pts.some((v, i) => !Number.isFinite(v) || (i && v <= pts[i - 1])))
    throw new Error('Missing or nonmonotonic timestamps');
  return pts.map((v) => Math.round((v - pts[0]) * 1e6) / 1e6);
}
function nativeGrid(files, grid) {
  if (grid.trimA || grid.trimB) throw new Error('--every-frame requires zero offset');
  const [a, b] = files.map(timestamps);
  if (
    a.length !== b.length ||
    a.some((v, i) => Math.abs(v - b[i]) > 0.001001) ||
    a.at(-1) >= grid.duration
  )
    throw new Error('Frame timelines differ. Use sampled mode or align the source renders.');
  return a;
}
function checkAudio(files, info, grid, requested) {
  const warnings = [];
  if (info[0].audioTracks !== info[1].audioTracks) warnings.push('trackCount');
  if (info[0].channels !== info[1].channels) warnings.push('channels');
  if (info.every((x) => x.audioTracks) && Math.abs(info[0].audioStart - info[1].audioStart) > 0.05)
    warnings.push('startTime');
  const unavailable = (code) => ({ mode: 'unavailable', spans: [], warnings: [...warnings, code] });
  if (!requested) return { mode: 'metadata', spans: [], warnings };
  if (info.some((x) => !x.audioTracks)) return unavailable('noTrack');
  if (grid.duration + Math.max(grid.trimA, grid.trimB) > audio.limit) return unavailable('tooLong');
  const values = files.map((file, i) => {
    const trim = i ? grid.trimB : grid.trimA;
    const args = [
      '-nostdin',
      ...mediaOptions,
      '-xerror',
      '-i',
      file,
      '-map',
      '0:a:0',
      '-t',
      String(grid.duration + trim),
      '-vn',
      '-ac',
      '1',
      '-ar',
      String(audio.rate),
      '-f',
      'f32le',
      'pipe:1',
    ];
    const bytes = execFileSync('ffmpeg', args, {
      timeout: 120000,
      maxBuffer: (audio.limit + 1) * audio.rate * 4,
    });
    if (bytes.length % 4) throw new Error('Invalid decoded audio length');
    const pcm = new Float32Array(bytes.length / 4);
    for (let n = 0; n < pcm.length; n++) pcm[n] = bytes.readFloatLE(4 * n);
    return audio.levels(pcm, trim, grid.duration);
  });
  const result = audio.compare(...values, grid.duration);
  result.warnings.push(...warnings);
  return result;
}
async function compareFiles(original, revision, options = {}) {
  options.signal?.throwIfAborted();
  const files = [original, revision].map((name) => path.resolve(name));
  const cfg = api.rules(options.rules);
  const info = files.map(probe);
  const grid = api.plan(...info, options.everyFrame ? { ...cfg, sampleHz: 1 } : cfg);
  const times = options.everyFrame ? nativeGrid(files, grid) : null;
  if (times) grid.total = times.length;
  const signal = options.signal;
  const samples = [];
  const streams = files.map((file, i) =>
    frames(file, grid, cfg.sampleHz, i ? grid.trimB : grid.trimA, !!times),
  );
  try {
    while (true) {
      signal?.throwIfAborted();
      const [a, b] = await Promise.all(streams.map((s) => s.next()));
      if (a.done || b.done) {
        if (a.done !== b.done) throw new Error('Mismatched sample count');
        break;
      }
      if (samples.length >= grid.total) throw new Error('Unexpected extra frame');
      const at = times ? times[samples.length] : samples.length / cfg.sampleHz;
      samples.push(api.diff(a.value, b.value, grid.width, grid.height, cfg, at));
    }
  } finally {
    await Promise.allSettled(streams.map((s) => s.return()));
  }
  const soundtrack = checkAudio(files, info, grid, cfg.audio);
  return api.report(...info, cfg, samples, 'ffmpeg', { times, audio: soundtrack });
}
module.exports = { compareFiles };

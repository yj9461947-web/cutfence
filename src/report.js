// Render human-facing reports from the shared JSON model. Notes and names are plain text.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./core.js'));
  else root.CutFenceReport = factory(root.CutFence);
})(globalThis, function (core) {
  'use strict';
  const { clock } = core;
  const labels = {
    duration: ['时长不同，已检查重叠时段。', 'Unequal lengths. Only the overlap was checked.'],
    dimensions: [
      '画面尺寸不同，已缩放对比。',
      'Different dimensions. B was scaled to the comparison grid.',
    ],
    offset: [
      '已调整起点，未比较首尾被截去的部分。',
      'Timeline shifted. Trimmed material was excluded.',
    ],
    unprotected: ['部分时刻整个画面都被放行。', 'Entire frame excluded at one or more times.'],
    inactive: [
      '部分区域没有覆盖任何采样像素或时间点。',
      'An area has no covered pixels or samples.',
    ],
    missing: ['指定区域未达到要求的变化量。', 'Expected change below the required pixel count.'],
    clusterTooLarge: ['噪点过滤值大于画面像素数。', 'Minimum patch size exceeds the entire grid.'],
    audio: ['请复核音频。', 'Review audio.'],
    off: ['未检查音频', 'Audio not checked'],
    metadata: ['仅音轨信息', 'Track metadata only'],
    levels: ['首条音轨的音量变化', 'First-track level changes'],
    unavailable: ['未能完成音频检查', 'Audio check unavailable'],
    noTrack: ['没有可比较的音轨', 'Missing comparable tracks'],
    trackCount: ['音轨数量不同', 'Audio track counts differ'],
    channels: ['声道数不同', 'Channel counts differ'],
    startTime: ['相对音频起点不同', 'Audio start times differ'],
    noSamples: ['没有音频采样', 'No audio samples'],
    coverage: ['音频长度或覆盖范围不同', 'Audio coverage mismatch'],
    unreadableA: ['原版音轨缺失或浏览器无法解码', 'Original audio missing or unsupported'],
    unreadableB: ['修改版音轨缺失或浏览器无法解码', 'Revision audio missing or unsupported'],
    tooLong: ['超过音频检查限制', 'Audio decoding limit exceeded'],
    quieter: ['音量降低', 'Quieter'],
    louder: ['音量升高', 'Louder'],
    pending: ['待判断', 'Pending'],
    keep: ['保留', 'Keep'],
    fix: ['需修复', 'Fix'],
    ok: ['已覆盖', 'Covered'],
  };
  const local = (key, en) => labels[key]?.[en ? 1 : 0] || key;
  const when = (s) => clock(s.start) + ' – ' + clock(s.end);
  const safe = (s) =>
    String(s)
      .replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g, ' ')
      .replace(/[\\*\x60_\[\]<>&!#|]/g, ' ');
  const escape = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m],
    );
  const coord = (b) => [b.x, b.y, b.w, b.h].map((x) => (100 * x).toFixed(2) + '%').join(', ');
  function method(r) {
    return (
      (r.grid.mode === 'every-frame' ? 'PTS' : r.rules.sampleHz + ' Hz') +
      ' · ' +
      r.grid.width +
      ' × ' +
      r.grid.height +
      ' · Δ ≥ ' +
      r.rules.delta +
      ' · ' +
      r.rules.minPercent +
      '% · ' +
      r.rules.minCluster +
      ' px'
    );
  }
  function timeline(r) {
    return 'A +' + clock(r.grid.trimA) + '  /  B +' + clock(r.grid.trimB);
  }
  function notices(r, en) {
    return [
      ...r.grid.warnings.filter((k) => k !== 'audio').map((k) => local(k, en)),
      (en ? 'Audio · ' : '音频 · ') + local(r.audio.mode, en),
      ...r.audio.warnings.map((k) => local(k, en)),
      ...r.audio.spans.map(
        (s) => when(s) + '  ' + local(s.kind, en) + '  ' + s.deltaDb.toFixed(1) + ' dB',
      ),
    ];
  }
  function area(r, c, en) {
    const x = r.rules.regions[c.region - 1];
    const status =
      c.status === 'ok' && x.requiredPixels
        ? en
          ? 'Observed'
          : '检测到变化'
        : local(c.status, en);
    return (
      '#' +
      c.region +
      ' · ' +
      clock(x.start) +
      ' – ' +
      clock(x.end ?? r.grid.duration) +
      ' · ' +
      status +
      ' · ' +
      (en ? 'peak ' : '峰值 ') +
      c.peakPixels +
      ' px' +
      (x.requiredPixels ? ' / ' + (en ? 'required ' : '至少 ') + x.requiredPixels + ' px' : '')
    );
  }
  function position(box, en = false) {
    const col = Math.min(2, Math.floor((box.x + box.w / 2) * 3));
    const row = Math.min(2, Math.floor((box.y + box.h / 2) * 3));
    const names = en
      ? [
          'top left',
          'top',
          'top right',
          'left',
          'center',
          'right',
          'bottom left',
          'bottom',
          'bottom right',
        ]
      : ['左上', '上方', '右上', '左侧', '中央', '右侧', '左下', '下方', '右下'];
    return names[row * 3 + col];
  }

  // SRT uses elapsed hours and decimal commas. Round once, before splitting the units.
  function timecode(ms) {
    const pad = (value, places = 2) => String(value).padStart(places, '0');
    return (
      pad(Math.floor(ms / 3600000)) +
      ':' +
      pad(Math.floor(ms / 60000) % 60) +
      ':' +
      pad(Math.floor(ms / 1000) % 60) +
      ',' +
      pad(ms % 1000, 3)
    );
  }

  // Flatten untrusted notes to a single plain line. Some players interpret HTML
  // or ASS overrides inside SRT, including \N escapes and {...} sequences.
  function subtitleText(note) {
    const symbols = { '<': '＜', '>': '＞', '{': '｛', '}': '｝', '\\': '＼' };
    return String(note)
      .replace(/[\s\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]+/gu, ' ')
      .replace(/[<>{}\\]/g, (s) => symbols[s])
      .trim();
  }

  // Drop the track at time zero of the untrimmed B file. Keep the review IDs
  // stable even when an approved interval is omitted from this export.
  function srt(r, en = false) {
    const cues = [];
    for (const [index, span] of r.spans.entries()) {
      const decision = span.review?.decision || 'pending';
      if (decision === 'keep') continue;
      const begin = Math.round((span.start + r.grid.trimB) * 1000);
      const end = Math.max(begin + 1, Math.round((span.end + r.grid.trimB) * 1000));
      const heading =
        '#' +
        String(index + 1).padStart(2, '0') +
        ' · ' +
        local(decision, en) +
        ' · ' +
        position(span.boxes[0] || span.box, en);
      const note = subtitleText(span.review?.note || '');
      cues.push(
        [
          cues.length + 1,
          timecode(begin) + ' --> ' + timecode(end),
          heading,
          ...(note ? [note] : []),
        ].join('\r\n') + '\r\n\r\n',
      );
    }
    return cues.join('');
  }

  function markdown(r, en = false, includeNames = false) {
    const t = (zh, eng) => (en ? eng : zh);
    const lines = [
      t('# CutFence 修改清单', '# CutFence revision brief'),
      '',
      t(
        'A 是原版，B 是修改版。先复核待判断项，只处理确认的误改，另存新版本。请保留已批准的改动。',
        'A is the original and B is the revision. Verify pending changes. Fix confirmed regressions in a new file, preserving approved edits.',
      ),
      t(
        '时间相对共同起点。坐标为距左上角的 x、y、宽、高，占全画面的百分比。',
        'Times start at the common origin. Coordinates are x, y, width, height from top left in percent of the frame.',
      ),
      timeline(r),
      '',
      method(r),
    ];
    if (includeNames)
      lines.push('', '- A  ' + safe(r.baseline.name), '- B  ' + safe(r.revision.name));
    lines.push('', t('## 允许区域', '## Allowed changes'));
    if (!r.coverage.length) lines.push(t('- 无', '- None'));
    for (const c of r.coverage)
      lines.push('- ' + area(r, c, en) + '  [' + coord(r.rules.regions[c.region - 1]) + ']');
    lines.push(
      '',
      t('## 检查范围与音轨', '## Coverage and sound'),
      ...notices(r, en).map((x) => '- ' + x),
    );
    lines.push('', t('## 画面复核', '## Visual findings'));
    const spans = r.spans.filter((s) => includeNames || s.review?.decision !== 'keep');
    for (const s of spans) {
      const label = local(s.review?.decision || 'pending', en);
      lines.push(
        '- ' + when(s) + ' · ' + label + ' · ' + s.peakPercent.toFixed(3) + '% @ ' + clock(s.peak),
      );
      lines.push(
        '  ' +
          t('主要变化区域', 'Largest patches') +
          '  ' +
          s.boxes
            .slice(0, 3)
            .map((b) => '[' + coord(b) + ']')
            .join('  '),
      );
      if (s.review?.note) lines.push('  ' + t('备注', 'Note') + '  ' + safe(s.review.note));
    }
    if (!spans.length) lines.push(t('- 没有需处理的画面标记。', '- No remaining visual flags.'));
    if (!includeNames && r.spans.length > spans.length)
      lines.push(t('已略过标为保留的变化。', 'Items marked Keep were omitted.'));
    lines.push(
      '',
      t(
        '像素变化无法确认文案和价格是否正确。请复核细节。',
        'Pixel changes cannot validate the intended text or price. Check the edit manually.',
      ),
    );
    return lines.join('\n') + '\n';
  }
  function html(r, en = false, images = []) {
    const t = (zh, eng) => (en ? eng : zh);
    const title = t('视频复核单', 'Video review');
    const rows = r.spans.map((s, i) => {
      const image = images[i];
      const picture =
        typeof image === 'string' && /^data:image\/jpeg;base64,[\w+/=]+$/.test(image)
          ? '<img alt="A / B" src="' + image + '">'
          : '';
      return (
        '<article><h2>' +
        String(i + 1).padStart(2, '0') +
        '　' +
        when(s) +
        '<b>' +
        escape(local(s.review?.decision || 'pending', en)) +
        '</b></h2><p>' +
        t('峰值 ', 'Peak ') +
        s.peakPercent.toFixed(3) +
        '% @ ' +
        clock(s.peak) +
        '　·　A ' +
        clock(s.peak + r.grid.trimA) +
        '　B ' +
        clock(s.peak + r.grid.trimB) +
        '</p>' +
        picture +
        (s.review?.note ? '<blockquote>' + escape(s.review.note) + '</blockquote>' : '') +
        '</article>'
      );
    });
    return (
      '<!doctype html><html lang="' +
      (en ? 'en' : 'zh-CN') +
      '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
      "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'\">" +
      '<title>CutFence · ' +
      title +
      '</title><style>body{margin:0 auto;max-width:940px;padding:5vw 4vw;color:#182527;background:#f4f6f6;font:16px/1.55 system-ui,sans-serif;overflow-wrap:anywhere}header{border-top:5px solid #16836b}h1{font-size:clamp(22px,4vw,35px);margin:16px 0 8px}h2{font-size:clamp(14px,2.5vw,19px);margin:0 0 6px}article,section{background:white;border:1px solid #dfe5e5;border-radius:12px;margin:18px 0;padding:18px;break-inside:avoid}b{float:right;color:#15735c}p{color:#48555a;margin:4px 0}blockquote{border-left:3px solid #227360;margin:10px 0 0;padding:4px 12px;white-space:pre-wrap}img{width:100%;margin-top:12px;border-radius:6px}small{font:14px monospace;color:#13745b}@media print{body{padding:0;background:#fff}article{padding:10px}}</style></head><body>' +
      '<header><h1>CutFence　' +
      title +
      '</h1><p>A　' +
      escape(r.baseline.name) +
      '<br>B　' +
      escape(r.revision.name) +
      '</p><small>' +
      method(r) +
      '　/　' +
      timeline(r) +
      '</small></header>' +
      '<section><h2>' +
      t('检查范围', 'Coverage') +
      '</h2><p>' +
      r.total +
      t(' 个画面，', ' images, ') +
      r.spans.length +
      t(' 段画面标记，', ' flagged intervals, ') +
      r.audio.spans.length +
      t(' 段音量变化', ' audio intervals') +
      '</p>' +
      [
        ...notices(r, en),
        ...r.coverage.map((c) => area(r, c, en) + ' · ' + coord(r.rules.regions[c.region - 1])),
      ]
        .map((x) => '<p>' + escape(x) + '</p>')
        .join('') +
      '</section>' +
      rows.join('') +
      '<p>' +
      t(
        '时间以共同起点为零。绿框允许修改，红框标出待复核变化。抽样可能遗漏短暂变化。',
        'Times start at the common origin. Green marks allowed edits, red marks changes for review. Sampling may miss short changes.',
      ) +
      '</p>' +
      (r.spans.length > images.length
        ? '<p>' +
          t('仅前 ', 'Only the first ') +
          images.length +
          t(' 段包含对比图。', ' intervals include images.') +
          '</p>'
        : '') +
      '</body></html>'
    );
  }
  return { markdown, html, srt, notices, local, area, position };
});

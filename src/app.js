(() => {
  'use strict';
  const core = window.CutFence;
  const scene = window.CutFenceScene;
  const $ = (id) => document.getElementById(id);
  const all = (query) => [...document.querySelectorAll(query)];
  const render = window.CutFenceReport;
  const paths = {
    zoom: 'M15 15l6 6 M10 17a7 7 0 1 1 0-14 7 7 0 0 1 0 14 M7 10h6 M10 7v6',
    wipe: 'M12 2v20M9 5H3v14h6m6 0h6V5h-6M6 10l-2 2 2 2m12-4 2 2-2 2',
    lock: 'M6 10h12v10H6z M8 10V7a4 4 0 0 1 8 0v3 M12 14v2',
    folder: 'M3 19V5h7l2 2h9v4H6l-3 8h16l3-8',
    download: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
    upload: 'M12 15V3m-5 5 5-5 5 5M4 15v5h16v-5',
    reset: 'M4 4v6h6M4 10a8 8 0 1 1 1 7',
    prev: 'M5 5v14M18 5 8 12l10 7z',
    next: 'M19 5v14M6 5l10 7-10 7z',
    play: 'M7 4 20 12 7 20z',
    pause: 'M6 5h4v14H6z M14 5h4v14h-4z',
    layers: 'M2 8 12 3l10 5-10 5z M2 12l10 5 10-5M2 16l10 5 10-5',
    box: 'M4 8V4h4m8 0h4v4m0 8v4h-4M8 20H4v-4M11 4h2M4 11v2M20 11v2M11 20h2',
    copy: 'M9 9h11v12H9z M15 6V3H4v12h2',
    comment: 'M4 4h16v13H9l-5 4z M8 9h8 M8 12h5',
    external: 'M10 5H4v15h15v-6 M14 4h6v6 M10 14 20 4',
    sliders: 'M4 7h5m4 0h7M4 17h8m4 0h4M9 5h4v4H9z M12 15h4v4h-4z',
    sub: 'M3 5h18v14H3z M6 12h2m3 0h7M6 15h8m2 0h2',
    scan: 'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M2 12h20',
    close: 'M6 6l12 12M18 6 6 18',
    swap: 'M5 8h15l-4-4 M19 16H4l4 4',
    arrow: 'M9 6l6 6-6 6',
    delete: 'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',
    stop: 'M5 5h14v14H5z',
  };
  const words = {
    title: ['视频改动检查', 'Visual change review'],
    private: ['仅本机处理', 'On device'],
    links: ['项目链接', 'Project links'],
    feedback: ['反馈问题', 'Report a problem'],
    experience: ['试用反馈', 'Share feedback'],
    feedbackQuestion: [
      '你想检查什么？哪一步帮了忙，或让你卡住了？',
      'What were you checking? Which step helped or got in your way?',
    ],
    feedbackPrivacy: [
      '复制后可回复邀请人，或粘贴到公开的 GitHub 议题。不会自动发送。请勿填写文件名或客户信息。换片或重置示例会清空草稿。',
      'Copy your reply to share privately or post in a public GitHub issue. Omit file names and client details. Nothing is sent automatically. Loading videos or resetting the demo clears this draft.',
    ],
    copyFeedback: ['复制反馈', 'Copy feedback'],
    githubFeedback: ['打开 GitHub 议题', 'Open GitHub issue'],
    releases: ['版本发布', 'Releases'],
    downloadOffline: ['下载单文件离线版', 'Download offline HTML'],
    inspect: ['放大复核', 'Inspect'],
    backIssue: ['上一段', 'Previous finding'],
    nextIssue: ['下一段', 'Next finding'],
    recenter: ['定位变化', 'Center change'],
    zoom: ['放大倍数', 'Zoom'],
    autoZoom: ['自动放大', 'Auto zoom'],
    entire: ['完整画面', 'Full frame'],
    panHint: [
      '拖动画面或聚焦后按方向键，同步移动两侧。',
      'Drag either image or focus it and use the arrow keys to pan both.',
    ],
    panA: ['原版细节，方向键移动', 'Original detail, use arrow keys to pan'],
    panB: ['修改版细节，方向键移动', 'Revision detail, use arrow keys to pan'],
    note: ['备注', 'Note'],
    decision: ['判断', 'Decision'],
    noteHint: ['添加给剪辑师的备注…', 'Add a note for the editor…'],
    finish: ['完成', 'Done'],
    all: ['全部', 'All'],
    filters: ['按复核意见筛选', 'Filter by decision'],
    subtitles: ['剪辑复核字幕 · SRT', 'Review subtitles · SRT'],
    export: ['导出', 'Export'],
    open: ['打开视频', 'Open videos'],
    demo: ['重置示例', 'Reset demo'],
    before: ['原版', 'Original'],
    after: ['修改版', 'Revision'],
    previous: ['上个采样点', 'Previous sample'],
    next: ['下个采样点', 'Next sample'],
    play: ['播放对比', 'Play comparison'],
    pause: ['暂停', 'Pause'],
    seek: ['跳转时间', 'Seek'],
    heat: ['差异着色', 'Heatmap'],
    draw: ['框选允许区', 'Draw allowed area'],
    done: ['退出框选', 'Stop drawing'],
    result: ['检查结果', 'Results'],
    copy: ['复制给 Codex', 'Copy for Codex'],
    rules: ['允许改动', 'Allowed changes'],
    loadRules: ['导入规则或复核', 'Load rules / review'],
    settings: ['检查设置', 'Settings'],
    sub: ['添加底部字幕区', 'Allow bottom 20%'],
    run: ['开始检查', 'Scan videos'],
    rescan: ['重新检查', 'Scan again'],
    allowed: ['允许改动的区域', 'Allowed area'],
    outside: ['需复核的变化', 'Review change'],
    caveat: [
      '浏览器按时间抽样。检查单帧闪烁请使用命令行逐帧模式。',
      'Browser sampling may miss a flash. Use the CLI for every frame.',
    ],
    more: ['显示更多', 'Show more'],
    wipe: ['拉杆对比', 'Wipe'],
    divider: ['拖动分界线', 'Move comparison divider'],
    preset: ['检测方案', 'Preset'],
    custom: ['当前设置', 'Current settings'],
    fast: ['快速检查 · 4 Hz', 'Quick · 4 Hz'],
    text: ['细小文字 · 8 Hz', 'Small text · 8 Hz'],
    noisy: ['压缩视频 · 6 Hz', 'Re-encoded · 6 Hz'],
    undo: ['撤销', 'Undo'],
    cluster: ['最小相连面积（像素）', 'Minimum connected pixels'],
    offsetSetting: ['起点偏移（毫秒，正数跳过 B 片头）', 'Offset in ms (+ skips B, − skips A)'],
    compareSound: ['检查音量突变（可选）', 'Compare audio levels'],
    webReport: ['带对比图的复核单 · HTML', 'Illustrated review · HTML'],
    load: ['选择两个本地视频', 'Choose two local videos'],
    close: ['关闭', 'Close'],
    hint: [
      '选择或拖入时间轴对齐的两个版本。试试浏览器支持的 MP4 或 WebM 文件。',
      'Drop two cuts with matching timelines. Try MP4 or WebM files supported by your browser.',
    ],
    slotA: ['A · 原版', 'A · Original'],
    slotB: ['B · 修改版', 'B · Revision'],
    swap: ['互换', 'Swap'],
    confirm: ['载入视频', 'Load videos'],
    hz: ['每秒采样数（1–60）', 'Samples / second (1–60)'],
    edge: ['检测长边上限（64–1280 像素）', 'Max edge (64–1280 px)'],
    delta: ['单通道色差阈值（1–255）', 'Channel delta (1–255)'],
    min: ['框外变化占全画面的最低比例（%）', 'Min. outside change / full image (%)'],
    explain: [
      '降低色差或面积阈值可提高灵敏度。偏移后，时间从重叠处算起。音量检查比较每 0.1 秒的均方根电平差异，限浏览器可解码的短片，每个文件不超过 96 MiB、10 分钟。',
      'Lower thresholds catch smaller changes. Times start at the overlap. Audio compares 100 ms RMS windows on decodable clips up to 96 MiB and 10 minutes each.',
    ],
    defaults: ['恢复默认值', 'Reset values'],
    apply: ['应用', 'Apply'],
    privacy: [
      '复核单含文件名、备注和前 12 个标记的画面。JSON 可在同一对视频上恢复复核。规则仅含设置。请检查后再分享。',
      'HTML includes names, notes and up to 12 frame pairs. Restore JSON on the same two files. Rules only contain settings. Check before sharing.',
    ],
    png: ['当前画面对比图 · PNG', 'Current frame comparison · PNG'],
    markdown: ['修改清单 · Markdown', 'Revision brief · Markdown'],
    report: ['完整结果 · JSON', 'All samples · JSON'],
    saveRules: ['可复用的检查规则 · JSON', 'Reusable rules · JSON'],
    manually: ['选中后手动复制', 'Select and copy'],
    unsupported: [
      '视频无法解码，请换用浏览器支持的格式。',
      'Cannot decode video. Try a different format.',
    ],
    stale: ['规则已变更，请重新检查。', 'Rules changed. Scan again.'],
    duration: [
      '时长不一致，只对比共同时间段。',
      'Durations differ. Only the overlapping time was checked.',
    ],
    dimensions: [
      '尺寸不同，修改版已缩放到原版的检测尺寸。',
      'Dimensions differ. Revision was scaled to the original comparison grid.',
    ],
    unprotected: [
      '部分采样点的画面被全部放行，请缩小允许区。',
      'Some samples have no protected pixels. Reduce the allowed area.',
    ],
    timeout: [
      '读取画面超时，请换用其他编码或稍后重试。',
      'Seek timed out. Try a different encoding or retry.',
    ],
    drawHint: [
      '在任一画面上拖出矩形。下方可以设置这个区域生效的起止秒数。',
      'Drag a rectangle on either image. Set its start and end in seconds below.',
    ],
    cancelled: ['已取消本次检查。', 'Scan cancelled.'],
    invalid: ['规则无效', 'Invalid rules'],
    end: ['结束秒数，留空表示片尾', 'End in seconds, blank means end of video'],
    start: ['开始秒数', 'Start in seconds'],
    remove: ['移除此区域', 'Remove area'],
    whole: ['片尾', 'End'],
    loaded: ['已导入规则，请检查时段。', 'Rules loaded. Check the time ranges.'],
  };
  let lang = navigator.language.toLowerCase().startsWith('zh') ? 0 : 1;
  const tr = (zh, en) => (lang ? en : zh);
  const w = (key) => words[key]?.[lang] ?? render.local(key, lang);
  function icon(name) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const p = document.createElementNS(el.namespaceURI, 'path');
    el.setAttribute('viewBox', '0 0 24 24');
    el.setAttribute('aria-hidden', 'true');
    for (const a of ['width', 'height']) el.setAttribute(a, '16');
    p.setAttribute('stroke', 'currentColor');
    p.setAttribute('stroke-width', '1.8');
    p.setAttribute('stroke-linejoin', 'round');
    p.setAttribute('stroke-linecap', 'round');
    p.setAttribute('fill', ['play', 'pause', 'stop'].includes(name) ? 'currentColor' : 'none');
    p.setAttribute('d', paths[name]);
    el.append(p);
    return el;
  }
  function label(el, txt, glyph) {
    el.textContent = txt;
    if (glyph) el.prepend(icon(glyph));
  }
  function named(el, txt) {
    el.setAttribute('aria-label', txt);
    el.title = txt;
  }
  function node(tag, className, txt) {
    const el = document.createElement(tag);
    el.className = className;
    if (txt !== undefined) el.textContent = txt;
    return el;
  }

  const sides = ['A', 'B'];
  const views = sides.map((k) => $('view' + k));
  const surfaces = sides.map((k) => $('surface' + k));
  const samples = sides.map(() =>
    document.createElement('canvas').getContext('2d', { willReadFrequently: true }),
  );
  const maxTime = () => Math.max(0, grid.duration - 0.0001);
  let clips = [],
    cfg,
    grid,
    report = null,
    demo = true,
    t = 0;
  let busy = false,
    cancelled = false,
    drawing = false,
    heat = false,
    playing = false;
  let lastShown,
    wipe = false,
    listLimit = 50,
    dirty = false;
  const history = [];
  function confirmDiscard() {
    return (
      !dirty ||
      window.confirm(
        tr(
          '更改会清除当前复核意见。已导出 JSON 或确认放弃吗？',
          'Discard unsaved review decisions? Export JSON first to keep them.',
        ),
      )
    );
  }
  window.addEventListener('beforeunload', (e) => {
    if (dirty) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  let painting = false,
    waiting = false,
    currentIssue = '',
    toastTimer,
    frameId,
    drag;
  function toast(txt) {
    clearTimeout(toastTimer);
    $('toast').textContent = txt;
    $('toast').hidden = false;
    toastTimer = setTimeout(() => {
      $('toast').hidden = true;
    }, 3000);
  }
  function alertBar(msg = '') {
    currentIssue = msg;
    const notices = report ? report.grid.warnings : grid.warnings;
    const lines = [drawing ? w('drawHint') : '', msg, ...notices.map(w)].filter(Boolean);
    $('alert').textContent = lines.join(' ');
    $('alert').hidden = !lines.length;
  }
  function dim() {
    const { width, height } = clips[0].meta;
    const shell = $('wipeViewer');
    shell.hidden = !wipe;
    $('screens').hidden = wipe;
    const space = wipe ? shell.clientWidth : document.querySelector('.well').clientWidth;
    const h = Math.max(
      1,
      Math.min((space * height) / width, innerHeight * (innerWidth > 700 ? 0.54 : 0.35)),
    );
    const actualW = Math.min(space, (h * width) / height);
    document.querySelector('.screens').style.setProperty('--height', h + 'px');
    [...surfaces, $('wipeInner')].forEach((el) => {
      el.style.width = actualW + 'px';
      el.style.height = h + 'px';
    });
    plot();
  }
  function paintWipe() {
    if (!wipe) return;
    const canvas = $('mix'),
      ctx = canvas.getContext('2d');
    canvas.width = views[0].width;
    canvas.height = views[0].height;
    const x = Number($('mixRange').value) / 100;
    ctx.drawImage(views[0], 0, 0);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x * canvas.width, 0, canvas.width, canvas.height);
    ctx.clip();
    ctx.drawImage(views[1], 0, 0);
    if (heat) ctx.drawImage($('heatmap'), 0, 0, canvas.width, canvas.height);
    ctx.restore();
    $('divider').style.left = x * 100 + '%';
  }
  $('mixRange').oninput = paintWipe;
  $('wipe').onclick = () => {
    setDrawing(false);
    wipe = !wipe;
    dim();
    paintWipe();
    updateButtons();
  };
  function axis() {
    $('seek').max = maxTime();
    $('ruler').replaceChildren();
    const steps = innerWidth < 701 ? 4 : 8;
    for (let i = 0; i <= steps; i++) {
      const at = (grid.duration * i) / steps;
      const tick = at < 60 ? Math.round(at * 100) / 100 + 's' : core.clock(at).slice(0, -4);
      $('ruler').append(node('span', '', tick));
    }
  }
  function plot() {
    const canvas = $('bars'),
      ratio = window.devicePixelRatio || 1;
    const size = canvas.getBoundingClientRect();
    const ctx = canvas.getContext('2d');
    canvas.width = Math.round(size.width * ratio);
    canvas.height = Math.round(size.height * ratio);
    ctx.scale(ratio, ratio);
    const x = size.width / grid.duration,
      h = size.height;
    const list = report ? report.samples : [];
    const peak = list.reduce((p, s) => Math.max(s.percent, p), 0.01);
    // Use the exact available duration for the final (possibly short) bin.
    ctx.fillStyle = '#343840';
    ctx.fillRect(0, h - 5, size.width, 2);
    for (const s of list) {
      const width = Math.max(1, x * Math.min(1 / cfg.sampleHz, grid.duration - s.t));
      const bar = s.flagged ? 9 + (h - 13) * Math.sqrt(s.percent / peak) : 4;
      ctx.fillStyle = s.flagged ? '#ff8d7b' : s.ignored ? '#549984' : '#4b515c';
      ctx.fillRect(x * s.t, h - 3 - bar, width > 6 ? width - 2 : width, bar);
    }
    ctx.fillStyle = '#99baff';
    for (const span of report?.audio.spans || [])
      ctx.fillRect(x * span.start, 0, Math.max(2, x * (span.end - span.start)), 3);
    for (let j = 0; j < 80; j++) {
      ctx.fillStyle = '#e1e3f040';
      ctx.fillRect((size.width * j) / 80, 0, 1, j % 10 ? 3 : 7);
    }
  }
  function clock() {
    $('time').replaceChildren(core.clock(t), node('span', '', ' / ' + core.clock(grid.duration)));
    $('seek').value = t;
    $('seek').setAttribute('aria-valuetext', core.clock(t));
    $('needle').style.left = (100 * t) / grid.duration + '%';
    for (const el of all('.issue')) {
      el.classList.toggle('selected', t >= +el.dataset.start && t < +el.dataset.end);
    }
  }
  function updateLayout() {
    document.documentElement.lang = tr('zh-CN', 'en');
    document.title = 'CutFence · ' + w('title');
    $('lang').textContent = tr('EN', '中文');
    for (const el of all('[data-t],[data-icon]'))
      label(el, el.dataset.t ? w(el.dataset.t) : '', el.dataset.icon);
    for (const el of all('[data-label]')) named(el, w(el.dataset.label));
    for (const d of all('dialog')) named(d, d.querySelector('h2').textContent);
    named($('viewA'), w('before'));
    named($('viewB'), w('after'));
    $('mode').textContent = demo ? tr('示例', 'Demo') : tr('本地', 'Local');
    $('brief').textContent = demo
      ? tr(
          '香水广告从 $48 改到 $38，别处动了吗？',
          'Only the price should change from $48 to $38. What else changed?',
        )
      : tr(
          '框出允许改动的位置，设定时段后开始检查。',
          'Mark the allowed changes, set their times and scan.',
        );
    $('demo').textContent = demo ? w('demo') : tr('打开示例', 'Open demo');
    $('demo').prepend(icon('reset'));
    sides.forEach((k, i) => {
      const m = clips[i].meta;
      $('name' + k).textContent = m.name;
      $('name' + k).title = m.name;
      $('size' + k).textContent =
        m.width + ' × ' + m.height + ' · ' + Number(m.duration.toFixed(3)) + 's';
    });
    updateButtons();
    regions();
    results();
    axis();
    dim();
    clock();
    alertBar(currentIssue);
  }
  function updateButtons() {
    for (const el of all('header button, main button, main input')) {
      if (el.id !== 'scan') el.disabled = busy;
    }
    $('copy').disabled = busy || !report;
    for (const el of all('main select,main textarea')) el.disabled = busy;
    $('undo').disabled = busy || !history.length;
    $('webReport').disabled = !report;
    $('subtitles').disabled = !report || !cueCount;
    $('wipe').setAttribute('aria-pressed', wipe);
    $('png').disabled = $('md').disabled = $('report').disabled = !report;
    $('heat').setAttribute('aria-pressed', heat);
    $('draw').setAttribute('aria-pressed', drawing);
    label($('draw'), w(drawing ? 'done' : 'draw'), 'box');
    label(
      $('scan'),
      busy ? tr('取消检查', 'Cancel scan') : w(report ? 'rescan' : 'run'),
      busy ? 'stop' : 'scan',
    );
    $('progress').hidden = !busy;
    document.body.classList.toggle('drawing', drawing);
    playButton();
  }
  function playButton() {
    const glyph = playing ? 'pause' : 'play';
    $('play').replaceChildren(icon(glyph));
    named($('play'), w(glyph));
  }
  const position = (box) => render.position(box, lang);
  let filter = 'all',
    cueCount = 0,
    activeDetail = -1,
    reviewQueue = [],
    cursor = 0;
  const decisionOf = (s) => s.review?.decision || 'pending';
  const matches = (s) => filter === 'all' || decisionOf(s) === filter;
  function updateQueue() {
    const spans = report?.spans || [];
    const counts = { all: spans.length, fix: 0, pending: 0, keep: 0 };
    for (const span of spans) counts[decisionOf(span)]++;
    $('queue').hidden = spans.length === 0;
    for (const button of all('[data-filter]')) {
      const key = button.dataset.filter;
      button.setAttribute('aria-pressed', key === filter);
      button.replaceChildren(w(key), node('span', '', counts[key]));
    }
    const reviewed = counts.all - counts.pending;
    $('progressText').textContent = tr('已判定 ', 'Reviewed ') + reviewed + '/' + counts.all;
    cueCount = counts.fix + counts.pending;
    $('subtitles').disabled = !cueCount;
    $('cueHint').textContent = cueCount
      ? tr(
          '按修改版 B 的时间导出 ' +
            cueCount +
            ' 条待判断和需修复的画面意见，含备注。请放在单独的字幕轨，交片前隐藏。',
          'Exports ' +
            cueCount +
            ' pending or fix visual cues with notes, timed to B. Use a separate track and hide it before delivery.',
        )
      : tr('没有待判断或需修复的画面意见。', 'No pending or fix visual cues.');
    return counts[filter];
  }
  for (const button of all('[data-filter]')) {
    button.onclick = () => {
      filter = button.dataset.filter;
      listLimit = 50;
      results();
      $('issues').scrollTop = 0;
    };
  }

  const inspector = window.CutFenceInspector(
    [$('detailA'), $('detailB')],
    $('zoom'),
    $('recenter'),
  );
  function detailStatus(message) {
    $('detailStatus').hidden = !message;
    $('detailStatus').textContent = message;
    $('zoom').disabled = $('recenter').disabled = !!message;
  }
  function inspect(index) {
    pause();
    setDrawing(false);
    if (!$('inspector').open) {
      // Keep this queue stable while a decision would remove a row from its filter.
      reviewQueue = report.spans.flatMap((s, i) => (matches(s) ? [i] : []));
      cursor = reviewQueue.indexOf(index);
      $('inspector').showModal();
    }
    activeDetail = index;
    const s = report.spans[index];
    $('backIssue').disabled = cursor <= 0;
    $('nextIssue').disabled = cursor + 1 >= reviewQueue.length;
    $('issueID').textContent =
      '#' +
      String(index + 1).padStart(2, '0') +
      ' · ' +
      position(s.boxes[0] || s.box) +
      ' · ' +
      s.peakPercent.toFixed(3) +
      '%';
    $('peakA').textContent = core.clock(s.peak + grid.trimA);
    $('peakB').textContent = core.clock(s.peak + grid.trimB);
    $('detailVerdict').value = decisionOf(s);
    $('detailNote').value = s.review?.note || '';
    $('detailNote').placeholder = w('noteHint');
    inspector.clear();
    detailStatus(tr('载入画面…', 'Loading frames…'));
    show(s.peak);
  }
  $('backIssue').onclick = () => inspect(reviewQueue[--cursor]);
  $('nextIssue').onclick = () => inspect(reviewQueue[++cursor]);
  $('detailNote').oninput = $('detailVerdict').onchange = () => {
    report.spans[activeDetail].review = {
      decision: $('detailVerdict').value,
      note: $('detailNote').value,
    };
    dirty = true;
  };
  $('inspector').onclose = () => {
    const last = activeDetail;
    activeDetail = -1;
    reviewQueue = [];
    $('detailNote').value = '';
    inspector.clear();
    const pos = $('issues').scrollTop;
    results();
    $('issues').scrollTop = pos;
    const focus =
      $('issues').querySelector('[data-detail="' + last + '"]') ||
      $('filters').querySelector('[aria-pressed="true"]');
    focus?.focus({ preventScroll: true });
  };

  function results() {
    const count = $('count'),
      list = $('issues');
    list.replaceChildren();
    count.className = !report ? 'pending' : report.status === 'clear' ? 'good' : '';
    const n = report?.spans.length;
    const audio = $('audioInfo');
    audio.replaceChildren();
    if (report) {
      const a = report.audio;
      const tag = node(
        'div',
        'audioTag',
        w(a.mode) + (a.warnings.length ? ' · ' + a.warnings.map(w).join(' · ') : ''),
      );
      if (a.warnings.length) tag.classList.add('error');
      if (a.mode === 'levels' && !a.spans.length && !a.warnings.length)
        tag.textContent += tr(' · 未发现明显音量变化', ' · no large level changes');
      audio.append(tag);
      for (const item of a.spans.slice(0, listLimit)) {
        const jump = node(
          'button',
          'sound',
          core.clock(item.start) +
            ' – ' +
            core.clock(item.end) +
            '　' +
            w(item.kind) +
            ' ' +
            item.deltaDb.toFixed(1) +
            ' dB',
        );
        jump.onclick = () => {
          pause();
          show(item.peak);
        };
        audio.append(jump);
      }
    }
    if (!n) filter = 'all';
    const visibleCount = updateQueue();
    $('more').hidden = !report || Math.max(visibleCount, report.audio.spans.length) <= listLimit;

    count.textContent = !report
      ? tr('待检查', 'Pending')
      : n
        ? tr(n + ' 段变化', n + ' flagged')
        : report.status === 'review'
          ? tr('需复核', 'Review')
          : tr('未超阈值', 'Below threshold');
    $('stats').textContent = report
      ? tr(
          '共 ' +
            report.total +
            ' 个采样点，' +
            report.flagged +
            ' 个达到阈值。点击跳到变化最大处。',
          report.flagged +
            ' of ' +
            report.total +
            ' samples flagged. Select a row to jump to its peak.',
        )
      : tr('检查会标出允许区以外的画面变化。', 'Scan to find changes outside the allowed areas.');
    if (report && !n)
      list.append(
        node(
          'div',
          'empty',
          tr(
            '没有采样点达到面积阈值。请另行确认指定修改已完成。',
            'No samples reached the area threshold. Verify the requested edit separately.',
          ),
        ),
      );
    if (n && !visibleCount)
      list.append(
        node('div', 'empty', tr('当前筛选下没有画面标记。', 'No findings match this filter.')),
      );
    let shown = 0;
    for (const [i, s] of (report?.spans || []).entries()) {
      if (!matches(s)) continue;
      if (++shown > listLimit) break;
      const row = node('button', 'issue');
      row.dataset.start = s.start;
      row.dataset.end = s.end;
      row.append(
        node('b', '', String(i + 1).padStart(2, '0')),
        node('span', 'mono', core.clock(s.start) + ' – ' + core.clock(s.end)),
        node('span', 'where', position(s.boxes[0] || s.box)),
        node('span', 'spacer'),
        node('span', 'score', s.peakPercent.toFixed(3) + '%'),
        icon('arrow'),
      );
      row.title = tr('跳到峰值时间 ', 'Jump to peak at ') + core.clock(s.peak);
      row.onclick = () => {
        pause();
        show(s.peak);
      };
      const wrapper = node('div', 'finding');
      const tools = node('div', 'decision');
      const choice = node('select', 'verdict');
      named(choice, w('decision') + ' #' + (i + 1));
      for (const key of ['pending', 'fix', 'keep']) choice.add(new Option(w(key), key));
      const note = node('input', 'note');
      named(note, w('note') + ' #' + (i + 1));
      note.maxLength = 500;
      note.placeholder = w('noteHint');
      choice.value = s.review?.decision ?? 'pending';
      note.value = s.review?.note ?? '';
      wrapper.dataset.decision = choice.value;
      choice.onchange = note.oninput = (e) => {
        s.review = { decision: choice.value, note: note.value };
        wrapper.dataset.decision = choice.value;
        dirty = true;
        if (e.target === choice) {
          if (matches(s)) updateQueue();
          else {
            const offset = list.scrollTop;
            results();
            list.scrollTop = offset;
            $('filters').querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
          }
        }
      };
      const inspectButton = node('button', 'small inspectButton');
      label(inspectButton, w('inspect'), 'zoom');
      named(inspectButton, w('inspect') + ' #' + (i + 1));
      inspectButton.dataset.detail = i;
      inspectButton.onclick = () => inspect(i);
      tools.append(choice, note, inspectButton);
      wrapper.append(row, tools);
      list.append(wrapper);
    }
    clock();
    plot();
    updateButtons();
  }
  $('more').onclick = () => {
    const list = $('issues');
    const pos = list.scrollTop;
    listLimit += 50;
    results();
    list.scrollTop = pos;
  };
  function regions() {
    $('ruleInfo').textContent =
      (cfg.offsetMs ? 'Δt ' + cfg.offsetMs + ' ms · ' : '') +
      tr('起止时间以秒计', 'Times in seconds') +
      '  ·  ' +
      cfg.sampleHz +
      ' Hz  ·  ' +
      tr('色差 ', 'Delta ') +
      cfg.delta +
      '  ·  ' +
      tr('面积 ', 'Area ') +
      cfg.minPercent +
      '%';
    const list = $('regions');
    list.replaceChildren();
    if (!cfg.regions.length)
      list.append(
        node(
          'div',
          'empty',
          tr('还没有允许区，将检查整个画面。', 'No regions. Checking the entire picture.'),
        ),
      );
    cfg.regions.forEach((r, i) => {
      const row = node('div', 'region');
      const jump = node('button', 'ghost jump', position(r));
      jump.onclick = () => {
        pause();
        show(r.start);
      };
      const fields = ['start', 'end'].map((key) => {
        const el = node('input');
        el.type = 'number';
        el.step = 'any';
        el.min = 0;
        el.max = 86400;
        el.value = r[key] ?? '';
        el.placeholder = key === 'end' ? w('whole') : '0';
        named(el, w(key) + ' #' + (i + 1));
        el.onchange = () => {
          const next =
            key === 'end' && !el.value && !el.validity.badInput ? null : el.valueAsNumber;
          const candidates = cfg.regions.slice();
          candidates[i] = { ...r, [key]: next };
          try {
            change({ ...cfg, regions: candidates });
          } catch (err) {
            el.value = r[key] ?? '';
            toast(w('invalid') + ' · ' + err.message);
          }
        };
        return el;
      });
      const remove = node('button', 'ghost icon');
      named(remove, w('remove'));
      remove.append(icon('delete'));
      remove.onclick = () => change({ ...cfg, regions: cfg.regions.filter((_, j) => i !== j) });
      row.append(
        node('strong', '', tr('区域 ', 'Area ') + (i + 1)),
        jump,
        node('span', 'spacer'),
        fields[0],
        ' – ',
        fields[1],
        's',
        remove,
      );
      const holder = node('div', 'ruleBox');
      const lower = node('div', 'requirement');
      const threshold = node('input', 'required');
      threshold.type = 'number';
      threshold.min = 0;
      threshold.max = 1638400;
      threshold.step = 1;
      threshold.value = r.requiredPixels;
      const desc = tr('至少变化像素数', 'Required pixels');
      named(threshold, desc + ' #' + (i + 1));
      threshold.onchange = () => {
        const candidates = cfg.regions.slice();
        candidates[i] = { ...r, requiredPixels: threshold.valueAsNumber };
        try {
          change({ ...cfg, regions: candidates });
        } catch (err) {
          threshold.value = r.requiredPixels;
          toast(err.message);
        }
      };
      const coverage = report?.coverage[i];
      const summary = coverage
        ? coverage.status === 'ok'
          ? tr('实测峰值 ', 'Peak ') + coverage.peakPixels + ' px'
          : coverage.status === 'missing'
            ? tr('变化不足 · ', 'Below target · ') + coverage.peakPixels + ' px'
            : tr('未覆盖', 'Inactive')
        : tr('设为 0 只允许修改', '0 = optional');
      lower.append(
        node('span', '', desc),
        threshold,
        node('span', 'spacer'),
        node('span', coverage?.status === 'ok' ? 'pass' : coverage ? 'error' : '', summary),
      );
      holder.append(row, lower);
      list.append(holder);
    });
  }

  // Media lifetime, synchronized seeking and resampling.
  function release(items) {
    for (const clip of items) {
      if (!clip?.video) continue;
      clip.video.removeAttribute('src');
      clip.video.load();
      URL.revokeObjectURL(clip.url);
    }
  }
  function loadClip(file) {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video');
      const url = URL.createObjectURL(file);
      video.preload = 'auto';
      video.muted = true;
      video.playsInline = true;
      const timer = setTimeout(fail, 20000);
      function clean() {
        clearTimeout(timer);
        video.onerror = video.onloadeddata = null;
      }
      function fail() {
        clean();
        release([{ video, url }]);
        reject(new Error(w('unsupported')));
      }
      video.onerror = fail;
      video.onloadeddata = () => {
        const { videoWidth: width, videoHeight: height, duration } = video;
        if (!width || !height || !Number.isFinite(duration) || duration <= 0) return fail();
        clean();
        resolve({
          video,
          file,
          url,
          meta: { width, height, duration, name: file.name, bytes: file.size },
        });
      };
      video.src = url;
    });
  }
  function seekVideo(video, at) {
    return new Promise((resolve, reject) => {
      if (!video.seeking && Math.abs(video.currentTime - at) < 0.00001 && video.readyState >= 2) {
        resolve();
        return;
      }
      const timer = setTimeout(failed, 12000);
      // Decoding and presentation may finish in either order. In particular a
      // seeked event alone can still leave the previous image on the canvas.
      let seekDone = false,
        frameDone = false,
        callback,
        fallback;
      const waitForFrame =
        !document.hidden && typeof video.requestVideoFrameCallback === 'function';
      function clean() {
        clearTimeout(timer);
        clearTimeout(fallback);
        if (callback !== undefined) video.cancelVideoFrameCallback(callback);
        video.removeEventListener('seeked', didSeek);
        video.removeEventListener('error', failed);
      }
      function finish() {
        clean();
        resolve();
      }
      function failed() {
        clean();
        reject(new Error(w('timeout')));
      }
      function didSeek() {
        if (video.seeking || seekDone) return;
        seekDone = true;
        if (frameDone || !waitForFrame) return finish();
        // Seeking within one encoded frame may never produce a new presentation.
        fallback = setTimeout(finish, 80);
      }
      video.addEventListener('seeked', didSeek);
      video.addEventListener('error', failed);
      try {
        video.currentTime = at;
        if (waitForFrame) {
          callback = video.requestVideoFrameCallback(() => {
            frameDone = true;
            if (seekDone) finish();
          });
        }
      } catch (err) {
        clean();
        reject(err);
      }
    });
  }
  function seekBoth(at) {
    return Promise.all(clips.map((c, i) => seekVideo(c.video, at + (i ? grid.trimB : grid.trimA))));
  }
  function prepare() {
    grid = core.plan(...clips.map((c) => c.meta), cfg);
    for (const ctx of samples) {
      ctx.canvas.width = grid.width;
      ctx.canvas.height = grid.height;
      ctx.imageSmoothingQuality = 'high';
    }
    $('heatmap').width = grid.width;
    $('heatmap').height = grid.height;
    const dims = core.size(clips[0].meta.width, clips[0].meta.height, 1440);
    for (const view of views) [view.width, view.height] = dims;
  }
  function rectangle(surface, r, kind) {
    const el = node('div', 'bound ' + kind);
    const percent = (v) => v * 100 + '%';
    Object.assign(el.style, {
      left: percent(r.x),
      top: percent(r.y),
      width: percent(r.w),
      height: percent(r.h),
    });
    surface.append(el);
  }
  function compare(at, visible) {
    const { width, height } = grid;
    const rgba = samples.map((ctx, i) => {
      const source = demo ? views[i] : clips[i].video;
      if (demo) scene.draw(views[i].getContext('2d'), at + (i ? grid.trimB : grid.trimA), !!i);
      else if (visible)
        views[i].getContext('2d').drawImage(source, 0, 0, views[i].width, views[i].height);
      ctx.drawImage(source, 0, 0, width, height);
      return ctx.getImageData(0, 0, width, height).data;
    });
    const map = visible && heat ? new ImageData(width, height) : null;
    const result = core.diff(rgba[0], rgba[1], width, height, cfg, at, map?.data);
    if (visible) {
      lastShown = result;
      $('heatmap').hidden = !heat;
      if (map) $('heatmap').getContext('2d').putImageData(map, 0, 0);
      for (const el of all('.bound:not(.draft)')) el.remove();
      for (const r of cfg.regions) {
        if (core.active(r, at)) for (const surface of surfaces) rectangle(surface, r, 'ok');
      }
      if (result.flagged) for (const box of result.boxes) rectangle($('surfaceB'), box, 'warn');
      paintWipe();
      if (activeDetail >= 0 && $('inspector').open && report?.spans[activeDetail]?.peak === at) {
        inspector.set(
          demo ? views : clips.map((c) => c.video),
          report.spans[activeDetail].box,
          clips[0].meta,
        );
        detailStatus('');
      }
    }
    return result;
  }
  async function paint() {
    if (painting || busy) return;
    painting = true;
    try {
      while (waiting && !busy) {
        waiting = false;
        const at = t,
          source = clips;
        if (!demo) await seekBoth(at);
        if (clips === source && !busy && !waiting) compare(at, true);
      }
    } catch (err) {
      if (!waiting && !busy) {
        pause();
        if ($('inspector').open) detailStatus(err.message);
        alertBar(err.message);
      }
    } finally {
      painting = false;
      if (waiting && !busy) paint();
    }
  }
  function show(at) {
    t = Math.min(Math.max(0, at), maxTime());
    clock();
    waiting = true;
    paint();
  }
  function pause() {
    playing = false;
    cancelAnimationFrame(frameId);
    playButton();
  }
  function togglePlayback() {
    if (playing) {
      pause();
      return;
    }
    setDrawing(false);
    if (t >= maxTime() - 0.002) show(0);
    playing = true;
    playButton();
    const origin = performance.now() - t * 1000;
    let last = -100;
    function step(now) {
      if (!playing) return;
      const at = (now - origin) / 1000;
      if (at >= maxTime()) {
        show(maxTime());
        pause();
        return;
      }
      if (now - last >= 32 && !painting) {
        show(at);
        last = now;
      }
      frameId = requestAnimationFrame(step);
    }
    frameId = requestAnimationFrame(step);
  }
  function change(input, { undo = false, replaceReview = false } = {}) {
    const updated = core.rules(input);
    core.plan(...clips.map((c) => c.meta), updated);
    // rules() normalizes field order and defaults, including within each region.
    const unchanged = JSON.stringify(updated) === JSON.stringify(cfg);
    if (unchanged && !replaceReview) return true;
    if (!confirmDiscard()) {
      regions();
      return false;
    }
    dirty = false;
    if (undo) history.pop();
    else if (!unchanged) {
      history.push(cfg);
      if (history.length > 60) history.shift();
    }
    $('preset').value = '';
    pause();
    cfg = updated;
    report = null;
    prepare();
    axis();
    regions();
    results();
    alertBar();
    show(t);
    return true;
  }
  $('undo').onclick = () => {
    if (history.length) change(history.at(-1), { undo: true });
  };
  $('preset').onchange = () => {
    const preset = {
      fast: [4, 384, 36, 0.2, 1],
      text: [8, 960, 26, 0.012, 3],
      noisy: [6, 512, 48, 0.25, 18],
    }[$('preset').value];
    if (!preset) return;
    // This picker applies a preset once. A declined or invalid change must
    // leave the current settings visible and allow the same preset to be retried.
    $('preset').value = '';
    const [sampleHz, maxEdge, delta, minPercent, minCluster] = preset;
    try {
      change({ ...cfg, sampleHz, maxEdge, delta, minPercent, minCluster });
    } catch (err) {
      toast(err.message);
    }
  };
  function install(items, example) {
    const next = example
      ? core.rules({
          minPercent: 0.02,
          regions: [
            { x: 0.056, y: 0.688, w: 0.242, h: 0.175, start: 1, end: 8, requiredPixels: 8 },
          ],
        })
      : core.rules();
    core.plan(...items.map((c) => c.meta), next);
    pause();
    release(clips);
    staged.fill(null);
    $('feedbackText').value = '';
    $('preset').value = '';
    history.length = 0;
    wipe = false;
    dirty = false;
    listLimit = 50;
    lastShown = null;
    clips = items;
    demo = example;
    cfg = next;
    report = null;
    t = example ? 2.5 : 0;
    drawing = heat = false;
    currentIssue = '';
    prepare();
    updateLayout();
    show(t);
    if (example) scan();
  }
  function startDemo() {
    install(
      ['soleil-v1', 'soleil-v2'].map((name) => ({
        meta: { name, width: scene.width, height: scene.height, duration: scene.duration },
      })),
      true,
    );
  }
  const yieldUI = () => new Promise((resolve) => setTimeout(resolve, 0));
  async function scan(restore = null) {
    if (busy) {
      cancelled = true;
      return;
    }
    pause();
    setDrawing(false);
    // A rescan uses the same clips and rules. Keep the last completed review
    // until a replacement is ready, including its unsaved-changes guard.
    const previous = report,
      initial = t,
      priorFilter = filter;
    let notice = '';
    report = null;
    regions();
    cancelled = false;
    busy = true;
    waiting = false;
    results();
    const bar = $('progress').firstElementChild;
    bar.style.width = '0%';
    const list = [];
    try {
      while (painting && !cancelled) await new Promise((resolve) => setTimeout(resolve, 10));
      let last = performance.now();
      for (let i = 0; i < grid.total && !cancelled; i++) {
        const at = i / cfg.sampleHz;
        if (!demo) await seekBoth(at);
        const visible = performance.now() - last > 95 || i === grid.total - 1;
        list.push(compare(at, visible));
        if (visible) {
          t = at;
          clock();
          bar.style.width = ((i + 1) / grid.total) * 100 + '%';
          $('stats').textContent = tr('正在检查 ', 'Scanning ') + (i + 1) + ' / ' + grid.total;
          last = performance.now();
          await yieldUI();
        }
      }
      if (cancelled) return;
      let audio;
      if (cfg.audio) {
        $('stats').textContent = tr('正在对比音量…', 'Comparing audio levels…');
        audio = clips.some((c) => c.meta.duration > window.CutFenceAudio.limit)
          ? { mode: 'unavailable', warnings: ['tooLong'], spans: [] }
          : await window.CutFenceAudio.browser(
              clips.map((c) => c.file),
              grid,
            );
      }
      if (cancelled) return;
      const next = core.report(
        ...clips.map((c) => c.meta),
        cfg,
        list,
        demo ? 'canvas-demo' : 'browser',
        { audio },
      );
      const source = restore || previous;
      const unchanged = source && sameFindings(source, next);
      if (unchanged) {
        copyReviews(source, next);
        if (restore) toast(tr('已重新检查并恢复复核意见。', 'Checked again and restored decisions.'));
      } else {
        if (previous && !confirmDiscard()) {
          notice = tr('检查结果有变化。', 'Findings changed.');
          return;
        }
        if (restore || previous?.spans.some((s) => s.review)) {
          toast(tr('检测结果已变化，未套用旧备注。', 'Results changed. Notes were not restored.'));
        }
        dirty = false;
      }
      report = next;
      if (unchanged && previous) filter = priorFilter;
      else listLimit = 50;
    } catch (err) {
      notice = err.message;
    } finally {
      if (cancelled) notice = w('cancelled');
      if (!report && previous) {
        report = previous;
        filter = priorFilter;
        notice += tr(' 当前显示上次完成的结果。', ' Showing the last completed scan.');
      }
      busy = false;
      alertBar(notice);
      regions();
      results();
      const peak = report?.spans[0]?.peak ?? report?.audio.spans[0]?.peak;
      show(report === previous ? initial : (peak ?? initial));
    }
  }
  function setDrawing(value) {
    if (value) {
      pause();
      if (wipe) {
        wipe = false;
        dim();
      }
    }
    drawing = value;
    drag = null;
    for (const el of all('.draft')) el.remove();
    updateButtons();
    alertBar();
  }
  function addRegion(r) {
    setDrawing(false);
    try {
      change({ ...cfg, regions: [...cfg.regions, r] });
    } catch (err) {
      toast(err.message);
    }
  }
  function point(e, surface) {
    const b = surface.getBoundingClientRect();
    const clamp = (x) => Math.min(1, Math.max(0, x));
    return { x: clamp((e.clientX - b.left) / b.width), y: clamp((e.clientY - b.top) / b.height) };
  }
  function boxFrom(u, v) {
    return {
      x: Math.min(u.x, v.x),
      y: Math.min(u.y, v.y),
      w: Math.abs(v.x - u.x),
      h: Math.abs(v.y - u.y),
    };
  }
  for (const surface of surfaces) {
    surface.onpointerdown = (e) => {
      if (!drawing || busy || drag || e.button !== 0) return;
      surface.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, anchor: point(e, surface) };
    };
    surface.onpointermove = (e) => {
      if (drag?.id !== e.pointerId) return;
      for (const el of all('.draft')) el.remove();
      const rect = boxFrom(drag.anchor, point(e, surface));
      for (const s of surfaces) rectangle(s, rect, 'draft');
    };
    surface.onpointerup = (e) => {
      if (drag?.id !== e.pointerId) return;
      const rect = boxFrom(drag.anchor, point(e, surface));
      setDrawing(false);
      if (rect.w * grid.width >= 1 && rect.h * grid.height >= 1) addRegion(rect);
      else toast(tr('请拖出更大的矩形。', 'Drag a larger rectangle.'));
    };
    surface.onpointercancel = () => setDrawing(false);
  }
  const staged = [null, null];
  function stagedLabels() {
    sides.forEach((s, i) => {
      $('slot' + s).querySelector('span').textContent =
        staged[i]?.name || tr('点击选择或拖入文件', 'Click or drop a file');
    });
    $('load').disabled = !staged.every(Boolean);
  }
  function picker(files = []) {
    pause();
    setDrawing(false);
    staged[0] = files[0] || clips[0].file || null;
    staged[1] = files[1] || clips[1].file || null;
    $('loadError').textContent = '';
    stagedLabels();
    $('picker').showModal();
  }
  sides.forEach((s, i) => {
    const el = $('slot' + s),
      input = $('file' + s);
    el.onclick = () => input.click();
    input.onchange = () => {
      if (input.files.length) staged[i] = input.files[0];
      input.value = '';
      stagedLabels();
    };
    el.ondragover = (e) => {
      e.preventDefault();
      el.classList.add('over');
    };
    el.ondragleave = () => el.classList.remove('over');
    el.ondrop = (e) => {
      e.preventDefault();
      e.stopPropagation();
      el.classList.remove('over');
      const files = e.dataTransfer.files;
      if (files.length) staged[i] = files[0];
      if (files.length > 1) staged[1 - i] = files[1];
      stagedLabels();
    };
  });
  document.ondragover = (e) => e.preventDefault();
  document.ondrop = (e) => {
    e.preventDefault();
    if (!busy && !document.querySelector('dialog[open]') && e.dataTransfer.files.length)
      picker(e.dataTransfer.files);
  };
  $('picker').onclose = () => {
    if (!$('picker').open) {
      staged.fill(null);
      stagedLabels();
    }
  };
  $('flip').onclick = () => {
    staged.reverse();
    stagedLabels();
  };
  $('load').onclick = async () => {
    const buttons = all('#picker button');
    buttons.forEach((b) => {
      b.disabled = true;
    });
    $('picker').oncancel = (event) => event.preventDefault();
    $('loadError').textContent = tr('载入中…', 'Loading…');
    const loaded = await Promise.allSettled(staged.map(loadClip));
    const items = loaded.map((result) => result.value);
    try {
      const error = loaded.find((v) => v.status === 'rejected');
      if (error) throw error.reason;
      if (!confirmDiscard()) {
        release(items);
        $('picker').close();
        return;
      }
      install(items, false);
      $('picker').close();
    } catch (err) {
      release(items);
      $('loadError').textContent = err.message;
    } finally {
      buttons.forEach((b) => {
        b.disabled = false;
      });
      $('picker').oncancel = null;
    }
  };

  function fillForm(source) {
    $('settingsError').textContent = '';
    for (const el of all('#config input'))
      if (el.type === 'checkbox') el.checked = source[el.name];
      else el.value = source[el.name];
  }
  $('settings').onclick = () => {
    pause();
    fillForm(cfg);
    $('options').showModal();
  };
  $('defaults').onclick = () => fillForm(core.defaults);
  $('config').onsubmit = (e) => {
    e.preventDefault();
    const newCfg = { ...cfg };
    for (const el of all('#config input'))
      newCfg[el.name] = el.type === 'checkbox' ? el.checked : el.valueAsNumber;
    try {
      if (change(newCfg)) $('options').close();
    } catch (err) {
      $('settingsError').textContent = err.message;
    }
  };
  $('import').onclick = () => $('json').click();
  $('json').onchange = async () => {
    const file = $('json').files[0];
    if (!file) return;
    $('json').value = '';
    try {
      if (file.size > 128 * 1024 * 1024) throw new Error('> 128 MiB');
      const parsed = JSON.parse((await file.text()).replace(/^\uFEFF/, ''));
      if (busy) return;
      if (parsed?.format === 'cutfence/2') {
        for (const [i, m] of [parsed.baseline, parsed.revision].entries()) {
          const actual = clips[i].meta;
          if (
            !m ||
            !Number.isFinite(m.duration) ||
            ['name', 'width', 'height', 'bytes'].some((key) => actual[key] !== m[key]) ||
            Math.abs(actual.duration - m.duration) > 0.001
          )
            throw new Error(tr('请先载入同一对视频。', 'Open the same videos first.'));
        }
        if (!Array.isArray(parsed.spans) || parsed.grid?.mode !== 'sampled')
          throw new Error(tr('只支持浏览器抽样报告。', 'Use a sampled browser report.'));
        if (change(parsed.rules, { replaceReview: true })) await scan(parsed);
      } else if (change(parsed)) toast(w('loaded'));
    } catch (err) {
      toast(w('invalid') + ' · ' + err.message.slice(0, 120));
    }
  };
  function save(name, value, type) {
    const data = new Blob([value], { type });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(data);
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }
  function sameFindings(saved, next) {
    // Equal changed-pixel counts can describe edits in entirely different places.
    const sameBox = (a, b) => a && a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;
    return (
      saved.spans.length === next.spans.length &&
      saved.spans.every((s, i) => {
        const now = next.spans[i];
        return (
          s &&
          s.start === now.start &&
          s.end === now.end &&
          s.peak === now.peak &&
          s.peakPercent === now.peakPercent &&
          s.totalPatches === now.totalPatches &&
          sameBox(s.box, now.box) &&
          Array.isArray(s.boxes) &&
          s.boxes.length === now.boxes.length &&
          s.boxes.every(
            (box, j) => sameBox(box, now.boxes[j]) && box.pixels === now.boxes[j].pixels,
          )
        );
      })
    );
  }
  function copyReviews(saved, next) {
    saved.spans.forEach((s, i) => {
      const v = s.review;
      if (v && ['pending', 'keep', 'fix'].includes(v.decision) && typeof v.note === 'string')
        next.spans[i].review = { decision: v.decision, note: v.note.slice(0, 500) };
    });
  }
  function brief(names) {
    return render.markdown(report, lang, names);
  }
  async function copyText(value) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      $('prompt').value = value;
      $('manual').showModal();
      $('prompt').select();
      return false;
    }
  }
  $('manual').onclose = () => {
    $('prompt').value = '';
  };
  $('copy').onclick = async () => {
    if (report && (await copyText(brief(false))))
      toast(tr('已复制修改清单，可粘贴给 Codex。', 'Copied. Paste into Codex.'));
  };
  const feedbackText = $('feedbackText');
  function updateFeedback() {
    $('copyFeedback').disabled = !feedbackText.value.trim();
    $('feedbackStatus').textContent = '';
  }
  $('giveFeedback').onclick = () => {
    pause();
    const mode = demo ? tr('内置示例', 'Built-in demo') : tr('本地视频', 'Local videos');
    $('feedbackContext').textContent =
      'CutFence v' + document.querySelector('.build').textContent + ' · ' + mode;
    feedbackText.placeholder = tr(
      '例如：我想把错别字标到时间线上，没找到导出字幕的按钮。',
      'Example: I wanted to mark a typo on the timeline but couldn’t find the subtitle export.',
    );
    updateFeedback();
    $('feedbackDialog').showModal();
  };
  feedbackText.oninput = updateFeedback;
  $('copyFeedback').onclick = async () => {
    // Never serialize a report, clip metadata or review notes into public feedback.
    const message = feedbackText.value.trim();
    if (await copyText($('feedbackContext').textContent + '\n' + message)) {
      if (feedbackText.value.trim() !== message) return;
      $('feedbackStatus').textContent = tr(
        '已复制。粘贴并提交后，对方才能看到。',
        'Copied. Paste and send it when ready.',
      );
    }
  };
  $('export').onclick = () => {
    pause();
    $('downloads').showModal();
  };

  $('webReport').onclick = async () => {
    if (!report || busy) return;
    $('downloads').close();
    pause();
    const initial = t;
    busy = true;
    waiting = false;
    cancelled = false;
    updateButtons();
    const images = [];
    try {
      while (painting && !cancelled) await new Promise((resolve) => setTimeout(resolve, 10));
      const spans = report.spans.slice(0, 12);
      for (const span of spans) {
        if (cancelled) break;
        $('stats').textContent =
          tr('生成对比图 ', 'Creating cards ') + (images.length + 1) + ' / ' + spans.length;
        if (!demo) await seekBoth(span.peak);
        const sample = compare(span.peak, true);
        const card = window.CutFenceCard(views, sample, report, lang);
        images.push(card.toDataURL('image/jpeg', 0.85));
        $('progress').firstElementChild.style.width = (100 * images.length) / spans.length + '%';
        await yieldUI();
      }
      if (!cancelled)
        save('cutfence-review.html', render.html(report, lang, images), 'text/html;charset=utf-8');
    } catch (err) {
      alertBar(err.message);
    } finally {
      busy = false;
      results();
      show(initial);
    }
  };
  $('png').onclick = () => {
    if (painting || waiting || !lastShown || Math.abs(lastShown.t - t) > 0.0001) {
      return toast(tr('请等画面载入后再保存。', 'Wait for both frames to load.'));
    }
    const at = lastShown.t;
    const canvas = window.CutFenceCard(views, lastShown, report, lang);
    canvas.toBlob((blob) => {
      if (blob) save('cutfence-' + Math.round(at * 1000) + 'ms.png', blob, 'image/png');
      else toast(tr('未能生成图片。', 'Could not draw the card.'));
    }, 'image/png');
  };
  $('subtitles').onclick = () => {
    const data = render.srt(report, lang);
    if (data) save('cutfence-review.srt', data, 'text/plain;charset=utf-8');
  };
  $('md').onclick = () => save('cutfence.md', brief(true), 'text/markdown;charset=utf-8');
  $('report').onclick = () => {
    save('cutfence.json', JSON.stringify(report), 'application/json');
    dirty = false;
  };
  $('saveRules').onclick = () =>
    save('rules.json', JSON.stringify(cfg, null, 2), 'application/json');
  for (const el of all('dialog .close')) el.onclick = () => el.closest('dialog').close();
  $('open').onclick = () => picker();
  $('lang').onclick = () => {
    lang = 1 - lang;
    updateLayout();
  };
  $('demo').onclick = () => {
    if (confirmDiscard()) startDemo();
  };
  $('draw').onclick = () => setDrawing(!drawing);
  $('heat').onclick = () => {
    heat = !heat;
    updateButtons();
    show(t);
  };
  $('scan').onclick = () => scan();
  $('subs').onclick = () => addRegion({ x: 0, y: 0.8, w: 1, h: 0.2 });
  $('seek').oninput = (e) => {
    pause();
    show(+e.target.value);
  };
  $('play').onclick = togglePlayback;
  function step(direction) {
    pause();
    const k =
      direction < 0
        ? Math.ceil(t * cfg.sampleHz - 1e-7) - 1
        : Math.floor(t * cfg.sampleHz + 1e-7) + 1;
    show(k / cfg.sampleHz);
  }
  $('prev').onclick = () => step(-1);
  $('next').onclick = () => step(1);
  document.onkeydown = (e) => {
    if (
      busy ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      document.querySelector('dialog[open]') ||
      ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)
    )
      return;
    if (e.key === 'Escape') setDrawing(false);
    if (e.code === 'Space' && e.target.tagName !== 'BUTTON') {
      e.preventDefault();
      togglePlayback();
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      step(e.key === 'ArrowLeft' ? -1 : 1);
    }
  };
  window.addEventListener('resize', () => {
    axis();
    dim();
  });
  startDemo();
})();

// Optional UI smoke test. See CONTRIBUTING.md for setup.
'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const fs = require('node:fs/promises');
const { execFileSync } = require('node:child_process');
const os = require('node:os');
const root = path.join(__dirname, '..');
const asset = (name) => path.join(root, 'examples', name);
const index = path.join(root, 'index.html');
const challenge = path.join(root, 'challenge', 'index.html');
const assetVersion = '?v=' + require('../package.json').version;

// Keep file:// as the default. Managed browsers can instead load the same
// bytes via Playwright's in-memory routes, without starting a web server.
async function openApp(page, entry, outbound) {
  const local = new Map();
  let url = pathToFileURL(entry).href;
  if (process.env.CUTFENCE_TEST_HTTP === '1') {
    url = entry === challenge ? 'http://localhost/challenge/index.html' : 'http://localhost/index.html';
    local.set(url, entry);
    if (entry === challenge)
      local.set(new URL('../examples/scene.js' + assetVersion, url).href, asset('scene.js'));
    if (entry === index) {
      for (const file of [
        'src/app.css',
        'src/core.js',
        'src/audio.js',
        'src/report.js',
        'examples/scene.js',
        'src/card.js',
        'src/inspector.js',
        'src/app.js',
      ]) {
        local.set(new URL(file + assetVersion, url).href, path.join(root, file));
      }
    }
  }
  await page.route(/^https?:/, (route) => {
    const request = route.request();
    const file = local.get(request.url());
    if (file && request.method() === 'GET') {
      local.delete(request.url());
      return route.fulfill({ path: file });
    }
    outbound.push(request.url());
    return route.abort();
  });
  await page.goto(url);
  assert.equal(local.size, 0, 'Expected all static assets to load');
  const versions = await page.locator('script[src], link[rel=stylesheet]').evaluateAll((nodes) =>
    nodes.map((el) => new URL(el.src || el.href).search),
  );
  assert.equal(versions.length, entry === challenge ? 1 : entry === index ? 8 : 0);
  for (const query of versions) assert.equal(query, assetVersion, 'Stale static asset version');
}

async function checkFeedback(page, demo) {
  const version = require('../package.json').version;
  const context = 'CutFence v' + version + (demo ? ' · 内置示例' : ' · Local videos');
  const message = demo ? '用放大复核看清了错别字。' : 'I found the subtitle export.';
  // Keep clipboard tests isolated from any real clipboard and permission prompts.
  await page.evaluate((allow) => {
    window.writes = [];
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        async writeText(text) {
          if (!allow) throw new Error('Permission denied');
          window.writes.push(text);
        },
      },
    });
  }, demo);
  await page.click('#giveFeedback');
  assert.equal(await page.innerText('#feedbackTitle'), demo ? '试用反馈' : 'Share feedback');
  assert.equal(await page.innerText('#feedbackContext'), context);
  assert.equal(await page.inputValue('#feedbackText'), '');
  await page.fill('#feedbackText', '  ');
  assert(await page.isDisabled('#copyFeedback'));
  await page.fill('#feedbackText', message);
  assert.deepEqual(await page.evaluate(() => window.writes), []);
  assert.equal(
    await page.getAttribute('#feedbackDialog a', 'href'),
    'https://github.com/yj9461947-web/cutfence/issues/new?template=experience.md',
  );
  const expected = context + '\n' + message;
  await page.click('#copyFeedback');
  if (demo) {
    assert.deepEqual(await page.evaluate(() => window.writes), [expected]);
    assert.match(await page.innerText('#feedbackStatus'), /已复制/);
    await page.fill('#feedbackText', message + '!');
    assert.equal(await page.innerText('#feedbackStatus'), '');
  } else {
    await page.waitForSelector('#manual');
    assert.equal(await page.inputValue('#prompt'), expected);
    await page.click('#manual .close');
  }
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    assert(await page.locator('#feedbackDialog').evaluate((d) => d.scrollWidth <= d.clientWidth));
    assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  }
  await page.keyboard.press('Escape');
  assert(await page.isHidden('#feedbackDialog'));
  if (demo) {
    await page.click('#copy');
    const brief = await page.evaluate(() => window.writes[1]);
    assert.match(brief, /恢复瓶身的原色/);
    assert(!brief.includes(message));
  }
  await page.evaluate(() => {
    delete navigator.clipboard;
    delete window.writes;
  });
}

// Review changes are kept until a new scan can safely replace them.
async function checkRescan(page, ready) {
  const prompts = [];
  const decline = async (dialog) => {
    prompts.push(dialog.type());
    await dialog.dismiss();
  };
  page.on('dialog', decline);
  const checkNote = async () => {
    assert.equal(await page.locator('.note').count(), 1);
    assert.equal(await page.inputValue('.note'), '恢复瓶身的原色，保留新的价格。');
    assert.equal(await page.inputValue('.verdict'), 'fix');
    assert.equal(await page.getAttribute('[data-filter="fix"]', 'aria-pressed'), 'true');
    assert(await page.isEnabled('#copy'));
  };
  await page.click('[data-filter="fix"]');
  await page.click('#settings');
  await page.click('#config [type=submit]');
  assert(!(await page.isVisible('#options')));
  assert(await page.isDisabled('#undo'));
  await checkNote();

  // Changing the interface language must not redraw the sample with
  // different glyphs and invalidate the review.
  await page.click('#lang');
  assert.equal(await page.getAttribute('html', 'lang'), 'en');
  await page.click('#scan');
  await ready();
  await checkNote();
  assert.deepEqual(prompts, []);
  await page.click('#lang');
  await page.click('#scan');
  await ready();
  await checkNote();
  const position = await page.inputValue('#seek');
  // Cancel in the same task, before the final UI yield can finish.
  await page.evaluate(() => {
    document.getElementById('scan').click();
    document.getElementById('scan').click();
  });
  await ready();
  assert.match(await page.innerText('#alert'), /取消.*上次/);
  assert.equal(await page.inputValue('#seek'), position);
  await checkNote();

  await page.evaluate(() => {
    const original = window.CutFenceScene.draw;
    window.CutFenceScene.draw = () => {
      window.CutFenceScene.draw = original;
      throw new Error('Frame unavailable');
    };
  });
  await page.click('#scan');
  await ready();
  assert.match(await page.innerText('#alert'), /Frame unavailable.*上次/);
  await checkNote();
  assert.deepEqual(prompts, []);

  // A different scan must not silently replace unfinished work.
  await page.evaluate(() => {
    window.drawBeforeTest = window.CutFenceScene.draw;
    window.CutFenceScene.draw = (ctx, t) => window.drawBeforeTest(ctx, t, false);
  });
  await page.click('#scan');
  await ready();
  await page.evaluate(() => {
    window.CutFenceScene.draw = window.drawBeforeTest;
    delete window.drawBeforeTest;
  });
  page.off('dialog', decline);
  assert.deepEqual(prompts, ['confirm']);
  assert.match(await page.innerText('#alert'), /结果有变化.*上次/);
  await checkNote();
  await page.click('[data-filter="all"]');
  assert.equal(await page.locator('.verdict').last().inputValue(), 'keep');
  await page.click('#scan');
  await ready();
}

async function checkChallenge(browser, outbound) {
  const page = await browser.newPage({ locale: 'zh-CN', viewport: { width: 320, height: 740 } });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  await openApp(page, challenge, outbound);
  assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  assert.equal(await page.innerText('#language'), 'EN');
  await page.click('#play');
  await page.waitForFunction(() => Number(document.getElementById('scrub').value) > 0);
  await page.click('button[data-key=color]');
  assert(await page.isDisabled('#grade'));
  await page.click('button[data-key=spelling]');
  await page.click('#grade');
  assert.match(await page.innerText('#summary'), /答对 2/);
  assert.equal(await page.inputValue('#scrub'), '2.75');
  await page.locator('.reveal').last().click();
  assert.equal(await page.inputValue('#scrub'), '6');
  await page.click('#language');
  assert.match(await page.innerText('#summary'), /2 .*correct/);
  await page.click('#clear');
  assert.equal(await page.inputValue('#scrub'), '0');
  assert(await page.isDisabled('#grade'));
  assert.equal(await page.getAttribute('a[data-key=launch]', 'href'), '../');
  assert.deepEqual(errors, []);
  await page.close();
}

async function smoke() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'cutfence-web-'));
  const errors = [],
    outbound = [];
  try {
    const page = await browser.newPage({ locale: 'zh-CN', viewport: { width: 1280, height: 900 } });
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') console.error(msg.text());
    });
    page.setDefaultTimeout(15000);
    const ready = () => page.waitForSelector('#progress', { state: 'hidden' });
    const download = async (id) => {
      const done = page.waitForEvent('download');
      await page.click('#' + id);
      const file = await done;
      return fs.readFile(await file.path(), 'utf8');
    };
    const openPair = async (a, b) => {
      await page.click('#open');
      await page.setInputFiles('#fileA', a);
      await page.setInputFiles('#fileB', b);
      await page.click('#load');
      await page.waitForSelector('#picker', { state: 'hidden' });
    };
    const audioClip = (name, quiet) => {
      const out = path.join(temp, name + '.webm');
      execFileSync('ffmpeg', [
        '-hide_banner',
        '-v',
        'error',
        '-nostdin',
        '-i',
        asset('baseline.webm'),
        '-f',
        'lavfi',
        '-i',
        'sine=f=440:d=3:r=48000',
        '-map',
        '0:v:0',
        '-map',
        '1:a:0',
        '-t',
        '3',
        '-c:v',
        'copy',
        '-af',
        quiet ? "volume=0:enable='between(t,1,2)'" : 'anull',
        '-c:a',
        'libopus',
        out,
      ]);
      return out;
    };
    const issues = page.locator('.issue');
    await openApp(page, process.argv[2] ? path.resolve(process.argv[2]) : index, outbound);
    await ready();
    assert.equal(await issues.count(), 2);
    assert.equal(await page.innerText('.build'), require('../package.json').version);
    const filter = (name) => page.click('[data-filter="' + name + '"]');
    const inspect = async (index) => {
      await page.click('[data-detail="' + index + '"]');
      await page.waitForSelector('#detailStatus', { state: 'hidden' });
      assert(await page.isVisible('#inspector'));
    };
    const detailPixels = () =>
      page.evaluate(() =>
        ['detailA', 'detailB'].map((id) => {
          const c = document.getElementById(id);
          const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
          let sum = 0;
          for (let i = 0; i < d.length; i += 1012) sum += d[i] + 3 * d[i + 1] + 7 * d[i + 2];
          return sum;
        }),
      );
    const closeDetail = async () => {
      await page.click('#finish');
      await page.waitForSelector('#inspector', { state: 'hidden' });
      await page.waitForFunction(
        () =>
          document.querySelector('#detailA').getContext('2d').getImageData(640, 360, 1, 1)
            .data[3] === 0,
      );
    };
    await filter('pending');
    await inspect(0);
    assert(await page.isDisabled('#backIssue'));
    const bottle = await detailPixels();
    assert(bottle[0] > 0 && bottle[1] > 0 && bottle[1] !== bottle[0]);
    await page.selectOption('#detailVerdict', 'keep');
    await page.fill('#detailNote', '允许变色');
    await page.click('#nextIssue');
    assert(await page.isDisabled('#nextIssue'));
    assert.match(await page.innerText('#peakB'), /^00:05/);
    const text = await detailPixels();
    assert.notDeepEqual(text, bottle);
    await page.selectOption('#zoom', '4');
    const magnified = await detailPixels();
    await page.focus('#detailA');
    await page.keyboard.press('ArrowRight');
    const shifted = await detailPixels();
    assert(shifted.every((sum, i) => sum !== magnified[i]));
    const preview = await page.locator('#detailB').boundingBox();
    await page.mouse.move(preview.x + 45, preview.y + 40);
    await page.mouse.down();
    await page.mouse.move(preview.x + 100, preview.y + 80);
    await page.mouse.up();
    const panned = await detailPixels();
    assert(panned.every((sum, i) => sum !== shifted[i]));
    await page.click('#recenter');
    assert.deepEqual(await detailPixels(), text);
    await page.selectOption('#detailVerdict', 'fix');
    await page.fill('#detailNote', '把 Soliel 改回 Soleil');
    await closeDetail();
    await page.waitForFunction(() =>
      document.querySelector('#progressText').textContent.endsWith('2/2'),
    );
    assert.equal(await issues.count(), 0);
    await filter('fix');
    assert.equal(await issues.count(), 1);
    assert.equal(await page.inputValue('.note'), '把 Soliel 改回 Soleil');
    await page.click('#export');
    const subtitles = await download('subtitles');
    assert.match(subtitles, /00:00:05,500 --> 00:00:06,500/);
    assert.match(subtitles, /#02 · 需修复 · 左侧/);
    assert.match(subtitles, /把 Soliel 改回 Soleil/);
    assert.doesNotMatch(subtitles, /#01|允许变色|soleil-v1/);
    await page.click('#downloads .close');
    await page.selectOption('.verdict', 'keep');
    assert.equal(await issues.count(), 0);
    await page.click('#export');
    assert(await page.isDisabled('#subtitles'));
    await page.click('#downloads .close');
    await filter('all');
    assert.equal(await issues.count(), 2);
    for (const el of await page.locator('.verdict').all()) await el.selectOption('pending');
    for (const el of await page.locator('.note').all()) await el.fill('');
    await issues.nth(1).click();
    assert.match(await page.innerText('#time'), /^00:0[56]/);
    await page.click('#heat');
    assert(await page.isVisible('#heatmap'));
    await page.click('#export');
    assert.match(await download('png'), /PNG/);
    assert.match(await download('md'), /00:02\.000/);
    const report = JSON.parse(await download('report'));
    assert.equal(report.flagged, 10);
    assert.deepEqual(JSON.parse(await download('saveRules')), require('../examples/rules.json'));
    await page.click('#downloads .close');
    await page.click('#wipe');
    assert(await page.isVisible('#wipeViewer'));
    await page.fill('#mixRange', '72');
    assert.equal(await page.locator('#divider').evaluate((el) => el.style.left), '72%');
    await page.click('#wipe');
    await page.locator('.verdict').first().selectOption('fix');
    await page.locator('.note').first().fill('恢复瓶身的原色，保留新的价格。');
    await page.locator('.verdict').last().selectOption('keep');
    await checkFeedback(page, true);
    await checkRescan(page, ready);
    page.once('dialog', (dialog) => dialog.dismiss());
    await page.selectOption('#preset', 'noisy');
    assert.equal(await page.inputValue('#preset'), '');
    assert.match(await page.innerText('#ruleInfo'), /4 Hz/);
    await page.click('#export');
    const session = await download('report');
    assert.doesNotMatch(session, /用放大复核看清了错别字/);
    assert.equal(JSON.parse(session).spans[0].review.decision, 'fix');
    const print = await download('webReport');
    assert.match(print, /恢复瓶身的原色/);
    const doc = await browser.newPage();
    await doc.setContent(print);
    assert.equal(await doc.locator('img').count(), 2);
    assert(
      await doc.evaluate(() =>
        Array.from(document.images).every((x) => x.complete && x.naturalWidth > 0),
      ),
    );
    await doc.close();
    await page.click('#demo');
    await ready();
    assert.equal(await page.locator('.note').first().inputValue(), '');
    const importReview = (json) =>
      page.setInputFiles('#json', {
        name: 'session.json',
        mimeType: 'application/json',
        buffer: Buffer.from(json),
      });
    // Same time and number of pixels, but a different patch location.
    const moved = JSON.parse(session);
    moved.spans[1].boxes[0].x += 0.1;
    await importReview(JSON.stringify(moved));
    await page.waitForFunction(() => document.querySelector('#toast').textContent.includes('未套用'));
    assert.equal(await page.locator('.verdict').first().inputValue(), 'pending');
    assert.equal(await page.locator('.note').first().inputValue(), '');
    await importReview(session);
    await page.waitForFunction(() => document.querySelector('.verdict')?.value === 'fix');
    assert.equal(
      await page.locator('.note').first().inputValue(),
      '恢复瓶身的原色，保留新的价格。',
    );
    await page.selectOption('#preset', 'noisy');
    assert.match(await page.innerText('#ruleInfo'), /6 Hz/);
    await page.click('#undo');
    assert.match(await page.innerText('#ruleInfo'), /4 Hz/);
    await page.click('#draw');
    const b = await page.locator('#surfaceA').boundingBox();
    await page.mouse.move(b.x + b.width * 0.04, b.y + b.height * 0.25);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width * 0.47, b.y + b.height * 0.61);
    await page.mouse.up();
    assert.equal(await page.locator('.region').count(), 2);
    assert(await page.isDisabled('#copy'));
    await page.click('#scan');
    await ready();
    assert.equal(await issues.count(), 1);
    await page.click('#lang');
    assert.equal(await page.innerText('#open'), 'Open videos');
    await inspect(0);
    for (const width of [320, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      await page.waitForTimeout(100);
      assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
      assert(
        await page.evaluate(() => {
          const el = document.getElementById('inspector');
          return (
            el.scrollWidth <= el.clientWidth &&
            document.getElementById('detailB').getBoundingClientRect().right <= innerWidth
          );
        }),
      );
      assert(
        await page.evaluate(
          () => document.getElementById('viewB').getBoundingClientRect().right <= innerWidth,
        ),
      );
    }
    await closeDetail();
    await openPair(asset('baseline.webm'), asset('revision.webm'));
    await checkFeedback(page, false);
    await page.setInputFiles('#json', asset('rules.json'));
    await page.waitForSelector('.region');
    await page.click('#scan');
    await ready();
    await page.click('#export');
    const real = JSON.parse(await download('report'));
    await page.click('#downloads .close');
    console.log('Encoded video spans:', real.spans);
    assert.deepEqual(
      real.spans.map((s) => [s.start, s.end]),
      [
        [2, 3.5],
        [5.5, 6.5],
      ],
    );
    await inspect(1);
    const realPixels = await detailPixels();
    assert(realPixels[0] > 0 && realPixels[1] > 0 && realPixels[0] !== realPixels[1]);
    await closeDetail();
    await page.click('#export');
    assert.match(await download('subtitles'), /#02 · Pending · left/);
    await page.click('#downloads .close');
    await openPair(asset('baseline.webm'), asset('baseline.webm'));
    await page.click('#scan');
    await ready();
    assert.equal(await issues.count(), 0);
    assert.equal(await page.innerText('#count'), 'Below threshold');
    await page.click('#settings');
    await page.fill('[name=offsetMs]', '200');
    await page.click('[type=submit]');
    assert.equal(await page.innerText('#ruler span:last-child'), '7.8s');
    assert(Math.abs(+(await page.getAttribute('#seek', 'max')) - 7.8) < 0.001);
    await page.click('#settings');
    await page.fill('[name=offsetMs]', '9000');
    await page.click('[type=submit]');
    assert.match(await page.innerText('#settingsError'), /No overlapping/);
    await page.click('#defaults');
    await page.fill('[name=sampleHz]', '60');
    await page.click('[type=submit]');
    await page.click('#scan');
    await page.click('#scan');
    await ready();
    assert(await page.isDisabled('#copy'));
    assert.match(await page.innerText('#alert'), /cancelled/i);
    // Confirm that browsers without a frame-presentation callback retain a seeked fallback.
    await page.evaluate(() => {
      Object.defineProperty(HTMLVideoElement.prototype, 'requestVideoFrameCallback', {
        value: undefined,
      });
    });
    await openPair(audioClip('original', false), audioClip('quiet', true));
    await page.click('#settings');
    await page.check('[name=audio]');
    await page.click('[type=submit]');
    await page.click('#scan');
    await ready();
    await page.click('#export');
    assert(await page.isDisabled('#subtitles'));
    const av = JSON.parse(await download('report'));
    console.log('Audio windows', av.audio);
    assert.equal(av.audio.mode, 'levels');
    assert.ok(av.audio.spans.some((s) => s.kind === 'quieter' && s.start <= 1.2 && s.end >= 1.9));
    assert.equal(av.flagged, 0);
    assert.equal(av.status, 'review');
    assert.deepEqual(errors, []);
    if (process.argv[2]) {
      // The hosted page should still give a clean offline download after edits.
      const hosted = await browser.newPage({ locale: 'en-US' });
      const bundle = await fs.readFile(path.resolve(process.argv[2]));
      const artifact = path.join(temp, 'hosted.html');
      const pageBytes = execFileSync(process.execPath, [
        path.join(root, 'bin/standalone.cjs'),
        '--hosted',
      ]);
      await fs.writeFile(artifact, pageBytes);
      await hosted.context().setOffline(true);
      await openApp(hosted, artifact, outbound);
      await hosted.waitForSelector('.note');
      await hosted.locator('.note').first().fill('Confidential test note');
      const offline = hosted.locator('#offline');
      assert.equal(await offline.innerText(), 'Download offline HTML');
      const downloaded = hosted.waitForEvent('download', { timeout: 10000 });
      await offline.click();
      const copy = await downloaded;
      assert.equal(
        copy.suggestedFilename(),
        'CutFence-v' + require('../package.json').version + '.html',
      );
      assert.deepEqual(await fs.readFile(await copy.path()), bundle);
      await hosted.close();
    } else {
      await checkChallenge(browser, outbound);
    }
    assert.deepEqual(outbound, []);
    console.log('Browser checks passed.');
  } finally {
    await browser.close();
    await fs.rm(temp, { recursive: true, force: true });
  }
}
smoke().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

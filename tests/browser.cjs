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

async function smoke() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'cutfence-web-'));
  const errors = [],
    outbound = [];
  try {
    const page = await browser.newPage({ locale: 'zh-CN', viewport: { width: 1280, height: 900 } });
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('request', (req) => {
      if (/^https?:/.test(req.url())) outbound.push(req.url());
    });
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
    await page.goto(pathToFileURL(path.resolve(process.argv[2] || path.join(root, 'index.html'))).href);
    await ready();
    assert.equal(await issues.count(), 2);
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
    await page.click('#export');
    const session = await download('report');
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
    await page.setInputFiles('#json', {
      name: 'session.json',
      mimeType: 'application/json',
      buffer: Buffer.from(session),
    });
    await page.waitForFunction(() => document.querySelector('.verdict')?.value === 'fix');
    assert.equal(await page.locator('.note').first().inputValue(), '恢复瓶身的原色，保留新的价格。');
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
    for (const width of [390, 768, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      await page.waitForTimeout(100);
      assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
      assert(
        await page.evaluate(
          () => document.getElementById('viewB').getBoundingClientRect().right <= innerWidth,
        ),
      );
    }
    await openPair(asset('baseline.webm'), asset('revision.webm'));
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
    await openPair(asset('baseline.webm'), asset('baseline.webm'));
    await page.click('#scan');
    await ready();
    assert.equal(await issues.count(), 0);
    assert.equal(await page.innerText('#count'), 'Below threshold');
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
    await openPair(audioClip('original', false), audioClip('quiet', true));
    await page.click('#settings');
    await page.check('[name=audio]');
    await page.click('[type=submit]');
    await page.click('#scan');
    await ready();
    await page.click('#export');
    const av = JSON.parse(await download('report'));
    console.log('Audio windows', av.audio);
    assert.equal(av.audio.mode, 'levels');
    assert.ok(av.audio.spans.some((s) => s.kind === 'quieter' && s.start <= 1.2 && s.end >= 1.9));
    assert.equal(av.flagged, 0);
    assert.equal(av.status, 'review');
    assert.deepEqual(outbound, []);
    assert.deepEqual(errors, []);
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

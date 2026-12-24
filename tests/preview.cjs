// Record the bundled synthetic demo only. This never opens a file picker or real footage.
'use strict';
const { chromium } = require('playwright');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const root = path.join(__dirname, '..');

async function record() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'cutfence-preview-'));
  try {
    const ui = await browser.newPage({ viewport: { width: 1120, height: 940 }, locale: 'en-US' });
    ui.setDefaultTimeout(10000);
    await ui.goto(pathToFileURL(path.join(root, 'index.html')).href);
    await ui.waitForSelector('.inspectButton');
    const card = await browser.newPage({ viewport: { width: 1080, height: 626 } });
    await card.setContent(`<!DOCTYPE html><html lang="en"><style>
    * { box-sizing:border-box }
    body { padding:0 24px;margin:0;color:#f4f6f8;background:#101114;font:18px Arial,sans-serif }
    header,.brand { display:flex;align-items:center;gap:12px }
    header { height:80px;gap:24px }
    .brand { font-size:27px;font-weight:700;letter-spacing:-1px }
    .brand svg { color:#85e6c1 }
    #headline { border-left:1px solid #40434b;padding-left:24px;font-size:22px;letter-spacing:-.25px }
    #step { margin-left:auto;color:#85e6c1;font:18px monospace }
    img { width:100%;height:514px;object-fit:contain;display:block }
    footer { display:flex;gap:7px;padding-top:12px }
    i { height:4px;flex:1;border-radius:5px;background:#303238 }
    i.done { background:#85e6c1 }
    </style><header><div class="brand"></div><div id="headline"></div><div id="step"></div></header>
    <img alt=""><footer><i></i><i></i><i></i><i></i></footer></html>`);
    await card.locator('.brand').evaluate(
      (el, value) => {
        el.innerHTML = value;
      },
      await ui.locator('.brand').innerHTML(),
    );
    let tick = 0;
    // Keep long holds on precisely the same image to limit the GIF size.
    async function shot(step, title, target, ticks) {
      const bytes = await ui.locator(target).screenshot({ animations: 'disabled' });
      await card.evaluate(
        async ({ step, title, src }) => {
          document.querySelector('#headline').textContent = title;
          document.querySelector('#step').textContent = '0' + step + ' / 04';
          document
            .querySelectorAll('i')
            .forEach((bar, i) => bar.classList.toggle('done', i < step));
          const img = document.querySelector('img');
          img.src = src;
          await img.decode();
        },
        { step, title, src: 'data:image/png;base64,' + bytes.toString('base64') },
      );
      const file = () => path.join(dir, String(tick++).padStart(4, '0') + '.png');
      const first = file();
      await card.screenshot({ path: first });
      for (let i = 1; i < ticks; i++) await fs.copyFile(first, file());
    }
    async function seek(t) {
      await ui.locator('#seek').fill(String(t));
    }
    const intro = 'The brief is simple. Change $48 to $38.';
    const bottle = 'The price is right. The perfume turned blue.';
    const typo = 'One more change. Can you spot it?';
    await seek(1.25);
    await shot(1, intro, '.stage', 10);
    for (const t of [1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.25]) {
      await seek(t);
      await shot(t < 2 ? 1 : 2, t < 2 ? intro : bottle, '.stage', t === 3.25 ? 9 : 1);
    }
    await ui.locator('.issue').nth(1).click();
    await shot(3, typo, '.stage', 9);
    await ui.click('[data-detail="1"]');
    const title = 'Zoom in, leave a note and export a review track.';
    await ui.mouse.move(0, 0);
    await shot(4, title, '#inspector', 7);
    await ui.selectOption('#detailVerdict', 'fix');
    for (const str of ['Correct', 'Correct “Soliel”', 'Correct “Soliel” to “Soleil”.']) {
      await ui.fill('#detailNote', str);
      await ui.locator('#detailNote').blur();
      await shot(4, title, '#inspector', str.endsWith('.') ? 14 : 2);
    }
    execFileSync(
      'ffmpeg',
      [
        '-hide_banner',
        '-loglevel',
        'error',
        '-nostdin',
        '-y',
        '-framerate',
        '6',
        '-i',
        path.join(dir, '%04d.png'),
        '-filter_complex',
        'scale=972:-2:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle',
        '-loop',
        '0',
        path.join(root, 'docs', 'walkthrough.gif'),
      ],
      { timeout: 90000 },
    );
  } finally {
    await browser.close();
    await fs.rm(dir, { recursive: true, force: true });
  }
}
record().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

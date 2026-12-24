// Capture the live renderer with the same camera, lens, light and viewport in each row.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const out = path.resolve(process.argv[2] || '../planet-check');
const url = pathToFileURL(path.resolve(process.argv[3] || 'dist/index.html')).href;
const mobile = process.argv.includes('--touch');
fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] });
  const errors = [];
  try {
    const page = await b.newPage({
      offline: true,
      reducedMotion: 'reduce',
      isMobile: mobile,
      hasTouch: mobile,
      viewport: mobile ? { width: 320, height: 568 } : { width: 1280, height: 800 },
    });
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('request', (req) => {
      if (/^https?:/.test(req.url())) errors.push(req.url());
    });
    page.setDefaultTimeout(8000);
    const click = (q) => page.locator(q)[mobile ? 'tap' : 'click']();
    const shot = async (name, clip) => {
      await page.mouse.move(2, 2);
      await page.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
      );
      await page.waitForTimeout(135);
      await page.screenshot({ path: path.join(out, name + '.jpg'), quality: 95, clip });
    };
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready);
    assert(!(await page.locator('#flat').count()));
    const view = (v) => click('[data-view="' + v + '"]:is(button)');
    const level = (n) => click('[data-level="' + n + '"]');
    const choose = (id) => page.selectOption('#buildingList', String(id));
    if (mobile) {
      for (const [width, height] of [
        [320, 568],
        [390, 844],
        [568, 320],
        [844, 390],
      ]) {
        await page.setViewportSize({ width, height });
        await shot('start-' + width);
        await click('#inspect');
        await shot('first-' + width);
        await level(5);
        await shot('level-' + width);
        await click('#uniform');
        await shot('globe-' + width);
        await view('walk');
        await shot('foot-' + width);
        await click('#leaveInspection');
        await click('#projects');
        await shot('form-' + width);
        await click('.xclose');
      }
    } else {
      const rows = [];
      await shot('start');
      await click('#inspect');
      for (const id of [3, 0, 1, 2, 4, 5]) {
        if (id !== 3) await choose(id);
        const row = [];
        for (let l = 1; l <= 5; l++) {
          if (id !== 3 || l !== 1) await level(l);
          assert.equal(await page.locator('[data-level="' + l + '"]').getAttribute('aria-pressed'), 'true');
          const name = await page.locator('.levelInfo b').textContent();
          row.push(name);
          await shot('model-' + id + '-' + l, { x: 103, y: 0, width: 710, height: 800 });
          if (id === 3 && (l === 5 || l === 1)) await shot('cinema-' + l);
        }
        rows.push(row);
        console.log(id, row.join(' / '));
      }
      fs.writeFileSync(path.join(out, 'titles.json'), JSON.stringify(rows));
      await choose(3);
      for (const scene of ['all', 'mixed']) {
        if (scene === 'mixed') {
          for (const [i, n] of [
            [1, 2],
            [5, 1],
            [4, 3],
            [2, 4],
            [0, 2],
          ]) {
            await choose(i);
            await level(n);
          }
          await choose(3);
        }
        for (const light of ['day', 'night']) {
          await view('globe');
          await shot(scene + '-' + light);
          await view('walk');
          await shot(scene + '-walk-' + light);
          await view('close');
          await click('#lightPreview');
        }
      }
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

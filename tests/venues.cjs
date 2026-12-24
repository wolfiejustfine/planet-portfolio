// Optional integration test. Install Playwright separately and build the HTML before running.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 828 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(7500);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 250));
    });
    await page.context().setOffline(true);
    await require('./fixture.cjs')(page,Number(process.argv[2]||0));
    await page.goto(pathToFileURL(path.resolve(__dirname, '../dist/index.html')).href);
    assert.equal(await page.locator('#flat').count(), 0, 'WebGL 2 unavailable');
    const press = (key) => page.keyboard.press(key);
    const click = (q) => page.locator(q).click();
    const ids = ['author', 'arcade', 'lab', 'movie', 'studio', 'exhibition'];
    // Wait for the camera to settle even when rendering runs on software WebGL.
    async function settled() {
      await page.waitForTimeout(225);
      await page.evaluate(
        () =>
          new Promise((resolve) => {
            let left = 4;
            const frame = () => (--left ? requestAnimationFrame(frame) : resolve());
            requestAnimationFrame(frame);
          }),
      );
    }
    async function check(id) {
      await page.locator('dialog.sheet[open]').waitFor();
      assert.equal(new URL(page.url()).hash, '#' + id);
      await settled();
      await press('Escape');
      await page.locator('dialog[open]').waitFor({ state: 'hidden' });
      await settled();
    }
    for (const [i, id] of ids.entries()) {
      await press('m');
      await click('.directions button:last-child');
      const selector = '[data-building="' + i + '"]';
      const label = await page.locator(selector + ' b').textContent();
      await click(selector);
      await page.locator('#enter').waitFor();
      assert((await page.locator('#enter').innerText()).startsWith(label), label);
      await press('e');
      await check(id);
      // The camera is centred on the path. Exercise roof, sign and door at all six venues.
      // Both the cinema and gallery at level 2 have an open gap between their roofs.
      const twin=(i===3||i===5) && +process.argv[2]===2;
      if(twin){
        await page.mouse.move(683,278);
        await settled();
        assert.equal(await page.locator('.marker.hot').count(),0,'No invisible bridge between roofs');
      }
      for (const [x, y] of [
        ...(twin ? [[627,278],[735,278]] : [[683,278]]),
        [683, 338],
        [683, 406],
      ]) {
        await page.mouse.move(x, y);
        await page.locator('.marker.hot').waitFor({ state: 'attached' });
        await page.locator('#view').click({ position: { x, y } });
        await check(id);
      }
      console.log(label, 'OK');
    }
    await press('n');
    await press('m');
    await click('.directions button:first-child');
    await click('[data-spot="1"]');
    await page.waitForTimeout(320);
    assert(await page.locator('body.walking.dark').count());
    await press('r');
    await page.waitForTimeout(300);
    assert.equal(await page.locator('body.walking').count(), 0);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

// Regenerate the offline 2D layers from the actual level geometry after a build.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const out = path.resolve(__dirname, '../src/maps');
const file = pathToFileURL(path.resolve(__dirname, '../dist/index.html')).href;
(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
  try {
    fs.mkdirSync(out, { recursive: true });
    const p = await b.newPage({
      offline: true,
      reducedMotion: 'reduce',
      viewport: { width: 980, height: 980 },
    });
    await p.goto(file);
    for (let done = 0; done <= 6; done++) {
      await p.evaluate((done) => {
        localStorage.setItem(
          'planet.course.v2.demo',
          JSON.stringify({
            version: 2,
            done,
            name: 'Автор',
            planet: 'Моя планета',
            decor: 0,
          }),
        );
      }, done);
      await p.reload();
      assert.equal(await p.locator('#flat').count(), 0);
      await p.evaluate(() => document.fonts.ready);
      for (const light of ['day', 'night']) {
        if (light === 'night') await p.click('#night');
        await p.waitForTimeout(510);
        const frame = await p.screenshot({
          style: '#hud,#labels{visibility:hidden!important}',
          clip: { x: 50, y: 34, width: 880, height: 880 },
        });
        const webp = await p.evaluate(
          async (url) => {
            const image = new Image();
            image.src = url;
            await image.decode();
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = 880;
            canvas.getContext('2d').drawImage(image, 0, 0);
            return canvas.toDataURL('image/webp', 0.84).split(',')[1];
          },
          'data:image/png;base64,' + frame.toString('base64'),
        );
        fs.writeFileSync(path.join(out, light + done + '.webp'), Buffer.from(webp, 'base64'));
      }
      console.log('2D', done);
    }
  } finally {
    await b.close();
  }
})();

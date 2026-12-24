// Touch interactions on a real WebGL canvas in offline Chrome.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
  try {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 3,
      hasTouch: true,
      isMobile: true,
      reducedMotion: 'reduce',
    });
    p.setDefaultTimeout(11000);
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.context().setOffline(true);
    await p.addInitScript(() => {
      window.draws = 0;
      const proto = WebGL2RenderingContext.prototype,
        draw = proto.drawElements;
      proto.drawElements = function () {
        window.draws++;
        return draw.apply(this, arguments);
      };
    });
    await require('./fixture.cjs')(p);
    await p.goto(pathToFileURL(path.resolve(process.argv[2] || path.join(__dirname, '../dist/index.html'))).href);
    await p.evaluate(() => document.fonts.ready);
    assert(!(await p.locator('#flat').count()));
    const wait = (t) => p.waitForTimeout(t),
      tap = (sel) => p.locator(sel).first().tap();
    const cdp = await p.context().newCDPSession(p);
    const touch = (type, ...points) =>
      cdp.send('Input.dispatchTouchEvent', {
        type: 'touch' + type,
        touchPoints: points.map(([x, y], id) => ({ x, y, id })),
      });
    const draws = () => p.evaluate(() => window.draws);
    await wait(750);
    const steady = await draws();
    assert(steady > 0);
    await wait(350);
    assert.equal(await draws(), steady, 'Repeated draws while reduced motion is idle');
    const positions = () =>
      p.locator('.marker').evaluateAll((nodes) => nodes.map((el) => el.style.translate));
    const before = await positions();
    await touch('Start', [140, 420], [240, 420]);
    await touch('Move', [115, 420], [265, 420]);
    await touch('Move', [90, 420], [290, 420]);
    await touch('End');
    await wait(230);
    assert.notDeepEqual(await positions(), before);
    assert(!(await p.locator('dialog[open]').count()));
    await tap('#reset');
    await wait(250);
    await tap('#walk');
    await wait(250);
    const stick = await p.locator('#stick').boundingBox();
    const held = [stick.x + stick.width / 2, stick.y + stick.height * 0.22];
    const offset = () => p.locator('#stick div').evaluate((el) => el.style.translate);
    await touch('Start', held);
    await touch('Start', held, [180, 410]);
    await touch('Move', held, [280, 370]);
    await wait(130);
    assert(await offset());
    await touch('Cancel');
    await wait(150);
    assert.equal(await offset(), '');
    await touch('Start', held);
    await wait(120);
    assert(await offset());
    await p.setViewportSize({ width: 568, height: 320 });
    await wait(250);
    assert.equal(await offset(), '');
    await touch('Cancel');
    await tap('#sights');
    for (const tab of ['first', 'last']) {
      await tap('.directions button:' + tab + '-child');
      const menu = await p
        .locator('.sights')
        .evaluate((el) => [
          el.scrollHeight - el.clientHeight,
          el.querySelectorAll('.catalogList button').length,
        ]);
      assert.deepEqual(menu, [0, 6]);
    }
    console.log('Pinch, cancellation, two fingers, rotation, both menus and idle OK');
    await tap('.xclose');
    await p.setViewportSize({ width: 390, height: 844 });
    for (let i = 0; i < 6; i++) {
      await tap('#sights');
      await tap('[data-building="' + i + '"]');
      await tap('#enter');
      if (i === 0) await p.locator('#edit').waitFor();
      if (i === 1) {
        for (let n = 1; n <= 9; n++) await tap('[data-num="' + n + '"]');
        assert.equal(await p.locator('#target').textContent(), 'Готово!');
        await tap('#again');
        assert.equal(await p.locator('#board button:disabled').count(), 0);
      }
      if (i === 2) {
        await tap('[data-pal="2"]');
        await tap('#lights');
        assert(await p.locator('body.dark').count());
        assert.equal(await p.locator('[data-pal="2"]').getAttribute('aria-pressed'), 'true');
      }
      if (i === 3) {
        await tap('#play');
        await wait(340);
        assert(Number(await p.locator('#seek').inputValue()) > 0);
        await tap('#play');
      }
      if (i === 4)
        for (const id of ['record', 'upload']) await p.locator('#' + id).waitFor({ state: 'attached' });
      if (i === 5) {
        for (let j = 0; j < 3; j++) await tap('#nextSlide');
        assert.equal(await p.locator('#page').textContent(), '4 из 4');
      }
      await tap('.xclose');
    }
    assert.equal(await p.locator('#seen').textContent(), 'Задания 6/6 · Здания 6/6');
    assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage['planet.course.v3.demo']).seen), [0,1,2,3,4,5]);
    console.log('Six modules, game, palette, night, playback, slides, progress OK');
    await wait(750);
    const previous = await draws();
    const supported = await p.evaluate(() => {
      const canvas = document.querySelector('#view');
      const ext = canvas.getContext('webgl2').getExtension('WEBGL_lose_context');
      if (!ext) return false;
      canvas.addEventListener('webglcontextlost', () => setTimeout(() => ext.restoreContext(), 250), {
        once: true,
      });
      ext.loseContext();
      return true;
    });
    if (supported) {
      await p.waitForFunction((n) => window.draws > n, previous);
      await tap('#overview');
      await wait(400);
      assert(await p.locator('.marker:visible').count());
      console.log('WebGL context restored');
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err.stack?.slice(0, 600));
  process.exitCode = 1;
});

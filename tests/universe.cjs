// Browse every destination in the built offline copy, including the owner's
// own landing star, with the simulation clock advanced by real frame steps.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const url = require('node:url').pathToFileURL(path.resolve(process.argv[2] || 'dist/index.html')).href;
const names = ['Аврора', 'Янтарь', 'Магма', 'Фантазия', 'Неон', 'Океания', 'Моя планета'];
const ids = ['aurora', 'amber', 'magma', 'fantasy', 'neon', 'ocean', 'home'];
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] });
  try {
    const errors = [];
    const page = await browser.newPage({
      offline: true,
      viewport: { width: 1024, height: 640 },
      reducedMotion: 'no-preference',
    });
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (req) => {
      if (/^https?:/.test(req.url())) errors.push(req.url());
    });
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(-600));
    });
    await page.clock.install({ time: new Date('2026-01-02T03:04:05Z') });
    await page.clock.pauseAt(new Date('2026-01-02T03:04:06Z'));
    await page.goto(url);
    const tick = async (frames) => {
      for (let i = 0; i < frames; i++) await page.clock.fastForward(74);
    };
    const button = (q) => page.locator(q);
    const push = (q) =>
      button(q).evaluate((b) => {
        if (!b.getClientRects().length) throw new Error(b.outerHTML.slice(0, 120) + ' hidden');
        b.click();
      });
    const snapshot = () => page.evaluate(() => localStorage.getItem('planet.course.v3.demo'));
    const phase = () => page.evaluate(() => document.body.dataset.flight);
    await tick(3);
    const initial = await snapshot();
    assert(initial);
    for (const [index, id] of ids.entries()) {
      await push('#universe');
      await tick(3);
      await push('#skipRocket');
      await tick(3);
      assert.equal(await phase(), 'orbit');
      if (index === 0) {
        await page.keyboard.down('w');
        await tick(13);
        await page.keyboard.up('w');
        await page.keyboard.down('ArrowLeft');
        await tick(20);
        await page.keyboard.up('ArrowLeft');
        assert.equal(await button('#helm').getAttribute('data-mode'), 'manual');
      }
      await push('#navToggle');
      assert.equal(await button('[data-course]').count(), 7);
      assert.equal(await button('[data-course=' + id + '] b').textContent(), names[index]);
      await push('[data-course=' + id + ']');
      await tick(2);
      await push('#outsideView');
      assert.equal(await button('#outsideView').getAttribute('aria-pressed'), 'true');
      for (let j = 0; j < 135 && (await button('#approach').isHidden()); j++) await tick(1);
      await push('#circleWorld');
      await tick(14);
      assert.equal(await button('#helm').getAttribute('data-mode'), 'orbit');
      assert.equal(await phase(), 'orbit');
      assert.equal(await button('#helm').getAttribute('data-target'), id);
      if (index % 2 === 0) await page.keyboard.press('v');
      await push('#landHere');
      await tick(4);
      assert.equal(await phase(), 'landing');
      await push('#skipRocket');
      await tick(3);
      assert.equal(await phase(), undefined);
      assert.equal(await page.locator('body').getAttribute('data-planet'), id);
      assert.equal(await button('#goHome').isVisible(), id !== 'home');
      assert(await button('#launch').isVisible());
      assert.equal(await button('body').getAttribute('data-landscape'), id);
      assert.equal(await button('.marker:visible').count(), 0);
      assert.match(await button('#byline').textContent(), /Уровень 0/);
      if (id !== 'home') {
        assert((await button('#profile').textContent()).includes(names[index]));
        await push('#profile');
        await tick(3);
        assert(await button('#exploreLand').isVisible());
        assert.match(await button('#modal').textContent(), /пока нет поселений/);
        await push('#exploreLand');
        assert.equal(await button('[data-spot]:visible').count(), 3);
        assert.equal(await button('.directions:visible,[data-building]:visible').count(), 0);
        await page.keyboard.press('Escape');
        await tick(5);
      }
      assert.deepEqual(await snapshot(), initial);
      console.log(id + ' OK');
    }
    await push('#universe');
    await push('#skipRocket');
    await tick(2);
    await page.keyboard.press('h');
    await tick(25);
    await push('#landHere');
    await tick(5);
    assert.equal(await phase(), 'landing');
    await push('#skipRocket');
    await tick(3);
    assert(await button('#launch').isVisible());
    assert.deepEqual(errors, []);
    console.log(
      'Close approach, orbit, camera toggle, all seven landings, same-planet landing and owner isolation OK',
    );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});

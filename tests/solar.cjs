// Exercise a complete automatic day in the actual offline page. The virtual
// clock advances in wall seconds, independent of how fast the GPU draws.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const url = require('node:url').pathToFileURL(path.resolve(process.argv[2] || 'dist/index.html')).href;
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] });
  const errors = [];
  const observe = (p) => {
    p.setDefaultTimeout(9000);
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(-350));
    });
    p.on('request', (req) => {
      if (/^https?:/.test(req.url())) errors.push(req.url());
    });
  };
  try {
    const p = await browser.newPage({
      offline: true,
      reducedMotion: 'no-preference',
      viewport: { width: 1152, height: 648 },
    });
    observe(p);
    await p.clock.install({ time: new Date('2026-01-02T03:04:05Z') });
    await p.clock.pauseAt(new Date('2026-01-02T03:04:07Z'));
    await p.goto(url);
    const tick = (ms) => p.clock.fastForward(ms);
    const key = (k) => p.keyboard.press(k);
    const button = (q) => p.locator(q);
    const push = (q) => button(q).evaluate((b) => b.click());
    const snapshot = () => p.evaluate(() => localStorage.getItem('planet.course.v3.demo'));
    const read = () =>
      p.evaluate(() => {
        const el = (q) => document.querySelector(q);
        return {
          minute: +el('#clockSlider').value,
          phase: el('#timeButton').dataset.phase,
          auto: el('#timeButton').dataset.auto === 'true',
          dawn: +el('#firstLight').style.opacity,
          dusk: +el('#afterglow').style.opacity,
          night: document.body.classList.contains('dark'),
        };
      });
    await tick(160);
    const saved = await snapshot();
    await push('#timeButton');
    const start = await read();
    assert(start.auto && start.dawn > 0.98 && start.phase === 'sunrise');
    const phases = [];
    for (let i = 0; i < 24; i++) {
      await tick(10000);
      const v = await read();
      assert(Math.abs(v.minute - ((start.minute + 60 * (i + 1)) % 1440)) <= 1, JSON.stringify(v));
      if (phases.at(-1) !== v.phase) phases.push(v.phase);
      if (i === 11) assert(v.dusk > 0.98);
      if (i === 17) assert(v.night);
    }
    assert.deepEqual(phases, ['sunrise', 'day', 'sunset', 'night', 'sunrise']);
    assert.equal(await snapshot(), saved);
    await push('#timeAuto');
    const frozen = await read();
    assert(!frozen.auto);
    await tick(40000);
    assert.deepEqual(await read(), frozen);
    await button('#clockSlider').fill('1140');
    await tick(80);
    const twilight = await read();
    assert(Math.abs(twilight.dusk - 0.5) < 0.001 && twilight.minute === 1140);
    await button('#clockSlider').focus();
    await key('c');
    await tick(15000);
    assert((await read()).night);
    await push('#sunrise');
    assert(await button('#timePanel').isHidden());
    await tick(1550);
    assert.equal((await read()).dawn, 1);
    await key('c');
    await tick(10000);
    await push('#timeButton');
    assert.equal((await read()).minute, 420);
    await key('Escape');
    assert(await button('#timePanel').isHidden());
    await key('l');
    await tick(1500);
    assert.equal((await read()).dusk, 1);
    await key('b');
    await tick(1500);
    assert.equal((await read()).dawn, 1);
    await push('#journal');
    await push('#inspect');
    await tick(1800);
    await push('#lightPreview');
    await tick(500);
    await push('#leaveInspection');
    await tick(1600);
    assert.equal((await read()).dawn, 1);
    assert.equal(await snapshot(), saved);
    await key('c');
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await p.waitForTimeout(100);
    await tick(200);
    await push('#timeButton');
    const paused = await read();
    assert(!paused.auto && (await button('#timeAuto').isDisabled()));
    await tick(55000);
    assert.deepEqual(await read(), paused);
    await tick(35000);
    await p.emulateMedia({ reducedMotion: 'no-preference' });
    await p.waitForTimeout(100);
    await tick(120);
    const resumed = await read();
    assert(resumed.auto && Math.abs(resumed.minute - paused.minute) <= 1);
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await p.waitForTimeout(100);
    await push('#sunset');
    await tick(100);
    assert.equal((await read()).dusk, 1);
    await p.close();
    const mobile = await browser.newPage({
      offline: true,
      reducedMotion: 'no-preference',
      isMobile: true,
      hasTouch: true,
      viewport: { width: 390, height: 844 },
    });
    observe(mobile);
    await mobile.goto(url);
    const tap = (q) => mobile.locator(q).tap();
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [568, 320],
      [844, 390],
    ]) {
      await mobile.setViewportSize({ width, height });
      await tap('#timeButton');
      const rect = await mobile.locator('#timePanel').boundingBox();
      assert(
        rect.x >= 0 && rect.y >= 0 && rect.x + rect.width <= width + 1 && rect.y + rect.height <= height + 1,
        JSON.stringify(rect),
      );
      await tap('#clockSlider');
      assert.equal(await mobile.locator('#timeAuto').getAttribute('aria-checked'), 'false');
      await tap('#timeAuto');
      assert.equal(await mobile.locator('#timeAuto').getAttribute('aria-checked'), 'true');
      await tap('#sunrise');
      assert(await mobile.locator('#timePanel').isHidden());
    }
    assert.deepEqual(errors, []);
    console.log(
      '24 h, suspended clock, slider, automatic restart, shortcuts, inspection, reduced motion and four touch sizes OK',
    );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

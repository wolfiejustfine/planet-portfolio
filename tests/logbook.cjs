// Real offline navigation, weather while away and time between page loads.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const url = require('node:url').pathToFileURL(path.resolve(process.argv[2] || 'dist/index.html')).href;
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] });
  try {
    const context = await browser.newContext({
      offline: true,
      reducedMotion: 'no-preference',
      viewport: { width: 1280, height: 720 },
    });
    const errors = [];
    function watch(page) {
      page.setDefaultTimeout(7500);
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('request', (req) => {
        if (/^https?:/.test(req.url())) errors.push(req.url());
      });
    }
    const p = await context.newPage();
    watch(p);
    await p.clock.install({ time: new Date('2026-03-03T11:00:00Z') });
    await p.clock.pauseAt(new Date('2026-03-03T11:00:02Z'));
    const tick = (ms) => p.clock.fastForward(ms);
    const key = (k) => p.keyboard.press(k);
    const click = (q) =>
      p.locator(q).evaluate((b) => {
        if (!b.getClientRects().length) throw Error('Invisible: ' + b.id);
        b.click();
      });
    const row = p.locator('[data-report=aurora]');
    const saved = () => p.evaluate(() => localStorage.getItem('planet.course.v3.demo'));
    const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('planet.weather.v1.demo')));
    await p.goto(url + '#visit/aurora');
    await tick(200);
    const original = await saved();
    assert.equal((await read()).worlds.aurora.depth, 0);
    await click('#goHome');
    await p.locator('#skipCruise').waitFor();
    await click('#skipCruise');
    await tick(800);
    await key('j');
    assert.equal(await p.locator('#reportsList button').count(), 7);
    assert.match(await row.textContent(), /Наст/);
    await key('ArrowDown');
    assert.equal(await p.evaluate(() => document.activeElement.id), 'projects');
    await tick(38000);
    assert.match(await row.textContent(), /Сугробы/);
    await click('[data-report=aurora]');
    await click('#skipRocket');
    await tick(100);
    assert.equal(await p.locator('#helm').getAttribute('data-target'), 'aurora');
    for (let i = 0; i < 130 && (await p.locator('#approach').isHidden()); i++) await tick(75);
    await click('#landHere');
    for (let i = 0; i < 100 && !(await p.locator('body[data-flight=landing]').count()); i++) await tick(75);
    await click('#skipRocket');
    assert.equal(await p.locator('body').getAttribute('data-planet'), 'aurora');
    assert((await read()).worlds.aurora.depth > 0.9);
    assert.equal(await saved(), original);
    // Set a known starting point for the interval with the tab closed.
    await click('#timeButton');
    await click('[data-weather=clear]');
    await tick(113000);
    await p.goto('about:blank');
    await tick(39000);
    await p.goto(url + '#visit/aurora');
    await tick(100);
    assert.equal((await read()).worlds.aurora.mode, 'auto');
    assert((await read()).worlds.aurora.depth > 0.92);
    await key('j');
    assert.match(await row.textContent(), /Сугробы/);
    await key('Escape');
    assert.equal(await p.evaluate(() => document.activeElement.id), 'journal');
    assert.equal(await saved(), original);
    assert.deepEqual(errors, []);
    console.log('Logbook, away snowfall, guided launch, landing, offline recovery and profile isolation OK');
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

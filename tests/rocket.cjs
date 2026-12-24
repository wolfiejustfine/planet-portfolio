// Exercise boarding, the first-person flight, chart, and landing in the offline build.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const file = pathToFileURL(path.resolve(process.argv[2] || 'dist/index.html')).href;
const errors = [];

async function run(browser, options, flat = false) {
  const page = await browser.newPage({ offline: true, ...options });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url());
  });
  page.setDefaultTimeout(9500);
  const el = (s) => page.locator(s);
  const click = (s) => el(s)[options.hasTouch ? 'tap' : 'click']();
  const press = (s) => page.keyboard.press(s);
  const wait = (s) => el(s).waitFor({ state: 'visible' });
  const data = () => page.evaluate(() => JSON.parse(localStorage['planet.course.v3.demo']));
  const phase = async (value) => {
    await page.waitForFunction((value) => (document.body.dataset.flight || '') === value, value);
    assert.equal(await el('#stage').evaluate((n) => n.inert), !!value);
  };
  const cockpit = async (mode) => {
    await page.waitForFunction((mode) => (document.body.dataset.pilot || '') === mode, mode);
    if (!mode) return;
    assert.equal(await el('#view').isVisible(), true);
    assert.equal(await el('#hud').isVisible(), false);
    assert.equal(await el('.jet, .shuttle').filter({ visible: true }).count(), 0);
  };
  const travel = async (key) => {
    await click('[data-world=' + key + ']');
    await click('#depart');
  };
  try {
    if (flat)
      await page.addInitScript(() => {
        const previous = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (name, ...args) {
          return name.startsWith('webgl') ? null : previous.call(this, name, ...args);
        };
      });
    await page.goto(file);
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await el('#flat').count(), Number(flat));
    const prior = await data();
    assert.equal(prior.done, 0);
    if (flat || options.reducedMotion === 'reduce') {
      await click('#universe');
      await wait('#atlas[open]');
      await phase('');
      await cockpit(flat ? '' : 'map');
      await travel('amber');
      await phase('');
      await cockpit('');
      await wait('#goHome');
      if (!flat) await wait('#launch');
      await click('#goHome');
      await wait('#inspect');
      assert.deepEqual(await data(), prior);
      console.log(flat ? '2D flight path OK' : 'Reduced motion OK');
      return;
    }
    await click('#universe');
    await phase('launch');
    await press('Escape');
    await phase('');
    assert.equal(new URL(page.url()).hash, '');
    assert(!(await el('#atlas').isVisible()));
    await click('#walk');
    await wait('#launch');
    if (!options.hasTouch) {
      await page.keyboard.down('w');
      await el('#launch').waitFor({ state: 'hidden' });
      await page.keyboard.up('w');
      await press('e');
      assert.equal(new URL(page.url()).hash, '');
      await click('#reset');
      await wait('#launch');
      await press('e');
    } else await click('#launch');
    await phase('launch');
    for (const k of ['e', 'u', '4', 'm', 'n']) await press(k);
    assert.equal(await el('dialog[open]').count(), 0);
    if (options.hasTouch) await click('#skipRocket');
    else {
      await el('#flightCaption').filter({ hasText: 'Экипаж' }).waitFor();
      await cockpit('launch');
      await el('#flightCaption').filter({ hasText: 'Взлёт' }).waitFor();
    }
    await wait('#atlas[open]');
    await phase('');
    await cockpit('map');
    assert.equal(await el('[data-world]').count(), 3);
    if (options.hasTouch) {
      await page.setViewportSize({ width: 844, height: 390 });
      await wait('[data-world=aurora]');
    }
    await travel('aurora');
    await phase('cruise');
    await cockpit('cruise');
    assert((await el('.transit strong').textContent()).includes('Аврора'));
    await phase('landing');
    await cockpit('landing');
    if (options.hasTouch) await click('#skipRocket');
    await phase('');
    await cockpit('');
    await wait('body.walking.dark[data-planet=aurora] #launch');
    if (options.hasTouch) await page.setViewportSize(options.viewport);
    await click('#launch');
    await click('#skipRocket');
    await travel('amber');
    await click('#skipCruise');
    await phase('');
    await wait('body.walking[data-planet=amber] #launch');
    await press('u');
    await press('Space');
    await travel('home');
    await phase('landing');
    await press('Escape');
    await phase('');
    await wait('body.walking[data-planet=home] #launch');
    assert.deepEqual(await data(), prior);
    await click('#inspect');
    await click('button[data-view=walk]');
    await press('u');
    await press('e');
    assert(await el('#inspection').isVisible());
    assert(!(await el('#launch').isVisible()));
    await click('#leaveInspection');
    await wait('#launch');
    await click('#universe');
    await phase('launch');
    if (!options.hasTouch) await cockpit('launch');
    await page.goBack();
    await cockpit('');
    await phase('');
    await wait('#launch');
    assert.deepEqual(await data(), prior);
    console.log(
      options.hasTouch
        ? 'Touch, rotation, skip, travel between guests and return OK'
        : 'Proximity, E, pilot camera through launch, chart, cruise, landing, history, isolation OK',
    );
  } finally {
    await page.close();
  }
}

(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] });
  try {
    const mobile = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
    await run(b, { viewport: { width: 1280, height: 800 }, reducedMotion: 'no-preference' });
    await run(b, { ...mobile, reducedMotion: 'no-preference' });
    await run(b, { ...mobile, reducedMotion: 'reduce' });
    await run(b, { ...mobile, reducedMotion: 'reduce' }, true);
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

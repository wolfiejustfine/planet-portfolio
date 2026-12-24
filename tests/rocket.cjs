// Exercise the pilot's live course selection and the accessible chart fallback.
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
  page.setDefaultTimeout(19500);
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
  const chartTravel = async (key) => {
    await click('#atlas [data-world=' + key + ']');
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
      await chartTravel('amber');
      await phase('');
      await cockpit('');
      await wait('#goHome');
      if (!flat) await wait('#launch');
      await click('#goHome');
      await wait('body[data-planet=home] #journal');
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
    const orbit = async () => {
      await phase('orbit');
      await cockpit('orbit');
      await wait('#helm');
      assert.equal(await el('dialog[open]').count(), 0);
      assert.equal(await el('#helm [data-world]').count(), 7);
    };
    const pointAt = async (id) => {
      const btn = el('#helm [data-world=' + id + ']');
      await btn.waitFor({ state: 'visible' });
      // A moving body is deliberately never a stable Playwright locator.
      const box = await btn.boundingBox();
      const x = box.x + box.width * 0.5,
        y = box.y + box.height * 0.5;
      if (options.hasTouch) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
      await wait('#helm[data-target=' + id + ']');
      assert((await btn.getAttribute('aria-pressed')) === 'true');
    };
    await orbit();
    const planet = el('#helm [data-world=aurora]');
    await planet.waitFor({ state: 'visible' });
    const before = await planet.boundingBox();
    assert(before.width > 50);
    assert.equal(new URL(page.url()).hash, '#universe');
    if (options.hasTouch) {
      await page.setViewportSize({ width: 844, height: 390 });
      await page.waitForTimeout(260);
    }
    await pointAt('amber');
    await page.waitForTimeout(430);
    assert.equal(new URL(page.url()).hash, '#universe/amber');
    if (options.hasTouch) {
      const session = await page.context().newCDPSession(page);
      const send = (type, x) =>
        session.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y: 200 }] : [] });
      await send('touchStart', 220);
      await send('touchMove', 360);
      await send('touchMove', 550);
      await send('touchEnd');
      await session.detach();
    } else {
      await press('Escape');
      await orbit();
      assert.equal(new URL(page.url()).hash, '#universe');
      await page.keyboard.down('ArrowRight');
      await page.waitForTimeout(500);
      await page.keyboard.up('ArrowRight');
    }
    await wait('#helm[data-mode=manual]');
    await click('#navToggle');
    await click('[data-course=aurora]');
    await wait('#helm[data-target=aurora]');
    assert.equal(new URL(page.url()).hash, '#universe/aurora');
    assert.deepEqual(await data(), prior);
    await wait('#landHere');
    await click('#circleWorld');
    await wait('#helm[data-mode=orbit]');
    await page.waitForTimeout(900);
    await phase('orbit');
    await click('#landHere');
    await phase('landing');
    await cockpit('landing');
    if (options.hasTouch) await click('#skipRocket');
    await phase('');
    await cockpit('');
    await wait('body.walking.dark[data-planet=aurora] #launch');
    if (options.hasTouch) await page.setViewportSize(options.viewport);
    await click('#launch');
    await click('#skipRocket');
    await orbit();
    await click('#navToggle');
    await click('[data-course=amber]');
    await wait('#landHere');
    await click('#landHere');
    await phase('landing');
    await click('#skipRocket');
    await phase('');
    await wait('body.walking[data-planet=amber] #launch');
    await press('u');
    await press('Space');
    await orbit();
    await press('h');
    await page.keyboard.down('Space');
    await wait('#landHere');
    await page.keyboard.up('Space');
    await press('Enter');
    await phase('landing');
    await press('Escape');
    await phase('');
    await wait('body.walking[data-planet=home] #launch');
    assert.deepEqual(await data(), prior);
    await click('#journal');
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
    await click('#skipRocket');
    await orbit();
    await press('2');
    await wait('#helm[data-target=amber]');
    await page.goBack();
    await cockpit('');
    await phase('');
    await wait('#launch');
    assert.deepEqual(await data(), prior);
    console.log(
      options.hasTouch
        ? 'Touch, swipe, rotation, steering, orbit and manual landing, guest flights and return OK'
        : 'Proximity, E, in-flight course change, landing, history and isolation OK',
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

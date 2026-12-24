// Browser coverage for all climates in the actual file:// release.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const url = require('node:url').pathToFileURL(path.resolve(process.argv[2] || 'dist/index.html')).href;
const names = {
  home: 'Дождь',
  aurora: 'Снегопад',
  amber: 'Листопад',
  ocean: 'Пузырьки',
  neon: 'Звездопад',
  fantasy: 'Лепестки',
  magma: 'Пеплопад',
};

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] });
  const errors = [];
  try {
    const p = await browser.newPage({
      offline: true,
      reducedMotion: 'no-preference',
      viewport: { width: 1152, height: 648 },
    });
    p.setDefaultTimeout(9500);
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(-500));
    });
    p.on('request', (req) => {
      if (/^https?:/.test(req.url())) errors.push(req.url());
    });
    await p.addInitScript(() => {
      localStorage.setItem('planet.volume.v1', JSON.stringify({ levels: { music: 0, effects: 80 } }));
      const start = AudioBufferSourceNode.prototype.start;
      const connect = AudioNode.prototype.connect;
      const links = new WeakMap(),
        clips = [];
      AudioNode.prototype.connect = function (node, ...rest) {
        links.set(this, node);
        return connect.call(this, node, ...rest);
      };
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.loop && Math.abs(this.buffer.duration - 8.95) < 0.02) {
          const gain = links.get(this);
          const probe = this.context.createAnalyser();
          connect.call(gain, probe);
          clips.push({ gain, probe });
        }
        return start.apply(this, args);
      };
      window.ambient = () =>
        clips.map(({ gain, probe }) => {
          const values = new Float32Array(probe.fftSize);
          probe.getFloatTimeDomainData(values);
          return { peak: Math.max(...values), level: gain.gain.value, bus: links.get(gain).gain.value };
        });
    });
    await p.clock.install({ time: new Date('2026-01-02T03:04:05Z') });
    await p.clock.pauseAt(new Date('2026-01-02T03:04:07Z'));
    const tick = (ms) => p.clock.fastForward(ms);
    const click = (q) => p.locator(q).evaluate((b) => b.click());
    const key = (k) => p.keyboard.press(k);
    const state = () =>
      p.evaluate(() => ({
        name: document.querySelector('#condition').textContent,
        mode: document.querySelector('[data-weather][aria-pressed=true]').dataset.weather,
        opacity: +document.querySelector('#overcast').style.opacity,
      }));
    const saved = () => p.evaluate(() => localStorage.getItem('planet.course.v3.demo'));
    const visit = async (id) => {
      await p.evaluate((id) => (location.hash = id === 'home' ? '' : '#visit/' + id), id);
      await p.locator('body[data-flight=cruise]').waitFor();
      await tick(1200);
      await p.locator('body[data-planet=' + id + ']').waitFor();
      await tick(160);
    };
    await p.goto(url);
    await tick(80);
    const profile = await saved();
    await key('c'); // stop only the sun
    await p.waitForTimeout(500);
    assert.deepEqual(await state(), { name: 'Ясно', mode: 'auto', opacity: 0 });
    await tick(31000);
    assert.deepEqual(await state(), { name: 'Дождь', mode: 'auto', opacity: 0.93 });
    await p.waitForFunction(() => ambient().length === 2, undefined, { polling: 100 });
    await p.waitForTimeout(650);
    assert(await p.evaluate(() => ambient().every((v) => v.peak > 0 && v.bus > 0.75)));
    await tick(44000);
    assert.equal((await state()).opacity, 0);
    assert.equal(await p.locator('#timeButton').getAttribute('data-auto'), 'false');
    await key('g');
    await tick(850);
    const transition = (await state()).opacity;
    assert(transition > 0 && transition < 0.93);
    await tick(1200);
    assert.equal((await state()).mode, 'event');
    await p.waitForTimeout(220);
    await tick(500);
    await click('#journal');
    await click('#inspect');
    await tick(3200);
    assert.equal((await state()).opacity, 0);
    await click('#leaveInspection');
    await tick(2000);
    assert.equal((await state()).opacity, 0.93);
    await key('u');
    await click('#skipRocket');
    await tick(350);
    assert.equal(await p.locator('body').getAttribute('data-flight'), 'orbit');
    await p.waitForTimeout(540);
    assert(await p.evaluate(() => ambient().every((v) => v.level < 0.001)));
    await key('Escape');
    await tick(200);
    for (const [id, name] of Object.entries(names).slice(1)) {
      await visit(id);
      assert.equal((await state()).mode, 'auto');
      // Planetary cycles have been running since boot, including during flight.
      for (let i = 0; i < 20 && (await state()).name !== name; i++) await tick(5000);
      assert.equal((await state()).name, name);
      assert((await state()).opacity > 0);
      await click('#timeButton');
      assert.equal(await p.locator('#phenomenon').textContent(), name);
      await click('[data-weather=clear]');
      await tick(1700);
      assert.equal((await state()).opacity, 0);
      await click('#timeButton');
      await click('#phenomenon');
      await tick(1750);
      assert.equal((await state()).name, name);
      assert(await p.locator('#timePanel').isHidden());
      await key('g');
      await tick(2000);
      assert.equal((await state()).mode, 'clear');
      console.log(id, name, 'OK');
    }
    await visit('home');
    assert.equal((await state()).mode, 'auto');
    assert.equal(await saved(), profile);
    await key('g');
    await key('g');
    await key('g');
    await tick(2000);
    assert.equal((await state()).mode, 'auto');
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await p.waitForTimeout(110);
    await tick(300);
    const still = await state();
    await tick(55000);
    assert.deepEqual(await state(), still);
    await click('#timeButton');
    assert(await p.locator('[data-weather=auto]').isDisabled());
    await click('#phenomenon');
    await tick(50);
    assert.equal((await state()).opacity, 0.93);
    await click('#timeButton');
    await click('[data-weather=clear]');
    await tick(50);
    assert.equal((await state()).opacity, 0);
    assert.equal(await saved(), profile);
    await p.close();
    const mobile = await browser.newPage({
      offline: true,
      isMobile: true,
      hasTouch: true,
      viewport: { width: 320, height: 568 },
      reducedMotion: 'no-preference',
    });
    mobile.on('pageerror', (e) => errors.push(e.message));
    mobile.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(-500));
    });
    await mobile.addInitScript(() => {
      localStorage.setItem(
        'planet.course.v1.demo',
        JSON.stringify({
          name: 'Мира',
          grade: '10',
          seen: [0, 1],
          links: { 1: 'https://example.com/1' },
          palette: 1,
          night: false,
        }),
      );
    });
    await mobile.goto(url);
    await mobile.evaluate(() => document.fonts.ready);
    const tap = (q) => mobile.locator(q).tap({ timeout: 8000 });
    assert.equal(await mobile.locator('body.wild').count(), 0);
    await tap('#walk');
    for (const [width, height] of [
      [320, 568],
      [568, 320],
      [390, 844],
      [844, 390],
    ]) {
      await mobile.setViewportSize({ width, height });
      for (const mode of ['event', 'clear', 'auto']) {
        await tap('#timeButton');
        await tap('[data-weather=' + mode + ']');
        assert(await mobile.locator('#timePanel').isHidden());
        assert.equal(
          await mobile.locator('[data-weather=' + mode + ']').getAttribute('aria-pressed'),
          'true',
        );
        if (mode === 'event')
          await mobile.waitForFunction(
            () => +document.querySelector('#overcast').style.opacity > 0.92,
            undefined,
            { timeout: 8500 },
          );
      }
    }
    await mobile.close();
    assert.deepEqual(errors, []);
    console.log(
      'Automatic and manual forecasts, audio, flight, inspection, profile, reduced motion, developed world and touch in four sizes OK',
    );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

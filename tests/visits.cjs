// Run against the packaged HTML, offline. Optional argument saves a JSON log.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const url = pathToFileURL(path.resolve(process.argv[3] || path.join(__dirname, '../dist/index.html'))).href;
const config = {
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 1,
  reducedMotion: 'reduce',
};
const storage = 'planet.course.v1.demo';
const profile = {
  name: 'Мира',
  grade: '10',
  bio: 'Пример',
  links: { 1: 'https://example.com/my-work' },
  seen: [0, 1, 2],
  best: 5.82,
  palette: 2,
  night: true,
};
function observe() {
  const gl = WebGL2RenderingContext.prototype,
    contexts = new Set();
  const counts = (window.monitor = {
    contexts: 0,
    textures: 0,
    buffers: 0,
    programs: 0,
    draws: 0,
    intervals: 0,
    sounds: 0,
  });
  for (const [suffix, prop] of [
    ['Buffer', 'buffers'],
    ['Texture', 'textures'],
    ['Program', 'programs'],
  ]) {
    for (const prefix of ['create', 'delete']) {
      const key = prefix + suffix,
        fn = gl[key];
      gl[key] = function (...args) {
        contexts.add(this);
        counts.contexts = contexts.size;
        counts[prop] += prefix === 'create' ? 1 : -1;
        return fn.apply(this, args);
      };
    }
  }
  const draw = gl.drawElements;
  gl.drawElements = function (...args) {
    counts.draws++;
    return draw.apply(this, args);
  };
  const ids = new Set(),
    set = window.setInterval,
    clear = window.clearInterval;
  window.setInterval = (...args) => {
    const id = set(...args);
    ids.add(id);
    counts.intervals = ids.size;
    return id;
  };
  window.clearInterval = (id) => {
    ids.delete(id);
    counts.intervals = ids.size;
    clear(id);
  };
  window.Audio = class extends Audio {
    constructor(...a) {
      super(...a);
      counts.sounds++;
    }
  };
}
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
  const log = { cycles: [], browser: browser.version() };
  const errors = [];
  try {
    const p = await browser.newPage(config);
    p.on('pageerror', (err) => errors.push(err.message));
    p.setDefaultTimeout(9500);
    await p.context().setOffline(true);
    await p.addInitScript(observe);
    await p.addInitScript(
      ({ key, profile }) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(profile));
      },
      { key: storage, profile },
    );
    const cdp = await p.context().newCDPSession(p);
    await cdp.send('Performance.enable');
    await p.goto(url);
    await p.evaluate(() => document.fonts.ready);
    const tap = (s) => p.locator(s).first().tap();
    const wait = (t) => p.waitForTimeout(t);
    const saved = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), 'planet.course.v3.demo');
    const hash = () => new URL(p.url()).hash;
    const ready = async (key) => {
      await p.waitForFunction(
        (k) => !document.querySelector('dialog[open]') && (document.body.dataset.planet || 'home') === k,
        key,
      );
    };
    async function go(key) {
      await tap('#universe');
      await tap('[data-world="' + key + '"]');
      await tap('#depart');
      await ready(key);
    }
    async function home() {
      await tap('#goHome');
      await ready('home');
      assert.equal(hash(), '');
    }
    const close = async () => {
      await tap('#modal .xclose');
      await p.locator('#modal').waitFor({ state: 'hidden' });
    };
    const pick = async (i) => {
      await tap('#profile');
      await tap('#samples');
      await tap('[data-site="' + i + '"]');
      await p.locator('#modal.sheet').waitFor();
    };
    const get = async () => {
      // Measure the settled scene after the sky's 600ms day/night transition.
      await wait(760);
      await cdp.send('HeapProfiler.collectGarbage');
      const metrics = (await cdp.send('Performance.getMetrics')).metrics;
      const stats = await p.evaluate(() => ({
        ...window.monitor,
        canvas: document.querySelectorAll('canvas').length,
        audio: document.querySelectorAll('audio').length,
      }));
      delete stats.draws;
      for (const name of [
        'JSHeapUsedSize',
        'JSHeapTotalSize',
        'JSListeners',
        'JSEventListeners',
        'Nodes',
        'Documents',
      ]) {
        const metric = metrics.find((r) => r.name === name);
        if (metric) stats[name] = metric.value;
      }
      return stats;
    };
    assert.equal(await p.locator('#flat').count(), 0);
    await tap('#universe');
    await tap('[data-world=amber]');
    await p.keyboard.press('Escape');
    assert.equal(hash(), '#universe');
    await p.keyboard.press('Escape');
    await ready('home');
    await tap('#sights');
    await tap('[data-spot="1"]');
    await tap('#plus');
    await wait(670);
    const scene = () => p.screenshot({ style: '#hud,#labels{visibility:hidden!important}' });
    const before = await scene();
    const remembered = await saved();
    for (const field of Object.keys(profile)) assert.deepEqual(remembered[field], profile[field]);
    await go('aurora');
    await p.goBack();
    await ready('home');
    await p.goForward();
    await ready('aurora');
    await p.keyboard.press('2');
    await p.locator('body.walking').waitFor();
    await pick(1);
    await p.locator('.starboard').waitFor();
    assert.equal(hash(), '#visit/aurora/arcade');
    await p.goBack();
    await ready('aurora');
    await go('amber');
    await home();
    await wait(530);
    assert.equal(await p.locator('body.dark.walking').count(), 1);
    assert.deepEqual(await saved(), remembered);
    const after = await scene();
    log.sameImage = before.equals(after);
    console.log('Return to bridge with zoom, exact frame:', log.sameImage);
    assert(log.sameImage, 'Camera or scene mismatch after return');
    for (const key of ['aurora', 'amber']) {
      await go(key);
      await tap('#night');
      for (let i = 0; i < 6; i++) {
        await pick(i);
        assert.equal(
          await p.locator('#edit,#editLink,#record,#upload,#export,#localAudio,#attach,audio').count(),
          0,
        );
        if (i === 1) {
          if (key === 'amber') {
            for (let j = 0; j < 10; j++) await tap('.comet');
            assert.match(await p.locator('#target').textContent(), /Готово/);
          } else {
            await tap('.starboard button');
            assert.equal(await p.locator('.flipped').count(), 1);
          }
        }
        if (i === 2) {
          const first = await p
            .locator('#zenith,#ribbon')
            .evaluateAll((nodes) => nodes.map((q) => q.getAttribute('stop-color')));
          await p.locator('#tone').fill('87');
          assert.notDeepEqual(
            await p
              .locator('#zenith,#ribbon')
              .evaluateAll((nodes) => nodes.map((q) => q.getAttribute('stop-color'))),
            first,
          );
        }
        if (i === 3) {
          await tap('#play');
          await wait(200);
          assert(+(await p.locator('#seek').inputValue()) > 0);
        }
        if (i === 5) await tap('#nextSlide');
        await close();
      }
      await tap('#sights');
      assert.equal(await p.locator('[data-spot]').count(),3);
      await tap('[data-spot="2"]');
      await wait(260);
      assert(await p.locator('body.walking').count());
      await home();
      assert.deepEqual(await saved(), remembered);
    }
    console.log('Guest projects, local records, private data isolation and history OK');
    await go('amber');
    await home();
    log.baseline = await get();
    for (let n = 0; n < 10; n++) {
      await go(n % 2 ? 'aurora' : 'amber');
      await pick(n % 2 ? 3 : 5);
      await p.locator('#modal.sheet').waitFor();
      if (n % 2) await tap('#play');
      else await tap('#nextSlide');
      await close();
      await home();
      const stats = await get();
      log.cycles.push(stats);
      console.log('Trip', n + 1, JSON.stringify(stats));
      assert.deepEqual(await saved(), remembered);
    }
    const last = log.cycles.at(-1),
      first = log.baseline;
    if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(log, null, 2));
    for (const label of [
      'contexts',
      'canvas',
      'textures',
      'buffers',
      'programs',
      'audio',
      'sounds',
      'intervals',
      'Documents',
      'JSEventListeners',
    ])
      assert.equal(last[label], first[label], label);
    assert.equal(last.contexts, 1);
    assert.equal(last.sounds, 0);
    assert.equal(last.intervals, 0);
    await p.goto(url + '#visit/aurora/movie');
    await p.reload();
    await p.locator('#play').waitFor();
    assert.equal(await p.locator('#modalName').textContent(), 'За полярной звездой');
    await close();
    await home();
    await p.goto(url + '#author');
    await p.locator('#export').waitFor();
    const download = p.waitForEvent('download');
    await tap('#export');
    const handle = await download;
    const file = path.join(path.dirname(await handle.path()), 'my-planet.html');
    await handle.saveAs(file);
    const portable = await browser.newPage(config);
    portable.setDefaultTimeout(9500);
    await portable.context().setOffline(true);
    portable.on('pageerror', (err) => errors.push(err.message));
    await portable.goto(pathToFileURL(file).href + '#author');
    assert.equal(await portable.locator('#name').textContent(), profile.name);
    await portable.locator('#modal .xclose').tap();
    await portable.locator('#universe').tap();
    await portable.locator('[data-world=amber]').tap();
    await portable.locator('#depart').tap();
    await portable.locator('#goHome').waitFor();
    await portable.locator('#goHome').tap();
    await portable.locator('#profile').tap();
    assert.equal(await portable.locator('#name').textContent(), profile.name);
    assert.deepEqual(errors, []);
    console.log('Offline copy, deep links, owner and guest OK');
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err.stack?.slice(0, 600));
  process.exitCode = 1;
});

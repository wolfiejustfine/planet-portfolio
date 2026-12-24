// Observe the GPU values in the shipped page without adding a test API to the game.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const url = require('node:url').pathToFileURL(path.resolve(process.argv[2] || 'dist/index.html')).href;
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] });
  const errors = [];
  try {
    const p = await b.newPage({
      offline: true,
      reducedMotion: 'no-preference',
      viewport: { width: 1184, height: 666 },
    });
    p.setDefaultTimeout(9000);
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(-300));
    });
    p.on('request', (req) => {
      if (/^https?:/.test(req.url())) errors.push(req.url());
    });
    await p.addInitScript(() => {
      const gl = WebGL2RenderingContext.prototype,
        names = new WeakMap(),
        trackPrograms = new WeakSet();
      const { getUniformLocation, uniform1f, uniform4fv, drawArrays, useProgram } = gl;
      let program;
      const view = (window.ground = { depth: 0, patches: 0, vertices: 0, ring: false, snow: 0, splash: 0 });
      localStorage.setItem('planet.volume.v1', JSON.stringify({ levels: { music: 0, effects: 80 } }));
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (Math.abs(this.buffer.duration - 1.1) < 0.005) view[args[1] === 0 ? 'snow' : 'splash']++;
        return start.apply(this, args);
      };
      gl.getUniformLocation = function (p, name) {
        const loc = getUniformLocation.call(this, p, name);
        if (loc) names.set(loc, name);
        if (name === 'fallen') trackPrograms.add(p);
        return loc;
      };
      gl.useProgram = function (p) {
        program = p;
        return useProgram.call(this, p);
      };
      gl.uniform1f = function (loc, value) {
        if (names.get(loc) === 'layer') view.depth = value;
        return uniform1f.call(this, loc, value);
      };
      gl.uniform4fv = function (loc, value, ...args) {
        if (names.get(loc) === 'impacts[0]' && value[3] >= 0) view.ring = true;
        return uniform4fv.call(this, loc, value, ...args);
      };
      gl.drawArrays = function (type, start, count) {
        if (trackPrograms.has(program)) {
          view.patches++;
          view.vertices = count;
        }
        return drawArrays.call(this, type, start, count);
      };
    });
    await p.clock.install({ time: new Date('2026-01-03T11:00:00Z') });
    await p.clock.pauseAt(new Date('2026-01-03T11:00:02Z'));
    const tick = (ms) => p.clock.fastForward(ms);
    const run = async (ms) => {
      for (let i = 0; i < ms; i += 70) await tick(Math.min(ms - i, 70));
    };
    const key = (k) => p.keyboard.press(k);
    const move = async (k, ms) => {
      await p.keyboard.down(k);
      await run(ms);
      await p.keyboard.up(k);
      await run(250);
    };
    const click = (q) => p.locator(q).evaluate((b) => b.click());
    const visit = async (id) => {
      await p.evaluate((id) => (location.hash = id === 'home' ? '' : '#visit/' + id), id);
      await p.locator('#skipCruise').waitFor();
      await click('#skipCruise');
      await p.locator('body[data-planet=' + id + ']').waitFor();
      await run(260);
    };
    const state = () => p.evaluate(() => window.ground);
    const saved = () => p.evaluate(() => localStorage.getItem('planet.course.v3.demo'));
    await p.goto(url);
    await tick(200);
    const profile = await saved();
    await click('#walk');
    await run(1200);
    await key('g');
    await tick(5100);
    const rain = (await state()).depth;
    assert(rain > 0.27 && rain < 0.75);
    await tick(8600);
    assert.equal((await state()).depth, 1);
    await key('g');
    await tick(3000);
    assert((await state()).depth > 0.9);
    await p.keyboard.down('s');
    await p.keyboard.down('d');
    await run(400);
    await p.keyboard.up('s');
    await run(560);
    await p.keyboard.up('d');
    await run(220);
    await key('Space');
    await run(970);
    assert((await state()).splash > 0);
    assert((await state()).ring);
    const wet = (await state()).depth;
    await visit('aurora');
    assert((await state()).depth < 0.6);
    await click('#walk');
    await run(1200);
    await key('g');
    await tick(17000);
    assert.equal((await state()).depth, 1);
    await key('g');
    await tick(2000);
    assert.equal((await state()).patches, 0);
    await move('s', 1550);
    const walk = await state();
    assert(walk.vertices > 0 && walk.snow > 0);
    await key('Space');
    await run(430);
    assert.equal((await state()).vertices, walk.vertices, 'Track appeared mid-jump');
    await run(610);
    assert((await state()).vertices > walk.vertices, 'Missing landing marks');
    await move('d', 1580);
    const before = await state();
    assert(before.vertices > walk.vertices);
    await visit('home');
    // Another storm started during our absence. The old puddle dried first.
    assert.equal(await p.locator('[data-weather=auto]').getAttribute('aria-pressed'), 'true');
    assert(wet > 0);
    await click('[data-weather=clear]');
    await tick(55000);
    assert.equal((await state()).depth, 0);
    await visit('aurora');
    // The automatic storm while away has already buried the footprints.
    assert((await state()).depth > 0.5);
    const returned = await state();
    await tick(300);
    assert.equal((await state()).patches, returned.patches);
    await click('#phenomenon');
    await tick(15400);
    const buried = await state();
    await tick(500);
    assert.equal((await state()).patches, buried.patches);
    assert.equal((await state()).depth, 1);
    await key('g');
    await tick(119000);
    assert.equal((await state()).depth, 0);
    assert.equal(await saved(), profile);
    assert.deepEqual(errors, []);
    console.log(
      'Offline GPU check: puddles, walking ripples, snow layer, steps, jump, planet memory, burial, drying and thaw OK',
    );
  } finally {
    await b.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

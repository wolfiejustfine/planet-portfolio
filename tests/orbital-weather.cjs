// Observe snow reaching the two renderers in a real flight, without a test API in the build.
const { chromium } = require('playwright');
const path = require('node:path');
const assert = require('node:assert/strict');
const url = require('node:url').pathToFileURL(path.resolve(process.argv[2] || 'dist/index.html')).href;
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] });
  try {
    const p = await browser.newPage({
      offline: true,
      reducedMotion: 'no-preference',
      viewport: { width: 1024, height: 640 },
    });
    const errors = [];
    p.on('pageerror', (err) => errors.push(err.message));
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(-600));
    });
    p.setDefaultTimeout(7500);
    await p.clock.install({ time: new Date('2026-12-24T11:00:00Z') });
    await p.clock.pauseAt(new Date('2026-12-24T11:00:02Z'));
    const click = (q) => p.locator(q).evaluate((b) => b.click());
    const tick = async (count) => {
      for (let i = 0; i < count; i++) await p.clock.fastForward(74);
    };
    await p.addInitScript(() => {
      const gl = WebGL2RenderingContext.prototype,
        { getUniformLocation, uniform3f, uniform1f } = gl;
      const snow = new WeakSet(),
        ground = new WeakSet();
      window.check = {};
      gl.getUniformLocation = function (program, name) {
        const location = getUniformLocation.call(this, program, name);
        if (
          location &&
          name === 'orbitalClimate' &&
          this.getAttachedShaders(program).some((s) =>
            this.getShaderSource(s).includes('orbitalClimate.y*deposit'),
          )
        )
          snow.add(location);
        if (location && name === 'layer') ground.add(location);
        return location;
      };
      gl.uniform3f = function (loc, x, y, z) {
        if (snow.has(loc)) window.check.sky = [x, y, z];
        return uniform3f.apply(this, arguments);
      };
      gl.uniform1f = function (loc, val) {
        if (ground.has(loc)) window.check.depth = val;
        return uniform1f.apply(this, arguments);
      };
    });
    await p.goto(url + '#universe/aurora');
    await tick(64);
    const state = () => p.evaluate(() => window.check);
    assert.deepEqual(errors, []);
    assert.deepEqual((await state()).sky.slice(0, 2), [0, 0]);
    // Even the latest possible first storm is in full swing by 39 s.
    await p.clock.fastForward(34500);
    await tick(1);
    const { sky: storm } = await state();
    assert.equal(storm[0], 1);
    assert(storm[1] > 0.88);
    await click('#outsideView');
    await p.clock.fastForward(32000);
    await tick(2);
    const { sky: clear } = await state();
    assert.equal(clear[0], 0);
    assert(clear[1] > 0.64);
    await click('#outsideView');
    await click('#landHere');
    await tick(5);
    await click('#skipRocket');
    await tick(4);
    assert.equal(await p.locator('body').getAttribute('data-planet'), 'aurora');
    const { depth } = await state();
    assert(Math.abs(depth - clear[1]) < 0.03);
    assert.deepEqual(errors, []);
    console.log('Aurora: cockpit storm, clear sky in chase view and landing', { storm, clear, depth });
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

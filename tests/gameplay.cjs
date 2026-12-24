// Offline, normal motion, deterministic 16 ms ticks. Requires Chrome, Playwright and pngjs.
const { chromium } = require('playwright');
const { PNG } = require('pngjs');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const url = pathToFileURL(path.resolve(process.argv[2] || path.join(__dirname, '../dist/index.html'))).href;

// Count pixels actually changed by the occlusion pass, before the visible traveller
// is drawn. Restrict synchronous GPU reads to a few requested frames in this test.
function monitorOutline() {
  const gl = WebGL2RenderingContext.prototype;
  const draw = gl.drawElements;
  gl.drawElements = function (...args) {
    if (!window.inspectOutline || this.getParameter(this.DEPTH_FUNC) !== this.GREATER)
      return draw.apply(this, args);
    const sample = () => {
      const pixels = new Uint8Array(240 * 240 * 4);
      this.readPixels(839, 272, 240, 240, this.RGBA, this.UNSIGNED_BYTE, pixels);
      return pixels;
    };
    const before = sample();
    draw.apply(this, args);
    const after = sample();
    let changed = 0;
    for (let i = 0; i < before.length; i += 4)
      if (Math.abs(before[i + 2] - after[i + 2]) > 12) changed++;
    window.inspectOutline.push(changed);
  };
}

// Match the red channel against a patch of sunlit cloud and the adjoining sky.
function shift(a, b, x, y, width, height) {
  let best = Infinity, dx;
  for (let u = -32; u <= 32; u++) {
    for (let v = -10; v <= 10; v++) {
      let error = 0;
      for (let j = y; j < y + height; j += 3)
        for (let i = x; i < x + width; i += 3) {
          const index = (i + j * a.width) * 4;
          error += Math.abs(a.data[index] - b.data[index + (u + v * a.width) * 4]);
        }
      if (error < best) {
        best = error;
        dx = u;
      }
    }
  }
  return dx;
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1918, height: 957 }, offline: true });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(monitorOutline);
    await page.clock.install({ time: new Date('2026-12-24T11:00:00Z') });
    await page.clock.pauseAt(new Date('2026-12-24T11:00:02Z'));
    const tick = n => page.clock.runFor(n * 16);
    const key = page.keyboard;
    const click = sel => page.locator(sel).evaluate(button => button.click());
    async function start(i, house = false) {
      await page.goto(url);
      await page.evaluate(() => document.fonts.ready);
      await tick(5);
      await key.press('m');
      await click('.directions button:' + (house ? 'last' : 'first') + '-child');
      await click(`[data-${house ? 'building' : 'spot'}="${i}"]`);
      await tick(85);
    }
    await start(1);
    await key.down('a');
    await tick(54);
    await page.evaluate(() => { window.inspectOutline = []; });
    await tick(32);
    await key.up('a');
    await tick(24);
    await key.down('d');
    await tick(32);
    await key.up('d');
    const frames = await page.evaluate(() => window.inspectOutline);
    const out = Math.max(...frames.slice(0, 32));
    const back = Math.max(...frames.slice(-32));
    const clear = Math.max(...frames.slice(48, 56));
    console.log('Occluded pixels · out, back, clear', out, back, clear);
    assert.ok(frames.length >= 86 && out > 800 && back > 800 && clear < 30);

    await start(3);
    await page.mouse.move(840, 415);
    await page.mouse.wheel(0, 200);
    await tick(55);
    await key.down('Shift');
    await key.down('w');
    await tick(77);
    await key.up('w');
    await key.up('Shift');
    await tick(45);
    const photo = async () => PNG.sync.read(await page.screenshot({clip: {x: 0, y: 0, width: 1918, height: 390}}));
    let before = await photo();
    // Drag left first to revisit the same cloud bank with inverted mouse yaw.
    for (const sign of [-1, 1]) {
      await page.mouse.move(750, 430);
      await page.mouse.down({ button: 'right' });
      for (let j = 1; j <= 20; j++) {
        await page.mouse.move(750 + sign * j * 175 / 20, 430);
        await tick(1);
      }
      await page.mouse.up({ button: 'right' });
      await tick(2);
      const after = await photo();
      const far = shift(before, after, 1398, 230, 188, 140);
      const near = shift(before, after, 790, 239, 319, 128);
      console.log('Cloud shift · far, near', far, near);
      assert.ok(Math.abs(far) <= 15 && -near * sign > Math.abs(far) && Math.abs(near) < 32);
      before = after;
    }
    await start(0, true);
    await page.evaluate(() => {
      const door = document.querySelector('#enter');
      window.edges = [];
      new MutationObserver(() => window.edges.push(!door.hidden))
        .observe(door, { attributes: true, attributeFilter: ['hidden'] });
    });
    for (const direction of ['s', 'w', 's', 'w', 's', 'w']) {
      await key.down(direction);
      await tick(36);
      await key.up(direction);
      await tick(19);
      assert.equal(await page.locator('dialog[open]').count(), 0);
    }
    assert.deepEqual(await page.evaluate(() => window.edges), [false, true, false, true, false, true]);
    console.log('Door proximity · 3 approaches OK');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch(err => { console.error(err); process.exitCode = 1; });

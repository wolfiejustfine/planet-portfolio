const { chromium } = require('playwright');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const cues = require('../src/garden.json');
const file = pathToFileURL(path.resolve(process.argv[2] || path.join(__dirname, '../dist/index.html'))).href;

function observe() {
  const start = AudioBufferSourceNode.prototype.start;
  window.clips = [];
  AudioBufferSourceNode.prototype.start = function (...args) {
    window.clips.push(args[1]);
    return start.apply(this, args);
  };
}
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
  const errors = [];
  async function launch(touch) {
    const page = await browser.newPage({
      offline: true, reducedMotion: 'reduce', isMobile: touch, hasTouch: touch,
      viewport: touch ? {width: 390, height: 844} : {width: 1280, height: 720},
    });
    page.setDefaultTimeout(7500);
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(observe);
    await page.goto(file);
    await page.evaluate(() => document.fonts.ready);
    return page;
  }
  const count = (page, name) => page.evaluate(
    offset => window.clips.filter(v => v === offset).length, cues[name][0],
  );
  try {
    const p = await launch(false);
    const wait = n => p.waitForTimeout(n);
    const key = p.keyboard;
    const labels = () => p.locator('.marker').evaluateAll(nodes => nodes.map(n => n.style.translate));
    async function drag(button) {
      await p.mouse.move(571, 322);
      await p.mouse.down({ button });
      await p.mouse.move(741, 361, {steps: 9});
      await p.mouse.up({ button });
      await wait(140);
    }
    await wait(280);
    const initial = await labels();
    await drag('left');
    assert.deepEqual(await labels(), initial);
    await drag('right');
    assert.notDeepEqual(await labels(), initial);
    assert.equal(await p.locator('dialog[open]').count(), 0);
    assert.equal(await p.locator('#view').evaluate(c =>
      c.dispatchEvent(new MouseEvent('contextmenu', {bubbles:true, cancelable:true, button:2}))), false);
    await p.locator('#walk').click();
    await p.waitForFunction(() => window.clips.length >= 2);
    await wait(240);
    await key.down('Space');
    await wait(145);
    await key.down('Space');
    await key.up('Space');
    await key.press('Space');
    await wait(800);
    assert.equal(await count(p, 'leap'), 1);
    assert.equal(await count(p, 'land'), 1);
    assert.equal(await count(p, 'grove'), 1);
    assert.equal(await count(p, 'water'), 1);
    await key.press('m');
    await p.locator('[data-spot="1"]').click();
    await wait(230);
    await key.down('a');
    await wait(430);
    await key.press('Space');
    await wait(950);
    await key.up('a');
    const clips = await p.evaluate(() => window.clips);
    const air = clips.slice(clips.lastIndexOf(cues.leap[0]) + 1, clips.lastIndexOf(cues.land[0]));
    const step = x => x >= 0 && x < cues.leap[0];
    assert(!air.some(step));
    assert(clips.some(x => step(x) && x >= cues.step5[0]));
    assert.equal(await count(p, 'land'), 2);
    await p.locator('#sound').click();
    await key.press('Space');
    await wait(800);
    assert.equal(await count(p, 'leap'), 2);
    await p.reload();
    assert.equal(await p.locator('#sound').getAttribute('aria-pressed'), 'false');
    await p.locator('#sound').click();
    await p.waitForFunction(() => window.clips.length >= 2);
    console.log('Mouse buttons, jump lock, muted reload, bridge sounds and silent flight OK');
    await p.close();

    const m = await launch(true);
    await m.locator('#sights').tap();
    await m.locator('.directions button:last-child').tap();
    await m.locator('[data-building="1"]').tap();
    await m.locator('#enter').waitFor();
    for (const [width, height] of [[320,568],[390,844],[568,320],[640,360],[844,390]]) {
      await m.setViewportSize({width,height});
      await m.waitForTimeout(140);
      for (const id of ['#jump','#sound']) {
        const clear = await m.locator(id).evaluate(el => {
          const a = el.getBoundingClientRect();
          return a.width && a.height && [...document.querySelectorAll('button,#stick')].every(node => {
            const b = node.getBoundingClientRect();
            return node === el || !b.width || !b.height || b.right <= a.left || b.left >= a.right ||
              b.top >= a.bottom || b.bottom <= a.top;
          });
        });
        assert.ok(clear, `${id} collision at ${width} × ${height}`);
      }
    }
    await m.locator('#jump').tap();
    await m.waitForTimeout(930);
    assert.equal(await count(m, 'leap'), 1);
    assert.equal(await count(m, 'land'), 1);
    assert.deepEqual(errors, []);
    console.log('Touch jump, sound and door hit areas OK');
  } finally {
    await browser.close();
  }
})().catch(err => { console.error(err); process.exitCode = 1; });

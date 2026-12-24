const { chromium } = require('playwright');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const cues = require('../src/garden.json');
const file = pathToFileURL(path.resolve(process.argv[2] || path.join(__dirname, '../dist/index.html'))).href;

function observe() {
  const start = AudioBufferSourceNode.prototype.start;
  const connect = AudioNode.prototype.connect, output = new WeakMap();
  AudioNode.prototype.connect = function (node, ...ports) {
    output.set(this, node);
    return connect.call(this, node, ...ports);
  };
  window.clips = [];
  window.tracks = 0;
  AudioBufferSourceNode.prototype.start = function (...args) {
    if (this.loop && this.buffer.duration > 50) {
      window.tracks++;
      window.musicBus = output.get(this);
    } else {
      window.clips.push(args[1]);
      window.fxBus = output.get(output.get(this));
    }
    window.mixValues = () => [musicBus.gain.value, fxBus.gain.value, output.get(musicBus).gain.value];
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
    await require('./fixture.cjs')(page);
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
    async function drag(button, dx = 80) {
      await p.mouse.move(571, 322);
      await p.mouse.down({ button });
      await p.mouse.move(571 + dx, 322, {steps: 9});
      await p.mouse.up({ button });
      await wait(140);
    }
    await wait(280);
    const initial = await labels();
    await drag('left');
    assert.deepEqual(await labels(), initial);
    await drag('right');
    const rotated = await labels();
    assert.ok(parseFloat(rotated[0]) < parseFloat(initial[0]), 'Mouse drag right should move the globe left');
    await drag('right', -80);
    assert.deepEqual(await labels(), initial);
    assert.equal(await p.locator('dialog[open]').count(), 0);
    assert.equal(await p.locator('#view').evaluate(c =>
      c.dispatchEvent(new MouseEvent('contextmenu', {bubbles:true, cancelable:true, button:2}))), false);
    await p.locator('#walk').click();
    await p.waitForFunction(() => window.fxBus && window.musicBus);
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
    const mix = async () => {
      await wait(240);
      return p.evaluate(() => mixValues());
    };
    const slider = name => p.locator('#' + name + 'Volume');
    await p.locator('#sound').click();
    const [music, effects] = await mix();
    assert.ok(music > 0 && effects > 0);
    await slider('music').fill('0');
    const [noMusic, stillEffects] = await mix();
    assert.ok(noMusic < 0.001 && Math.abs(stillEffects - effects) < 0.001);
    await slider('music').fill('62');
    await slider('effects').fill('0');
    const [moreMusic, noEffects] = await mix();
    assert.ok(moreMusic > music && noEffects < 0.001);
    await slider('effects').fill('43');
    await slider('effects').focus();
    await key.press('ArrowRight');
    assert.equal(await slider('effects').inputValue(), '44');
    await p.locator('#mixMute').click();
    const [quietMusic, quietEffects] = await mix();
    assert.ok(quietMusic < 0.001 && quietEffects < 0.001);
    await key.press('Escape');
    assert(await p.locator('#mixer').isHidden());
    assert(await p.locator('body.walking').count());
    await key.press('Space');
    await wait(800);
    assert.equal(await count(p, 'leap'), 2);
    await p.reload();
    await p.locator('#sound').click();
    assert.equal(await slider('music').inputValue(), '0');
    assert.equal(await slider('effects').inputValue(), '0');
    await p.locator('#mixMute').click();
    await p.waitForFunction(() => window.fxBus && window.musicBus);
    assert.equal(await slider('music').inputValue(), '62');
    assert.equal(await slider('effects').inputValue(), '44');
    await p.locator('#mixClose').click();
    await p.locator('#journal').click();
    await p.locator('#help').click();
    assert.ok((await mix())[2] < 0.005);
    await key.press('Escape');
    assert.ok((await mix())[2] > 0.99);
    assert.equal(await p.evaluate(() => window.tracks), 1);
    console.log('Inverted mouse yaw, jumps, independent audio buses, saved mix and dialog fade OK');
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
      await m.locator('#sound').tap();
      const box = await m.locator('#mixer').boundingBox();
      assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= height);
      await m.locator('#musicVolume').tap({position:{x:44, y:18}});
      assert.ok(Number(await m.locator('#musicVolume').inputValue()) < 25);
      assert.equal(await m.locator('#effectsVolume').inputValue(), '80');
      await m.locator('#mixClose').tap();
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

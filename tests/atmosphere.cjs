// Test the offline build in a real WebGL2 and Web Audio context. Observe only
// the rendered frames and public audio nodes, without changing game state.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const url = require('node:url').pathToFileURL(path.resolve(process.argv[2] || 'dist/index.html')).href;
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] });
  const errors = [];
  try {
    const p = await browser.newPage({
      offline: true,
      viewport: { width: 1160, height: 660 },
      reducedMotion: 'no-preference',
    });
    p.setDefaultTimeout(7500);
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error' || m.text().includes('Не удалось загрузить'))
        errors.push(m.text().slice(-440));
    });
    await p.addInitScript(() => {
      const start = AudioBufferSourceNode.prototype.start,
        stop = AudioBufferSourceNode.prototype.stop;
      const connect = AudioNode.prototype.connect,
        links = new WeakMap(),
        clips = [];
      const pulse = WebGL2RenderingContext.prototype.copyTexSubImage2D;
      window.beams = 0;
      window.groundInFlight = 0;
      WebGL2RenderingContext.prototype.copyTexSubImage2D = function (...args) {
        window.beams++;
        return pulse.apply(this, args);
      };
      AudioNode.prototype.connect = function (node, ...args) {
        links.set(this, node);
        return connect.call(this, node, ...args);
      };
      AudioBufferSourceNode.prototype.start = function (...args) {
        const seconds = this.buffer.duration;
        if (
          document.body.dataset.flight === 'landing' &&
          document.body.dataset.pilot === 'landing' &&
          seconds > 30 &&
          args.length === 3
        )
          window.groundInFlight++;
        if (!args.length && seconds < 12) {
          const gain = links.get(this),
            bus = links.get(gain);
          const probe = this.context.createAnalyser();
          connect.call(gain, probe);
          clips.push({ node: this, gain, bus, probe, seconds });
        }
        return start.apply(this, args);
      };
      AudioBufferSourceNode.prototype.stop = function (...args) {
        const clip = clips.find((c) => c.node === this);
        if (clip) clip.stopped = true;
        return stop.apply(this, args);
      };
      window.sensors = () =>
        clips.map(({ node, gain, bus, probe, seconds, stopped }) => {
          const values = new Float32Array(probe.fftSize);
          probe.getFloatTimeDomainData(values);
          return {
            seconds,
            stopped,
            rate: node.playbackRate.value,
            volume: gain.gain.value,
            master: bus.gain.value,
            peak: Math.max(...values),
          };
        });
    });
    await p.clock.install({ time: new Date('2026-01-02T03:04:05Z') });
    await p.clock.pauseAt(new Date('2026-01-02T03:04:06Z'));
    const tick = async (n) => {
      for (let i = 0; i < n; i++) await p.clock.fastForward(80);
    };
    const push = (q) => p.locator(q).evaluate((b) => b.click());
    const key = (k) => p.keyboard.press(k);
    const sensors = () => p.evaluate(() => sensors());
    const light = () => p.locator('#afterglow').evaluate((n) => +n.style.opacity);
    const beams = () => p.evaluate(() => window.beams);
    const saved = () => p.evaluate(() => localStorage.getItem('planet.course.v3.demo'));
    await p.goto(url);
    await tick(3);
    const profile = await saved();
    await key('p');
    await tick(18);
    assert((await beams()) > 0);
    await key('l');
    await tick(6);
    assert((await light()) > 0 && (await light()) < 1);
    await tick(13);
    assert.equal(await light(), 1);
    assert.equal(await saved(), profile);
    await push('#night');
    await tick(6);
    assert((await light()) > 0 && (await light()) < 1);
    await tick(13);
    assert.equal(await light(), 0);
    assert(await p.locator('body.dark').count());
    const nightPasses = await beams();
    await tick(3);
    assert.equal(await beams(), nightPasses);
    await key('n');
    await tick(2);
    await push('#timeButton');
    await push('#sunset');
    await tick(17);
    await key('u');
    await tick(46);
    await p.waitForFunction(() => sensors().length === 2, undefined, { polling: 100 });
    await p.waitForTimeout(500);
    const launch = await sensors();
    assert(launch.every((c) => c.peak > 0 && c.master > 0.79));
    await tick(49);
    assert.equal(await p.locator('body').getAttribute('data-flight'), 'orbit');
    await p.waitForTimeout(430);
    const drive = (clips) => clips.find((c) => Math.abs(c.seconds - 6.4) < 0.07);
    const idle = drive(await sensors());
    await p.keyboard.down('Space');
    await tick(12);
    await p.waitForTimeout(500);
    const boost = drive(await sensors());
    await p.keyboard.up('Space');
    assert(boost.peak > 0 && boost.rate > idle.rate + 0.24 && boost.volume > idle.volume + 0.13);
    await push('#navToggle');
    await push('[data-course=aurora]');
    for (let i = 0; i < 130 && (await p.locator('#approach').isHidden()); i++) await tick(1);
    await tick(5);
    assert.equal((await sensors()).filter((c) => c.seconds < 2).length, 1);
    await push('#landHere');
    await tick(72);
    assert.equal(await p.locator('body').getAttribute('data-planet'), 'aurora');
    assert.equal(await p.evaluate(() => window.groundInFlight), 0);
    assert.equal(await light(), 0);
    assert((await sensors()).filter((c) => c.seconds > 2).every((c) => c.stopped));
    await key('h');
    await tick(38);
    assert.equal(await light(), 1);
    await key('u');
    await tick(4);
    await push('#skipRocket');
    await tick(3);
    await key('Escape');
    await tick(12);
    assert((await sensors()).filter((c) => c.seconds > 2).every((c) => c.stopped));
    await push('#sound');
    await push('#mixMute');
    await push('#mixClose');
    const before = (await sensors()).length;
    await key('u');
    await tick(4);
    await push('#skipRocket');
    await tick(24);
    assert.equal((await sensors()).length, before);
    await key('Escape');
    await tick(10);
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await tick(8);
    await key('l');
    await tick(1);
    assert.equal(await light(), 0);
    await key('l');
    await tick(1);
    assert.equal(await light(), 1);
    await tick(12);
    const held = await beams();
    await tick(10);
    assert.equal(await beams(), held);
    assert.deepEqual(errors, []);
    console.log('Daylight, sunset, night, return home, static view, engine, radar, cancellation, mute OK', {
      idle,
      boost,
    });
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

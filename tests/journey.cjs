// Exercise a real learner from file://, including both downloads in clean contexts.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { pathToFileURL } = require('node:url');
const out = process.argv[2]
  ? path.resolve(process.argv[2])
  : fs.mkdtempSync(path.join(os.tmpdir(), 'planet53-'));
const file = pathToFileURL(path.resolve(process.argv[3] || path.join(__dirname, '../dist/index.html'))).href;
fs.mkdirSync(out, { recursive: true });
const errors = [];
const key = 'planet.course.v3.demo';
const id = (i) => ['#personal', '#board', '#swatches', '#screen', '#sample', '#slide'][i];
const sample = path.resolve(__dirname, '../src/bird.mp3');
function inspectAudio() {
  window.tracks = 0;
  window.permissionRequests = 0;
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...args) {
    if (this.loop && this.buffer.duration > 50) window.tracks++;
    return start.apply(this, args);
  };
  if (navigator.mediaDevices)
    navigator.mediaDevices.getUserMedia = () => {
      window.permissionRequests++;
      return Promise.reject(Error('Нет доступа'));
    };
}
function flatMap() {
  const context = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (name, ...args) {
    return name.startsWith('webgl') ? null : context.call(this, name, ...args);
  };
}
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
  let p;
  async function fresh(url, init, options = {}) {
    const page = await browser.newPage({
      offline: true,
      viewport: { width: 1280, height: 800 },
      reducedMotion: 'reduce',
      ...options,
    });
    page.setDefaultTimeout(11000);
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('request', (req) => {
      if (/^https?:/.test(req.url())) errors.push('Сетевой запрос ' + req.url());
    });
    await page.addInitScript(inspectAudio);
    if (init) await page.addInitScript(init);
    await page.goto(url);
    // Both the game and downloaded portfolios should carry their own tab icon.
    const icon = await page.locator('head link[rel="icon"]').getAttribute('href');
    assert.match(icon, /^data:image\/png;base64,/);
    assert.deepEqual(
      await page.evaluate(async (src) => {
        const img = new Image();
        img.src = src;
        await img.decode();
        return [img.naturalWidth, img.naturalHeight];
      }, icon),
      [64, 64],
    );
    await page.evaluate(() => document.fonts.ready);
    return page;
  }
  const click = (s) => p.locator(s).first().click();
  const press = (s) => p.keyboard.press(s);
  const el = (s) => p.locator(s).first();
  const exists = (s) => el(s).waitFor();
  const closed = () => p.locator('dialog[open]').waitFor({ state: 'hidden' });
  const close = async () => {
    await press('Escape');
    await closed();
  };
  const saved = () =>
    p.evaluate(() => {
      const encoded = document.querySelector('meta[name=planet-config]').content;
      const tail = encoded ? JSON.parse(decodeURIComponent(encoded)).copyID : 'demo';
      const branch = location.search === '?course=new' ? '.new' : '';
      return JSON.parse(localStorage.getItem('planet.course.v3.' + tail + branch));
    });
  const shot = async (name) => {
    await p.mouse.move(2, 2);
    await p.waitForTimeout(510);
    await p.screenshot({ path: path.join(out, name + '.jpg'), quality: 93 });
  };
  async function stage(n) {
    const d = await saved();
    assert.equal(d.done, n);
    assert.equal(await p.locator('.marker.future').count(), Math.max(0, 5 - n));
    assert.equal(await p.locator('.marker.done').count(), n);
    assert.equal(
      await el('#seen').textContent(),
      'Задания ' + n + '/6 · Здания ' + (n ? Math.min(6, n + 1) : 0) + '/6',
    );
    assert.equal(d.decor, (1 << Math.min(n, 5)) - 1);
    console.log('Готово', n, 'из 6');
  }
  async function reveal(n, name) {
    await exists('dialog.celebration[open]');
    await stage(n);
    if (name) await shot(name);
    await click('#stay');
    await closed();
  }
  async function game() {
    await click('[data-num="2"]');
    assert.equal(await el('#target').textContent(), 'Найди 1');
    for (let n = 1; n <= 9; n++) await click('[data-num="' + n + '"]');
  }
  async function exportFile(name) {
    await press('1');
    const event = p.waitForEvent('download');
    await click('#export');
    const item = await event,
      location = path.join(out, name + '.html');
    await item.saveAs(location);
    await close();
    return pathToFileURL(location).href;
  }
  async function pair(prefix) {
    await shot(prefix + '-day');
    await click('#night');
    await shot(prefix + '-night');
    await click('#night');
  }
  try {
    p = await fresh(file);
    assert.equal(await p.locator('#flat').count(), 0);
    await stage(0);
    await pair('start');
    await p.goto(file + '#studio');
    await exists('.locked');
    assert.equal(await p.locator('#record,#attach').count(), 0);
    assert.deepEqual((await saved()).seen, []);
    await close();
    await click('#journal');
    await click('#all');
    await click('[data-site="3"]');
    await exists('.locked');
    await close();
    await press('6');
    await exists('.locked');
    await click('#goTask');
    await exists('#personal');
    await el('#nickname').fill('Лана');
    await el('#planetName').fill('Лимонад');
    await press('w');
    await press('Space');
    await press('6');
    await press('n');
    assert.equal(await el('#planetName').inputValue(), 'Лимонадw 6n');
    assert.equal(await p.locator('body.dark,body.walking').count(), 0);
    await click('input[name=gender][value=girl]');
    await click('#cancel');
    assert.equal((await saved()).gender, 'boy');
    assert.equal((await saved()).planet, '');
    await click('#edit');
    await el('#nickname').fill('Лана');
    await el('#planetName').fill('Лимонад');
    await click('#saveProfile');
    assert.equal((await saved()).done, 0);
    await click('input[name=gender][value=girl]');
    for (const [what, i] of [
      ['hair', 2],
      ['color', 3],
      ['shirt', 2],
      ['roof', 1],
    ]) {
      await click('[data-choice="' + what + '"][data-index="' + i + '"]');
    }
    await p.evaluate(() => (document.querySelector('#modal').scrollTop = 0));
    await shot('profile');
    await click('#saveProfile');
    await reveal(1, 'first');
    const one = await saved();
    assert.equal(one.gender, 'girl');
    assert.deepEqual([one.hair, one.color, one.shirt, one.roof], [2, 3, 2, 1]);
    await press('1');
    await click('#edit');
    assert.equal(await p.locator('[data-decor]:enabled').count(), 1);
    await click('[data-decor="0"]');
    await el('#theme').selectOption('3');
    await el('#nickname').fill('Другой');
    await click('input[name=gender][value=boy]');
    await click('#cancel');
    assert.deepEqual(await saved(), one);
    await click('#edit');
    await click('[data-decor="0"]');
    await click('#saveProfile');
    assert.equal((await saved()).decor, 0);
    await click('#edit');
    await click('[data-decor="0"]');
    await el('#about').fill('<img src=x onerror=alert(1)>');
    await click('#saveProfile');
    assert.equal(await p.locator('#bio img').count(), 0);
    await stage(1);
    await close();
    await click('#progress');
    await game();
    await reveal(2);
    await press('2');
    await game();
    await exists('#again');
    assert.equal(await p.locator('dialog.celebration').count(), 0);
    await click('#editLink');
    await el('#workURL').fill('javascript:alert(1)');
    await click('#urlForm .action');
    assert(!(await saved()).links[1]);
    await el('#workURL').fill('https://example.org/project');
    await click('#urlForm .action');
    await exists('#attach a');
    await close();
    await press('3');
    await click('[data-pal="1"]');
    await close();
    assert.equal((await saved()).palette, 0);
    await press('3');
    await click('[data-pal="1"]');
    await click('#applyPalette');
    await reveal(3);
    await p.reload();
    await stage(3);
    await pair('middle');
    const before = await saved();
    await click('#sights');
    await click('[data-spot="1"]');
    await click('#plus');
    const scene = async () => {
      await p.waitForTimeout(670);
      return p.screenshot({ style: '#hud,#labels{display:none!important}' });
    };
    const home = await scene();
    for (const dest of ['aurora', 'amber']) {
      await click('#universe');
      await click('[data-world=' + dest + ']');
      await click('#depart');
      await exists('#goHome');
      assert.equal(await p.locator('.future').count(), 0);
      await press('t');
      await click('[data-site="5"]');
      for (let j = 0; j < 3; j++) await click('#nextSlide');
      assert.equal(await p.locator('#finishShow,#attach').count(), 0);
      await close();
      await click('#goHome');
      await exists('body[data-planet=home]');
      assert.deepEqual(await saved(), before);
      const returned = await scene();
      if (!home.equals(returned)) {
        fs.writeFileSync(path.join(out, 'before.png'), home);
        fs.writeFileSync(path.join(out, 'after.png'), returned);
      }
      assert(home.equals(returned), 'Положение, зум и облик после гостевой поездки');
    }
    await click('#sound');
    await el('#musicVolume').fill('14');
    await el('#effectsVolume').fill('62');
    await click('#mixMute');
    await click('#mixMute');
    assert.equal(await el('#effectsVolume').inputValue(), '62');
    assert.equal(await el('#musicVolume').inputValue(), '14');
    assert.equal(await p.evaluate(() => window.tracks), 1);
    await press('Escape');
    await click('#overview');
    const half = await exportFile('partial');
    const owner = p;
    p = await fresh(half);
    const copy = await saved();
    assert.equal(copy.gender, 'girl');
    assert.deepEqual(copy, JSON.parse(JSON.stringify({ ...before, seen: [], best: undefined })));
    await stage(3);
    assert.equal(await el('#musicVolume').inputValue(), '35');
    assert.equal(await el('#effectsVolume').inputValue(), '80');
    await press('4');
    await click('#speak');
    assert.match(await el('#movieHint').innerText(), /досмотри/);
    await el('#seek').fill('12');
    assert.equal(await el('#seek').inputValue(), '0');
    await click('#play');
    await p.waitForTimeout(470);
    await click('#play');
    await close();
    await stage(3);
    await press('4');
    await click('#play');
    await el('dialog.celebration').waitFor({ timeout: 22000 });
    await reveal(4);
    await press('5');
    await click('#sample');
    await reveal(5);
    assert.equal(await p.evaluate(() => window.permissionRequests), 0);
    await press('6');
    assert.match(await el('#modalName').innerText(), /собрала/);
    assert.match(await el('#slide').innerText(), /хотела/);
    for (let j = 0; j < 3; j++) await click('#nextSlide');
    await stage(5);
    await click('#finishShow');
    await reveal(6, 'finale');
    await pair('finished');
    await p.reload();
    await stage(6);
    await press('5');
    await el('#localAudio').setInputFiles(sample);
    await el('#playback audio').evaluate((a) => a.play());
    await p.waitForTimeout(1300);
    await click('#watch');
    await exists('#screen');
    await close();
    const complete = await exportFile('complete');
    assert.equal(await owner.evaluate((k) => JSON.parse(localStorage[k]).done, key), 3);
    await owner.close();
    const partialID = await p.evaluate(() =>
      Object.keys(localStorage).find((k) => k.startsWith('planet.course.v3')),
    );
    await p.goto(complete);
    assert.equal(await p.evaluate((k) => JSON.parse(localStorage[k]).done, partialID), 6);
    assert.equal(
      await p.evaluate(
        () => Object.keys(localStorage).filter((k) => k.startsWith('planet.course.v3.')).length,
      ),
      2,
    );
    await p.close();
    p = await fresh(complete);
    await stage(6);
    for (let i = 0; i < 6; i++) {
      await press(String(i + 1));
      await exists(i ? id(i) : '#edit');
      if (!i) {
        assert.equal(await el('#name').innerText(), 'Лана');
        await click('#edit');
        assert.equal(await p.locator('[data-decor]:enabled').count(), 5);
        await el('#planetName').fill('Сад');
        await click('#saveProfile');
      }
      if (i === 1) {
        await game();
        assert.equal(await el('#attach a').getAttribute('href'), 'https://example.org/project');
      }
      if (i === 2) {
        await click('[data-pal="2"]');
        await click('#applyPalette');
      }
      if (i === 3) {
        await click('#play');
        await p.waitForTimeout(400);
        assert(+(await el('#seek').inputValue()) > 0);
      }
      if (i === 4) {
        assert.equal(await p.locator('#playback audio').count(), 0);
        await click('#sample');
        await p.waitForTimeout(1400);
      }
      if (i === 5) {
        for (let j = 0; j < 3; j++) await click('#nextSlide');
        assert.equal(await p.locator('#finishShow').count(), 0);
      }
      await close();
    }
    await stage(6);
    await p.close();
    console.log('Пройдены все этапы, обе копии, повторы и гости');
    p = await fresh(file, () =>
      localStorage.setItem(
        'planet.course.v1.demo',
        JSON.stringify({
          name: 'Саша',
          bio: 'Тест',
          grade: '11',
          links: { 1: 'https://example.org/' },
          seen: [0, 1, 2, 3, 4, 5],
          night: true,
          best: 9.1,
          palette: 2,
        }),
      ),
    );
    assert.equal((await saved()).done, 0);
    assert.equal((await saved()).legacy, true);
    assert.equal(await p.locator('.future').count(), 0);
    await press('1');
    await click('.slots a');
    await exists('body.wild');
    assert.equal(await p.locator('.marker:visible').count(),0);
    await stage(0);
    await press('1');
    await click('#cancel');
    await click('.slots a');
    await exists('body.dark');
    assert.equal((await saved()).best, 9.1);
    await p.close();
    p = await fresh(file, flatMap);
    await exists('#flat');
    const layer = async () => {
      await exists('#mapImage[aria-busy="false"]');
      const value=await el('#mapImage').evaluate((x) => x.style.backgroundImage);
      assert(value.startsWith('url("data:image/'));
      return value;
    };
    const old = await layer();
    assert.equal(await p.locator('.area:visible').count(),0);
    await click('#journal');
    await click('#all');
    await click('[data-site="5"]');
    await exists('.locked');
    await close();
    await click('#progress');
    await el('#nickname').fill('Мира');
    await el('#planetName').fill('Сад');
    await click('input[name=gender][value=girl]');
    assert.match(await el('.preview canvas').getAttribute('aria-label'), /Девочка/);
    await click('#saveProfile');
    await reveal(1);
    assert.notEqual(await layer(), old);
    const day = await layer();
    await click('#night');
    assert.notEqual(await layer(), day);
    await click('#progress');
    await exists('#board');
    await p.close();
    p = await fresh(file, () =>
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw Error('Недоступно');
        },
      }),
    );
    await exists('#notice');
    await press('1');
    await el('#nickname').fill('Мира');
    await el('#planetName').fill('Сад');
    await click('[data-choice=hair]');
    await click('#saveProfile');
    await click('#stay');
    await press('2');
    await exists('#board');
    assert.deepEqual(errors, []);
    console.log('Проверены старое портфолио, отдельный курс, 2D и запрет хранения');
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err.stack?.slice(0, 1500));
  process.exitCode = 1;
});

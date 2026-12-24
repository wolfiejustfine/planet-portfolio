const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const out = path.resolve(process.argv[2] || '../planet-check');
fs.mkdirSync(out, { recursive: true });
const file = pathToFileURL(path.resolve(process.argv[3] || 'dist/index.html')).href;
const key = 'planet.course.v3.demo';
const errors = [];
function flat() {
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (name, ...args) {
    return name.startsWith('webgl') ? null : get.call(this, name, ...args);
  };
}
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] });
  let p;
  async function fresh(fn, url = file, motion = 'reduce') {
    if (p) await p.close();
    p = await b.newPage({ offline: true, reducedMotion: motion, viewport: { width: 1280, height: 800 } });
    p.on('pageerror', (err) => errors.push(err.message));
    p.on('request', (req) => {
      if (/^https?:/.test(req.url())) errors.push(req.url());
    });
    p.setDefaultTimeout(9500);
    if (fn) await p.addInitScript(fn);
    await p.goto(url);
    await p.evaluate(() => document.fonts.ready);
  }
  const el = (q) => p.locator(q),
    click = async (q) => {
      if (['#inspect', '#projects'].includes(q)) await el('#journal').click();
      await el(q).click();
    },
    press = (k) => p.keyboard.press(k);
  const closed = () => el('dialog[open]').waitFor({ state: 'hidden' });
  const data = () => p.evaluate((key) => JSON.parse(localStorage[key]), key);
  const store = () => p.evaluate(() => JSON.stringify({ ...localStorage }));
  const snap = async () => {
    await p.mouse.move(2, 2);
    await p.waitForTimeout(600);
    return p.screenshot({ style: '#hud,#labels{display:none!important}' });
  };
  const submit = async (title, link = '') => {
    await p.fill('#workTitle', title);
    await p.fill('#practice', 'Собрал разные сцены');
    await p.fill('#projectURL', link);
    await p.check('#confirmWork');
    await click('#register');
  };
  const level = (n) => click('[data-level="' + n + '"]');
  const selected = async (n) =>
    assert.equal(await el('[data-level="' + n + '"]').getAttribute('aria-pressed'), 'true');
  const view = (v) => click('button[data-view="' + v + '"]');
  const copy = async () => {
    const event = p.waitForEvent('download');
    await click('#copyProjects');
    const file = path.join(out, 'earned.html');
    await (await event).saveAs(file);
    return pathToFileURL(file).href;
  };
  try {
    await fresh();
    assert.equal(await el('#flat').count(), 0);
    assert.equal((await data()).done, 0);
    assert.equal(await el('.future').count(), 5);
    await click('#sound');
    await click('#mixMute');
    await press('Escape');
    const before = await store();
    await click('#inspect');
    assert.equal(await el('#buildingList').inputValue(), '3');
    await selected(1);
    for (const n of [2, 3, 4, 5, 1, 4, 2]) {
      await level(n);
      await selected(n);
    }
    await click('#higher');
    await selected(3);
    await click('#lower');
    await selected(2);
    await p.selectOption('#buildingList', '2');
    await level(5);
    await p.selectOption('#buildingList', '3');
    await selected(2);
    await click('#emptyLot');
    await click('#higher');
    await selected(1);
    await click('#uniform');
    await level(5);
    assert.equal((await el('#view').getAttribute('aria-label')).match(/ 5/g).length, 6);
    await click('#mine');
    assert.equal(await el('#emptyLot').getAttribute('aria-pressed'), 'true');
    await view('close');
    await p.evaluate(() => {
      for (let j = 0; j < 20; j++) document.querySelector('[data-level="' + ((j % 5) + 1) + '"]').click();
    });
    await selected(5);
    await p.mouse.click(438, 394);
    for (const k of ['e', 'u', 'm', '6', 't', 'h', 'F1']) await press(k);
    await closed();
    await p.evaluate(() => {
      location.hash = 'movie';
    });
    await p.waitForTimeout(280);
    assert.equal(new URL(p.url()).hash, '');
    assert(await el('#inspection').isVisible());
    await view('walk');
    await press('e');
    await closed();
    await press('n');
    await p.keyboard.down('s');
    await p.waitForTimeout(340);
    await p.keyboard.up('s');
    assert(await el('body.walking.dark').count());
    assert.equal(await store(), before);
    await press('Escape');
    assert(!(await el('#inspection').isVisible()));
    assert.equal(await store(), before);
    assert.equal(await el('body.dark,body.walking').count(), 0);
    await click('#sights');
    await click('[data-spot="1"]');
    await click('#plus');
    await click('#night');
    const prior = await store(),
      image = await snap();
    await click('#inspect');
    await level(4);
    await click('#lightPreview');
    await view('walk');
    await press('Space');
    await click('#leaveInspection');
    assert(image.equals(await snap()), 'Owner view not restored');
    assert.equal(await store(), prior);
    await click('#inspect');
    await p.goBack();
    await el('#inspection').waitFor({ state: 'hidden' });
    await closed();
    assert.equal(await store(), prior);
    await click('#inspect');
    await level(5);
    await p.reload();
    assert(!(await el('#inspection').isVisible()));
    assert.equal(await store(), prior);
    console.log(
      'Fresh start, arbitrary levels, mixed/all, keys, picking, hash, back, reload, muted and exact owner frame OK',
    );
    await press('4');
    assert.equal(await el('#screen').count(), 0);
    await click('#plotProjects');
    await click('#register');
    assert.match(await el('#workError').innerText(), /Подтверди/);
    await submit('Полет', 'javascript:1');
    assert.match(await el('#workError').innerText(), /http/);
    await submit('Мой полёт', 'https://example.org/one');
    await el('#stay').waitFor();
    assert.equal((await data()).projects[3].length, 1);
    assert.equal(await el('#seen').textContent(), 'Задания 0/6 · Здания 2/6');
    await click('#stay');
    await press('4');
    await el('#screen').waitFor();
    await press('Escape');
    await closed();
    const id = (await data()).projects[3][0].id;
    await click('#projects');
    await submit(' мой  ПОЛЁТ ');
    assert.match(await el('#workError').innerText(), /уже есть/);
    await click('#prior button');
    await submit('Первая сцена', 'https://example.org/one');
    assert.equal((await data()).projects[3][0].id, id);
    await submit('Вторая сцена', 'https://example.org/one');
    assert.match(await el('#workError').innerText(), /уже есть/);
    for (const n of [2, 3, 4, 5, 6]) {
      if (n !== 2) await click('#projects');
      await submit('Сцена ' + n);
      assert.equal((await data()).projects[3].length, n);
      if (n < 6) {
        assert.match(await el('.celebration header').textContent(), new RegExp('Уровень ' + n));
        if (n === 3) await p.reload();
        else await click('#stay');
      } else assert.match(await el('.summary').textContent(), /5\/5/);
    }
    await p.selectOption('#skill', '2');
    await submit('Приложение');
    await click('#walkThere');
    await el('#enter').waitFor();
    await press('e');
    await el('#swatches').waitFor();
    await press('Escape');
    await closed();
    await click('#projects');
    await p.selectOption('#skill', '0');
    await submit('Страница');
    assert.match(await el('.logbook [role=status]').textContent(), /Уровень 1/);
    await p.selectOption('#skill', '1');
    await submit('Аркада');
    await click('#stay');
    await press('1');
    await p.fill('#nickname', 'Кира');
    await p.fill('#planetName', 'Мир');
    await click('[data-choice=hair][data-index="1"]');
    await click('#saveProfile');
    assert.match(await el('.celebration header').textContent(), /Новое украшение/);
    await click('#stay');
    const earned = await data();
    assert.equal(earned.done, 1);
    assert.deepEqual(
      earned.projects.map((x) => x.length),
      [1, 1, 1, 6, 0, 0],
    );
    await click('#inspect');
    await click('#uniform');
    await level(5);
    await click('#lightPreview');
    await click('#leaveInspection');
    await click('#projects');
    const url = await copy();
    await fresh(null, url);
    const embedded = await p.evaluate(() =>
      JSON.parse(decodeURIComponent(document.querySelector('meta[name=planet-config]').content)),
    );
    for (const field of ['volume', 'seen', 'best', 'tour', 'recording', 'overrides'])
      assert(!(field in embedded));
    assert.deepEqual(embedded.projects, earned.projects);
    assert.equal(embedded.night, earned.night);
    assert.equal(await el('.future').count(), 2);
    await click('#projects');
    await p.selectOption('#skill', '2');
    await submit('Второе приложение');
    assert.match(await el('.celebration header').textContent(), /Уровень 2/);
    console.log(
      'Self-confirmation, validation, cinema first, 6 films, edits, mixed order, course overlap, clean downloadable copy OK',
    );
    await fresh(flat);
    await el('#flat').waitFor();
    await click('#inspect');
    await level(4);
    await p.selectOption('#buildingList', '5');
    await level(2);
    await click('#lightPreview');
    await p.waitForTimeout(600);
    assert.deepEqual(await el('.area').allTextContents(), ['1', '', '', '4', '', '2']);
    await p.screenshot({ path: path.join(out, 'flat.png') });
    await press('Escape');
    assert.deepEqual(await el('.area').allTextContents(), ['1', '', '', '', '', '']);
    await fresh(() => {
      const old = {
        version: 2,
        legacy: true,
        done: 2,
        seen: [3, 2],
        night: true,
        decor: 3,
        name: 'Яна',
        roof: 2,
        palette: 1,
        best: 5.7,
      };
      localStorage['planet.course.v2.demo'] = JSON.stringify(old);
      localStorage['planet.course.v2.demo.new'] = JSON.stringify({
        ...old,
        legacy: false,
        name: 'Ира',
        done: 1,
      });
    }, file + '?course=new');
    const slot = await p.evaluate(() => JSON.parse(localStorage['planet.course.v3.demo.new']));
    assert.equal(slot.name, 'Ира');
    assert.deepEqual(slot.seen, [3, 2]);
    assert.equal(slot.best, 5.7);
    assert.equal(slot.projects.flat().length, 0);
    assert.equal(await el('.future').count(), 4);
    await fresh(() =>
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw Error();
        },
      }),
    );
    await el('#notice').waitFor();
    await click('#inspect');
    await level(5);
    await press('Escape');
    await click('#projects');
    await submit('Без сети');
    await click('#stay');
    await click('#projects');
    const transient = await copy();
    await fresh(null, transient);
    assert.equal(await el('.future').count(), 4);
    assert.deepEqual(errors, []);
    console.log('2D mixed, v2 .new slot, unavailable storage, offline recovery OK');
  } finally {
    await b.close();
  }
})().catch((err) => {
  console.error(err.stack?.slice(0, 1800));
  process.exitCode = 1;
});

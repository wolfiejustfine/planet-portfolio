// Additional checks with normal motion. Drive actual elements on the offline build.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const file = pathToFileURL(path.resolve(process.argv[2] || path.join(__dirname, '../dist/index.html'))).href;
const out = process.argv[3];
const key = 'planet.course.v2.demo';

(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'], headless: true });
  const errors = [];
  try {
    const p = await b.newPage({ offline: true, viewport: { width: 1366, height: 828 } });
    p.on('pageerror', (e) => errors.push(e.message));
    p.setDefaultTimeout(9500);
    const click = (q) => p.locator(q).click();
    const press = (q) => p.keyboard.press(q);
    const wait = (n) => p.waitForTimeout(n);
    const closed = () => p.locator('dialog[open]').waitFor({ state: 'hidden' });
    const done = () => p.evaluate((key) => JSON.parse(localStorage.getItem(key)).done, key);
    const shot = async (name) => {
      if (out) await p.screenshot({ path: path.join(out, name + '.jpg'), quality: 92 });
    };
    await p.goto(file);
    await click('#sights');
    await click('.directions button:last-child');
    await click('[data-building="1"]');
    await p.locator('#enter').waitFor();
    await wait(550);
    await press('e');
    await p.locator('dialog.locked').waitFor();
    await press('Escape');
    await closed();
    await p.goForward();
    await p.locator('dialog.locked').waitFor();
    await p.goBack();
    await closed();
    await wait(650);
    await p.mouse.move(683, 278);
    await wait(150);
    assert.equal(await p.locator('.marker.hot').count(), 0, 'No stale roof hotspot');
    await p.mouse.click(683, 390);
    await p.locator('dialog.locked').waitFor();
    assert.equal(await done(), 0);
    await click('#goTask');
    await p.fill('#nickname', 'Ника');
    await p.fill('#planetName', 'Мятная');
    await click('[data-choice=hair][data-index="1"]');
    await click('[data-choice=shirt][data-index="3"]');
    await click('#saveProfile');
    assert.equal(await done(), 1);
    await wait(500);
    await shot('growing');
    await wait(1400);
    await shot('built');
    await click('#stay');
    await p.locator('#enter').waitFor();
    assert.match(await p.locator('#enter').innerText(), /Игровой центр/);
    await p.mouse.click(683, 278);
    await p.locator('#board').waitFor();
    for (let i = 1; i <= 9; i++) await click('[data-num="' + i + '"]');
    await p.locator('.celebration').waitFor();
    assert.equal(await done(), 2);
    await p.reload();
    await closed();
    assert.equal(await done(), 2);
    await click('#progress');
    await click('[data-pal="3"]');
    await click('#applyPalette');
    await click('#walkThere');
    await p.locator('#enter').waitFor();
    assert.match(await p.locator('#enter').innerText(), /Кинотеатр/);
    await press('e');
    await p.locator('#play').waitFor();
    assert.equal(await done(), 3);
    await p.close();
    console.log(
      'Animated reveal, E, history, raycasts before and after, stay, reload during build, walk to cinema OK',
    );
    const mobile = await b.newPage({
      offline: true,
      isMobile: true,
      hasTouch: true,
      viewport: { width: 390, height: 844 },
    });
    mobile.on('pageerror', (e) => errors.push(e.message));
    mobile.setDefaultTimeout(10000);
    await mobile.addInitScript(
      (key) =>
        localStorage.setItem(
          key,
          JSON.stringify({ version: 2, done: 4, name: 'Яна', planet: 'Сад', decor: 15 }),
        ),
      key,
    );
    await mobile.goto(file + '#studio');
    await mobile.setInputFiles('#localAudio', path.join(__dirname, '../src/bird.mp3'));
    assert.equal(await mobile.locator('#heard').count(), 0);
    await mobile.locator('#playback audio').evaluate((a) => a.play());
    await mobile.tap('#heard');
    await mobile.waitForTimeout(1700);
    assert.equal(await mobile.evaluate((key) => JSON.parse(localStorage[key]).done, key), 5);
    for (const [width, height] of [
      [390, 844],
      [320, 568],
      [568, 320],
      [844, 390],
    ]) {
      await mobile.setViewportSize({ width, height });
      await mobile.waitForTimeout(160);
      if (out) await mobile.screenshot({ path: path.join(out, 'prize' + width + '.jpg'), quality: 92 });
      const box = await mobile.locator('#walkThere').boundingBox();
      assert(box && box.y + box.height <= height && box.x >= 0);
    }
    await mobile.locator('dialog.celebration').waitFor({ state: 'hidden' });
    await mobile.tap('#progress');
    await mobile.locator('#slide').waitFor();
    assert.deepEqual(errors, []);
    console.log('User file, mobile construction, timed return to the controls OK');
  } finally {
    await b.close();
  }
})().catch((err) => {
  console.error(err.stack?.slice(0, 1000));
  process.exitCode = 1;
});

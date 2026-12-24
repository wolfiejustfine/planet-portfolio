// Compare the two offline builds with identical camera, clock and viewport.
// Hide the interface only during screen capture, leaving all hit targets active.
const { chromium } = require('playwright');
const { PNG } = require('pngjs');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const [reference, report] = process.argv.slice(2);
assert(reference, 'Supply the path to the previous HTML build');
let match;
const pictures = new Map(),
  rows = [];
async function capture(browser, source, baseline) {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
  });
  p.setDefaultTimeout(15000);
  await p.context().setOffline(true);
  const tap = (sel) => p.locator(sel).first().tap(),
    resize = (width, height) => p.setViewportSize({ width, height });
  if (!baseline && match) await p.addInitScript(snapshot => {
    localStorage.setItem('planet.course.v3.demo', JSON.stringify(snapshot));
  }, match);
  await p.goto(pathToFileURL(path.resolve(source)).href);
  await p.evaluate(() => document.fonts.ready);
  assert(!(await p.locator('#flat').count()));
  if (baseline) {
    match = await p.evaluate(() => {
      const encoded = document.querySelector('meta[name=planet-config]').content;
      return encoded ? JSON.parse(decodeURIComponent(encoded)) : null;
    });
    if (match) assert.equal(match.done, 6, 'Use a completed export for all six views');
  }
  const photo = async (name) => {
    await p.waitForTimeout(360);
    const img = PNG.sync.read(
      await p.screenshot({
        style: '#hud,#labels,dialog,dialog::backdrop{opacity:0!important;backdrop-filter:none!important}',
      }),
    );
    if (baseline) {
      pictures.set(name, img);
      return;
    }
    const { data: a, width, height } = pictures.get(name),
      b = img.data;
    assert.equal(width, img.width);
    assert.equal(height, img.height);
    let abs = 0,
      different = 0,
      over8 = 0,
      max = 0;
    for (let j = 0; j < a.length; j += 4) {
      const delta = Math.max(
        Math.abs(a[j] - b[j]),
        Math.abs(a[j + 1] - b[j + 1]),
        Math.abs(a[j + 2] - b[j + 2]),
      );
      if (delta > 0) different++;
      if (delta > 8) over8++;
      max = Math.max(max, delta);
      abs += delta;
    }
    const pixelCount = width * height;
    const row = {
      name,
      width,
      height,
      pixelCount,
      mean: +(abs / pixelCount).toFixed(6),
      max,
      different,
      over8,
    };
    console.log(name, different, over8);
    rows.push(row);
  };
  for (const [w, h] of [
    [320, 568],
    [568, 320],
    [844, 390],
    [768, 1024],
    [390, 844],
  ]) {
    await resize(w, h);
    await photo('world' + w);
  }
  await tap('#walk');
  await photo('square');
  for (const [i, name] of ['falls', 'bridge', 'lake', 'forest', 'flowers', 'pine'].entries()) {
    await tap('#sights');
    await tap('[data-spot="' + i + '"]');
    await photo(name);
    if (i === 1) {
      await tap('#night');
      await photo(name + '-night');
      await tap('#night');
    }
  }
  await tap('#night');
  await tap('#overview');
  await photo('night');
  for (const [i, name] of ['home', 'arcade', 'lab', 'cinema', 'studio', 'expo'].entries()) {
    await tap('#sights');
    await tap('.directions button:last-child');
    await tap('[data-building="' + i + '"]');
    await photo(name);
  }
  await resize(844, 390);
  await photo('wide');
  await tap('#enter');
  await photo('sheet');
  await p.close();
}
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
  try {
    await capture(browser, reference, true);
    await capture(browser, path.resolve(__dirname, '../dist/index.html'), false);
    if (report) fs.writeFileSync(report, JSON.stringify(rows, null, 2));
    assert.equal(rows.length, 22);
    for (const r of rows) assert(r.over8 / r.pixelCount < 0.001, 'Inspect scene ' + r.name);
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err.message.slice(0, 350));
  process.exitCode = 1;
});

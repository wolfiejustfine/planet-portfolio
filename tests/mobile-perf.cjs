// Run after npm run build. Optional reference argument points to an earlier offline HTML.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const previous = process.argv[2] === '--current' ? null : process.argv[2],
  report = process.argv[3],
  runs = Number(process.argv[4] || 3);
const files = previous
  ? [previous, path.resolve(__dirname, '../dist/index.html')]
  : [path.resolve(__dirname, '../dist/index.html')];
const config = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  hasTouch: true,
  isMobile: true,
};
const round = (x) => Math.round(x * 100) / 100;
function quantile(a, p) {
  const b = [...a].sort((a, b) => a - b);
  return b.length ? round(b[Math.floor(p * (b.length - 1))]) : null;
}
function summary(frames) {
  const times = frames.slice(1).map((a, i) => a.t - frames[i].t);
  const median = (key) => quantile(frames.map((a) => a[key]).filter(Number.isFinite), 0.5);
  return {
    ms: round((frames.at(-1).t - frames[0].t) / times.length),
    p95: quantile(times, 0.95),
    cpu: median('cpu'),
    gpu: median('gpu'),
    calls: median('calls'),
    triangles: median('triangles'),
    gpuBufferBytes: median('bytes'),
  };
}
function observe() {
  let gl,
    ext,
    queries = [],
    active = null;
  const bindings = new Map(),
    lengths = new Map();
  let bytes = 0,
    calls = 0,
    triangles = 0;
  const web = WebGL2RenderingContext.prototype;
  const bind = web.bindBuffer,
    alloc = web.bufferData,
    del = web.deleteBuffer;
  web.bindBuffer = function (t, b) {
    bindings.set(t, b);
    return bind.apply(this, arguments);
  };
  web.bufferData = function (t, a) {
    // Three.js explicitly binds the target before each bufferData upload.
    const obj = bindings.get(t);
    const length = typeof a === 'number' ? a : a.byteLength;
    bytes += length - (lengths.get(obj) || 0);
    lengths.set(obj, length);
    return alloc.apply(this, arguments);
  };
  web.deleteBuffer = function (b) {
    bytes -= lengths.get(b) || 0;
    lengths.delete(b);
    return del.apply(this, arguments);
  };
  window.framesLog = [];
  for (const n of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
    const original = web[n];
    web[n] = function (...args) {
      if (!gl) {
        gl = this;
        ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
        const renderer = gl.getExtension('WEBGL_debug_renderer_info');
        window.details = {
          renderer: renderer ? gl.getParameter(renderer.UNMASKED_RENDERER_WEBGL) : 'unknown',
          size: [gl.drawingBufferWidth, gl.drawingBufferHeight],
          timer: !!ext,
        };
      }
      if (!calls && ext) {
        active = gl.createQuery();
        gl.beginQuery(ext.TIME_ELAPSED_EXT, active);
      }
      calls++;
      if (args[0] === 4)
        triangles +=
          ((n.includes('Arrays') ? args[2] : args[1]) / 3) * (n.includes('Instanced') ? args.at(-1) : 1);
      return original.apply(this, args);
    };
  }
  function sample(cpu) {
    if (!calls) return;
    const frame = { t: performance.now(), calls, triangles, bytes, cpu };
    if (active) {
      gl.endQuery(ext.TIME_ELAPSED_EXT);
      queries.push([active, frame]);
      active = null;
      if (gl.getParameter(ext.GPU_DISJOINT_EXT)) {
        for (const [q] of queries) gl.deleteQuery(q);
        queries = [];
      }
      while (queries.length && gl.getQueryParameter(queries[0][0], gl.QUERY_RESULT_AVAILABLE)) {
        const [q, row] = queries.shift();
        row.gpu = gl.getQueryParameter(q, gl.QUERY_RESULT) * 1e-6;
        gl.deleteQuery(q);
      }
    }
    window.framesLog.push(frame);
    calls = triangles = 0;
  }
  const tick = window.requestAnimationFrame.bind(window);
  // The initial frame is submitted synchronously during module setup.
  tick(() => sample(null));
  window.requestAnimationFrame = (fn) =>
    tick((t) => {
      const begin = performance.now();
      fn(t);
      sample(performance.now() - begin);
    });
}
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
  const results = { levels: [5,5,5,5,5,5], done:6, decor:31, browser: browser.version(), config, runs: [] };
  try {
    for (let i = 0; i < runs; i++)
      for (const j of i % 2 === 0 ? [...files.keys()] : [...files.keys()].reverse()) {
        const page = await browser.newPage(config);
        await page.context().setOffline(true);
        await page.addInitScript(observe);
        await require('./fixture.cjs')(page,5);
        await page.goto(pathToFileURL(path.resolve(files[j])).href);
        assert.equal(await page.locator('#flat').count(), 0);
        assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage['planet.course.v3.demo']).projects.map(list=>list.length)),results.levels);
        const tap = (sel) => page.locator(sel).tap();
        async function collect(n) {
          return await page.evaluate(async (n) => {
            const log = window.framesLog,
              base = log.length;
            await new Promise((resolve, reject) => {
              const deadline = performance.now() + 30000;
              function tick() {
                if (log.length >= base + n + 8) resolve();
                else if (performance.now() > deadline)
                  reject(new Error('Timed out waiting for rendered frames'));
                else requestAnimationFrame(tick);
              }
              requestAnimationFrame(tick);
            });
            return log.slice(base + 4, base + 4 + n);
          }, n);
        }
        const overview = await collect(18);
        const row = await page.evaluate(() => ({ device: window.details, first: window.framesLog[0].t }));
        await tap('#walk');
        await page.waitForTimeout(1700);
        const joystick = await page.locator('#stick').boundingBox();
        const cdp = await page.context().newCDPSession(page);
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchStart',
          touchPoints: [{ x: joystick.x + joystick.width * 0.5, y: joystick.y + joystick.height * 0.6 }],
        });
        const walk = await collect(70);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await tap('#sights');
        await tap('[data-spot="0"]');
        await page.waitForTimeout(1350);
        await tap('#night');
        await page.waitForTimeout(600);
        // A held pointer requests continuous frames at the same waterfall camera.
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 201, y: 313 }] });
        const falls = await collect(70);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
        const summaryRow = {
          first: round(row.first),
          overview: summary(overview),
          walk: summary(walk),
          falls: summary(falls),
        };
        console.log(j === files.length - 1 ? 'current' : 'base', i + 1, JSON.stringify(summaryRow));
        results.runs.push({
          current: j === files.length - 1,
          run: i + 1,
          device: row.device,
          summary: summaryRow,
          samples: { overview, walk, falls },
        });
        await page.close();
      }
    if (report) fs.writeFileSync(report, JSON.stringify(results));
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err.message.slice(0, 350));
  process.exitCode = 1;
});

// Package two trusted local builds for an offline comparison on a real device.
// Each copy runs inside a fresh frame with no access to the owner's storage.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const [previous, output] = process.argv.slice(2);
if (!previous || !output) throw new Error('Expected: previous.html output.html');
const files = [previous, fileURLToPath(new URL('../dist/index.html', import.meta.url))];

async function measure() {
  const send = (data) => parent.postMessage(data, '*');
  try {
    const $ = (q) => document.querySelector(q);
    if ($('#flat')) throw new Error('В браузере нет WebGL 2. Откройте файл в браузере с поддержкой 3D.');
    const canvas = $('#view'),
      gl = canvas.getContext('webgl2');
    const start = [innerWidth, innerHeight],
      ratio = devicePixelRatio;
    let aborted = false,
      times = null,
      pending = false;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) aborted = true;
    });
    canvas.addEventListener('webglcontextlost', () => {
      aborted = true;
    });
    const wait = async (ms) => {
      await new Promise((resolve) => setTimeout(resolve, ms));
      if (aborted || innerWidth !== start[0] || innerHeight !== start[1] || ratio !== devicePixelRatio)
        throw new Error(
          'Условия изменились. Оставьте экран открытым, не поворачивайте устройство и повторите тест.',
        );
    };
    // Sample once after a render task that cleared the colour buffer. This
    // excludes rAF callbacks where the renderer deliberately skipped work.
    const clear = gl.clear;
    gl.clear = function (mask) {
      if (times && !pending && mask & gl.COLOR_BUFFER_BIT) {
        pending = true;
        queueMicrotask(() => {
          pending = false;
          if (times) times.push(performance.now());
        });
      }
      return clear.call(this, mask);
    };
    const walk = (type, code) =>
      window.dispatchEvent(new KeyboardEvent(type, { code, key: code.slice(-1).toLowerCase() }));
    async function route(label) {
      send({ label });
      await wait(1850);
      times = [];
      for (const key of ['KeyS', 'KeyW', 'KeyS', 'KeyW', 'KeyS', 'KeyW']) {
        walk('keydown', key);
        await wait(1000);
        walk('keyup', key);
      }
      const samples = times;
      times = null;
      if (samples.length < 4) throw new Error('Недостаточно кадров для сравнения.');
      const intervals = samples
        .slice(1)
        .map((t, i) => t - samples[i])
        .sort((a, b) => a - b);
      const fps = (1000 * intervals.length) / (samples.at(-1) - samples[0]);
      return [fps, intervals[Math.floor(0.95 * (intervals.length - 1))]];
    }
    await document.fonts.ready;
    await wait(550);
    $('#walk').click();
    const day = await route('Площадь днём');
    $('#night').click();
    $('#sights').click();
    $('[data-spot="0"]').click();
    const night = await route('Водопад ночью');
    send({
      day,
      night,
      size: start.join(' × ') + ' · WebGL ' + gl.drawingBufferWidth + ' × ' + gl.drawingBufferHeight,
    });
  } catch (e) {
    send({ error: e.message });
  }
}
function controller() {
  const $ = (q) => document.querySelector(q);
  let run = 0,
    frame = null,
    order,
    version,
    results,
    timeout;
  const decimal = (v) => v.toFixed(1).replace('.', ',');
  function close() {
    clearTimeout(timeout);
    frame?.remove();
    frame = null;
  }
  function stop(msg) {
    close();
    $('#status').hidden = true;
    $('#panel').hidden = false;
    $('#note').textContent = msg;
  }
  function next() {
    close();
    version = order.shift();
    if (version === undefined) {
      const [a, b] = results;
      if (a.size !== b.size || !a.size.startsWith([innerWidth, innerHeight].join(' × ') + ' ·'))
        return stop('Размеры экрана различались. Повторите тест в одной ориентации.');
      $('#size').textContent = a.size;
      $('#result').hidden = false;
      for (const place of ['day', 'night']) {
        $('#' + place).replaceChildren();
        for (const label of [
          place === 'day' ? 'Площадь' : 'Водопад',
          ...results.map((row) => decimal(row[place][0]) + ' / ' + decimal(row[place][1])),
        ]) {
          const cell = document.createElement('td');
          cell.textContent = label;
          $('#' + place).append(cell);
        }
      }
      $('#title').textContent = 'Результаты на этом устройстве';
      $('#intro').hidden = true;
      $('#start').textContent = 'Повторить в обратном порядке';
      return stop(
        'Чем выше FPS и меньше задержка, тем плавнее движение. Если оба результата упираются в частоту экрана, разница может быть незаметна.',
      );
    }
    $('#progress').textContent = 'Этап ' + (version + 3) + ' · Загрузка';
    frame = document.createElement('iframe');

    frame.title = 'Тест прогулки';
    frame.inert = true;
    const bytes = Uint8Array.from(atob($('#build' + version).textContent), (s) => s.charCodeAt(0));
    const html = new TextDecoder().decode(bytes);
    // Keep the same device scale factor in the parent and child in Chrome.
    // The test only loads trusted local copies. Block storage before either app starts.
    const isolate = "<script>Object.defineProperty(window,'localStorage',{value:null})<" + '/script>';
    frame.srcdoc = html
      .replace('<head>', '<head>' + isolate)
      .replace('</body>', () => '<script>(' + measure.toString() + ')()<' + '/script></body>');
    document.body.append(frame);
    timeout = setTimeout(
      () => stop('Тест не завершился за минуту. Проверьте поддержку WebGL 2 и повторите запуск.'),
      60000,
    );
  }
  addEventListener('message', (e) => {
    if (!frame || e.source !== frame.contentWindow) return;
    const data = e.data;
    if (data.error) return stop(data.error);
    if (data.label) $('#progress').textContent = 'Этап ' + (version + 3) + ' · ' + data.label;
    if (data.day && data.night) {
      results[version] = data;
      next();
    }
  });
  $('#start').onclick = () => {
    results = [];
    order = run++ % 2 ? [1, 0] : [0, 1];
    $('#panel').hidden = true;
    $('#status').hidden = false;
    $('#result').hidden = true;
    next();
  };
  $('#cancel').onclick = () => stop('Тест остановлен.');
}
const html = `<!doctype html><html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Моя планета · Проверка на телефоне</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#172d59;background:linear-gradient(140deg,#d9efff,#eee8ff);min-height:100dvh;font:16px/1.45 system-ui,sans-serif}
main{width:min(94%,500px);margin:auto;padding:max(20px,env(safe-area-inset-top)) 0 max(20px,env(safe-area-inset-bottom))}
article{background:white;border-radius:26px;padding:clamp(16px,5vw,36px);box-shadow:0 12px 40px #17346612}
h1{font-size:clamp(23px,6vw,32px);line-height:1.12;letter-spacing:-.7px;margin:12px 0}
p{color:#485878}small{font-weight:bold;font-size:13px;color:#6251c4}
button{color:white;background:#6343dd;border:0;border-radius:24px;padding:14px 20px;font:bold 16px system-ui;cursor:pointer}
#start{width:100%}#note,#size,#result p{font-size:14px}
table{width:100%;border-collapse:collapse;font-size:clamp(12px,3.8vw,15px);font-variant-numeric:tabular-nums}
td,th{padding:10px 4px;text-align:right;border-bottom:1px solid #e1e9fa}td:first-child,th:first-child{text-align:left}td:last-child{font-weight:bold;color:#147967}
iframe{position:fixed;inset:0;width:100%;height:100%;border:0;pointer-events:none}
#status{position:fixed;left:50%;z-index:2;transform:translateX(-50%);top:max(10px,env(safe-area-inset-top));width:max-content;background:#152253ef;color:white;border-radius:30px;font-weight:bold;padding:5px 5px 5px 14px;font-size:14px}
#cancel{font-size:14px;padding:12px;margin-left:10px}
</style></head><body>
<main id="panel"><article><small>МОЯ ПЛАНЕТА · ЭТАПЫ 3 И 4</small>
<h1 id="title">Проверка на телефоне</h1>
<p id="intro">Две версии по очереди проведут героя по площади днём и у водопада ночью. Тест займёт около 40 секунд. Не сворачивайте страницу и не поворачивайте устройство.</p>
<div id="result" hidden><p id="size"></p><table><thead><tr><th>Маршрут</th><th>Этап 3</th><th>Этап 4</th></tr></thead><tbody><tr id="day"></tr><tr id="night"></tr></tbody></table>
<p>В каждой ячейке указаны FPS и задержка в мс. Считаем кадры, переданные в WebGL за 6 секунд. Задержка — интервал, в который уложились 95% кадров.</p></div>
<p id="note">Тест работает без сети. Профиль и сохранённые работы не изменятся. Результаты останутся на этом экране.</p>
<button id="start">Сравнить версии</button></article></main>
<div id="status" hidden><span id="progress"></span><button id="cancel">Стоп</button></div>
${files.map((f, i) => '<script id="build' + i + '" type="application/octet-stream">' + fs.readFileSync(f).toString('base64') + '</script>').join('')}
<script>${measure.toString()}\n(${controller.toString()})()</script></body></html>`;
fs.writeFileSync(output, html);

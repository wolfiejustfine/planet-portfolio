// Compose the thirty untouched, matched-camera game captures locally with the bundled game fonts.
const fs = require('node:fs'),
  path = require('node:path');
const { chromium } = require('playwright');
const dir = process.argv[2],
  target = process.argv[3];
const titles = JSON.parse(fs.readFileSync(path.join(dir, 'titles.json')));
const names = ['Дом автора', 'Игровой центр', 'Лаборатория', 'Кинотеатр', 'Студия звука', 'Павильон'];
const images = [3, 0, 1, 2, 4, 5].flatMap((id) =>
  [1, 2, 3, 4, 5].map(
    (l) =>
      'data:image/jpeg;base64,' +
      fs.readFileSync(path.join(dir, 'model-' + id + '-' + l + '.jpg')).toString('base64'),
  ),
);
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  try {
    const p = await b.newPage({ offline: true });
    await p.goto(require('node:url').pathToFileURL(path.resolve('dist/index.html')).href);
    const bytes = await p.evaluate(
      async ({ names, titles, images, ratio }) => {
        await document.fonts.ready;
        const sheet = document.createElement('canvas'),
          ctx = sheet.getContext('2d');
        sheet.width = 2700 * ratio;
        sheet.height = 3970 * ratio;
        ctx.scale(ratio, ratio);
        ctx.fillStyle = '#f0f5ff';
        ctx.fillRect(0, 0, 2700, 3970);
        const label = (s, x, y, sz, max, c = '#182b57', align = 'left') => {
          ctx.font = '1000 ' + sz + 'px nunito';
          ctx.textAlign = align;
          ctx.fillStyle = c;
          ctx.fillText(s, x, y, max);
        };
        label('Моя планета', 47, 85, 72, 800);
        label('Как растут здания', 2652, 82, 52, 1350, '#6140ce', 'right');
        const order = [3, 0, 1, 2, 4, 5];
        for (let i = 0; i < 30; i++) {
          const r = Math.floor(i / 5),
            j = i % 5,
            x = 65 + 518 * j,
            y = 176 + 632 * r;
          const col = ['#c3424b', '#bf561a', '#6645cd', '#057869', '#b13285', '#915407'][r];
          if (!j) label(names[order[r]], x, y - 17, 41, 990, col);
          const pic = new Image();
          pic.src = images[i];
          await pic.decode();
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(x, y, 466, 565, 24);
          ctx.clip();
          ctx.fillStyle = '#fff';
          ctx.fillRect(x, y, 466, 565);
          ctx.drawImage(pic, x, y, 466, 525);
          ctx.restore();
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(x + 35, y + 35, 25, 0, 7);
          ctx.fill();
          label(String(j + 1), x + 35, y + 46, 32, 55, 'white', 'center');
          label(titles[r][j], x + 233, y + 552, 26, 452, '#192e60', 'center');
        }
        return sheet.toDataURL('image/jpeg', 0.952).split(',')[1];
      },
      { names, images, titles, ratio: Number(process.argv[4] || 1) },
    );
    fs.writeFileSync(target, Buffer.from(bytes, 'base64'));
  } finally {
    await b.close();
  }
})();

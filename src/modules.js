import { cinema } from './film.js';
import { studio } from './studio.js';
export const palettes = [
  ['Летний луг', '#8bd858', '#3ed8ef'],
  ['Золотая осень', '#edb856', '#3594dd'],
  ['Лавандовые холмы', '#b399e3', '#62cddd'],
  ['Арктический лёд', '#a1eeec', '#3383ed'],
];
import { author } from './author.js';
function arcade({ el, data, save, finish, $ }) {
  el.innerHTML =
    '<p>Найди числа от 1 до 9 по порядку. Таймер запустится при нажатии на 1.</p>' +
    '<div class="meter"><b id="target" aria-live="polite"></b><span id="time">0,0 с</span></div><div id="board"></div>' +
    '<div class="meter"><small id="best"></small><button class="textAction" id="again">Заново</button></div>';
  let timer;
  const fmt = (v) => v.toFixed(1).replace('.', ',') + ' с';
  const best = () => ($('#best').textContent = data.best ? 'Рекорд · ' + fmt(data.best) : 'Таблица 3 × 3');
  function start() {
    clearInterval(timer);
    let next = 1,
      t0 = 0;
    let nums = Array.from({ length: 9 }, (_, i) => i + 1);
    for (let i = 8; i > 0; i--) {
      let j = Math.floor(Math.random() * (i + 1));
      [nums[i], nums[j]] = [nums[j], nums[i]];
    }
    const board = $('#board'),
      label = $('#target');
    label.textContent = 'Найди 1';
    $('#time').textContent = '0,0 с';
    best();
    board.innerHTML = nums.map((n) => '<button data-num="' + n + '">' + n + '</button>').join('');
    function clock() {
      const s = (performance.now() - t0) / 1000;
      $('#time').textContent = fmt(s);
      return s;
    }
    board.querySelectorAll('button').forEach((b, j) => {
      b.onclick = () => {
        if (next !== nums[j]) {
          b.animate(
            [
              { background: '#ffbdc9', transform: 'translateX(-4px)' },
              { transform: 'translateX(4px)' },
              { transform: 'none' },
            ],
            230,
          );
          return;
        }
        if (next === 1) {
          t0 = performance.now();
          timer = setInterval(clock, 95);
        }
        b.disabled = true;
        b.classList.add('hit');
        next++;
        if (next <= 9) label.textContent = 'Найди ' + next;
        else {
          clearInterval(timer);
          let dt = clock();
          label.textContent = 'Готово!';
          data.best = Math.min(data.best || Infinity, dt);
          save();
          best();
          $('#again').textContent = 'Ещё раз';
          finish();
        }
      };
    });
  }
  $('#again').onclick = start;
  start();
  return () => clearInterval(timer);
}
function lab({ el, $, palette, night, data, icon, finish, preview }) {
  el.innerHTML =
    '<p>Выбери цвет травы и озёр. Нажми «Применить», чтобы сохранить свою палитру.</p><div id="swatches">' +
    palettes
      .map(
        ([name, land, sea], i) =>
          '<button data-pal="' +
          i +
          '"><i style="background:linear-gradient(125deg,' +
          land +
          ' 59%,' +
          sea +
          ' 59%)"></i><span>' +
          name +
          '<small>' +
          land.toUpperCase() +
          ' · ' +
          sea.toUpperCase() +
          '</small></span>' +
          icon('check') +
          '</button>',
      )
      .join('') +
    '</div><button class="action" id="applyPalette" disabled>Применить</button><button id="lights"  class="soft"></button>';
  const lights = () =>
    ($('#lights').innerHTML =
      icon(data.night ? 'sun' : 'moon') + (data.night ? 'Посмотреть днём' : 'Посмотреть ночью'));
  $('#lights').onclick = () => {
    night(!data.night);
    lights();
  };
  lights();
  const buttons = [...el.querySelectorAll('[data-pal]')];
  let selected = data.palette;
  function sync() {
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', selected === i));
  }
  buttons.forEach(
    (b, i) =>
      (b.onclick = () => {
        selected = i;
        preview({ ...data, palette: i });
        $('#applyPalette').disabled = false;
        $('#applyPalette').textContent = 'Применить';
        sync();
      }),
  );
  sync();
  $('#applyPalette').onclick = () => {
    palette(selected);
    $('#applyPalette').disabled = true;
    $('#applyPalette').textContent = 'Применено';
    finish();
  };
  return () => preview(data);
}
export function expo({
  finish,
  el,
  data,
  icon,
  $,
  slides = [
    [
      'globe',
      'Одна планета, шесть работ',
      `Я ${data.gender === 'girl' ? 'хотела' : 'хотел'}, чтобы мои проекты можно было исследовать. Так появилась планета, где у каждой работы есть свой дом.`,
    ],
    [
      'game',
      'Как устроена прогулка',
      'От звезды расходятся шесть дорожек. К нужной работе можно подойти, нажать на здание или выбрать её в меню.',
    ],
    [
      'film',
      'От игры до мультфильма',
      `В игре я проверяю внимание, в приложении меняю палитру. Для полёта ракеты я ${data.gender === 'girl' ? 'придумала' : 'придумал'} анимацию и реплику пилота.`,
    ],
    [
      'prize',
      'Что дальше?',
      'Хочу показать планету одноклассникам и узнать, какую работу они найдут первой и где им понадобится подсказка.',
    ],
  ],
}) {
  let idx = 0;
  el.innerHTML =
    '<div id="slide" aria-live="polite"></div><div class="meter"><button class="soft" id="prevSlide" aria-label="Предыдущий слайд">' +
    icon('back') +
    '</button><b id="page"></b><button class="soft" id="nextSlide" aria-label="Следующий слайд">' +
    icon('next') +
    '</button></div>';
  if (finish && data.done < 6) {
    el.insertAdjacentHTML('beforeend', '<button id="finishShow" class="action" hidden>Завершить показ</button>');
    $('#finishShow').onclick = () => { if (idx === slides.length-1) finish(); };
  }
  function draw() {
    if ($('#finishShow')) $('#finishShow').hidden = idx !== slides.length-1;
    const [ic, name, copy] = slides[idx];
    $('#slide').className = 'slide' + idx;
    $('#slide').innerHTML =
      '<div class="slideTop"><span></span>' + icon(ic) + '</div><h3>' + name + '</h3><p>' + copy + '</p>';
    $('.slideTop span').textContent = finish ? 'Пример презентации' : data.name + '  /  ' + data.grade + ' класс';
    $('#page').textContent = idx + 1 + ' из 4';
    $('#prevSlide').disabled = idx === 0;
    $('#nextSlide').disabled = idx === 3;
  }
  $('#prevSlide').onclick = () => {
    idx--;
    draw();
  };
  $('#nextSlide').onclick = () => {
    idx++;
    draw();
  };
  draw();
  function key(e) {
    if (e.target.tagName === 'INPUT') return;
    if (e.key === 'ArrowRight') $('#nextSlide').click();
    if (e.key === 'ArrowLeft') $('#prevSlide').click();
  }
  addEventListener('keydown', key);
  return () => removeEventListener('keydown', key);
}
export const workshops = [author, arcade, lab, cinema, studio, expo];

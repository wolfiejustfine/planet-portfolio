import { expo } from './modules.js';

// Only demonstration material lives here. No reference to the owner's profile,
// recording, links, save routine or export handler is passed to these projects.
export const destinations = {
  aurora: {
    title: 'Аврора',
    name: 'Ника Снег',
    grade: '8',
    palette: 3,
    night: true,
    featured: 2,
    bio: 'Я рисую светом! Попробуй смешать цвета северного сияния, а потом отыщи пары звёзд в моей игре.',
    titles: [
      'Дневник полярницы',
      'Звёздные пары',
      'Северное сияние',
      'За полярной звездой',
      'Шёпот льда',
      'Как я рисую светом',
    ],
    lines: [
      'Тише… На льду загорелась первая звезда.',
      'Смотри, её луч разбудил всё небо!',
      'Теперь я знаю дорогу к дому.',
    ],
    slides: [
      [
        'moon',
        'Ночь на Авроре',
        'Мне хотелось нарисовать ночь, в которой не страшно заблудиться. Так родилась идея звезды-проводника.',
      ],
      [
        'lab',
        'Занавес из света',
        'Я наложила друг на друга прозрачные волны. Попробуй в лаборатории изменить их высоту.',
      ],
      [
        'game',
        'Внимание к деталям',
        'В игре нужно запомнить, где спрятаны одинаковые символы. Каждая пара зажигает две точки на карте.',
      ],
      [
        'film',
        'Мой короткий фильм',
        'Звезда пролетает над ледяными горами. Последнюю фразу героиня произносит уже у дома.',
      ],
    ],
  },
  amber: {
    title: 'Янтарь',
    name: 'Лев Искра',
    grade: '9',
    palette: 1,
    night: false,
    featured: 1,
    bio: 'Люблю скорость и яркие закаты. В моём Игровом центре можно поймать целый кометный дождь. Сколько секунд тебе понадобится?',
    titles: [
      'Дневник ловца комет',
      'Ловец комет',
      'Мастерская заката',
      'Воздушная почта',
      'Письмо с высоты',
      'История одной кометы',
    ],
    lines: [
      'Почта отправляется! На борту письмо для солнца.',
      'Выше облаков, прямо к золотому свету…',
      'А вот и ответ — солнечный зайчик!',
    ],
    slides: [
      ['sun', 'Вечер на Янтаре', 'На закате я увидел в небе длинный след и придумал игру про кометы.'],
      [
        'game',
        'Поймай десять',
        'Комета меняет место после каждого касания. Я убрал штрафы, чтобы можно было спокойно тренироваться.',
      ],
      [
        'lab',
        'Три цвета неба',
        'Жёлтый, розовый и сиреневый плавно сменяют друг друга. В лаборатории можно остановить закат в любой момент.',
      ],
      [
        'film',
        'Письмо для солнца',
        'Я отправил воздушный шар за последним лучом дня. Реплики пилота можно прочитать в студии.',
      ],
    ],
  },
};
// The new travellers share the playable sky and arcade templates. Each has
// their own caption track, portfolio, favourite project and session records.
const visitors = [
  [
    'ocean',
    'Океания',
    'Майя Волна',
    0,
    false,
    '#5de3a7',
    '#128edf',
    'Маяк на острове',
    'Я наблюдаю за морем с маяка и рисую карты островов.',
    ['Смотри, как тихо в бухте…', 'Вон за облаком наш остров!', 'В окнах маяка уже зажгли свет.'],
  ],
  [
    'neon',
    'Неон',
    'Марк Луч',
    2,
    true,
    '#7c69cc',
    '#16d6ee',
    'Огни города',
    'Я придумываю города будущего. Мои дома светятся по вечерам.',
    [
      'На площади зажёгся фонарь.',
      'Крыши стали розовыми, а улицы голубыми!',
      'С высоты наш город похож на созвездие.',
    ],
  ],
  [
    'fantasy',
    'Фантазия',
    'Лада Сон',
    2,
    false,
    '#d99cf5',
    '#49cbea',
    'Сад чудес',
    'Люблю выращивать гигантские грибы и сочинять истории о полётах.',
    ['Из травы не видно дороги…', 'Взлетаем над шляпками грибов!', 'Отсюда виден весь сказочный сад.'],
  ],
  [
    'magma',
    'Магма',
    'Тим Горин',
    1,
    true,
    '#cb6152',
    '#ff7a28',
    'Дыхание вулкана',
    'Я ищу кометы над вулканами. В моей коллекции есть даже осколок метеорита.',
    [
      'Над долиной встаёт горячий воздух.',
      'Наш шар поднялся выше вулкана!',
      'Далеко внизу светится река лавы.',
    ],
  ],
];
for (const [theme, title, name, palette, night, land, sea, filmName, bio, lines] of visitors) {
  const ice = theme === 'neon' || theme === 'fantasy';
  destinations[theme] = {
    theme,
    title,
    name,
    palette,
    night,
    land,
    sea,
    bio,
    lines,
    ice,
    grade: '8',
    featured: ice ? 2 : 1,
    titles: [
      'Путевые заметки',
      ice ? 'Звёздные пары' : 'Ловец комет',
      ice ? 'Волны света' : 'Цвета заката',
      filmName,
      'За кадром',
      'Мой мир',
    ],
    slides: [
      ['moon', title, bio],
      ['film', filmName, lines[1]],
      [
        'game',
        'Игра на планете',
        ice
          ? 'Попробуй запомнить, где спрятались парные звёзды.'
          : 'Поймай десять комет, пока они кружат в небе.',
      ],
    ],
  };
}
function author({ el, place, icon, openSite }) {
  el.innerHTML =
    '<div class="authorLine"><span class="avatar">' +
    place.name[0] +
    '</span><div><h3 id="name">' +
    place.name +
    '</h3><span>' +
    place.grade +
    ' класс · ' +
    place.title +
    '</span></div></div><p>' +
    place.bio +
    '</p><button class="action" id="featured">' +
    icon(place.featured === 1 ? 'game' : 'lab') +
    place.titles[place.featured] +
    '</button>';
  el.querySelector('button').onclick = () => openSite(place.featured);
}
function arcade({ el, place, data, icon, $ }) {
  const ice = place === destinations.aurora || place.ice;
  el.innerHTML =
    '<p>' +
    (ice
      ? 'Открывай по две звезды и найди все шесть пар.'
      : 'Нажми на комету 10 раз. Отсчёт начнётся с первого попадания.') +
    '</p><div class="meter"><b role="status" id="target"></b><button class="textAction" id="again">Заново</button></div><div class="starboard"></div><small id="best"></small>';
  const board = $('.starboard'),
    target = $('#target');
  function start() {
    const deck = ice ? ['moon', 'lab', 'orbit', 'sun', 'prize', 'flower'] : [],
      pack = [...deck, ...deck];
    for (let i = pack.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pack[i], pack[j]] = [pack[j], pack[i]];
    }
    let hits = 0,
      tries = 0,
      first = null,
      missed = [],
      time = null,
      current = Math.floor(Math.random() * 12);
    const unit = ice ? ' ходов' : ' с';
    board.innerHTML = Array.from(
      { length: 12 },
      (_, i) => '<button aria-label="Звезда ' + (i + 1) + '">' + icon('star') + '</button>',
    ).join('');
    const tiles = [...board.children];
    function update() {
      const done = hits === (ice ? 6 : 10);
      if (done) {
        const value = ice ? tries : Math.max(0.01, Math.round((performance.now() - time) / 10) / 100);
        data.best = Math.min(data.best ?? Infinity, value);
        target.textContent = 'Готово! ' + value.toLocaleString('ru') + unit;
        tiles.forEach((t) => (t.disabled = true));
      } else target.textContent = ice ? 'Пары · ' + hits + ' из 6' : 'Кометы · ' + hits + ' из 10';
      $('#best').textContent = data.best
        ? 'Твой рекорд в гостях · ' + data.best.toLocaleString('ru') + unit
        : '';
      if (!ice)
        tiles.forEach((b, i) => {
          const hot = !done && i === current;
          b.classList.toggle('comet', hot);
          b.innerHTML = icon(hot ? 'comet' : 'star');
          b.setAttribute('aria-label', hot ? 'Комета' : 'Звезда ' + (i + 1));
        });
    }
    tiles.forEach(
      (tile, i) =>
        (tile.onclick = () => {
          if (!ice) {
            if (i !== current) return;
            time ??= performance.now();
            hits++;
            current = (current + 1 + Math.floor(Math.random() * 11)) % 12;
          } else {
            for (const entry of missed) {
              tiles[entry].innerHTML = icon('star');
              tiles[entry].className = '';
              tiles[entry].setAttribute('aria-label', 'Звезда ' + (entry + 1));
            }
            missed = [];
            if (first === i) return;
            tile.innerHTML = icon(pack[i]);
            tile.className = 'flipped';
            tile.setAttribute(
              'aria-label',
              ['Луна', 'Колба', 'Орбита', 'Солнце', 'Кубок', 'Цветок'][deck.indexOf(pack[i])],
            );
            if (first === null) {
              first = i;
              return;
            }
            tries++;
            if (pack[first] === pack[i]) {
              hits++;
              for (const other of [tiles[first], tile]) {
                other.disabled = true;
                other.className = 'paired';
              }
            } else missed = [first, i];
            first = null;
          }
          update();
        }),
    );
    update();
  }
  $('#again').onclick = start;
  start();
}

// These illustrations are shared by each guest's laboratory and silent film.
function panorama(ice) {
  const stars = Array.from(
    { length: 54 },
    (_, i) =>
      '<circle cx="' +
      ((i * 137) % 600) +
      '" cy="' +
      ((i * i * 73) % 214) +
      '" r="' +
      (1 + (i % 3) * 0.45) +
      '" fill="white" opacity=".8"/>',
  ).join('');
  const bands = Array.from(
    { length: 42 },
    (_, i) =>
      '<path d="M' +
      (i * 16 - 46) +
      ' 0l38 ' +
      (111 + 33 * Math.cos(i * 0.36) + i * 1.3) +
      '" stroke="url(#light)" stroke-width="24" opacity=".32"/>',
  ).join('');
  return `<svg id="screen" viewBox="0 0 600 360" role="img" aria-label="${ice ? 'Сияние над снежными вершинами' : 'Воздушный шар над горами'}">
 <defs>
 <linearGradient id="skyPaint" x2="0" y2="1"><stop id="zenith"/><stop id="horizon" offset="1"/></linearGradient>
 <linearGradient id="peak" x2=".2" y2="1"><stop stop-color="${ice ? '#7683df' : '#cc5583'}"/><stop offset="1" stop-color="#292d74"/></linearGradient>
 <linearGradient id="light" x2=".15" y2="1"><stop stop-color="#693ce3" stop-opacity="0"/><stop offset=".75" id="ribbon"/><stop offset="1" stop-color="#75fff2" stop-opacity="0"/></linearGradient>
 <radialGradient id="sunset"><stop stop-color="#fffdd5" offset=".55"/><stop stop-color="#ffbb55" stop-opacity="0" offset="1"/></radialGradient>
 </defs>
 <path fill="url(#skyPaint)" d="M0 0H600V360H0Z"/>${stars}
 <g id="weather">${ice ? bands : '<circle r="126" fill="url(#sunset)"/>'}</g>
 <path d="M0 233L100 131 212 233 295 173 340 212 427 115 600 250V360H0Z" fill="url(#peak)"/>
 <path d="M43 189L100 131 155 181 108 166 75 188 85 165Z M382 166L427 115 493 166 438 151 427 171 415 149Z" fill="${ice ? '#e7fcff' : '#ffb692'}"/>
 <path d="M0 241Q80 210 267 278T600 236V360H0Z" fill="${ice ? '#384f9c' : '#763b83'}"/>
 <g id="traveller">${ice ? '<path d="M-145 15L2 -7 0 6Z" fill="#6ffbff" opacity=".6"/><path fill="#fff5aa" d="M0-29Q4-4 26 0 4 4 0 29-4 4-26 0-4-4 0-29"/>' : '<path d="M-20 27L-10 55H10L20 27" stroke="#573874" fill="none" stroke-width="4"/><rect x="-14" y="46" width="28" height="19" rx="4" fill="#944357"/><path d="M0-53C60-53 53 4 17 34H-17C-53 4-60-53 0-53" fill="#fc514f"/><path d="M0-53C29-53 32 0 9 34H-9C-32 0-29-53 0-53" fill="#fff1cd"/>'}</g>
 <path d="M0 270Q120 340 302 303T600 285V360H0Z" fill="#1e235c"/>
 ${[20, 55, 96, 460, 514, 570].map((x, i) => '<path fill="#1e235c" transform="translate(' + x + ' 312) scale(' + (1 + (i % 3) * 0.55) + ')" d="M-17 0L0-56 17 0Z"/>').join('')}
 <path fill="#f98363" d="M349 306V267L382 247 416 267V300Z"/><path fill="#ffe1aa" d="M337 273L381 237 426 271 415 273 382 250 348 276Z"/><path fill="#fff8b6" d="M365 273h15v16h-15zM391 273h12v15h-12z"/>
 </svg>`;
}
function paint(el, ice, hue, phase) {
  const set = (sel, attr, value) => el.querySelector(sel)?.setAttribute(attr, value);
  set('#zenith', 'stop-color', ice ? '#10154e' : 'hsl(' + (257 + 95 * hue) + ' 73% 54%)');
  set(
    '#horizon',
    'stop-color',
    ice ? 'hsl(' + (151 + 120 * hue) + ' 86% 68%)' : 'hsl(' + (48 - 30 * hue) + ' 100% 74%)',
  );
  set('#ribbon', 'stop-color', 'hsl(' + (138 + 162 * hue) + ' 98% 73%)');
  set(
    '#weather',
    'transform',
    ice
      ? 'translate(' + (-28 + 36 * phase) + ' 0) scale(1 ' + (0.71 + 0.67 * phase) + ')'
      : 'translate(' + (372 - 148 * phase) + ' ' + (99 + 142 * phase) + ')',
  );
  set(
    '#traveller',
    'transform',
    'translate(' +
      (-50 + 730 * phase) +
      ' ' +
      (ice ? 145 - 82 * Math.sin(phase * Math.PI) : 211 - 123 * Math.sin(phase * Math.PI)) +
      ')',
  );
}
function lab({ el, place, $ }) {
  const ice = place === destinations.aurora || place.ice;
  el.innerHTML =
    panorama(ice) +
    '<p>' +
    (ice
      ? 'Смешай цвета сияния над ледяными вершинами.'
      : 'Подбери цвет заката и посмотри, как летит воздушный шар.') +
    '</p><label>Цвет неба<input id="tone" type="range" min="0" max="100" value="28"></label><label>' +
    (ice ? 'Высота волны' : 'Время вечера') +
    '<input id="phase" type="range" min="0" max="100" value="44"></label>';
  const sync = () => paint(el, ice, +$('#tone').value / 100, +$('#phase').value / 100);
  $('#tone').oninput = $('#phase').oninput = sync;
  sync();
}
function film({ el, place, $, icon, openSite }) {
  const ice = place === destinations.aurora || place.ice;
  el.innerHTML =
    panorama(ice) +
    '<div id="transport"><button class="action" id="play"></button><input id="seek" aria-label="Время" type="range" min="0" max="12" value="0" step=".01"><small id="clock"></small></div><blockquote id="line"></blockquote><button class="soft" id="script">' +
    icon('mic') +
    'Реплики для озвучки</button>';
  const play = $('#play'),
    seek = $('#seek');
  let frame = null,
    start;
  function draw(t) {
    seek.value = t;
    paint(el, ice, 0.48 - 0.36 * Math.cos(t * 0.56), 0.15 + (0.66 * t) / 12);
    $('#line').textContent = place.lines[Math.min(2, Math.floor(t / 4))];
    $('#clock').textContent = '0:' + String(Math.floor(t)).padStart(2, '0');
  }
  function pause() {
    cancelAnimationFrame(frame);
    frame = null;
    play.innerHTML = icon('play');
    play.setAttribute('aria-label', 'Воспроизвести');
  }
  function tick() {
    const t = (performance.now() - start) / 1000;
    draw(Math.min(12, t));
    if (t >= 12) pause();
    else frame = requestAnimationFrame(tick);
  }
  play.onclick = () => {
    if (frame !== null) {
      pause();
      return;
    }
    play.innerHTML = icon('pause');
    play.setAttribute('aria-label', 'Пауза');
    start = performance.now() - (+seek.value === 12 ? 0 : +seek.value * 1000);
    tick();
  };
  seek.oninput = () => {
    start = performance.now() - seek.value * 1000;
    draw(+seek.value);
  };
  $('#script').onclick = () => openSite(4);
  pause();
  draw(0);
  return pause;
}
function script({ el, place, icon, openSite }) {
  el.innerHTML =
    '<p>Текст озвучки для фильма «' +
    place.titles[3] +
    '». Прочитай реплики с разной интонацией.</p>' +
    place.lines
      .map(
        (l, i) =>
          '<blockquote><small>0:0' +
          i * 4 +
          ' · ' +
          (i === 0 ? 'Тихо' : i === 1 ? 'С удивлением' : 'Радостно') +
          '</small><br>' +
          l +
          '</blockquote>',
      )
      .join('') +
    '<button class="action">' +
    icon('film') +
    'Смотреть с субтитрами</button>';
  el.querySelector('button').onclick = () => openSite(3);
}
export function guestProject(i, context) {
  return [author, arcade, lab, film, script, expo][i]({ ...context, slides: context.place.slides });
}

import { forecast } from './climate.js';
import { weatherSystem } from './skywatch.js';
import { journal } from './logbook.js';
import { daySeconds, planetClock, presets, phaseAt } from './daylight.js';
import { nextAction, goals, prizes, built, complete, loadCourse, portable, validLink } from './course.js';
import { levelsFor, describe, mastery, catalogue } from './evolution.js';
import { record } from './course.js';
import { mapFor } from './maps.js';
import { createAtlas, natureMaps } from './atlas.js';
import { helm } from './helm.js';
import { destinations, guestProject } from './guests.js';
import { emptyHome, biomes } from './wilderness.js';
import { outlooks } from './terrain.js';
import { init } from './engine.js';
import { sounds } from './sounds.js';
import { icon } from './icons.js';
import { workshops, palettes } from './modules.js';
const $ = (q) => document.querySelector(q),
  $$ = (q) => [...document.querySelectorAll(q)];
const sites = [
  ['Дом автора', 'home', '#f17c39', 'author', 'Знакомство', 'Моя планета'],
  ['Игровой центр', 'game', '#7348df', 'arcade', 'Игра', 'Таблица Шульте'],
  ['Лаборатория', 'lab', '#0ca497', 'lab', 'Приложение', 'Палитра планеты'],
  ['Кинотеатр', 'film', '#ed4c5c', 'movie', 'Анимация', 'Первый полёт'],
  ['Студия звука', 'mic', '#d44da1', 'studio', 'Озвучка', 'Голос пилота'],
  ['Павильон', 'prize', '#dc910b', 'exhibition', 'Презентация', 'Как я собрал планету'],
];
const modal = $('#modal');
// Preserve the pristine document to produce a portable, offline copy on request.
const config = $('meta[name=planet-config]'),
  placeholder = config.outerHTML;
const sourceHTML = '<!doctype html>\n' + document.documentElement.outerHTML;
const audio = sounds();
const storage = loadCourse(config.content);
const owner = storage.data;
let data = owner,
  guest = null,
  tour = null;
const displayed = () => levelsFor(data, tour?.levels, guest);

const natural = () => (tour ? null : guest ? current : emptyHome(owner) ? 'home' : null);
const amount = () => (natural() ? 0 : built(owner));
const accessible = (i) => !tour && !!displayed()[i];
const currentTask = (i) => !guest && owner.done === i;
const themeOf = (d) => {
  if (guest) return guest.theme || (guest === destinations.aurora ? 'aurora' : 'amber');
  return [null, 'amber', 'lilac', 'aurora'][d.palette];
};
const titleOf = (i) =>
  guest?.titles[i] || (i === 5 && owner.gender === 'girl' ? 'Как я собрала планету' : sites[i][5]);
const save = () => {
  if (tour || data !== owner) return false;
  const ok = storage.save();
  $('#notice').hidden = ok;
  $('#notice').textContent = storage.issue;
  return ok;
};
function exportPlanet() {
  if (tour || data !== owner) return;
  const next = config.cloneNode();
  next.content = encodeURIComponent(JSON.stringify(portable(data)));
  const html = sourceHTML.replace(placeholder, () => next.outerHTML);
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Моя планета — ' + (data.planet || data.name || 'Старт') + '.html';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 40000);
}
let seen = new Set(data.seen.filter((n) => Number.isInteger(n) && n >= 0 && n < 6));
let engine,
  active = -1,
  dispose = null,
  tipTimer;
const small = () => matchMedia('(pointer:coarse)').matches || innerWidth < 630;

function hint(msg) {
  $('#tip').textContent = msg;
  $('#tip').classList.toggle('on', !!msg);
  clearTimeout(tipTimer);
  if (msg) tipTimer = setTimeout(() => $('#tip').classList.remove('on'), 3600);
}
$$('[data-icon]').forEach((el) => el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon)));
const symbol = (i) => '<span class="symbol" style="--c:' + sites[i][2] + '">' + icon(sites[i][1]) + '</span>';
const labels = sites.map(([name, ic, color], i) => {
  const l = document.createElement('button');
  l.className = 'marker';
  l.style.setProperty('--c', color);
  l.innerHTML = symbol(i) + name;
  l.onclick = () => openSite(i);
  l.setAttribute('aria-label', name + ' · ' + titleOf(i));
  $('#labels').append(l);
  return l;
});
let mapRequest = 0;
function preview(d, canvas) {
  if (canvas || $('#personal')) engine?.signName(d.name || 'Твой дом');
  const wild = natural();
  $('#byline').textContent = wild
    ? 'Уровень 0'
    : data.name
      ? data.name + ' · ' + data.grade + ' класс'
      : 'Создать профиль';
  document.body.classList.toggle('wild', !!wild);
  if (wild) document.body.dataset.landscape = wild;
  else delete document.body.dataset.landscape;
  engine?.apply(d, displayed(), themeOf(d), canvas, guest ? owner : d, wild);
  const [, land, sea] = palettes[d.palette];
  engine?.recolor(guest?.land || land, guest?.sea || sea);
  document.body.style.setProperty('--shift', [0, -41, 153, 76][d.palette] + 'deg');
  if (!engine) {
    const levels = displayed(),
      request = ++mapRequest;
    $('#mapImage').setAttribute('aria-busy', 'true');
    (wild ? Promise.resolve(natureMaps[wild]) : mapFor(d, levels, tour?.night ?? d.night)).then((src) => {
      if (request !== mapRequest) return;
      $('#mapImage').setAttribute('aria-busy', 'false');
      $('#mapImage').style.backgroundImage = 'url("' + src + '")';
    });
    $$('#flat .area').forEach((el, i) => {
      const level = levels[i];
      el.textContent = level || '';
      el.setAttribute('aria-label', sites[i][0] + ' · ' + describe(i, level)[0]);
      el.classList.toggle('selected', !!tour && (tour.all || tour.id === i));
      el.onclick = () => {
        if (tour) {
          tour.id = i;
          tour.all = false;
          updateTour();
        } else openSite(i);
      };
    });
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, 510, 240);
      ctx.font = '800 32px nunito';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#283669';
      const who = d.gender === 'girl' ? 'Девочка' : 'Мальчик';
      ctx.fillText(who + ' · ' + ['Чёлка', 'Кудри', 'Пучки'][d.hair], 255, 48);
      ctx.fillText(palettes[d.palette][0], 255, 94);
      for (const [j, key] of ['color', 'shirt', 'roof'].entries()) {
        ctx.fillStyle = $('[data-choice="' + key + '"][data-index="' + d[key] + '"]').style.getPropertyValue(
          '--dye',
        );
        ctx.beginPath();
        ctx.arc(170 + j * 85, 151, 31, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}
function profile() {
  const name = () => data.name || 'Твой дом';
  engine?.signName(name());
  document.fonts.ready.then(() => engine?.signName(name()));
  if ($('#personal')) $('#modalName').textContent = data.planet || 'Моя планета';
  $('#planetBadge').src = natureMaps[guest ? current : 'home'];
  $('#profile b').textContent = guest ? guest.title : data.planet || 'Моя планета';
  preview(data);
}
function progress() {
  if (tour) return;
  const done = guest ? seen.size : data.done;
  $('#progress').hidden = !!guest;
  $('#progress').classList.toggle('finished', !guest && done === 6);
  $('.trail').innerHTML = sites
    .map((_, i) => '<i class="' + ((guest ? seen.has(i) : i < done) ? 'visited' : '') + '"></i>')
    .join('');
  $('#seen').textContent = guest
    ? 'Открыто ' + done + ' из 6'
    : 'Задания ' + done + '/6 · Здания ' + amount() + '/6';
  $('#goal').textContent = guest ? 'Все работы' : goals[done];
  $('#progress').title = guest ? 'Все работы' : nextAction(data);
  $('#progress').setAttribute('aria-label', $('#seen').textContent + '. ' + $('#progress').title);
  $('#view').setAttribute(
    'aria-label',
    natural()
      ? biomes[natural()].kind + ' · Уровень 0 · Без построек'
      : 'Планета 3D · Построено ' + amount() + ' из 6',
  );
  labels.forEach((b, i) => {
    b.classList.toggle('done', guest ? seen.has(i) : i < done);
    b.classList.toggle('future', !accessible(i));
    b.classList.toggle('nextGoal', currentTask(i));
    const status = accessible(i) ? titleOf(i) : 'Будущий участок';
    b.setAttribute('aria-label', sites[i][0] + ' · ' + status);
    b.title = !accessible(i) || currentTask(i) ? nextAction(data) : status;
  });
  data.seen = [...seen];
  save();
}
$('#progress').onclick = () => (guest || data.done === 6 ? gallery() : openSite(data.done));
function updateMode(walk) {
  $('#overview').setAttribute('aria-pressed', !walk);
  $('#walk').setAttribute('aria-pressed', walk);
  document.body.classList.toggle('walking', walk);
  $('#enter').hidden = true;
}
function proximity(n) {
  $('#enter').hidden = n < 0 || !!tour;
  if (tour) return;
  if (n >= 0) {
    hint('');
    $('#enter').innerHTML =
      icon(sites[n][1]) + (accessible(n) ? sites[n][0] : 'Как открыть?') + (small() ? '' : ' · E');
  }
}
// Time is local to the current session, even on a guest planet or in preview.
// Only the explicit day/night preference belongs in the portable profile.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clocks = new WeakMap();
const skies = weatherSystem({
  still: reduced.matches,
  load: () => storage.weatherKey && localStorage.getItem(storage.weatherKey),
  store: (text) => storage.weatherKey && localStorage.setItem(storage.weatherKey, text),
});
addEventListener('pagehide', skies.save);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) skies.save();
  else if (localWeather && !tour) {
    skies.read(localWeather.id);
    syncWeather();
    applyTime();
  }
});
const weatherChoices = $$('[data-weather]');
let localWeather;
function syncWeather() {
  const { climate, mode, active } = localWeather;
  const reducedAuto = reduced.matches && mode === 'auto';
  const condition = active ? climate.name : 'Ясно';
  const symbol = active
    ? climate.icon
    : { sunrise: 'sunrise', day: 'sun', sunset: 'sunset', night: 'moon' }[timeButton.dataset.phase] || 'sun';
  if ($('#skySymbol').dataset.icon !== symbol) {
    $('#skySymbol').dataset.icon = symbol;
    $('#skySymbol').innerHTML = icon(symbol);
  }
  $('#hudWeather').textContent = condition;
  timeButton.dataset.wet = String(active);
  $('#condition').textContent = reducedAuto ? 'Автосмена на паузе' : condition;
  timeButton.title = 'Время и погода · ' + condition + ' (G)';
  for (const button of weatherChoices) {
    button.setAttribute('aria-pressed', String(button.dataset.weather === mode));
  }
  $('[data-weather="auto"]').disabled = reduced.matches;
}
function chooseWeather(mode) {
  skies.read(localWeather.id);
  localWeather.choose(mode, reduced.matches);
  syncWeather();
  engine.setClock(clock, localWeather);
  showTime(false, !timePanel.hidden);
}
const timePanel = $('#timePanel'),
  timeButton = $('#timeButton'),
  timeAuto = $('#timeAuto'),
  slider = $('#clockSlider');
const choices = $$('[data-hour]');
let clock,
  lastMinute = -1,
  lastPhase,
  lastDark;
function syncTime(force = false) {
  const minute = Math.floor(clock.hour * 60 + 1e-8) % 1440;
  if (!force && minute === lastMinute) return;
  lastMinute = minute;
  const phase = phaseAt(clock.hour);
  const dark = phase === 'night';
  if (force || dark !== lastDark) {
    lastDark = dark;
    document.body.classList.toggle('dark', dark);
    const b = $('#night');
    b.innerHTML = icon(dark ? 'sun' : 'moon');
    b.title = dark ? 'Включить день' : 'Включить ночь';
    b.setAttribute('aria-label', b.title);
  }
  if (force || phase !== lastPhase) {
    lastPhase = phase;
    timeButton.dataset.phase = phase;
    syncWeather();
    for (const choice of choices) choice.setAttribute('aria-pressed', String(choice.dataset.hour === phase));
  }
  if (force) {
    const running = clock.auto && !reduced.matches;
    timeAuto.disabled = reduced.matches;
    timeButton.dataset.auto = String(running);
    timeAuto.setAttribute('aria-checked', String(running));
    $('#cycleLength').textContent = reduced.matches
      ? 'Включено уменьшение движения'
      : 'Сутки за ' + daySeconds / 60 + ' минуты';
  }
  const label = String(Math.floor(minute / 60)).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0');
  $('#hudTime').textContent = label;
  if (!timePanel.hidden) {
    $('#clockTime').textContent = label;
    slider.value = minute;
    slider.setAttribute('aria-valuetext', label);
  }
}
function applyTime() {
  syncTime(true);
  engine?.setClock(clock, localWeather);
}
function selectClock() {
  const world = tour || data;
  if (!clocks.has(world)) {
    const start = world.night ? 0 : world === owner && !reduced.matches && engine ? 6 : 12;
    clocks.set(world, planetClock(start, !!engine && !tour));
  }
  clock = clocks.get(world);
  if (tour) {
    localWeather = forecast('home');
    localWeather.choose('clear', true);
  } else localWeather = skies.read(guest ? current : 'home');
  const { name, icon: symbol } = localWeather.climate;
  $('#phenomenon').innerHTML = icon(symbol) + name;
  syncWeather();
  applyTime();
  if (!engine) preview(data);
}
function chooseTime(name, toggle = false) {
  if (!engine || tour) return;
  if (toggle && !clock.auto && clock.hour === presets[name] && clock.previous) {
    const { hour, auto } = clock.previous;
    clock.seek(hour, reduced.matches);
    clock.auto = auto;
    clock.previous = null;
  } else {
    clock.previous = { hour: clock.hour, auto: clock.auto };
    clock.seek(presets[name], reduced.matches);
  }
  applyTime();
}
function toggleAuto() {
  if (!engine || tour || reduced.matches) return;
  clock.auto = !clock.auto;
  clock.previous = null;
  applyTime();
}
function toggleNight() {
  night(phaseAt(clock.hour) !== 'night');
}
function night(v) {
  if (tour) tour.night = v;
  else data.night = v;
  clock.previous = null;
  clock.seek(v ? 0 : 12, reduced.matches || !engine || !!tour);
  applyTime();
  if (!engine) preview(data);
  save();
}
function showTime(open, refocus = false) {
  timePanel.hidden = !open;
  timeButton.setAttribute('aria-expanded', String(open));
  if (open) {
    toggleMixer(false);
    syncTime(true);
  }
  if (refocus) timeButton.focus({ preventScroll: true });
}
function palette(i) {
  if (tour) return;
  data.palette = palettes[i] ? i : 0;
  preview(data);
  save();
}
function walk(v, reset = false) {
  engine?.mode(v, reset);
  hint(
    v && !reset
      ? small()
        ? 'Джойстик или касание земли'
        : 'WASD — идти · Пробел — прыгнуть · ПКМ — повернуть камеру'
      : '',
  );
}
try {
  engine = init($('#view'), labels, {
    mode: updateMode,
    timeChanged: syncTime,
    weatherChanged: syncWeather,
    advanceWeather: (id) => !tour && skies.advance(id),
    star(visible) {
      $('#launch').hidden = !visible;
      if (visible) hint('');
    },
    launch: openAtlas,
    proximity,
    open: openSite,
    audio,
    profile: data,
    levels: displayed(),
    insets,
    hudBounds: () =>
      ['#profile', '#weatherStrip', '#journeys', '#sound', '#progress', '#modes', '#zoom']
        .map((selector) => $(selector).getBoundingClientRect())
        .filter((box) => box.width && box.height),
    prizeHeight: () => modal.offsetHeight + innerHeight * 0.05,
    theme: themeOf(data),
    empty: natural(),
  });
} catch (err) {
  console.warn('Режим карты', err.message);
  document.body.classList.add('no3d');
  $('#stage').insertAdjacentHTML('afterbegin', '<section id="flat"><div id="mapImage"></div></section>');
  $('#hud').insertAdjacentHTML(
    'beforeend',
    '<div id="viewInfo" class="glass">Карта 2D · Для прогулки нужен WebGL 2</div>',
  );
  $('#flat').append($('#labels'));
  labels.forEach((l, i) => {
    l.hidden = false;
    l.style.translate = 'none';
    const [x, y] = [
      [33, 27],
      [67, 27],
      [78, 50],
      [67, 73],
      [33, 73],
      [22, 50],
    ][i];
    const a = document.createElement('button');
    a.className = 'area';
    a.style.left = x + '%';
    a.style.top = y + '%';
    a.setAttribute('aria-label', sites[i][0]);
    a.tabIndex = -1;
    a.onclick = () => openSite(i);
    $('#flat').append(a);
  });
}
$('#cover').hidden = true;
profile();
progress();
selectClock();
save();
$('#profile').onclick = () => (guest ? describeLand() : openSite(0));
function describeLand() {
  const place = biomes[current];
  show(
    'guide',
    '<header><h2 id="modalName">' +
      guest.title +
      '</h2>' +
      cross +
      '</header><h3>' +
      place.kind +
      ' · Уровень 0</h3><p>' +
      place.story +
      '</p><p>Здесь пока нет поселений. ' +
      (engine ? 'Вернись к звезде с помощью прицела или клавиши R. ' : '') +
      'Чтобы улететь, нажми «Вселенная».</p>' +
      (engine
        ? '<button class="primary" id="exploreLand">' + icon('compass') + 'Исследовать планету</button>'
        : ''),
  );
  if (engine) $('#exploreLand').onclick = chooseSpot;
  modal.insertAdjacentHTML(
    'beforeend',
    '<button class="textAction" id="samples">Архив учебных примеров</button>',
  );
  $('#samples').onclick = gallery;
}
$('#sights').onclick = chooseSpot;
let showBuildings = false;
function chooseSpot() {
  if (tour || !engine) return;
  leave();
  const colors = ['#199fcd', '#bd6533', '#416bd1', '#299a70', '#d95183', '#218578'];
  const icons = ['falls', 'bridge', 'sail', 'tree', 'flower', 'pine'];
  show(
    'catalog sights',
    '<header><h2 id="modalName">Куда пойдём?</h2>' +
      cross +
      '</header>' +
      '<div class="directions" role="group" aria-label="Выбор маршрута">' +
      '<button aria-pressed="true">Природа</button><button aria-pressed="false">Здания</button></div>' +
      '<div class="catalogList"></div>',
  );
  const switchers = $$('.directions button');
  const wild = natural();
  if (wild) $('.directions').hidden = true;
  function destinations(buildings) {
    buildings = !!buildings && !wild;
    showBuildings = buildings;
    const rows = wild
      ? biomes[wild].places.map((name, i) => [name, ['globe', 'tree', 'star'][i], colors[i]])
      : buildings
        ? sites
        : outlooks.map((o, i) => [o.name, icons[i], colors[i]]);
    switchers.forEach((b, i) => b.setAttribute('aria-pressed', Number(buildings) === i));
    $('.sights .catalogList').innerHTML = rows
      .map(
        ([name, symbol, tint], i) =>
          '<button data-' +
          (buildings ? 'building' : 'spot') +
          '="' +
          i +
          '" style="--tint:' +
          tint +
          '"><span class="symbol" style="--c:' +
          tint +
          '">' +
          icon(symbol) +
          '</span><span><b>' +
          name +
          '</b>' +
          (buildings ? statusTag(i) : '') +
          '</span>' +
          icon('next') +
          '</button>',
      )
      .join('');
    $$('.sights .catalogList button').forEach((button, i) => {
      button.onclick = () => {
        dismiss();
        if (buildings) {
          engine.approach(i);
          if (!accessible(i)) hint(nextAction(data));
        } else engine.visit(i);
      };
    });
  }
  switchers.forEach((button, i) => (button.onclick = () => destinations(i === 1)));
  destinations(showBuildings);
}
$('#walk').onclick = () => walk(true);
$('#overview').onclick = () => walk(false, true);
$('#reset').onclick = () => walk(engine.walking, true);
$('#plus').onclick = () => engine.zoomBy(1.19);
$('#minus').onclick = () => engine.zoomBy(1 / 1.19);
$('#night').onclick = toggleNight;
timeButton.onclick = () => showTime(timePanel.hidden);
$('#timeClose').onclick = () => showTime(false, true);
timeAuto.onclick = toggleAuto;
for (const button of weatherChoices) button.onclick = () => chooseWeather(button.dataset.weather);
for (const choice of choices)
  choice.onclick = () => {
    chooseTime(choice.dataset.hour);
    showTime(false, true);
  };
slider.oninput = () => {
  clock.previous = null;
  clock.seek(slider.valueAsNumber / 60, true);
  applyTime();
};
reduced.addEventListener('change', () => {
  skies.reduce(reduced.matches);
  applyTime();
  syncWeather();
});
const soundButton = $('#sound'),
  mixer = $('#mixer');
function toggleMixer(open) {
  if (open) showTime(false);
  mixer.hidden = !open;
  soundButton.setAttribute('aria-expanded', String(open));
}
function closeMixer() {
  toggleMixer(false);
  soundButton.focus({ preventScroll: true });
}
function updateSound() {
  const muted = audio.muted;
  soundButton.innerHTML = icon(muted ? 'mute' : 'volume');
  $('#mixMute').innerHTML = muted ? icon('volume') + 'Включить звук' : icon('mute') + 'Выключить всё';
  for (const channel of ['music', 'effects']) {
    const slider = $('#' + channel + 'Volume');
    const value = audio.volume(channel);
    slider.value = value;
    slider.style.setProperty('--level', value + '%');
    slider.setAttribute('aria-valuetext', value + '%');
    slider.previousElementSibling.value = value + '%';
  }
}
for (const channel of ['music', 'effects']) {
  const slider = $('#' + channel + 'Volume');
  slider.oninput = () => {
    audio.setVolume(channel, slider.valueAsNumber);
    updateSound();
  };
}
$('#effectsVolume').onchange = audio.button;
$('#mixMute').onclick = () => {
  audio.toggle();
  updateSound();
};
updateSound();
soundButton.onclick = (e) => {
  toggleMixer(mixer.hidden);
  if (!mixer.hidden && !e.detail) $('#musicVolume').focus();
};
$('#mixClose').onclick = closeMixer;
for (const type of ['pointerdown', 'focusin']) {
  document.addEventListener(
    type,
    (e) => {
      if (!timePanel.hidden && !timePanel.contains(e.target) && !timeButton.contains(e.target))
        showTime(false);
      if (!mixer.hidden && !mixer.contains(e.target) && !soundButton.contains(e.target)) toggleMixer(false);
    },
    true,
  );
}
$('#jump').onpointerdown = (e) => {
  if (e.button === 0) engine?.jump();
};
$('#jump').onclick = (e) => {
  if (!e.detail) engine?.jump();
};
$('#hud').addEventListener(
  'click',
  (e) => {
    const button = e.target.closest('button');
    if (button && !mixer.contains(button) && !['sound', 'jump', 'enter'].includes(button.id)) audio.button();
  },
  true,
);
$('#all').onclick = gallery;
$('#help').onclick = help;
$('#enter').onclick = () => {
  if (engine?.near >= 0) openSite(engine.near);
};
const stick = $('#stick');
let stickPointer = null,
  stickBox;
function drag(e) {
  if (e.pointerId !== stickPointer) return;
  const r = stickBox,
    x = e.clientX - r.left - r.width / 2,
    y = e.clientY - r.top - r.height / 2;
  let d = Math.max(r.width * 0.31, Math.hypot(x, y));
  stick.firstElementChild.style.translate =
    (x / d) * r.width * 0.27 + 'px ' + (y / d) * r.width * 0.27 + 'px';
  engine?.setStick(x / d, -y / d);
}
function release(e) {
  if (stickPointer === null || (e?.pointerId != null && e.pointerId !== stickPointer)) return;
  const id = stickPointer;
  stickPointer = null;
  if (stick.hasPointerCapture(id)) stick.releasePointerCapture(id);
  stick.firstElementChild.style.translate = '';
  engine?.setStick(0, 0);
}
stick.onpointerdown = (e) => {
  if (stickPointer !== null || e.button !== 0) return;
  stick.setPointerCapture(e.pointerId);
  stickPointer = e.pointerId;
  stickBox = stick.getBoundingClientRect();
  drag(e);
};
stick.onpointermove = drag;
stick.onpointerup = stick.onpointercancel = stick.onlostpointercapture = release;
addEventListener('blur', release);
addEventListener('resize', release);
document.addEventListener('visibilitychange', release);
let keyboardFocus = false;
document.addEventListener(
  'pointerdown',
  () => {
    keyboardFocus = false;
  },
  true,
);
addEventListener('keydown', (e) => {
  if (e.code === 'Tab') keyboardFocus = true;
  if (transit) {
    if (transit.phase === 'orbit') return steering.key(e);
    if (['Escape', 'Space', 'Enter'].includes(e.code)) {
      e.preventDefault();
      if (!e.repeat) {
        if (e.code === 'Escape' && transit.phase === 'launch') backToPlanet();
        else transit.skip();
      }
    }
    return;
  }
  if (e.ctrlKey || e.altKey || e.metaKey || modal.open || $('#atlas').open) return;
  if (log.visible) {
    if (e.code === 'KeyJ' && !e.repeat) log.close();
    return;
  }
  if (!tour && e.code === 'KeyJ' && !e.repeat) {
    log.open();
    return;
  }
  if (tour) {
    if (e.code === 'Escape') {
      e.preventDefault();
      exitInspection();
      return;
    }
    if (e.target.matches('select,input,textarea')) return;
    if (/^Digit[1-5]$/.test(e.code)) {
      if (!e.repeat) level(+e.key);
      return;
    }
    if (e.code === 'KeyN') {
      if (!e.repeat) $('#lightPreview').click();
      return;
    }
    if (e.code === 'KeyR' || e.code === 'KeyP') {
      if (!e.repeat) frameTour(e.code === 'KeyP' && tour.view !== 'walk' ? 'walk' : 'globe');
      return;
    }
    if (!engine || !/^(Key[WASD]|Arrow|Shift|Space|Equal|Minus|NumpadAdd|NumpadSubtract)/.test(e.code))
      return;
    if ((/^(Key[WASD]|Arrow)/.test(e.code) || (e.code === 'Space' && !keyboardFocus)) && !engine.walking)
      frameTour('walk');
  }
  if (engine && (!e.target.matches('input,textarea,select,[contenteditable=true]') || e.target === slider)) {
    if (e.code === 'KeyG' && !e.repeat) {
      const mode = localWeather.mode;
      chooseWeather(mode === 'event' ? 'clear' : mode === 'clear' && !reduced.matches ? 'auto' : 'event');
      hint(
        'Погода · ' +
          (localWeather.mode === 'auto'
            ? 'Авто'
            : localWeather.mode === 'event'
              ? localWeather.climate.name
              : 'Ясно'),
      );
      return;
    }
    if (['KeyB', 'KeyL', 'KeyC', 'KeyN'].includes(e.code)) {
      if (e.repeat) return;
      if (e.code === 'KeyC') toggleAuto();
      else if (e.code === 'KeyN') toggleNight();
      else chooseTime(e.code === 'KeyB' ? 'sunrise' : 'sunset', true);
      return;
    }
  }
  if (!timePanel.hidden) {
    if (e.code === 'Escape') {
      e.preventDefault();
      showTime(false, true);
      return;
    }
    if (
      e.target === slider ||
      (e.code === 'Space' && (timePanel.contains(e.target) || e.target === timeButton))
    )
      return;
  }
  if (!mixer.hidden) {
    if (e.code === 'Escape') {
      e.preventDefault();
      closeMixer();
      return;
    }
    if (mixer.contains(e.target) || (e.target === soundButton && e.code === 'Space')) return;
  }
  if (e.target.matches('input,textarea,select,[contenteditable=true]')) return;
  if (e.code === 'KeyU' && !e.repeat) {
    openAtlas();
    return;
  }
  if (e.code === 'KeyH' && guest && !e.repeat) {
    home();
    return;
  }
  const code = e.code,
    idx = Number(e.key) - 1;
  if (sites[idx]) {
    if (!e.repeat) {
      if (guest) {
        if (idx < 3) engine?.visit(idx);
      } else openSite(idx);
    }
    return;
  }
  if (!engine) {
    if (code === 'KeyN') toggleNight();
    if (code === 'KeyT') gallery();
    return;
  }
  if (code === 'Space') {
    if (keyboardFocus && e.target.closest('button')) return;
    e.preventDefault();
    if (!e.repeat) {
      if (!engine.walking) walk(true);
      engine.jump();
    }
    return;
  }
  if (/^(Key[WASD]|Arrow)/.test(code)) {
    keyboardFocus = false;
    e.preventDefault();
    if (!engine.walking) walk(true);
    engine.keys.add(code);
    return;
  }
  if (/^Shift/.test(code)) {
    engine.keys.add(code);
    return;
  }
  if (code === 'Equal' || code === 'NumpadAdd') {
    engine.zoomBy(1.14);
    return;
  }
  if (code === 'Minus' || code === 'NumpadSubtract') {
    engine.zoomBy(1 / 1.14);
    return;
  }
  if (e.repeat) return;
  if (code === 'KeyM') chooseSpot();
  if (code === 'KeyE') {
    if (engine.atStar) openAtlas();
    else if (engine.near >= 0) openSite(engine.near);
  }
  if (code === 'KeyP') walk(!engine.walking, true);
  if (code === 'KeyR' || code === 'Escape') walk(false, true);
  if (code === 'KeyT') gallery();
  if (code === 'F1') {
    e.preventDefault();
    help();
  }
});
addEventListener('keyup', (e) => engine?.keys.delete(e.code));
function leave() {
  dispose?.();
  dispose = null;
  if (active !== -1) engine?.leaveSite();
  active = -1;
  document.body.classList.remove('open');
}
function dismiss() {
  if (active >= 0 || modal.classList.contains('locked') || location.hash === '#' + pathFor('works')) {
    backToPlanet();
    return;
  }
  clearDialog();
}
function clearDialog() {
  leave();
  modal.close();
  modal.replaceChildren();
  engine?.pause(false);
  audio.outside(true);
  if (engine?.walking) proximity(engine.near);
}
modal.addEventListener('cancel', (e) => {
  e.preventDefault();
  dismiss();
});
modal.addEventListener('click', (e) => {
  if (e.target !== modal) return;
  const r = modal.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dismiss();
});
const cross =
  '<button class="xclose" aria-label="Закрыть" title="Закрыть (Esc)">' + icon('close') + '</button>';
function show(type, markup) {
  showTime(false);
  toggleMixer(false);
  audio.outside(type === 'celebration');
  if (type === 'celebration') audio.door();
  engine?.pause(true);
  hint('');
  release();
  modal.className = type;
  modal.innerHTML = markup;
  $('#modal .xclose').onclick = dismiss;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  $('#modal .xclose').focus({ preventScroll: true });
}
function statusTag(i) {
  if (guest) return '';
  if (currentTask(i)) return '<small class="now">★ ' + goals[i] + '</small>';
  if (!accessible(i)) return '<small class="later">После задания ' + i + '</small>';
  return (
    '<small class="ready">' + (i < data.done ? 'Готово · ' : '') + 'Уровень ' + displayed()[i] + '</small>'
  );
}
function gallery() {
  if (tour) return;
  if (active >= 0) setPath(pathFor('works'), false);
  else if (location.hash !== '#' + pathFor('works')) setPath(pathFor('works'), true);
  leave();
  show(
    'catalog',
    '<header><h2 id="modalName">' +
      (guest ? 'Архив примеров' : 'Все работы') +
      '</h2>' +
      cross +
      '</header><div class="catalogList">' +
      sites
        .map(
          ([name, , color, , kind], i) =>
            '<button data-site="' +
            i +
            '" style="--tint:' +
            color +
            '">' +
            symbol(i) +
            '<span><small>0' +
            (i + 1) +
            ' · ' +
            kind +
            '</small><b>' +
            (accessible(i) ? titleOf(i) : name) +
            '</b><em>' +
            name +
            '</em>' +
            statusTag(i) +
            '</span>' +
            ((guest ? seen.has(i) : i < data.done) ? icon('check') : icon('next')) +
            '</button>',
        )
        .join('') +
      '</div>',
  );
  $$('[data-site]').forEach((b, i) => (b.onclick = () => openSite(i)));
}
function help() {
  if (tour) return;
  leave();
  const tips = [
    [
      'Бортовой журнал',
      'Открой фиолетовую книгу или нажми J. Здесь видна погода на всех семи планетах и состояние поверхности. Выбери строчку с ракетой, чтобы взять курс на эту планету.',
    ],
    [
      'Повернуть камеру',
      'Зажми правую кнопку мыши и потяни. На экране проведи пальцем. Для масштаба используй колесо, щипок или кнопки + и −.',
    ],
    [
      'Открыть работу',
      'Нажми на здание, его название или цифру от 1 до 6. Звезда указывает на текущее задание. На пустом участке можно узнать, как открыть здание.',
    ],
    [
      'Гулять',
      'Выбери «Прогулка». Используй стрелки, WASD, джойстик или нажми на дорожку. Нажми M или открой «Места». В разделе «Природа» выбери маршрут, в разделе «Здания» можно встать у любого входа. Нажми E или кнопку с названием здания, чтобы открыть работу.',
    ],
    [
      'Прыгнуть',
      'Нажми пробел или кнопку со стрелкой вверх рядом с масштабом. Чтобы разбежаться, удерживай Shift во время ходьбы.',
    ],
    [
      'Время и погода',
      'Нажми на часы. Попробуй сменить время ползунком и выбери погоду. На каждой планете своё явление. Клавиша G переключает его, ясное небо и режим «Авто».',
    ],
    [
      'Звук',
      'Нажми на динамик. Передвигай ползунки «Музыка» и «Эффекты» по отдельности. Звуки ракеты и сигнал готовности к посадке относятся к эффектам. Кнопка «Выключить всё» сохраняет выбранную громкость для следующего включения.',
    ],
    ['Вернуться на площадь', 'Нажми на прицел или R. Клавиша Esc закрывает окно работы.'],
    [
      'Собрать портфолио',
      'В Доме автора можно изменить профиль. В каждом здании можно добавить ссылку на свою работу. Чтобы перенести планету на другой компьютер, скачай её в Доме автора.',
    ],
  ];
  if (guest) tips.pop();
  else
    tips.push([
      'Как растут здания',
      'В «Моих проектах» добавь готовую самостоятельную работу. Первые пять разных работ по одному навыку дают пять уровней. «Посмотреть здания» позволяет примерить любые изменения без записи в портфолио.',
    ]);
  tips.push([
    'Путешествовать',
    (engine && !reduced.matches
      ? 'На светящейся звезде нажми E или «Вызвать ракету». Из любой точки нажми «Вселенная» или U. Управляй ракетой стрелками или веди пальцем по стеклу. W и S меняют тягу, пробел ускоряет. V меняет камеру. Нажми на планету или выбери её в списке «Планеты». Вблизи можно облететь планету или сесть. Клавиша H в полёте задаёт курс домой. '
      : 'Открой «Вселенную» или нажми U. Выбери планету и нажми «Высадиться». ') +
      'Чтобы продолжить с прежнего места, нажми «Домой» или H.',
  ]);
  if (natural()) {
    tips[1] = [
      'Уровень 0',
      guest
        ? biomes[current].story
        : 'На планете пока нет поселений. Нажми на профиль, чтобы начать курс. Просмотр зданий не меняет ландшафт после выхода.',
    ];
    tips[2] = [
      'Исследовать планету',
      'Гуляй стрелками, WASD или джойстиком. Нажми на свободную землю, чтобы пойти туда. В меню «Места» можно переместиться к природным ориентирам.' +
        (guest
          ? ' Клавиши 1, 2 и 3 ведут к этим местам. Архив учебных примеров открывается клавишей T.'
          : ''),
    ];
    tips[5] = [
      'Вернуться к звезде',
      'Нажми на прицел или R. Вызови ракету на звезде или нажми U в любой точке.',
    ];
  }
  if (engine)
    tips.push([
      'Время суток',
      'Нажми на часы и выбери время ползунком. Сутки длятся четыре минуты. Клавиша C останавливает и запускает часы. Нажми B для рассвета, L для заката или N для переключения дня и ночи.',
    ]);
  if (!engine) {
    tips[0] = [
      'Карта 2D',
      'В этом браузере нет WebGL 2. Открой меню работ или выбери планету во «Вселенной». Для прогулки понадобится браузер с поддержкой WebGL 2.',
    ];
    tips.splice(2, 4);
  }
  show(
    'guide',
    '<header><h2 id="modalName">Управление</h2>' +
      cross +
      '</header>' +
      tips.map(([t, h]) => '<h3>' + t + '</h3><p>' + h + '</p>').join(''),
  );
}
function attach(i) {
  const el = $('#attach'),
    url = validLink(data.links[i]);
  el.innerHTML =
    (url
      ? '<a class="visit" target="_blank" rel="noopener noreferrer">' +
        icon('link') +
        'Открыть мою работу ↗</a>'
      : '') +
    '<button id="editLink" class="textAction">' +
    icon(url ? 'edit' : 'link') +
    (url ? 'Изменить' : 'Добавить ссылку на работу') +
    '</button>';
  if (url) el.querySelector('a').href = url;
  $('#editLink').onclick = () => {
    el.innerHTML =
      '<form id="urlForm"><label for="workURL">Ссылка на работу</label><input id="workURL" type="url" maxlength="1600" placeholder="https://…" autocomplete="off"><div class="inline"><button class="action">Сохранить</button><button type="button" class="textAction" id="cancelLink">Отмена</button></div><small>Ссылка войдёт в копию планеты. Задание проходится в игре. Очисти поле, чтобы убрать ссылку.</small></form>';
    const inp = $('#workURL');
    inp.value = url;
    inp.focus();
    inp.oninput = () => inp.setCustomValidity('');
    inp.oninvalid = () => inp.setCustomValidity('Используй адрес с https:// или http://');
    $('#cancelLink').onclick = () => attach(i);
    $('#urlForm').onsubmit = (e) => {
      e.preventDefault();
      let value = inp.value.trim();
      if (value && !validLink(value)) {
        inp.setCustomValidity('Используй адрес с https:// или http://');
        inp.reportValidity();
        return;
      }
      data.links[i] = validLink(value);
      save();
      attach(i);
    };
  };
}
function finishSite(i, container) {
  if (guest || tour || active !== i || !container.isConnected) return false;
  const already = accessible(i + 1);
  if (!complete(data, i)) return false;
  progress(); // Durable milestone first. Reopening or reloading never starts a reveal.
  const final = data.done === 6,
    dest = final ? 0 : data.done;
  leave();
  preview(data);
  setPath('', false);
  const restore = engine?.celebrate(dest, !final && !already);
  const heading = final ? 'Планета готова!' : sites[dest][0];
  const prize = final
    ? 'Твоя награда — «Мастер планеты». На доме засияла звезда!'
    : 'Украшение — «' + prizes[i] + '»';
  document.body.classList.add('celebrating');
  show(
    'celebration',
    '<header><small>' +
      (final
        ? '6 из 6 · Все задания выполнены'
        : 'Задание ' + data.done + ' из 6 · ' + (already ? 'Новое украшение' : 'Построено!')) +
      '</small>' +
      cross +
      '</header><h2 id="modalName">' +
      heading +
      '</h2><p>' +
      prize +
      '</p>' +
      '<div class="inline"><button class="action" id="walkThere">' +
      (final ? 'Все работы' : engine ? 'К зданию' : 'Открыть') +
      '</button><button class="textAction" id="stay">Остаться</button></div>',
  );
  const timeout = setTimeout(clearDialog, 5500);
  dispose = () => {
    clearTimeout(timeout);
    document.body.classList.remove('celebrating');
    restore?.();
  };
  $('#stay').onclick = clearDialog;
  $('#walkThere').onclick = () => {
    clearDialog();
    if (final) gallery();
    else if (engine) engine.approach(dest);
    else openSite(dest);
  };
  return true;
}
function openSite(i, viaURL = false) {
  if (tour || transit || !sites[i] || $('#atlas').open) return;
  if (!accessible(i)) {
    if (!viaURL) setPath(pathFor(sites[i][3]), !modal.open);
    leave();
    show(
      'locked',
      '<header><h2 id="modalName">' +
        sites[i][0] +
        '</h2>' +
        cross +
        '</header><p>Здание появится после задания ' +
        i +
        ' или первой самостоятельной работы в разделе «Мои проекты».</p><p>' +
        nextAction(data) +
        '</p><button class="primary" id="goTask">' +
        icon(sites[data.done][1]) +
        sites[data.done][0] +
        '</button>',
    );
    $('#goTask').insertAdjacentHTML(
      'afterend',
      '<button class="soft" id="plotProjects">Мои проекты</button>',
    );
    $('#plotProjects').onclick = () => projects(i);
    $('#goTask').onclick = () => navigate(sites[data.done][3], false);
    return;
  }
  if (!viaURL) setPath(pathFor(sites[i][3]), active < 0 && location.hash !== '#' + pathFor('works'));
  dispose?.();
  dispose = null;
  active = i;
  seen.add(i);
  progress();

  engine?.focusSite(i);
  document.body.classList.add('open');
  const [name, , color, , kind] = sites[i];
  show(
    'sheet',
    '<header>' +
      symbol(i) +
      '<div class="site"><small>Модуль ' +
      (i + 1) +
      ' из 6 · ' +
      kind +
      '</small><strong>' +
      name +
      '</strong></div>' +
      cross +
      '</header>' +
      '<section class="work"><h2 id="modalName">' +
      titleOf(i) +
      '</h2><div id="demo"></div><div id="attach"></div></section>' +
      '<footer><button class="textAction" id="catalog">' +
      icon('grid') +
      'Все работы</button><button id="forward" class="action">' +
      (i === 5 ? 'На планету' : 'Дальше') +
      icon(i === 5 ? 'globe' : 'next') +
      '</button></footer>',
  );
  modal.style.setProperty('--tint', color);
  $('#catalog').onclick = gallery;
  $('#forward').onclick = i === 5 ? dismiss : () => openSite(i + 1);
  if (guest) {
    $('#attach').remove();
    $('#modal .site small').textContent = 'В гостях · ' + guest.name;
    dispose = guestProject(i, { el: $('#demo'), $, icon, openSite, data, place: guest });
    return;
  }
  attach(i);
  $('#attach').insertAdjacentHTML('afterend', '<button class="soft" id="siteProjects">Мои проекты</button>');
  $('#siteProjects').onclick = () => projects(i);
  if (!accessible(i + 1)) {
    $('#forward').innerHTML = 'На планету' + icon('globe');
    $('#forward').onclick = dismiss;
  }
  if (i > 0)
    $('.site small').textContent =
      'Модуль ' + (i + 1) + ' из 6 · ' + (i === 4 ? 'Практика' : 'Встроенный пример');
  if (currentTask(i)) {
    $('#demo').insertAdjacentHTML('beforebegin', '<p class="task">' + nextAction(data) + '</p>');
  }
  if (i === 0) {
    $('#modalName').textContent = data.planet || 'Моя планета';
    if (!data.done && !accessible(1)) $('.site small').textContent = '1 из 6 · Построй Игровой центр';
  }
  const container = $('#demo');
  dispose = workshops[i]({
    data,
    save,
    progress,
    profile,
    palette,
    night,
    openSite,
    exportPlanet,
    finish: () => finishSite(i, container),
    accessible,
    audio,
    storage,
    palettes,
    preview,
    alternative: storage.alternative,
    $,
    el: $('#demo'),
    icon,
  });
}
// A map or a work adds one entry. Choosing a destination or the next work
// replaces that entry, so Back returns to the world where the action began.
const sessions = new Map([['home', { data: owner, buildings: false }]]);
let current = 'home',
  transit = null;
const prefix = (key = current) => (key === 'home' ? '' : 'visit/' + key);
const pathFor = (tail = '', key = current) => [prefix(key), tail].filter(Boolean).join('/');
const log = journal({
  owner,
  skies,
  here: () => current,
  press: audio.button,
  refresh: syncWeather,
  travel: (id) => navigate('universe/' + id, true, current, 'launch'),
  lock: (open) => {
    if (open) {
      release();
      showTime(false);
      toggleMixer(false);
      hint('');
    }
    engine?.pause(open);
    audio.outside(!open);
  },
});
const steering = helm({ owner, palettes, destinations });
const atlas = createAtlas({
  owner,
  select: (key) => navigate('universe/' + key, false),
  close: (preview) => (preview ? navigate('universe', false) : backToPlanet()),
  travel: (key) => navigate('', false, key, 'land'),
});
function setPath(path, push) {
  const hash = path ? '#' + path : '';
  if (location.hash === hash) return;
  const url = location.href.split('#')[0] + hash;
  const state = push ? { fromPlanet: current, base: prefix() } : history.state;
  try {
    history[push ? 'pushState' : 'replaceState'](state, '', url);
  } catch {
    location.hash = hash;
  }
}
function navigate(tail, push = true, key = current, action) {
  if (transit) return;
  setPath(pathFor(tail, key), push);
  route(true, action);
}
function backToPlanet() {
  if (history.state?.fromPlanet === current && history.state.base === prefix()) {
    history.back();
  } else navigate('', false);
}
function home() {
  if (!guest || transit) return;
  if (history.state?.fromPlanet === 'home') history.back();
  else navigate('', false, 'home');
}
function openAtlas() {
  if (tour || modal.open || transit || $('#atlas').open) return;
  if ((!engine || reduced.matches) && !emptyHome(owner)) mapFor(owner);
  navigate('universe', true, current, 'launch');
}
$('#goHome').onclick = home;
$('#universe').onclick = openAtlas;
$('#launch').onclick = () => {
  if (engine?.atStar) openAtlas();
};

function switchPlanet(key, animate) {
  skies.leave(current);
  const previous = sessions.get(current);
  previous.position = engine?.bookmark();
  previous.buildings = showBuildings;
  current = key;
  guest = destinations[key] || null;
  if (!sessions.has(key))
    sessions.set(key, {
      data: {
        name: guest.name,
        grade: guest.grade,
        links: {},
        night: guest.night,
        palette: guest.palette,
        seen: [],
      },
      buildings: false,
    });
  const session = sessions.get(key);
  data = session.data;
  seen = new Set(data.seen);
  showBuildings = session.buildings;
  document.body.dataset.planet = key;

  $('#goHome').hidden = !guest;
  $('#all span').textContent = guest ? 'Примеры' : 'Все работы';
  $('#growthActions').hidden = !!guest;
  $('#profile').setAttribute('aria-label', guest ? guest.title + ' · О планете' : 'Открыть профиль автора');
  labels.forEach((b, i) => b.setAttribute('aria-label', sites[i][0] + ' · ' + titleOf(i)));
  profile();
  progress();
  selectClock();
  save();
  engine?.arrive(session.position, animate);
  skies.save();
}
// At most one scene owns input. History may interrupt a launch, crossing or landing.
function flightPhase(phase, start, finish) {
  const close = () => {
    cleanup();
    audio.flight(null);
    transit = null;
    $('#stage').inert = false;
    delete document.body.dataset.flight;
  };
  const end = (skip) => {
    if (transit !== scene) return;
    close();
    finish(skip);
  };
  const scene = { phase, abort: close, skip: () => end(true) };
  transit = scene;
  document.body.dataset.flight = phase;
  $('#stage').inert = true;
  const cleanup = start(() => end(false), scene.skip);
}
function flyBetweenWorlds(selected) {
  skies.leave(current);
  syncWeather();
  let target = selected;
  flightPhase(
    'orbit',
    (arrive, skip) => {
      const state = steering.start(current, selected, {
        weather: skies.read,
        exit: backToPlanet,
        skip,
        arrive,
        change(id) {
          setPath(pathFor(id ? 'universe/' + id : 'universe'), false);
        },
      });
      engine.fly(state);
      return () => {
        target = state.target?.id;
        steering.stop();
        engine.cover(false);
      };
    },
    (skipped) => {
      if (skipped || !target) {
        route(false);
        return;
      }
      navigate('', false, target, skipped ? 'skipLanding' : 'approach');
    },
  );
}
function playRocket(out, finish, approach = false) {
  flightPhase(
    out ? 'launch' : 'landing',
    (done, skip) => {
      const panel = $('#voyage');
      const caption = $('#flightCaption');
      caption.textContent = out ? 'Вызываем ракету' : 'Заходим на посадку';
      panel.hidden = false;
      $('#skipRocket').onclick = skip;
      $('#skipRocket').focus({ preventScroll: true });
      const restore = engine.rocketScene(out, (line) => (caption.textContent = line), done, approach);
      return () => {
        panel.hidden = true;
        restore();
      };
    },
    finish,
  );
}
reduced.addEventListener('change', () => {
  if (reduced.matches) transit?.skip();
});
function route(allowFlight = true, action) {
  log.close();
  if (tour) {
    setPath('', false);
    return;
  }
  toggleMixer(false);
  showTime(false);
  transit?.abort();
  const parts = location.hash.slice(1).split('/');
  let key = 'home';
  if (parts[0] === 'visit' && Object.prototype.hasOwnProperty.call(destinations, parts[1])) {
    key = parts[1];
    parts.splice(0, 2);
  }
  const onMap = parts[0] === 'universe',
    selected =
      Object.prototype.hasOwnProperty.call(destinations, parts[1]) || parts[1] === 'home' ? parts[1] : '';
  const index = sites.findIndex((s) => s[3] === parts[0]);
  if (modal.open) clearDialog();
  release();
  hint('');
  const animate = allowFlight && !reduced.matches;
  const landing = ['land', 'approach', 'skipLanding'].includes(action);
  function reveal(skip = false) {
    if (key !== current) switchPlanet(key, animate && !skip && !landing && index < 0 && !onMap);
    audio.outside(!onMap);
    if (onMap && engine && !reduced.matches) {
      atlas.hide();
      flyBetweenWorlds(selected);
      return;
    }
    engine?.cover(onMap);
    if (onMap) {
      atlas.show(current, selected);
    } else {
      atlas.hide();
      if (index !== -1) openSite(index, true);
      else if (parts[0] === 'works') gallery();
      else if (landing && engine) {
        engine.arrive({ follow: true, cameraLift: 0.172 }, false);
        if (animate && !skip && !reduced.matches && action !== 'skipLanding')
          playRocket(false, () => {}, action === 'approach');
      }
    }
  }
  if (action === 'launch' && onMap && engine && animate) {
    playRocket(true, reveal);
  } else if (key !== current && animate && (!landing || !engine)) {
    const duration = 1.18;
    const title = key === 'home' ? 'Летим домой' : 'Курс на «' + destinations[key].title + '»';
    engine?.cover(true, title, duration);
    audio.outside(false);
    flightPhase(
      'cruise',
      (done, skip) => {
        atlas.fly(title, skip);
        const timer = setTimeout(done, duration * 1000);
        return () => clearTimeout(timer);
      },
      reveal,
    );
  } else reveal();
}
addEventListener('hashchange', () => route());
route(false);

const inspector = $('#inspection');
const options = sites.map(([name], i) => '<option value="' + i + '">' + name + '</option>').join('');
$('#buildingList').innerHTML = '<option value="all" disabled hidden>Все здания</option>' + options;
function insets() {
  const box = inspector.getBoundingClientRect();
  return matchMedia('(max-width: 760px) and (orientation:portrait)').matches
    ? { right: 0, bottom: innerHeight - box.top }
    : { right: innerWidth - box.left, bottom: 0 };
}
function syncTour() {
  const { id, levels, all, view, night: dark } = tour;
  const n = levels[id];
  const [name, change] = describe(id, n);
  $('.which span').innerHTML = all ? icon('globe') : symbol(id);
  $('#buildingList').value = all ? 'all' : id;
  $('#lightPreview').innerHTML = icon(dark ? 'sun' : 'moon') + (dark ? 'День' : 'Ночь');
  $('#walkLight').innerHTML = icon(dark ? 'sun' : 'moon');
  $('#walkLight').setAttribute('aria-label', dark ? 'Включить день' : 'Включить ночь');
  $('.levelInfo b').textContent = all ? 'Все здания · уровень ' + n : name;
  $('.levelInfo small').textContent = all ? 'Выбери общий уровень для шести зданий' : change;
  $$('#levels [data-level]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.level === n));
  $('#higher').disabled = n === 5;
  $('#lower').disabled = n <= 1;
  $('#uniform').setAttribute('aria-pressed', all);
  $('#emptyLot').disabled = id === 0 || all;
  $('#emptyLot').setAttribute('aria-pressed', !n);
  $$('.views button').forEach((b) => b.setAttribute('aria-pressed', view === b.dataset.view));
  inspector.dataset.view = view;
  $('#view').setAttribute(
    'aria-label',
    'Просмотр зданий · ' + sites.map(([name], i) => name + ' ' + levels[i]).join(', '),
  );
}
function updateTour() {
  preview(owner);
  engine?.avoidBuild();
  syncTour();
}
function frameTour(view) {
  release();
  tour.view = engine ? view : 'globe';
  syncTour();
  engine?.inspect(tour.id, view);
}
function level(n) {
  if (!tour || n < 1 || n > 5) return;
  if (tour.all) tour.levels.fill(n);
  else tour.levels[tour.id] = n;
  updateTour();
}
$('#inspect').onclick = () => {
  if (guest || tour || transit || modal.open || $('#atlas').open) return;
  hint('');
  toggleMixer(false);
  showTime(false);
  const levels = levelsFor(owner);
  levels[3] = 1;
  tour = { id: 3, levels, night: owner.night, all: false };
  selectClock();
  document.body.classList.add('inspecting');
  inspector.hidden = false;
  try {
    history.pushState({ inspection: true }, '', location.href);
  } catch {}
  frameTour('close');
  updateTour();
  $('#leaveInspection').focus({ preventScroll: true });
};
function exitInspection(back = true) {
  if (!tour) return;
  release();
  tour = null;
  inspector.hidden = true;
  document.body.classList.remove('inspecting');
  preview(owner);
  selectClock();
  engine?.inspect(0, 'exit');
  $('#view').setAttribute(
    'aria-label',
    natural()
      ? biomes[natural()].kind + ' · Уровень 0 · Без построек'
      : 'Планета 3D · Построено ' + amount() + ' из 6',
  );
  $('#journal').focus({ preventScroll: true });
  if (back && history.state?.inspection) history.back();
}
addEventListener('popstate', () => {
  if (!tour) return;
  if (location.hash) {
    // Drop a typed work route without letting a subsequent hashchange visit it.
    history.replaceState({ inspection: true }, '', location.href.split('#')[0]);
    return;
  }
  exitInspection(false);
});
addEventListener('pagehide', () => {
  if (tour) exitInspection(false);
});
$('#leaveInspection').onclick = () => exitInspection();
$('#buildingList').onchange = (e) => {
  tour.id = +e.target.value;
  tour.all = false;
  if (!engine) updateTour();
  frameTour('close');
};
$('#walkLight').onclick = $('#lightPreview').onclick = () => {
  night(!tour.night);
  syncTour();
};
$('#lower').onclick = () => level(tour.levels[tour.id] - 1);
$('#higher').onclick = () => level(tour.levels[tour.id] + 1);
$$('[data-level]').forEach((b) => (b.onclick = () => level(+b.dataset.level)));
$$('.views button').forEach((b) => (b.onclick = () => frameTour(b.dataset.view)));
$('#uniform').onclick = () => {
  tour.all = !tour.all;
  if (tour.all) {
    level(tour.levels[tour.id] || 1);
    frameTour('globe');
  } else frameTour('close');
};
$('#mine').onclick = () => {
  tour.all = false;
  tour.levels = levelsFor(owner);
  night(owner.night);
  updateTour();
};
$('#emptyLot').onclick = () => {
  if (!tour.id || tour.all) return;
  tour.levels[tour.id] = 0;
  updateTour();
};

$('#projects').onclick = () => projects(3);
function projects(i, entry, notice = '') {
  if (tour || guest || transit || $('#atlas').open) return;
  if (location.hash) setPath('', false);
  leave();
  const list = owner.projects[i],
    rank = mastery(owner, i),
    current = displayed()[i];
  const skills = [
    'Веб-дизайн',
    'Разработка игр',
    'Приложения',
    'Видео и анимация',
    'Запись и монтаж звука',
    'Презентации',
  ];
  const hint =
    rank === 5
      ? 'Достигнут уровень 5. Новые работы останутся в списке.'
      : (current && !rank
          ? 'Здание уже есть. Первая работа подтвердит уровень 1, вторая откроет уровень 2. '
          : '') +
        catalogue[i][rank][2] +
        '.';
  show(
    'logbook',
    `<header><h2 id="modalName">Мои проекты</h2>${cross}</header>
    <select id="skill" aria-label="Выбери навык">${options}</select>
    <div class="summary">${symbol(i)}<div><b>${skills[i]} · ${rank}/5</b>
    <small>${describe(i, current)[0]} · Работ в списке — ${list.length}</small></div></div>
    <p>${hint}</p><small role="status">${notice}</small>
    <form id="projectForm" novalidate>
      <label>Название работы<input id="workTitle" required maxlength="80" autocomplete="off"></label>
      <label>Чему ты ${owner.gender === 'girl' ? 'научилась' : 'научился'}?<textarea id="practice" rows="2" required maxlength="240"></textarea></label>
      <label>Ссылка на проект · по желанию<input id="projectURL" type="url" maxlength="1600" placeholder="https://…" autocomplete="off"></label>
      <label class="pledge"><input id="confirmWork" type="checkbox" required>Я подтверждаю, что ${owner.gender === 'girl' ? 'сделала эту работу сама' : 'сделал эту работу сам'}</label>
      <small id="workError" role="alert"></small>
      <div class="inline"><button class="action" id="register">${entry ? 'Сохранить изменения' : 'Добавить работу'}</button>
      ${entry ? '<button type="button" class="textAction" id="cancelEdit">Отмена</button>' : ''}</div>
    </form>
    <div id="prior"></div>
    <small>В копию войдут профиль, облик, палитра, освещение, задания, награды, уровни, названия, описания, номера и ссылки на работы. Записи, рекорд, история посещений и громкость останутся на устройстве.</small>
    <button id="copyProjects" class="soft">Скачать планету</button>`,
  );
  $('#copyProjects').onclick = exportPlanet;
  $('#skill').value = i;
  $('#skill').onchange = (e) => projects(+e.target.value);
  for (const item of list.slice().reverse()) {
    const row = document.createElement('div');
    row.innerHTML = '<span><b></b><small></small></span><button class="textAction">Изменить</button>';
    row.querySelector('b').textContent = item.title;
    row.querySelector('small').textContent = item.skill;
    row.querySelector('button').onclick = () => projects(i, item);
    if (item.link) {
      const a = document.createElement('a');
      a.rel = 'noopener noreferrer';
      a.target = '_blank';
      a.href = item.link;
      a.textContent = 'Открыть работу ↗';
      row.firstChild.append(a);
    }
    $('#prior').append(row);
  }
  if (entry) {
    $('#workTitle').value = entry.title;
    $('#practice').value = entry.skill;
    $('#projectURL').value = entry.link;
    $('#cancelEdit').onclick = () => projects(i);
  }
  const form = $('#projectForm');
  form.onsubmit = (e) => {
    e.preventDefault();
    if (tour || guest || !form.isConnected || !modal.open || $('#register').disabled) return;
    if (!$('#confirmWork').checked) {
      $('#workError').textContent = 'Подтверди, что это твоя самостоятельная работа.';
      return;
    }
    try {
      record(
        owner,
        i,
        { title: $('#workTitle').value, skill: $('#practice').value, link: $('#projectURL').value },
        entry?.id,
      );
    } catch (error) {
      $('#workError').textContent = error.message;
      return;
    }
    $('#register').disabled = true;
    progress();
    const n = displayed()[i];
    if (n === current) {
      preview(owner);
      projects(
        i,
        null,
        (entry
          ? 'Изменения сохранены.'
          : !rank
            ? 'Уровень 1 подтверждён. Следующая работа откроет уровень 2!'
            : 'Работа добавлена.') +
          ' ' +
          storage.issue,
      );
      return;
    }
    preview(owner);
    const restore = engine?.celebrate(i, true, current > 0);
    const [name, change] = describe(i, n);
    document.body.classList.add('celebrating');
    show(
      'celebration',
      `<header><small>${sites[i][0]} · Уровень ${n} из 5</small>${cross}</header>
      <h2 id="modalName">${name}</h2><p>${change}</p>
      <div class="inline"><button class="action" id="walkThere">${engine ? 'К зданию' : 'Открыть'}</button>
      <button class="textAction" id="stay">Остаться</button></div>`,
    );
    const timeout = setTimeout(clearDialog, 6700);
    dispose = () => {
      clearTimeout(timeout);
      document.body.classList.remove('celebrating');
      restore?.();
    };
    $('#stay').onclick = clearDialog;
    $('#walkThere').onclick = () => {
      clearDialog();
      if (engine) engine.approach(i);
      else openSite(i);
    };
  };
}

import { levelsFor } from './evolution.js';
export const actions = [
  'Назови планету и выбери образ героя, чтобы построить Игровой центр.',
  'Найди числа от 1 до 9, чтобы построить Лабораторию.',
  'Примени палитру в Лаборатории, чтобы построить Кинотеатр.',
  'Досмотри «Первый полёт», чтобы построить Студию звука.',
  'Послушай запись или пример, чтобы построить Павильон.',
  'Заверши показ на последнем слайде и получи награду!',
  'Все шесть заданий готовы. Можно вернуться к любой работе!',
];
export function nextAction(d) {
  if (d.done >= 5 || !levelsFor(d)[d.done + 1]) return actions[d.done];
  return [
    'Назови планету и выбери образ героя в Доме автора.',
    'Найди все числа от 1 до 9 в Игровом центре.',
    'Выбери и примени палитру в Лаборатории.',
    'Досмотри «Первый полёт» до конца.',
    'Послушай запись или пример в Студии звука.',
  ][d.done];
}
export const goals = [
  'Создай героя',
  'Найди 9 чисел',
  'Выбери палитру',
  'Посмотри фильм',
  'Послушай звук',
  'Заверши показ',
  'Мастер планеты',
];
export const prizes = [
  'Воздушные шары',
  'Цветок-солнце',
  'Звёздный венок',
  'Музыкальная нота',
  'Золотой кубок',
  'Мастер планеты',
];
export const hairColors = ['#612619', '#241e3d', '#ed7231', '#ffd477', '#8655d8', '#2778bc'];
export const shirts = ['#f34b2b', '#5C93D6', '#9660da', '#16b59e', '#e84e95', '#ffbc21'];
export const roofs = ['#ff7542', '#4986d9', '#9366de', '#15bbac', '#ec5276'];
export const built = (d) => levelsFor(d).filter(Boolean).length;
export const prizeMask = (done) => (1 << Math.min(done, 5)) - 1;
export function complete(d, i) {
  if (d.done !== i || i >= 6 || (i === 0 && (!d.name || !d.planet))) return false;
  d.done++;
  if (i < 5) d.decor |= 1 << i;
  return true;
}
export function validLink(str) {
  if (typeof str !== 'string' || str.length > 4800) return '';
  try {
    const url = new URL(str);
    return url.href.length <= 4800 &&
      ['http:', 'https:'].includes(url.protocol) &&
      !url.username &&
      !url.password
      ? url.href
      : '';
  } catch {
    return '';
  }
}
const index = (n, length) => (Number.isInteger(n) && n >= 0 && n < length ? n : 0);
const text = (s, n) => (typeof s === 'string' ? Array.from(s.trim()).slice(0, n).join('') : '');
const normalize = (title) => title.normalize('NFKC').toLowerCase().replace(/\s+/gu, ' ').trim();
export function record(d, i, { title, skill, link = '' }, id) {
  const list = d.projects[i];
  const row = { title: text(title, 80), skill: text(skill, 240), link: validLink(link.trim()) };
  if (!row.title || !row.skill) throw Error('Укажи название работы и расскажи, что получилось освоить.');
  if (link.trim() && !row.link)
    throw Error('Укажи адрес с http:// или https:// без пароля или оставь поле пустым.');
  const at = id ? list.findIndex((p) => p.id === id) : -1;
  if (id && at === -1) throw Error('Не удалось найти работу.');
  if (
    list.some(
      (p, j) =>
        j !== at && (normalize(p.title) === normalize(row.title) || (row.link && row.link === p.link)),
    )
  )
    throw Error('Такая работа уже есть. Измени её в списке или добавь другую.');
  row.id = id || crypto.randomUUID();
  if (id) list[at] = row;
  else list.push(row);
  return row.id;
}
function projects(raw) {
  const ids = new Set();
  const fail = () => {
    throw Error('Не удалось прочитать проекты');
  };
  if (!Array.isArray(raw) || raw.length !== 6) fail();
  return Array.from(raw, (list) => {
    if (!Array.isArray(list)) fail();
    const names = new Set(),
      links = new Set();
    return Array.from(list, (p) => {
      const title = text(p?.title, 80),
        skill = text(p?.skill, 240),
        link = validLink(p?.link);
      const name = normalize(title);
      if (
        !title ||
        !skill ||
        typeof p.id !== 'string' ||
        !/^[\w-]{1,80}$/.test(p.id) ||
        ids.has(p.id) ||
        names.has(name) ||
        (p.link && (!link || links.has(link)))
      )
        fail();
      ids.add(p.id);
      names.add(name);
      links.add(link);
      return { title, skill, link, id: p.id };
    });
  });
}
export function decode(raw = {}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw Error('Формат данных');
  const prior = (raw.version === undefined || raw.version === 1) && typeof raw.name === 'string';
  if (!prior && Object.keys(raw).length && (![2, 3].includes(raw.version) || index(raw.done, 7) !== raw.done))
    throw Error('Неизвестная версия или неверный этап');
  const done = prior ? 0 : (raw.done ?? 0);
  const links = {};
  for (let i = 0; i < 6; i++) {
    const link = validLink(raw.links?.[i]);
    if (link) links[i] = link;
  }
  return {
    version: 3,
    projects: raw.version === 3 ? projects(raw.projects) : Array.from({ length: 6 }, () => []),
    done,
    legacy: prior || raw.legacy === true,
    name: text(raw.name, 28),
    planet: text(raw.planet, 26),
    grade: ['8', '9', '10', '11'].includes(String(raw.grade)) ? String(raw.grade) : '9',
    bio: text(raw.bio, 280),
    links,
    seen: Array.isArray(raw.seen) ? [...new Set(raw.seen.filter((n) => index(n, 6) === n))] : [],
    best: Number.isFinite(raw.best) && raw.best >= 0 ? raw.best : undefined,
    palette: index(raw.palette, 4),
    night: raw.night === true,
    gender: raw.gender === 'girl' ? 'girl' : 'boy',
    hair: index(raw.hair, 3),
    color: index(raw.color, hairColors.length),
    shirt: index(raw.shirt, shirts.length),
    roof: index(raw.roof, roofs.length),
    decor: index(raw.decor, 32) & prizeMask(done),
  };
}
export function portable(data) {
  const { seen, best, ...copy } = decode(data);
  return { ...copy, copyID: crypto.randomUUID() };
}
export function loadCourse(content) {
  let embedded = {},
    issue = '',
    disabled = false,
    original;
  const warn = () => {
    disabled = true;
    issue = 'Сохранение недоступно. Скачай планету в Доме автора до закрытия вкладки.';
  };
  try {
    if (content) {
      embedded = JSON.parse(decodeURIComponent(content));
      decode(embedded);
      if (typeof embedded.copyID !== 'string' || !/^[\w-]{1,80}$/.test(embedded.copyID)) throw Error();
    }
  } catch {
    disabled = true;
    issue = 'Не удалось прочитать копию. Исходные данные не изменены.';
    embedded = {};
  }
  const id = embedded.copyID || 'demo';
  const key = 'planet.course.v3.' + id,
    previous = 'planet.course.v2.' + id;
  function read(k, fallback) {
    if (disabled) return fallback;
    let str;
    try {
      str = localStorage.getItem(k);
    } catch {
      warn();
      return fallback;
    }
    if (str == null) return fallback;
    try {
      const obj = JSON.parse(str);
      if (!obj || !Object.keys(obj).length) throw Error();
      return decode(obj);
    } catch {
      disabled = true;
      issue = 'Сохранение не читается. Оно не изменено. Для новой копии скачай планету.';
      return fallback;
    }
  }
  original = read(key, null) ?? read(previous, null) ?? read('planet.course.v1.' + id, decode(embedded));
  // The original file and old key stay untouched. Each export starts its own pair of slots.
  const second = original.legacy && new URL(location.href).searchParams.get('course') === 'new';
  const slot = key + (second ? '.new' : '');
  const data = second ? (read(slot, null) ?? read(previous + '.new', decode())) : original;
  const alternative = new URL(location.href);
  alternative.hash = '';
  if (second) alternative.searchParams.delete('course');
  else alternative.searchParams.set('course', 'new');
  return {
    data,
    weatherKey: disabled ? null : 'planet.weather.v1.' + id + (second ? '.new' : ''),
    alternative: original.legacy ? alternative.href : null,
    get issue() {
      return issue;
    },
    save() {
      if (!disabled) {
        try {
          localStorage.setItem(slot, JSON.stringify(data));
          return true;
        } catch {
          warn();
        }
      }
      return false;
    },
  };
}

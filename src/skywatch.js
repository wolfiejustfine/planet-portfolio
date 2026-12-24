import { climates, forecast } from './climate.js';

// Advance only when a world is drawn, inspected in the logbook or saved.
// Every world has a cursor so opening the logbook never double counts a frame.
export function weatherSystem({ now = Date.now, random = Math.random, load, store, still = false } = {}) {
  const started = now();
  let saved;
  try {
    saved = JSON.parse(load?.());
  } catch {}
  const resume = Number.isSafeInteger(saved?.at) && saved.at >= 0 && saved.at <= started;
  const worlds = new Map();
  for (const [index, id] of Object.keys(climates).entries()) {
    // Stagger the first showers on the distant planets.
    const first = index < 2 ? undefined : 7 + (index - 2) * 12 + random() * 11;
    const record = resume ? saved.worlds?.[id] : undefined;
    const sky = forecast(id, random, first, record);
    if (record && !still) sky.release();
    worlds.set(id, { sky, at: record && !saved.still && !still ? saved.at : started });
  }
  function advance(id, t = now()) {
    const entry = worlds.get(id);
    const dt = (t - entry.at) / 1000;
    entry.at = t;
    // Saturation resets the ground on every storm. For longer absences
    // simulate one hour of representative cycles and expire old tracks.
    if (dt > 0) return entry.sky.tick(Math.min(dt, 3600), false, still);
    return false;
  }
  function read(id) {
    advance(id);
    return worlds.get(id).sky;
  }
  function save() {
    // A new reduced-motion session with no weather changes has nothing to save.
    if (still && !resume && [...worlds.values()].every(({ sky }) => sky.mode === 'auto' && !sky.time)) return;
    const at = now();
    const data = {};
    for (const [id, entry] of worlds) {
      advance(id, at);
      data[id] = entry.sky.snapshot();
    }
    try {
      store?.(JSON.stringify({ at, still, worlds: data }));
    } catch {}
  }
  return {
    read,
    advance,
    save,
    leave(id) {
      const sky = read(id);
      if (!still) sky.release();
    },
    reduce(value) {
      const t = now();
      for (const id of worlds.keys()) advance(id, t);
      still = value;
    },
  };
}

const layers = {
  home: ['Сухо', 'Мокрая трава', 'Лужи'],
  aurora: ['Наст', 'Свежий снег', 'Сугробы'],
  amber: ['Чистая тропа', 'Листья', 'Ковёр из листьев'],
  ocean: ['Тихий берег', 'Пена', 'Пенный прибой'],
  neon: ['Базальт', 'Искры', 'Звёздная пыль'],
  fantasy: ['Лужайки', 'Лепестки', 'Ковёр из цветов'],
  magma: ['Лава', 'Пепел', 'Слой пепла'],
};
export function groundName({ id, surface: { depth } }) {
  return layers[id][depth < 0.08 ? 0 : depth < 0.62 ? 1 : 2];
}

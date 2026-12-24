import { at, R, smooth } from './terrain.js';
import { dice } from './paint.js';

// One deterministic description drives the flight globe, the close mesh,
// foot placement, the launch clearing and navigation. Units are local metres.
export const emptyHome = (d) => !d.legacy && !d.done && !d.projects?.some((list) => list.length);
export const biomes = {
  home: {
    seed: 23,
    ground: ['#ffc878', '#afea66', '#63bd39', '#2a8e52', '#8acc53'],
    water: ['#0784ce', '#46f7ee'],
    rocks: ['#9097b0', '#777893', '#98a8b7'],
    leaves: ['#6dcb25', '#36b554', '#96d32b'],
    places: ['Берег ручья', 'Зелёные холмы', 'Цветущий луг'],
    kind: 'Луговая планета',
    story: 'Ручей огибает поляну, поросшую клевером. На пригорках качаются полевые цветы.',
  },
  amber: {
    seed: 47,
    ground: ['#ffd676', '#f4be49', '#d88232', '#b64e23', '#ffb338'],
    water: ['#cc5910', '#ffde55'],
    rocks: ['#ed8024', '#bb462b', '#edb856'],
    leaves: ['#ff6221', '#ffb411', '#ef3423'],
    places: ['Медовая заводь', 'Рыжая роща', 'Солнечный кряж'],
    kind: 'Янтарные леса',
    story: 'Золотые слои песчаника образуют ступени. Над рощами плывёт кольцо из осколков янтаря.',
  },
  aurora: {
    seed: 89,
    ground: ['#41dfff', '#ecfcff', '#9bccff', '#5084ce', '#ebfaff'],
    water: ['#0875ba', '#27fff0'],
    rocks: ['#5989dc', '#abdafa', '#90acff'],
    leaves: ['#178998', '#3b6fb1', '#73c1dc'],
    places: ['Ледяное озеро', 'Хрустальный перевал', 'Снежные ели'],
    kind: 'Полярные горы',
    story:
      'Среди заснеженных пиков выросли прозрачные кристаллы. С наступлением ночи ярче видно полярное сияние.',
  },
  ocean: {
    seed: 141,
    ground: ['#fff4bf', '#ffdd88', '#68d879', '#12b59e', '#49db84'],
    water: ['#0054bd', '#29fbea'],
    rocks: ['#d4965a', '#c78962', '#fed495'],
    leaves: ['#18a95b', '#00ce8c', '#9bda23'],
    places: ['Лазурная бухта', 'Пальмовая коса', 'Коралловый риф'],
    kind: 'Тропический архипелаг',
    story:
      'Мелкие бирюзовые лагуны отделяют острова друг от друга. Вдоль берега растут пальмы и ветвистые кораллы.',
  },
  fantasy: {
    seed: 174,
    ground: ['#ffa3ec', '#efa2ff', '#ad62e9', '#784dc9', '#ffb0eb'],
    water: ['#5c39cf', '#55faff'],
    rocks: ['#a284ea', '#7354bf', '#f598ef'],
    leaves: ['#ff579f', '#eb62fb', '#ff7963'],
    places: ['Озеро желаний', 'Грибная поляна', 'Сад светлячков'],
    kind: 'Грибной лес',
    story:
      'Под гигантскими шляпками мерцают светлячки. Там, где заканчивается лес, из земли вырастают сиреневые островки.',
  },
  neon: {
    seed: 215,
    ground: ['#00fff1', '#2673c1', '#4236ac', '#35215c', '#de58fb'],
    water: ['#0068c3', '#2fffee'],
    rocks: ['#532bb0', '#9c3acf', '#27497a'],
    leaves: ['#fc60ed', '#8c69ff', '#24eeff'],
    places: ['Светящиеся разломы', 'Роща призм', 'Аметистовое плато'],
    kind: 'Долины кристаллов',
    story: 'Изумрудные прожилки пересекают тёмный базальт. На вершинах плато растут светящиеся призмы.',
  },
  magma: {
    seed: 251,
    ground: ['#ff931a', '#ad4425', '#71303e', '#482840', '#2b1d3d'],
    water: ['#ff3720', '#ffca26'],
    rocks: ['#743248', '#532538', '#351e38'],
    leaves: ['#ff7625', '#e33a21', '#973241'],
    places: ['Лавовая река', 'Подножие вулкана', 'Обсидиановый склон'],
    kind: 'Вулканические долины',
    story: 'Из кратеров поднимаются искры. Реки лавы огибают утёсы тёмного вулканического стекла.',
  },
};

const { sin, cos, hypot, min, max, abs } = Math;
export function wilderness(id, palette = 0) {
  const bio = biomes[id];
  const phase = bio.seed * 0.82;
  const ocean = id === 'ocean',
    fire = id === 'magma',
    ice = id === 'aurora',
    prism = id === 'neon';
  const ash = id === 'amber';
  // Rounded ledges retain a walkable slope at small physics timesteps.
  const ledges = (h, k) => h - sin(2 * Math.PI * k * h) / (2 * Math.PI * k);
  // A continuous field in Cartesian space avoids seams at the poles.
  function sample(n) {
    const x = n.x * R,
      y = n.y * R,
      z = n.z * R;
    const r = hypot(x, y, z - R);
    if (r <= 1.67) return 0.172;
    const broad =
      sin(x * 0.58 + cos(y * 0.54 + phase) + phase) * 0.48 +
      cos(y * 0.59 + z * 0.52 + phase) * 0.38 +
      sin(z * 0.69 + x * 0.22 + y * 0.18) * 0.33;
    const detail =
      0.097 * sin(x * 1.63 + y * 1.9 + phase) * cos(z * 2.7 - x) + 0.043 * sin(3.1 * x - 2.7 * y + z);
    const local = smooth(2, 7, z);
    const edge = smooth(2.4, 6, r);
    const river = (a, b, w) => abs(a + sin(b * 1.1 + phase) * 0.49 + 0.26 * sin(b * 1.66)) - w;
    const pond = (a, b, rx, ry) => hypot((x - a) / rx, (y - b) / ry) - 1;
    let h;
    switch (id) {
      case 'ocean': {
        const islands = (0.79 - hypot(x * 0.27, y * 0.31)) * 0.79;
        const spit = 0.4 - hypot((x - 2.1) * 0.52, (y - 1.6) * 0.25);
        const sandbar = 0.62 - hypot((x + 3.36) * 0.21, (y + 1.6) * 0.48);
        const cay = 0.44 - hypot((x + 3.46) * 0.23, (y - 4.34) * 0.36);
        const ridge = 0.43 - hypot((x - 2.85) * 0.26, (y - 4.35) * 0.33);
        h =
          max(-0.34 + 0.85 * broad, max(islands, spit, sandbar, cay, ridge) * local - (1 - local)) +
          detail * 0.47;
        break;
      }
      case 'magma':
      case 'neon': {
        const fault = fire ? river(y - 3.85, x, 0.48) : river(x + 3.52, y, 0.345);
        const fork = fire ? river(x - 3.66, y, 0.32) : river(y - 4.72, -x, 0.29);
        const rugged = fire ? abs(broad + 0.14) : abs(sin(x * 0.35 + y * 0.45 + z * 0.53) + broad * 0.86);
        const v = min((1 - local) * (rugged * 1.8 - 0.17) + local * min(fault, fork), 1);
        h = min(0.29 + (0.49 + abs(broad)) * 0.68 * edge, v * 0.68) + detail * 0.83;
        if (prism && h > 0) h = 0.22 * h + 0.78 * ledges(h, 3.1);
        break;
      }
      case 'aurora': {
        const peak = max(0, broad + 0.4) * 1.1 + abs(sin(x * 0.88 + y * 0.64)) * 0.29;
        h = min(0.33 + peak * edge, 0.4 + broad + local * 0.83);
        if (z > 0) h = min(h, pond(-1.6, 4.14, 2.4, 1.53) * 0.63 + 1 - local);
        h += detail * 0.76;
        break;
      }
      case 'amber': {
        const canyon = river(x - 3.1 - y * 0.26, y, 0.58);
        h = min(0.48 + 0.66 * broad + 0.29 * edge, canyon * 0.48 + 1 - local);
        if (h > 0.35) h = 0.51 * h + 0.49 * ledges(h, 3.7);
        h += detail * 0.57;
        break;
      }
      case 'fantasy':
        h = 0.35 + 0.46 * broad + 0.29 * sin(y * 0.83 + phase) * cos(x * 0.72) + detail * 0.55;
        h = min(h, 0.73 * pond(1.7, 3.8, 1.93, 1.47) + 1 - local);
        break;
      default:
        h = 0.45 + 0.52 * broad + 0.13 * cos(y * 1.55) + detail * 0.47;
        h = min(h, river(x + 3.33 - y * 0.16, y, 0.5) * 0.49 + 1 - local);
    }
    const a = smooth(1.67, ocean ? 3.74 : 3.35, r);
    return 0.172 * (1 - a) + max(-0.84, h) * a;
  }
  const landmarks = [],
    obstacles = [],
    plants = [],
    crumbs = [];
  const rng = dice(bio.seed * 4561);
  function put(n, type, size, radius, angle = 0) {
    const p = { n, type, size, angle, h: sample(n), seed: Math.floor(rng() * 1e8) };
    landmarks.push(p);
    if (radius) obstacles.push({ n, size: radius, rock: true });
    return p;
  }
  // Each recognisable feature has the same bearing and footprint at both scales.
  const groves = {
    home: [
      [-3.72, 1.79, 1.19],
      [3.22, 2.4, 0.92],
      [3.92, 1.62, 1.07],
      [2.65, 4.73, 1.18],
      [-2.15, 3.74, 0.81],
      [-3.11, -0.92, 0.76],
    ],
    amber: [
      [-2.86, 1.54, 1.03],
      [-3.64, 1.94, 0.76],
      [-4.67, 2.51, 1.29],
      [2.34, 2.93, 1.11],
      [3.31, 1.84, 0.77],
      [3.87, -0.47, 0.96],
      [-1.3, 4.63, 0.93],
    ],
    aurora: [
      [-3.36, 0.63, 0.94],
      [-3.91, 1.47, 1.31],
      [2.32, 2.86, 1.14],
      [3.05, 2.21, 0.84],
      [4.3, 0.24, 1.03],
      [-4.5, 2.45, 0.78],
      [-2.54, 1.28, 0.6],
    ],
    ocean: [
      [-2.18, 1.36, 0.96],
      [-2.87, -0.95, 1.16],
      [2.22, 1.59, 1.17],
      [2.84, 1.02, 0.92],
      [3.12, 4.46, 1.19],
      [-3.53, 4.44, 1.14],
    ],
    fantasy: [
      [-2.98, 1.02, 0.83],
      [2.71, 1.25, 1.1],
      [3.06, -0.07, 0.59],
      [2.36, 0.59, 0.53],
      [-1.85, 3.62, 0.76],
      [-3.64, 0.65, 0.63],
    ],
    neon: [
      [-2.68, -0.46, 0.86],
      [2.97, 1.95, 1.19],
      [3.58, 1.11, 0.75],
      [-2.42, 2.19, 1.22],
      [-1.62, 2.94, 0.52],
      [1.68, 3.45, 0.8],
    ],
    magma: [
      [-3.01, 0.22, 1.09],
      [-3.87, 1.56, 1.25],
      [2.49, 1.18, 0.98],
      [1.91, 2.42, 0.59],
      [-3.63, -0.43, 0.68],
      [-2.87, 1.13, 0.72],
    ],
  };
  for (const [i, [x, y, size]] of groves[id].entries()) {
    const n = at(x, y);
    if (sample(n) < 0.043) continue;
    const type = ice ? (i % 3 === 0 ? 'shards' : 'pine') : ash && i % 3 === 1 ? 'resin' : 'grove';
    put(n, type, size, (fire || prism ? 0.4 : 0.24) * size, i * 2.39);
  }
  if (fire) {
    put(at(-1.25, 6.42), 'volcano', 1.24, 2.02);
    put(at(6.7, -8.4), 'volcano', 0.88, 1.52);
    put(at(1.4, 24), 'volcano', 1.04, 1.84);
  }
  if (ice || prism || ash) {
    const count = ice ? 13 : prism ? 16 : 9;
    for (let i = 0; i < count; i++) {
      const n = at(((i % 5) - 2) * 2.21 + sin(i + phase) * 0.54, i < 5 ? 6.7 + rng() * 2.13 : 11 + i * 0.99);
      const size = (ice ? 1.46 : 1.07) * (0.68 + rng() * 0.56);
      if (sample(n) > 0.04 || ice)
        put(n, ice ? 'peak' : prism ? 'prism' : 'mesa', size, 0.69 * size, i * 0.91);
    }
  }
  if (ocean || id === 'fantasy' || id === 'home') {
    for (let i = 0; i < 6; i++) {
      const n = at(i < 3 ? -3.2 + i * 0.93 : 4.7 + i * 0.22, i < 3 ? 4.7 + i * 0.55 : -3.3 + i * 0.3);
      if (ocean) {
        if (i > 2 || i === 0) {
          const reef = put(
            i === 0 ? n : at(4.05 + 0.68 * (i - 3), -3.72 + (i - 3) * 0.51),
            'reef',
            1.14 + 0.59 * rng(),
            0.37,
          );
          reef.h = max(-0.24, reef.h);
        }
      } else if (sample(n) > 0.08) put(n, 'grove', 1.3 + rng() * 0.52, 0.42);
    }
  }
  // Plant clusters distributed by solid angle. Leave space behind the pilot,
  // around the landing star and between solid trunks for walking.
  const sphere = () => {
    const a = rng() * Math.PI * 2,
      z = 2 * rng() - 1,
      b = Math.sqrt(1 - z * z);
    return at(0, 0).set(b * cos(a), b * sin(a), z);
  };
  for (let i = 0; i < 740; i++) {
    const n = sphere(),
      h = sample(n);
    if (h < 0.064 || n.z > 0.958 || (n.z > 0.84 && n.y < -0.17 && abs(n.x) < 0.22)) continue;
    const size = (0.47 + rng() * 0.65) * (ocean ? 1.03 : 1) * (n.z > 0.63 ? 0.87 : 1);
    const rock = rng() < (fire ? 0.68 : prism ? 0.31 : 0.17);
    const radius = rock ? size * 0.34 : size * (id === 'fantasy' ? 0.255 : 0.148);
    if (obstacles.some((o) => n.distanceToSquared(o.n) < ((o.size + radius + 0.51) / R) ** 2)) continue;
    plants.push({
      n,
      h,
      type: rock ? 'rock' : 'plant',
      size,
      angle: rng() * 6.28,
      seed: Math.floor(rng() * 1e8),
    });
    obstacles.push({ n, size: radius, tree: !rock, rock });
    if (plants.length >= (ocean ? 119 : fire ? 155 : 216)) break;
  }
  for (let j = 0; j < 2580; j++) {
    const n = sphere(),
      h = sample(n);
    if (h < 0.035 || n.z > 0.988) continue;
    crumbs.push({ n, h, size: rng() * 0.12 + 0.042, seed: Math.floor(rng() * 1e8) });
  }
  for (let i = 0; i < 322; i++) {
    const a = rng() * Math.PI * 2,
      r = 1.6 + rng() * 5.28;
    const n = at(cos(a) * r, sin(a) * r),
      h = sample(n);
    if (h > 0.026) crumbs.push({ n, h, size: 0.056 + rng() * 0.126, seed: Math.floor(rng() * 1e8) });
  }
  const blocked = (n) => sample(n) < 0.043;
  const free = (n) =>
    !blocked(n) && !obstacles.some((o) => n.distanceToSquared(o.n) < ((o.size + 0.37) / R) ** 2);
  const desired = {
    home: [
      [-1.95, 1.43],
      [-1.26, 3.9],
      [3.8, -1.62],
    ],
    amber: [
      [1.61, 0.7],
      [-1.42, 1.36],
      [-0.23, 3.24],
    ],
    aurora: [
      [-0.7, 1.66],
      [1.68, 3.29],
      [-4.47, 0.74],
    ],
    ocean: [
      [0, 1.95],
      [2.12, -0.75],
      [1.84, -1.67],
    ],
    fantasy: [
      [0.94, 1.51],
      [-2.27, 1.32],
      [2.32, -2.61],
    ],
    neon: [
      [-1.27, 1.42],
      [1.32, 2.94],
      [4.12, -0.53],
    ],
    magma: [
      [1.12, 1.6],
      [-1.24, 2.14],
      [-3.72, -1.47],
    ],
  }[id];
  const vistas = desired.map(([x, y], i) => {
    let n = at(x, y);
    for (let k = 1; !free(n) && k < 160; k++)
      n = at(x + 0.18 * Math.sqrt(k) * cos(k * 2.4), y + 0.18 * Math.sqrt(k) * sin(k * 2.4));
    if (!free(n)) n = at(0, 0);
    const aim = {
      amber: [
        [3.9, 0.65],
        [-4.8, 2.14],
        [0.34, 7.63],
      ],
      ocean: [
        [-1.21, 5.2],
        [3, 3.39],
        [3.74, -4.75],
      ],
      aurora: [
        [-1.6, 4.14],
        [2.68, 6.6],
        [-4.37, 4.8],
      ],
      magma: [
        [3.74, 2.4],
        [-1.25, 6.42],
        [-3.1, 1.61],
      ],
      neon: [
        [-3.3, 2],
        [0.24, 7.6],
        [5.58, 2.79],
      ],
      fantasy: [
        [1.72, 3.8],
        [-4.2, 2.57],
        [3.57, 1.1],
      ],
      home: [
        [-3, 2.3],
        [0.7, 7.4],
        [4.12, 2.12],
      ],
    }[id][i];
    return { name: bio.places[i], n, target: at(...aim), pitch: i === 0 ? 0.81 : 0.682 };
  });
  return { id, bio, palette, sample, blocked, landmarks, plants, crumbs, obstacles, vistas };
}

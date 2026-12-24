import { coatTerrain } from './surface.js';
import { landLight, lightBatches } from './weather.js';
import { plot, ornament } from './plots.js';
import { paintHouse } from './identity.js';
import { spatialView } from './visibility.js';

import { tree, meadowDetails } from './orchard.js';
import { stone } from './paint.js';
import { causeway, lighting, square, lamp, furniture } from './square.js';
import * as T from 'three';
import {
  PI,
  tau,
  v,
  north,
  front,
  R,
  dir,
  arc,
  random as rnd,
  ground,
  group,
  mesh,
  bake,
  ball,
} from './shapes.js';
import { model } from './buildings.js';

import { land, trails, turf, onTrail } from './hills.js';
import { anchors, at, height, chart, bank, deck } from './terrain.js';
import { waters, waterMat } from './water.js';
import { crossing } from './crossing.js';
import { crags, understory } from './groves.js';
export { turf, waterMat };
export const places = anchors.map((n, id) => ({
  id,
  n,
  door: arc(n, front, 3.06 / (R * n.angleTo(front))),
}));
function surface(p, material, f, n, m) {
  const coords = [],
    uvs = [],
    faces = [];
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const [a, h = 0] = f(i / n, j / m),
        r = R + height(a) + h;
      coords.push(a.x * r, a.y * r, a.z * r);
      uvs.push(i / n, (j / m) * (m === 40 ? 6 : 1));
      if (i < n && j < m) {
        let k = j * (n + 1) + i;
        faces.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  g.setIndex(faces);
  g.computeVertexNormals();
  const o = mesh(p, g, material);
  o.castShadow = false;
  return o;
}
function ribbon(p, clr, path, width, h, edge = 0.0, segments = 40) {
  function at(t) {
    let n = path(t),
      v0 = path(Math.min(1, t + 0.002))
        .sub(path(Math.max(0, t - 0.002)))
        .normalize(),
      side = n.clone().cross(v0).normalize();
    return { n, side };
  }
  surface(
    p,
    clr,
    (u, t) => {
      const { n, side } = at(t);
      return [n.addScaledVector(side, (edge + (u - 0.5) * width) / R).normalize(), h];
    },
    3,
    segments,
  );
}
function patch(p) {
  for (let i = 0; i < 5; i++) {
    let a = i * 0.47 - 0.94,
      b = 0.08 + rnd() * 0.1;
    let m = ball(
      p,
      i % 2 ? '#41a64d' : '#80be33',
      Math.sin(a) * 0.1,
      b * 0.34,
      rnd() * 0.07,
      0.04,
      b,
      0.027,
      5,
    );
    m.rotation.z = -a;
  }
}
function floatShade(world) {
  const tex = new Uint8Array(64 * 64 * 4);
  for (let i = 0; i < 64; i++)
    for (let j = 0; j < 64; j++) {
      const t = Math.max(0, 1 - Math.hypot(i - 31.5, j - 31.5) / 31.5);
      tex.set([255, 255, 255, Math.round(230 * (t * t * (3 - 2 * t)))], 4 * (i * 64 + j));
    }
  const m = new T.DataTexture(tex, 64, 64);
  m.needsUpdate = true;
  m.magFilter = T.LinearFilter;
  const material = new T.MeshBasicMaterial({
    color: '#294b4d',
    transparent: true,
    opacity: 0.48,
    map: m,
    depthWrite: false,
    side: T.DoubleSide,
  });
  let coords = [],
    uv = [],
    idx = [];
  function under(n, w, h = w, lift = 0.016) {
    let x = dir(n, Math.abs(n.y) > 0.96 ? front : north),
      y = n.clone().cross(x),
      s = w > 1 ? 10 : 4;
    for (let i = 0; i <= s; i++)
      for (let j = 0; j <= s; j++) {
        let k = coords.length / 3,
          m = n
            .clone()
            .addScaledVector(x, (w * ((i * 2) / s - 1)) / R)
            .addScaledVector(y, (h * ((j * 2) / s - 1)) / R)
            .normalize();
        m.setLength(R + height(m) + lift);
        coords.push(...m.toArray());
        uv.push(i / s, j / s);
        if (i < s && j < s) idx.push(k, k + 1, k + s + 1, k + 1, k + s + 2, k + s + 1);
      }
  }
  function submit() {
    let g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    world.add(new T.Mesh(g, material));
  }
  return { under, submit };
}
export function makeWorld(world, orientation = world) {
  const terrain = land(world);
  const fixed = group(world),
    garden = group(world),
    trees = group(world),
    paths = [],
    shadow = floatShade(world),
    obstacles = [],
    sites = [],
    lots = [],
    lamps = [];
  for (let item of places) {
    const n = item.n;
    const s = ground(world, n);
    sites.push(s);
    s.userData.site = item.id;

    const plan = group();
    if (item.id) plot(plan, item.id);
    const solid = { n, size: 1.885 };
    obstacles.push(solid);
    const shade = group(world);
    const footprint = floatShade(shade);
    footprint.under(n, 2.63, 2.63, 0.042);
    footprint.submit();
    const reward = ornament(group(), item.id);
    lots.push({ plan, reward, solid, shade, level: -1 });
    const side = n.clone().cross(front).normalize();
    const path = (t) =>
      arc(front, n, t)
        .addScaledVector(side, 0.026 * Math.sin(t * PI * 2) * (item.id % 2 === 0 ? 1 : -1))
        .normalize();
    paths.push(path);
    ribbon(fixed, stone('#c18954'), path, 1.117, 0.018);
    ribbon(fixed, stone('#ffda94'), path, 1.036, 0.032);
    causeway(garden, path);
    for (let sign of [-1, 1]) {
      const at = item.door
        .clone()
        .addScaledVector(side, 0.076 * sign)
        .normalize();
      const size = item.id === 0 ? 0.97 : 0.764;
      lamp(ground(garden, at, n, 0.011), size);
      lamps.push([at, size]);
      shadow.under(at, 0.34);
      obstacles.push({ n: at, size: 0.111 });
    }
  }
  square(garden);
  furniture(garden, shadow, obstacles);

  const boulder = crags(garden, shadow, obstacles);
  const water = waters(world, garden, boulder);
  const bridge = crossing(world, garden, shadow);
  trails(fixed);
  const trailDots = paths.flatMap((path) => Array.from({ length: 15 }, (_, j) => path(j / 15)));
  const portraitSpots = places.map((o) =>
    o.door.clone().multiplyScalar(Math.cos(0.151)).addScaledVector(dirToLeft(o), Math.sin(0.151)),
  );
  function dirToLeft(o) {
    return o.door.clone().cross(o.n).normalize();
  }
  const blocked = (n, w) =>
    portraitSpots.some((p) => n.distanceTo(p) * R < 0.685 + w) ||
    n.distanceTo(front) * R < 1.88 + w ||
    places.some((o) => o.n.distanceTo(n) * R < 1.8 + w) ||
    trailDots.some((t) => n.distanceTo(t) * R < 0.494 + w) ||
    onTrail(n, w) ||
    bank(...chart(n)) < w + 0.14 ||
    deck(...chart(n)) > -Infinity;
  function plant(n, scale, typ) {
    if (
      (n.z > 0.912 && n.y > 0 && Math.abs(n.x) < 0.12) ||
      blocked(n, 0.64 * scale) ||
      obstacles.some((a) => n.distanceTo(a.n) * R < a.size + 0.676 * scale)
    )
      return;
    tree(ground(trees, n, front, -0.057), typ, scale, true);
    shadow.under(n, 0.974 * scale);
    obstacles.push({ n, size: 0.332 * scale, tree: true });
  }
  const home = places[0].n,
    tangent = home.clone().cross(front).normalize(),
    toward = dir(home, front);
  for (const [x, z, height, species] of [
    [2.78, 0.41, 1.173, 1],
    [-2.839, 0.261, 1.24, 2],
    [3.58, -0.881, 0.89, 2],
    [-3.13, -1.23, 0.83, 1],
    [2.491, 2.088, 0.71, 3],
    [-2.83, 1.95, 0.744, 1],
    [2.011, -2.36, 0.986, 0],
    [-2.16, -2.29, 0.964, 0],
    [0.245, -3.15, 0.88, 1],
  ]) {
    plant(
      home
        .clone()
        .addScaledVector(tangent, x / R)
        .addScaledVector(toward, z / R)
        .normalize(),
      height,
      species,
    );
  }

  // Woodland drifts frame clear stretches of the trail.
  for (const [x, y, k, t] of [
    [-1.18, 11.44, 0.72, 0],
    [1.22, 11.29, 0.83, 0],
    [-1.75, 10.73, 0.63, 0],
    [1.73, 8.48, 0.69, 0],
    [-1.73, 7.99, 0.64, 2],
    [2.65, -9.41, 0.84, 4],
    [-3.02, -8.51, 0.91, 1],
    [-1.66, -10.51, 0.85, 0],
    [0.63, -10.56, 0.74, 2],
  ])
    plant(at(x, y), k, t);
  for (const [x, y, s, t] of [
    [-1.52, 10.75, 0.69, 0],
    [1.48, 10.88, 0.62, 0],
    [0.44, 11.44, 0.45, 2],
    [-2.27, -10.51, 0.94, 2],
    [-1.28, -10.96, 0.79, 0],
    [0.27, -10.89, 0.71, 1],
    [1.48, -10.79, 0.925, 4],
    [2.65, -9.6, 0.68, 0],
  ]) {
    const n = at(x, y);
    if (!obstacles.some((o) => o.n.distanceTo(n) * R < o.size + 0.26)) {
      tree(ground(trees, n, front, -0.054), t, s, true);
      obstacles.push({ n, size: 0.332 * s, tree: true });
      shadow.under(n, s);
    }
  }
  for (let i = 0; i < 17; i++) {
    const x = -4.53 + i * 0.565;
    plant(at(x, -12.1 - 0.63 * Math.cos(x * 1.7)), 0.69 + 0.38 * rnd(), [0, 1, 2, 4, 0][i % 5]);
  }
  for (const [angle, distance, count, types] of [
    [2.91, 10.1, 21, [1, 1, 2, 4]],
    [2.92, 13.43, 24, [1, 2, 2, 3]],
    [3.58, 11.63, 16, [1, 3, 4]],
    [2.31, 11.83, 13, [1, 2, 0]],
    [0.61, 10.73, 23, [0, 0, 2]],
    [0.61, 14, 26, [0, 0, 0, 2]],
    [-0.18, 12.41, 23, [1, 4, 1]],
    [4.12, 12.51, 12, [2, 0]],
    [1.73, 15.01, 17, [0, 1]],
    [5.41, 12.49, 18, [1, 3, 4]],
    [-1.85, 17.74, 16, [0, 2, 0]],
    [1.91, 21.5, 23, [4, 1, 4]],
    [0.05, 22.86, 22, [1, 1, 3]],
    [3.3, 25.9, 24, [0, 2, 0]],
    [4.34, 26.26, 21, [1, 3, 3]],
    [5.84, 27.12, 12, [0, 1]],
  ]) {
    for (let i = 0; i < count; i++) {
      const a = angle + (rnd() - 0.5) * 0.8,
        d = (distance + (rnd() - 0.5) * 5.5) / R;
      const n = v(Math.cos(a) * Math.sin(d), Math.sin(a) * Math.sin(d), Math.cos(d));
      plant(n, 0.565 + 0.727 * rnd(), types[i % types.length]);
    }
  }
  for (let j = 0; j < 90; j++) {
    const n = v(rnd() - 0.5, rnd() - 0.5, rnd() - 0.6).normalize();
    if (n.z < 0.74 || Math.abs(n.x) > 0.21) plant(n, 0.39 + 0.51 * rnd(), [0, 1, 2, 1, 0, 3][j % 6]);
  }
  for (let j = 0; j < 628; j++) {
    let n = v(rnd() - 0.5, rnd() - 0.5, rnd() - 0.378).normalize();
    if (blocked(n, 0.078)) continue;
    const d = ground(garden, n);
    if (j % 8 === 0) {
      const b = 0.148 + rnd() * 0.28;
      for (let i = 0; i < 3; i++)
        ball(
          d,
          ['#23965b', '#48b94a', '#9cd937'][i],
          (i - 1) * b * 0.751,
          0.025,
          0,
          b * 0.851,
          b * (i === 1 ? 1.02 : 0.656),
          b * 0.761,
          7,
        );
      shadow.under(n, b * 2);
    } else if (j % 6 === 0) {
      let size = 0.086 + rnd() * 0.141;
      ball(d, j % 4 ? '#b4beb2' : '#eee1c6', 0, 0.021, 0, size * 1.308, size * 0.909, size, 6);
    } else if (j % 3 === 0) {
      let c = ['#fffcec', '#fff7a4', '#ff8290', '#ffd04c', '#fca2d7'][j % 5];
      for (let i = 0; i < 3; i++) {
        let x = rnd() * 0.361 - 0.18,
          z = rnd() * 0.32 - 0.16;
        ball(d, c, x, 0.099, z, 0.09, 0.064, 0.092, 6);
        ball(d, '#ffb224', x, 0.152, z, 0.044, 0.032, 0.044, 5);
      }
    } else if (j % 2) patch(d);
  }
  meadowDetails(world, paths, blocked, shadow, places, garden);
  const insects = understory(world, garden, blocked, shadow, obstacles);
  bake(fixed);
  fixed.children.forEach((o) => (o.castShadow = false));
  trees.name = 'grove';
  lightBatches(trees, true);
  bake(garden);
  lightBatches(garden);
  lightBatches(fixed);
  landLight(terrain.material);
  coatTerrain(terrain, 'home');
  shadow.submit();
  const effects = lighting(world, sites, lamps);
  // Roots, plans and awards outlive their buildings. Detach retired geometry
  // before releasing it, since Raycaster also tests hidden descendants.
  function develop(levels, profile) {
    let changed = false;
    lots.forEach((lot, i) => {
      const level = levels[i];
      if (lot.level !== level) {
        changed = true;
        lot.active?.removeFromParent();
        lot.model?.dispose();
        lot.level = level;
        lot.model = level ? model(i, level) : null;
        lot.structure = lot.model?.root;
        lot.active = lot.structure || lot.plan;
        sites[i].add(lot.active);
        lot.solid.size = level ? (level >= 4 ? 1.965 : 1.885) : 0.91;
        lot.shade.visible = !!level;
        effects.facade(i, !!level);
        if (!i) {
          lot.paint = paintHouse(lot.structure);
          lot.reward.position.y = [0, 3.54, 3.54, 4.76, 4.87, 5.55][level];
          effects.chimney(level >= 3 ? 1.02 : 0);
        }
      }
      lot.paint?.(profile);
      const show = level && (i ? !!(profile.decor & (1 << (i - 1))) : profile.done === 6);
      if (show && !lot.reward.parent) sites[i].add(lot.reward);
      if (!show) lot.reward.removeFromParent();
    });
    return changed;
  }
  const localMeshes = [...garden.children, ...trees.children, ...fixed.children, ...world.children];
  const selectVisible = spatialView(orientation, localMeshes, terrain, water.water);
  // Reuse the same geometry. Only copy colour attributes on the first visit,
  // then restore the exact original float values and release the backups at home.
  const greens = new Map();
  function foliage(theme) {
    if (!theme) {
      for (const [attribute, original] of greens) {
        attribute.array.set(original);
        attribute.needsUpdate = true;
      }
      greens.clear();
      return;
    }
    const frost = theme === 'aurora';
    for (const obj of [...trees.children, ...garden.children]) {
      const color = obj.geometry.attributes.color;
      if (!color) continue;
      if (!greens.has(color)) greens.set(color, color.array.slice());
      const orig = greens.get(color),
        dst = color.array;
      for (let j = 0; j < orig.length; j += 3) {
        const r = orig[j],
          g = orig[j + 1],
          b = orig[j + 2];
        if (g <= r * 1.12 || g <= b * 1.05) continue;
        if (theme === 'ocean' || theme === 'fantasy' || theme === 'neon' || theme === 'magma') {
          const coral = theme === 'magma',
            mint = theme === 'ocean',
            glow = theme === 'neon';
          dst[j] = mint ? r * 0.25 : glow ? g * 0.55 : g * 1.35;
          dst[j + 1] = mint ? g * 0.87 : glow ? g * 0.2 : coral ? g * 0.17 : g * 0.45;
          dst[j + 2] = mint ? g * 0.54 : coral ? g * 0.15 : g * 1.32;
          continue;
        }
        if (theme === 'lilac') {
          dst[j] = g * 0.68 + r * 0.21;
          dst[j + 1] = g * 0.39 + b * 0.31;
          dst[j + 2] = Math.min(1, g * 1.24 + 0.085);
          continue;
        }
        dst[j] = frost ? g * g * 0.74 + r * 0.21 : Math.min(1, g * 2.15 + 0.09);
        dst[j + 1] = frost ? g * 0.96 + b * 0.31 : g * g * 0.81 + r * 0.27;
        dst[j + 2] = frost ? Math.min(1, g * 1.42 + 0.18) : 0.016 + b * 0.31;
      }
      color.needsUpdate = true;
    }
  }
  return {
    sites,
    paths,
    lots,
    develop,
    foliage,
    blocked,
    obstacles,
    boat: bridge.boat,
    trees,
    effects,
    terrain,
    pickDeck: bridge.pickDeck,
    waterSurface: water.water,
    season(t, { dark, lamps }, camera, near) {
      for (const lot of lots) lot.model?.animate(t, lamps);
      selectVisible(camera);
      bridge.tick(t, lamps);
      water.tick(t, dark, camera);
      insects(t, dark, camera, near);
    },
  };
}

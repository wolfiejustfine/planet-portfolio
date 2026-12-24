import * as T from 'three';
import {
  PI,
  tau,
  v,
  north,
  front,
  R,
  unit,
  dir,
  arc,
  basis,
  random as rnd,
  ground,
  group,
  mesh,
  bake,
  box,
  ball,
  rod,
  cyl,
  hoop,
  star,
  special,
  glow,
} from './shapes.js';
import { models } from './buildings.js';
export const places = [
  [-0.372, 0.49],
  [0.355, 0.5],
  [0.639, 0.006],
  [0.394, -0.459],
  [-0.377, -0.462],
  [-0.652, 0.008],
].map(([x, y], id) => {
  const n = unit(x, y),
    door = arc(n, front, 3.06 / (R * n.angleTo(front)));
  return { id, n, door };
});
const spring = '#8bd858';
export const turf = special(
  new T.MeshStandardMaterial({ color: spring, vertexColors: true, roughness: 1 }),
  false,
);
export const waterMat = special(
  new T.MeshStandardMaterial({ color: '#3ed8ef', vertexColors: true, roughness: 0.5 }),
  false,
);
function surface(p, material, f, n, m, colors = false) {
  const coords = [],
    faces = [],
    cols = [],
    ns = [];
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const [a, h = 0, clr = 1] = f(i / n, j / m),
        r = R + h;
      coords.push(a.x * r, a.y * r, a.z * r);
      ns.push(a.x, a.y, a.z);
      if (colors) cols.push(clr, clr, clr);
      if (i < n && j < m) {
        let k = j * (n + 1) + i;
        faces.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(ns, 3));
  if (colors) g.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
  g.setIndex(faces);
  const o = mesh(p, g, material);
  o.castShadow = false;
  return o;
}
function grass(p) {
  let g = new T.SphereGeometry(R, 152, 112);
  const cols = [];
  for (let j = 0; j < g.attributes.position.count; j++) {
    const pos = v().fromBufferAttribute(g.attributes.position, j);
    const c =
      0.925 +
      0.046 * Math.sin(pos.x * 3 + pos.y * 1.6) +
      0.047 * Math.cos(pos.y * 2.7 + pos.z * 2) +
      rnd() * 0.035;
    cols.push(c * 1.008, c, c * 0.85);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
  mesh(p, g, turf).castShadow = false;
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
function pond(p, n, rx, ry, decor) {
  const e = dir(n, v(1, 0, 0)),
    f = n.clone().cross(e);
  function point(x, y) {
    return n
      .clone()
      .addScaledVector(e, x / R)
      .addScaledVector(f, y / R)
      .normalize();
  }
  for (let [scale, clr, height] of [
    [1.14, '#efe29a', 0.023],
    [1.065, '#8de7cf', 0.04],
    [1, waterMat, 0.061],
  ]) {
    surface(
      p,
      clr,
      (u, t) => {
        let a = u * tau,
          size = t * (1 + 0.082 * Math.cos(a * 3 + 1) + 0.092 * Math.sin(a * 4 - 0.3)) * scale;
        return [point(rx * size * Math.cos(a), ry * size * Math.sin(a)), height, 0.889 + t * 0.311];
      },
      74,
      14,
      clr === waterMat,
    );
  }
  for (let i = 0; i < 22; i++) {
    const x = (rnd() - 0.5) * rx * 1.52,
      y = (rnd() - 0.5) * ry * 1.22;
    const a = ground(decor, point(x, y), n, 0.074);
    a.quaternion.copy(basis(point(x, y), dir(point(x, y), f).negate()));
    ball(a, i % 3 ? '#aeffff' : '#66e6ed', 0, 0, 0, rnd() * 0.205 + 0.049, 0.011, 0.029, 7);
  }
  for (let i = 0; i < 6; i++) {
    const a = ground(decor, point(rx * 0.55 + rnd() * 0.48 - 0.27, ry * (rnd() - 0.5)), n, 0.064);
    cyl(a, '#3ac395', 0, 0.01, 0, 0.148, 0.148, 0.018, 10);
    if (i % 2) ball(a, '#ffe7f9', 0, 0.063, 0, 0.072, 0.077, 0.079, 7);
  }
}
function tree(p, typ, scale) {
  const trunk = '#9b5938';
  p.scale.setScalar(scale);
  cyl(p, trunk, 0, 0.439, 0, 0.083, 0.157, 0.948, 8);
  if (typ === 0) {
    for (let i = 0; i < 3; i++) {
      const r = 0.64 - i * 0.096;
      cyl(p, ['#16805d', '#20ac7c', '#6ed277'][i], 0, 0.95 + i * 0.395, 0, 0.034, r, 0.948, 9);
      cyl(p, '#1c9260', 0, 0.459 + i * 0.395, 0, r, r * 0.79, 0.083, 9);
    }
  } else {
    const c =
      typ === 1
        ? ['#45ae45', '#71ca43', '#a9e649']
        : typ === 2
          ? ['#0b9882', '#32c38f', '#7ace56']
          : typ === 3
            ? ['#f37762', '#ff9860', '#ffd26a']
            : ['#ed79ae', '#ffa2cd', '#ffc5d4'];
    ball(p, c[0], 0, 1.016, 0, 0.611, 0.661, 0.636, 9);
    ball(p, c[1], -0.238, 1.278, 0.121, 0.537, 0.582, 0.547, 9);
    ball(p, c[1], 0.332, 1.19, 0.053, 0.488, 0.52, 0.52, 9);
    ball(p, c[2], 0.109, 1.517, -0.146, 0.57, 0.53, 0.578, 9);
  }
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
            .setLength(R + lift);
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
export function makeWorld(world) {
  grass(world);
  const fixed = group(world),
    garden = group(world),
    trees = group(world),
    paths = [],
    shadow = floatShade(world),
    obstacles = [],
    sites = [];
  for (let item of places) {
    const n = item.n;
    const s = ground(world, n);
    models[item.id](s);
    bake(s);
    sites.push(s);
    obstacles.push({ n, size: 1.885 });
    shadow.under(n, 2.63, 2.63, 0.042);
    const side = n.clone().cross(front).normalize();
    const path = (t) =>
      arc(front, n, t)
        .addScaledVector(side, 0.026 * Math.sin(t * PI * 2) * (item.id % 2 === 0 ? 1 : -1))
        .normalize();
    paths.push(path);
    ribbon(fixed, '#dfba73', path, 0.967, 0.018);
    ribbon(fixed, '#ffe19a', path, 0.849, 0.032);
    for (let i = 0; i < 6; i++) {
      let j = (i + 1.6) / 10;
      const a = ground(garden, path(j), n, 0.049);
      box(
        a,
        i % 2 ? '#ffebc1' : '#fff1c9',
        0,
        0,
        0,
        0.55 + rnd() * 0.16,
        0.033,
        0.272 + rnd() * 0.116,
        0.016,
      ).rotation.y = (rnd() - 0.5) * 0.381;
    }
    for (let sign of [-1, 1]) {
      const at = item.door
          .clone()
          .addScaledVector(side, 0.065 * sign)
          .normalize(),
        d = ground(garden, at, n, 0.03);
      cyl(d, '#645a65', 0, 0.263, 0, 0.041, 0.067, 0.57, 9);
      cyl(d, '#465075', 0, 0.498, 0, 0.145, 0.081, 0.089, 10);
      ball(d, glow, 0, 0.643, 0, 0.155, 0.171, 0.155, 10);
    }
  }
  const plaza = ground(garden, front, front);
  for (let [r, c, h] of [
    [1.79, '#c7a375', 0],
    [1.73, '#ffe4b2', 0.027],
    [1.355, '#f3bf77', 0.05],
    [1.23, '#ffe9b2', 0.071],
    [0.89, '#efab52', 0.088],
  ]) {
    cyl(plaza, c, 0, h - 0.091, 0, r, r, 0.18, 60);
  }
  for (let i = 0; i < 16; i++) {
    let a = (tau * i) / 16;
    let w = group(plaza, Math.cos(a) * 1.524, 0.027, Math.sin(a) * 1.524);
    w.rotation.y = -a;
    box(w, '#d6a772', 0, 0, 0, 0.316, 0.012, 0.024);
  }
  let s = star(plaza, '#fff6b8', 0, 0.092, 0, 0.765);
  s.rotation.x = -PI / 2;
  let lake = unit(0.016, -0.674);
  pond(fixed, lake, 2.1, 1.498, garden);
  const dock = ground(garden, unit(-0.098, -0.576), lake, 0.109);
  for (let j = 0; j < 7; j++)
    box(dock, j % 2 ? '#c98646' : '#e69b5a', 0, 0.026, j * 0.22, 0.77, 0.092, 0.211, 0.024);
  for (let k of [-1, 1])
    for (let t of [0, 1.28]) cyl(dock, '#774732', 0.375 * k, 0.039, t, 0.068, 0.064, 0.26, 9);
  const boat = ground(world, unit(0.079, -0.653), front, 0.103);
  boat.rotateY(0.32);
  ball(boat, '#ef5744', 0, 0.037, 0, 0.412, 0.162, 0.187);
  rod(boat, '#8c5646', [0, 0.12, 0], [0, 0.887, 0], 0.024);
  const a = group(boat);
  a.rotation.x = 0.14;
  for (let j of [-1, 1]) {
    const sail = cyl(a, j === 1 ? '#fff7dd' : '#fdb731', j * 0.139, 0.46, 0, 0.012, 0.205, 0.593, 3);
    sail.scale.z *= 0.27;
    sail.rotation.z = j * 0.297;
  }
  bake(boat);
  const lake2 = v(0.323, 0.028, -0.949).normalize();
  pond(fixed, lake2, 3.1, 2.39, garden);
  const trailDots = paths.flatMap((path) => Array.from({ length: 15 }, (_, j) => path(j / 15)));
  const portraitSpots = places.map((o) =>
    o.door.clone().multiplyScalar(Math.cos(0.112)).addScaledVector(dirToLeft(o), Math.sin(0.112)),
  );
  function dirToLeft(o) {
    return o.door.clone().cross(o.n).normalize();
  }
  const blocked = (n, w) =>
    portraitSpots.some((p) => n.distanceTo(p) * R < 0.685 + w) ||
    n.distanceTo(front) * R < 1.78 + w ||
    places.some((o) => o.n.distanceTo(n) * R < 1.8 + w) ||
    trailDots.some((t) => n.distanceTo(t) * R < 0.494 + w) ||
    ((n.x - lake.x) ** 2 / 0.057 + (n.y - lake.y) ** 2 / 0.026 < 1.24 && n.z > 0) ||
    n.distanceTo(lake2) < 0.33;
  function plant(n, scale, typ) {
    if (blocked(n, 0.528 * scale) || obstacles.some((a) => n.distanceTo(a.n) * R < a.size + 0.676 * scale))
      return;
    tree(ground(trees, n), typ, scale);
    shadow.under(n, 0.974 * scale);
    obstacles.push({ n, size: 0.332 * scale, tree: true });
  }
  for (let j = 0; j < 99; j++) {
    let u = ((j + rnd() * 0.85) / 99) * tau,
      r = 0.86 + rnd() * 0.175;
    plant(
      v(Math.cos(u) * r, Math.sin(u) * r, 0.015 + rnd() * 0.466).normalize(),
      0.59 + rnd() * 0.347,
      [1, 0, 1, 2, 3, 0, 1, 2, 0, 4][j % 10],
    );
  }
  for (let j = 0; j < 300; j++) {
    const n = v(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize();
    plant(n, (n.z > 0.54 ? 0.38 : 0.66) + rnd() * 0.41, [1, 0, 1, 2, 3, 0, 1, 2, 0, 4][j % 10]);
  }
  for (let j = 0; j < 1250; j++) {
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
    } else patch(d);
  }
  bake(fixed);
  fixed.children.forEach((o) => (o.castShadow = false));
  bake(trees);
  bake(garden);
  shadow.submit();
  return { sites, obstacles, boat, trees };
}

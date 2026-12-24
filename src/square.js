import { eveningLights } from './signs.js';
import * as T from 'three';
import {
  PI,
  tau,
  unit,
  front,
  mesh,
  group,
  ground,
  box,
  cyl,
  rod,
  hoop,
  star,
  glow,
  ball,
  solid,
} from './shapes.js';
import { dice, cedar, post, stone, softMap, glass, clock } from './paint.js';
import lampBytes from './lantern.glb';

const brass = '#ffb337',
  iron = '#27425b',
  r = dice(187);
const pick = (colors) => colors[Math.floor(colors.length * r())];
// Bob outputs this closed, untransformed mesh in Y-up coordinates.
// Unpack the three standard geometry streams once, without an async asset fetch.
export function bobLamp(lampBytes, palette = [iron, brass, glow]) {
  const view = new DataView(lampBytes.buffer, lampBytes.byteOffset, lampBytes.byteLength);
  const end = 20 + view.getUint32(12, true);
  const desc = JSON.parse(new TextDecoder().decode(lampBytes.subarray(20, end)));
  function read(id) {
    const a = desc.accessors[id],
      b = desc.bufferViews[a.bufferView];
    const C = { 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[a.componentType];
    const size = a.type === 'VEC3' ? 3 : 1;
    return new T.BufferAttribute(
      new C(
        lampBytes.buffer,
        lampBytes.byteOffset + end + 8 + (b.byteOffset || 0) + (a.byteOffset || 0),
        a.count * size,
      ),
      size,
    );
  }
  return desc.meshes.map((m) => {
    const g = new T.BufferGeometry(),
      p = m.primitives[0];
    g.setAttribute('position', read(p.attributes.POSITION));
    g.setAttribute('normal', read(p.attributes.NORMAL));
    g.setIndex(read(p.indices));
    return [g, palette[p.material]];
  });
}
const lantern = bobLamp(lampBytes);
export function lamp(p, size = 1) {
  p.scale.setScalar(size);
  for (const [g, m] of lantern) mesh(p, g, m);
  for (let i = 0; i < 6; i++) {
    const a = (tau * i) / 6,
      x = Math.cos(a),
      z = Math.sin(a);
    rod(p, iron, [0.105 * x, 0.782, 0.105 * z], [0.148 * x, 1.05, 0.148 * z], 0.011, 5);
  }
  ball(p, brass, 0, 1.28, 0, 0.043, 0.05, 0.043, 7);
}
// Concentric courses of individual masonry blocks. The inset follows the crown of the plaza.
export function square(parent) {
  const p = ground(parent, front, front);
  cyl(p, '#9b6150', 0, -0.099, 0, 1.84, 1.81, 0.232, 76);
  cyl(p, '#d3a376', 0, -0.04, 0, 1.805, 1.84, 0.123, 76);
  for (const [inner, outer, count, top, colors] of [
    [0.936, 1.175, 24, 0.096, ['#f19762', '#ffaf70', '#e48258', '#ffbf82']],
    [1.18, 1.445, 28, 0.081, ['#e38660', '#f89160', '#f6a069', '#ffb374']],
    [1.45, 1.595, 44, 0.069, ['#ffd991', '#ffe4b2', '#ffbd7d']],
    [1.598, 1.83, 37, 0.055, ['#eeae76', '#f3bf85', '#f8ca93', '#ffe0ac']],
  ]) {
    for (let j = 0; j < count; j++) {
      const a = (tau * (j + count * 0.015)) / count,
        half = PI / count - 0.008;
      const points = [
        [-inner * Math.sin(half), inner * Math.cos(half)],
        [0, inner],
        [inner * Math.sin(half), inner * Math.cos(half)],
        [outer * Math.sin(half), outer * Math.cos(half)],
        [0, outer],
        [-outer * Math.sin(half), outer * Math.cos(half)],
      ];
      let tile = solid(p, stone(pick(colors)), points, 0.049, 0.006);
      tile.rotation.order = 'YXZ';
      tile.rotation.x = -PI / 2;
      tile.rotation.y = a;
      tile.position.y = top - 0.054 + r() * 0.006;
    }
  }
  cyl(p, '#954932', 0, 0.055, 0, 0.942, 0.951, 0.083, 64);
  cyl(p, brass, 0, 0.094, 0, 0.916, 0.927, 0.027, 64);
  cyl(p, '#187e89', 0, 0.105, 0, 0.836, 0.848, 0.019, 64);
  hoop(p, '#fff1c7', 0, 0.113, 0, 0.77, 0.012, 56).rotation.x = PI / 2;
  for (let j = 0; j < 10; j++) {
    const a = (tau * (j + 0.5)) / 10;
    let b = group(p, Math.sin(a) * 0.644, 0.116, -Math.cos(a) * 0.644);
    b.rotation.y = -a;
    if (j % 2 === 0) box(b, '#ffe58f', 0, 0, 0, 0.069, 0.009, 0.069).rotation.y = PI / 4;
  }
  star(p, '#ffb32c', 0, 0.102, 0, 0.692).rotation.x = -PI / 2;
  star(p, '#fff3ac', 0, 0.134, 0, 0.589).rotation.x = -PI / 2;
}
export function causeway(parent, path) {
  const clay = ['#ddb181', '#ffe0a2', '#f4bd86', '#efab74', '#f5c99a'];
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 15; i++) {
      const t = 0.28 + i * 0.029,
        n = path(t),
        f = path(t + 0.01),
        side = n.clone().cross(f).normalize();
      const shift = sign * (0.053 + r() * 0.004);
      n.addScaledVector(side, shift).normalize();
      const a = ground(
        parent,
        n,
        path(t + 0.015)
          .addScaledVector(side, shift)
          .normalize(),
        0.015,
      );
      box(
        a,
        stone(pick(clay)),
        0,
        0,
        0,
        0.113 + r() * 0.063,
        0.092 + r() * 0.04,
        0.158 + r() * 0.043,
        0.029,
      ).rotation.y = (r() - 0.5) * 0.24;
    }
  }
  for (let i = 0; i < 8; i++) {
    const t = 0.298 + i * 0.0576,
      n = path(t),
      a = ground(parent, n, path(t + 0.02), 0.044);
    a.rotateY((r() - 0.5) * 0.22);
    const shift = r() * 0.22 - 0.11;
    for (let s of [-1, 1]) {
      const w = 0.41 - s * shift;
      box(
        a,
        stone(pick(['#ffedc9', '#fbd89b', '#fff1d2', '#ffe5b9'])),
        s * (w * 0.5 + 0.013) + shift,
        0,
        0,
        w,
        0.065,
        0.285 + r() * 0.065,
        0.029,
      ).rotation.y = (r() - 0.5) * 0.095;
    }
  }
}
function bench(p) {
  for (const s of [-1, 1]) {
    const x = 0.467 * s;
    for (const z of [-1, 1]) {
      rod(p, iron, [x, -0.06, z * 0.197], [x, 0.303, z * 0.142], 0.036);
      rod(p, iron, [x, 0.285, z * 0.143], [x, 0.473, z * 0.13], 0.023);
    }
    box(p, iron, x, 0.274, 0, 0.08, 0.063, 0.473, 0.016);
    box(p, iron, x, 0.468, 0, 0.085, 0.064, 0.412, 0.023);
    rod(p, iron, [x, 0.26, -0.168], [x, 0.709, -0.262], 0.03);
  }
  for (let j = 0; j < 3; j++)
    box(p, cedar(j % 2 ? '#de8140' : '#faa955'), 0, 0.322, (j - 1) * 0.142, 1.177, 0.06, 0.134, 0.021);
  for (let j = 0; j < 2; j++) {
    const y = 0.516 + 0.153 * j,
      z = -0.19 - j * 0.028;
    box(p, cedar(j ? '#ffb35a' : '#e98b43'), 0, y, z, 1.21, 0.145, 0.076, 0.02).rotation.x = -0.19;
    for (let s of [-1, 1]) ball(p, brass, s * 0.47, y, z + 0.04, 0.023);
  }
}
function guide(p) {
  cyl(p, post('#935237'), 0, 0.47, 0, 0.052, 0.09, 1.12, 8);
  cyl(p, brass, 0, 1.04, 0, 0.098, 0.092, 0.057, 8);
  ball(p, brass, 0, 1.11, 0, 0.089);
  for (const s of [-1, 1]) {
    let a = group(p, s * 0.075, 0.728 - s * 0.129, 0.072);
    a.rotation.z = 0.09 * s;
    let marker = solid(
      a,
      cedar(s < 0 ? '#f68e3e' : '#8472ee'),
      [
        [-0.309, -0.09],
        [0.267, -0.09],
        [0.396, 0],
        [0.267, 0.09],
        [-0.309, 0.09],
      ],
      0.069,
      0.016,
    );
    if (s === -1) marker.rotation.z = PI;
    box(a, '#fff6dd', s * 0.06, 0, 0.086, 0.326, 0.032, 0.018);
    for (const k of [-1, 1])
      box(a, '#fff6dd', s * 0.205, k * 0.032, 0.086, 0.107, 0.035, 0.021).rotation.z = -s * k * 0.64;
  }
}
export function furniture(garden, shadow, obstacles) {
  for (const [x, y, func, size] of [
    [-0.216, 0.103, bench, 0.452],
    [0.066, 0.216, guide, 0.167],
    [0.223, -0.102, bench, 0.449],
  ]) {
    const n = unit(x, y),
      g = ground(garden, n);
    if (func === guide) g.rotateY(0.385);
    func(g);
    shadow.under(n, size * 1.63);
    obstacles.push({ n, size });
  }
}
export function lighting(world, sites, lamps) {
  const soft = softMap();
  const haze = new T.SpriteMaterial({
    map: soft,
    color: '#ffca50',
    transparent: true,
    opacity: 0.61,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const spill = new T.MeshBasicMaterial({
    map: soft,
    color: '#ffbd56',
    blending: T.AdditiveBlending,
    transparent: true,
    opacity: 0.77,
    depthWrite: false,
  });
  const groupLights = group(world);
  const pool = new T.PlaneGeometry(1.95, 1.95, 8, 8);
  const pos = pool.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, -(pos.getX(i) ** 2 + pos.getY(i) ** 2) / 20);
  function halo(p, x, y, z, size) {
    const o = new T.Sprite(haze);
    o.position.set(x, y, z);
    o.scale.setScalar(size);
    p.add(o);
  }
  for (const [n, size] of lamps) {
    const p = ground(groupLights, n);
    halo(p, 0, 0.91 * size, 0, 0.89 * size);
    const spot = new T.Mesh(pool, spill);
    spot.position.y = 0.097;
    spot.rotation.x = -PI / 2;
    p.add(spot);
  }
  // The emissive panels and the porch use soft pools of light, without extra point lights.
  const colours = ['#fa73d3', '#85ffec', '#ffb347', '#f673c8', '#ffbf53'];
  const facades = [], blooms = [];
  for (let i = 1; i < sites.length; i++) {
    const site = sites[i],
      lanterns = group(groupLights);
    facades[i] = lanterns;
    lanterns.position.copy(site.position);
    lanterns.quaternion.copy(site.quaternion);
    const mat = haze.clone();
    mat.color.set(colours[i - 1]);
    mat.opacity = 0.293;
    blooms.push(mat);
    const distance = i === 2 ? 1.713 : i === 3 ? 1.719 : 1.481;
    for (const s of [-1, 1]) {
      const light = new T.Sprite(mat);
      light.position.set(s * 0.875, 1.68, distance);
      light.scale.set(1.025, 0.645, 1);
      lanterns.add(light);
    }
    const down = new T.Mesh(pool, spill);
    down.position.set(0, 0.247, 1.51);
    down.scale.set(0.891, 0.681, 1);
    down.rotation.x = -PI / 2;
    lanterns.add(down);
  }
  const house = group(groupLights);
  house.position.copy(sites[0].position);
  house.quaternion.copy(sites[0].quaternion);
  const porch = new T.PointLight('#ff9e38', 0, 3.8, 1.65);
  porch.position.set(0.03, 1.31, 1.765);
  house.add(porch);
  for (const s of [-1, 1]) halo(house, s * 0.873, 1.03, 1.16, 1.23);
  halo(house, 0, 2.14, 1.109, 1.13);
  const smoke = group(world);
  smoke.position.copy(house.position);
  smoke.quaternion.copy(house.quaternion);
  const puffs = Array.from({ length: 5 }, () => {
    const b = new T.Sprite(
      new T.SpriteMaterial({ map: soft, transparent: true, depthWrite: false, opacity: 0.6 }),
    );
    smoke.add(b);
    return b;
  });
  const sunsetGlass=new T.Color('#ffad38');
  let night = 0, chimneyHeight = 0;
  groupLights.visible = false;
  return {
    chimney(y) { chimneyHeight = y; },
    facade(i, show) { if (i) facades[i].visible = show; },
    night(v) {
      night = v;
      groupLights.visible = v > .001;
      haze.opacity = .61 * v;
      spill.opacity = .77 * v;
      for(const mat of blooms) mat.opacity = .293 * v;
      eveningLights(v);
      porch.intensity = 1.87 * v;
      glass.color.set('#4fc9e3').lerp(sunsetGlass,v);
      glass.emissiveIntensity = 1.45 * v;
    },
    tick(time, near, still) {
      clock.value = still ? 0 : time;
      smoke.visible = near && !still;
      if (!smoke.visible) return;
      puffs.forEach((s, i) => {
        const u = (i / 5 + time * 0.221) % 1;
        s.position.set(0.857 + u * u * 0.62 + 0.07 * Math.sin(u * 11 + time), 2.906 + chimneyHeight + 1.452 * u, -0.418);
        s.scale.setScalar(0.338 + 0.736 * u);
        s.material.opacity = (0.8 - 0.43 * night) * (1 - u) * Math.min(u * 10, 1);
      });
    },
  };
}

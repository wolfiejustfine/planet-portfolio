import { at, bank, loop, height } from './terrain.js';
import * as T from 'three';
import { PI, tau, v, R, dir, front, mesh, group, ground, cyl, rod, ball, special } from './shapes.js';
import { dice, post, stone, paint, breeze } from './paint.js';
const rand = dice(22467);
const colors = [
  ['#096558', '#168975', '#43b46c', '#87db69'],
  ['#247958', '#369b47', '#78c63b', '#b8e547'],
  ['#0f7168', '#159173', '#36bf74', '#84e56e'],
  ['#b84243', '#ee5741', '#fc8b41', '#ffd259'],
  ['#be4d7f', '#ef73a0', '#ff93b9', '#ffd0c2'],
];
function bouquet() {
  return paint(192, 192, (c, s) => {
    const random = dice(9713);
    // Keep the colour of the antialiased edge through the mip chain.
    c.fillStyle = 'rgba(236,245,221,.024)';
    c.fillRect(0, 0, s, s);
    for (let i = 0; i < 63; i++) {
      const a = 2.4 * i,
        r = Math.sqrt(1 - i / 64) * 70;
      const x = 96 + Math.cos(a) * r,
        y = 99 + Math.sin(a) * r;
      const length = 11 + random() * 15;
      c.save();
      c.translate(x, y);
      c.rotate(a + 1.6 + random() * 1.7 - 0.85);
      c.beginPath();
      c.moveTo(0, length * 0.74);
      c.bezierCurveTo(-length * 0.72, length * 0.25, -length * 0.63, -length * 0.5, 0, -length);
      c.bezierCurveTo(length * 0.69, -length * 0.48, length * 0.57, length * 0.4, 0, length * 0.74);
      const k = Math.round(175 + random() * 59 + i * 0.39);
      c.fillStyle = 'rgb(' + k + ',' + (k + 11) + ',' + (k - 4) + ')';
      c.fill();
      c.strokeStyle = '#4b654213';
      c.lineWidth = 1.2;
      c.stroke();
      c.beginPath();
      c.moveTo(0, length * 0.74);
      c.lineTo(0, -length);
      c.quadraticCurveTo(length, -length * 0.1, 0, length * 0.74);
      c.fillStyle = '#fffee947';
      c.fill();
      c.restore();
    }
  });
}
const leaves = special(
  breeze(
    new T.MeshLambertMaterial({ map: bouquet(), vertexColors: true, side: T.FrontSide, alphaTest: 0.76 }),
    0.022,
  ),
  false,
);
const leavesByColor = new Map();
const leafQuad = new T.PlaneGeometry(1, 1);
function crown(p, x, y, z, w, h, clr, detailed) {
  const a = group(p, x, y, z);
  ball(a, clr, 0, 0, 0, w, h, w, 7);
  if (!detailed) return;
  if (!leavesByColor.has(clr)) {
    const m = new T.MeshBasicMaterial({ color: new T.Color(clr).multiplyScalar(1.35) });
    m.userData.batch = leaves;
    leavesByColor.set(clr, m);
  }
  const shade = leavesByColor.get(clr);
  for (let i = 0; i < 16; i++) {
    const k = i * 2.39996,
      b = (i + 0.5) / 8 - 1,
      t = Math.sqrt(1 - b * b),
      n = v(Math.cos(k) * t, b, Math.sin(k) * t);
    const o = mesh(a, leafQuad, shade, n.x * w * 0.905, b * h * 0.91, n.z * w * 0.905);
    o.quaternion.setFromUnitVectors(front, n);
    o.rotateZ(k);
    o.rotateX(0.45 * (rand() - 0.5));
    o.scale.setScalar(w * (1.07 + rand() * 0.44));
  }
}
export function tree(p, typ, scale, detail) {
  const trunk = post('#9a4f2c'),
    c = colors[typ];
  p.scale.setScalar(scale);
  p.rotateY(rand() * tau);
  cyl(p, trunk, 0, 0.446, 0, 0.081, 0.15, 0.975, 8).rotation.z = 0.082;
  if (detail)
    for (let i = 0; i < 4; i++) {
      const k = i * 1.57;
      rod(p, trunk, [0, 0.314, 0], [0.252 * Math.cos(k), -0.019, 0.252 * Math.sin(k)], 0.055, 6);
    }
  if (typ === 0) {
    for (let j = 0; j < 3; j++) {
      const w = 0.612 - 0.107 * j;
      cyl(p, c[j + 1], 0, 0.978 + j * 0.385, 0, 0.017, w, 0.982, 9);
      cyl(p, c[j], 0, 0.447 + j * 0.385, 0, w, w * 0.69, 0.086, 9);
      if (detail)
        for (let k = 0; k < 8; k++) {
          const a = (k * tau) / 8 + j * 0.6;
          const b = group(
            p,
            Math.cos(a) * w * 0.78,
            0.6 + j * 0.385 + rand() * 0.17,
            Math.sin(a) * w * 0.78,
          );
          b.rotateY(-a);
          b.rotateZ(0.43);
          cyl(b, c[j + 1], 0, 0, 0, 0.022, w * 0.347, w * 0.84, 6);
        }
    }
    return;
  }
  if (detail) {
    for (const s of [-1, 1]) {
      rod(p, trunk, [-0.032, 0.481, 0], [s * 0.39, 0.954, 0.092], 0.066, 7);
      rod(p, trunk, [s * 0.267, 0.802, 0.06], [s * 0.31, 1.083, -0.165], 0.039, 6);
    }
  }
  crown(p, -0.043, 1.258, -0.126, 0.598, 0.57, c[1], detail);
  crown(p, -0.363, 1.211, 0.155, 0.453, 0.41, c[2], detail);
  crown(p, 0.373, 1.185, 0.144, 0.423, 0.389, c[2], detail);
  crown(p, 0.108, 1.589, -0.01, 0.547, 0.518, c[3], detail);
}
// Blade ribbons and flowers share two buffers, independently of the size of the garden.
export function meadowDetails(world, paths, blocked, shadow, places, garden) {
  const pos = [],
    uv = [],
    col = [],
    nor = [],
    tri = [];
  const r = dice(6512);
  function ribbon(n, side, lean, h, w, shade, offset) {
    const start = pos.length / 3,
      base = n
        .clone()
        .multiplyScalar(R + height(n) - 0.018)
        .addScaledVector(side, offset);
    const tip = base
      .clone()
      .addScaledVector(n, h)
      .addScaledVector(lean, h * 0.52);
    const mid = base
      .clone()
      .addScaledVector(n, h * 0.68)
      .addScaledVector(lean, h * 0.18);
    for (const [p, dx, k] of [
      [base, -w, 0],
      [base, w, 0],
      [mid, -w * 0.58, 0.64],
      [mid, w * 0.58, 0.64],
      [tip, 0, 1],
    ]) {
      const q = p.clone().addScaledVector(side, dx);
      pos.push(q.x, q.y, q.z);
      uv.push(dx > 0 ? 1 : 0, k);
      nor.push(n.x, n.y, n.z);
      const tint = 0.59 + 0.59 * k;
      col.push(shade.r * tint, shade.g * tint, shade.b * tint);
    }
    for (const i of [0, 1, 2, 1, 3, 2, 2, 3, 4]) tri.push(start + i);
  }
  function tuft(n, size, count) {
    const e = dir(n, Math.abs(n.y) > 0.9 ? front : v(0, 1, 0)),
      f = n.clone().cross(e);
    for (let j = 0; j < count; j++) {
      const a = r() * tau,
        side = e.clone().multiplyScalar(Math.cos(a)).addScaledVector(f, Math.sin(a));
      const lean = n.clone().cross(side);
      const shade = new T.Color(
        ['#88cf35', '#5da934', '#428a36', '#86b832', '#c3eb49'][Math.floor(r() * 5)],
      );
      ribbon(
        n,
        side,
        lean,
        size * (r() * 0.77 + 0.47),
        size * (0.07 + r() * 0.102),
        shade,
        (r() - 0.5) * size * 1.59,
      );
    }
  }
  for (const path of paths) {
    for (const s of [-1, 1]) {
      for (let j = 0; j < 42; j++) {
        const t = 0.291 + (j + r()) * 0.0104,
          n = path(t),
          side = n
            .clone()
            .cross(path(t + 0.01))
            .normalize();
        n.addScaledVector(side, s * (0.064 + 0.029 * r())).normalize();
        tuft(n, 0.06 + r() ** 2 * 0.105, 4 + Math.floor(r() * 4));
      }
    }
  }
  for (let j = 0; j < 1650; j++) {
    const n = v(r() - 0.5, r() - 0.5, r() + 0.18).normalize();
    if (blocked(n, 0.093)) continue;
    tuft(n, 0.091 + 0.107 * r(), 5);
  }
  // Groups of longer blades break up the trail edges and the cut banks.
  const wind = dice(931);
  for (let i = 0; i < 720; i++) {
    const n = loop(wind() * tau, (i % 2 ? 1 : -1) * (0.51 + wind() ** 2 * 0.78));
    tuft(n, 0.088 + wind() * 0.116, 4);
  }
  for (let i = 0; i < 1520; i++) {
    const x = (wind() - 0.5) * 6.46,
      y = i % 2 ? 7.2 + wind() * 4.25 : -10.98 + wind() * 5.76;
    const d = bank(x, y);
    if (d < 0.19 || d > 0.86 || (Math.abs(x + 0.78) < 0.69 && y < 0)) continue;
    tuft(at(x, y), 0.082 + wind() * 0.161, 4);
  }
  for (let i = 0; i < 925; i++) {
    const n = v(wind() - 0.5, wind() - 0.5, -wind() - 0.025).normalize();
    if (!blocked(n, 0.071)) tuft(n, 0.08 + 0.168 * wind(), 4);
  }
  const g = new T.BufferGeometry();
  for (let [key, data, size] of [
    ['position', pos, 3],
    ['normal', nor, 3],
    ['color', col, 3],
    ['uv', uv, 2],
  ])
    g.setAttribute(key, new T.Float32BufferAttribute(data, size));
  g.setIndex(tri);
  const m = breeze(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), 0.028);
  m.defines = { USE_UV: '' };
  mesh(world, g, m).castShadow = false;
  const n = places[0].n,
    side = n.clone().cross(front).normalize(),
    toward = dir(n, front);
  for (let s of [-1, 1]) {
    for (let j = 0; j < 10; j++) {
      const at = n
        .clone()
        .addScaledVector(side, s * (0.151 + r() * 0.105))
        .addScaledVector(toward, 0.106 + r() * 0.202)
        .normalize();
      if (blocked(at, 0.152)) continue;
      const p = ground(garden, at);
      for (let i = 0; i < 3; i++) {
        let w = 0.071 + r() * 0.146;
        const b = ball(
          p,
          stone(['#bea482', '#dac49a', '#bcb3a2'][i]),
          (i - 1) * 0.177,
          0.033,
          r() * 0.143,
          w,
          w * 0.8,
          w,
          6,
        );
        b.rotateZ(r() * PI);
        b.rotateX(r() * 0.6);
      }
      shadow.under(at, 0.605);
      tuft(at, 0.253, 17);
      // Bellflowers at the edges of the rock garden.
      for (let k = 0; k < 4; k++) {
        const b = group(p, (k - 1.5) * 0.117, 0.021, 0.212 + (k % 2) * 0.059);
        const h = 0.173 + ((j * 37 + k * 17) % 19) * 0.007;
        rod(b, '#438a3b', [0, 0, 0], [0, h, 0], 0.014, 5);
        const col = ['#ffe08a', '#fffce5', '#ff7e9c', '#be94fd'][(j + k) % 4];
        for (let f = 0; f < 5; f++) {
          const a = (tau * f) / 5;
          ball(
            b,
            col,
            0.038 * Math.cos(a),
            h + 0.032 * Math.sin(a),
            0.019 - 0.022 * Math.sin(a),
            0.034,
            0.035,
            0.034,
            5,
          );
        }
        ball(b, '#ffc540', 0, h + 0.016, 0.041, 0.027, 0.027, 0.028, 5);
      }
    }
  }
}

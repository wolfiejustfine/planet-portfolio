import * as T from 'three';
import { PI, group, box, cyl, rod, hoop, badge, ball, star, solid, special, mesh } from './shapes.js';
import { glass, paint } from './paint.js';
import { led, sign } from './signs.js';
import { foundation, portal } from './venues.js';

export const sides = [-1, 1],
  gold = '#ffb337',
  honey = '#ffdf77',
  milk = '#fff8e4',
  dark = '#22204e',
  rose = '#ff538c',
  sky = '#5C93D6',
  lilac = '#B399E3',
  mint = '#6ACCDA',
  peach = '#E79474',
  pearl = '#DDE4E7',
  warm = led('#fff29b'),
  ice = led('#71fcff'),
  pink = led('#ff79bd');
export const pane = special(
  new T.MeshStandardMaterial({
    color: '#69edff',
    transparent: true,
    opacity: 0.38,
    roughness: 0.14,
    depthWrite: false,
  }),
  false,
);

// All transforms below are local to the same doorstep, in metres.
export function motif(p, build, x, y, z, size = 1, base = 2) {
  const part = group(p, x, y - size * base, z);
  part.scale.setScalar(size);
  build(part);
  return part;
}
export function flag(p, x, y, z, c) {
  rod(p, gold, [x, y, z], [x, y + 0.77, z], 0.026);
  ball(p, honey, x, y + 0.77, z, 0.055);
  solid(
    p,
    c,
    [
      [0, 0],
      [0.45, -0.03],
      [0.34, -0.16],
      [0.44, -0.3],
      [0, -0.27],
    ],
    0.025,
  ).position.set(x, y + 0.71, z);
  star(p, milk, x + 0.135, y + 0.58, z + 0.03, 0.075);
}
export function hut(p, paint, base, title, width = 1.74, height = 1.85) {
  foundation(p, base, milk);
  box(p, paint, 0, height / 2, 0, width, height, 1.9, 0.15);
  for (const s of sides) {
    const wall = group(p, (s * width) / 2, 0.96, 0);
    wall.rotation.y = (s * PI) / 2;
    box(wall, base, 0, 0, 0, 1.37, 1.09, 0.1, 0.047);
    for (const x of [-0.42, 0, 0.42]) box(wall, glass, x, 0, 0.052, 0.334, 0.88, 0.056, 0.025);
  }
  portal(p, 0.99, gold, base, { w: 0.86, h: 1.07 });
  box(p, base, 0, height - 0.15, 0, width + 0.21, 0.37, 2.1, 0.11);
  box(p, gold, 0, height + 0.033, 0, width + 0.19, 0.064, 2.08, 0.03);
  box(p, base, 0, 1.627, 1.155, width + 0.11, 0.43, 0.36, 0.078);
  sign(p, title, 0, 1.63, 1.34, width - 0.048, 0.313);
}
export function rail(p, x, y, z, w, c = gold) {
  const n = Math.ceil(w / 0.25);
  for (let i = 0; i <= n; i++)
    rod(p, c, [x + w * (i / n - 0.5), y, z], [x + w * (i / n - 0.5), y + 0.32, z], 0.021);
  box(p, c, x, y + 0.32, z, w + 0.085, 0.065, 0.067, 0.028);
}
export function lamp(p, x, y, z, h = 0.79) {
  cyl(p, dark, x, y + 0.06, z, 0.065, 0.119, 0.14, 10);
  rod(p, gold, [x, y, z], [x, y + h, z], 0.035);
  ball(p, warm, x, y + h, z, 0.105, 0.127, 0.105, 9);
  cyl(p, gold, x, y + h + 0.102, z, 0.03, 0.127, 0.096, 10);
}
export function dome(p, x, y, z, r, c, ratio = 0.83) {
  const top = group(p, x, y, z);
  top.scale.set(r, r * ratio, r);
  // A true hemisphere keeps the storey beneath clear.
  mesh(top, new T.SphereGeometry(1, 28, 12, 0, 2 * PI, 0, PI / 2), pane);
  for (let j = 0; j < 6; j++) {
    const rib = group(top);
    rib.rotation.y = (PI * j) / 6;
    hoop(rib, c, 0, 0, 0, 1, 0.026, 24, PI);
  }
  cyl(top, c, 0, 0, 0, 1.06, 1.06, 0.094, 32);
  cyl(top, gold, 0, 1, 0, 0.114, 0.247, 0.111);
}
export function drum(p, x, y, z, r, h, c, n = 16) {
  const room = group(p, x, y, z);
  cyl(room, glass, 0, h / 2, 0, r, r, h, 32);
  for (let j = 0; j < n; j++) {
    const w = group(room);
    w.rotation.y = (2 * PI * j) / n;
    box(w, c, 0, h / 2, r, 0.053, h, 0.073);
  }
  for (const a of [0, h]) cyl(room, c, 0, a, 0, r + 0.069, r + 0.069, 0.109, 32);
  cyl(room, gold, 0, h - 0.091, 0, r + 0.031, r + 0.031, 0.036, 32);
  return room;
}
export function fountain(p, x, y, z, s) {
  const f = group(p, x, y, z);
  f.scale.setScalar(s);
  cyl(f, milk, 0, 0.011, 0, 0.44, 0.38, 0.28);
  cyl(f, ice, 0, 0.16, 0, 0.387, 0.387, 0.032);
  cyl(f, gold, 0, 0.29, 0, 0.073, 0.118, 0.3);
  cyl(f, milk, 0, 0.436, 0, 0.234, 0.073, 0.104);
  ball(f, ice, 0, 0.56, 0, 0.051, 0.23, 0.051);
  for (let i = 0; i < 6; i++) {
    const a = group(f);
    a.rotation.y = (i * PI) / 3;
    hoop(a, ice, 0.165, 0.22, 0, 0.155, 0.018, 10, PI).scale.y = 2.7;
  }
}
export function stairway(p, c) {
  for (let j = 0; j < 3; j++) {
    const y = 0.18 - j * 0.115,
      z = 1.376 + j * 0.226;
    box(p, milk, 0, y - 0.142, z, 2.52 - j * 0.39, 0.343, 0.412, 0.035);
    box(p, c, 0, y + 0.038, z, 0.791, 0.025, 0.413);
    for (const s of sides) {
      box(p, honey, s * 0.367, y + 0.053, z, 0.035, 0.01, 0.41);
      star(p, gold, s * (0.933 - j * 0.145), y + 0.03, z, 0.128).rotation.x = -PI / 2;
    }
  }
}

const inks = new Map();
export function caption(p, text, x, y, z, w, h) {
  if (!inks.has(text)) {
    const map = paint(384, 96, (ctx) => {
      ctx.fillStyle = '#24234d';
      ctx.fillRect(0, 0, 384, 96);
      ctx.fillStyle = '#fff5b4';
      ctx.font = 'bold 75px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(text, 192, 76, 345);
    });
    inks.set(text, special(new T.MeshBasicMaterial({ map }), false));
  }
  box(p, gold, x, y, z, w + 0.047, h + 0.04, 0.07, 0.017);
  mesh(p, new T.PlaneGeometry(w, h), inks.get(text), x, y, z + 0.036);
}
const beam = special(
  new T.MeshBasicMaterial({
    color: '#ffe5a1',
    transparent: true,
    opacity: 0.095,
    depthWrite: false,
    blending: T.AdditiveBlending,
  }),
  false,
);
export function spots(p, move, x, y, z) {
  for (const s of sides) {
    cyl(p, dark, x * s, y, z, 0.19, 0.223, 0.128);
    const head = move(
      (m, t, night) => {
        m.visible = night > 0.001;
        beam.opacity = 0.095 * night;
        m.rotation.z = s * (0.41 + 0.28 * Math.sin(t * 0.79));
      },
      x * s,
      y,
      z,
    );
    cyl(head, beam, 0, 1.26, 0, 0.39, 0.088, 2.47);
    cyl(head, warm, 0, 0.12, 0, 0.12, 0.08, 0.19);
    cyl(p, gold, x * s, y + 0.08, z, 0.148, 0.116, 0.13);
  }
}
export function balconyLights(p, x, y, z, w, n) {
  for (let j = 0; j < n; j++)
    ball(p, j % 2 ? warm : milk, x + w * (j / (n - 1) - 0.5), y, z, 0.047, 0.052, 0.047, 7);
}

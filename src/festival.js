import { PI, group, box, cyl, rod, hoop, badge, ball, star, solid } from './shapes.js';
import { glass } from './paint.js';
import { sign } from './signs.js';
import { cinema, popcorn, frame, foundation, portal } from './venues.js';
import {
  gold,
  honey,
  milk,
  dark,
  sky,
  mint,
  peach,
  sides,
  warm,
  ice,
  motif,
  lamp,
  rail,
  drum,
  caption,
  spots,
  balconyLights,
  stairway,
  flag,
} from './architecture.js';

const red = '#e83445',
  wine = '#8c1f3a';

function cart(p, x, z) {
  const g = group(p, x, 0.118, z);
  g.rotation.y = -0.22;
  box(g, red, 0, 0.199, 0, 0.502, 0.297, 0.355, 0.043);
  for (const a of [-0.187, 0.187]) {
    badge(g, dark, a, 0.107, 0.18, 0.129);
    badge(g, honey, a, 0.107, 0.218, 0.077);
    rod(g, gold, [a, 0.334, 0], [a, 0.862, 0], 0.021);
  }
  box(g, milk, 0, 0.37, 0, 0.536, 0.061, 0.419, 0.03);
  motif(g, popcorn, 0, 0.409, 0, 0.252);
  box(g, red, 0, 0.86, 0, 0.64, 0.084, 0.49, 0.038);
  for (let j = -2; j <= 2; j++)
    box(g, j % 2 ? milk : red, j * 0.121, 0.817, 0.234, 0.12, 0.124, 0.062, 0.025);
}
function projector(p, x, y, z, size, c) {
  const g = group(p, x, y, z);
  g.scale.setScalar(size);
  cyl(g, wine, 0, 0.048, 0, 0.44, 0.502, 0.15);
  rod(g, gold, [0, 0.1, 0], [0, 0.4, 0], 0.066);
  box(g, c, 0, 0.529, 0, 0.971, 0.566, 0.473, 0.101);
  star(g, milk, 0, 0.508, 0.254, 0.178);
  for (const a of [-0.28, 0.28]) {
    badge(g, c, a, 1.016, 0, 0.293, 0.277);
    hoop(g, honey, a, 1.016, 0.134, 0.256, 0.024, 18);
    for (let j = 0; j < 5; j++)
      badge(g, wine, a + 0.14 * Math.sin(j * PI * 0.4), 1.016 + 0.14 * Math.cos(j * PI * 0.4), 0.128, 0.061);
  }
  cyl(g, c, 0.644, 0.564, 0, 0.286, 0.11, 0.342).rotation.z = -PI / 2;
  cyl(g, ice, 0.824, 0.564, 0, 0.204, 0.204, 0.031).rotation.z = -PI / 2;
}
function screening(p, move, x, y, z, w) {
  const g = group(p, x, y, z);
  const h = w * 0.49;
  box(g, gold, 0, 0, 0, w + 0.18, h + 0.18, 0.17, 0.073);
  box(g, dark, 0, 0, 0.074, w + 0.08, h + 0.07, 0.11, 0.047);
  box(g, '#263770', 0, 0, 0.124, w, h, 0.03);
  // A miniature silent loop based on the rocket in «Первый полёт».
  for (let j = 0; j < 16; j++) {
    const a = PI * 0.81 * j;
    star(g, warm, Math.sin(a) * w * 0.45, Math.sin(a * 7) * h * 0.39, 0.144, 0.012 + 0.019 * (j % 3));
  }
  ball(g, peach, 0.247 * w, 0.04, 0.16, 0.29 * h, 0.29 * h, 0.04);
  hoop(g, honey, 0.247 * w, 0.04, 0.216, h * 0.405, 0.022, 23).scale.y = 0.28;
  const ship = move(
    (m, t) => {
      m.position.x = x + w * 0.353 * Math.sin(t * 1.03 - 0.76);
      m.position.y = y + h * 0.201 * Math.sin(t * 2.06);
      m.rotation.z = -0.49 * Math.cos(t * 1.03 - 0.76);
    },
    x,
    y,
    z + 0.25,
  );
  ball(ship, milk, 0, 0, 0, 0.107, 0.25, 0.082);
  cyl(ship, red, 0, 0.19, 0, 0.01, 0.081, 0.128, 10);
  badge(ship, sky, 0, 0.045, 0.081, 0.059);
  for (const s of sides) box(ship, red, 0.1 * s, -0.114, 0, 0.076, 0.181, 0.045, 0.021).rotation.z = s * 0.48;
  cyl(ship, warm, 0, -0.251, 0, 0.069, 0.006, 0.134, 8);
}
function ribbon(p, s, base) {
  // Solid strip with dark frames and illuminated sprocket holes, curved across the foyer.
  let prev;
  for (let j = 0; j <= 16; j++) {
    const a = (j / 16 - 0.5) * 2.8,
      x = s * (1.08 + 0.724 * Math.sin(a)),
      y = base + 0.39 * Math.sin(a),
      z = 0.57 + 0.748 * Math.cos(a);
    const pt = [x, y, z];
    if (prev) {
      for (const h of [-0.116, 0.116]) rod(p, gold, [prev[0], prev[1] + h, prev[2]], [x, y + h, z], 0.042, 7);
      const b = group(p, (prev[0] + x) / 2, (prev[1] + y) / 2, (prev[2] + z) / 2);
      b.rotation.y = Math.atan2(prev[2] - z, x - prev[0]) + (s < 0 ? PI : 0);
      box(b, honey, 0, 0, 0, 0.139, 0.23, 0.05);
      box(b, wine, 0, 0, 0.033, 0.098, 0.141, 0.02);
      for (const d of [-1, 1]) ball(b, warm, 0, 0.104 * d, 0.039, 0.018, 0.018, 0.018, 5);
    }
    prev = pt;
  }
}
function statuette(p, x, y, z) {
  const g = group(p, x, y, z);
  cyl(g, wine, 0, 0.099, 0, 0.166, 0.188, 0.225, 12);
  cyl(g, gold, 0, 0.387, 0, 0.069, 0.127, 0.416, 10);
  ball(g, gold, 0, 0.571, 0, 0.101, 0.153, 0.089);
  ball(g, honey, 0, 0.798, 0, 0.104);
  for (const s of sides) rod(g, gold, [0, 0.545, 0], [s * 0.153, 0.78, 0], 0.039);
  star(g, warm, 0, 1, 0, 0.132);
}

export function festival(p, l, move) {
  if (l === 1) {
    foundation(p, wine, honey);
    box(p, red, 0, 0.975, 0, 2.14, 1.62, 1.89, 0.17);
    box(p, wine, 0, 1.77, 0, 2.32, 0.224, 2.1, 0.108);
    box(p, gold, 0, 1.898, 0, 2.18, 0.075, 1.96, 0.034);
    // A barrel roof, with a striped scalloped awning.
    cyl(p, red, 0, 1.88, 0, 0.954, 0.954, 1.78, 28).rotateX(PI / 2).scale.x = 1.04;
    badge(p, wine, 0, 1.88, 0.901, 0.97, 0.061);
    hoop(p, gold, 0, 1.88, 0.956, 0.904, 0.052, 26, PI);
    box(p, gold, 0, 2.22, 1, 1.625, 0.478, 0.15, 0.068);
    sign(p, 'cinema', 0, 2.22, 1.078, 1.518, 0.381);
    balconyLights(p, 0, 1.934, 1.037, 1.56, 11);
    portal(p, 0.994, gold, wine, { w: 0.921, h: 1.074 });
    for (let j = -5; j <= 5; j++) {
      const c = j % 2 ? red : milk;
      box(p, c, j * 0.21, 1.661, 1.216, 0.212, 0.126, 0.72, 0.034).rotation.x = 0.317;
      ball(p, c, j * 0.21, 1.541, 1.541, 0.106, 0.133, 0.079, 10);
    }
    frame(p, 'flight', -0.843, 0.89, 0.967, 0.393, 0.755, honey);
    box(p, gold, 0.846, 0.722, 1.047, 0.491, 1.098, 0.361, 0.081);
    box(p, glass, 0.846, 0.867, 1.231, 0.394, 0.57, 0.047, 0.021);
    box(p, wine, 0.846, 0.559, 1.266, 0.562, 0.076, 0.234, 0.034);
    caption(p, 'КАССА', 0.846, 1.258, 1.235, 0.536, 0.153);
    box(p, wine, 1.138, -0.049, 1.301, 0.728, 0.399, 0.725, 0.066);
    box(p, honey, 1.138, 0.147, 1.301, 0.747, 0.057, 0.726, 0.028);
    cart(p, 1.138, 1.321);
    motif(p, popcorn, 0, 2.744, 0, 0.41);
    return;
  }
  cinema(p, l);
  for (const s of sides) {
    caption(p, s < 0 ? 'ЗАЛ 1' : 'ЗАЛ 2', s * 1.17, 1.679, 1.611, 0.56, 0.201);
    if (l === 2) {
      const bench = group(p, s * 1.127, 0.074, 1.348);
      box(bench, wine, 0, -0.224, 0, 0.666, 0.339, 0.398, 0.042);
      bench.rotation.y = s * 0.44;
      for (const x of [-0.217, 0.217]) box(bench, wine, x, 0.061, 0, 0.068, 0.299, 0.212);
      box(bench, peach, 0, 0.221, 0, 0.612, 0.088, 0.262, 0.031);
      box(bench, peach, 0, 0.353, -0.107, 0.608, 0.168, 0.044);
      lamp(p, s * 1.54, 0.06, 1.036, 0.969);
      const roof = group(p, 0.72 * s, 2.033, 0);
      cyl(roof, red, 0, 0, 0, 0.65, 0.65, 1.78, 24).rotation.x = PI / 2;
      for (const z of [-0.91, 0.236, 0.92]) hoop(roof, gold, 0, 0, z, 0.65, 0.045, 22, PI);
      star(roof, warm, 0, 0.296, 0.925, 0.218);
      motif(roof, popcorn, 0, 0.613, 0, 0.38);
    }
    if (l >= 4) {
      drum(p, s * 1.263, 1.993, 0, 0.588, l === 5 ? 1.664 : 1.184, gold, 11);
      ribbon(p, s, 2.55);
      statuette(p, s * 1.254, 0.099, 1.255);
    }
  }
  if (l === 2) return;
  if (l === 3) {
    box(p, red, 0, 2.656, 0, 2.436, 1.36, 1.89, 0.178);
    box(p, wine, 0, 3.396, 0, 2.631, 0.208, 2.015, 0.071);
    screening(p, move, 0, 2.733, 0.936, 2.127);
    balconyLights(p, 0, 3.402, 1.013, 2.35, 14);
    projector(p, 0, 3.497, 0.038, 0.713, dark);
    return;
  }
  if (l === 4) {
    drum(p, 0, 2.01, -0.19, 1.25, 1.185, wine, 22);
    box(p, wine, 0, 3.278, 0, 3.41, 0.199, 1.74, 0.092);
    screening(p, move, 0, 3.804, 0.879, 1.731);
    projector(p, 0, 4.28, 0.738, 0.524, gold);
    spots(p, move, 1.412, 3.39, 0.105);
    return;
  }
  stairway(p, red);
  for (const s of sides) {
    const x = s * 1.383;
    for (const dx of [-0.097, 0.097]) {
      cyl(p, gold, x + dx, 1.895, 1.153, 0.071, 0.091, 3.658, 12);
      cyl(p, warm, x + dx, 3.891, 1.153, 0.031, 0.091, 0.427, 10);
    }
    cyl(p, red, x, 3.81, 0, 0.49, 0.666, 0.354);
    flag(p, x - 0.132, 3.96, 0, red);
    for (let j = 0; j < 4; j++) lamp(p, s * (1.514 - 0.207 * j), -0.098, 1.03 + j * 0.254, 0.475 - j * 0.063);
  }
  box(p, red, 0, 2.814, 0, 2.46, 1.617, 1.962, 0.174);
  for (const r of [1.01, 1.19]) hoop(p, gold, 0, 2.499, 1.113, r, 0.074, 32, PI);
  for (let j = 0; j <= 20; j++)
    ball(p, warm, 1.095 * Math.cos((j * PI) / 20), 2.499 + 1.095 * Math.sin((j * PI) / 20), 1.124, 0.045);
  projector(p, 0, 2.077, 1.114, 0.947, gold);
  box(p, gold, 0, 3.699, 0, 2.851, 0.18, 2.088, 0.076);
  screening(p, move, 0, 4.474, -0.619, 2.424);
  for (let j = 0; j < 2; j++)
    for (let k = -3; k <= 3; k++) {
      box(p, wine, k * 0.301, 3.908, 0.212 + j * 0.405, 0.269, 0.277, 0.241, 0.062);
      box(p, red, k * 0.301, 4.012, 0.326 + j * 0.405, 0.271, 0.216, 0.103, 0.044);
    }
  rail(p, 0, 3.756, 1.013, 2.315);
  balconyLights(p, 0, 3.694, 1.059, 2.499, 15);
  spots(p, move, 1.452, 4.025, 0.132);
}

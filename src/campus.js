import { PI, group, box, cyl, rod, hoop, badge, ball, star, solid } from './shapes.js';
import { led, sign } from './signs.js';
import { lab, arcade, gamepad, telescope, trophy, frame } from './venues.js';
import {
  sides,
  gold,
  honey,
  milk,
  dark,
  sky,
  mint,
  lilac,
  rose,
  pearl,
  warm,
  ice,
  pink,
  pane,
  hut,
  motif,
  drum,
  dome,
  caption,
  spots,
  balconyLights,
} from './architecture.js';

const violet = '#6844c2',
  plum = '#382477',
  jade = '#18888a',
  navy = '#14416d';
function marquee(p, y, w) {
  box(p, plum, 0, y, 0, w, 0.193, 2.093, 0.08);
  for (const s of sides) box(p, s > 0 ? ice : pink, 0, y + 0.082 * s, 0, w + 0.022, 0.057, 2.102, 0.021);
}
export function playPark(p, l, move) {
  if (l === 1) {
    hut(p, violet, plum, 'arcade', 1.597);
    for (const s of sides) {
      const x = s * 0.743;
      box(p, plum, x, 0.968, 0, 0.202, 1.671, 2.005, 0.071);
      box(p, s < 0 ? pink : ice, x, 1.082, 1.01, 0.063, 1.228, 0.044);
      box(p, violet, x, 1.754, 0, 0.258, 0.567, 2.45, 0.117);
      box(p, plum, x, 0.743, 1.152, 0.416, 0.146, 0.554, 0.061);
      for (let j = 0; j < 2; j++)
        cyl(p, j ? rose : gold, x + 0.156 * j - 0.083, 0.856, 1.276, 0.065, 0.067, 0.088);
    }
    box(p, dark, 0, 2.238, 0, 1.538, 0.953, 1.71, 0.16).rotation.x = -0.16;
    motif(p, gamepad, 0, 1.89, 0.883, 0.613);
    marquee(p, 2.756, 1.982);
    balconyLights(p, 0, 2.759, 1.068, 1.721, 10);
    return;
  }
  arcade(p);
  if (l === 2) {
    box(p, violet, 0, 2.294, -0.186, 2.361, 0.666, 1.553, 0.142);
    box(p, dark, 0, 2.302, 0.587, 2.199, 0.566, 0.15, 0.07);
    for (let i = -2; i <= 2; i++) sign(p, i % 2 ? 'rocket' : 'heart', i * 0.416, 2.29, 0.666, 0.366, 0.377);
    marquee(p, 2.624, 2.637);
    motif(p, gamepad, 0, 2.68, 0.084, 0.438);
    return;
  }
  const arena = l >= 4;
  if (!arena) {
    box(p, violet, 0, 2.506, 0, 2.48, 1.039, 1.758, 0.137);
    marquee(p, 3.015, 2.78);
    motif(p, gamepad, 0, 3.109, 0, 1.005);
  } else {
    drum(p, 0, 2.013, -0.156, 1.583, 1.093, plum, 23);
    for (const s of sides) {
      drum(p, s * 1.325, 1.981, 0.461, 0.542, 1.091, violet, 9);
      cyl(p, pink, s * 1.325, 3.127, 0.461, 0.574, 0.574, 0.067);
      const crest = group(p, s * 1.431, 2.672, 1.094);
      solid(
        crest,
        gold,
        [
          [-0.267, 0.295],
          [0.267, 0.295],
          [0.23, -0.098],
          [0, -0.331],
          [-0.23, -0.098],
        ],
        0.039,
      );
      star(crest, milk, 0, 0.055, 0.069, 0.187);
    }
    cyl(p, dark, 0, 3.238, -0.126, 1.685, 1.736, 0.23, 36);
    cyl(p, ice, 0, 3.358, -0.126, 1.666, 1.696, 0.054, 36);
    caption(p, '08 • 12', 0, 2.621, 1.475, 1.373, 0.504);
    if (l === 4) {
      cyl(p, violet, 0, 3.487, -0.139, 1.101, 1.567, 0.311, 28);
      motif(p, trophy, 0, 3.65, 0, 0.911);
      spots(p, move, 1.468, 3.38, 0.381);
      return;
    }
  }
  if (l === 3) {
    for (let i = -1; i <= 1; i++) {
      const px = move(
        (m, t) => (m.position.y = 2.506 + 0.074 * Math.sin(t * 3 + i * 2)),
        i * 0.763,
        2.506,
        0.947,
      );
      frame(px, i ? 'heart' : 'rocket', 0, 0, 0, 0.612, 0.581, lilac);
    }
    return;
  }
  // An elevated loop with an articulated passenger car, supported by two lit arches.
  for (const s of sides) {
    const x = s * 1.224;
    hoop(p, s < 0 ? ice : pink, x, 3.457, 0.682, 0.488, 0.089, 24, PI).scale.y = 1.547;
    for (const d of sides) rod(p, gold, [x + 0.483 * d, 3.25, 0.682], [x + 0.483 * d, 3.51, 0.682], 0.063);
    const token = move(
      (m, t) => {
        m.rotation.y = 0.72 * Math.sin(t * 1.39);
        m.position.y = 4.62 + 0.14 * Math.sin(t * 2.08 + s);
      },
      x,
      4.62,
      0.633,
    );
    star(token, gold, 0, 0, 0, 0.27);
    star(token, warm, 0, 0, 0.049, 0.169);
  }
  for (const z of [-0.47, -0.15]) hoop(p, rose, 0, 4.221, z, 1.038, 0.081, 40);
  for (let i = 0; i < 24; i++) {
    const a = (PI * i) / 12,
      x = 1.038 * Math.sin(a),
      y = 4.221 + 1.038 * Math.cos(a);
    rod(p, honey, [x, y, -0.47], [x, y, -0.134], 0.037);
  }
  const car = move((m, t) => {
    const a = t * 1.81 + 0.42;
    m.position.set(0.84 * Math.sin(a), 4.221 + 0.84 * Math.cos(a), -0.31);
    m.rotation.z = -a;
  });
  box(car, '#ffb729', 0, 0, 0, 0.568, 0.212, 0.443, 0.078);
  box(car, sky, 0, -0.115, 0, 0.442, 0.167, 0.35, 0.069);
  for (const s of sides) badge(car, dark, s * 0.158, 0.083, 0.237, 0.068);
  motif(p, gamepad, 0, 3.35, 0.956, 0.581);
}

function bot(p, x, y, z) {
  const b = group(p, x, y, z);
  cyl(b, pearl, 0, 0.229, 0, 0.176, 0.129, 0.367);
  ball(b, milk, 0, 0.558, 0, 0.278, 0.235, 0.219);
  box(b, navy, 0, 0.573, 0.149, 0.458, 0.225, 0.134, 0.063);
  for (const s of sides) {
    badge(b, ice, 0.1 * s, 0.587, 0.218, 0.048);
    rod(b, jade, [s * 0.132, 0.331, 0], [s * 0.282, 0.212 + s * 0.234, 0], 0.059);
    ball(b, honey, s * 0.282, 0.212 + s * 0.234, 0, 0.075);
  }
  rod(b, gold, [0, 0.77, 0], [0, 0.917, 0], 0.019);
  ball(b, pink, 0, 0.93, 0, 0.047);
}
function experiment(p, move) {
  drum(p, 1.125, 0.282, -0.256, 0.676, 1.54, jade, 10);
  for (let j = 0; j < 3; j++) {
    const x = 0.805 + 0.351 * j,
      h = [0.642, 1.079, 0.801][j];
    const c = [pink, ice, led('#b4fa6b')][j];
    cyl(p, pane, x, 1.87 + h * 0.5, -0.168, 0.171, 0.171, h, 15);
    cyl(p, c, x, 1.87 + h * 0.32, -0.168, 0.119, 0.119, h * 0.69, 14);
    for (const y of [1.874, 1.87 + h]) cyl(p, gold, x, y, -0.168, 0.192, 0.192, 0.073, 14);
    const froth = move(
      (m, t) => {
        m.position.y = 1.91 + ((t * 0.43 + j * 0.287) % (h * 0.69));
      },
      x,
      2,
      -0.048,
    );
    for (let k = 0; k < 3; k++)
      ball(froth, milk, k % 2 ? 0.041 : -0.039, k * 0.077, 0, 0.043, 0.044, 0.043, 7);
    rod(p, jade, [x, 1.909 + h, -0.168], [x, 1.909 + h, -0.608], 0.051);
  }
  const wheel = move((m, t) => (m.rotation.z = 0.84 * t), 1.291, 1.584, 0.511);
  hoop(wheel, gold, 0, 0, 0, 0.238, 0.042, 17);
  for (let j = 0; j < 4; j++) box(wheel, milk, 0, 0, 0, 0.046, 0.591, 0.049).rotation.z = (j * PI) / 4;
  badge(wheel, navy, 0, 0, 0.028, 0.091);
}
export function institute(p, l, move) {
  lab(p, l);
  if (l < 3) {
    ball(p, jade, 0, 1.596, 0, 1.277, 0.676, 1.277, 26);
    for (let j = 0; j < 9; j++) {
      const side = group(p);
      side.rotation.y = j * 0.698;
      badge(side, navy, 0, 1.959, 1.036, 0.208);
      badge(side, ice, 0, 1.966, 1.074, 0.146);
    }
    if (l === 2) experiment(p, move);
    const f = group(p, l === 1 ? 0 : -0.347, 2.292, 0);
    cyl(f, navy, 0, 0.009, 0, 0.459, 0.586, 0.156);
    cyl(f, milk, 0, 0.392, 0, 0.141, 0.477, 0.622);
    cyl(f, mint, 0, 0.273, 0, 0.311, 0.467, 0.317);
    cyl(f, milk, 0, 0.761, 0, 0.141, 0.141, 0.266);
    cyl(f, gold, 0, 0.928, 0, 0.201, 0.201, 0.117);
    for (let j = 0; j < 3; j++) ball(f, ice, 0.099 * j - 0.076, 0.997 + j * 0.129, 0, 0.061);
    return;
  }
  drum(p, 0, 1.742, 0, 1.19, 0.802, jade, 18);
  if (l === 3) {
    dome(p, 0, 2.544, 0, 1.125, milk);
    ball(p, ice, 0, 2.592, 0, 0.591, 0.638, 0.591);
    motif(p, telescope, 0, 2.722, 0, 0.886);
    drum(p, -1.121, 1.699, -0.22, 0.598, 1.417, navy, 12);
    for (let j = 0; j < 3; j++) {
      const x = -1.38 + j * 0.257,
        y = j === 1 ? 4.128 : 3.716;
      rod(p, navy, [x, 3.153, -0.219], [x, y, -0.219], 0.037);
      ball(p, j === 1 ? warm : ice, x, y, -0.219, 0.082);
    }
    return;
  }
  for (const s of sides) {
    rod(p, navy, [s * 0.87, 1.74, 0], [s * 1.612, 2.729, 0], 0.105);
    const panel = group(p, 1.27 * s, 2.234, 0.756);
    panel.rotation.y = -s * 0.337;
    frame(panel, s < 0 ? 'wave' : 'atom', 0, 0, 0, 0.665, 0.474, ice);
    box(panel, pane, 0, 0, 0.093, 0.891, 0.688, 0.039);
  }
  cyl(p, jade, 0, 2.724, 0, 1.851, 1.55, 0.287, 32);
  cyl(p, ice, 0, 2.883, 0, 1.847, 1.847, 0.059, 32);
  bot(p, -0.634, 2.925, 1.098);
  if (l === 4) {
    drum(p, 0, 2.909, -0.383, 1.031, 0.821, navy, 16);
    dome(p, 0, 3.747, -0.38, 0.949, milk, 0.55);
    motif(p, telescope, 0, 3.737, -0.27, 0.528);
    const drone = move(
      (m, t) => {
        m.position.y = 3.882 + 0.158 * Math.sin(t * 2);
        m.rotation.z = 0.15 * Math.cos(t * 2.4);
      },
      1.437,
      3.8,
      0.778,
    );
    ball(drone, milk, 0, 0, 0, 0.323, 0.162, 0.213);
    badge(drone, navy, 0, 0, 0.202, 0.125);
    badge(drone, ice, 0, 0, 0.237, 0.061);
    for (const s of sides) {
      rod(drone, navy, [0, 0, 0], [s * 0.419, 0.133, 0], 0.042);
      cyl(drone, ice, 0.419 * s, 0.16, 0, 0.227, 0.227, 0.041, 12);
    }
    return;
  }
  cyl(p, navy, 0, 3.086, 0, 0.473, 0.721, 0.328);
  ball(p, ice, 0, 3.876, 0, 0.577, 0.805, 0.577, 22);
  for (const s of sides) {
    const orbit = hoop(p, s < 0 ? gold : milk, 0, 3.895, 0, 0.994, 0.045);
    orbit.scale.x = 0.635;
    orbit.rotation.z = s * 0.642;
    rod(p, ice, [0, 3.691, 0], [s * 1.381, 3.501, -0.188], 0.06);
    const x = s * 1.364;
    drum(p, x, 3.347, -0.199, 0.592, 0.737, navy, 11);
    dome(p, x, 4.105, -0.199, 0.575, milk);
    cyl(p, ice, x, 3.221, -0.199, 0.439, 0.24, 0.167);
    for (let j = 0; j < 3; j++) cyl(p, ice, x, 2.957 + 0.07 * j, -0.199, 0.271, 0.27, 0.021, 12);
    const pod = move((m, t) => (m.position.y = 4.974 + 0.121 * Math.sin(t * 1.65 + s)), 0.822 * s, 5, 0);
    box(pod, milk, 0, 0, 0, 0.503, 0.447, 0.487, 0.111);
    box(pod, navy, 0, 0.033, 0.223, 0.43, 0.182, 0.093, 0.044);
    badge(pod, ice, 0, 0.034, 0.284, 0.064);
    rod(p, mint, [0.377 * s, 4.214, 0], [0.822 * s, 4.948, 0], 0.035);
  }
}

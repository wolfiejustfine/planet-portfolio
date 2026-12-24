import { PI, group, box, cyl, rod, hoop, badge, ball, star, solid } from './shapes.js';
import { glass } from './paint.js';
import { sign } from './signs.js';
import { sound, expo, frame, trophy, microphone } from './venues.js';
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
  warm,
  ice,
  pink,
  pane,
  hut,
  motif,
  drum,
  dome,
  spots,
  balconyLights,
  fountain,
  stairway,
  flag,
  lamp,
} from './architecture.js';

const grape = '#572d8d',
  blue = '#224eac';
function headphones(p) {
  hoop(p, dark, 0, 2.053, 0, 1.173, 0.154, 32, PI);
  hoop(p, rose, 0, 2.053, 0, 1.303, 0.061, 32, PI);
  for (const s of sides) {
    box(p, dark, 1.129 * s, 2.356, 0, 0.457, 0.871, 0.773, 0.221);
    box(p, rose, 1.316 * s, 2.364, 0, 0.277, 0.737, 0.613, 0.132);
    box(p, gold, s * 0.945, 2.357, 0, 0.118, 0.673, 0.628, 0.055);
    star(p, ice, 1.185 * s, 2.365, 0.402, 0.162);
  }
  motif(p, microphone, 0, 2.239, 0, 0.484);
  cyl(p, gold, 0, 2.114, 0, 0.374, 0.47, 0.174);
}
function instrument(p, x, y, z, s) {
  const g = group(p, x, y, z);
  g.rotation.z = s * 0.277;
  for (const [dy, r] of [
    [0.252, 0.264],
    [0.519, 0.184],
  ]) {
    ball(g, gold, 0, dy, 0, r, r, 0.118, 11);
    ball(g, '#f77a35', 0, dy, 0.043, r * 0.91, r * 0.91, 0.091, 11);
  }
  badge(g, dark, 0, 0.408, 0.132, 0.107);
  box(g, dark, 0, 0.853, 0, 0.117, 0.763, 0.166, 0.032);
  box(g, honey, 0, 1.24, 0, 0.207, 0.248, 0.18, 0.033);
  for (let j = -1; j <= 1; j++) {
    rod(g, milk, [j * 0.029, 0.22, 0.144], [j * 0.029, 1.269, 0.096], 0.007, 5);
    for (const d of sides) ball(g, milk, d * 0.117, 1.239 + j * 0.086, 0, 0.04, 0.04, 0.04, 6);
  }
}
function mixer(p, move, y) {
  box(p, grape, 0, y + 0.391, -0.29, 2.556, 0.957, 1.463, 0.16);
  box(p, dark, 0, y + 0.421, 0.424, 2.397, 0.913, 0.155, 0.066);
  for (let i = 0; i < 11; i++) {
    const bar = move(
      (m, t) => (m.scale.y = 0.629 + 0.309 * Math.sin(t * 3.1 + i * 3.432) + 0.061 * Math.cos(t * 2.35 + i)),
      (i - 5) * 0.177,
      y + 0.147,
      0.547,
    );
    box(bar, [ice, pink, warm][i % 3], 0, 0.347, 0, 0.12, 0.675, 0.055, 0.022);
    box(p, milk, (i - 5) * 0.182, y + 0.16, 0.952, 0.038, 0.033, 0.41);
    box(
      p,
      i % 2 ? rose : gold,
      (i - 5) * 0.182,
      y + 0.21,
      0.912 + 0.101 * Math.sin(i),
      0.124,
      0.068,
      0.087,
      0.024,
    );
  }
  box(p, dark, 0, y + 0.071, 0.982, 2.288, 0.149, 0.561, 0.049);
  box(p, pane, 0, y + 0.567, 1.236, 2.458, 0.78, 0.044);
  for (const s of sides) box(p, rose, 1.217 * s, y + 0.511, 1.134, 0.109, 1.15, 0.269, 0.047);
}
function rig(p, move, y) {
  for (const s of sides) {
    for (const dx of [-0.096, 0.096])
      rod(p, dark, [1.404 * s + dx, y, 0], [1.404 * s + dx, y + 1.462, 0], 0.039);
    for (let j = 0; j < 6; j++)
      box(p, gold, 1.404 * s, y + 0.121 + j * 0.233, 0, 0.269, 0.043, 0.039).rotation.z =
        j % 2 ? 0.848 : -0.848;
    const note = move(
      (m, t) => (m.position.y = y + 1.642 + 0.107 * Math.cos(2 * t + s)),
      s * 0.918,
      0,
      0.278,
    );
    note.rotation.z = -0.249;
    ball(note, pink, 0, 0, 0, 0.157, 0.111, 0.098);
    box(note, honey, 0.115, 0.242, 0, 0.048, 0.51, 0.063);
    box(note, honey, 0.211, 0.463, 0, 0.237, 0.139, 0.081, 0.028);
    instrument(p, 1.213 * s, y, 0.81, -s);
  }
  box(p, grape, 0, y + 1.479, 0, 3.151, 0.147, 0.259, 0.056);
  for (let i = -3; i <= 3; i++) {
    cyl(p, dark, i * 0.405, y + 1.347, 0, 0.099, 0.149, 0.188, 12);
    cyl(p, i % 2 ? ice : pink, i * 0.405, y + 1.241, 0, 0.123, 0.123, 0.045, 12);
  }
}
export function hall(p, l, move) {
  if (l === 1) {
    hut(p, '#aa68d6', grape, 'studio', 1.759);
    motif(p, microphone, 0, 1.957, 0, 0.774);
    for (const s of sides)
      for (let j = 0; j < 6; j++)
        box(p, j < 4 ? ice : pink, s * 0.711, 0.49 + j * 0.144, 0.974, 0.201, 0.068, 0.045, 0.02);
    return;
  }
  sound(p);
  if (l === 2) return headphones(p);
  if (l === 3) {
    mixer(p, move, 2.091);
    box(p, grape, 0, 3.128, 0, 2.866, 0.222, 2.642, 0.094);
    box(p, rose, 0, 3.237, 0, 2.7, 0.105, 2.511, 0.052);
    motif(p, microphone, 0, 3.357, 0, 0.559);
    return;
  }
  if (l === 4) {
    drum(p, 0, 2.092, -0.243, 1.228, 0.585, grape, 18);
    cyl(p, dark, 0, 2.754, 0, 1.704, 1.483, 0.154, 35);
    cyl(p, pink, 0, 2.85, 0, 1.739, 1.703, 0.055, 35);
    rig(p, move, 2.884);
    motif(p, microphone, 0, 3.012, 0.351, 0.668);
    spots(p, move, 1.537, 2.915, 0.721);
    return;
  }
  // Ribbed concert shell spans the stage and three curved rows of seats.
  for (let j = -10; j <= 10; j++) {
    const x = j * 0.172,
      y = 4.541 - 0.717 * Math.cos(x * 1.791) + 0.149 * x;
    box(p, grape, x, (2.01 + y) * 0.5, -0.803, 0.175, y - 2.01, 0.473);
    box(p, j % 2 ? rose : lilac, x, y, -0.149, 0.176, 0.162, 2.058, 0.064).rotation.x = 0.177;
    ball(p, j % 2 ? pink : warm, x, y - 0.166, 0.872, 0.072, 0.054, 0.053, 7);
    box(p, gold, x, 3.427, -0.518, 0.063, Math.min(1.719, y - 3.136), 0.062);
  }
  for (const s of sides) {
    drum(p, s * 1.425, 1.954, 0, 0.477, 1.578, grape, 10);
    instrument(p, s * 1.342, 3.324, 0.537, -s);
  }
  for (let j = 0; j < 3; j++) {
    const r = 1.604 - j * 0.317,
      y = 2.118 + j * 0.178;
    cyl(p, j % 2 ? rose : grape, 0, y, 0, r, r, 0.186, 34);
    for (let k = -4; k <= 4; k++) {
      const chair = group(p);
      chair.rotation.y = k * 0.228;
      box(chair, j % 2 ? lilac : rose, 0, y + 0.169, r - 0.087, 0.208, 0.2, 0.173, 0.044);
    }
  }
  fountain(p, 0, 2.681, 0.242, 0.935);

  spots(p, move, 1.677, 3.636, 0);
}

function column(g, x, y, z, h, r = 0.1) {
  cyl(g, milk, x, y + h * 0.5, z, r, r * 1.154, h, 12);
  for (const j of [0, h]) {
    box(g, honey, x, y + j, z, 0.335, 0.106, 0.346, 0.031);
    cyl(g, gold, x, y + j + (j ? -0.104 : 0.104), z, r * 1.382, r * 1.382, 0.085, 12);
  }
}
function projection(p, y, z, w) {
  box(p, blue, 0, y, z, w + 0.159, w * 0.597, 0.138, 0.049);
  box(p, milk, 0, y, z + 0.08, w, w * 0.516, 0.064);
  const a = group(p, 0, y, z + 0.126);
  a.scale.setScalar(w * 0.47);
  badge(a, sky, -0.513, 0, 0, 0.329);
  star(a, honey, -0.513, 0, 0.039, 0.249);
  for (let i = 0; i < 4; i++)
    box(
      a,
      [mint, rose, gold, blue][i],
      0.047 + 0.209 * i,
      -0.21 + 0.068 * i,
      0,
      0.139,
      0.239 + 0.136 * i,
      0.057,
    );
}
export function academy(p, l, move) {
  if (l === 1) {
    hut(p, milk, blue, 'expo', 1.928);
    projection(p, 2.319, 0, 1.569);
    for (const s of sides) {
      column(p, s * 0.758, 0.242, 1.074, 1.238);
      flag(p, s * 1.024 - 0.157, 1.897, 0.189, s < 0 ? rose : mint);
    }
    return;
  }
  expo(p);
  for (const s of sides) {
    const x = 1.416 * s;
    drum(p, x, 0.174, -0.108, 0.486, 1.447, blue, 10);
    cyl(p, gold, x, 1.72, -0.108, 0.517, 0.562, 0.204, 14);
    frame(p, s < 0 ? 'moon' : 'sun', x, 0.963, 0.407, 0.418, 0.748, gold);
    box(p, pane, x, 0.994, 0.533, 0.497, 0.948, 0.181, 0.074);
    if (l === 2) {
      const room = group(p, s * 0.743, 2.115, 0.128);
      box(room, milk, 0, 0.227, 0, 1.157, 0.561, 1.436, 0.061);
      box(room, glass, 0, 0.251, 0.716, 1.039, 0.319, 0.089, 0.033);
      for (const d of sides)
        box(room, blue, d * 0.342, 0.456, 0, 0.847, 0.103, 1.602, 0.036).rotation.z = -d * 0.459;
      rod(p, blue, [s * 1.349, -0.137, 1.261], [s * 1.349, 0.415, 1.261], 0.037);
      frame(p, s < 0 ? 'sun' : 'moon', s * 1.349, 0.5, 1.261, 0.362, 0.456, blue);
    }
  }
  if (l === 2) return;
  if (l === 3) {
    drum(p, 0, 2.148, 0, 1.134, 0.714, blue);
    for (let j = 0; j < 12; j++) {
      const a = (PI * j) / 6;
      column(p, 1.118 * Math.sin(a), 2.139, 1.118 * Math.cos(a), 0.733, 0.057);
    }
    dome(p, 0, 2.916, 0, 1.169, gold);
    motif(p, trophy, 0, 2.981, 0, 0.462);
    return;
  }
  stairway(p, '#ce2e48');
  for (const s of sides) {
    drum(p, 1.251 * s, 2.08, -0.13, 0.676, 1.045, blue, 12);
    cyl(p, gold, 1.251 * s, 3.265, -0.13, 0.466, 0.779, 0.233, 20);
    lamp(p, s * 1.527, 0.053, 1.04, 1.076);
  }
  if (l === 4) {
    box(p, milk, 0, 2.938, -0.242, 2.528, 1.726, 1.377, 0.119);
    projection(p, 3.046, 0.458, 2.412);
    box(p, blue, 0, 3.888, -0.206, 2.873, 0.204, 1.625, 0.063);
    box(p, gold, 0, 2.298, 1.037, 0.518, 0.448, 0.373, 0.046);
    box(p, blue, 0, 2.539, 1.019, 0.661, 0.086, 0.455, 0.021).rotation.x = 0.128;
    star(p, milk, 0, 2.333, 1.222, 0.135);
    rod(p, dark, [0.18, 2.598, 1], [0.1, 2.753, 1.068], 0.022);
    return;
  }
  box(p, blue, 0, 2.962, 0, 2.874, 1.749, 1.62, 0.107);
  for (let i = -3; i <= 3; i++) column(p, i * 0.471, 2.168, 1.082, 1.553);
  for (const y of [2.148, 3.816]) box(p, milk, 0, y, 0, 3.399, 0.18, 2.494, 0.052);
  solid(
    p,
    gold,
    [
      [-1.758, 0],
      [1.758, 0],
      [0, 0.639],
    ],
    2.53,
    0.031,
  ).position.set(0, 3.897, -1.265);
  solid(
    p,
    blue,
    [
      [-1.291, 0],
      [1.291, 0],
      [0, 0.434],
    ],
    0.042,
  ).position.set(0, 3.958, 1.287);
  star(p, warm, 0, 4.173, 1.341, 0.158);
  balconyLights(p, 0, 3.862, 1.287, 3.18, 16);
  for (const s of sides) {
    flag(p, 1.374 * s - 0.15, 4.058, 0, s < 0 ? rose : mint);
    for (let j = 0; j < 4; j++) star(p, warm, s * (1.535 - j * 0.218), 0.155, 1.056 + j * 0.283, 0.104);
  }
  const medal = move((m, t) => {
    m.position.y = 4.683 + 0.111 * Math.sin(1.81 * t);
    m.rotation.y = 0.371 * Math.sin(t);
  });
  motif(medal, trophy, 0, 0, 0, 0.764);
}

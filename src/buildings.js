import { PI, tau, group, box, cyl, hoop, badge, ball, rod, star, solid, glow } from './shapes.js';
const milk = '#fffae5',
  porcelain = '#f5fbff',
  sand = '#f8c56d',
  gold = '#ffae18',
  lemon = '#fff07d',
  red = '#ff584b',
  berry = '#c8314c',
  blue = '#2f76df',
  cyan = '#47e5ea',
  ocean = '#138aaa',
  navy = '#253469',
  night = '#18204f',
  jade = '#13b9a2',
  violet = '#7953e7',
  lilac = '#bf9dff',
  wood = '#95523b',
  glass = '#50c9e6';
function door(p, c, x, z, width = 0.69, h = 1.05) {
  box(p, milk, x, 0.18 + h / 2, z, width + 0.18, h + 0.12, 0.19, 0.09);
  box(p, c, x, 0.16 + h / 2, z + 0.045, width, h, 0.18, 0.085);
  box(p, navy, x, 0.18 + h * 0.69, z + 0.144, width * 0.77, h * 0.43, 0.025, 0.02);
  box(p, glass, x, 0.2 + h * 0.69, z + 0.16, width * 0.67, h * 0.35, 0.011);
  box(p, porcelain, x - 0.07, 0.19 + h * 0.73, z + 0.17, width * 0.27, 0.035, 0.01).rotation.z = 0.7;
  ball(p, gold, x + width * 0.29, 0.16 + h * 0.36, z + 0.16, 0.055);
  for (let i = 0; i < 2; i++)
    box(p, milk, x, 0.15 - i * 0.088, z + 0.22 + i * 0.2, width + 0.42 + i * 0.18, 0.12, 0.32, 0.045);
}
function windowBox(p, x, y, z, w = 0.44, h = 0.54) {
  box(p, milk, x, y, z, w + 0.14, h + 0.14, 0.12, 0.05);
  box(p, navy, x, y, z + 0.055, w + 0.038, h + 0.046, 0.05);
  box(p, glass, x, y, z + 0.091, w, h, 0.03);
  box(p, milk, x, y, z + 0.11, 0.038, h, 0.026);
  box(p, milk, x, y + 0.04, z + 0.11, w, 0.038, 0.03);
  box(p, milk, x, y - h / 2 - 0.06, z + 0.05, w + 0.21, 0.065, 0.22, 0.022);
}
function base(p, c) {
  cyl(p, '#c7a37e', 0, -0.045, 0, 1.8, 1.66, 0.47, 36);
  cyl(p, milk, 0, 0.105, 0, 1.78, 1.78, 0.11, 36);
  cyl(p, c, 0, 0.166, 0, 1.67, 1.67, 0.036, 36);
  for (const sign of [-1, 1]) {
    box(p, '#cc7054', 1.03 * sign, 0.28, 1, 0.6, 0.21, 0.34, 0.06);
    for (let j = 0; j < 4; j++)
      ball(p, ['#47b74b', '#6ec845'][j % 2], 1.03 * sign - 0.21 + j * 0.14, 0.44, 1, 0.16, 0.17, 0.16, 7);
    for (let j = 0; j < 3; j++)
      ball(p, [milk, '#ff7783', lemon][j], 1.03 * sign - 0.16 + j * 0.16, 0.59, 1.05, 0.075, 0.075, 0.075, 7);
  }
}
function pennant(p, x, y, z, c) {
  rod(p, milk, [x, y, z], [x, y + 0.91, z], 0.028);
  ball(p, gold, x, y + 0.95, z, 0.075);
  let a = solid(
    p,
    c,
    [
      [0, 0],
      [0.57, -0.15],
      [0, -0.32],
    ],
    0.032,
  );
  a.position.set(x, y + 0.9, z);
}
function home(p) {
  base(p, '#ffddb1');
  box(p, '#ffdb8d', 0, 0.91, 0, 2.52, 1.5, 1.78, 0.12);
  box(p, wood, 0, 0.3, 0, 2.56, 0.25, 1.8, 0.045);
  let wall = solid(
    p,
    '#ffdb8d',
    [
      [-1.24, 0],
      [1.24, 0],
      [0, 0.98],
    ],
    1.73,
  );
  wall.position.set(0, 1.56, -0.865);
  box(p, berry, 0.8, 2.3, -0.48, 0.41, 0.88, 0.46, 0.05);
  box(p, milk, 0.8, 2.77, -0.48, 0.52, 0.16, 0.57, 0.03);
  for (const s of [-1, 1]) {
    const roof = group(p, s * 0.73, 2.07, 0);
    roof.rotation.z = -s * 0.616;
    box(roof, berry, 0, 0, 0, 1.92, 0.17, 2.3, 0.07);
    box(roof, milk, 0, -0.065, 0, 1.93, 0.11, 2.28, 0.05);
    for (let i = 0; i < 5; i++) {
      box(
        roof,
        i % 2 ? '#ff7750' : '#ff623f',
        s * (i - 2) * 0.36,
        0.1,
        0,
        0.48,
        0.126,
        2.36,
        0.06,
      ).rotation.z = 0.08 * s;
    }
    windowBox(p, s * 0.84, 1, 0.884, 0.45, 0.53);
    box(p, wood, s * 1.17, 0.92, 0.89, 0.075, 1.18, 0.075);
  }
  box(p, '#ff824e', 0, 2.694, 0, 0.27, 0.198, 2.39, 0.082);
  door(p, jade, 0, 0.91, 0.67, 1.15);
  badge(p, milk, 0, 1.94, 0.901, 0.33, 0.13);
  badge(p, ocean, 0, 1.94, 0.979, 0.25);
  hoop(p, gold, 0, 1.94, 1.012, 0.253, 0.034);
  box(p, milk, 0, 1.94, 1.016, 0.046, 0.49, 0.038);
  box(p, milk, 0, 1.94, 1.016, 0.49, 0.046, 0.038);
  box(p, red, 0, 1.52, 1, 0.97, 0.135, 0.48, 0.044);
  pennant(p, -0.38, 2.51, -0.58, jade);
}
function arcade(p) {
  base(p, '#dfceff');
  box(p, '#5648cd', 0, 0.97, 0, 2.55, 1.64, 1.9, 0.2);
  for (let s of [-1, 1]) {
    box(p, '#322b8f', s * 0.91, 1, 0.925, 0.48, 1.07, 0.15, 0.07);
    box(p, cyan, s * 0.91, 1.18, 1.01, 0.36, 0.38, 0.06, 0.03);
    star(p, milk, s * 0.91, 1.18, 1.06, 0.13);
    box(p, '#ff66b2', s * 0.91, 0.84, 1.06, 0.45, 0.135, 0.28, 0.044);
    ball(p, gold, s * 0.91, 0.95, 1.12, 0.071);
    for (let j = 0; j < 3; j++)
      box(p, ['#fa75de', gold, cyan][j], 1.27 * s, 0.73 + j * 0.29, 0, 0.08, 0.115, 1.31, 0.04);
  }
  door(p, night, 0, 0.966, 0.79, 1.16);
  box(p, '#39258d', 0, 1.68, 0, 2.89, 0.36, 2.24, 0.15);
  box(p, '#fc5aba', 0, 1.72, 0, 2.92, 0.105, 2.26, 0.051);
  box(p, '#9278ff', 0, 1.875, 0, 2.68, 0.17, 2.06, 0.083);
  for (let i = 0; i < 9; i++) ball(p, glow, (i - 4) * 0.277, 1.68, 1.148, 0.057);
  const pad = group(p, 0, 2.37, 0);
  pad.rotation.x = -0.34;
  pad.rotation.z = -0.12;
  box(pad, porcelain, 0, 0.09, 0, 1.99, 0.86, 0.54, 0.27);
  for (let s of [-1, 1])
    box(pad, porcelain, s * 0.802, -0.12, 0, 0.55, 1.02, 0.52, 0.254).rotation.z = s * 0.32;
  for (let [w, h] of [
    [0.498, 0.159],
    [0.159, 0.495],
  ])
    box(pad, night, -0.54, 0.088, 0.294, w, h, 0.079, 0.033);
  for (let j = 0; j < 4; j++)
    badge(
      pad,
      [red, gold, cyan, '#6ada71'][j],
      0.57 + Math.sin((j * PI) / 2) * 0.214,
      0.085 + Math.cos((j * PI) / 2) * 0.214,
      0.294,
      0.1,
      0.102,
    );
  for (let x of [-0.091, 0.091]) badge(pad, violet, x, -0.1, 0.275, 0.047);
}
function lab(p) {
  base(p, '#ace4ed');
  cyl(p, porcelain, 0, 0.931, 0, 1.24, 1.31, 1.52, 36);
  cyl(p, ocean, 0, 1.22, 0, 1.284, 1.312, 0.48, 36);
  for (let j = 0; j < 18; j++) {
    const h = group(p);
    h.rotation.y = (tau * j) / 18;
    box(h, j % 3 ? glass : cyan, 0, 1.23, 1.285, 0.371, 0.328, 0.04, 0.018);
  }
  for (let y of [0.34, 1.57]) cyl(p, jade, 0, y, 0, 1.376, 1.376, 0.17, 36);
  ball(p, '#24c7bd', 0, 1.61, 0, 1.24, 1.13, 1.24, 24);
  hoop(p, porcelain, 0, 1.61, 0, 1.247, 0.067, 32, PI).rotation.y = PI / 2;
  door(p, blue, 0, 1.28, 0.66, 1.06);
  for (let s of [-1, 1]) {
    let x = s * 0.975;
    ball(p, porcelain, x, 1.81, -0.29, 0.17);
    rod(p, ocean, [x, 1.83, -0.29], [x, 2.56, -0.29], 0.042);
    ball(p, glow, x, 2.61, -0.29, 0.117);
  }
  const t = group(p, 0.54, 2.58, 0.22);
  t.rotation.z = -0.9;
  t.rotation.x = 0.59;
  cyl(t, blue, 0, 0, 0, 0.31, 0.215, 1.55, 20);
  for (let y of [0.52, -0.1, -0.54]) cyl(t, porcelain, 0, y, 0, 0.333, 0.33, 0.135);
  cyl(t, navy, 0, 0.82, 0, 0.41, 0.41, 0.37);
  cyl(t, gold, 0, 1, 0, 0.435, 0.435, 0.12);
  cyl(t, night, 0, 1.07, 0, 0.354, 0.354, 0.03);
  ball(t, cyan, 0, 1.091, 0, 0.275, 0.069, 0.275);
}
function cinema(p) {
  base(p, '#ffd3b4');
  box(p, '#ec474d', 0, 1, 0, 2.64, 1.67, 1.89, 0.166);
  for (let s of [-1, 1]) {
    box(p, berry, s * 1.22, 1, 0, 0.41, 1.63, 1.73, 0.14);
    box(p, sand, s * 1.24, 1, 0.866, 0.14, 1.52, 0.087, 0.04);
    box(p, milk, s * 0.838, 0.899, 0.979, 0.49, 0.82, 0.113, 0.048);
    box(p, night, s * 0.838, 0.92, 1.05, 0.388, 0.678, 0.057, 0.024);
    star(p, gold, s * 0.838, 0.92, 1.098, 0.177);
  }
  door(p, navy, 0, 0.97, 0.789, 1);
  box(p, berry, 0, 1.82, 0, 2.94, 0.3, 2.13, 0.14);
  const marquee = group(p, 0, 1.616, 1.067);
  box(marquee, gold, 0, 0, 0, 2.78, 0.583, 0.4, 0.109);
  box(marquee, milk, 0, 0, 0.198, 2.62, 0.407, 0.078, 0.029);
  for (let i = 0; i < 10; i++)
    for (let s of [-1, 1]) ball(marquee, glow, (i - 4.5) * 0.266, s * 0.235, 0.225, 0.045);
  for (let i = 0; i < 3; i++) star(marquee, red, (i - 1) * 0.52, 0, 0.243, 0.166);
  const bucket = group(p, 0, 2.36, 0);
  bucket.rotation.z = 0.15;
  cyl(bucket, milk, 0, 0, 0, 0.637, 0.455, 1.09, 24);
  for (let i = 0; i < 9; i++) {
    let f = group(bucket);
    f.rotation.y = (i * tau) / 9;
    box(f, red, 0, 0, 0.545, 0.181, 1.086, 0.053, 0.02).rotation.x = 0.167;
  }
  cyl(bucket, red, 0, 0.51, 0, 0.68, 0.68, 0.097);
  badge(bucket, gold, 0, 0.05, 0.569, 0.28);
  star(bucket, milk, 0, 0.06, 0.61, 0.189);
  for (let j = 0; j < 19; j++) {
    let t = j * 2.39,
      r = 0.14 * Math.sqrt(j);
    ball(
      bucket,
      j % 3 === 0 ? '#ffe481' : '#fff4bd',
      r * Math.sin(t),
      0.865 - r * 0.54,
      r * Math.cos(t),
      0.239,
      0.237,
      0.217,
      9,
    );
  }
}

function sound(p) {
  base(p, '#ffcee0');
  box(p, '#a46cf1', 0, 0.95, 0, 2.38, 1.52, 1.8, 0.24);
  box(p, violet, 0, 1.75, 0, 2.84, 0.39, 2.18, 0.179);
  box(p, '#ff82c5', 0, 1.86, 0, 2.83, 0.08, 2.17, 0.034);
  door(p, berry, 0, 0.92, 0.72, 1.04);
  for (let s of [-1, 1]) {
    const speaker = group(p, s * 0.992, 0.89, 0.798);
    speaker.rotation.y = -s * 0.18;
    box(speaker, night, 0, 0, 0, 0.678, 1.459, 0.76, 0.161);
    for (let [y, r] of [
      [-0.203, 0.237],
      [0.326, 0.149],
    ]) {
      badge(speaker, navy, 0, y, 0.371, r, 0.064);
      hoop(speaker, '#ff79cc', 0, y, 0.399, r, 0.028);
      ball(speaker, cyan, 0, y, 0.433, r * 0.46, r * 0.46, r * 0.26);
    }
  }
  for (let i = 0; i < 13; i++)
    box(
      p,
      milk,
      (i - 6) * 0.18,
      1.701,
      1.103,
      0.059,
      0.089 + 0.181 * Math.abs(Math.sin(i * 1.16)),
      0.04,
      0.018,
    );
  const mic = group(p, 0, 2.563, 0);
  mic.rotation.z = -0.249;
  mic.rotation.x = -0.158;
  box(mic, '#ff83b7', 0, 0.293, 0, 0.789, 1.323, 0.76, 0.361);
  for (let j = 0; j < 4; j++) box(mic, berry, 0, 0.09 + j * 0.154, 0.368, 0.463, 0.051, 0.056, 0.02);
  hoop(mic, gold, 0, 0.1, 0, 0.547, 0.072, 22, PI).rotation.z = PI;
  for (let s of [-1, 1]) {
    box(mic, gold, s * 0.548, 0.198, 0, 0.139, 0.31, 0.139, 0.04);
    badge(mic, milk, s * 0.55, 0.327, 0.072, 0.126);
  }
  cyl(mic, gold, 0, -0.55, 0, 0.087, 0.09, 0.496);
}
function expo(p) {
  base(p, '#ffda78');
  box(p, porcelain, 0, 0.986, 0, 2.46, 1.657, 1.721, 0.08);
  box(p, '#4075cd', 0, 0.952, 0.82, 2.38, 1.39, 0.12, 0.04);
  for (let i of [-1.094, -0.533, 0.533, 1.094]) {
    for (let z of [1, -0.82]) {
      cyl(p, milk, i, 0.927, z, 0.103, 0.129, 1.437, 12);
      for (let y of [0.29, 1.54]) cyl(p, gold, i, y, z, 0.169, 0.169, 0.187, 14);
    }
  }
  door(p, navy, 0, 0.966, 0.636, 1.134);
  box(p, '#ffb32f', 0, 1.766, 0, 2.969, 0.312, 2.43, 0.144);
  box(p, '#3975d9', 0, 1.94, 0, 2.761, 0.176, 2.145, 0.076);
  cyl(p, navy, 0, 2.139, 0, 0.52, 0.591, 0.258);
  cyl(p, gold, 0, 2.284, 0, 0.216, 0.396, 0.172);
  cyl(p, gold, 0, 2.469, 0, 0.121, 0.121, 0.371);
  ball(p, gold, 0, 2.806, 0, 0.53, 0.42, 0.53, 20);
  cyl(p, '#ffbb19', 0, 3.019, 0, 0.634, 0.513, 0.576, 32);
  for (let s of [-1, 1]) {
    hoop(p, gold, s * 0.607, 2.995, 0, 0.27, 0.078, 20);
    pennant(p, 1.096 * s, 2, -0.54, s < 0 ? red : cyan);
  }
  cyl(p, lemon, 0, 3.302, 0, 0.68, 0.68, 0.11, 32);
  star(p, milk, 0, 2.999, 0.623, 0.251);
}
export const models = [home, arcade, lab, cinema, sound, expo];
export function astronaut(p, color = '#2761ce') {
  const body = group(p),
    arms = [],
    legs = [];
  for (let s of [-1, 1]) {
    const leg = group(body, s * 0.122, 0.422, 0);
    legs.push(leg);
    cyl(leg, navy, 0, -0.132, 0, 0.111, 0.094, 0.297, 10);
    box(leg, porcelain, 0, -0.323, 0.038, 0.203, 0.181, 0.323, 0.078);
    box(leg, '#ff9956', 0, -0.375, 0.038, 0.207, 0.089, 0.323, 0.042);
    const arm = group(body, s * 0.274, 0.728, 0);
    arms.push(arm);
    arm.rotation.z = s * 0.158;
    ball(arm, violet, 0, -0.126, 0, 0.115, 0.211, 0.115);
    ball(arm, '#ffae79', 0, -0.31, 0, 0.105, 0.122, 0.105);
  }
  box(body, '#673fc5', 0, 0.619, 0, 0.49, 0.468, 0.376, 0.161);
  box(body, '#28cbc1', 0, 0.65, 0.045, 0.528, 0.405, 0.379, 0.135);
  box(body, lemon, 0, 0.617, 0.235, 0.035, 0.311, 0.015);
  box(body, '#ff8b38', 0, 0.658, -0.245, 0.424, 0.478, 0.203, 0.079);
  box(body, gold, 0, 0.639, -0.34, 0.344, 0.222, 0.104, 0.04);
  ball(body, lilac, 0, 0.839, -0.056, 0.358, 0.162, 0.323);
  const head = group(body, 0, 1.149, 0.013);
  ball(head, '#ffbe8e', 0, 0, 0, 0.408, 0.407, 0.395, 24);
  for (let s of [-1, 1]) {
    ball(head, '#ffae81', s * 0.392, 0.02, 0, 0.091, 0.119, 0.078);
    ball(head, night, s * 0.155, 0.008, 0.361, 0.049, 0.069, 0.028);
    ball(head, milk, s * 0.155 + 0.012, 0.033, 0.387, 0.015);
    ball(head, '#ff8e72', s * 0.232, -0.083, 0.306, 0.068, 0.039, 0.025);
    ball(head, color, s * 0.339, 0.176, 0.112, 0.099, 0.149, 0.11);
  }
  const smile = hoop(head, wood, 0, -0.091, 0.382, 0.063, 0.012, 12, PI);
  smile.rotation.z = PI;
  ball(head, color, 0, 0.239, -0.058, 0.464, 0.339, 0.461, 22);
  for (let i = 0; i < 5; i++) {
    let x = i * 0.14 - 0.286;
    ball(
      head,
      i === 3 ? '#8fe034' : color,
      x,
      0.35 + 0.063 * Math.cos(i),
      0.194,
      0.126,
      0.316,
      0.145,
    ).rotation.z = -0.43;
  }
  ball(head, color, 0, 0.021, -0.228, 0.384, 0.296, 0.243);
  return { body, head, arms, legs };
}

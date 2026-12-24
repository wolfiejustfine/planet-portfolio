import { PI, tau, group, mesh, box, cyl, rod, hoop, badge, ball, star, solid } from './shapes.js';
import { glass, stone } from './paint.js';
import { bobLamp } from './square.js';
import postBytes from './stanchion.glb';
import { led, sign } from './signs.js';

const cream = '#fff4cc',
  white = '#fffbee',
  brass = '#ffb337',
  honey = '#ffe379',
  dark = '#211d4d',
  sky = '#53e6fa',
  rose = '#ff538c',
  coral = '#f0434e';
const bulb = led('#ffe996'),
  tube = led('#7cffff');
const barrier = bobLamp(postBytes, ['#26365a', brass, honey]);
const sides = [-1, 1];
function rivet(p, x, y, z, r = 0.026, c = brass) {
  ball(p, c, x, y, z, r, r, r * 0.75, 6);
}
function strip(p, c, x, y, z, w, h = 0.038, d = 0.041) {
  return box(p, c, x, y, z, w, h, d);
}
// Stone plinths follow the same footprint and collision radius as the original buildings.
function foundation(site, accent, cap) {
  const p = group(site);
  p.scale.z = 0.833;
  cyl(p, stone('#996a53'), 0, -0.116, 0, 1.76, 1.62, 0.45, 32);
  cyl(p, stone(cap), 0, 0.097, 0, 1.78, 1.78, 0.108, 40);
  cyl(p, stone(cream), 0, 0.152, 0, 1.708, 1.708, 0.044, 40);
  for (let i = 0; i < 32; i++) {
    const block = group(p);
    block.rotation.y = (i * tau) / 32;
    box(
      block,
      stone(['#dfac77', '#ecc684', '#efb580', '#ffda94'][i % 4]),
      0,
      -0.046,
      1.706,
      0.333,
      0.15,
      0.113,
    );
    box(block, stone(i % 2 ? cap : cream), 0, 0.174, 1.586, 0.303, 0.026, 0.173);
  }
  cyl(p, accent, 0, 0.175, 0, 1.492, 1.492, 0.022, 40);
}
function stair(p, runner) {
  for (let j = 0; j < 3; j++) {
    const y = 0.177 - j * 0.114,
      pos = 1.407 + j * 0.217,
      width = 1.08 + j * 0.119;
    box(p, stone('#966448'), 0, y - 0.127, pos, width, 0.221, 0.37, 0.025);
    box(p, stone(cream), 0, y, pos, width + 0.06, 0.067, 0.37, 0.023);
    if (runner) {
      box(p, runner, 0, y + 0.037, pos - 0.009, 0.63, 0.014, 0.411);
      box(p, runner, 0, y - 0.022, pos + 0.19, 0.63, 0.133, 0.02);
      for (const s of sides) box(p, brass, s * 0.28, y + 0.048, pos - 0.011, 0.018, 0.006, 0.412);
    }
  }
}
function portal(p, z, frame, tint, { w = 0.895, h = 1.18, split = true, carpet = null } = {}) {
  const b = 0.188,
    y = b + h / 2;
  box(p, frame, 0, y, z, w + 0.21, h + 0.155, 0.23, 0.074);
  box(p, dark, 0, y, z + 0.092, w + 0.09, h + 0.055, 0.118, 0.043);
  const width = split ? w / 2 : w;
  for (let s of split ? sides : [1]) {
    const x = split ? s * w * 0.255 : 0;
    box(p, tint, x, y, z + 0.146, width - 0.013, h, 0.088, 0.022);
    const win = group(p, x, b + 0.642 * h, z + 0.201);
    box(win, frame, 0, 0, 0, width - 0.073, h * 0.565, 0.04, 0.019);
    box(win, glass, 0, 0, 0.022, width - 0.119, h * 0.514, 0.036, 0.012);
    for (const [a, dy] of [
      [-0.025, 0.082],
      [0.04, 0.013],
    ])
      strip(win, '#e1fcff', a, dy, 0.043, 0.15, 0.018, 0.005);
    win.children.slice(-2).forEach((o) => (o.rotation.z = 0.87));
    box(p, dark, x, b + 0.169 * h, z + 0.193, width - 0.096, 0.197, 0.025, 0.012);
    box(p, tint, x, b + 0.172 * h, z + 0.207, width - 0.129, 0.155, 0.018);
    const k = split ? s * 0.074 : w * 0.32;
    for (let dy of [-0.081, 0.081]) rivet(p, k, y - 0.134 + dy, z + 0.256, 0.033, honey);
    rod(p, brass, [k, y - 0.225, z + 0.268], [k, y - 0.041, z + 0.268], 0.021);
  }
  stair(p, carpet);
}
function ropes(p, z) {
  for (const s of sides) {
    const a = [s * 0.594, 0.186, z],
      b = [s * 0.597, -0.019, 1.861];
    for (const pt of [a, b]) {
      const h = group(p, ...pt);
      for (const [g, m] of barrier) mesh(h, g, m);
    }
    let prev;
    for (let j = 0; j <= 7; j++) {
      const k = j / 7;
      const q = [s * (0.594 + 0.003 * k), 0.582 - 0.205 * k - 0.134 * Math.sin(PI * k), z + (1.861 - z) * k];
      if (j) rod(p, '#c32244', prev, q, 0.032, 7);
      prev = q;
    }
  }
}
function frame(p, art, x, y, z, w, h, rim) {
  box(p, dark, x, y, z, w + 0.112, h + 0.107, 0.067, 0.029);
  box(p, rim, x, y, z + 0.041, w + 0.083, h + 0.082, 0.062, 0.025);
  sign(p, art, x, y, z + 0.075, w, h);
  strip(p, cream, x, y - h / 2 - 0.055, z + 0.041, w + 0.122, 0.044, 0.133);
}
function rear(p, color, tint, width, art) {
  // Details also face out onto the woodland trail.
  for (const s of [-1, 1, 0]) {
    const wall = group(p);
    wall.rotation.y = s ? (s * PI) / 2 : PI;
    const z = s ? width : 0.947;
    if (!s) {
      box(wall, tint, 0, 0.937, z, 2.25, 1.27, 0.1, 0.041);
      frame(wall, art, 0, 0.95, z + 0.074, 0.66, 0.68, cream);
    }
    for (const j of sides) {
      const x = j * (s ? 0.397 : 0.817);
      box(wall, color, x, 0.99, z, 0.606, 0.943, 0.127, 0.057);
      box(wall, dark, x, 1, z + 0.056, 0.494, 0.749, 0.057, 0.024);
      box(wall, glass, x, 1, z + 0.079, 0.435, 0.693, 0.037);
      strip(wall, cream, x, 1, z + 0.112, 0.464, 0.036);
      strip(wall, cream, x, 1, z + 0.118, 0.029, 0.717);
      strip(wall, tint, x, 0.586, z + 0.11, 0.57, 0.075, 0.165);
      strip(wall, tint, x, 1.418, z + 0.11, 0.57, 0.075, 0.165);
    }
  }
}
function flowerpot(p, x, z, tint) {
  const a = group(p, x, 0.166, z);
  cyl(a, stone('#af5441'), 0, 0.086, 0, 0.144, 0.103, 0.221, 8);
  cyl(a, stone('#df7155'), 0, 0.182, 0, 0.158, 0.158, 0.059, 10);
  cyl(a, '#703833', 0, 0.216, 0, 0.134, 0.134, 0.019, 10);
  for (let i = 0; i < 6; i++) {
    const t = (i * tau) / 6,
      b = group(a);
    b.rotation.y = t;
    ball(b, i % 2 ? '#4b993a' : '#87c43b', 0.07, 0.277, 0, 0.058, 0.168, 0.051, 5).rotation.z = -0.66;
    if (i % 2) {
      ball(b, tint, 0.082, 0.39, 0, 0.07, 0.07, 0.065, 6);
      ball(b, honey, 0.12, 0.43, 0, 0.036, 0.03, 0.035, 5);
    }
  }
}
function arcade(p) {
  const plum = '#5232ab',
    pink = led('#ff5aa1');
  foundation(p, '#6651b2', '#ebc5fa');
  box(p, stone('#6544c7'), 0, 0.984, 0, 2.593, 1.648, 1.878, 0.16);
  rear(p, plum, dark, 1.286, 'heart');
  box(p, '#2d2167', 0, 0.315, 0, 2.637, 0.265, 1.916, 0.065);
  box(p, pink, 0, 0.392, 0, 2.644, 0.042, 1.929);
  for (const s of sides) {
    const cabinet = group(p, s * 0.925, 0.189, 0.966);
    cabinet.rotation.y = -s * 0.12;
    box(cabinet, dark, 0, 0.674, 0, 0.652, 1.352, 0.428, 0.071);
    box(cabinet, plum, 0, 0.298, 0.188, 0.538, 0.525, 0.174, 0.046);
    for (const side of sides) {
      strip(cabinet, side * s > 0 ? pink : tube, 0.289 * side, 0.727, 0.219, 0.039, 1.146);
      rivet(cabinet, side * 0.192, 0.215, 0.282);
    }
    box(cabinet, s < 0 ? rose : sky, 0, 1.288, 0.199, 0.625, 0.166, 0.202, 0.04);
    for (let j = 0; j < 3; j++) strip(cabinet, bulb, 0.143 * (j - 1), 1.284, 0.304, 0.08, 0.046);
    frame(cabinet, s < 0 ? 'heart' : 'rocket', 0, 0.928, 0.205, 0.41, 0.376, s < 0 ? '#ff8bc8' : '#64dcff');
    box(cabinet, s < 0 ? rose : sky, 0, 0.588, 0.298, 0.636, 0.126, 0.408, 0.045);
    rod(cabinet, white, [-0.135, 0.632, 0.418], [-0.16, 0.779, 0.418], 0.02);
    ball(cabinet, coral, -0.16, 0.794, 0.418, 0.061, 0.061, 0.061, 8);
    for (const j of [0, 1])
      cyl(cabinet, j ? dark : brass, 0.086 + j * 0.091, 0.67, 0.424, 0.04, 0.042, 0.044, 9);
    box(cabinet, dark, 0, 0.306, 0.284, 0.14, 0.164, 0.035, 0.01);
    strip(cabinet, bulb, 0, 0.328, 0.307, 0.083, 0.024);
  }
  portal(p, 0.978, '#7beeff', '#4432a8');
  box(p, dark, 0, 1.735, 0, 2.96, 0.417, 2.205, 0.122);
  for (const y of [1.587, 1.903]) box(p, y > 1.8 ? tube : pink, 0, y, 0, 2.985, 0.053, 2.23, 0.024);
  box(p, plum, 0, 1.968, 0, 2.75, 0.116, 2.019, 0.051);
  box(p, '#eb4696', 0, 1.746, 1.135, 2.407, 0.467, 0.156, 0.072);
  sign(p, 'arcade', 0, 1.75, 1.216, 2.29, 0.369);
  for (const s of sides) {
    star(p, bulb, s * 1.319, 1.743, 1.113, 0.113);
    for (let j = 0; j < 3; j++) strip(p, tube, s * (0.337 + j * 0.123), 2.073, 0.099, 0.098, 0.195, 0.143);
  }
  gamepad(p);
}
function lab(p) {
  const jade = '#149b92',
    enamel = '#133c62';
  foundation(p, '#89d6de', '#8ae1df');
  cyl(p, stone('#fff8d9'), 0, 0.934, 0, 1.256, 1.31, 1.5, 36);
  cyl(p, enamel, 0, 1.053, 0, 1.302, 1.333, 0.78, 36);
  for (const [y, c, r, h] of [
    [0.33, jade, 1.374, 0.151],
    [0.453, brass, 1.344, 0.062],
    [0.689, cream, 1.35, 0.105],
    [1.41, brass, 1.35, 0.07],
    [1.505, jade, 1.417, 0.159],
    [1.626, enamel, 1.346, 0.119],
    [1.684, tube, 1.318, 0.043],
  ])
    cyl(p, c, 0, y, 0, r, r, h, 40);
  for (let j = 0; j < 18; j++) {
    const w = group(p);
    w.rotation.y = (tau * j) / 18;
    box(w, glass, 0, 1.049, 1.317, 0.36, 0.564, 0.033, 0.014);
    for (const s of sides) strip(w, cream, s * 0.207, 1.029, 1.317, 0.035, 0.65);
    strip(w, enamel, 0, 1.217, 1.344, 0.393, 0.042);
    rivet(w, 0, 0.33, 1.377, 0.028, cream);
    if (j % 3 === 0) strip(w, tube, 0, 0.534, 1.312, 0.219, 0.049);
  }
  const dome = group(p, 0, 1.548, 0);
  ball(dome, '#22bfb8', 0, 0, 0, 1.265, 1.151, 1.265, 36);
  for (let i = 0; i < 5; i++) {
    const rib = group(dome);
    rib.rotation.y = ((i + 0.5) * PI) / 5;
    const ring = hoop(rib, i === 2 ? cream : '#148484', 0, 0, 0, 1.266, 0.034, 24, PI);
    ring.scale.y = 0.913;
  }
  cyl(p, jade, 0, 2.65, 0, 0.396, 0.523, 0.156);
  cyl(p, cream, 0, 2.744, 0, 0.349, 0.415, 0.058);
  for (const s of sides) {
    const pipe = group(p);
    pipe.rotation.y = s * 0.77;
    cyl(pipe, enamel, 0, 0.345, 1.342, 0.17, 0.188, 0.32, 12);
    cyl(pipe, led(s < 0 ? '#50fff1' : '#b4fa6b'), 0, 0.864, 1.389, 0.138, 0.138, 0.727, 12);
    for (let i = 0; i < 4; i++)
      rivet(pipe, -0.072 + 0.035 * (i % 3), 0.599 + i * 0.164, 1.521, 0.024 + i * 0.004, white);
    for (const y of [0.51, 1.221]) cyl(pipe, brass, 0, y, 1.378, 0.172, 0.172, 0.072, 12);
    rod(pipe, white, [0, 1.23, 1.349], [0, 1.465, 1.144], 0.083, 10);
    const x = 0.94 * s;
    rod(p, enamel, [x, 1.731, -0.176], [x, s < 0 ? 2.795 : 2.58, -0.176], 0.035);
    for (let j = 0; j < 2; j++) cyl(p, brass, x, 2.336 + 0.099 * j, -0.176, 0.074, 0.074, 0.052, 10);
    ball(p, bulb, x, s < 0 ? 2.817 : 2.615, -0.176, 0.098);
  }
  box(p, enamel, 0, 0.86, 1.239, 1.132, 1.371, 0.358, 0.136);
  box(p, white, 0, 0.787, 1.416, 0.976, 1.241, 0.147, 0.072);
  box(p, '#2184ab', 0, 0.78, 1.48, 0.834, 1.183, 0.085, 0.039);
  badge(p, enamel, 0, 0.964, 1.52, 0.306, 0.064);
  badge(p, glass, 0, 0.964, 1.571, 0.231, 0.048);
  hoop(p, brass, 0, 0.964, 1.59, 0.257, 0.038, 24);
  for (let i = 0; i < 8; i++)
    rivet(p, 0.258 * Math.cos((i * PI) / 4), 0.964 + 0.258 * Math.sin((i * PI) / 4), 1.628, 0.019, cream);
  for (let j = 0; j < 2; j++)
    strip(
      p,
      white,
      -0.066 + 0.069 * j,
      1.023 - 0.019 * j,
      1.598,
      0.148 - j * 0.056,
      0.015,
      0.004,
    ).rotation.z = 1.01;
  for (let i = 0; i < 3; i++) strip(p, enamel, -0.071, 0.348 + i * 0.062, 1.536, 0.364, 0.026);
  rivet(p, 0.291, 0.591, 1.553, 0.067, honey);
  stair(p);
  box(p, cream, 0, 1.55, 1.358, 2.083, 0.388, 0.332, 0.094);
  sign(p, 'lab', 0, 1.551, 1.527, 1.954, 0.302);
  const crest = group(p, 0, 2.04, 1.161);
  crest.rotation.x = -0.475;
  badge(crest, enamel, 0, 0, 0, 0.304, 0.107);
  hoop(crest, brass, 0, 0, 0.068, 0.291, 0.025, 23);
  for (let j = 0; j < 3; j++) {
    const orbit = hoop(crest, tube, 0, 0, 0.079, 0.218, 0.014, 24);
    orbit.scale.y = 0.47;
    orbit.rotation.z = (j * PI) / 3;
  }
  ball(crest, brass, 0, 0, 0.099, 0.071);
  telescope(p);
}

function cinema(p) {
  const wine = '#8c1f3a';
  foundation(p, wine, '#f8c46c');
  box(p, stone('#e4384b'), 0, 1.01, 0, 2.639, 1.72, 1.888, 0.164);
  rear(p, wine, brass, 1.308, 'flight');
  for (const s of sides) {
    flowerpot(p, 1.112 * s, 1.075, cream);
    const x = s * 1.227;
    box(p, wine, x, 1, 0, 0.359, 1.61, 1.977, 0.103);
    for (const a of [-1, 0, 1]) strip(p, a ? brass : bulb, x + 0.068 * a, 0.98, 1.003, 0.034, 1.576);
    frame(p, s < 0 ? 'flight' : 'orbit', s * 0.865, 0.868, 0.97, 0.43, 0.796, honey);
    strip(p, wine, s * 0.86, 0.336, 0.975, 0.6, 0.186, 0.134);
  }
  portal(p, 0.994, brass, '#882642', { w: 0.921, h: 1.074, carpet: '#d82a43' });
  ropes(p, 1.186);
  // Stepped art-deco canopy with a double row of chasing bulbs.
  box(p, wine, 0, 1.779, 0, 2.931, 0.307, 2.13, 0.124);
  box(p, brass, 0, 1.956, 0, 2.751, 0.098, 2.037, 0.048);
  box(p, wine, 0, 2.026, 0, 2.597, 0.098, 1.915, 0.031);
  const canopy = group(p, 0, 1.682, 1.203);
  box(canopy, wine, 0, 0, 0, 2.94, 0.571, 0.639, 0.081);
  for (const s of sides) {
    box(canopy, brass, 0, s * 0.276, 0, 2.998, 0.116, 0.681, 0.048);
    for (let i = 0; i < 15; i++) rivet(canopy, (i - 7) * 0.192, s * 0.273, 0.356, 0.049, bulb);
    for (let j = 0; j < 3; j++) strip(canopy, brass, s * 1.168, (j - 1) * 0.118, 0.341, 0.435, 0.048);
    star(canopy, bulb, s * 1.166, 0, 0.368, 0.151);
  }
  box(canopy, brass, 0, 0, 0.331, 1.93, 0.529, 0.101, 0.039);
  sign(canopy, 'cinema', 0, 0.007, 0.384, 1.829, 0.426);
  popcorn(p);
}
function sound(p) {
  const grape = '#502b8a',
    pink = '#ee599e';
  foundation(p, '#793492', '#fcafbd');
  box(p, stone('#8f54ce'), 0, 0.97, 0, 2.47, 1.629, 1.912, 0.205);
  rear(p, grape, pink, 1.22, 'wave');
  box(p, grape, 0, 0.352, 0, 2.58, 0.313, 1.926, 0.07);
  portal(p, 0.98, '#ffc460', '#c73779', { w: 0.829, h: 1.067 });
  for (const s of sides) {
    flowerpot(p, s * 1.335, 0.462, '#ffb9cf');
    const speaker = group(p, s * 0.945, 0.912, 0.852);
    speaker.rotation.y = -s * 0.195;
    box(speaker, grape, 0, 0, 0, 0.742, 1.469, 0.723, 0.112);
    box(speaker, dark, 0, 0, 0.303, 0.678, 1.387, 0.211, 0.085);
    for (const y of [-0.576, 0.576]) for (const x of [-0.241, 0.241]) rivet(speaker, x, y, 0.414, 0.021);
    for (const [y, r] of [
      [-0.195, 0.247],
      [0.339, 0.149],
    ]) {
      badge(speaker, '#413582', 0, y, 0.409, r, 0.069);
      hoop(speaker, led('#ff81cd'), 0, y, 0.453, r, 0.022, 24);
      hoop(speaker, '#13122e', 0, y, 0.461, r * 0.727, 0.034, 20);
      ball(speaker, s < 0 ? tube : bulb, 0, y, 0.479, r * 0.424, r * 0.424, r * 0.259, 12);
      rivet(speaker, -0.036, y + 0.025, 0.544, 0.017, white);
    }
    for (let i = 0; i < 5; i++) {
      strip(speaker, brass, (i - 2) * 0.061, -0.554, 0.412, 0.034, 0.044);
    }
  }
  box(p, dark, 0, 1.736, 0, 2.956, 0.43, 2.372, 0.158);
  for (const y of [1.573, 1.917]) box(p, led('#fa6bb1'), 0, y, 0, 2.968, 0.068, 2.389, 0.034);
  box(p, stone('#bc74f0'), 0, 1.977, 0, 2.763, 0.137, 2.157, 0.054);
  box(p, dark, 0, 1.756, 1.159, 2.832, 0.485, 0.214, 0.087);
  sign(p, 'studio', 0, 1.763, 1.269, 1.977, 0.348);
  for (const s of sides)
    for (let j = 0; j < 5; j++) {
      const h = [0.091, 0.211, 0.303, 0.216, 0.148][j];
      strip(p, j % 2 ? tube : led('#ff7bed'), s * (1.025 + j * 0.071), 1.753, 1.278, 0.037, h);
    }
  // Short keyboard canopy.
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 0.123;
    box(p, white, x, 1.437, 1.128, 0.117, 0.091, 0.395, 0.013);
    if ([0, 1, 3, 4, 5, 7].includes(i)) box(p, dark, x + 0.062, 1.418, 1.303, 0.059, 0.113, 0.171, 0.011);
  }
  cyl(p, grape, 0, 2.058, 0, 0.521, 0.626, 0.123);
  cyl(p, brass, 0, 2.133, 0, 0.38, 0.453, 0.082);
  for (const s of sides) {
    const note = group(p, s * 0.932, 2.263, -0.094);
    note.rotation.z = -0.23;
    ball(note, s < 0 ? tube : bulb, 0, 0, 0, 0.156, 0.108, 0.073, 9);
    rod(note, cream, [0.125, 0, 0], [0.125, 0.483, 0], 0.024);
    box(note, cream, 0.21, 0.401, 0, 0.195, 0.133, 0.064, 0.022).rotation.z = -0.26;
  }
  microphone(p);
}
function expo(p) {
  const royal = '#224eac';
  foundation(p, '#d99643', '#ffe3a1');
  box(p, stone(white), 0, 0.968, 0, 2.537, 1.622, 1.856, 0.107);
  rear(p, royal, brass, 1.247, 'sun');
  box(p, royal, 0, 0.976, 0.917, 2.47, 1.384, 0.155, 0.069);
  portal(p, 1.01, cream, royal, { w: 0.769, h: 1.157, carpet: '#cd2941' });
  ropes(p, 1.29);
  for (let s of sides) {
    flowerpot(p, s * 0.917, 1.157, '#ff5389');
    frame(p, s < 0 ? 'moon' : 'sun', s * 0.913, 0.907, 1.003, 0.323, 0.701, honey);
    for (let x of [0.617, 1.212]) {
      const h = group(p, s * x, 0, 1.092);
      cyl(h, stone(white), 0, 0.945, 0, 0.084, 0.109, 1.348, 12);
      for (const y of [0.288, 1.567]) {
        box(h, stone(cream), 0, y, 0, 0.26, 0.136, 0.286, 0.024);
        cyl(h, brass, 0, y < 1 ? 0.397 : 1.449, 0, 0.132, 0.136, 0.082, 12);
        cyl(h, brass, 0, y < 1 ? 0.464 : 1.382, 0, 0.105, 0.106, 0.022, 12);
      }
    }
  }
  box(p, brass, 0, 1.74, 0, 2.996, 0.256, 2.468, 0.086);
  box(p, stone(cream), 0, 1.869, 0, 3.027, 0.111, 2.486, 0.031);
  for (let j = 0; j < 21; j++) strip(p, honey, (j - 10) * 0.135, 1.738, 1.24, 0.068, 0.123, 0.064);
  box(p, royal, 0, 1.76, 1.237, 2.324, 0.355, 0.195, 0.066);
  sign(p, 'expo', 0, 1.764, 1.336, 1.796, 0.277);
  for (let s of sides) star(p, bulb, s * 1.022, 1.759, 1.339, 0.097);
  box(p, royal, 0, 1.996, 0, 2.733, 0.166, 2.11, 0.048);
  box(p, brass, 0, 2.064, 0, 2.533, 0.064, 1.979, 0.025);
  for (const s of sides) {
    const banner = group(p, s * 1.06, 2.059, -0.382);
    cyl(banner, brass, 0, 0.485, 0, 0.024, 0.029, 0.97, 9);
    ball(banner, honey, 0, 0.995, 0, 0.055);
    const flag = solid(
      banner,
      s < 0 ? coral : sky,
      [
        [0, 0],
        [0.457, 0],
        [0.342, -0.157],
        [0.457, -0.319],
        [0, -0.319],
      ],
      0.02,
      0.009,
    );
    flag.position.set(0, 0.916, 0);
    flag.scale.x = s;
    star(banner, white, 0.154 * s, 0.759, 0.033, 0.081);
  }
  trophy(p);
}
export const venues = [arcade, lab, cinema, sound, expo];

const milk = white,
  porcelain = '#f5fbff',
  gold = '#ffae18',
  lemon = '#fff07d',
  red = coral,
  berry = '#c8314c',
  blue = '#2f76df',
  cyan = sky,
  navy = '#253469',
  night = dark,
  violet = '#7953e7';
function gamepad(p) {
  const pad = group(p, 0, 2.531, 0);
  pad.rotation.x = -0.234;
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
      0.319,
      0.1,
      0.102,
    );
  for (let x of [-0.091, 0.091]) badge(pad, violet, x, -0.1, 0.275, 0.047);

  box(p, '#402977', 0, 2.139, 0, 1.546, 0.247, 0.322, 0.053);
  for (const s of sides) {
    badge(pad, dark, s * 0.26, -0.136, 0.281, 0.115, 0.029);
    badge(pad, '#655aad', s * 0.26, -0.136, 0.314, 0.081, 0.058);
    box(pad, dark, s * 0.611, 0.485, -0.053, 0.412, 0.154, 0.29, 0.061);
  }
  for (let i = 0; i < 4; i++) rivet(pad, -0.064 + i * 0.043, 0.221, 0.275, 0.013, dark);
}
function telescope(p) {
  const t = group(p, 0.541, 2.617, 0.262);
  t.rotation.z = -1.02;
  t.rotation.x = 0.59;
  cyl(t, blue, 0, 0, 0, 0.31, 0.215, 1.55, 20);
  for (let y of [0.52, -0.1, -0.54]) cyl(t, porcelain, 0, y, 0, 0.333, 0.33, 0.135);
  cyl(t, navy, 0, 0.82, 0, 0.41, 0.41, 0.37);
  cyl(t, gold, 0, 1, 0, 0.435, 0.435, 0.12);
  cyl(t, night, 0, 1.07, 0, 0.354, 0.354, 0.03);
  ball(t, cyan, 0, 1.091, 0, 0.275, 0.069, 0.275);

  for (const y of [0.887, 1.077]) cyl(t, honey, 0, y, 0, 0.423, 0.423, 0.024, 20);
  ball(t, white, -0.066, 1.159, 0.088, 0.074, 0.013, 0.046, 8);
  for (const s of sides) badge(t, brass, s * 0.259, 0.144, 0.123, 0.052);
}
function popcorn(p) {
  const bucket = group(p, 0, 2.548, 0);
  bucket.rotation.z = 0.15;
  cyl(bucket, milk, 0, 0, 0, 0.637, 0.455, 1.09, 24);
  for (let i = 0; i < 9; i++) {
    let f = group(bucket);
    f.rotation.y = (i * tau) / 9;
    box(f, red, 0, 0, 0.545, 0.193, 1.028, 0.041, 0.02).rotation.x = 0.167;
  }
  cyl(bucket, red, 0, 0.51, 0, 0.68, 0.68, 0.097);
  badge(bucket, gold, 0, 0.05, 0.599, 0.28);
  star(bucket, milk, 0, 0.06, 0.635, 0.189);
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

  cyl(bucket, red, 0, -0.483, 0, 0.508, 0.486, 0.086, 24);
  cyl(bucket, cream, 0, 0.563, 0, 0.695, 0.695, 0.067, 28);
  for (let j = 0; j < 21; j++) {
    const a = j * 2.39,
      r = 0.145 * Math.sqrt(j);
    ball(
      bucket,
      j % 3 === 0 ? '#ffcd56' : cream,
      r * Math.sin(a),
      1.013 - 0.56 * r,
      r * Math.cos(a),
      0.171,
      0.177,
      0.182,
      7,
    );
  }
}
function microphone(p) {
  const mic = group(p, 0, 2.639, 0);
  mic.rotation.z = -0.249;
  mic.rotation.x = -0.158;
  box(mic, '#ff83b7', 0, 0.293, 0, 0.789, 1.323, 0.76, 0.361);
  for (let j = 0; j < 4; j++) box(mic, dark, 0, 0.09 + j * 0.154, 0.368, 0.463, 0.051, 0.056, 0.02);
  hoop(mic, gold, 0, 0.1, 0, 0.547, 0.072, 22, PI).rotation.z = PI;
  for (let s of [-1, 1]) {
    box(mic, gold, s * 0.548, 0.198, 0, 0.139, 0.31, 0.139, 0.04);
    badge(mic, milk, s * 0.55, 0.327, 0.072, 0.126);
  }
  cyl(mic, gold, 0, -0.55, 0, 0.087, 0.09, 0.496);

  for (let j = 0; j < 5; j++)
    box(mic, berry, (j - 2) * 0.092, 0.762, 0.312, 0.035, 0.15, 0.051, 0.016).rotation.x = -0.36;
  badge(mic, brass, 0, -0.134, 0.344, 0.088);
  badge(mic, cream, 0, -0.134, 0.379, 0.052);
}
function trophy(p) {
  cyl(p, navy, 0, 2.139, 0, 0.52, 0.591, 0.258);
  cyl(p, gold, 0, 2.284, 0, 0.216, 0.396, 0.172);
  cyl(p, gold, 0, 2.469, 0, 0.121, 0.121, 0.371);
  ball(p, gold, 0, 2.806, 0, 0.53, 0.42, 0.53, 20);
  cyl(p, '#ffbb19', 0, 3.019, 0, 0.634, 0.513, 0.576, 32);
  for (let s of [-1, 1]) {
    hoop(p, gold, s * 0.607, 2.995, 0, 0.27, 0.078, 20);
  }
  cyl(p, lemon, 0, 3.302, 0, 0.68, 0.68, 0.11, 32);
  star(p, milk, 0, 2.999, 0.623, 0.251);

  cyl(p, '#c87326', 0, 3.368, 0, 0.552, 0.552, 0.016, 32);
  cyl(p, brass, 0, 3.38, 0, 0.447, 0.441, 0.014, 28);
  cyl(p, honey, 0, 2.668, 0, 0.369, 0.322, 0.063, 20);
  for (const s of sides)
    for (let j = 0; j < 4; j++) {
      const a = 0.39 + j * 0.23;
      ball(
        p,
        '#ffe774',
        s * 0.471 * Math.sin(a),
        3.152 - 0.453 * Math.cos(a),
        0.508 - 0.067 * j,
        0.054,
        0.107,
        0.041,
        6,
      ).rotation.z = -s * (a + 0.58);
    }
}

import * as T from 'three';
import {
  PI,
  tau,
  mesh,
  group,
  box,
  cyl,
  rod,
  hoop,
  star,
  ball,
  solid,
  badge,
  special,
} from './shapes.js';
import { cedar, post, stone, paint, glass, dice } from './paint.js';
const cream = '#fff2ca',
  shell = '#fff9e6',
  gold = '#ffbd32',
  slate = '#234059',
  beam = '#884431',
  dark = '#693632',
  jade = '#13968d';
let r;
const nameMap = paint(768, 160, () => {});
const nameInk = special(new T.MeshBasicMaterial({ map: nameMap, alphaTest: 0.36 }), false);
export function signName(name) {
  const c = nameMap.image.getContext('2d');
  c.clearRect(0, 0, 768, 160);
  c.fillStyle = '#fffbda';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '1000 113px nunito, sans-serif';
  if (c.measureText(name).width > 980 && name.includes(' ')) {
    const pieces = name.split(/\s+/),
      cut = Math.ceil(pieces.length / 2);
    c.font = '1000 77px nunito, sans-serif';
    c.fillText(pieces.slice(0, cut).join(' '), 384, 46, 730);
    c.fillText(pieces.slice(cut).join(' '), 384, 116, 730);
  } else c.fillText(name, 384, 89, 737);
  nameMap.needsUpdate = true;
}
function windowFrame(p, x) {
  const w = group(p, x, 1.016, 0.959);
  for (let s of [-1, 1]) {
    const panel = group(w, 0.34 * s, 0, 0);
    panel.rotation.y = -s * 0.18;
    box(panel, post('#288680'), 0, 0, 0, 0.138, 0.604, 0.058, 0.019);
    for (let j = 0; j < 5; j++) box(panel, '#51b995', 0, j * 0.113 - 0.23, 0.035, 0.149, 0.065, 0.035, 0.013);
  }
  box(w, cedar(beam), 0, 0, 0, 0.595, 0.736, 0.143, 0.044);
  box(w, cream, 0, 0, 0.05, 0.548, 0.68, 0.109, 0.032);
  box(w, slate, 0, 0, 0.107, 0.46, 0.59, 0.038, 0.015);
  box(w, glass, 0, 0, 0.133, 0.418, 0.543, 0.022, 0.01);
  box(w, cream, 0, 0, 0.151, 0.039, 0.561, 0.023);
  box(w, cream, 0, 0.057, 0.154, 0.44, 0.038, 0.024);
  box(w, cedar('#c0663c'), 0, 0.362, 0.069, 0.688, 0.073, 0.189, 0.026);
  box(w, cream, 0, -0.349, 0.075, 0.652, 0.086, 0.273, 0.024);
}
function planter(p, x, y, z, width) {
  const a = group(p, x, y, z);
  box(a, cedar('#984235'), 0, 0, 0, width, 0.19, 0.33, 0.041);
  box(a, cedar('#e97741'), 0, 0.075, 0, width + 0.046, 0.067, 0.384, 0.029);
  for (const s of [-1, 1]) box(a, '#ffb058', s * width * 0.352, 0, 0.169, 0.058, 0.181, 0.019);
  for (let i = 0; i < 6; i++) {
    let f = group(a, (i / 5 - 0.5) * width * 0.834, 0.121, (r() - 0.5) * 0.107);
    for (let s of [-1, 1])
      ball(f, i % 2 ? '#3cae53' : '#8aca3d', s * 0.047, 0.03, 0, 0.055, 0.151, 0.089, 6).rotation.z =
        -s * 0.74;
    const bloom = group(f, 0, 0.164 + r() * 0.083, 0.066);
    const c = ['#ff5982', '#fff3c9', '#ffad29', '#ff5366', '#ffe5f8', '#fc7351'][i];
    for (let j = 0; j < 5; j++)
      ball(
        bloom,
        c,
        0.054 * Math.cos((j * tau) / 5),
        0.054 * Math.sin((j * tau) / 5),
        0,
        0.045,
        0.045,
        0.033,
        5,
      );
    ball(bloom, gold, 0, 0, 0.031, 0.034, 0.034, 0.025, 6);
  }
}

function mail(p) {
  const m = group(p, 1.376, -0.103, 1.55);
  m.rotateY(-0.376);
  box(m, post(beam), 0, 0.296, 0, 0.112, 0.73, 0.11, 0.016);
  box(m, cedar('#ffc168'), 0, 0.574, 0, 0.354, 0.069, 0.506, 0.031);
  box(m, '#ef4e42', 0, 0.737, 0, 0.325, 0.28, 0.458, 0.101);
  box(m, '#a13b36', 0, 0.74, 0.222, 0.304, 0.248, 0.041, 0.067);
  box(m, '#ff8362', 0, 0.74, 0.248, 0.26, 0.218, 0.044, 0.052);
  box(m, slate, 0, 0.769, 0.277, 0.17, 0.037, 0.021, 0.009);
  box(m, cream, 0, 0.714, 0.281, 0.132, 0.065, 0.016);
  for (const s of [-1, 1])
    box(m, '#d58c63', s * 0.031, 0.728, 0.291, 0.071, 0.011, 0.011).rotation.z = s * 0.48;
  rod(m, gold, [0.177, 0.703, 0], [0.177, 1.042, 0], 0.02);
  box(m, '#ff6246', 0.187, 1.022, 0.071, 0.041, 0.11, 0.164, 0.015);
}
function chimney(p) {
  const g = group(p, 0.851, 2.025, -0.467);
  box(g, '#aa4e3e', 0, 0.392, 0, 0.368, 0.806, 0.417);
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 2; j++) {
      const c = stone(['#ef8251', '#e26442', '#ca5340', '#fa9562'][(i * 3 + j) % 4]);
      const b = group(g, 0, 0.063 + i * 0.134, 0);
      if (i % 2) b.rotation.y = PI / 2;
      box(b, c, (j - 0.5) * 0.211, 0, 0, 0.21, 0.128, 0.433, 0.012);
    }
  }
  box(g, stone('#fff3c9'), 0, 0.841, 0, 0.543, 0.119, 0.559, 0.034);
  box(g, dark, 0, 0.9, 0, 0.344, 0.03, 0.337);
}
function roof(p) {
  for (const s of [-1, 1]) {
    const side = group(p, s * 0.794, 2.158, 0);
    side.rotation.z = -s * 0.626;
    box(side, cedar(dark), 0, 0, 0, 2.076, 0.164, 2.407, 0.045);
    for (let row = 0; row < 6; row++) {
      const off = row % 2,
        cols = 8 + off;
      for (let j = 0; j < cols; j++) {
        let w = 0.31,
          z = (j - (cols - 1) / 2) * 0.314;
        if (off && (j === 0 || j === cols - 1)) {
          w = 0.153;
          z -= Math.sign(z) * 0.078;
        }
        let c = ['#fa6331', '#ff8243', '#ff7542', '#ee5432', '#ff9952'][Math.floor(r() * 5)];
        box(
          side,
          stone(c),
          s * (row - 2.5) * 0.33,
          0.124 + r() * 0.017,
          z,
          0.414,
          0.126,
          w,
          0.044,
        ).rotation.z = 0.15 * s;
      }
    }
    for (const z of [-1.25, 1.25]) {
      box(side, cedar('#a5462a'), 0, -0.008, z, 2.109, 0.209, 0.118, 0.043);
      box(side, cedar(cream), 0, -0.053, z * 1.04, 2.136, 0.129, 0.072, 0.034);
      box(side, cedar('#ff914a'), 0, 0.078, z * 1.035, 2.129, 0.105, 0.108, 0.031);
    }
    box(side, cedar(beam), s * 1.013, -0.009, 0, 0.119, 0.171, 2.61, 0.043);
  }
  for (let i = 0; i < 9; i++) {
    let c = cyl(p, stone(i % 2 ? '#ff8845' : '#ff9b4e'), 0, 2.824, 0.295 * (i - 4), 0.135, 0.152, 0.316, 10);
    c.rotation.x = PI / 2;
  }
}
export function home(p, level) {
  r = dice(927);
  const attic = group(p,0,level >= 3 ? 1.02 : 0,0);
  cyl(p, stone('#ac6a44'), 0, -0.132, 0, 1.769, 1.744, 0.269, 48);
  cyl(p, stone('#f7cf8e'), 0, 0.008, 0, 1.751, 1.777, 0.077, 48);
  for (let i = 0; i < 28; i++) {
    const a = group(p);
    a.rotation.y = (tau * i) / 28;
    box(a, stone(['#e39e71', '#ffd09c', '#f8b882'][i % 3]), 0, -0.059, 1.709, 0.372, 0.23, 0.151, 0.033);
  }
  for (let i = 0; i < 3; i++)
    box(
      p,
      stone(i % 2 ? '#ffdda0' : '#fff0c8'),
      0,
      0.131 - i * 0.105,
      1.188 + i * 0.287,
      1.052 + 0.153 * i,
      0.199,
      0.415,
      0.039,
    );
  box(p, stone('#bf7755'), 0, 0.217, 0, 2.658, 0.351, 1.895, 0.049);
  box(p, '#ffcf83', 0, 0.995, 0, 2.524, 1.363, 1.809, 0.037);
  let wall = solid(
    attic,
    stone('#ffda93'),
    [
      [-1.326, 0],
      [1.326, 0],
      [0, 1.087],
    ],
    1.82,
  );
  wall.position.set(0, 1.594, -0.909);
  for (let i = 0; i < 8; i++) {
    box(p, cedar(i % 2 ? '#ffcf81' : '#ffd890'), 0, 0.462 + i * 0.159, 0, 2.591, 0.172, 1.836, 0.02);
  }
  for (const s of [-1, 1]) {
    for (const z of [-0.9, 0.9]) box(p, post(beam), s * 1.249, 1.02, z, 0.116, 1.488, 0.137, 0.016);
    for (const y of [0.355, 1.641]) box(p, cedar('#b05932'), 0, y, s * 0.924, 2.67, 0.121, 0.092, 0.02);
    const g = group(attic, s * 0.902, 1.894, 0.967);
    box(g, cedar(beam), 0, 0, 0, 0.818, 0.081, 0.084, 0.013).rotation.z = -s * 0.676;
    windowFrame(p, s * 0.878);
    const side = group(p, s * 1.263, 0, 0);
    side.rotation.y = (s * PI) / 2;
    windowFrame(group(side, 0, 0, -0.943), 0);
    if (level===1 || s>0) planter(p, s * 0.898, 0.322, 1.137, 0.638);
    for (let j = 0; j < 4; j++) {
      let b = group(p, s * (1.482 + 0.216 * j), -0.133 - j * 0.062, 0.57 - 0.117 * j);
      box(b, post('#fff1bc'), 0, 0.267, 0, 0.131, 0.587, 0.093, 0.027);
      cyl(b, cream, 0, 0.597, 0, 0.018, 0.091, 0.114, 4).rotateY(PI / 4);
      if (j < 3)
        for (let y of [0.197, 0.414])
          rod(b, cedar('#e3ab6d'), [0, y, -0.066], [0.216 * s, y - 0.062, -0.183], 0.037, 6);
    }
  }
  chimney(attic);
  roof(attic);
  box(p, post(dark), 0, 0.827, 0.994, 0.871, 1.292, 0.191, 0.08);
  box(p, post('#127068'), 0, 0.818, 1.064, 0.727, 1.228, 0.134, 0.053);
  for (let i = 0; i < 6; i++)
    box(p, post(i % 2 ? '#22bca4' : '#29c8af'), (i - 2.5) * 0.115, 0.821, 1.145, 0.109, 1.168, 0.041, 0.014);
  for (let h of [0.346, 0.83]) box(p, cedar(jade), 0, h, 1.168, 0.673, 0.061, 0.041, 0.011);
  badge(p, slate, 0, 1.092, 1.17, 0.217, 0.051);
  badge(p, glass, 0, 1.092, 1.196, 0.158, 0.044);
  hoop(p, gold, 0, 1.092, 1.219, 0.178, 0.023);
  star(p, cream, 0, 1.093, 1.226, 0.112);
  box(p, beam, 0.243, 0.661, 1.192, 0.093, 0.206, 0.051, 0.023);
  ball(p, gold, 0.247, 0.695, 1.237, 0.061);
  badge(attic, beam, 0, 2.121, 0.973, 0.35, 0.131);
  badge(attic, glass, 0, 2.121, 1.053, 0.29, 0.036);
  hoop(attic, cream, 0, 2.121, 1.087, 0.303, 0.045);
  box(attic, cream, 0, 2.121, 1.103, 0.046, 0.576, 0.043);
  box(attic, cream, 0, 2.121, 1.107, 0.561, 0.044, 0.042);
  const sign = group(p,0,level>1 ? .018 : 0,level>1 ? .627 : 0);
  box(sign, cedar('#e19148'), 0, 1.594, 1.084, 1.448, 0.354, 0.144, 0.053);
  box(sign, cedar('#8b4930'), 0, 1.594, 1.151, 1.368, 0.294, 0.071, 0.036);
  mesh(sign, new T.PlaneGeometry(1.256, 0.259), nameInk, 0, 1.594, 1.19);
  for (let s of [-1, 1]) ball(sign, gold, s * 0.641, 1.59, 1.197, 0.025);
  if (level<=3) mail(p);
  const pole = group(attic, -0.499, 2.493, -0.59);
  rod(pole, cream, [0, 0, 0], [0, 0.986, 0], 0.024);
  ball(pole, gold, 0, 1, 0, 0.061);
  solid(
    pole,
    '#11b7ac',
    [
      [0, 0.951],
      [0.597, 0.811],
      [0.477, 0.71],
      [0.57, 0.601],
      [0.014, 0.649],
    ],
    0.03,
  );
  star(pole, '#fff6bb', 0.193, 0.794, 0.043, 0.097);
}

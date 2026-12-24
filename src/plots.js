import * as T from 'three';
import { PI, group, box, cyl, rod, hoop, star, ball, badge, solid, bake, glow, special } from './shapes.js';

const hues = ['#E79474', '#8256ed', '#19bba6', '#ff5961', '#dc59af', '#ffac28'];
const white = '#fff6db',
  gold = '#ffb522',
  wood = '#975332',
  dark = '#34436d';
function cup(g, s) {
  const vessel = group(g);
  vessel.scale.setScalar(s);
  for (const sign of [-1, 1]) hoop(vessel, gold, sign * 0.25, 0.1, 0, 0.135, 0.045, 12);
  cyl(vessel, gold, 0, 0, 0, 0.29, 0.115, 0.37);
  cyl(vessel, '#ffdc51', 0, 0.19, 0, 0.31, 0.31, 0.065);
  cyl(vessel, gold, 0, -0.26, 0, 0.066, 0.108, 0.18);
  cyl(vessel, dark, 0, -0.37, 0, 0.2, 0.22, 0.095);
  star(vessel, white, 0, 0.025, 0.24, 0.12);
}
export function plot(g, i) {
  const color = hues[i];
  cyl(g, wood, 0, -0.04, 0, 1.04, 1.055, 0.15, 32);
  cyl(g, '#f4c27e', 0, 0.043, 0, 1.04, 1.04, 0.068, 32);
  cyl(g, '#ffde99', 0, 0.08, 0, 0.89, 0.9, 0.044, 32);
  // A walkable perimeter of survey marks, with the workbench at its centre.
  for (let j = 0; j < 16; j++) {
    const a = (j * PI) / 8;
    const mark = box(g, white, Math.sin(a) * 1.32, -0.037, Math.cos(a) * 1.32, 0.3, 0.036, 0.091, 0.014);
    mark.rotation.y = a;
  }
  for (let j = -1; j <= 1; j++)
    box(
      g,
      j ? '#bb713b' : '#f4984e',
      -0.48,
      0.161 + (j + 1) * 0.11,
      0.25,
      0.74,
      0.11,
      0.31,
      0.024,
    ).rotation.y = j * 0.12;
  for (let j = 0; j < 2; j++) {
    const roll = cyl(g, j ? '#5C93D6' : white, -0.48, 0.5, 0.18 + j * 0.17, 0.08, 0.08, 0.61, 10);
    roll.rotation.z = PI / 2;
  }
  const sprout = group(g, 0.58, 0.13, 0.31);
  cyl(sprout, '#e56945', 0, 0.104, 0, 0.191, 0.135, 0.248, 12);
  cyl(sprout, '#ff9467', 0, 0.235, 0, 0.21, 0.21, 0.081, 12);
  for (let s of [-1, 1]) {
    ball(sprout, s === 1 ? '#5cc63e' : '#279959', s * 0.11, 0.39, 0, 0.105, 0.214, 0.09, 9).rotation.z =
      -s * 0.72;
  }
  rod(g, wood, [0, 0.1, -0.12], [0, 1.49, -0.12], 0.083);
  const sign = group(g, 0, 1.13, 0);
  box(sign, white, 0, 0, 0, 1.29, 0.94, 0.18, 0.09);
  box(sign, color, 0, 0, 0.072, 1.18, 0.83, 0.14, 0.064);
  for (const x of [-0.49, 0.49]) badge(sign, glow, x, 0, 0.15, 0.035);
  const clue = group(sign, 0, 0, 0.158);
  if (i === 1) {
    box(clue, white, 0, 0, 0, 0.76, 0.35, 0.095, 0.047);
    for (let j = 0; j < 2; j++) {
      box(clue, dark, -0.197, 0, 0.056, 0.055, 0.216, 0.043).rotation.z = (j * PI) / 2;
      badge(clue, j ? color : '#ff695c', 0.147 + j * 0.1, -0.044 + j * 0.088, 0.057, 0.048);
    }
  } else if (i === 2) {
    solid(clue, white, [
      [-0.077, 0.29],
      [0.077, 0.29],
      [0.077, 0.086],
      [0.286, -0.24],
      [-0.286, -0.24],
      [-0.077, 0.086],
    ]);
    box(clue, white, 0, 0.29, 0, 0.26, 0.061, 0.084, 0.02);
    solid(clue, '#5C93D6', [
      [-0.108, -0.058],
      [0.108, -0.058],
      [0.207, -0.187],
      [-0.207, -0.187],
    ]).position.z = 0.06;
  } else if (i === 3)
    solid(clue, white, [
      [-0.16, 0.268],
      [0.28, 0],
      [-0.16, -0.268],
    ]);
  else if (i === 4) {
    for (let j = -2; j <= 2; j++)
      box(clue, white, j * 0.14, 0, 0, 0.082, [0.18, 0.45, 0.61, 0.34, 0.2][j + 2], 0.06, 0.029);
  } else star(clue, white, 0, 0, 0, 0.323);
  bake(g);
}

// All fifths of the collection can be switched independently. The final
// double star is a permanent award on the cottage.
export function ornament(g, i) {
  const item = group(g, -1.51, 1.99, 0.89);
  const color = hues[i];
  if (!i) {
    item.position.set(0, 3.54, 0.6);
    star(item, gold, 0, 0, 0, 0.66);
    star(item, glow, 0, 0, 0.077, 0.467);
    const orbit = hoop(item, '#ffb331', 0, 0, 0, 0.83, 0.04);
    orbit.rotation.set(1.19, 0.25, -0.28);
    ball(item, glow, 0.81, 0.19, 0, 0.115);
  } else {
    rod(item, white, [0, -2.16, 0], [0, -0.24, 0], 0.042);
    for (let j = 0; j < 4; j++) cyl(item, color, 0, -0.68 - j * 0.36, 0, 0.046, 0.046, 0.17, 8);
    if (i === 1) {
      for (let k = -1; k <= 1; k++) {
        const h = k ? 0.12 : 0.5;
        rod(item, white, [0, -0.4, 0], [k * 0.284, h, 0], 0.013);
        ball(item, [color, gold, '#6ACCDA'][k + 1], 0.284 * k, h, 0.078 * k, 0.232, 0.311, 0.237);
      }
    } else if (i === 2) {
      for (let j = 0; j < 8; j++) {
        const a = (PI * j) / 4;
        ball(
          item,
          j % 2 ? '#ff9454' : gold,
          Math.sin(a) * 0.268,
          Math.cos(a) * 0.268,
          0,
          0.143,
          0.143,
          0.103,
        );
      }
      badge(item, glow, 0, 0, 0.05, 0.22, 0.151);
      for (let s of [-1, 1])
        ball(item, color, s * 0.167, -0.64, 0, 0.103, 0.288, 0.082).rotation.z = -s * 0.88;
    } else if (i === 3) {
      hoop(item, gold, 0, 0, 0, 0.425, 0.049);
      star(item, glow, 0, 0, 0, 0.332);
      for (let k = 0; k < 8; k++)
        ball(item, white, 0.424 * Math.sin((k * PI) / 4), 0.424 * Math.cos((k * PI) / 4), 0, 0.068);
    } else if (i === 4) {
      for (let s of [-1, 1]) {
        ball(item, color, s * 0.196 - 0.096, -0.225 + s * 0.05, 0, 0.18, 0.144, 0.105);
        rod(item, gold, [s * 0.196, -0.225 + s * 0.05, 0], [s * 0.196, 0.294 + s * 0.05, 0], 0.039);
      }
      box(item, color, 0, 0.325, 0, 0.474, 0.161, 0.1, 0.041).rotation.z = 0.25;
    } else cup(item, 1.33);
  }
  return bake(item).removeFromParent();
}

export function sparks() {
  const root = group();
  const flash = special(new T.MeshBasicMaterial({ color: '#fff9b8', side: T.DoubleSide }), false);
  for (let j = 0; j < 19; j++) {
    const a = j * 2.4;
    const spark = star(
      root,
      flash,
      2.24 * Math.cos(a),
      1.8 + (j % 5) * 0.49,
      1.51 * Math.sin(a),
      0.09 + (j % 3) * 0.039,
    );
    spark.rotation.z = a;
    spark.castShadow = false;
    spark.raycast = () => {};
  }
  return root;
}

import { PI, group, box, cyl, rod, hoop, badge, ball, star } from './shapes.js';
import { glass, cedar } from './paint.js';
import { home } from './cottage.js';
import { gold, honey, milk, warm, drum, rail, sides, lamp, dome, fountain } from './architecture.js';
const oak = '#924931',
  green = '#11b7ac',
  tile = '#ff7542';
function sash(p, x, y, z, w, h) {
  box(p, oak, x, y, z, w + 0.095, h + 0.094, 0.102, 0.049);
  box(p, glass, x, y, z + 0.064, w, h, 0.051, 0.021);
  box(p, milk, x, y, z + 0.094, 0.041, h, 0.029);
  box(p, milk, x, y, z + 0.094, w, 0.043, 0.029);
  for (const s of sides) box(p, green, x + (w * 0.5 + 0.116) * s, y, z, 0.136, h, 0.076, 0.031);
}
export function residence(p, l, move) {
  home(p, l);
  if (l === 1) return;
  // Deep porch with a timber floor, corbels and suspended bench.
  for (let j = 0; j < 6; j++)
    box(p, cedar('#c77a46'), 0, 0.166, 0.976 + j * 0.133, 2.77, 0.135, 0.129, 0.013);
  box(p, oak, 0, 1.601, 1.256, 2.958, 0.157, 0.992, 0.058);
  for (let j = -7; j <= 7; j++)
    box(p, j % 2 ? '#ff8243' : tile, j * 0.199, 1.716, 1.288, 0.199, 0.114, 1.003, 0.045).rotation.x = 0.142;
  for (const s of sides) {
    for (const x of [0.614, 1.289]) {
      box(p, cedar(oak), s * x, 0.878, 1.53, 0.125, 1.344, 0.136, 0.024);
      box(p, honey, s * x, 0.326, 1.53, 0.167, 0.178, 0.161, 0.017);
      rod(p, oak, [x * s, 1.191, 1.525], [(x + (x < 1 ? 0.284 : -0.284)) * s, 1.572, 1.525], 0.051);
    }
    lamp(p, s * 0.776, -0.043, 1.876, 0.692);
    if (s > 0 || l >= 3) rail(p, s * 0.956, 0.204, 1.611, 0.654, milk);
  }
  if (l === 2) {
    const swing = move((m, t) => (m.rotation.x = 0.098 * Math.sin(t * 1.83)), -0.952, 1.526, 1.476);
    for (const s of sides) rod(swing, gold, [0.202 * s, 0, 0], [0.202 * s, -0.963, 0], 0.017);
    box(swing, green, 0, -0.965, 0, 0.552, 0.093, 0.316, 0.038);
    box(swing, green, 0, -0.867, -0.117, 0.552, 0.187, 0.072, 0.033);
    return;
  }
  box(p, '#ffcb7a', 0, 2.194, 0, 2.559, 1.116, 1.828, 0.029);
  for (const s of sides) {
    box(p, oak, s * 1.245, 2.176, 0.915, 0.131, 1.119, 0.116, 0.016);
    sash(p, s * 0.771, 2.207, 0.944, 0.391, 0.597);
    const dorm = group(p, s * 0.906, 2.964, 0.37);
    box(dorm, milk, 0, 0, 0, 0.508, 0.581, 1.323, 0.029);
    sash(dorm, 0, 0.024, 1.022, 0.242, 0.319);
    for (const d of sides)
      box(dorm, tile, d * 0.177, 0.294, 0.512, 0.453, 0.115, 1.257, 0.038).rotation.z = -d * 0.528;
    const side = group(p, s * 1.281, 2.141, 0);
    side.rotation.y = (s * PI) / 2;
    sash(side, 0, 0, 0, 0.59, 0.65);
  }
  sash(p, 0, 2.177, 0.971, 0.503, 0.803);
  box(p, oak, 0, 1.868, 1.319, 1.66, 0.111, 0.808, 0.037);
  rail(p, 0, 1.91, 1.682, 1.558, milk);
  if (l === 3) return;
  // A taller bay on the sunlit side of the house, with a glazed lantern roof.
  drum(p, 1.38, 0.086, 0.31, 0.662, 2.615, green, 15);
  cyl(p, milk, 1.38, 1.634, 0.31, 0.71, 0.721, 0.139);
  dome(p, 1.38, 2.749, 0.31, 0.714, green, 1.14);
  for (let j = 0; j < 5; j++) {
    const a = (PI * j) / 5;
    ball(
      p,
      j % 2 ? '#7ec246' : '#32995f',
      1.415 + 0.35 * Math.cos(a),
      2.971,
      0.31 + 0.231 * Math.sin(a),
      0.151,
      0.251,
      0.151,
      9,
    );
  }
  if (l === 5) drum(p, -1.354, 0.086, 0.038, 0.661, 2.147, green, 12);
  for (const s of sides) {
    box(p, milk, s * 0.685, 0.279, 1.954, 0.134, 0.739, 0.136, 0.028);
    ball(p, gold, s * 0.685, 0.688, 1.954, 0.102);
    rail(p, s * 0.926, 0.056, 1.85, 0.442, green);
    for (let j = 0; j < 3; j++)
      ball(
        p,
        j % 2 ? '#7ec246' : '#32995f',
        s * (1.053 + j * 0.31),
        0.125,
        1.559 - j * 0.26,
        0.232,
        0.262,
        0.245,
        9,
      );
  }
  fountain(p, 1.374, 0.116, 1.363, 0.663);
  const vane = move((m, t) => (m.rotation.y = 0.96 * Math.sin(t * 0.74)), 0.832, 4.173, -0.45);
  rod(vane, oak, [0, -0.225, 0], [0, 0.378, 0], 0.026);
  rod(vane, gold, [-0.39, 0.216, 0], [0.371, 0.216, 0], 0.039);
  cyl(vane, gold, 0.34, 0.216, 0, 0.01, 0.111, 0.253, 5).rotation.z = -PI / 2;
  box(vane, green, -0.319, 0.219, 0, 0.192, 0.208, 0.056);
  if (l === 4) return;
  const x = -1.173,
    z = 0.193;
  drum(p, x, 2.132, z, 0.657, 1.687, oak, 11);
  cyl(p, milk, x, 3.789, z, 0.796, 0.693, 0.218, 14);
  cyl(p, tile, x, 4.449, z, 0.069, 0.874, 1.303, 14);
  cyl(p, '#ff9952', x, 3.94, z, 0.851, 0.888, 0.159, 14);
  ball(p, gold, x, 5.142, z, 0.118);
  badge(p, green, x, 3.446, 0.912, 0.324);
  hoop(p, gold, x, 3.446, 0.952, 0.314, 0.048);
  star(p, milk, x, 3.446, 0.969, 0.232);
  box(p, oak, 0, 2.757, 1.241, 2.777, 0.124, 0.805, 0.059);
  rail(p, 0, 2.828, 1.578, 2.667, milk);
  for (const s of sides)
    for (let j = 0; j < 4; j++)
      ball(p, warm, s * 0.443, 0.226 - j * 0.086, 1.282 + j * 0.245, 0.051, 0.047, 0.051, 7);
}

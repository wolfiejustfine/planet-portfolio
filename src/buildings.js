import { venues } from './venues.js';
import { home } from './cottage.js';
import { PI, bake, group, box, cyl, hoop, ball } from './shapes.js';
const milk = '#fffae5',
  porcelain = '#f5fbff',
  gold = '#ffae18',
  lemon = '#fff07d',
  navy = '#253469',
  night = '#18204f',
  violet = '#7953e7',
  lilac = '#bf9dff',
  wood = '#95523b';
export const models = [home, ...venues];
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
  for (const node of [head, ...arms, ...legs]) {
    body.remove(node);
    bake(node);
  }
  bake(body);
  body.add(head, ...arms, ...legs);
  return { body, head, arms, legs };
}

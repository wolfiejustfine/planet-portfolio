import assert from 'node:assert/strict';
import {
  R,
  anchors,
  at,
  chart,
  loop,
  height,
  bank,
  bridgeTop,
  BRIDGE,
  HALF,
  PIER,
  level,
  channel,
  deck,
  floor,
  outlooks,
} from '../src/terrain.js';
import { navigation } from '../src/navigation.js';
import { WALK, RUN } from '../src/gait.js';
import { arc, front, dir } from '../src/shapes.js';

const nav = navigation(anchors.map((n) => ({ n, size: 1.885 })));
for (let i = -157; i <= 157; i++) {
  const x = i * 0.1;
  assert.ok(Math.abs(height(at(x, R * Math.PI)) - height(at(x, -R * Math.PI))) < 1e-6, 'Terrain seam');
}
for (let i = 0; i < 1000; i++) {
  const u = i / 1000;
  const n = loop(2 * Math.PI * u);
  assert.ok(nav.free(n), 'Outer trail blocked at ' + u);
  const y = 4.9 + 5.33 * u;
  assert.ok(bank(channel(y), y) < 0);
  assert.ok(height(at(channel(y), y)) < level(y));
  assert.ok(level(y) <= level(y + 0.002));
}
for (const spot of outlooks) assert.ok(nav.free(spot.n || at(spot.x, spot.y)), spot.name);
for (const n of anchors) {
  const door = arc(n, front, 3.06 / (R * n.angleTo(front)));
  assert.ok(nav.free(door));
}
const speeds = [0.48, WALK, 3.72, RUN, 5.8];
for (const pace of speeds) {
  for (const sign of [-1, 1]) {
    let n = at(-2.2 * sign, BRIDGE);
    const end = at(2.2 * sign, BRIDGE);
    let steps = 0;
    while (n.distanceTo(end) * R > 0.052 && steps < 1600) {
      const next = nav.step(n, dir(n, end), pace / 120);
      assert.ok(Math.abs(floor(n) - floor(next)) < 0.055, 'Bridge step');
      const [x, y] = chart(next);
      if (Math.abs(x) < HALF) {
        assert.ok(Math.abs(floor(next) - bridgeTop(x)) < 0.001);
        assert.ok(Number.isFinite(deck(x, y)));
      }
      n = next;
      steps++;
    }
    assert.ok(steps < 1600, 'Blocked at ' + chart(n));
  }
}
function push(start, target, steps = 137) {
  let n = start;
  for (let i = 0; i < steps; i++) n = nav.step(n, dir(n, target), 3.72 / 120);
  return chart(n);
}
assert.ok(push(at(0, BRIDGE), at(0, 8))[1] < BRIDGE + 0.3);
assert.ok(push(at(0, BRIDGE), at(0, 4))[1] > BRIDGE - 0.3);
const pier = push(at(PIER, -4.59), at(PIER, -8));
assert.ok(pier[1] < -7 && pier[1] > -7.2);
assert.ok(push(at(PIER, -7.12), at(PIER, -2))[1] > -4);
const shore = push(front, at(0, 4));
assert.ok(bank(...shore) >= 0.15 && shore[1] > 2);
assert.ok(nav.route(front, at(0, BRIDGE)).at(-1).distanceTo(at(0, BRIDGE)) < 0.005);
for (const kind of ['tree', 'rock']) {
  const n = at(-4.2, -2.36),
    obstacle = navigation([{ n, size: 0.41, [kind]: true }]);
  let q = at(-3.1, -2.36);
  for (let i = 0; i < 40; i++) q = obstacle.step(q, dir(q, n), 0.031);
  assert.ok(q.distanceTo(n) * R > 0.61);
}
console.log(
  `OK · terrain seam, 1000 river/trail samples, outlooks, doors, ${speeds.length * 2} crossings, banks, pier, trees and rocks`,
);

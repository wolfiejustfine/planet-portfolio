import assert from 'node:assert/strict';
import { createFlight, steerFlight, steerTo, lookAround, system } from '../src/spaceflight.js';
const ids = Object.keys(system);
assert.equal(ids.length, 7);
for (const fps of [15, 30, 60, 144]) {
  const s = createFlight('home');
  const tick = (t) => {
    for (let i = 0; i < t * fps; i++) assert(!steerFlight(s, 1 / fps).reached);
  };
  tick(9);
  assert(!s.target && !s.ready);
  const pos = s.pos.clone();
  s.keys.add('KeyD');
  tick((2 * Math.PI) / 1.35);
  s.keys.clear();
  tick(1);
  assert(s.front.z < -0.96 && pos.distanceTo(s.pos) < 0.5);
  s.keys.add('KeyW');
  tick(1);
  s.keys.clear();
  tick(1);
  assert(s.pos.distanceTo(pos) > 13);
  s.keys.add('KeyS');
  tick(1);
  s.keys.clear();
  tick(1);
  assert(s.pos.distanceTo(pos) < 10);
  steerTo(s, s.worlds[1]);
  tick(0.8);
  steerTo(s, s.worlds[2]);
  tick(7);
  assert.equal(s.ready?.id, 'aurora');
  const start = s.pos.clone();
  steerTo(s, s.ready, true);
  tick(16.32);
  assert(s.pos.distanceTo(start) < 2 && s.orbit);
  lookAround(s, 1.3, -0.24);
  tick(1);
  assert(!s.target && !s.orbit);
  s.keys.add('Space');
  tick(15);
  s.keys.clear();
  assert(s.pos.length() <= 235.01);
  tick(60);
}
let longest = 0;
function navigate(s, id) {
  const target = s.worlds.find((w) => w.id === id);
  steerTo(s, target);
  for (let i = 0; i <= 420; i++) {
    const { reached } = steerFlight(s, 1 / 30);
    assert(!reached);
    for (const w of s.worlds) assert(s.pos.distanceTo(w.center) >= w.r * 1.8399);
    if (s.ready === target) {
      longest = Math.max(longest, i / 30);
      return;
    }
  }
  assert.fail(s.current + ' → ' + id + ' blocked at ' + s.pos.toArray().map((n) => n.toFixed(2)));
}
for (const from of ids)
  for (const to of ids) {
    const s = createFlight(from);
    navigate(s, to);
    // Test the next turn with the last planet between the pilot and a new destination.
    for (const id of ids) navigate(s, id);
  }
console.log(
  'All 49 start/destination pairs, 343 onward flights, free steering, full orbit, collision and braking at 15–144 fps OK. Longest approach',
  longest.toFixed(1),
  's',
);

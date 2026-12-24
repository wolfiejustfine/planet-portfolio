import assert from 'node:assert/strict';
import { daySeconds, phaseAt, planetClock, sunlight } from '../src/daylight.js';

const near = (x, y) => assert(Math.abs(x - y) < 1e-8, x + ' ≠ ' + y);
assert.equal(daySeconds, 240);
const times = [0, 6, 12, 18];
assert.deepEqual(times.map(phaseAt), ['night', 'sunrise', 'day', 'sunset']);
assert.deepEqual(
  times.map((h) => sunlight(h).sun),
  [0, 1, 1, 1],
);
assert(sunlight(6).east > 0 && sunlight(18).east < 0);
assert.deepEqual(sunlight(0), sunlight(24));
assert.equal(sunlight(6).dawn, 1);
assert.equal(sunlight(18).dusk, 1);
assert.equal(sunlight(0).lamps, 1);
assert.equal(sunlight(12).lamps, 0);

const slow = planetClock(6),
  fast = planetClock(6);
for (let f = 0; f < daySeconds * 30; f++) {
  const before = slow.light;
  slow.tick(1 / 30);
  const a = slow.light;
  for (const key of ['sun', 'moon', 'dawn', 'dusk', 'dark', 'lamps', 'height']) {
    assert(a[key] >= 0 && a[key] <= 1);
    assert(Math.abs(a[key] - before[key]) < 0.01, key + ' jumped at ' + slow.hour);
  }
  assert(a.dawn + a.dusk + a.dark <= 1 + 1e-10);
  assert(Math.abs(a.east * a.sun - before.east * before.sun) < 0.01);
}
for (let f = 0; f < daySeconds * 144; f++) fast.tick(1 / 144);
near(fast.hour, slow.hour);
near(slow.hour, 6);
slow.tick(50, true);
slow.tick(50, false, true);
near(slow.hour, 6);
slow.seek(18);
slow.tick(0.5);
assert(slow.light.dawn > 0 && slow.light.dusk > 0);
const last = { ...slow.light };
slow.seek(0);
assert.deepEqual(slow.light, last);
slow.tick(2);
assert.equal(slow.light.dark, 1);
slow.tick(8);
assert.equal(slow.hour, 0);
slow.seek(23.95, true);
slow.auto = true;
slow.tick(1);
near(slow.hour, 0.05);
console.log('Full solar day at 30 and 144 fps, midnight, interruption, pause, moon and lamps OK');

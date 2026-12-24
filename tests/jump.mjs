import assert from 'node:assert/strict';
import { jumpMotion } from '../src/jump.js';

function trajectory(slope) {
  const jump = jumpMotion(), dt = 1 / 120;
  const sounds = [];
  const audio = { jump: () => sounds.push('jump'), land: () => sounds.push('land') };
  jump.request();
  let peak = 0, end = 0;
  for (let i = 0; i < 160; i++) {
    if (i === 24) jump.request(); // Second press in flight.
    jump.tick(dt, 0.3 + i * dt * slope, audio);
    if (!end && !jump.height) end = (i + 1) * dt;
    peak = Math.max(peak, jump.height);
    assert.ok(jump.height >= 0 && jump.tuck <= 1 && jump.compression >= 0);
  }
  assert.deepEqual(sounds, ['jump', 'land']);
  assert.ok(!jump.active);
  jump.request();
  jump.tick(dt, 1, audio);
  jump.reset();
  assert.ok(!jump.active && jump.height === 0);
  return { peak, end };
}
const flat = trajectory(0);
assert.ok(flat.peak > 0.86 && flat.peak < 0.9 && flat.end > 0.62 && flat.end < 0.65);
assert.ok(trajectory(-0.65).end > flat.end && trajectory(0.65).end < flat.end);
console.log('Jump height, slopes, input lock, reset and landing OK');

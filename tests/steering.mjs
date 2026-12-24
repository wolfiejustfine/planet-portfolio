import assert from 'node:assert/strict';
import { steerFlight } from '../src/helm.js';

const arrivals = [];
for (const fps of [15, 30, 60, 144]) {
  const choices = ['amber', 'aurora'].map((id) => ({ id, title: id, progress: 0 }));
  const s = { choices, turn: 0, aim: 0, bank: 0, speed: 0.38, time: 0, flow: 0, selected: '', boost: false };
  const tick = () => steerFlight(s, 1 / fps);
  function coast(sec) {
    for (let i = 0; i < sec * fps; i++) assert.equal(tick().reached, false);
  }
  // An idle pilot can look around indefinitely. Steering through centre while
  // dragging must not count as a selection.
  coast(80);
  s.aim = -0.65;
  coast(3);
  assert(choices.every((c) => c.progress === 0));
  s.selected = 'amber';
  s.aim = -1;
  coast(2);
  assert(choices[0].progress > 0.35 && s.turn < -0.99);
  s.selected = 'aurora';
  s.aim = 1;
  const starting = s.time;
  assert(tick().pilot.bank < 0);
  assert.equal(choices[1].progress, 0);
  while (!tick().reached) assert(s.time - starting < 5);
  arrivals.push(s.time - starting);
  assert.equal(choices[1].progress, 1);
  assert(choices[0].progress < 0.01);
  s.selected = '';
  s.aim = 0;
  coast(15);
  s.selected = 'amber';
  s.aim = -1;
  s.boost = true;
  const start = s.time;
  while (!tick().reached) assert(s.time - start < 2.5);
  assert(s.time - start < 2.5);
}
assert(Math.max(...arrivals) - Math.min(...arrivals) < 0.15);
console.log('Flight · manual steering, idle, reversal, approach and boost at 15–144 fps OK');

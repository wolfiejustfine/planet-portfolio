import assert from 'node:assert/strict';
import { weatherSystem, groundName } from '../src/skywatch.js';
import { forecast, climates } from '../src/climate.js';
let now = 1_721_000_000_000;
const fixed = () => 0.5;
let text;
const options = { random: fixed, now: () => now, load: () => text, store: (s) => (text = s) };
const session = weatherSystem(options);
const sky = session.read('aurora');
assert.equal(sky.surface.depth, 0);
session.leave('aurora');
now += 40000;
assert.equal(session.read('aurora'), sky);
assert.equal(sky.surface.depth, 1);
assert.equal(groundName(sky), 'Сугробы');
assert.equal(session.read('aurora').time, 40);
now += 22000;
assert.equal(session.read('aurora').active, false);
assert(sky.surface.depth > 0.87 && sky.surface.depth < 1);
assert.equal(session.read('home').time, 62);
assert.deepEqual(session.read('aurora').snapshot(), sky.snapshot());
sky.choose('clear');
session.leave('aurora');
assert.equal(sky.mode, 'auto');
now += 21000;
session.save();
const reload = weatherSystem(options);
const same = reload.read('aurora');
assert.equal(same.amount, sky.amount);
assert.equal(same.surface.depth, sky.surface.depth);
now += 15000;
const next = weatherSystem(options);
for (const id of Object.keys(climates)) {
  const observed = session.read(id),
    resume = next.read(id);
  assert(Math.abs(observed.amount - resume.amount) < 1e-8);
  assert(Math.abs(observed.surface.depth - resume.surface.depth) < 1e-8);
}
const before = sky.snapshot();
session.reduce(true);
now += 500000;
session.reduce(false);
assert.deepEqual(session.read('aurora').snapshot(), before);
now += 2000;
assert.equal(session.read('aurora').time, 100);
const manual = forecast('home', fixed);
manual.choose('event');
manual.tick(0.4);
const clone = forecast('home', fixed, undefined, manual.snapshot());
for (const dt of [0.3, 1, 3]) {
  manual.tick(dt);
  clone.tick(dt);
  assert(Math.abs(manual.amount - clone.amount) < 1e-10);
  assert(Math.abs(manual.surface.depth - clone.surface.depth) < 1e-10);
}
const denied = weatherSystem({
  ...options,
  load() {
    throw Error();
  },
  store() {
    throw Error();
  },
});
denied.save();
assert.equal(denied.read('home').surface.depth, 0);
now += 1000 * 60 * 60 * 24 * 365;
assert(Number.isFinite(denied.read('aurora').surface.depth));
for (const invalid of [
  'null',
  '{',
  JSON.stringify({ at: now, worlds: { home: { depth: 4, amount: 1, event: true, remaining: -2 } } }),
]) {
  const fresh = weatherSystem({ ...options, load: () => invalid });
  assert.equal(fresh.read('home').surface.depth, 0);
}
console.log(
  'Background forecasts, live reads, offline catch-up, fades, reduced motion and damaged storage OK',
);

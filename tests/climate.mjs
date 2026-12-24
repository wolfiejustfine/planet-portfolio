import assert from 'node:assert/strict';
import * as T from 'three';
import { forecast, climates } from '../src/climate.js';
import { biomes } from '../src/wilderness.js';
import { precipitation } from '../src/precipitation.js';

assert.deepEqual(Object.keys(climates).sort(), Object.keys(biomes).sort());
assert.equal(new Set(Object.values(climates).map((c) => c.name)).size, 7);
const fixed = () => 0.5;
const local = forecast('home', fixed);
assert.equal(local.mode, 'auto');
local.tick(18);
assert.equal(local.amount, 0);
local.tick(3.5);
assert.equal(local.amount, 0.5);
assert(local.cover > 0.5);
const time = local.time;
local.tick(80, true);
local.tick(80, false, true);
assert.equal(local.amount, 0.5);
assert.equal(local.time, time);
local.tick(3.5);
assert.equal(local.amount, 1);
local.tick(25.5 + 3.5);
assert.equal(local.amount, 0.5);
local.tick(3.5);
assert.equal(local.amount, 0);
local.tick(54 + 7);
assert.equal(local.amount, 1);

// A long frame and many small ones must agree, including after overrides.
const guest = forecast('aurora', fixed);
const small = forecast('aurora', fixed);
for (const elapsed of [19, 26, 6, 40, 82, 136, 99]) {
  guest.tick(elapsed);
  for (let i = 0; i < elapsed * 4; i++) small.tick(0.25);
  assert.equal(guest.amount, small.amount);
  assert.equal(guest.time, small.time);
}
local.choose('clear');
local.tick(0.825);
assert.equal(local.amount, 0.5);
local.choose('event');
assert.equal(local.amount, 0.5);
local.tick(10);
assert.equal(local.amount, 1);
local.choose('clear', true);
local.tick(600);
assert.equal(local.amount, 0);
local.choose('auto');
local.tick(2);
assert.equal(local.amount, 1);
local.tick(40);
assert.equal(local.amount, 0);

const scene = new T.Group();
const shower = precipitation(scene, false);
const kinds = new Set();
const [mesh] = scene.children;
const attr = mesh.geometry.attributes.landing;
for (const id of Object.keys(biomes)) {
  const weather = forecast(id, fixed);
  shower.reset(id, (n) => n.z);
  shower.tick(weather, 0, 1, 0);
  assert(!mesh.visible);
  weather.choose('event', true);
  shower.tick(weather, 0, 1, 0);
  assert(mesh.visible);
  assert.equal(scene.children.length, 1);
  assert.equal(mesh.geometry.attributes.landing, attr);
  kinds.add(mesh.material.uniforms.kind.value);
  for (let i = 0; i < mesh.geometry.instanceCount; i += 13) {
    const xyz = new T.Vector3().fromBufferAttribute(attr, i);
    assert(Math.abs(xyz.length() - (10 + Math.max(0, xyz.z / xyz.length()))) < 0.00001);
  }
  shower.tick(weather, 0, 1, 1);
  assert(!mesh.visible);
}
assert.equal(kinds.size, 7);
console.log(
  'Weather cycles, fades, pause, independent forecasts, terrain contact and one shared GPU batch OK',
);

import assert from 'node:assert/strict';
import * as T from 'three';
import { forecast, climates } from '../src/climate.js';
import { at, R } from '../src/terrain.js';
import { coatTerrain, driftHeight, surfaceFrame, pools, powder } from '../src/surface.js';
import { snowTracks, footfall } from '../src/tracks.js';
import { sunlight } from '../src/daylight.js';

const close = (a, b) => assert(Math.abs(a - b) < 1e-7, a + ' vs ' + b);
for (const id of Object.keys(climates)) {
  const make = () => forecast(id, () => 0.5);
  const local = make();
  local.choose('event');
  local.tick(4);
  assert(local.surface.depth > 0 && local.surface.depth < 1);
  local.tick(16);
  assert.equal(local.surface.depth, 1);
  local.choose('clear');
  local.tick(4);
  assert.equal(local.amount, 0);
  assert(local.surface.depth > 0.8 && local.surface.depth < 1);
  const old = local.surface.depth;
  local.tick(300, true);
  local.tick(300, false, true);
  assert.equal(local.surface.depth, old);
  local.tick(4);
  assert(local.surface.depth < old);
  local.tick(120);
  assert.equal(local.surface.depth, 0);

  const single = make(),
    many = make();
  for (const dt of [18, 2, 7, 23, 2, 8, 56, 4, 50, 42, 137]) {
    single.tick(dt);
    for (let i = 0; i < dt * 30; i++) many.tick(1 / 30);
    close(single.surface.depth, many.surface.depth);
    close(single.surface.fallen, many.surface.fallen);
  }
  single.choose('event', true);
  assert.equal(single.surface.depth, 1);
}

const geometry = new T.SphereGeometry(R + 0.172, 256, 160);
const terrain = new T.Mesh(geometry, new T.MeshStandardMaterial());
const snow = forecast('aurora'),
  home = forecast('home');
home.choose('event', true);
surfaceFrame(home, sunlight(12), false);
assert.equal(pools.value, 1);
coatTerrain(terrain, 'home');
const storage = geometry.attributes.storage.array;
assert(storage.every((x) => x >= 0 && x <= 1));
assert(storage.some((x) => x > 0.9));
assert.equal(driftHeight(at(0, 0), 0.172), 0);
assert.equal(driftHeight(at(3, 3), 0), 0);
assert(driftHeight(at(3, 3), 0.172) > 0.04);
const planted = (n) => new T.Quaternion().setFromUnitVectors(n, new T.Vector3(0, 0, 1));
function step(world, n, side = 1, h = 0.172) {
  return footfall(world, n, planted(n), 0.5, side, 0.15, () => h, geometry);
}
assert.equal(step(home, at(0, 0)), undefined);
assert.equal(step(home, at(1.6, -0.38), 1, 0.32), undefined);
for (let i = 0; i < 7; i++) assert.equal(step(home, at(1.6, -0.38)), 'splash');
assert.equal(home.surface.ripples.length, 4);
snow.choose('event');
snow.tick(16);
surfaceFrame(snow, sunlight(1), false);
assert.equal(powder.value, 1);
assert.equal(pools.value, 0);
step(snow, at(0, 0));
step(snow, at(4, 4), 1, 0);
assert.equal(snow.surface.prints.length, 0);
const place = at(2.4, -3.1);
step(snow, place, -1);
step(snow, place, 1);
const [a, b] = snow.surface.prints;
assert(a.n.distanceTo(b.n) * R > 0.18);
assert.equal(a.side, -b.side);
coatTerrain(terrain, 'aurora');
const scene = new T.Group();
const track = snowTracks(scene, geometry);
const mesh = scene.children[0];
track.tick(snow, 0);
assert(mesh.visible && mesh.geometry.drawRange.count > 0);
const size = mesh.geometry.drawRange.count;
snow.choose('clear');
snow.tick(20);
track.tick(snow, 1);
assert.equal(mesh.geometry.drawRange.count, size);
snow.choose('event');
snow.tick(14);
track.tick(snow, 0);
assert(!mesh.visible && !snow.surface.prints.length);
// Cross the longitude seam and approach a pole. Both footprints must
// have valid terrain patches with bounded memory even on a long route.
for (const n of [new T.Vector3(-1, 0, 0), new T.Vector3(0, 1, 0), at(0, -8)]) {
  step(snow, n);
  track.tick(snow, 0);
  assert(mesh.visible && mesh.geometry.drawRange.count > 0);
}
for (let i = 0; i < 250; i++) step(snow, at(1 + i * 0.012, -2.61), i % 2 ? 1 : -1);
assert.equal(snow.surface.prints.length, 112);
track.tick(snow, 0);
assert(mesh.geometry.drawRange.count <= mesh.geometry.attributes.position.count);
snow.choose('clear');
snow.tick(100);
track.tick(snow, 0);
assert(!mesh.visible);
track.dispose();
console.log('Ground accumulation, time integration, clearance, tracks, terrain anchors, poles and water OK');

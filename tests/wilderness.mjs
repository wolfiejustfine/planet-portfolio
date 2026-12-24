import { PerspectiveCamera, Vector3 } from 'three';
import { descent } from '../src/descent.js';
import assert from 'node:assert/strict';
import { wilderness, emptyHome, biomes } from '../src/wilderness.js';
import { system } from '../src/spaceflight.js';
import { navigation } from '../src/navigation.js';
import { R, at } from '../src/terrain.js';
import { decode } from '../src/course.js';

const fresh = decode();
assert(emptyHome(fresh));
assert(emptyHome({ ...fresh, name: 'Ира', planet: 'Земля' }));
assert(!emptyHome({ ...fresh, done: 1 }));
assert(!emptyHome({ ...fresh, legacy: true }));
assert(!emptyHome({ ...fresh, projects: [[], [], [], [{ id: 'film' }], [], []] }));
assert.deepEqual(Object.keys(biomes).sort(), Object.keys(system).sort());
const fields = new Set(),
  places = new Set(),
  star = at(0, 0);
for (const id of Object.keys(system)) {
  const orbit = wilderness(id),
    ground = wilderness(id);
  assert.deepEqual(ground.landmarks, orbit.landmarks);
  assert.deepEqual(ground.plants, orbit.plants);
  assert(ground.plants.length > 10);
  const nav = navigation(ground.obstacles, ground);
  assert(nav.free(star));
  assert.equal(ground.sample(star), 0.172);
  const samples = [];
  for (let i = 0; i < 36; i++)
    for (let j = 0; j < 20; j++) {
      const n = at(Math.PI * R * (j / 20 - 0.5), Math.PI * R * (i / 18 - 1));
      const h = ground.sample(n);
      assert(Number.isFinite(h));
      assert.equal(h, orbit.sample(n));
      if (h <= 0) assert(!nav.free(n));
      samples.push(h.toFixed(3));
    }
  assert(Math.min(...samples) < 0 && Math.max(...samples) > 0.25);
  fields.add(samples.join(','));
  assert.equal(ground.vistas.length, 3);
  for (const { n, name } of ground.vistas) {
    assert(nav.free(n), name);
    assert(star.distanceTo(n) * R > 1, name);
    assert(nav.route(star, n).at(-1)?.distanceTo(n) < 1e-5, 'No path to ' + name);
    assert(nav.route(n, star).at(-1)?.distanceTo(star) < 1e-5, 'No path from ' + name);
    places.add(name);
  }
  for (const o of ground.obstacles) assert(!nav.free(o.n));
}
assert.equal(fields.size, 7);
assert.equal(places.size, 21);
console.log('Level zero, saved settlements, seven distinct surfaces, shared landmarks and 21 round trips OK');

// Preserve the final frame even when approaching from a pole or the far side.
for (const [x, y, z] of [
  [0, 0, 1],
  [0, 0, -1],
  [0.3, 0.96, 0],
  [0, -1, 0],
  [1, 0.2, -0.4],
  [-1, 0.35, 0.23],
]) {
  const camera = new PerspectiveCamera(65, 1.77, 0.1, 220),
    focus = new Vector3();
  camera.position.set(x, y, z).normalize().multiplyScalar(41);
  camera.lookAt(0, 0, 0);
  camera.rotateY(0.11);
  const position = camera.position.clone(),
    rotation = camera.quaternion.clone();
  const pose = descent(position, rotation, 65);
  let radius = Infinity;
  for (let i = 0; i <= 120; i++) {
    camera.fov = 61;
    pose(camera, focus, 1 - i / 120, 10.172, 1.65);
    if (!i) {
      assert(camera.position.distanceTo(position) < 1e-6);
      assert(camera.quaternion.angleTo(rotation) < 1e-6);
      assert.equal(camera.fov, 65);
    }
    const distance = camera.position.length();
    assert(distance <= radius && distance > R);
    radius = distance;
    if (i === 82) assert(camera.position.clone().normalize().dot(star) > 0.95);
  }
  assert(camera.position.distanceTo(new Vector3(0, 0, 11.822)) < 1e-5);
}
console.log('Cockpit continuity and six approach bearings OK');

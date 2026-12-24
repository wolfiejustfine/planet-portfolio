import assert from 'node:assert/strict';
import * as T from 'three';
import { growMeadow, meadowTheme, meadowSeeds } from '../src/meadow.js';
import { R } from '../src/terrain.js';
import { biomes, wilderness } from '../src/wilderness.js';

const v = new T.Vector3(),
  star = new T.Vector3(0, 0, R);
let field;
for (const id of Object.keys(biomes)) {
  const region = wilderness(id);
  const surface = new T.SphereGeometry(R, 112, 70);
  const p = surface.attributes.position;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    v.multiplyScalar(R + region.sample(v));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  const desktop = meadowSeeds(surface, id, false);
  const mobile = meadowSeeds(surface, id, true);
  assert(mobile.blades.length > 0 && mobile.blades.length < desktop.blades.length);
  assert.deepEqual(desktop, meadowSeeds(surface, id, false), 'Repeated landing displaced vegetation');
  for (const rows of [desktop.blades, desktop.blooms, mobile.blades, mobile.blooms]) {
    for (let i = 0; i < rows.length; i += 8) {
      v.fromArray(rows, i);
      assert(v.length() > R + 0.068, 'Grass under water');
      assert(v.normalize().multiplyScalar(R).distanceTo(star) > 1.18, 'Grass on star');
      assert(rows[i + 3] > 0.06);
    }
  }
  assert.equal(meadowTheme(id, 0), id);
  if (id === 'home') field = surface;
  else surface.dispose();
}
const blocked = (n) => n.x < 0;
const cleared = meadowSeeds(field, 'home', false, blocked);
for (const rows of [cleared.blades, cleared.blooms])
  for (let i = 0; i < rows.length; i += 8) assert(rows[i] >= 0, 'Plant on a cleared path');
const land = new T.Group();
const grass = growMeadow(land, field, 'home', false);
const lens = new T.PerspectiveCamera(49, 16 / 9, 0.1, 152);
const spin = new T.Quaternion(),
  foot = new T.Vector3(0, 0, 10.172);
lens.position.set(0, -6, 16);
lens.lookAt(0, 0, 10);
lens.updateMatrixWorld();
grass.tick(1, lens, spin, foot);
const [blades, flowers] = land.children;
assert.equal(land.children.length, 2);
assert(blades.geometry.instanceCount > 0 && flowers.geometry.instanceCount > 0);
const { origin, growth } = blades.geometry.attributes;
assert.equal(growth.getX(0), 0);
assert.equal(growth.getX(6), 1);
const version = origin.data.version;
const shader = { ...T.ShaderLib.lambert, uniforms: {} };
blades.material.onBeforeCompile(shader);
const { feet, behind, windTime } = shader.uniforms;
foot.setX(0.25);
grass.tick(1.05, lens, spin, foot);
assert.equal(windTime.value, 1.05);
assert.equal(feet.value.x, 0.25);
assert(behind.value.x > 0 && behind.value.x < 0.25, 'Missing step recovery');
for (let i = 1; i <= 35; i++) grass.tick(1.05 + i * 0.04, lens, spin, foot);
assert(behind.value.distanceTo(foot) < 0.001);
assert.equal(origin.data.version, version, 'Wind rewrote static instance buffers');
grass.tick(0, lens, spin, foot);
assert.equal(windTime.value, 0);
assert(behind.value.equals(foot));
grass.dispose();
console.log('Meadow masks, fixed roots, mobile density, wind clock, step recovery and static buffers OK');

import assert from 'node:assert/strict';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { bake, box, group, mesh, special } from '../src/shapes.js';
import { traveller } from '../src/traveller.js';
import { spatialView } from '../src/visibility.js';

// Expansion of the compressed templates must preserve all original seam attributes.
for (const [w, h, d, r] of [
  [2, 3, 4, 0.1],
  [0.3, 0.19, 0.04, 0.05],
  [1, 1, 1, 0.5],
]) {
  const shape = box(group(), '#abc', 0, 0, 0, w, h, d, r).geometry;
  const ref = new RoundedBoxGeometry(w, h, d, 1, r);
  const expanded = shape.toNonIndexed();
  assert.ok(shape.attributes.position.count < ref.attributes.position.count);
  for (const name of ['position', 'normal', 'uv'])
    assert.deepEqual(expanded.attributes[name].array, ref.attributes[name].array);
}

// Mixed sources, nested rotations, nonuniform scaling, colours and UVs.
const root = group(null, 3, 2, 1),
  pivot = group(root, -2, 3, 4);
pivot.rotation.set(0.41, 1.31, -0.27);
pivot.scale.set(4, 1, 0.73);
const mat = special(
  new T.MeshStandardMaterial({ map: new T.Texture(), vertexColors: true, color: '#55ccaa' }),
);
const a = mesh(pivot, new T.BoxGeometry(), mat, 2, -3, 0.2);
const b = mesh(pivot, new T.SphereGeometry(1, 8, 6).toNonIndexed(), mat, 1, 2, 3);
const c = new T.BufferAttribute(new Float32Array(b.geometry.attributes.position.count * 3).fill(0.25), 3);
b.geometry.setAttribute('color', c);
root.updateWorldMatrix(true, true);
const reference = [a, b].map((item) => {
  const local = root.matrixWorld.clone().invert().multiply(item.matrixWorld);
  const g = item.geometry.index ? item.geometry.toNonIndexed() : item.geometry.clone();
  return g.applyMatrix4(local);
});
bake(root);
assert.equal(root.children.length, 1);
const result = root.children[0].geometry.toNonIndexed();
for (const name of ['position', 'normal', 'uv']) {
  const expected = reference.flatMap((g) => Array.from(g.attributes[name].array));
  assert.deepEqual(result.attributes[name].array, new Float32Array(expected));
}
const colors = result.attributes.color.array;
for (let i = 0; i < colors.length; i++) {
  const expected = i < reference[0].attributes.position.count * 3 ? mat.color.toArray()[i % 3] : 0.25;
  assert.equal(colors[i], Math.fround(expected));
}

// Compare the reduced colour pass with an unfiltered planet. Keep a complete
// index for shadows and test picking even when the colour range is empty.
const globe = group(),
  sphere = new T.SphereGeometry(10, 160, 100);
const full = new T.Mesh(sphere.clone()),
  model = mesh(globe, sphere, 0x88aa11);
const camera = new T.PerspectiveCamera(42, 0.52, 0.1, 152);
const select = spatialView(globe, [model], model, null);
const ray = new T.Raycaster();
for (let i = 0; i < 14; i++) {
  globe.rotation.set(i * 0.13, i * 0.77, -i * 0.17);
  globe.updateMatrixWorld(true);
  full.matrixWorld.copy(model.matrixWorld);
  camera.position.set(0, 0, i % 3 === 0 ? 45 : 15);
  camera.lookAt(0, 0, i === 3 ? 70 : 0);
  camera.updateMatrixWorld();
  select(camera);
  model.onBeforeRender();
  const { count } = sphere.drawRange;
  if (i % 3 !== 0) assert.ok(count < sphere.index.count);
  if (i === 3) assert.equal(count, 0);
  for (const p of [
    [0, 0],
    [0.22, 0.31],
    [-0.65, -0.31],
  ]) {
    ray.setFromCamera(new T.Vector2(...p), camera);
    const hit = ray.intersectObject(full)[0];
    const visible = T.Mesh.prototype.raycast;
    const hits = [];
    visible.call(model, ray, hits);
    if (hit) assert(hits.some((h) => h.point.distanceTo(hit.point) < 1e-6));
  }
  ray.set(new T.Vector3(0, 0, 24), new T.Vector3(0, 0, -1));
  assert.ok(ray.intersectObject(model)[0].point.distanceTo(ray.intersectObject(full)[0].point) < 1e-6);
  assert.equal(sphere.drawRange.count, count);
  model.onAfterRender();
  assert.equal(sphere.drawRange.count, Infinity);
  assert.deepEqual(sphere.index.array.slice().sort(), full.geometry.index.array.slice().sort());
}
// Verify the actual baked shoes throughout the stride, including starts and stops.
const player = group();
const hero = traveller(player);
const bounds = new T.Box3();
for (const weight of [0, 0.35, 0.7, 1]) {
  for (let step = 0; step < 48; step++) {
    const phase = (step * Math.PI) / 24;
    hero.pose(phase / 13, phase, weight, phase * 0.5);
    bounds.setFromObject(player, true);
    assert(bounds.min.y > -0.01 && bounds.min.y < 0.012, 'Walking contact with the surface');
    assert(bounds.max.y > 1.56 && bounds.max.y < 1.76, 'Avatar height');
  }
}
console.log('Indexed geometry, visible surface, picking, shadow range and walking contact OK');

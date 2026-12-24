import assert from 'node:assert/strict';
import * as T from 'three';
import { group, ball } from '../src/shapes.js';
import { landLight, lightBatches, weatherTime } from '../src/weather.js';

// Two different surface normals and nested crowns survive a single draw batch.
const grove = group();
const roots = [new T.Vector3(10, 0, 0), new T.Vector3(0, 0, 10)];
for (const pos of roots) {
  const tree = group(grove);
  tree.position.copy(pos);
  tree.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), pos.clone().normalize());
  const branch = group(tree);
  branch.position.y = 1.6;
  ball(branch, '#257932', 0.2, 0.3, 0, 0.7, 0.6, 0.7);
}
const release = lightBatches(grove, true);
assert.equal(grove.children.length, 1);
const [batch] = grove.children;
const { treeRoot, position } = batch.geometry.attributes;
assert.equal(treeRoot.count, position.count);
for (let i = 0; i < position.count; i++) {
  const origin = new T.Vector3().fromBufferAttribute(treeRoot, i);
  assert(origin.equals(roots[Number(i >= position.count / 2)]));
  const point = new T.Vector3().fromBufferAttribute(position, i);
  assert(point.sub(origin).dot(origin.normalize()) > 1);
}
const compile = (m, type) => {
  const shader = { ...T.ShaderLib[type], uniforms: {} };
  m.onBeforeCompile(shader);
  return shader;
};
const leaves = compile(batch.material, 'standard');
const shadow = compile(batch.customDepthMaterial, 'depth');
const ground = compile(landLight(new T.MeshStandardMaterial()), 'standard');
assert.notEqual(batch.material.customProgramCacheKey(), new T.MeshStandardMaterial().customProgramCacheKey());
assert(!ground.vertexShader.includes('treeRoot'));
assert(leaves.vertexShader.includes('treeRoot') && shadow.vertexShader.includes('treeRoot'));
assert.equal(leaves.uniforms.breeze, shadow.uniforms.breeze);
assert.equal(leaves.uniforms.breeze, ground.uniforms.breeze);
weatherTime(2.4, false, 0.7);
assert.equal(shadow.uniforms.breeze.value, 2.4);
assert.equal(ground.uniforms.evening.value, 0.7);
assert.equal(ground.uniforms.daylight.value, 1);
weatherTime(0, true, 0);
assert.equal(shadow.uniforms.breeze.value, 0);
assert.equal(ground.uniforms.daylight.value, 0);
let disposed = 0;
for (const material of [batch.material, batch.customDepthMaterial])
  material.addEventListener('dispose', () => disposed++);
release();
assert.equal(disposed, 2);
console.log('Tree anchors, shared wind for shadow and canopy, cloud light and GPU cleanup OK');

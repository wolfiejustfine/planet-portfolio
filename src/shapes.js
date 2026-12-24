import { R, height } from './terrain.js';
export { R };
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export const PI = Math.PI,
  tau = 2 * PI;
export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  front = v(0, 0, 1),
  north = v(0, 1, 0);
export const unit = (x, y) => v(x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y))).normalize();
export const dir = (p, q) => q.clone().addScaledVector(p, -q.dot(p)).normalize();
export const arc = (a, b, t) => {
  let d = a.angleTo(b);
  return d < 0.0001
    ? a.clone()
    : a
        .clone()
        .multiplyScalar(Math.sin((1 - t) * d))
        .addScaledVector(b, Math.sin(t * d))
        .normalize();
};
export const basis = (up, forward) =>
  new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(v().crossVectors(up, forward).normalize(), up, forward),
  );
export const ground = (parent, n, look = front, alt = 0) => {
  const a = group(parent);
  a.position.copy(n).multiplyScalar(R + height(n) + alt);
  let z = dir(n, look);
  if (z.lengthSq() < 0.5) z = dir(n, north).negate();
  a.quaternion.copy(basis(n, z));
  return a;
};
let seed = 41762;
export const random = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
export function group(p, x = 0, y = 0, z = 0) {
  let a = new T.Group();
  a.position.set(x, y, z);
  p?.add(a);
  return a;
}
const cache = new Map(),
  mats = new Map();
export function mat(color) {
  if (color.isMaterial) return color;
  if (!mats.has(color)) mats.set(color, new T.MeshStandardMaterial({ color, roughness: 0.72 }));
  return mats.get(color);
}
function geo(id, f) {
  if (!cache.has(id)) cache.set(id, f());
  return cache.get(id);
}
export function mesh(p, g, c, x = 0, y = 0, z = 0) {
  const a = new T.Mesh(g, mat(c));
  p.add(a);
  a.position.set(x, y, z);
  a.castShadow = a.receiveShadow = true;
  return a;
}
export function ball(p, c, x, y, z, w, h = w, d = w, l = 12) {
  const m = mesh(
    p,
    geo('s' + l, () => new T.SphereGeometry(1, l, Math.ceil(l * 0.7))),
    c,
    x,
    y,
    z,
  );
  m.scale.set(w, h, d);
  return m;
}
export function box(p, c, x, y, z, w, h, d, r = 0) {
  let g = r
    ? geo([w, h, d, r].join(), () => new RoundedBoxGeometry(w, h, d, 1, r))
    : geo('b', () => new T.BoxGeometry());
  let m = mesh(p, g, c, x, y, z);
  if (!r) m.scale.set(w, h, d);
  return m;
}
export function cyl(p, c, x, y, z, rt, rb, h, s = 20) {
  let g = geo('c' + [rt / rb, s].join(), () => new T.CylinderGeometry(rt / rb, 1, 1, s));
  let m = mesh(p, g, c, x, y, z);
  m.scale.set(rb, h, rb);
  return m;
}
export function rod(p, c, a, b, r = 0.04, s = 8) {
  const A = v(...a),
    B = v(...b),
    m = A.clone().lerp(B, 0.5),
    g = cyl(p, c, ...m.toArray(), r, r, A.distanceTo(B), s);
  g.quaternion.setFromUnitVectors(north, B.sub(A).normalize());
  return g;
}
export function hoop(p, c, x, y, z, r, t, s = 32, angle = tau) {
  return mesh(
    p,
    geo('o' + [r, t, s, angle], () => new T.TorusGeometry(r, t, 8, s, angle)),
    c,
    x,
    y,
    z,
  );
}
export function badge(p, c, x, y, z, r, d = 0.05) {
  const m = cyl(p, c, x, y, z, r, r, d, 32);
  m.rotation.x = PI / 2;
  return m;
}
export function solid(p, c, points, thick = 0.05, bevel = 0.014) {
  const path = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
  let g = geo(
    'solid' + JSON.stringify([points, thick, bevel]),
    () =>
      new T.ExtrudeGeometry(path, {
        depth: thick,
        bevelEnabled: bevel > 0,
        bevelSegments: 2,
        steps: 1,
        bevelSize: bevel,
        bevelThickness: bevel,
        curveSegments: 5,
      }),
  );
  return mesh(p, g, c);
}
export function star(p, c, x, y, z, r) {
  let pts = Array.from({ length: 10 }, (_, i) => {
    let t = (i * PI) / 5,
      l = i % 2 ? r * 0.51 : r;
    return [l * Math.sin(t), l * Math.cos(t)];
  });
  let a = solid(p, c, pts, 0.035, r * 0.06);
  a.position.set(x, y, z);
  return a;
}
// Combine fixed objects by material family. Vertex colors keep every facade and prop individually tinted.
const shared = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
export function bake(root) {
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert();
  let bins = new Map();
  root.traverse((o) => {
    if (!o.isMesh) return;
    let m = o.material;
    let key = m.userData.batch || (m.userData.custom ? m : shared);
    if (!bins.has(key)) bins.set(key, []);
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    if (!key.map) g.deleteAttribute('uv');
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    if (key.vertexColors && !g.attributes.color) {
      let a = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < a.length; i += 3) m.color.toArray(a, i);
      g.setAttribute('color', new T.BufferAttribute(a, 3));
    }
    bins.get(key).push(g);
  });
  root.clear();
  for (let [m, gs] of bins) {
    let all = mergeGeometries(gs, false);
    let o = mesh(root, all, m);
    gs.forEach((g) => g.dispose());
    o.castShadow = m.userData.casts !== false;
  }
  return root;
}
export function special(m, casts = true) {
  m.userData = { custom: true, casts };
  return m;
}
export const glow = special(
  new T.MeshStandardMaterial({ color: 0xfff5c2, emissive: 0xffc247, emissiveIntensity: 0.35 }),
);
export function clearGeometryCache() {
  for (let g of cache.values()) g.dispose();
  cache.clear();
}

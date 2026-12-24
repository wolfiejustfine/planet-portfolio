import * as T from 'three';
import { R, v, group, ground, box, ball, rod, cyl, mesh, hoop, bake, tau } from './shapes.js';
import { cedar, post, stone, softMap, dice } from './paint.js';
import { at, height, BRIDGE, HALF, bridgeTop, PIER, dockTop } from './terrain.js';
import { bobLamp } from './square.js';
import beacon from './beacon.glb';

const fittings = bobLamp(beacon);
const iron = '#264960',
  brass = '#ffb33a';
const up = (n, h) => n.clone().multiplyScalar(R + h);
const pt = (x, y, h) => up(at(x, y), h).toArray();
function platform(p, x, y, h) {
  const n = at(x, y);
  const a = ground(p, n, at(x, y - 1), h - height(n));
  // Local right is increasing x. Correct for meridian convergence.
  a.quaternion.setFromRotationMatrix(
    new T.Matrix4().makeBasis(
      v(Math.cos(x / R), -Math.sin(x / R) * Math.sin(y / R), -Math.sin(x / R) * Math.cos(y / R)),
      n,
      v(0, -Math.cos(y / R), Math.sin(y / R)),
    ),
  );
  return a;
}
function cap(p) {
  for (const [geo, m] of fittings) mesh(p, geo, m);
  for (let i = 0; i < 6; i++) {
    const a = (tau * i) / 6;
    rod(
      p,
      iron,
      [0.13 * Math.cos(a), 0.16, 0.13 * Math.sin(a)],
      [0.17 * Math.cos(a), 0.45, 0.17 * Math.sin(a)],
      0.013,
      5,
    );
  }
}
function bulwark(p, y) {
  for (const [z, r] of [
    [-0.08, 0.121],
    [0.52, 0.11],
    [0.568, 0.11],
  ]) {
    cyl(p, z < 0 ? iron : brass, 0, z + y, 0, r, r, 0.035, 10);
  }
}
export function crossing(world, garden, shadow) {
  const r = dice(334),
    glints = group(world);
  // Picking proxy follows the actual deck and the rail silhouette. Raycast it explicitly.
  const triangles = [];
  function strip(a, b, c, d) {
    triangles.push(...a, ...b, ...c, ...b, ...d, ...c);
  }
  function lip(x, side, h = 0) {
    return pt(x, BRIDGE + 0.732 * side, bridgeTop(x) + h);
  }
  for (let i = 0; i < 34; i++) {
    const a = HALF * (i / 17 - 1),
      b = HALF * ((i + 1) / 17 - 1);
    strip(lip(a, -1), lip(b, -1), lip(a, 1), lip(b, 1));
    for (const s of [-1, 1]) strip(lip(a, s), lip(b, s), lip(a, s, 0.69), lip(b, s, 0.69));
  }
  for (let i = 0; i < 12; i++) {
    const a = -5.01 - i * 0.198,
      b = a - 0.198;
    const edge = (s, y) => pt(PIER + s * 0.57, y, dockTop);
    strip(edge(-1, a), edge(-1, b), edge(1, a), edge(1, b));
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(triangles, 3));
  const pickDeck = new T.Mesh(geo, new T.MeshBasicMaterial({ side: T.DoubleSide }));
  pickDeck.visible = false;
  world.add(pickDeck);
  const haloMat = new T.SpriteMaterial({
    map: softMap(),
    color: '#ffad4f',
    blending: T.AdditiveBlending,
    transparent: true,
    opacity: 0.84,
    depthWrite: false,
  });
  const light = new T.PointLight('#ff9f3c', 0, 4.7, 1.77);
  light.position.copy(up(at(0, BRIDGE), 1.69));
  world.add(light);
  function glowAt(x, y, h) {
    const glow = new T.Sprite(haloMat);
    glow.position.copy(up(at(x, y), h));
    glow.scale.setScalar(1.37);
    glints.add(glow);
  }
  const span = 2 * HALF,
    step = span / 17;
  const wood = ['#f5a657', '#c87539', '#e18c46', '#ffbd6a', '#de8045'];
  // Each cross plank is tangent to the arch at its centre. It spans the full walkway.
  for (let i = 0; i < 17; i++) {
    const x = -HALF + (i + 0.5) * step,
      h = bridgeTop(x);
    const a = platform(garden, x, BRIDGE, h);
    a.rotateZ(Math.atan2(bridgeTop(x + 0.01) - bridgeTop(x - 0.01), 0.02 * (1 + h / R)));
    box(
      a,
      cedar(wood[i % 5]),
      0,
      -0.059,
      0,
      1.72 + r() * 0.053,
      0.114,
      step * (1 + h / R) - 0.005,
      0.023,
    ).rotateY(Math.PI * 0.5);
    for (const s of [-1, 1]) cyl(a, iron, 0, -0.002, s * 0.59, 0.025, 0.026, 0.015, 7);
  }
  for (const side of [-1, 1]) {
    const y = BRIDGE + side * 0.724;
    for (const lift of [-0.176, 0.675]) {
      // Two laminated beams and rails with brass pins.
      for (let j = 0; j < 20; j++) {
        const a = -HALF + (span * j) / 20,
          b = a + span / 20;
        rod(
          garden,
          cedar(lift < 0 ? '#87482f' : '#ac5127'),
          pt(a, y, bridgeTop(a) + lift),
          pt(b, y, bridgeTop(b) + lift),
          lift < 0 ? 0.121 : 0.061,
          8,
        );
      }
    }
    for (let i = -2; i <= 2; i++) {
      const end = Math.abs(i) === 2,
        x = i * 0.776,
        h = bridgeTop(x);
      const a = platform(garden, x, y, h);
      if (end) {
        box(a, stone('#76645a'), 0, -0.33, 0, 0.49, 0.5, 0.5, 0.09);
        box(a, stone('#dbbc91'), 0, -0.13, 0, 0.55, 0.161, 0.55, 0.048);
        shadow.under(at(x, y), 0.6);
      }
      cyl(a, post(end ? '#954725' : '#b9602f'), 0, 0.263, 0, 0.091, 0.114, 0.972, 9);
      bulwark(a, 0);
      cyl(a, iron, 0, 0.732, 0, 0.126, 0.117, 0.059, 10);
      if (end) {
        cap(group(a, 0, 0.756, 0));
        glowAt(x, y, h + 1.05);
      } else ball(a, brass, 0, 0.801, 0, 0.077, 0.092, 0.077, 8);
      if (i < 2) {
        for (let j = 0; j < 5; j++) {
          function ropePoint(k) {
            const t = k / 5,
              X = x + t * 0.776;
            return pt(X, y, bridgeTop(X) + 0.414 - 0.117 * Math.sin(t * Math.PI));
          }
          rod(garden, '#edc486', ropePoint(j), ropePoint(j + 1), 0.023, 6);
        }
      }
    }
  }
  // The dock is walkable up to the last board.
  for (let i = 0; i < 12; i++) {
    const y = -5.11 - i * 0.198;
    const a = platform(garden, PIER, y, dockTop);
    box(a, cedar(wood[(i + 2) % 5]), 0, -0.055, 0, 1.16 + r() * 0.07, 0.106, 0.192, 0.019);
    for (const s of [-1, 1]) cyl(a, iron, s * 0.41, -0.004, 0, 0.017, 0.017, 0.017, 7);
  }
  for (const s of [-1, 1])
    for (const y of [-5.26, -6.29, -7.22]) {
      const x = PIER + s * 0.551;
      const a = platform(garden, x, y, dockTop);
      cyl(a, post('#80462d'), 0, -0.143, 0, 0.092, 0.104, 0.85, 10);
      for (let j = 0; j < 3; j++) cyl(a, '#ffd583', 0, 0.153 + j * 0.031, 0, 0.103, 0.103, 0.026, 10);
      cyl(a, cedar('#e3984a'), 0, 0.279, 0, 0.088, 0.09, 0.017, 10);
    }
  glints.visible = false;
  const ring = platform(garden, PIER - 0.61, -6.69, 0.13);
  hoop(ring, '#ed4934', 0, 0, 0, 0.175, 0.057, 20).rotation.y = Math.PI / 2;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const piece = box(
      ring,
      '#fff8dd',
      0,
      0.176 * Math.cos(a),
      0.176 * Math.sin(a),
      0.107,
      0.11,
      0.08,
      0.019,
    );
    piece.rotateX(a);
  }
  const boat = platform(world, 0.795, -7.49, -0.072);
  boat.rotateY(-0.51);
  const hull = group(boat);
  for (const [y, w, h, d, c] of [
    [-0.011, 0.784, 0.219, 0.348, '#b72332'],
    [0.075, 0.794, 0.158, 0.363, '#ff5539'],
    [0.141, 0.773, 0.111, 0.348, '#fff2c4'],
    [0.182, 0.71, 0.086, 0.291, cedar('#cf6b30')],
  ]) {
    ball(hull, c, 0, y, 0, w, h, d, 16);
  }
  for (const side of [-1, 1]) {
    box(hull, cedar('#ffc071'), 0.34 * side, 0.244, 0, 0.129, 0.054, 0.419, 0.015);
    for (let j = -1; j < 2; j++)
      ball(hull, iron, j * 0.304, 0.098, 0.346 * side * (j === 0 ? 1 : 0.916), 0.049, 0.049, 0.026, 8);
  }
  rod(hull, post('#8c4a24'), [-0.061, 0.198, 0], [-0.061, 1.565, 0], 0.028);
  ball(hull, brass, -0.061, 1.58, 0, 0.057);
  for (const sign of [-1, 1]) {
    const pos = [],
      idx = [],
      uv = [];
    for (let i = 0; i <= 12; i++)
      for (let j = 0; j <= 8; j++) {
        const u = j / 8,
          t = i / 12;
        pos.push(
          -0.061 + sign * (0.04 + u * (1 - t) * (sign < 0 ? 0.51 : 0.716)),
          0.375 + t * (sign < 0 ? 0.929 : 1.074) + 0.056 * u * u * (1 - t),
          0.17 * Math.sin(u * Math.PI) * (1 - t),
        );
        uv.push(u, t);
        const k = i * 9 + j;
        if (j < 8 && i < 12)
          idx.push(k, k + 1, k + 9, k + 1, k + 10, k + 9, k + 9, k + 1, k, k + 9, k + 10, k + 1);
      }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    // Two-sided cloth with independent normals.
    const cloth = geo.toNonIndexed();
    cloth.computeVertexNormals();
    mesh(hull, cloth, sign === 1 ? '#fff9e0' : '#ffaf1d');
  }
  const flag = box(hull, '#ff4936', 0.062, 1.514, 0, 0.262, 0.111, 0.029, 0.012);
  flag.rotation.z = -0.144;
  bake(hull);
  const base = boat.position.clone();
  return {
    boat,
    pickDeck,
    tick(t, night) {
      glints.visible = night;
      light.intensity = night ? 3.62 : 0;
      boat.position.copy(base).multiplyScalar(1 + 0.0024 * Math.sin(t * 1.78));
      hull.rotation.x = 0.066 * Math.sin(t * 1.97);
      hull.rotation.y = 0.073 * Math.cos(t * 1.18);
    },
  };
}

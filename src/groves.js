import * as T from 'three';
import { R, at, loop, bank, height, channel, riverWidth } from './terrain.js';
import { ball, ground, group, cyl, mesh, tau, v } from './shapes.js';
import { dice, stone, softMap } from './paint.js';
import { onTrail } from './hills.js';
const frond = new T.OctahedronGeometry(1);
const greens = ['#498d38', '#8abc39', '#b9d948', '#3da65c'];
function fern(p, r) {
  for (let j = 0; j < 7; j++) {
    const a = group(p);
    a.rotateY(j * 2.39);
    a.scale.setScalar(0.64 + 0.55 * r());
    for (let i = 0; i < 5; i++) {
      const t = i * 0.217;
      const leaf = mesh(
        a,
        frond,
        greens[(i + j) % 4],
        0.034 + t * 0.286,
        0.047 + 0.19 * Math.sin(t * 2.01),
        0,
      );
      leaf.scale.set(0.088 - i * 0.005, 0.022, 0.069 - i * 0.009);
      leaf.rotation.z = 1.02 - 1.42 * t;
      leaf.rotation.y = 0.42 * (i % 2 ? 1 : -1);
    }
  }
}
function toadstool(p, r) {
  for (let j = 0; j < 3; j++) {
    const a = group(p, (j - 1) * 0.177, 0, r() * 0.186);
    a.scale.setScalar(j === 1 ? 1.06 : 0.45 + r() * 0.33);
    a.rotation.z = (r() - 0.5) * 0.49;
    cyl(a, '#ffecbf', 0, 0.092, 0, 0.043, 0.063, 0.221, 8);
    ball(a, '#fff0c1', 0, 0.19, 0, 0.141, 0.032, 0.141, 7);
    ball(a, j === 2 ? '#f68d23' : '#e84324', 0, 0.225, 0, 0.149, 0.106, 0.149, 8);
    for (let k = 0; k < 4; k++)
      ball(a, '#fff2cb', Math.cos(k * 2) * 0.079, 0.309, Math.sin(k * 2) * 0.079, 0.027, 0.014, 0.026, 5);
  }
}
export function crags(garden, shadow, obstacles) {
  const r = dice(1924);
  // Tapered, irregular weathered faces with a bevel and a flat crown.
  const rockMesh = new T.CylinderGeometry(0.76, 0.84, 1.73, 7, 3, false);
  const a = rockMesh.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i),
      z = a.getZ(i),
      y = a.getY(i);
    const k = (y > 0.8 ? 0.83 : y < -0.8 ? 0.77 : 1.18) + 0.092 * Math.cos(8 * x + 7 * z);
    a.setXYZ(i, x * k + 0.13 * y, y + 0.075 * x - 0.1 * z, z * k);
  }
  const base = rockMesh.toNonIndexed();
  base.computeVertexNormals();
  const wet = new T.MeshStandardMaterial({ roughness: 0.36, vertexColors: true });
  wet.userData.custom = true;
  const wetStones = ['#557481', '#607883', '#59717a'].map((c) => {
    const m = new T.MeshBasicMaterial({ color: c });
    m.userData.batch = wet;
    return m;
  });
  function boulder(n, size, ratio = 0.91, damp = false, moss = false) {
    const p = ground(garden, n);
    const c = damp
      ? wetStones[Math.floor(r() * 3)]
      : stone(['#827573', '#b1a08a', '#94918c', '#b9b1a2'][Math.floor(r() * 4)]);
    const h = size * ratio;
    p.rotateY(r() * tau);
    const rock = mesh(p, base, c, 0, h * 0.145, 0);
    rock.rotation.set(0.106 * r(), 0.65 * r(), 0.154 * r());
    rock.scale.set(size, h, size * (0.71 + 0.52 * r()));
    if (size > 0.321) {
      obstacles.push({ n, size: size * 0.87, rock: true });
      shadow.under(n, size * 1.52);
    }
    if (moss) {
      for (let j = 0; j < 5; j++) {
        const a = (tau * j) / 5;
        ball(
          p,
          greens[(j + 1) % 3],
          Math.cos(a) * size * 0.31,
          h * (0.914 + r() * 0.064),
          Math.sin(a) * size * 0.31,
          size * 0.398,
          h * 0.209,
          size * 0.381,
          6,
        );
      }
    }
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 21; i++) {
      const y = 7.77 + i * 0.139 + 0.14 * r(),
        offset = 0.178 + 0.55 * r();
      const x = channel(y) + s * (riverWidth(y) + offset);
      boulder(
        at(x, y),
        (0.216 + r() * 0.356) * (i < 3 ? 0.69 : 1),
        0.72 + 0.65 * r(),
        offset < 0.39,
        i % 3 !== 1,
      );
    }
    for (let i = 0; i < 14; i++) {
      const x = s * (1.13 + r() * 1.14),
        y = 7.97 + r() * 2.54;
      if (bank(x, y) > 0.29 && height(at(x, y)) > 0.32) fern(ground(garden, at(x, y)), r);
    }
  }
  for (const [x, y] of [
    [-8.76, 6.42],
    [8.65, 7],
    [-8.26, -6.2],
    [7.24, -6.82],
    [-8.46, 22.72],
    [-2.63, -26.74],
    [4.67, -18.96],
  ]) {
    for (let j = 0; j < 13; j++) {
      const n = at(x + r() * 2.76 - 1.38, y + r() * 2.86 - 1.43);
      const size = 0.158 + r() ** 2 * 0.65;
      if (onTrail(n, size + 0.175) || obstacles.some((o) => o.n.distanceTo(n) * R < o.size + size * 0.81))
        continue;
      boulder(n, size, 0.57 + r() * 0.97, false, r() < 0.55);
    }
  }
  return boulder;
}
// Flowers share one small instanced petal mesh for all colours and sizes.
export function understory(world, garden, blocked, shadow, obstacles) {
  const r = dice(47329);
  const centers = [
    [-1.21, -3.77],
    [0.943, -3.29],
    [1.74, -4.37],
    [-2.04, -4.49],
    [-3.97, 1.58],
    [4.41, 2.24],
    [-3.05, 7.19],
    [2.43, 6.84],
    [-9.63, 2.1],
    [-11.46, 3.54],
    [8.39, 4.76],
    [4.63, -8.22],
    [-4.87, -9.41],
    [3.29, 11.67],
    [-3.77, 14.52],
    [-0.65, 26.49],
    [3.77, 24.99],
    [6.76, 27.7],
    [0.61, 30.73],
    [-5.63, 29.3],
    [1.73, -25.13],
    [-2.6, -22.14],
    [6.06, -19.83],
    [-3.93, 19.04],
    [8.49, 18.26],
  ];
  const palette = ['#ff777f', '#fffde8', '#ffb22b', '#bc84ff', '#ff67aa', '#fff4a8'];
  const pieces = [],
    tmp = new T.Object3D(),
    origin = v(),
    q = new T.Quaternion(),
    m = new T.Matrix4();
  const part = (x, y, z, a, b, c, rot, color) => {
    tmp.position.set(x, y, z);
    tmp.scale.set(a, b, c);
    tmp.rotation.set(0, rot, 0);
    tmp.updateMatrix();
    pieces.push([m.clone().multiply(tmp.matrix), color]);
  };
  for (let i = 0; i < centers.length; i++) {
    const [x, y] = centers[i];
    for (let j = 0; j < (i < 15 ? 31 : 16); j++) {
      const a = 2.4 * j,
        k = 0.202 * Math.sqrt(j + 0.3);
      const n = at(x + k * Math.cos(a), y + k * Math.sin(a));
      if (blocked(n, 0.036) || obstacles.some((o) => o.n.distanceToSquared(n) * 100 < (o.size + 0.047) ** 2))
        continue;
      const s = 0.62 + r() * 0.78;
      origin.copy(n).multiplyScalar(R + height(n) - 0.021);
      q.setFromUnitVectors(v(0, 1, 0), n);
      m.compose(origin, q, v(s, s, s));
      const h = 0.173 + r() * 0.148;
      part(0, h * 0.46, 0, 0.013, h * 0.578, 0.014, 0, '#30834b');
      part(0.036, h * 0.41, 0, 0.079, 0.023, 0.034, j, '#6ab53c');
      for (let z = 0; z < 5; z++) {
        const a = (tau * z) / 5 + j;
        part(
          0.049 * Math.cos(a),
          h,
          0.049 * Math.sin(a),
          0.059,
          0.033,
          0.039,
          -a,
          palette[(i + (j % 3 === 0 ? 1 : 0)) % 6],
        );
      }
      part(0, h + 0.029, 0, 0.039, 0.037, 0.039, 0, j % 2 ? '#ffbf2c' : '#ffef76');
    }
  }
  const petals = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshLambertMaterial(),
    pieces.length,
  );
  pieces.forEach(([m, c], i) => {
    petals.setMatrixAt(i, m);
    petals.setColorAt(i, new T.Color(c));
  });
  petals.receiveShadow = true;
  world.add(petals);
  for (let j = 0; j < 69; j++) {
    const a = (j % 2 ? 2.54 : 0.23) + 0.97 * r(),
      n = loop(a, (r() > 0.5 ? 1 : -1) * (0.731 + r() * 0.86));
    if (blocked(n, 0.12)) continue;
    const p = ground(garden, n);
    p.rotateY(r() * tau);
    p.scale.setScalar(0.72 + r() * 0.65);
    if (j % 4 === 0) toadstool(p, r);
    else fern(p, r);
    shadow.under(n, 0.424);
  }
  for (const [x, y] of [
    [-5.06, -2.61],
    [4.91, 2.62],
    [8.23, -4.43],
    [-4.6, 2.51],
  ]) {
    for (let i = 0; i < 13; i++) {
      const n = at(x + r() * 1.66 - 0.83, y + r() * 1.34 - 0.67);
      if (blocked(n, 0.254)) continue;
      const p = ground(garden, n),
        k = 0.19 + r() * 0.285;
      for (let j = 0; j < 5; j++) {
        const a = (tau * j) / 5;
        ball(
          p,
          ['#187951', '#31995c', '#77be38', '#9bce3d', '#49b270'][j],
          Math.cos(a) * k * 0.58,
          k * 0.39,
          Math.sin(a) * k * 0.58,
          k * 0.692,
          k * (0.61 + r() * 0.48),
          k * 0.642,
          7,
        );
        if (i % 2 === 0)
          ball(
            p,
            '#ff6982',
            Math.cos(a) * k * 0.75,
            k * 1.239,
            Math.sin(a) * k * 0.75,
            0.058,
            0.06,
            0.058,
            5,
          );
      }
      shadow.under(n, k * 1.62);
    }
  }
  for (const [x, y] of [
    [-0.7, 27.8],
    [5.01, 25.9],
    [-1.46, -27.1],
    [-4.73, 21.32],
    [6.15, -21.43],
  ]) {
    for (let i = 0; i < 8; i++) {
      const n = at(x + (r() - 0.5) * 3.54, y + (r() - 0.5) * 3.37);
      if (blocked(n, 0.214)) continue;
      const p = ground(garden, n);
      p.rotateY(tau * r());
      if (i === 2) toadstool(p, r);
      else fern(p, r);
      shadow.under(n, 0.375);
    }
  }
  return wildlife(world, centers, r);
}
function wildlife(world, centers, r) {
  const motes = [],
    wings = [];
  const motemat = new T.MeshBasicMaterial({
    color: '#fff491',
    transparent: true,
    opacity: 0.77,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const particles = new T.InstancedMesh(new T.PlaneGeometry(1, 1), motemat, 194);
  particles.frustumCulled = false;
  motemat.map = softMap();
  world.add(particles);
  const butterflies = new T.InstancedMesh(new T.SphereGeometry(1, 6, 4), new T.MeshLambertMaterial(), 12 * 4);
  world.add(butterflies);
  butterflies.frustumCulled = false;
  const tmp = new T.Object3D();
  for (let i = 0; i < particles.count; i++) {
    const [x, y] = centers[i % centers.length],
      n = at(x + (r() - 0.5) * 4.65, y + (r() - 0.5) * 3.54);
    motes.push({ n: n.multiplyScalar(R + height(n) + r() * 1.38 + 0.236), phase: r() * tau });
  }
  for (let j = 0; j < 12; j++) {
    const [x, y] = centers[j],
      n = at(x, y);
    wings.push({
      n: n.clone().multiplyScalar(R + height(n) + 0.61),
      q: new T.Quaternion().setFromUnitVectors(v(0, 1, 0), n),
    });
    for (let i = 0; i < 4; i++)
      butterflies.setColorAt(
        j * 4 + i,
        new T.Color(i % 2 ? ['#ff9514', '#5ee9ff', '#ff6faa'][j % 3] : '#48205d'),
      );
  }
  const inv = new T.Quaternion();
  return (t, night, camera, near) => {
    particles.visible = near || night > 0.001;
    butterflies.visible = near && night < 0.999;
    if (particles.visible) {
      inv.copy(world.quaternion).invert().multiply(camera.quaternion);
      motemat.opacity = near ? 0.54 + 0.46 * night : night;
      motes.forEach(({ n, phase }, i) => {
        tmp.position
          .copy(n)
          .add(
            v(
              0.244 * Math.sin(t + phase),
              0.136 * Math.cos(t * 1.26 + phase),
              0.169 * Math.sin(t * 0.86 + i),
            ),
          );
        tmp.quaternion.copy(inv);
        tmp.scale.setScalar((0.083 + 0.156 * night) * (0.65 + 0.43 * Math.cos(t * 2.68 + phase * 6)));
        tmp.updateMatrix();
        particles.setMatrixAt(i, tmp.matrix);
      });
      particles.instanceMatrix.needsUpdate = true;
    }
    if (butterflies.visible) {
      wings.forEach(({ n, q }, j) => {
        for (let i = 0; i < 4; i++) {
          const side = i < 2 ? 1 : -1;
          tmp.quaternion.copy(q);
          tmp.rotateY(t * 1.94 + j);
          tmp.rotateZ(side * (0.62 + Math.sin(t * 14.7 + j) * 0.58));
          tmp.position
            .copy(n)
            .add(v(0.368 * Math.sin(t + j), 0.151 * Math.sin(t * 2.45 + j), 0.326 * Math.cos(t + j)));
          tmp.position.add(v(side * 0.078, 0, (i % 2) * 0.073).applyQuaternion(tmp.quaternion));
          tmp.scale.set(i % 2 ? 0.089 : 0.069, 0.016, i % 2 ? 0.069 : 0.053).multiplyScalar(1 - night);
          tmp.updateMatrix();
          butterflies.setMatrixAt(j * 4 + i, tmp.matrix);
        }
      });
      butterflies.instanceMatrix.needsUpdate = true;
    }
  };
}

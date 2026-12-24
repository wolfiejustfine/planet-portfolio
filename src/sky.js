import * as T from 'three';
import { group, bake, ball, box, cyl, hoop, PI, random as rnd } from './shapes.js';
export function makeSky() {
  const world = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
  camera.position.z = 30;
  const sun = new T.DirectionalLight('#fff8e4', 2.45);
  sun.position.set(-5, 9, 6);
  const env = new T.HemisphereLight('#fffaff', '#c0dafa', 2.18);
  world.add(sun, env);
  const puffs = [];
  for (let [x, y, size] of [
    [-0.038, 0.2, 0.128],
    [0.16, 0.311, 0.049],
    [0.98, 0.325, 0.141],
    [0.865, 0.601, 0.073],
    [0.053, 0.759, 0.093],
    [0.19, 0.942, 0.134],
    [-0.046, 0.933, 0.243],
    [0.77, 1.02, 0.13],
    [1.022, 0.912, 0.232],
    [0.707, 0.101, 0.044],
  ]) {
    let p = group(world);
    for (let i = 0; i < 8; i++) {
      const a = i * 0.89,
        dx = (i - 3.5) * 0.24,
        rad = 0.326 + rnd() * 0.211;
      ball(
        p,
        '#f8ffff',
        dx,
        Math.sin(a) * 0.09 - 0.1,
        Math.cos(a) * 0.17,
        rad,
        0.31 + Math.cos(dx * 3) * 0.131,
        rad,
        13,
      );
    }
    ball(p, '#ffffff', -0.241, 0.154, 0.07, 0.492, 0.54, 0.411, 16);
    ball(p, '#ffffff', 0.23, 0.119, 0.122, 0.443, 0.39, 0.395, 18);
    bake(p);
    puffs.push({ p, x, y, size, phase: rnd() * 6 });
  }
  const sat = group(world);
  ball(sat, '#ff9b72', 0, 0, 0, 0.68, 0.68, 0.68, 36);
  for (const [a, w, c] of [
    [1.05, 0.068, '#ffe2ab'],
    [1.23, 0.024, '#fff6d8'],
  ]) {
    let r = hoop(sat, c, 0, 0, 0, a, w, 72);
    r.rotation.x = 1.27;
  }
  sat.rotation.z = 0.39;
  const moon = group(world);
  ball(moon, '#b19bfe', 0, 0, 0, 0.571, 0.571, 0.571, 24);
  for (let [x, y, z, r] of [
    [-0.2, 0.21, 0.46, 0.106],
    [0.18, 0.081, 0.517, 0.139],
    [-0.179, -0.249, 0.435, 0.081],
  ])
    ball(moon, '#9980e5', x, y, z, r, r, 0.058);
  const probe = group(world);
  cyl(probe, '#fff2e3', 0, 0, 0, 0.335, 0.327, 1.168, 20);
  ball(probe, '#ff6e55', 0, 0.565, 0, 0.336, 0.441, 0.333);
  cyl(probe, '#394580', 0, -0.653, 0, 0.19, 0.272, 0.25);
  ball(probe, '#ffab34', 0, -1.088, 0, 0.143, 0.413, 0.116);
  ball(probe, '#51b7fe', 0, 0.138, 0.321, 0.169, 0.169, 0.049);
  hoop(probe, '#6350c8', 0, 0.138, 0.341, 0.171, 0.035);
  for (let s of [-1, 1])
    ball(probe, '#fd6349', s * 0.318, -0.411, 0, 0.119, 0.289, 0.125).rotation.z = s * 0.351;
  probe.rotation.z = -0.66;
  for (const body of [sat, moon, probe]) bake(body);
  const points = Array.from({ length: 200 }, (_, i) => {
    let a = (i / 199) * Math.PI * 2;
    return new T.Vector3(1.05 * Math.cos(a), 0.266 * Math.sin(a), -3);
  });
  const ring = new T.Line(
    new T.BufferGeometry().setFromPoints(points),
    new T.LineDashedMaterial({
      color: 0xffffff,
      dashSize: 0.015,
      gapSize: 0.012,
      transparent: true,
      opacity: 0.61,
    }),
  );
  ring.computeLineDistances();
  ring.rotation.z = 0.335;
  world.add(ring);
  const field = document.querySelector('#specks');
  for (let i = 0; i < 165; i++) {
    let el = document.createElement('i');
    let big = i % 6 === 1;
    el.classList.toggle('shine', big);
    el.style.cssText =
      'left:' +
      rnd() * 100 +
      '%;top:' +
      rnd() * 100 +
      '%;--size:' +
      (big ? rnd() * 12 + 7 : rnd() * 3 + 1) +
      'px;--op:' +
      (rnd() * 0.45 + 0.45);
    field.append(el);
  }
  function frame(r, w, h, t, dark) {
    const k = w / h;
    camera.left = -k;
    camera.right = k;
    camera.updateProjectionMatrix();
    let aspect = Math.min(k, 1);
    env.intensity = dark ? 0.77 : 2.18;
    sun.intensity = dark ? 0.64 : 2.45;
    env.color.set(dark ? '#6c70c9' : '#fffaff');
    sun.color.set(dark ? '#8597ff' : '#fff8e4');
    puffs.forEach(({ p, x, y, size, phase }) => {
      p.position.set(
        k * (x * 2 - 1) + Math.sin(t * 0.09 + phase) * 0.034,
        1 - y * 2 + Math.cos(t * 0.145 + phase) * 0.019,
        -7,
      );
      p.scale.setScalar(size * Math.max(aspect, 0.61) * 1.57);
    });
    const tall = k < 0.9;
    sat.position.set(k * (tall ? 0.58 : 0.643), (tall ? 0.603 : 0.506) + 0.018 * Math.cos(t * 0.32), 0);
    sat.scale.setScalar(0.115 * aspect);
    moon.position.set(-k * 0.761, (tall ? -0.599 : -0.395) + 0.022 * Math.sin(t * 0.34), 0);
    moon.scale.setScalar(0.121 * aspect);
    ring.scale.setScalar(1.597 * aspect);
    ring.position.y = 0.019;
    probe.position.set(
      -k * 0.672 + 0.043 * Math.sin(t * 0.23),
      (tall ? 0.574 : 0.368) + 0.037 * Math.sin(t * 0.44),
      1,
    );
    probe.scale.setScalar(0.071 * aspect);
    probe.rotation.z = -0.61 + 0.106 * Math.sin(t * 0.52);
    r.render(world, camera);
  }
  return frame;
}

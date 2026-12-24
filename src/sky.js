import * as T from 'three';
import { group, bake, ball, cyl, hoop } from './shapes.js';
import { dice, paint } from './paint.js';
import { cloudBelt } from './clouds.js';
export function makeSky(onLoad) {
  const world = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
  camera.position.z = 30;
  const sun = new T.DirectionalLight('#fff8e4', 2.45);
  sun.position.set(-5, 9, 6);
  const env = new T.HemisphereLight('#fffaff', '#c0dafa', 2.18);
  world.add(sun, env);
  const clouds = cloudBelt(world, onLoad);
  const disk = new T.Sprite(
    new T.SpriteMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      map: paint(256, 256, (ctx) => {
        const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
        g.addColorStop(0, '#fffae7');
        g.addColorStop(0.313, '#fff7dd');
        g.addColorStop(0.324, '#fffef8');
        g.addColorStop(0.334, '#fff0f39e');
        g.addColorStop(0.65, '#ffd9f053');
        g.addColorStop(1, '#ffd5ef00');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 256, 256);
      }),
    }),
  );
  disk.renderOrder = -1;
  const lunar = new T.Sprite(disk.material.clone());
  lunar.material.color.set('#c3d6ff');
  lunar.renderOrder = -4;
  world.add(disk, lunar);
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
  // Preserve the star layout regardless of changes to the cloud mesh.
  const rnd = dice(1152811868);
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
  const sunUV = new T.Vector2(),
    pearl = new T.Color('#fff5e3'),
    gold = new T.Color('#fffbd1'),
    moonSky = new T.Color('#6c70c9'),
    moonlight = new T.Color('#8597ff');
  function frame(r, w, h, t, solar, view, rotation, walk, orbit = 0, wild = '', weather) {
    const { dark, dawn, dusk, east, height } = solar;
    const k = w / h;
    camera.left = -k;
    camera.right = k;
    camera.updateProjectionMatrix();
    let aspect = Math.min(k, 1);
    env.intensity = 2.18 - 1.41 * dark;
    sun.intensity = 2.45 - 1.81 * dark;
    env.color.set('#fffaff').lerp(moonSky, dark);
    sun.color.set('#fff8e4').lerp(moonlight, dark);
    const cover = (weather?.cover ?? 0) * (1 - orbit);
    clouds(view, rotation, t, walk, solar, weather?.climate, cover);
    const portrait = 1 - T.MathUtils.smoothstep(k, 0.64, 1.52);
    const side = east * (0.349 + 0.018 * east);
    // Raise the arc over the globe in overview. On narrow screens the horizon
    // is framed between trees, so shorten the horizontal path.
    const radius = T.MathUtils.lerp(1, 0.205, portrait);
    const offset = portrait * 0.088;
    sunUV.set(
      0.5 + offset + side * radius,
      0.489 + 0.311 * height * (1.36 - 0.36 * height) + portrait * 0.045,
    );
    sunUV.x = T.MathUtils.lerp(0.5 + side * (1.09 - 0.25 * portrait), sunUV.x, walk);
    sunUV.y = T.MathUtils.lerp(0.47 + 0.362 * height + 0.134 * portrait * (1 - 0.81 * height), sunUV.y, walk);
    disk.material.opacity =
      solar.sun * (1 - cover) ** 2 * (1 - orbit) * T.MathUtils.lerp(0.67 + 0.33 * (dawn + dusk), 1, walk);
    disk.material.color.set('#fff4d8').lerp(gold, dusk).lerp(pearl, dawn);
    disk.visible = disk.material.opacity > 0.002;
    disk.position.set(k * (sunUV.x * 2 - 1), sunUV.y * 2 - 1, -15);
    const scale = Math.max(0.55, aspect) * (0.73 + 0.27 * walk);
    disk.scale.setScalar((0.62 + 0.23 * dusk + 0.2 * dawn) * scale);
    lunar.material.opacity = solar.moon * (1 - cover) * walk * (1 - orbit);
    lunar.visible = lunar.material.opacity > 0.002;
    lunar.position.set(-0.535 * k, 0.64, -15);
    lunar.scale.setScalar(0.68 * scale);
    for (const obj of [probe, sat, moon, ring]) obj.visible = walk < 0.995;
    if (wild) {
      probe.visible = ring.visible = sat.visible = false;
      moon.visible = moon.visible && ['aurora', 'fantasy', 'ocean'].includes(wild);
    }
    ring.material.opacity = 0.61 * (1 - walk);
    aspect *= 1 - walk;
    const tall = k < 0.9;
    sat.position.set(k * (tall ? 0.58 : 0.643), (tall ? 0.603 : 0.506) + 0.018 * Math.cos(t * 0.32), 0);
    sat.scale.setScalar(0.115 * aspect);
    moon.position.set(-k * 0.761, (tall ? -0.599 : -0.395) + 0.022 * Math.sin(t * 0.34), 0);
    moon.scale.setScalar(0.121 * aspect);
    ring.scale.setScalar(1.597 * Math.min(k, 1));
    ring.position.y = 0.019;
    probe.position.set(
      -k * 0.672 + 0.043 * Math.sin(t * 0.23),
      (tall ? 0.574 : 0.368) + 0.037 * Math.sin(t * 0.44),
      1,
    );
    probe.scale.setScalar(0.071 * aspect);
    probe.rotation.z = -0.61 + 0.106 * Math.sin(t * 0.52);
    r.render(world, camera);
    return sunUV;
  }
  return frame;
}

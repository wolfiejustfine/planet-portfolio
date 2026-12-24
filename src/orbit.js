import * as T from 'three';
import { R, PI, tau, v, group, ground, box, cyl, ball, star, hoop, bake, front } from './shapes.js';
import { model } from './buildings.js';
import { paintHouse } from './identity.js';
import { chart, height, bank, anchors } from './terrain.js';
import { dice, paint } from './paint.js';

const { lerp: mix, smoothstep: smooth } = T.MathUtils;
const terracotta = ['#fa794b', '#ea74ed', '#33badd', '#ff584a', '#ad81ff', '#ffbf50'];

// Low-detail globes use the very same coastlines, building sites and plaza as
// the walkable terrain. No copies of the full terrain or its shadow pass.
function landscape(theme) {
  const geo = new T.SphereGeometry(R, 96, 64);
  const a = geo.attributes.position;
  const colors = [];
  const base = new T.Color(theme.land),
    sea = new T.Color(theme.sea);
  const c = new T.Color(),
    sand = new T.Color('#ffe3a2');
  for (let i = 0; i < a.count; i++) {
    const n = v().fromBufferAttribute(a, i).normalize();
    const [x, y] = chart(n),
      coast = bank(x, y);
    const alt = height(n);
    const light = 0.94 + 0.13 * Math.cos(x * 1.33) * Math.cos(y * 1.6) + 0.06 * Math.sin(y * 4 + x * 2);
    c.copy(base).lerp(sea, 1 - smooth(coast, -0.1, 0.09));
    if (coast > 0 && coast < 0.39) c.lerp(sand, 0.56);
    if (alt > 0.33) c.multiplyScalar(0.71);
    c.multiplyScalar(light);
    colors.push(c.r, c.g, c.b);
    n.multiplyScalar(R + Math.max(alt, 0));
    a.setXYZ(i, n.x, n.y, n.z);
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }));
}

function township(parent, theme, buildings) {
  const town = group(parent),
    sites = [];
  const ice = theme.id === 'aurora';
  const hub = ground(town, front);
  cyl(hub, '#dd8e51', 0, 0.02, 0, 1.96, 2.1, 0.16, 32);
  cyl(hub, '#ffe8a6', 0, 0.12, 0, 1.45, 1.46, 0.06, 32);
  cyl(hub, '#107695', 0, 0.16, 0, 1.18, 1.23, 0.04, 32);
  star(hub, '#ffec62', 0, 0.24, 0, 1.07).rotation.x = -PI / 2;
  for (const [i, n] of anchors.entries()) {
    const road = new T.CatmullRomCurve3(
      Array.from({ length: 14 }, (_, j) => {
        const p = front
          .clone()
          .lerp(n, j / 13)
          .normalize();
        return p.multiplyScalar(R + height(p) - 0.38);
      }),
    );
    town.add(
      new T.Mesh(new T.TubeGeometry(road, 18, 0.62, 8), new T.MeshBasicMaterial({ color: '#ffd990' })),
    );
    const site = ground(parent, n);
    const house = buildings[i].clone();
    site.add(house);
    const color = terracotta[i];
    cyl(site, ice ? '#414a88' : '#c4843c', 0, -0.08, 0, 1.97, 1.94, 0.18, 18);
    const plot = group(site);
    cyl(plot, '#ffe0a2', 0, 0.09, 0, 1.54, 1.54, 0.18, 12);
    box(plot, color, 0, 0.72, 0, 1.7, 0.91, 0.26, 0.12);
    sites.push({ site, house, plot: bake(plot), level: 1 });
  }
  const random = dice(8987);
  for (let i = 0; i < 338; i++) {
    const z = 2 * random() - 1,
      a = random() * tau,
      r = Math.sqrt(1 - z * z);
    const n = v(r * Math.cos(a), r * Math.sin(a), z);
    if (n.z > 0.93 || bank(...chart(n)) < 0.38 || anchors.some((p) => p.distanceTo(n) < 0.26)) continue;
    if (n.z > 0.55 && anchors.some((p) => Math.abs(p.x * n.y - p.y * n.x) < 0.064)) continue;
    const tree = ground(town, n),
      size = (0.32 + 0.54 * random()) * (n.z > 0.5 ? 0.7 : 1);
    cyl(tree, ice ? '#2d658e' : '#ac7836', 0, 0, 0, size * 0.94, size, 0.1, 8);
    const tint = theme.trees[i % theme.trees.length];
    if (ice) cyl(tree, tint, 0, size * 0.94, 0, 0.06, size, size * 2.7, 7);
    else ball(tree, tint, 0, size * 0.57, 0, size, size * 1.25, size, 8);
  }
  bake(town);
  return sites;
}

function littleWorld(theme, halo, buildings) {
  const system = group(null),
    planet = group(system);
  planet.add(landscape(theme));
  const sites = township(planet, theme, buildings);
  const atmosphere = new T.Sprite(
    new T.SpriteMaterial({
      map: halo,
      color: theme.tint,
      transparent: true,
      depthWrite: false,
    }),
  );
  atmosphere.position.z = -2;
  atmosphere.scale.setScalar(39);
  system.add(atmosphere);
  const sky = group(system);
  const random = dice(4636);
  for (let i = 0; i < 11; i++) {
    const a = (i * tau) / 11 + random() * 0.22;
    const puff = group(sky, 11.8 * Math.cos(a), 11.8 * Math.sin(a), 2.7 + random() * 2);
    puff.rotation.z = a + PI / 2;
    const tint = theme.id === 'aurora' ? '#addcff' : '#fffbdf';
    for (let k = -1; k <= 1; k++) ball(puff, tint, 0.86 * k, 0, 0, 0.83, k ? 0.31 : 0.57, 0.64, 9);
    puff.scale.x = 0.54 + random() * 0.92;
  }
  bake(sky);
  const moon = group(system);
  ball(moon, theme.tint, 0, 0, 0, 1.41, 1.41, 1.41, 22);
  for (let i = 0; i < 3; i++)
    ball(moon, '#fffada', i * 0.43 - 0.42, 0.66 - i * 0.47, 1.23, 0.19, 0.16, 0.12, 8);
  if (theme.id === 'amber') {
    hoop(moon, '#fff1c1', 0, 0, 0, 2.15, 0.18, 48).rotation.x = 1.3;
    hoop(moon, '#ffbc38', 0, 0, 0, 2.56, 0.074, 48).rotation.x = 1.3;
    moon.rotation.z = 0.53;
  }
  bake(moon);
  return { system, planet, sky, moon, sites, atmosphere };
}

// Match the size and attitude of the planet at the start of the final descent.
export function approachHeight(aspect) {
  return 24 + 14 * (1 - smooth(aspect, 0.48, 1.3));
}
const approachEye = v(),
  up = v(0, 0, 1),
  origin = v();
const attitude = new T.Quaternion(),
  matrix = new T.Matrix4();
function approachDiameter(w, h) {
  const k = w / h,
    z = approachHeight(k);
  approachEye.set(-z * 0.24, z * 0.94 - 0.083, R + 1.822 + z);
  attitude.setFromRotationMatrix(matrix.lookAt(approachEye, origin, up)).invert();
  const half = ((69 + 17 * (1 - smooth(k, 0.48, 1.3))) * PI) / 360;
  return (R * h) / (Math.tan(half) * Math.sqrt(approachEye.lengthSq() - R * R));
}

export function flightSpace() {
  const scene = new T.Scene(),
    worlds = new Map();
  const lens = new T.PerspectiveCamera(54, 1, 0.1, 2000);
  const sun = new T.DirectionalLight('#fff1d2', 2.52);
  sun.position.set(-5, 7, 5);
  const rim = new T.DirectionalLight('#8edfff', 2.3);
  rim.position.set(6, -2, -4);
  scene.add(sun, rim, new T.HemisphereLight('#f0f3ff', '#9281ec', 1.63));
  const halo = paint(256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.48, '#ffffffcd');
    g.addColorStop(0.6, '#ffffff6b');
    g.addColorStop(0.76, '#ffffff21');
    g.addColorStop(1, '#ffffff00');
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });
  // Debris and distant stars travel at different apparent speeds as we bank.
  const random = dice(41767);
  const debris = group(scene),
    rock = new T.DodecahedronGeometry(0.66, 0);
  const shard = new T.MeshStandardMaterial({
    color: '#9288ce',
    flatShading: true,
    transparent: true,
    depthWrite: false,
  });
  const belt = Array.from({ length: 18 }, (_, i) => {
    const part = new T.Mesh(rock, shard);
    debris.add(part);
    part.scale.set(0.36 + random() * 0.52, 0.24 + random() * 0.47, 0.52);
    return {
      part,
      offset: random(),
      side: i % 2 ? 1 : -1,
      r: 6 + random() * 15,
      angle: random() * 2.58 - 1.29,
    };
  });
  const drift = [];
  for (let i = 0; i < 510; i++)
    drift.push((random() - 0.5) * 760, (random() - 0.5) * 370, -110 - random() * 130);
  const sparkles = new T.BufferGeometry();
  sparkles.setAttribute('position', new T.Float32BufferAttribute(drift, 3));
  const points = new T.Points(
    sparkles,
    new T.PointsMaterial({
      color: '#aadeff',
      transparent: true,
      size: 1.75,
      sizeAttenuation: false,
      opacity: 0.76,
    }),
  );
  scene.add(points);
  const targets = [];
  // The six distant buildings share the original baked geometry across worlds.
  const buildings = anchors.map((_, i) => model(i, 1).root);
  function prepare(options) {
    for (const { system } of worlds.values()) system.visible = false;
    targets.length = 0;
    for (const theme of options) {
      // A new home palette invalidates just its small terrain, not the live world.
      if (!worlds.has(theme.id)) {
        const item = littleWorld(theme, halo, buildings);
        scene.add(item.system);
        worlds.set(theme.id, item);
      }
      const node = worlds.get(theme.id);
      if (theme.id === 'home' && node.palette !== theme.land) {
        if (node.palette) {
          const land = node.planet.children[0];
          const updated = landscape(theme);
          land.geometry.dispose();
          land.geometry = updated.geometry;
          updated.material.dispose();
        }
        node.palette = theme.land;
      }
      node.system.visible = true;
      node.sites.forEach((lot, i) => {
        const level = theme.levels[i];
        if (theme.id === 'home' && (lot.level !== level || (!i && !lot.paint))) {
          lot.site.remove(lot.house);
          lot.custom?.dispose();
          // Only the owner's upgraded sites and painted house need private geometry.
          lot.custom = level > 1 || !i ? model(i, level) : null;
          lot.house = lot.custom?.root || buildings[i].clone();
          lot.level = level;
          lot.site.add(lot.house);
          if (!i) lot.paint = paintHouse(lot.house);
        }
        lot.paint?.(theme);
        lot.house.visible = !!level;
        lot.plot.visible = !level;
      });
      targets.push(node);
    }
  }
  const look = new T.Quaternion(),
    orientation = new T.Euler();
  function draw(renderer, w, h, state) {
    lens.aspect = w / h;
    lens.updateProjectionMatrix();
    const f = h / (2 * Math.tan((lens.fov * PI) / 360));
    const portrait = 1 - smooth(w / h, 0.63, 1.1);
    const spread = Math.min(0.228 * w, 0.46 * h);
    const finalSize = approachDiameter(w, h);
    const { time, turn, bank, choices, flow } = state;
    const distance = Math.max(choices[0].progress, choices[1].progress);
    const fade = smooth(time, 0, 1.3) * (1 - smooth(distance, 0.61, 0.98));
    points.rotation.set(
      0.013 * Math.cos(time * 0.41),
      turn * 0.15 + 0.024 * Math.sin(time * 0.32),
      bank * 0.079,
    );
    points.material.opacity = 0.76 * fade;
    for (const { part, offset, side, r, angle } of belt) {
      const phase = (offset + flow * 0.159) % 1;
      const z = 100 * (1 - phase) + 4;
      part.position.set(
        side * r * Math.cos(angle) * Math.min(1, lens.aspect) - 0.19 * turn * z,
        r * Math.sin(angle),
        -z,
      );
      part.rotation.set(phase * 4 + offset, time * 0.45, angle);
      part.visible = phase < 0.97;
    }
    debris.rotation.z = bank * 0.12;
    shard.opacity = fade;
    for (const [i, node] of targets.entries()) {
      const slot = choices[i],
        side = i ? 1 : -1;
      const { system, planet, moon, sky, atmosphere } = node;
      const u = slot.progress;
      const aligned = turn * side;
      const follow = smooth(aligned, 0, 1);
      const entry = smooth(time, 0, 1.58);
      const drift = Math.sin(time * 0.49 + side * 0.9);
      const size = Math.min(0.264 * h, 0.302 * w) * (0.73 + 0.21 * entry + 0.081 * drift + 0.04 * side);
      const separation = spread * (1 + 0.066 * drift);
      const passing = smooth(-aligned, 0.05, 0.97);
      const x =
        w * 0.5 +
        (side - turn) * separation +
        (1 - follow) * Math.sin(time * 0.29) * w * 0.015 +
        side * passing * smooth(choices[1 - i].progress, 0.54, 1) * w * 0.38;
      const y =
        h *
        (0.419 +
          (1 - follow) *
            (-0.054 +
              side * (0.041 + 0.069 * portrait) +
              0.023 * Math.cos(time * 0.67 + side * 2) -
              0.08 * (1 - entry)) -
          0.048 * side * bank);
      const diameter = mix(size * (0.15 + 0.85 * entry) * (1 - passing * 0.38), finalSize, u * u);
      const z = (2 * R * f) / diameter;
      system.position.set(((x - w * 0.5) * z) / f, ((h * 0.5 - y) * z) / f, -z);
      // The window looks towards each body as the ship banks past it.
      system.lookAt(origin);
      // Keep north coherent through long flights and repeated course changes.
      const freedom = (1 - smooth(u, 0, 1)) * (1 - follow * 0.3);
      look.setFromEuler(
        orientation.set(
          (0.25 + 0.16 * Math.sin(time * 0.45 + side)) * freedom,
          (0.28 * side + 0.36 * Math.sin(time * 0.32 + side)) * freedom,
          (0.39 * side + 0.28 * Math.sin(time * 0.29 + side)) * freedom,
        ),
      );
      planet.quaternion.copy(look).multiply(attitude);
      sky.rotation.z = -time * 0.069 * side;
      const orbit = side * (0.67 + time * 0.24);
      moon.position.set(side * 15.3 * Math.cos(orbit), 5.9 + 5 * Math.sin(orbit), 15 * Math.sin(orbit));
      const vanish = 1 - smooth(u, 0.57, 0.96);
      moon.scale.setScalar(vanish);
      moon.visible = vanish > 0.001;
      atmosphere.material.opacity = 1 - 0.6 * u;
      system.rotation.z -= bank * 0.09;
      slot.project(x, y, diameter, smooth(time, 0.03, 0.35) * (1 - smooth(u, 0.74, 0.98)));
    }
    renderer.clearDepth();
    renderer.render(scene, lens);
  }
  // Carry the last view of the destination into the detailed descent.
  // This blended hand-off never interrupts the flight or freezes the cockpit.
  const buffer = new T.WebGLRenderTarget(1, 1);
  const transition = new T.Scene(),
    flat = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  flat.position.z = 2;
  const veil = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial({
      map: buffer.texture,
      transparent: true,
      depthWrite: false,
      depthTest: false,
    }),
  );
  transition.add(veil);
  function capture(renderer, w, h) {
    const scale = Math.min(1, 1280 / Math.max(w, h));
    buffer.setSize(Math.round(w * scale), Math.round(h * scale));
    renderer.setRenderTarget(buffer);
    renderer.clear();
    renderer.render(scene, lens);
    renderer.setRenderTarget(null);
  }
  function blend(renderer, time) {
    if (time >= 0.31) return;
    const scale = 1 + time * 0.84;
    veil.scale.setScalar(scale);
    veil.position.y = 0.162 * (1 - scale);
    veil.material.opacity = 1 - smooth(time, 0, 0.31);
    renderer.render(transition, flat);
  }
  return { prepare, draw, capture, blend };
}

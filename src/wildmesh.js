import * as T from 'three';
import { R, tau, PI, v, group, ball, cyl, hoop, star, rod, bake, special, north } from './shapes.js';
import { dice, softMap } from './paint.js';
import { smooth } from './terrain.js';
import { wilderness } from './wilderness.js';

const { sin, cos, max } = Math;
const crystal = special(
  new T.MeshStandardMaterial({ color: '#78eaff', metalness: 0.07, roughness: 0.16, emissive: '#187aa8' }),
);
const fire = special(new T.MeshBasicMaterial({ color: '#ff9c12' }));
const sun = special(new T.MeshBasicMaterial({ color: '#fff681' }));
const tip = special(new T.MeshBasicMaterial({ color: '#77ffff' }));
const magenta = special(new T.MeshBasicMaterial({ color: '#ff68ed' }));
const rockPool = special(
  new T.MeshStandardMaterial({ color: '#ffab15', emissive: '#eb4a06', roughness: 0.31 }),
);
const meadowTints = [null, ['#ffbd50', '#ff8a36'], ['#c595fb', '#a669d4'], ['#a8e8fd', '#6ebbcf']];

function landform(region, near) {
  const { id, bio, sample, palette } = region;
  const grid = near ? 256 : 112;
  const geo = new T.SphereGeometry(R, grid, grid * 0.625);
  const a = geo.attributes.position,
    colors = [],
    water = [],
    c = new T.Color(),
    n = v();
  const stops = bio.ground.map((x) => new T.Color(x)),
    tide = bio.water.map((x) => new T.Color(x));
  if (id === 'home' && meadowTints[palette]) {
    for (const [i, t] of meadowTints[palette].entries()) stops[2 + i].set(t);
    stops[1].lerp(stops[2], 0.54);
    stops[4].copy(stops[2]);
  }
  const heat = id === 'magma' || id === 'neon',
    foam = new T.Color('#d6fff5');
  for (let i = 0; i < a.count; i++) {
    n.fromBufferAttribute(a, i).normalize();
    const h = sample(n);
    const texture = 0.06 * sin(n.x * 73 + n.y * 36) * sin(n.z * 96) + 0.026 * sin(n.z * 158 + n.x * 89);
    const shelf = id === 'ocean' ? 0.11 : id === 'home' ? 0.19 : 0.25;
    c.copy(stops[0])
      .lerp(stops[1], smooth(0.002, 0.088, h))
      .lerp(stops[2], smooth(shelf * 0.28, shelf * 1.25, h + texture * 0.31))
      .lerp(stops[3], smooth(0.32, 0.93, h + texture))
      .lerp(stops[4], smooth(0.89, 1.58, h + texture));
    c.multiplyScalar(0.94 + texture + 0.096 * sin(16 * n.x + 9 * n.z) * cos(14 * n.y));
    colors.push(c.r, c.g, c.b);
    c.copy(tide[0]).lerp(tide[1], smooth(heat ? -0.35 : -0.49, 0.02, h));
    if (!heat) c.lerp(foam, 0.64 * smooth(-0.087, 0.014, h));
    water.push(c.r, c.g, c.b);
    n.multiplyScalar(R + h);
    a.setXYZ(i, n.x, n.y, n.z);
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const earth = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.91 }));
  earth.receiveShadow = true;
  const seaGeo = new T.SphereGeometry(R, grid, grid * 0.625);
  seaGeo.setAttribute('color', new T.Float32BufferAttribute(water, 3));
  const mat = heat
    ? new T.MeshBasicMaterial({ vertexColors: true })
    : new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.39 });
  const clock = { value: 0 };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.seconds = clock;
    shader.vertexShader =
      'varying vec3 oceanP;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n oceanP=position;');
    shader.fragmentShader =
      'varying vec3 oceanP;uniform float seconds;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
     #include <color_fragment>
     vec3 q=oceanP;
     float wave=sin(21.*q.y+q.x*4.+sin(q.x*5.+seconds)*1.6+seconds*1.41+q.z*7.);
     float ripple=sin(q.x*6.+q.z*5.+cos(2.*q.y-seconds)+seconds*.76);
     float crest=smoothstep(.86,1.,wave)*smoothstep(.47,1.,ripple);
     diffuseColor.rgb*=.94+.08*ripple;
     diffuseColor.rgb+=vec3(.46,.79,.78)*crest*.59;
   `,
      );
  };
  const sea = new T.Mesh(seaGeo, mat);
  sea.receiveShadow = !heat;
  return { earth, sea, clock };
}
function stand(parent, p) {
  const g = group(parent);
  g.position.copy(p.n).multiplyScalar(R + p.h - 0.041);
  g.quaternion.setFromUnitVectors(north, p.n);
  g.rotateY(p.angle || 0);
  g.scale.setScalar(p.size);
  return g;
}
function prism(g, bio, rng, ice, detail) {
  const n = detail ? 4 : 3;
  for (let i = 0; i < n; i++) {
    const spike = group(g);
    spike.rotation.y = i * 2.39;
    spike.rotation.z = i ? 0.33 + rng() * 0.49 : 0;
    const h = i ? 0.52 + rng() * 0.7 : 1.75 + rng() * 0.74;
    const width = i ? 0.19 : 0.36;
    const tint = ice ? (i % 2 ? '#8a85ed' : crystal) : bio.leaves[Math.floor(rng() * 3)];
    cyl(spike, tint, 0, h * 0.4, 0, width, width * 1.17, h * 1.12, 5);
    cyl(spike, i % 2 ? tip : tint, 0, h * 1.079, 0, 0.001, width, 0.28 * h, 5);
    if (detail)
      rod(
        spike,
        i % 2 ? tip : ice ? '#c3fcff' : magenta,
        [0, 0.15, width * 1.14],
        [0, h * 0.952, width],
        0.013,
        5,
      );
  }
}
function pine(g, rng, detail) {
  const c = rng() < 0.54 ? '#125771' : '#248998';
  cyl(g, '#724252', 0, 0.27, 0, 0.109, 0.175, 1.05, 8);
  for (let i = 0; i < 3; i++) {
    const r = 0.71 - i * 0.123;
    cyl(g, c, 0, 0.83 + 0.47 * i, 0, 0.025, r, 1.16, detail ? 14 : 8);
    cyl(g, '#dcfaff', 0, 1.003 + 0.47 * i, 0, 0.013, r * 0.93, 0.982, detail ? 14 : 8);
    if (detail)
      for (let k = 0; k < 6; k++) {
        const a = (k * tau) / 6 + i;
        ball(
          g,
          '#e6f4ff',
          r * 0.68 * cos(a),
          0.58 + 0.47 * i,
          r * 0.68 * sin(a),
          r * 0.32,
          0.128,
          r * 0.32,
          7,
        );
      }
  }
}
function tree(g, c, rng, detail) {
  const wood = '#804237',
    tilt = rng() * 0.35 - 0.17;
  cyl(g, wood, 0, 0.43, 0, 0.114, 0.198, 1.35, 9).rotation.z = tilt;
  rod(g, wood, [0, 0.46, 0], [0.44, 1, 0.08], 0.074);
  rod(g, wood, [0, 0.62, 0], [-0.37, 1.31, -0.1], 0.078);
  const l = detail ? 13 : 9;
  ball(g, c, 0, 1.56, 0, 0.717, 0.88, 0.68, l);
  ball(g, c, 0.445, 1.19, 0.13, 0.544, 0.586, 0.513, l);
  ball(g, c, -0.444, 1.34, 0.04, 0.5, 0.677, 0.54, l);
  if (detail) {
    ball(g, c, 0.05, 1.26, 0.4, 0.576, 0.574, 0.46, 10);
    if (rng() < 0.45)
      for (let i = 0; i < 4; i++)
        ball(
          g,
          '#ffb833',
          0.67 * sin(i * 1.8),
          1.2 + rng() * 0.46,
          0.68 * cos(i * 1.8),
          0.085,
          0.102,
          0.087,
          8,
        );
  }
}
function mushroom(g, c, rng, detail) {
  const h = 1.32 + rng() * 0.7;
  cyl(g, '#fff0c8', 0, h * 0.44, 0, 0.174, 0.365, h * 1.1, 14);
  ball(g, '#ffdb98', 0, h - 0.08, 0, 0.95, 0.188, 0.95, 14);
  ball(g, c, 0, h + 0.075, 0, 1, 0.64, 1, detail ? 19 : 11);
  hoop(g, sun, 0, h - 0.064, 0, 0.93, 0.039, 18).rotation.x = PI / 2;
  for (let j = 0; j < (detail ? 13 : 6); j++) {
    const a = j * 2.399,
      r = 0.27 + 0.59 * rng(),
      size = 0.075 + 0.076 * rng();
    ball(
      g,
      j % 2 ? '#ffe9fa' : sun,
      cos(a) * r,
      h + 0.08 + 0.625 * Math.sqrt(1 - r * r),
      sin(a) * r,
      size,
      size * 0.46,
      size,
      8,
    );
  }
}
function palm(g, rng, detail) {
  const stem = group(g);
  stem.rotation.z = rng() * 0.66 - 0.33;
  cyl(stem, '#ae632a', 0, 0.8, 0, 0.084, 0.173, 2.1, 9);
  if (detail)
    for (let i = 0; i < 6; i++)
      cyl(stem, '#f1a348', 0, 0.21 + i * 0.25, 0, 0.161 - i * 0.009, 0.142 - i * 0.009, 0.072, 9);
  for (let i = 0; i < 9; i++) {
    const l = group(stem, 0, 1.82, 0);
    l.rotation.y = i * 2.399;
    l.rotation.x = i % 2 ? 0.15 : -0.39;
    const c = ['#96ec30', '#35be26', '#15bb6b'][i % 3];
    ball(l, c, 0, 0.04, 0.47, 0.228, 0.088, 0.623, 9).rotation.x = -0.19;
    ball(l, c, 0, 0.035, 0.97, 0.178, 0.08, 0.42, 8).rotation.x = 0.47;
  }
  for (let i = 0; i < 3; i++)
    ball(stem, '#955024', 0.19 * cos(i * 2.09), 1.69, 0.2 * sin(i * 2.09), 0.145, 0.165, 0.145, 8);
}
function crag(g, p, rand, detail) {
  const cone = p.type === 'volcano';
  const sides = detail ? 18 : 10;
  const height = cone ? 2.45 : 1.62;
  const levels = cone
    ? [
        [2.04, -0.76],
        [1.83, 0.21],
        [1.13, 1.23],
        [0.81, 2.18],
        [0.53, height],
        [0.35, 2.15],
      ]
    : [
        [1.02, -0.79],
        [0.95, 0.58],
        [0.79, 0.61],
        [0.64, 1.3],
        [0.72, 1.35],
        [0.64, height],
        [0, height],
      ];
  const colors = cone
    ? ['#442338', '#683140', '#462238', '#c23a1d', '#ff671d']
    : ['#ad4924', '#ffcb59', '#d35624', '#ffb237', '#b54b1a', '#ffbe55'];
  for (let i = 0; i < levels.length - 1; i++) {
    const [r1, a] = levels[i],
      [r2, b] = levels[i + 1];
    cyl(
      g,
      cone && i === 4 ? fire : colors[i],
      0,
      (a + b) * 0.5,
      0,
      max(0.005, r2),
      r1,
      max(0.02, b - a),
      sides,
    );
  }
  if (cone) {
    cyl(g, sun, 0, 2.453, 0, 0.48, 0.52, 0.034, sides);
    for (let i = 0; i < 7; i++) {
      const side = group(g);
      side.rotateY((i * tau) / 7);
      rod(side, fire, [0, 2.45, 0.53], [0.08, 2.2, 0.82], 0.076);
      rod(side, fire, [0.08, 2.2, 0.82], [-0.18, 1.26, 1.19], 0.06);
      rod(side, fire, [-0.18, 1.26, 1.19], [0.12, 0.42, 1.74], 0.04);
      ball(side, sun, 0, 2.6 + rand() * 0.63, rand() * 0.35, 0.044, 0.089, 0.044, 6);
    }
  }
}

function decorate(g, p, bio, id, detail) {
  const rand = dice(p.seed),
    tint = bio.leaves[Math.floor(rand() * 3)];
  if (p.type === 'rock') {
    for (let j = 0; j < 3; j++) {
      const a = j * 2.39,
        b = j ? 0.32 : 0.04,
        h = j ? 0.24 : 0.51;
      ball(
        g,
        bio.rocks[j],
        cos(a) * b,
        h * 0.24,
        sin(a) * b,
        h,
        h * (0.41 + rand() * 0.63),
        h * 0.82,
        7,
      ).rotation.z = a * 0.7;
    }
  } else if (p.type === 'peak') {
    // Offset ridgelines with irregular triangular rock faces and snowfields.
    const pos = [],
      rgb = [];
    const layers = [
      [-0.75, 1.31, 0],
      [0.52, 0.83, 0.03],
      [1.17, 0.54, 0.11],
      [1.34, 0.4, 0.14],
      [2.14, 0, 0.24],
    ];
    const count = 9,
      colors = ['#5466a9', '#768bd2', '#cfecff', '#f0ffff'];
    const section = layers.map(([y, r, x], i) =>
      Array.from({ length: count }, (_, j) => {
        const angle = (j * tau) / count + 0.11 * i,
          k = r * (0.84 + rand() * 0.32);
        return [k * cos(angle) + x, y + (i && r ? (rand() - 0.5) * 0.51 : 0), k * sin(angle)];
      }),
    );
    for (let i = 0; i < layers.length - 1; i++)
      for (let j = 0; j < count; j++) {
        const k = (j + 1) % count;
        const tint = new T.Color(colors[i]).multiplyScalar(0.8 + rand() * 0.35);
        for (const pt of [
          section[i][j],
          section[i + 1][j],
          section[i][k],
          section[i + 1][j],
          section[i + 1][k],
          section[i][k],
        ]) {
          pos.push(...pt);
          rgb.push(tint.r, tint.g, tint.b);
        }
      }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
    geo.computeVertexNormals();
    g.add(new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true })));
  } else if (p.type === 'shards') prism(g, bio, rand, true, detail);
  else if (p.type === 'pine') pine(g, rand, detail);
  else if (p.type === 'resin') {
    for (let i = 0; i < 4; i++) {
      const shard = group(g);
      shard.rotateY(i * 2.4);
      shard.rotateZ(i * 0.29);
      cyl(shard, rockPool, 0, 0.32, 0, 0.23, 0.33, 0.94, 5);
      cyl(shard, '#ffec56', 0, 0.95, 0, 0.004, 0.23, 0.32, 5);
    }
  } else if (['volcano', 'mesa'].includes(p.type)) crag(g, p, rand, detail);
  else if (p.type === 'reef') {
    for (let j = 0; j < 4; j++) {
      const a = group(g);
      a.rotation.y = j * 2.39;
      const c = j % 2 ? '#ff7856' : '#ffb0ac';
      rod(a, c, [0, -0.17, 0], [0.21, 0.46, 0.18], 0.108);
      rod(a, c, [0.21, 0.46, 0.18], [0.24, 0.94, 0.33], 0.073);
      rod(a, c, [0.21, 0.42, 0.18], [0.58, 0.65, 0.31], 0.058);
      ball(a, c, 0.24, 0.94, 0.33, 0.079);
    }
  } else if (id === 'ocean') palm(g, rand, detail);
  else if (id === 'fantasy') mushroom(g, tint, rand, detail);
  else if (id === 'neon' || (id === 'aurora' && rand() < 0.37)) prism(g, bio, rand, id === 'aurora', detail);
  else if (id === 'aurora') pine(g, rand, detail);
  else if (id === 'magma') {
    for (let j = 0; j < 3; j++) {
      const a = group(g);
      a.rotation.y = 2.39 * j;
      a.rotation.z = rand() * 0.53;
      const h = rand() * 0.86 + 0.44;
      cyl(a, '#452133', 0, h * 0.36, 0, 0.24, 0.45, h, 6);
      cyl(a, fire, 0, h * 0.83, 0, 0.244, 0.25, 0.036, 6);
      cyl(a, '#883c48', 0, h * 0.9, 0, 0.19, 0.24, 0.1, 6);
    }
  } else tree(g, tint, rand, detail);
}
function scatter(g, { id, bio, crumbs }) {
  // Separate low tufts and stones from solid trunks. None of these low
  // decorative details are used as colliders.
  for (const p of crumbs) {
    const patch = stand(g, { ...p, h: p.h + 0.022 }),
      rng = dice(p.seed);
    const c = bio.leaves[Math.floor(rng() * 3)],
      kind = rng();
    if (kind < 0.28 || id === 'magma' || id === 'aurora') {
      const rock = id === 'aurora' && kind > 0.5 ? '#f7fdff' : bio.rocks[Math.floor(rng() * 3)];
      ball(patch, rock, 0, 0, 0, 1.04, 0.7, 0.84, 6);
      if (kind < 0.25) ball(patch, rock, 1.08, 0.06, -0.6, 0.59, 0.56, 0.52, 6);
      if (id === 'magma' && kind > 0.8) cyl(patch, fire, 0, 0.7, 0, 0.05, 0.41, 1.25, 5);
    } else {
      const vivid = id === 'neon' || id === 'fantasy';
      const leaf = vivid ? c : id === 'home' || id === 'ocean' ? '#65b92c' : '#f5902c';
      for (let j = 0; j < 3; j++) {
        const s = group(patch);
        s.rotation.y = j * 2.4;
        const blade = ball(s, leaf, 0.39, 0.56, 0, 0.37, 1.15, 0.22, 6);
        blade.rotation.z = -0.52;
      }
      if (kind > 0.73) {
        cyl(patch, leaf, 0, 0.96, 0, 0.076, 0.082, 2, 5);
        ball(
          patch,
          vivid ? (kind > 0.88 ? tip : magenta) : kind > 0.87 ? '#fffbd9' : '#ff736a',
          0,
          1.98,
          0,
          0.61,
          0.48,
          0.61,
          7,
        );
      }
    }
  }
}

function landingStar(parent) {
  const g = group(parent, 0, 0, R + 0.176);
  // A low luminous inclusion in the ground, flush with the rocket's feet.
  star(g, '#c27d34', 0, 0, -0.035, 1.13);
  star(g, '#ffc73c', 0, 0, -0.016, 1.06);
  star(g, sun, 0, 0, 0.004, 0.88);
  for (let i = 0; i < 5; i++) {
    const a = group(g);
    a.rotation.z = (i * tau) / 5;
    ball(a, sun, 0, 1.29, -0.055, 0.046, 0.128, 0.059, 8);
  }
  bake(g);
  for (const obj of g.children) {
    const p = obj.geometry.attributes.position;
    for (let i = 0; i < p.count; i++)
      p.setZ(i, p.getZ(i) - (p.getX(i) ** 2 + p.getY(i) ** 2) / (2 * R) - 0.046);
    obj.geometry.computeVertexNormals();
  }
}

// All local objects use +Z for the star and +Y for north. Orbital and walking
// meshes differ only in tessellation and small props underfoot.
export function wildMesh(id, palette = 0, near = false) {
  const region = wilderness(id, palette);
  const { bio } = region;
  const root = group(),
    scenery = group(root);
  const { earth, sea, clock } = landform(region, near);
  root.add(earth, sea);
  for (const p of [...region.landmarks, ...region.plants]) decorate(stand(scenery, p), p, bio, id, near);
  bake(scenery);
  landingStar(root);
  if (near) {
    const herbs = group(root);
    scatter(herbs, region);
    bake(herbs);
    for (const obj of herbs.children) obj.castShadow = false;
  }
  // Suspended motes, pollen, snow and sparks. The source of a volcanic
  // plume follows the same normal as its crater.
  const points = [];
  const rng = dice(bio.seed + 1);
  if (near) {
    const count = id === 'aurora' ? 590 : 225;
    for (let j = 0; j < count; j++) {
      const n = v(rng() - 0.5, rng() - 0.5, rng() - 0.32).normalize();
      const lift = 0.31 + 2.35 * rng();
      points.push({ p: n.multiplyScalar(R + max(0, region.sample(n)) + lift), k: rng() * tau });
    }
  }
  const plumes = [];
  if (id === 'magma')
    for (const p of region.landmarks.filter((p) => p.type === 'volcano')) {
      const origin = stand(root, p),
        count = near ? 69 : 24;
      const jets = [];
      for (let i = 0; i < count; i++) {
        jets.push({ a: rng() * tau, b: rng(), h: 0.65 + rng() * 1.23 });
      }
      const geom = new T.BufferGeometry();
      const pos = new T.Float32BufferAttribute(new Float32Array(count * 3), 3);
      geom.setAttribute('position', pos);
      const motes = new T.Points(
        geom,
        new T.PointsMaterial({
          color: '#ffde44',
          size: 0.105,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      );
      motes.frustumCulled = false;
      origin.add(motes);
      plumes.push({ jets, pos });
    }
  let dust;
  if (points.length) {
    const geom = new T.BufferGeometry();
    geom.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(points.length * 3), 3));
    const tint =
      id === 'aurora' ? '#ffffff' : id === 'neon' ? '#51ffff' : id === 'fantasy' ? '#ffe391' : '#ffdc56';
    const mat = new T.PointsMaterial({
      color: tint,
      size: id === 'aurora' ? 0.095 : 0.142,
      map: softMap(),
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
      blending: T.AdditiveBlending,
    });
    dust = new T.Points(geom, mat);
    dust.frustumCulled = false;
    root.add(dust);
  }
  return {
    root,
    region,
    earth,
    sea,
    tick(time) {
      clock.value = time;
      if (dust) {
        const attr = dust.geometry.attributes.position;
        for (let j = 0; j < points.length; j++) {
          const { p, k } = points[j],
            s = time * 0.58 + k;
          const length = id === 'aurora' ? 1 - 0.11 * ((time * 0.21 + k) % 1) : 1 + 0.012 * sin(s * 2.63);
          attr.setXYZ(j, p.x * length + 0.21 * sin(s), p.y * length + 0.14 * cos(s * 1.1), p.z * length);
        }
        attr.needsUpdate = true;
      }
      for (const { pos, jets } of plumes) {
        for (const [i, { a, b, h }] of jets.entries()) {
          const f = (time * 0.69 + b) % 1;
          pos.setXYZ(i, cos(a) * f * 1.18, 2.41 + h * f * (1 - f) * 3.3 - f ** 4 * 1.62, sin(a) * f * 1.18);
        }
        pos.needsUpdate = true;
      }
    },
    dispose() {
      root.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.isPoints) {
          o.material.dispose();
        }
      });
      earth.material.dispose();
      sea.material.dispose();
    },
  };
}

import { landLight } from './weather.js';
import * as T from 'three';
import { pools } from './surface.js';
import { R, smooth } from './terrain.js';
import { dice } from './paint.js';

// Two colour gradients per world. Large drifts of cool and warm colour
// continue across the horizon and onto the much smaller orbital sphere.
// Soil, lower blade, tip, then two petal colours.
const gardens = {
  home: ['#279a66', '#89c73a', '#0d754e', '#61ac2b', '#60f8ae', '#eafa6b', '#fffaf0', '#ff6468'],
  amber: ['#c25929', '#efad38', '#a53724', '#df7020', '#ff9951', '#fff18a', '#ffed8b', '#e83836'],
  ocean: ['#138d87', '#71d957', '#087562', '#40b940', '#36f6d1', '#dbff73', '#fff7cc', '#ff6262'],
  fantasy: ['#5664c5', '#d278cf', '#3756b3', '#9b4aac', '#79eeff', '#ffb9fa', '#fff192', '#fff8ee'],
  neon: ['#263e92', '#732d93', '#11437e', '#6432a5', '#18ece3', '#fd63fc', '#b1ffff', '#fbed9e'],
  aurora: ['#5681b6', '#bae4f5', '#3874a0', '#849ed9', '#86f9ff', '#fffaff', '#e9ffff', '#97edff'],
  magma: ['#46263b', '#a64030', '#3a223a', '#7f2827', '#ed5443', '#ffbd32', '#ffc757', '#fb6530'],
};
const paletteIds = ['home', 'amber', 'fantasy', 'aurora'];
export const meadowTheme = (id, palette) => (id === 'home' ? paletteIds[palette] || 'home' : id);
const { sin, cos, PI, sqrt, abs, min, max } = Math;
const tau = 2 * PI;
function drift(x, y, z) {
  return smooth(
    -1.16,
    1.16,
    sin(0.69 * x + 0.38 * y + 0.41 * z + sin(y * 0.88)) +
      0.54 * sin(1.34 * y - 0.48 * x + z * 0.77) +
      0.25 * cos(2.4 * x - y * 1.6),
  );
}
export function soilTints(region) {
  const { id, palette } = region;
  const [a, b] = gardens[meadowTheme(id, palette)];
  const cool = new T.Color(a),
    warm = new T.Color(b),
    soil = new T.Color();
  const amount = {
    home: 0.73,
    ocean: 0.62,
    amber: 0.56,
    fantasy: 0.68,
    neon: 0.2,
    magma: 0.12,
    aurora: 0.13,
  }[id];
  return (c, n, h) => {
    const t = drift(n.x * R, n.y * R, n.z * R);
    return c.lerp(soil.copy(cool).lerp(warm, t), amount * smooth(0.054, 0.16, h));
  };
}

// A clump is a fan of tapered, curved ribbons. The vertex's growth
// coordinate anchors each root independently, even on steep slopes.
function template(flowers) {
  const points = [],
    growth = [],
    triangles = [];
  const rng = dice(34721);
  function vertex(x, y, z, weight, shade, kind = 0) {
    growth.push(weight, shade, kind);
    points.push(x, y, z);
  }
  function strip(i) {
    triangles.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
  }
  if (!flowers) {
    for (let i = 0; i < 16; i++) {
      const a = i * 2.39996 + rng() * 0.39,
        dx = cos(a),
        dz = sin(a);
      const d = 0.105 * sqrt(rng()),
        bend = 0.048 + d * 0.97 + rng() * 0.081;
      const h = 1.17 - d * 3.1 - rng() * 0.27,
        w = 0.024 + 0.024 * rng(),
        shade = 0.81 + rng() * 0.3;
      const edge = a + (rng() - 0.5) * 1.78;
      const ex = sin(edge) * w,
        ez = -cos(edge) * w;
      for (const [t, width] of [
        [0, 1],
        [0.48, 0.85],
        [0.79, 0.49],
        [1, 0],
      ]) {
        const x = dx * (d + bend * t * t),
          z = dz * (d + bend * t * t);
        const j = points.length / 3;
        vertex(x - ex * width, h * t, z - ez * width, t, shade);
        if (width) {
          vertex(x + ex * width, h * t, z + ez * width, t, shade);
          if (t > 0) strip(j - 2);
        } else triangles.push(j - 2, j - 1, j);
      }
    }
  } else {
    // One light, three-dimensional flower. Petals bend with the head
    // and share its root, so a gust never detaches a petal from the stem.
    const stem = 0.012;
    for (let i = 0; i < 4; i++) {
      const a = (tau * i) / 3;
      vertex(stem * cos(a), 0, stem * sin(a), 0, 0.72, 1);
      vertex(0.034 + stem * cos(a), 1, stem * sin(a), 1, 0.8, 1);
      if (i) strip(2 * i - 2);
    }
    // A pair of folded leaves near the middle of the stalk.
    for (const side of [-1, 1]) {
      const i = points.length / 3,
        base = side < 0 ? 0.29 : 0.46;
      vertex(0.014, base, 0, base, 0.78, 1);
      vertex(side * 0.08, base + 0.14, -0.037, base + 0.14, 0.9, 1);
      vertex(side * 0.08, base + 0.14, 0.037, base + 0.14, 0.9, 1);
      vertex(side * 0.151, base + 0.25, 0.01, base + 0.25, 1, 1);
      strip(i);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6,
        dx = cos(a),
        dz = sin(a);
      for (const [d, w, h] of [
        [0.012, 0.013, 1],
        [0.077, 0.046, 1.024],
        [0.118, 0.034, 1.069],
        [0.131, 0.009, 1.083],
      ]) {
        const j = points.length / 3;
        for (const s of [-1, 1]) {
          const x = (d * dx + s * w * dz) * 1.12,
            z = (d * dz - s * w * dx) * 1.12;
          vertex(0.034 + x, h - z * 0.67 + x * 0.38, z, 1, 0.84 + 1.79 * d, 2);
        }
        if (d > 0.012) strip(j - 2);
      }
    }
    const start = points.length / 3;
    vertex(0.034, 1.074, 0, 1, 1, 3);
    for (let i = 0; i <= 9; i++) {
      const a = (i * tau) / 9,
        x = 0.048 * cos(a),
        z = 0.048 * sin(a);
      vertex(0.034 + x, 1.014 - z * 0.67 + x * 0.38, z, 1, 0.86, 3);
      if (i) triangles.push(start, start + i, start + i + 1);
    }
  }
  const geo = new T.InstancedBufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geo.setAttribute('growth', new T.Float32BufferAttribute(growth, 3));
  geo.setIndex(triangles);
  return geo;
}

// Stratified area sampling on the actual indexed ground, including the
// undersides of the globe. This avoids pole bunching and floating tufts.
export function meadowSeeds(geo, id, compact, blocked) {
  const pos = geo.attributes.position,
    indices = geo.index.array;
  const retention = id === 'home' && geo.attributes.storage;
  const basins = [],
    flowerBeds = [];
  const rng = dice(57831),
    blades = [],
    blooms = [];
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3(),
    p = new T.Vector3(),
    n = new T.Vector3(),
    face = new T.Vector3();
  const sparse = id === 'magma' || id === 'aurora' || id === 'neon';
  const density = (compact ? 12 : 16) * (sparse ? 0.63 : 1);
  let balance = 0;
  for (let i = 0; i < indices.length; i += 3) {
    a.fromBufferAttribute(pos, indices[i]);
    b.fromBufferAttribute(pos, indices[i + 1]).sub(a);
    c.fromBufferAttribute(pos, indices[i + 2]).sub(a);
    face.crossVectors(b, c);
    const area = face.length() * 0.5;
    if (area < 0.000001) continue;
    const slope = abs(face.dot(a)) / (2 * area * a.length());
    if (slope < 0.74) continue;
    balance += area * density;
    for (; balance >= 1; balance--) {
      const u = sqrt(rng()),
        v = rng();
      p.copy(a)
        .addScaledVector(b, u * (1 - v))
        .addScaledVector(c, u * v);
      n.copy(p).normalize();
      const h = p.length() - R;
      if (blocked ? blocked(n, 0.146) : h < (id === 'ocean' ? 0.081 : 0.069)) continue;
      const x = n.x * R,
        y = n.y * R,
        z = n.z * R;
      const wave =
        sin(x * 1.67 + cos(2.2 * y) + z) +
        cos(y * 1.44 + z * 0.92 - 0.16 * x) +
        0.52 * cos(3.2 * x - 0.7 * y + z);
      const d = sqrt(x * x + y * y + (z - R) ** 2);
      const edge = smooth(1.28, 1.96, d + 0.113 * wave);
      const field = smooth(sparse ? 0.26 : -1.91, sparse ? 1.88 : 0.77, wave);
      if (!edge || rng() > (sparse ? field : 0.44 + 0.56 * field)) continue;
      const tint = drift(x, y, z);
      const size = (0.82 + 0.37 * rng()) * (0.58 + 0.42 * field) * edge * smooth(0.7, 0.9, slope);
      if (size < 0.32) continue;
      const angle = rng() * tau;
      const height = (id === 'magma' ? 0.23 : id === 'aurora' ? 0.22 : 0.34) * size;
      const width = (compact ? 1.17 : 1) * (0.72 + 0.28 * size);
      // Same barycentric sample as the root, so a blade in a filling
      // depression folds away as the water reaches it.
      const basin = retention
        ? retention.getX(indices[i]) * (1 - u) +
          retention.getX(indices[i + 1]) * u * (1 - v) +
          retention.getX(indices[i + 2]) * u * v
        : 0;
      basins.push(basin);
      blades.push(p.x, p.y, p.z, height, cos(angle) * width, sin(angle) * width, tint, rng());
      if (
        !sparse &&
        size > 0.63 &&
        rng() <
          (compact ? 0.16 : 0.119) *
            (0.31 + 0.69 * smooth(-0.52, 0.83, sin(y * 2.3 + x) + cos(2.8 * x - z * 1.2)))
      ) {
        flowerBeds.push(basin);
        blooms.push(
          p.x,
          p.y,
          p.z,
          height + 0.104 + rng() * 0.183,
          cos(angle) * size,
          sin(angle) * size,
          tint,
          rng(),
        );
      }
    }
  }
  return { blades, blooms, basins, flowerBeds };
}

const declarations = `
attribute vec4 origin;
attribute float basin;
uniform float waterLevel;
attribute vec4 variation;
attribute vec3 growth;
uniform float windTime, detail, gustPower;
uniform vec3 gradient[6];
uniform vec3 feet;
uniform vec3 behind;
varying vec3 pigment;
`;
const bend = `
  vec3 up=normalize(origin.xyz);
  vec3 east=normalize(cross(abs(up.y)>.96?vec3(0.,0.,1.):vec3(0.,1.,0.),up));
  vec3 north=cross(up,east);
  vec3 row=east*variation.x+north*variation.y;
  vec3 side=north*variation.x-east*variation.y;
  vec3 spread=row*position.x+side*position.z;
  float t=growth.x;
  vec3 root=origin.xyz;
  // A pair of travelling fronts, with faster ripples at their leading edges.
  float phase=dot(root,vec3(1.63,.69,-.94))-windTime*2.85;
  float gust=sin(phase+.72*sin(phase*.47+windTime*.33));
  float flutter=sin(4.3*root.y+2.6*root.x+windTime*4.4+variation.w*1.72);
  float sway=.17+.32*gust+.13*flutter+.12*sin(2.4*phase+root.y);
  vec3 wind=vec3(1.,.34,-.53)*sway+vec3(-.14,.42,.19)*sin(phase*.71+2.3*root.z);
  wind-=up*dot(up,wind);
  // The hero opens a narrow channel through the meadow.
  vec3 stepDelta=root-feet;
  vec3 trail=root-behind;
  float press=max(1.-smoothstep(.085,.62,length(stepDelta)),.67*(1.-smoothstep(.09,.56,length(trail))));
  vec3 away=stepDelta+spread*.86;
  away-=up*dot(up,away);
  vec3 impulse=away*inversesqrt(dot(away,away)+.003);
  float height=position.y*origin.w;
  float flex=t*t*origin.w;
  float bloom=step(.5,growth.z);
  vec3 motion=wind*gustPower*mix(1.,.69,bloom)*flex+impulse*press*origin.w*t*.76;
  vec3 grassPoint=root+spread+motion+up*(height*(1.-.7*press-.14*sway*sway*t)-.038);
  float flooded=smoothstep(-.095,.015,basin-mix(1.025,.529,sqrt(waterLevel)))*smoothstep(0.,.09,waterLevel);
  grassPoint=mix(grassPoint,root-up*.07,flooded);
  // The last blades recede into the soil before the distant draw range changes.
  if(growth.z==0.){
    float extra=step(42.,float(gl_VertexID));
    grassPoint=mix(root,grassPoint,1.-extra*(1.-detail));
  }
  vec3 objectNormal=normalize(up+(spread+motion*.32)*1.48);
  vec3 dark=mix(gradient[0],gradient[1],variation.z);
  vec3 light=mix(gradient[2],gradient[3],variation.z);
  float exposure=smoothstep(.04,1.,t);
  pigment=mix(dark*.59,light,exposure)*growth.y*(.8+.23*variation.w+.215*gust*exposure);
  pigment=mix(mix(dark,light,.59),pigment,.53+.47*detail);
  if(growth.z==1.)pigment=mix(dark,light,.38)*growth.y;
  if(growth.z==2.) {
    vec3 petals=mix(gradient[4],gradient[5],step(.57,variation.w));
    pigment=mix(petals*vec3(.94,.53,.42),petals,smoothstep(.86,1.055,growth.y));
  }
  if(growth.z==3.)pigment=vec3(1.,.45,.036)*growth.y;
`;

function fieldMaterial(uniforms) {
  const m = new T.MeshLambertMaterial({ side: T.DoubleSide });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      declarations +
      shader.vertexShader
        .replace('#include <beginnormal_vertex>', bend)
        .replace('#include <begin_vertex>', 'vec3 transformed = grassPoint;');
    shader.fragmentShader =
      'varying vec3 pigment;\n' +
      shader.fragmentShader
        .replace('#include <color_fragment>', 'diffuseColor.rgb *= pigment;')
        // The back of a translucent blade is lit by the same sky as its front.
        .replace(
          '#include <normal_fragment_begin>',
          '#include <normal_fragment_begin>\nnormal *= faceDirection;',
        );
  };
  return m;
}

// Group roots into fixed local cells. Only refresh the GPU instance stream
// when a cell enters or leaves the view. Wind never rewrites those buffers.
function instances(parent, material, data, flowers, compact, core, basins) {
  const geo = template(flowers),
    bins = new Map(),
    tmp = new T.Vector3();
  const mesh = new T.Mesh(geo, material);
  mesh.name = flowers ? 'Meadow flowers' : 'Meadow blades';
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.raycast = () => {};
  parent.add(mesh);
  const buffer = new T.InstancedInterleavedBuffer(new Float32Array((data.length / 8) * 9), 9);
  buffer.setUsage(T.DynamicDrawUsage);
  geo.setAttribute('basin', new T.InterleavedBufferAttribute(buffer, 1, 8));
  geo.setAttribute('origin', new T.InterleavedBufferAttribute(buffer, 4, 0));
  geo.setAttribute('variation', new T.InterleavedBufferAttribute(buffer, 4, 4));
  for (let i = 0; i < data.length; i += 8) {
    tmp.fromArray(data, i);
    const key = Math.floor(tmp.x / 2.5) * 1024 + Math.floor(tmp.y / 2.5) * 32 + Math.floor(tmp.z / 2.5);
    if (!bins.has(key)) bins.set(key, { box: new T.Box3(), values: [], reach: 0 });
    const bin = bins.get(key);
    bin.box.expandByPoint(tmp);
    bin.reach = max(bin.reach, tmp.length() + data[i + 3] * 1.3 + 0.16);
    for (let j = 0; j < 8; j++) bin.values.push(data[i + j]);
    bin.values.push(basins[i / 8]);
  }
  const cells = Array.from(bins.values());
  for (const bin of cells) {
    bin.values = new Float32Array(bin.values);
    bin.reach = sqrt(max(0, bin.reach ** 2 - core ** 2));
    bin.center = bin.box.getCenter(new T.Vector3());
    bin.radius = bin.box.getSize(new T.Vector3()).length() * 0.5;
    bin.box.expandByScalar(0.96);
  }
  return (frustum, axis, horizon, angle, far) => {
    let changed = false;
    for (const bin of cells) {
      const on =
        bin.center.dot(axis) + bin.radius > horizon - bin.reach * angle && frustum.intersectsBox(bin.box);
      changed ||= on !== bin.visible;
      bin.visible = on;
    }
    if (!flowers) geo.setDrawRange(0, 15 * (far ? 6 : compact ? 11 : 16));
    if (!changed) return;
    let size = 0;
    for (const bin of cells)
      if (bin.visible) {
        buffer.array.set(bin.values, size);
        size += bin.values.length;
      }
    geo.instanceCount = size / 9;
    mesh.visible = size > 0;
    if (size) {
      buffer.clearUpdateRanges();
      buffer.addUpdateRange(0, size);
      buffer.needsUpdate = true;
    }
  };
}

export function growMeadow(parent, ground, id, compact, blocked) {
  const { blades, blooms, basins, flowerBeds } = meadowSeeds(ground, id, compact, blocked);
  const uniforms = {
    detail: { value: 1 },
    windTime: { value: 0 },
    waterLevel: pools,
    gradient: { value: [] },
    feet: { value: new T.Vector3() },
    behind: { value: new T.Vector3() },
  };
  const mat = landLight(fieldMaterial(uniforms));
  const core = blocked ? 9 : 9.96;
  const update = [instances(parent, mat, blades, false, compact, core, basins)];
  if (blooms.length) update.push(instances(parent, mat, blooms, true, compact, core, flowerBeds));
  const frustum = new T.Frustum(),
    view = new T.Matrix4(),
    proj = new T.Matrix4(),
    previous = new T.Matrix4();
  const axis = new T.Vector3();
  let palette,
    lastTime = 0;
  function tint(key) {
    if (palette === key) return;
    palette = key;
    uniforms.gradient.value = gardens[key].slice(2).map((c) => new T.Color(c));
  }
  tint(id);
  return {
    tint,
    dispose: () => mat.dispose(),
    tick(time, camera, orientation, foot) {
      const dt = time - lastTime;
      lastTime = uniforms.windTime.value = time;
      const here = uniforms.feet.value,
        behind = uniforms.behind.value;
      if (foot) here.copy(foot);
      else here.setScalar(0);
      if (dt <= 0 || dt > 0.28 || behind.distanceToSquared(here) > 1.6) behind.copy(here);
      else behind.lerp(here, 1 - Math.exp(-dt * 7.7));
      view.makeRotationFromQuaternion(orientation);
      proj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(view);
      if (proj.equals(previous)) return;
      previous.copy(proj);
      frustum.setFromProjectionMatrix(proj);
      axis.copy(camera.position).applyMatrix4(view.transpose());
      const d = axis.length();
      axis.normalize();
      // Conservative limb cutoff for the sphere, including tall mountain grass.
      const horizon = (core * core) / d,
        angle = sqrt(max(0, 1 - (core * core) / (d * d)));
      uniforms.detail.value = 1 - smooth(21, 34, d);
      for (const select of update) select(frustum, axis, horizon, angle, d > 34);
    },
  };
}

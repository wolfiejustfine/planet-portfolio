import * as T from 'three';
import { R, at, relief, bank, loopDistance, smooth, approaches, height, loop } from './terrain.js';
import { mesh, v, special, tau } from './shapes.js';
import { meadow, stone, dice } from './paint.js';

export const turf = special(
  new T.MeshStandardMaterial({ color: '#8bd858', map: meadow(), vertexColors: true, roughness: 0.96 }),
  false,
);
// Interpolate uncoloured soil separately so the laboratory palette affects only the grass.
turf.onBeforeCompile = (shader) => {
  shader.vertexShader =
    'attribute vec3 biome; varying vec3 zone; varying vec3 localPos;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nzone=biome;localPos=position;',
    );
  shader.fragmentShader =
    'varying vec3 zone; varying vec3 localPos;\n' +
    shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
    #include <color_fragment>
    float grain=texture2D(map,vMapUv*1.9).g;
    float tilt=zone.x+(grain-.84)*.34;
    float strata=(length(localPos)-10.)*19.+sin(localPos.x*4.+localPos.z)*.65+sin(localPos.y*7.)*.28;
    float band=sin(strata)*.43+sin(strata*.51+2.)*.55;
    vec3 earth=mix(vec3(.26,.108,.078),vec3(.69,.355,.175),smoothstep(-.8,.72,band));
    earth=mix(earth,vec3(.82,.5,.28),.41*smoothstep(.57,.78,sin(strata*2.)));
    vec3 sand=mix(vec3(.61,.32,.13),vec3(.97,.73,.37),smoothstep(-.03,.22,zone.y));
    diffuseColor.rgb=mix(diffuseColor.rgb,earth*(.42+.69*grain),smoothstep(.17,.48,tilt));
    diffuseColor.rgb=mix(diffuseColor.rgb,sand*(grain*.76+.36),1.-smoothstep(.09,.36,zone.y+.31*(grain-.87)));
  `,
    );
};
export function land(world) {
  const pos = [],
    uv = [],
    col = [],
    mask = [],
    idx = [];
  // Extra meridians in the valley. Include both seam vertices for UVs.
  const columns = [];
  for (const [a, b, n] of [
    [-5 * Math.PI, -3.6, 44],
    [-3.6, 3.6, 64],
    [3.6, 5 * Math.PI, 44],
  ])
    for (let i = 0; i < n; i++) columns.push(a + ((b - a) * i) / n);
  columns.push(5 * Math.PI);
  const rows = [];
  for (const [a, b, n] of [
    [-10 * Math.PI, -11, 72],
    [-11, 11, 186],
    [11, 10 * Math.PI, 72],
  ])
    for (let i = 0; i < n; i++) rows.push(a + ((b - a) * i) / n);
  rows.push(10 * Math.PI);
  const w = columns.length;
  for (let j = 0; j < rows.length; j++)
    for (let i = 0; i < w; i++) {
      const x = columns[i],
        y = rows[j],
        n = at(x, y),
        d = bank(x, y),
        h = relief(n, x, y, d);
      const k = j * w + i;
      pos.push(n.x * (R + h), n.y * (R + h), n.z * (R + h));
      uv.push(y / (2 * Math.PI * R) + 0.5, x / (Math.PI * R) + 0.5);
      const patch = Math.sin(n.x * 8 + n.z * 9) * Math.cos(n.y * 13) + 0.52 * Math.cos(23 * n.z + 9 * n.x);
      const c = 0.91 + 0.075 * Math.sin(n.x * 33 + n.y * 12) + 0.045 * Math.cos(n.y * 27 + n.z * 20);
      const forest = smooth(-4, -9, n.x * R) * smooth(8, 3, n.z * R);
      col.push(
        c * (1.015 + 0.25 * patch - 0.34 * forest),
        c * (1 + 0.07 * patch - 0.08 * forest),
        c * (0.82 - 0.14 * patch + 0.51 * forest),
      );
      mask.push(0, Math.min(3, d), 0);
      if (i < w - 1 && j < rows.length - 1) idx.push(k, k + 1, k + w, k + 1, k + w + 1, k + w);
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  for (let i = 0; i < pos.length; i += 3) {
    const n = v().fromArray(pos, i).normalize();
    mask[i] =
      1 -
      v()
        .fromBufferAttribute(geo.attributes.normal, i / 3)
        .dot(n);
  }
  geo.setAttribute('biome', new T.Float32BufferAttribute(mask, 3));
  const o = mesh(world, geo, turf);
  o.castShadow = false;
  return o;
}
const curves = approaches.map((path) => new T.CatmullRomCurve3(path.map(([x, y]) => at(x, y))));
export const trailPoints = curves.flatMap((c) => c.getPoints(50).map((n) => n.normalize()));
export function onTrail(n, margin) {
  if (Math.abs(loopDistance(n)) < margin + 0.53) return true;
  if (n.z < 0.1) return false;
  return trailPoints.some((q) => n.distanceToSquared(q) < ((margin + 0.34) / R) ** 2);
}
export function trails(parent) {
  const r = dice(415);
  function paintTrail(fn, steps, radius) {
    const c = stone('#efd293'),
      pos = [],
      idx = [],
      uv = [],
      colors = [];
    for (let j = 0; j <= steps; j++) {
      const u = j / steps,
        n = fn(u),
        side = n
          .clone()
          .cross(fn(Math.min(1, u + 0.001)).sub(fn(Math.max(0, u - 0.001))))
          .normalize();
      const width = radius * (0.996 + 0.096 * Math.sin(steps * u * 0.27) + 0.12 * r());
      for (let i = 0; i <= 6; i++) {
        const s = (i - 3) / 3,
          q = n
            .clone()
            .addScaledVector(side, (width * s) / R)
            .normalize();
        const edge = i === 0 || i === 6;
        const h = height(q) + (edge ? 0.007 : 0.021);
        pos.push(...q.multiplyScalar(R + h).toArray());
        uv.push(i / 6, j * 0.106);
        const shade = new T.Color(
          edge ? '#c19859' : i === 1 || i === 5 ? '#e7bd72' : '#ffe3a2',
        ).multiplyScalar(0.89 + r() * 0.13);
        colors.push(shade.r, shade.g, shade.b);
        const k = j * 7 + i;
        if (j < steps && i < 6) idx.push(k, k + 7, k + 1, k + 1, k + 7, k + 8);
      }
    }
    const g = new T.BufferGeometry();
    for (const [k, a, size] of [
      ['position', pos, 3],
      ['uv', uv, 2],
      ['color', colors, 3],
    ])
      g.setAttribute(k, new T.Float32BufferAttribute(a, size));
    g.setIndex(idx);
    g.computeVertexNormals();
    mesh(parent, g, c);
  }
  paintTrail((t) => loop(t * tau), 488, 0.52);
  for (const c of curves)
    paintTrail((t) => c.getPoint(t).normalize(), Math.ceil(c.getLength() * 100), 0.318);
}

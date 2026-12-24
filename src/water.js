import * as T from 'three';
import { R, at, height, bank, level, channel, shore, lakes, smooth, PIER } from './terrain.js';
import { group, ground, mesh, ball, cyl, hoop, special, tau, front } from './shapes.js';
import { clock, dice, softMap } from './paint.js';
const dusk = { value: 0 };
export const waterMat = special(
  new T.MeshStandardMaterial({ color: '#3ed8ef', roughness: 0.395, metalness: 0.033, side: T.DoubleSide }),
  false,
);
waterMat.onBeforeCompile = (s) => {
  s.uniforms.seconds = clock;
  s.uniforms.dusk = dusk;
  s.vertexShader =
    'attribute vec4 flow; varying vec4 stream; uniform float seconds;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      `
  #include <begin_vertex>
  stream=flow;
  transformed+=normalize(position)*.011*sin(flow.x*9.+seconds*2.)*cos(flow.y*7.+seconds*1.6);
  `,
    );
  s.fragmentShader =
    'varying vec4 stream; uniform float seconds,dusk;\n' +
    s.fragmentShader.replace(
      '#include <color_fragment>',
      `
    #include <color_fragment>
    vec2 p=stream.xy;
    float t=seconds, edge=stream.z, fall=stream.w;

    float phase=p.y+t*.276;
    p.x+=fall*(.056*sin(6.*p.y+sin(p.x*4.))+.027*sin(p.y*11.+t*1.1));
    float a=sin(p.x*7.+phase*16.+sin(p.y*8.-t*.71)+t*.29);
    float b=cos(p.x*5.-phase*11.+cos(p.x*6.+t*.55)+sin(phase*4.));
    float w=a+b;
    float w2=sin(p.x*16.+phase*22.+b*2.);
    float shore=smoothstep(-1.14,.11,edge+.07*w);
    vec3 clear=diffuseColor.rgb;
    vec3 deep=clear*vec3(.31,.49,.87);
    vec3 shallow=clear*vec3(1.,1.24,1.02)+vec3(.156,.063,.036);
    vec3 water=mix(deep,shallow,shore);
    water+=vec3(.018,.037,.039)*w;
    float light=smoothstep(1.46,1.83,w+.24*w2);
    float lace=1.-smoothstep(.012,.053,abs(edge+.058+.025*w));
    float foam=smoothstep(-.046,.102,edge+.047*w);
    float sun=smoothstep(1.71,2.,w)*smoothstep(.1,.8,sin(phase*3.+t)+w2);
    float strand=sin((p.x+.016*sin(p.y*15.+t*3.))*48.+sin(p.x*17.));
    float jet=smoothstep(.34,.95,strand+.73*sin(p.y*29.+t*11.+sin(p.x*13.)));
    jet*=.74+.28*sin(p.x*13.+sin(p.y*8.+t));
    float streak=smoothstep(.46,1.,sin(p.x*87.+p.y*1.9+cos(p.x*25.+t)*.44));
    jet=mix(jet,streak,.27)+.14*sin(p.y*34.+t*14.+sin(p.x*19.));
    water=mix(water,clear*vec3(1.3,1.15,1.15)+vec3(.203,.09,.094),fall*.66);
    water+=fall*vec3(.065,.115,.095)*sin(p.x*11.+p.y*6.);
    // The dark keel and sunlit sides read through the ripples.
    vec2 boat=p-vec2(.795,-7.49);
    float hull=length(mat2(.87,.49,-.49,.87)*boat*vec2(1.25,2.4));
    water*=1.-.39*(1.-smoothstep(.42,1.31,hull));
    water+=vec3(.42,.52,.56)*(1.-smoothstep(.0,.08,abs(hull-1.+.037*w)))*smoothstep(-.4,.85,w);
    water+=light*vec3(.076,.127,.137);
    float froth=clamp(.65*foam+.49*lace*smoothstep(-1.,1.,w)+fall*jet*.89,0.,1.);
    water=mix(water,vec3(.95,1.,1.),froth);
    diffuseColor.rgb=water;
    totalEmissiveRadiance+=water*(.068+.08*dusk)+vec3(.89,.99,1.)*sun*(.95-.73*dusk);
  `,
    );
};
function surface(world) {
  const pos = [],
    stream = [],
    idx = [];
  for (const [x0, x1, y0, y1, n, m] of [
    [-1.99, 1.99, 2.16, 11.03, 54, 164],
    [-3.45, 3.98, -10.78, -4.55, 64, 60],
    [-0.65, 7.21, 25.1, 31.29, 53, 46],
  ]) {
    const base = pos.length / 3;
    for (let i = 0; i <= m; i++)
      for (let j = 0; j <= n; j++) {
        const x = x0 + ((x1 - x0) * j) / n,
          y = y0 + ((y1 - y0) * i) / m,
          d = bank(x, y);
        const fall =
          smooth(8.05, 8.28, y) * smooth(8.82, 8.62, y) + smooth(9.02, 9.33, y) * smooth(9.91, 9.75, y);
        pos.push(
          ...at(x, y)
            .multiplyScalar(R + level(y) + (0.032 + 0.027 * Math.sin(16 * x + y * 5)) * fall)
            .toArray(),
        );
        stream.push(x, y, d, fall);
        if (j < n && i < m && d < 0.48) {
          const k = base + i * (n + 1) + j;
          idx.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1);
        }
      }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('flow', new T.Float32BufferAttribute(stream, 4));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const water = mesh(world, geo, waterMat);
  water.castShadow = false;
  return water;
}
function pad(p, r, bloom) {
  const k = 0.127 + r() * 0.115;
  const disc = mesh(
    p,
    new T.CylinderGeometry(k, k * 0.97, 0.019, 13, 1, false, 0.24, 5.89),
    r() > 0.5 ? '#5db348' : '#289468',
  );
  disc.rotation.y = r() * tau;
  if (!bloom) return;
  for (let i = 0; i < 8; i++) {
    const a = group(p);
    a.rotateY((i * tau) / 8);
    ball(a, i % 2 ? '#ff88a8' : '#ffe0ed', 0.06, 0.061, 0, 0.082, 0.041, 0.046, 6).rotation.z =
      i % 2 ? 0.41 : 0.87;
  }
  ball(p, '#ffb930', 0, 0.091, 0, 0.057, 0.058, 0.057, 7);
}
function reed(p, r) {
  for (let j = 0; j < 8; j++) {
    const a = group(p, r() * 0.28 - 0.14, -0.121, r() * 0.25 - 0.125);
    a.rotateY(r() * tau);
    const h = 0.29 + r() * 0.34;
    if (j < 3) {
      a.rotateX(0.19 * r());
      cyl(a, '#57853e', 0, h * 0.5, 0, 0.012, 0.021, h, 5);
      ball(a, '#9b4e23', 0, h, 0, 0.033, 0.103, 0.033, 6);
      cyl(a, '#e1be56', 0, h + 0.101, 0, 0.006, 0.007, 0.077, 5);
    } else {
      a.rotateZ(0.24 + r() * 0.64);
      cyl(a, j % 2 ? '#9cc141' : '#429b43', 0, h * 0.44, 0, 0.003, 0.055, h, 5);
    }
  }
}
export function waters(world, garden, boulder) {
  const water = surface(world);
  const r = dice(7382);
  function buoy(x, y, alt = 0.018) {
    const n = at(x, y);
    return ground(garden, n, front, level(y) + alt - height(n));
  }
  const rings = [];
  const tmp = new T.Object3D();
  const waves = new T.InstancedMesh(
    new T.RingGeometry(0.963, 1, 44),
    new T.MeshBasicMaterial({
      color: '#cdfaff',
      transparent: true,
      opacity: 0.67,
      side: T.DoubleSide,
      depthWrite: false,
    }),
    7,
  );
  waves.frustumCulled = false;
  world.add(waves);
  for (const [x, y, size] of [
    [0.82, -7.54, 0.99],
    [1.81, -8.51, 0.49],
    [-1.28, -8.65, 0.45],
    [0.45, 3.61, 0.425],
    [-0.39, 4.14, 0.37],
    [3.32, 28.14, 0.78],
    [-0.36, 7.25, 0.285],
  ]) {
    const n = at(x, y);
    rings.push({
      pos: n.clone().multiplyScalar(R + level(y) + 0.021),
      q: new T.Quaternion().setFromUnitVectors(front, n),
      size,
    });
  }
  lakes.forEach((l, id) => {
    for (let j = 0; j < [22, 43, 30][id]; j++) {
      const a = j * 2.4 + r() * 0.41;
      let [x, y] = shore(l, a, 0.99 + 0.083 * r());
      if ((id === 0 && (y > 4.75 || y < 2.81)) || (id === 1 && Math.abs(x - PIER) < 0.89 && y > -7.5))
        continue;
      if (j % 3 === 0) reed(buoy(x, y), r);
      else {
        const s = 0.072 + 0.22 * r();
        boulder(at(x, y), s, 0.67, true);
        const ring = buoy(x, y, 0.017);
        hoop(ring, '#cffffb', 0, 0, 0, s * 1.14, 0.014, 14, 4.69).rotateX(-Math.PI * 0.5);
      }
    }
    for (const angle of [2.91, 4.94, 0.39, 1.9]) {
      const [x, y] = shore(l, angle, 0.73);
      if ((id === 1 && y > -7 && Math.abs(x - PIER) < 1.17) || (id === 0 && y > 4.64)) continue;
      for (let j = 0; j < (id === 0 ? 2 : 4); j++) {
        let xx = x + 0.33 * Math.sin(j * 4) * Math.min(j, 1),
          yy = y + 0.29 * Math.cos(j * 4) * Math.min(j, 1);
        if (bank(xx, yy) < -0.14) pad(buoy(xx, yy, 0.028), r, j === 0);
      }
    }
  });
  const drops = [],
    mist = [],
    white = '#dcfcff';
  const fog = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: softMap(),
      color: '#c8faff',
      depthWrite: false,
      transparent: true,
      opacity: 0.32,
      blending: T.AdditiveBlending,
    }),
    12,
  );
  fog.frustumCulled = false;
  world.add(fog);
  const inverse = new T.Quaternion();
  for (const [y, width] of [
    [8.24, 0.748],
    [9.33, 0.79],
  ]) {
    const x = channel(y);
    for (let j = 0; j < 32; j++) {
      const a = buoy(x + (r() * 2 - 1) * width, y - r() * 0.243, 0.062);
      const s = 0.043 + r() * 0.128;
      ball(a, j % 2 ? white : '#a3edff', 0, 0, 0, s * 1.15, s * 0.8, s, 7);
    }
    for (let i = 0; i < 6; i++) {
      mist.push({ x: x + (i - 2.5) * 0.291, y });
    }
    for (let j = 0; j < 46; j++)
      drops.push({
        x: x + (r() * 2 - 1) * width,
        y,
        dx: r() - 0.5,
        dy: -0.66 * r(),
        v: 1.75 + 1.83 * r(),
        phase: r(),
      });
  }
  const spray = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.034),
    new T.MeshBasicMaterial({ color: white }),
    drops.length,
  );
  spray.frustumCulled = false;
  world.add(spray);
  return {
    water,
    tick(t, night, camera) {
      dusk.value = night ? 1 : 0;
      for (let i = 0; i < drops.length; i++) {
        const b = drops[i],
          u = (b.phase + (t * 4.91) / b.v) % 1,
          age = (u * b.v) / 4.91;
        tmp.position
          .copy(at(b.x + b.dx * age, b.y + b.dy * age))
          .multiplyScalar(R + level(b.y) + 0.062 + b.v * age - 4.91 * age * age);
        tmp.scale.setScalar((1 - u) * 0.74 + 0.23);
        tmp.updateMatrix();
        spray.setMatrixAt(i, tmp.matrix);
      }
      spray.instanceMatrix.needsUpdate = true;
      inverse.copy(world.quaternion).invert().multiply(camera.quaternion);
      fog.material.opacity = night ? 0.14 : 0.29;
      mist.forEach(({ x, y }, i) => {
        const u = (t * 0.512 + i * 0.38) % 1;
        tmp.position
          .copy(at(x + 0.191 * Math.sin(i + t), y - 0.148 - u * 0.24))
          .multiplyScalar(R + level(y) + 0.11 + u * 0.58);
        tmp.quaternion.copy(inverse);
        tmp.scale.setScalar(1.52 * Math.sin(u * Math.PI));
        tmp.updateMatrix();
        fog.setMatrixAt(i, tmp.matrix);
      });
      fog.instanceMatrix.needsUpdate = true;
      waves.material.opacity = night ? 0.31 : 0.64;
      rings.forEach(({ pos, q, size }, i) => {
        const u = (t * 0.41 + i * 0.28) % 1;
        tmp.position.copy(pos);
        tmp.quaternion.copy(q);
        tmp.scale.setScalar(size * (0.22 + 0.78 * u));
        tmp.updateMatrix();
        waves.setMatrixAt(i, tmp.matrix);
        waves.setColorAt(i, new T.Color().setScalar(Math.sin(u * Math.PI) ** 1.5));
      });
      waves.instanceMatrix.needsUpdate = true;
      waves.instanceColor.needsUpdate = true;
    },
  };
}

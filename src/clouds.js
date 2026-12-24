import * as T from 'three';
import { R } from './shapes.js';
import atlas from './cumulus.png';

// Angular centre, span, base altitude, height and silhouette, ordered from far to near.
const upper = [
  [-1.57, 0.48, 4.0, 1.87, 1],
  [-0.902, 0.435, 3.17, 2.52, 2],
  [-0.42, 0.335, 4.57, 2.28, 1],
  [0.26, 0.45, 5.51, 1.53, 2],
  [0.594, 0.2, 4.94, 2.46, 1],
  [1.41, 0.57, 4.3, 1.75, 0],
  [2.26, 0.47, 4.02, 1.83, 1],
  [2.98, 0.43, 4.25, 1.57, 3],
  [-2.24, 0.52, 4.21, 1.69, 2],
];
const lower = [
  [-2.84, 0.58, 1.66, 2.58, 2],
  [-2.08, 0.69, 1.46, 3.04, 1],
  [-1.42, 0.51, 1.94, 2.29, 0],
  [-0.975, 0.52, 1.71, 3.08, 2],
  [-0.545, 0.377, 2.28, 3.85, 0],
  [-0.03, 0.47, 2.76, 2.56, 2],
  [0.45, 0.375, 1.65, 3.7, 3],
  [0.853, 0.31, 1.57, 3.18, 1],
  [1.24, 0.51, 1.74, 2.16, 0],
  [1.84, 0.65, 1.51, 2.58, 3],
  [2.46, 0.63, 1.72, 2.82, 1],
  [2.98, 0.4, 1.49, 2.17, 0],
];

function ribbons() {
  const positions = [],
    uv = [],
    indices = [];
  const steps = 16;
  for (const layer of [upper, lower]) {
    for (const [angle, span, base, h, tile] of layer) {
      const start = positions.length / 3;
      for (let j = 0; j <= steps; j++) {
        const u = j / steps;
        for (const v of [0, 1]) {
          positions.push(angle + (u - 0.5) * span, base + v * h, layer === upper ? 1 : 0);
          uv.push(u, (3 - tile + v) / 4);
        }
        if (j) {
          const n = start + 2 * j;
          indices.push(n - 2, n, n - 1, n - 1, n, n + 1);
        }
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  return geometry;
}

export function cloudBelt(scene, onLoad) {
  const axis = new T.Vector3(),
    right = new T.Vector3(),
    up = new T.Vector3(),
    breeze = new T.Vector3();
  const uniforms = {
    cloud: { value: new T.TextureLoader().load(atlas, onLoad) },
    axis: { value: axis },
    right: { value: right },
    up: { value: up },
    lens: { value: null },
    edge: { value: 0 },
    inverseDistance: { value: 0 },
    drift: { value: new T.Vector2() },
    walk: { value: 0 },
    night: { value: 0 },
    golden: { value: 0 },
    cloudTop: { value: new T.Color() },
    cloudBase: { value: new T.Color() },
    cover: { value: 0 },
    dawn: { value: 0 },
  };
  // Reconstruct rays around the true tangent cone in view space. The main camera's
  // asymmetric projection also follows the offset used when opening a building.
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    side: T.DoubleSide,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
   uniform vec3 axis, right, up;
   uniform mat4 lens;
   uniform float edge, inverseDistance, walk, cover;
   uniform vec2 drift;
   varying vec2 tex;
   varying float distant;
   void main(){
    tex=uv;
    distant=position.z;
    float angle=position.x+mix(drift.x,drift.y,distant);
    // Banks broaden and descend over the horizon before the shower.
    angle+=(uv.x-.5)*.24*cover;
    float altitude=position.y-cover*(.41+.84*distant);
    float phi=edge+altitude*inverseDistance*mix(.81,1.,walk);
    vec3 outward=right*sin(angle)+up*cos(angle);
    vec3 ray=axis*cos(phi)+outward*sin(phi);
    vec4 clip=lens*vec4(ray,0.);
    gl_Position=vec4(clip.xy,clip.w*.7,clip.w);
   }`,
    fragmentShader: `
   uniform sampler2D cloud;
   uniform float night, walk, golden, dawn, cover;
   uniform vec3 cloudTop, cloudBase;
   varying vec2 tex;
   varying float distant;
   void main(){
    vec4 sampleCloud=texture2D(cloud,tex);
    float l=sampleCloud.r;
    float low=1.-smoothstep(.07,.53,fract(tex.y*4.));
    l=mix(max(.545,l),l,low*.84+.16);
    l-=low*.086;
    vec3 day=mix(vec3(.54,.65,.89),vec3(1.,.891,.812),smoothstep(.23,.625,l));
    day=mix(day,vec3(1.,.891,.65),smoothstep(.55,.78,l));
    day=mix(day,vec3(1.,.999,.948),smoothstep(.72,.975,l));
    day=mix(vec3(.74,.82,1.)+vec3(.39,.27,.12)*l,day,.30+.7*walk);
    vec3 dusk=mix(vec3(.25,.24,.60),vec3(.81,.8,1.),smoothstep(.2,1.,l));
    float opacity=sampleCloud.a*(.98-.1*distant)*mix(.87,1.,walk)*(1.-.23*night);
    vec3 warm=mix(vec3(.48,.29,.63),vec3(.98,.44,.49),smoothstep(.2,.62,l));
    warm=mix(warm,vec3(1.,.79,.46),smoothstep(.57,.84,l));
    warm=mix(warm,vec3(1.,.98,.83),smoothstep(.8,1.,l));
    vec3 pearl=mix(vec3(.47,.49,.8),vec3(.99,.62,.75),smoothstep(.2,.625,l));
    pearl=mix(pearl,vec3(1.,.84,.70),smoothstep(.58,.8,l));
    pearl=mix(pearl,vec3(1.,.98,.89),smoothstep(.82,.98,l));
    vec3 sky=day*(1.-night-golden-dawn)+dusk*night+warm*golden+pearl*dawn;
    vec3 heavy=mix(cloudBase*.78,cloudTop,smoothstep(.22,.96,l));
    sky=mix(sky,heavy*(1.-.53*night),cover);
    gl_FragColor=vec4(sky,opacity*(1.-.26*golden-.17*dawn));
   }`,
  });
  material.forceSinglePass = true;
  const banks = new T.Mesh(ribbons(), material);
  banks.frustumCulled = false;
  banks.renderOrder = -2;
  scene.add(banks);

  return (camera, rotation, time, walk, { dark, dawn, dusk }, climate, cover) => {
    uniforms.cover.value = cover;
    if (cover) {
      uniforms.cloudTop.value.set(climate.mist).convertLinearToSRGB();
      uniforms.cloudBase.value.set(climate.sky).convertLinearToSRGB();
    }
    axis.set(0, 0, 0).applyMatrix4(camera.matrixWorldInverse);
    const distance = axis.length();
    axis.normalize();
    right.set(1, 0, 0).addScaledVector(axis, -axis.x).normalize();
    up.crossVectors(right, axis);
    breeze.set(0, 0, 1).applyQuaternion(rotation);
    uniforms.edge.value = Math.asin(R / distance);
    uniforms.inverseDistance.value = 1 / distance;
    uniforms.lens.value = camera.projectionMatrix;
    // Keep the distant layer nearly fixed in azimuth during a turn. Both
    // layers still follow the projected tangent, including pitch and zoom.
    const wind = 0.043 * Math.sin(time * 0.074);
    const parallax = breeze.x * (1 - 0.84 * walk);
    uniforms.drift.value.set(wind - 0.18 * parallax, wind * 0.47 - 0.054 * parallax);
    uniforms.walk.value = walk;
    uniforms.night.value = Number(dark);
    uniforms.golden.value = dusk;
    uniforms.dawn.value = dawn;
  };
}

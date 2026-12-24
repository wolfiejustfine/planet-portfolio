import * as T from 'three';
import { R } from './terrain.js';
import { powder, inPuddle } from './surface.js';

const life = 86,
  burial = 12,
  maxPrints = 112;

// Called only at a change of support or a landing. The actor rotates the
// planet, so convert the boot's lateral offset and toe direction back to it.
export function footfall(weather, normal, actor, heading, side, reach, sample, geometry) {
  if (!weather || !(weather.id === 'aurora' || (weather.id === 'home' && weather.surface.depth > 0.01)))
    return;
  const { surface, time } = weather;
  const forward = new T.Vector3(Math.sin(heading), -Math.cos(heading), 0).applyQuaternion(
    actor.clone().invert(),
  );
  const right = new T.Vector3().crossVectors(normal, forward).normalize();
  const n = normal
    .clone()
    .multiplyScalar(R + sample(normal))
    .addScaledVector(right, side * 0.098)
    .addScaledVector(forward, reach)
    .normalize();
  if (weather.id === 'home') {
    if (!inPuddle(geometry, n, sample(n), surface.depth)) return;
    surface.ripples.unshift({ n, time });
    if (surface.ripples.length > 4) surface.ripples.pop();
    return 'splash';
  }
  if (sample(n) < 0.043 || (1 - n.z) * 2 * R * R < 1.17 ** 2) return;
  const prints = surface.prints;
  prints.push({ n, forward, side, time, fall: surface.fallen });
  if (prints.length > maxPrints) prints.shift();
  return 'snow';
}

// Copy just the triangles under the sole, with the original vertex heights
// and exact drift weights. No floating cards, including across a UV seam.
function patch(ground, mark) {
  const { widthSegments: w, heightSegments: h } = ground.parameters;
  const { position, storage } = ground.attributes;
  const { n, forward, side, time, fall } = mark;
  const lateral = new T.Vector3().crossVectors(n, forward).normalize();
  const point = new T.Vector3();
  const data = [];
  function vertex(i) {
    point.fromBufferAttribute(position, i);
    data.push(point.x, point.y, point.z, storage.getX(i));
    point.normalize().sub(n).multiplyScalar(R);
    data.push((point.dot(lateral) * side) / 0.092, point.dot(forward) / 0.143, time, fall);
  }
  const row = Math.floor((Math.acos(T.MathUtils.clamp(n.y, -1, 1)) * h) / Math.PI);
  const margin = Math.ceil((0.42 * h) / (Math.PI * R)) + 1;
  const reach = 0.38 + Math.hypot((Math.PI * R) / h, (2 * Math.PI * R) / w);
  for (let y = Math.max(0, row - margin); y <= Math.min(h - 1, row + margin); y++) {
    for (let x = 0; x < w; x++) {
      const b = y * (w + 1) + x,
        a = b + 1,
        c = b + w + 1,
        d = c + 1;
      if (point.fromBufferAttribute(position, b).normalize().distanceToSquared(n) > (reach / R) ** 2)
        continue;
      if (y > 0) {
        vertex(a);
        vertex(b);
        vertex(d);
      }
      if (y < h - 1) {
        vertex(b);
        vertex(c);
        vertex(d);
      }
    }
  }
  return new Float32Array(data);
}

export function snowTracks(parent, ground) {
  const geometry = new T.BufferGeometry();
  const buffer = new T.InterleavedBuffer(new Float32Array(32766 * 8), 8).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position', new T.InterleavedBufferAttribute(buffer, 3, 0));
  geometry.setAttribute('lift', new T.InterleavedBufferAttribute(buffer, 1, 3));
  geometry.setAttribute('boot', new T.InterleavedBufferAttribute(buffer, 4, 4));
  const uniforms = { powder, now: { value: 0 }, fallen: { value: 0 }, night: { value: 0 } };
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
    vertexShader: `
    attribute float lift;
    attribute vec4 boot;
    uniform float powder, now, fallen;
    varying vec2 uvBoot;
    varying float opacity;
    void main(){
      uvBoot=boot.xy;
      float age=(now-boot.z)/${life.toFixed(1)};
      float fill=(fallen-boot.w)/${burial.toFixed(1)};
      opacity=(1.-smoothstep(.42,1.,age))*(1.-smoothstep(.08,1.,fill))
            *smoothstep(.0,.026,lift);
      vec3 pos=position+normalize(position)*(lift*powder+.001);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
    }`,
    fragmentShader: `
    varying vec2 uvBoot;
    varying float opacity;
    uniform float night, powder;
    float rounded(vec2 p,vec2 size,float r){
      vec2 q=abs(p)-size+r;
      return length(max(q,0.))+min(max(q.x,q.y),0.)-r;
    }
    void main(){
      vec2 p=uvBoot;
      if(abs(p.x)>1.38 || abs(p.y)>1.44)discard;
      // Rounded toe, narrower heel and three recessed tread grooves.
      float toe=rounded(vec2(p.x-.05,p.y-.35)*vec2(.85,1.),vec2(.78,.65),.54);
      float heel=rounded(vec2(p.x+.04,p.y+.63),vec2(.69,.37),.29);
      float d=min(toe,heel);
      float aa=clamp(.65*fwidth(d),.025,.17);
      float pad=1.-smoothstep(-aa,aa,d);
      float lip=1.-smoothstep(.015,.32+aa,abs(d));
      float groove=(1.-smoothstep(.11,.145,abs(fract((p.y+.11*abs(p.x))*3.4)-.5)))
                  *(1.-smoothstep(-.22,-.1,d));
      vec3 base=mix(vec3(.46,.69,.93),vec3(.29,.40,.73),night);
      vec3 snow=mix(vec3(.99,1.,1.),vec3(.67,.84,1.),night);
      vec3 inside=base*(.95-.17*p.y+.06*p.x+.27*groove);
      inside*=1.-.25*smoothstep(-.24,.0,d);
      float intensity=clamp(.65-.53*p.y+.19*p.x,0.,1.);
      vec3 color=mix(mix(base,snow,intensity),inside,pad);
      gl_FragColor=vec4(color,max(pad,.86*lip)*opacity*(.64+.27*powder));
    }`,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = 4;
  parent.add(mesh);
  const cache = new WeakMap();
  let last, count;
  return {
    tick(weather, night) {
      const { time, surface } = weather;
      const list = surface.prints;
      while (list.length && (time - list[0].time >= life || surface.fallen - list[0].fall >= burial))
        list.shift();
      mesh.visible = list.length > 0;
      if (!mesh.visible) return;
      uniforms.now.value = time;
      uniforms.fallen.value = surface.fallen;
      uniforms.night.value = night;
      if (last === list.at(-1) && count === list.length) return;
      last = list.at(-1);
      count = list.length;
      let length = 0;
      for (let i = list.length - 1; i >= 0; i--) {
        const mark = list[i];
        if (!cache.has(mark)) cache.set(mark, patch(ground, mark));
        const values = cache.get(mark);
        if (length + values.length > buffer.array.length) break;
        buffer.array.set(values, length);
        length += values.length;
      }
      geometry.setDrawRange(0, length / 8);
      buffer.clearUpdateRanges();
      buffer.addUpdateRange(0, length);
      buffer.needsUpdate = true;
    },
    dispose() {
      material.dispose();
    },
  };
}

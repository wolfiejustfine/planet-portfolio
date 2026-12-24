import * as T from 'three';
import { R, clamp, smooth } from './terrain.js';

const { sin, cos, hypot, max, min } = Math;

// Values shared by the rendered terrain, the boot supports and the layer
// of compacted tracks. Leave the launch star and the lake uncovered.
export function driftHeight(n, height) {
  const x = n.x * R,
    y = n.y * R,
    z = n.z * R;
  const edge = smooth(1.09, 1.67, hypot(x, y, z - R)) * smooth(0.026, 0.154, height);
  const folds =
    sin(x * 1.6 + y * 0.84 + cos(z * 2.7)) * cos(y * 2.2 - z * 1.7) +
    0.45 * sin(y * 3.1 - x * 3.7 + 0.8 * z) +
    0.28 * cos(5.3 * z + 2.7 * x);
  // Wind packs deeper banks on the lee side, leaving shallow hollows.
  const bank = smooth(0.08, 1.08, cos(x * 1.52 - y * 0.78 + sin(z * 1.6)) * 0.68 + folds * 0.48);
  return edge * (0.145 + 0.052 * folds + 0.185 * bank);
}

// Estimate hollows from the relative elevations of adjacent vertices. Small
// undulations break up flat meadows without putting water on steep slopes.
export function hollows(geometry) {
  const { position, normal, biome } = geometry.attributes;
  const ix = geometry.index.array;
  const count = position.count,
    depth = new Float32Array(count);
  const h = new Float32Array(count),
    degree = new Uint16Array(count);
  const n = new T.Vector3(),
    face = new T.Vector3();
  for (let i = 0; i < count; i++) h[i] = n.fromBufferAttribute(position, i).length() - R;
  for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i],
      b = ix[i + 1],
      c = ix[i + 2];
    const sum = h[a] + h[b] + h[c];
    depth[a] += sum - 3 * h[a];
    depth[b] += sum - 3 * h[b];
    depth[c] += sum - 3 * h[c];
    degree[a] += 2;
    degree[b] += 2;
    degree[c] += 2;
  }
  for (let i = 0; i < count; i++) {
    n.fromBufferAttribute(position, i).normalize();
    const slope = face.fromBufferAttribute(normal, i).dot(n);
    const x = n.x * R,
      y = n.y * R,
      z = n.z * R;
    const r = hypot(x, y, z - R);
    const flat = smooth(0.928, 0.996, slope);
    const dry = biome
      ? smooth(0.12, 0.48, biome.getY(i)) * smooth(1.92, 2.18, r)
      : smooth(0.038, 0.114, h[i]) * smooth(1.15, 1.39, r);
    const hollow = min(0.4, max(-0.43, (depth[i] * 23) / max(1, degree[i])));
    const low = 1 - smooth(0.16, 0.88, h[i]);
    const dapple =
      0.21 * sin(2.86 * x + 1.6 * z + 0.65 * cos(4.2 * y)) +
      0.18 * cos(y * 3.91 - 1.6 * x + z) +
      0.09 * sin(5.71 * x + 3.1 * y + 4.1 * z) +
      0.045 * cos(6.6 * x - 8.3 * y + 4.3 * z);
    let pool = 0.21 + 0.17 * low + hollow + dapple;
    if (!biome && r < 3.6) {
      // Small depressions in the shallow, level landing meadow.
      const basin = (u, v, w, d) => 1.09 - 0.53 * (((x - u) / w) ** 2 + ((y - v) / d) ** 2) + 0.32 * dapple;
      pool = max(
        pool * smooth(1.87, 2.7, r),
        basin(1.65, -0.52, 0.69, 0.45),
        basin(-1.34, -1.19, 0.65, 0.36),
        basin(0.44, 1.66, 0.63, 0.36),
        basin(-1.72, 0.6, 0.29, 0.2),
      );
    }
    depth[i] = clamp(pool) * dry * flat;
  }
  return depth;
}

// These uniforms belong only to the walking scene. The flight globes use
// the same terrain calculations with separate values for every planet.
export const pools = { value: 0 },
  powder = { value: 0 };
const amount = { value: 0 },
  seconds = { value: 0 },
  reflection = { value: new T.Color() };
const boots = { value: new T.Vector3() };
const waves = { value: Array.from({ length: 4 }, () => new T.Vector4(0, 0, 0, -1)) };
const skyBlue = new T.Color('#62cdf7'),
  evening = new T.Color('#ff9a79'),
  morning = new T.Color('#ffb6cf'),
  night = new T.Color('#5268b6'),
  rain = new T.Color('#7caedb');

export function surfaceFrame(weather, solar, still, player) {
  const state = weather?.surface;
  amount.value = state?.depth ?? 0;
  pools.value = weather?.id === 'home' ? amount.value : 0;
  powder.value = weather?.id === 'aurora' ? amount.value : 0;
  seconds.value = still ? 0 : (weather?.time ?? 0);
  if (!pools.value) return;
  if (player) boots.value.copy(player);
  else boots.value.set(0, 0, 0);
  reflection.value
    .copy(skyBlue)
    .lerp(morning, solar.dawn * 0.76)
    .lerp(evening, solar.dusk * 0.81)
    .lerp(rain, weather.amount * 0.78)
    .lerp(night, solar.dark);
  waves.value.forEach((v, i) => {
    const rip = state.ripples[i];
    if (!rip || still || weather.time - rip.time > 0.86) v.w = -1;
    else v.set(rip.n.x * R, rip.n.y * R, rip.n.z * R, weather.time - rip.time);
  });
}

const waterLight = `
  if(layer>0. && capacity>.025){
    vec3 loc=normalize(landPoint)*10.;
    float bend=.032*sin(9.*loc.x+11.*loc.y+loc.z)*cos(8.*loc.y-3.*loc.z)
              +.023*sin(18.*loc.x-9.*loc.y+4.*loc.z);
    float edge=capacity+bend-mix(1.025,.529,sqrt(layer));
    float pool=smoothstep(-.018,.018,edge)*smoothstep(0.,.09,layer);
    float bank=smoothstep(-.12,-.014,edge)*smoothstep(.0,.11,layer);
    outgoingLight*=mix(vec3(1.),vec3(.44,.55,.69),bank);
    if(pool>0.){
      // A low frequency reflection moves with the eye. A narrow bright
      // lip and two ripples on impact keep the edge legible at a distance.
      vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),modelViewMatrix);
      vec3 q=loc+ray*1.74;
      float streak=sin(q.y*13.+q.x*2.+q.z*6.+sin(q.x*4.+surfaceTime*.84)+surfaceTime*.74);
      float bankLight=smoothstep(-.12,.7,cos(q.x*3.+q.z*1.78)+sin(q.y*4.+.37*surfaceTime));
      float ripple=0.;
      for(int i=0;i<4;i++){
        float age=impacts[i].w;
        if(age<0.)continue;
        float delta=distance(loc,impacts[i].xyz)-age*.87;
        ripple+=(1.-smoothstep(.002,.038,abs(delta))+.45*(1.-smoothstep(0.,.023,abs(delta+.16))))
             *smoothstep(.0,.095,age)*(1.-smoothstep(.27,.86,age));
      }
      float glint=smoothstep(.924,.995,streak)*bankLight;
      vec3 mirror=mix(skyTint*.48,skyTint*1.12,bankLight);
      // A soft broken reflection of the traveller, projected along the
      // reflected view ray rather than attached to the camera.
      vec3 toFoot=travellerPos-landPoint;
      if(dot(toFoot,toFoot)<6.25){
        vec3 up=normalize(travellerPos);
        vec3 line=cross(ray,toFoot);
        vec3 lift=cross(ray,up);
        float wobble=.02*streak+.048*ripple;
        float body=length(line+.55*lift)+wobble;
        float head=length(line+1.01*lift)+wobble;
        float legs=length(line+.21*lift)+wobble;
        vec3 silhouette=skyTint*mix(.19,.39,1.-smoothstep(.12,.25,body));
        float person=1.-smoothstep(-.075,.055,min(min(legs-.16,body-.22),head-.228));
        mirror=mix(mirror,silhouette,person*.67);
      }
      mirror+=vec3(.58,.8,1.)*(.46*glint+.34*edgeLight+1.16*ripple);
      mirror*=.77+.23*daylight-.22*shade;
      float fringe=1.-smoothstep(.0,.044,edge);
      mirror+=vec3(.32,.54,.79)*fringe*(.51+.48*sin(6.*loc.y-4.*loc.x+loc.z));
      outgoingLight=mix(outgoingLight,mirror,.91*pool);
    }
  }
`;

const snowLight = `
  if(layer>0. && capacity>0.){
    vec3 q=landPoint;
    float sheen=.5+.5*sin(q.x*3.16-q.z+cos(3.*q.y))*sin(q.y*4.6-.61*q.x+q.z);
    float cover=smoothstep(.0,.68,layer)*smoothstep(.0,.084,capacity);
    vec3 ice=mix(vec3(.43,.64,.96),vec3(.97,1.,1.),sheen*.64+.33);
    ice*=mix(vec3(.31,.43,.92),vec3(1.),daylight);
    ice*=.85+.22*smoothstep(.07,.38,capacity);
    float glint=smoothstep(.986,1.,sin(dot(q,vec3(67.,43.,62.)))*cos(dot(q,vec3(41.,-36.,27.))));
    outgoingLight=mix(outgoingLight,ice*(.83-.25*shade)+.33*outgoingLight,.87*cover);
    outgoingLight+=cover*glint*vec3(.54,.65,1.)*(.58+.42*cos(surfaceTime*2.+q.x*51.));
  }
`;

const foam = `
  if(layer>0.){
    vec3 q=landPoint;
    float lacy=sin(q.x*12.+sin(15.*q.z)+q.y*6.)*cos(q.y*14.+sin(6.*q.x)+surfaceTime*.85);
    float front=capacity+layer*.21+.047*lacy+.045*sin(q.x*3.41+q.z*2.+surfaceTime*1.7);
    float shore=smoothstep(-.33,.0,front)*smoothstep(-.015,.14,-capacity+.025);
    float lace=smoothstep(.37,.84,lacy+.33*sin(q.y*34.+q.x*29.+surfaceTime));
    float crest=1.-smoothstep(.0,.047,abs(front));
    outgoingLight=mix(outgoingLight,vec3(.7,1.,.98)*(.45+.65*daylight),
        layer*clamp(.65*crest+shore*(.52+.58*lace),0.,1.));
  }
`;

const soot = `
  if(layer>0.){
    vec3 q=landPoint;
    float plume=.56+.21*sin(q.x*3.+cos(q.y*5.)+q.z)*cos(4.*q.y+q.x)+.16*sin(q.x*13.-q.z*8.+q.y*6.);
    float settled=smoothstep(.1,.68,layer*plume)*smoothstep(.03,.31,length(q)-10.);
    outgoingLight=mix(outgoingLight,vec3(.16,.104,.167)*(.45+plume)+.2*outgoingLight,settled);
  }
`;

export function coatTerrain(mesh, id, shore) {
  const effect = { home: waterLight, aurora: snowLight, ocean: foam, magma: soot }[id];
  if (!effect) return;
  const { material, geometry } = mesh;
  const pos = geometry.attributes.position;
  let capacity = shore;
  if (id === 'home') capacity = hollows(geometry);
  if (id === 'aurora') {
    capacity = new Float32Array(pos.count);
    const n = new T.Vector3();
    for (let i = 0; i < pos.count; i++) {
      const height = n.fromBufferAttribute(pos, i).length() - R;
      capacity[i] = driftHeight(n.normalize(), height);
    }
  }
  if (capacity) geometry.setAttribute('storage', new T.BufferAttribute(capacity, 1));
  const compile = material.onBeforeCompile,
    key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + '/deposit/' + id;
  material.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer);
    Object.assign(shader.uniforms, {
      layer: amount,
      surfaceTime: seconds,
      skyTint: reflection,
      travellerPos: boots,
      impacts: waves,
    });
    if (capacity) {
      shader.vertexShader =
        'attribute float storage; varying float capacity; uniform float layer;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          capacity=storage;
          ${id === 'aurora' ? 'transformed+=normalize(position)*layer*storage;' : ''}
        `,
        );
      shader.fragmentShader = 'varying float capacity;\n' + shader.fragmentShader;
    }
    shader.fragmentShader =
      'uniform mat4 modelViewMatrix; uniform float layer,surfaceTime; uniform vec3 skyTint,travellerPos; uniform vec4 impacts[4];\n' +
      shader.fragmentShader.replace('#include <opaque_fragment>', effect + '\n#include <opaque_fragment>');
  };
}

// Test only potential puddle triangles at foot contact. Interpolate the same
// capacity as the shader, then rule out dry paths or raised bridge decks.
const basins = new WeakMap();
export function inPuddle(geometry, n, h, depth) {
  const pos = geometry.attributes.position,
    capacity = geometry.attributes.storage;
  const ix = geometry.index.array;
  if (!capacity || depth <= 0.01) return false;
  let candidates = basins.get(geometry);
  if (!candidates) {
    candidates = [];
    for (let i = 0; i < ix.length; i += 3) {
      if (Math.max(capacity.getX(ix[i]), capacity.getX(ix[i + 1]), capacity.getX(ix[i + 2])) > 0.47)
        candidates.push(i);
    }
    basins.set(geometry, candidates);
  }
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3(),
    hit = new T.Vector3();
  const ray = new T.Ray(new T.Vector3(), n);
  for (const i of candidates) {
    a.fromBufferAttribute(pos, ix[i]);
    if (a.dot(n) < R + h - 0.8) continue;
    b.fromBufferAttribute(pos, ix[i + 1]);
    c.fromBufferAttribute(pos, ix[i + 2]);
    if (!ray.intersectTriangle(a, b, c, false, hit)) continue;
    if (R + h - hit.length() > 0.035) return false;
    const w = T.Triangle.getBarycoord(hit, a, b, c, new T.Vector3());
    if (!w) continue;
    const storage =
      capacity.getX(ix[i]) * w.x + capacity.getX(ix[i + 1]) * w.y + capacity.getX(ix[i + 2]) * w.z;
    const x = n.x * R,
      y = n.y * R,
      z = n.z * R;
    const bend = 0.032 * sin(9 * x + 11 * y + z) * cos(8 * y - 3 * z) + 0.023 * sin(18 * x - 9 * y + 4 * z);
    return storage + bend > 1.025 - 0.496 * Math.sqrt(depth);
  }
  return false;
}

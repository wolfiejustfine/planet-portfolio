import * as T from 'three';
import { R, smooth } from './terrain.js';
import { dice } from './paint.js';
import { driftHeight, hollows } from './surface.js';
import { precipitation, restingLayer } from './precipitation.js';

// These materials draw together in the same scene. Their state is local to
// one globe and independent of the last planet the pilot walked on.
const snow = `
  // A blue icy base keeps bare ground distinguishable from fresh powder.
  float bank = smoothstep(.045,.35,deposit);
  float mask = smoothstep(.001,.08,deposit);
  float frost = smoothstep(.0,.85,layer+.24*bank-.13)*mask;
  vec3 ice = outgoingLight*vec3(.62,.81,1.05);
  float sunlit = smoothstep(-.4,.85,dot(normal,normalize(vec3(-.55,.65,.53))));
  vec3 white = mix(vec3(.36,.58,.91),vec3(.94,.99,1.),.54*bank+.46*sunlit);
  white *= .85+.21*patches;
  outgoingLight = mix(mix(outgoingLight,ice,mask),white*(.69+.38*lightness)+.14*outgoingLight,frost);
  outgoingLight += vec3(.24,.34,.43)*frost*smoothstep(.958,1.,sparkle);
`;
const weatherColors = {
  aurora: snow,
  frost: `
    float frost = smoothstep(.78-.47*layer,1.-.32*layer,deposit) * smoothstep(.0,.74,layer);
    outgoingLight=mix(outgoingLight,vec3(.61,.77,1.)*(.65+.35*lightness)+.21*outgoingLight,frost);
  `,
  home: `
    float wet= max(storm,.69*layer);
    outgoingLight *= mix(vec3(1.),vec3(.51,.68,.83),wet);
    float edge=deposit+.105*(patches-.5)-mix(1.02,.57,sqrt(layer));
    float pool=smoothstep(-.05,.035,edge)*smoothstep(.0,.12,layer);
    vec3 shine=mix(vec3(.06,.27,.54),vec3(.41,.84,1.),patches);
    shine+=.56*smoothstep(.74,.97,sparkle);
    outgoingLight=mix(outgoingLight,shine,pool*.87);
  `,
  ocean: `
    float coast=deposit+.21*layer+.075*(patches-.5);
    float foam=(1.-smoothstep(.0,.075,abs(coast)))+.58*smoothstep(-.3,.0,coast)*smoothstep(.32,.65,sparkle);
    outgoingLight=mix(outgoingLight,vec3(.86,1.,1.),min(1.,foam*layer));
    outgoingLight+=vec3(.06,.19,.2)*layer*smoothstep(-.32,.0,coast);
  `,
  magma: `
    float ash=smoothstep(.01,.65,layer-.31*patches);
    outgoingLight=mix(outgoingLight,vec3(.25,.22,.31)*(.45+.72*patches)+.17*outgoingLight,.88*ash);
  `,
  amber: `
    outgoingLight=mix(outgoingLight,vec3(1.,.34+.31*patches,.016)*(.54+.5*lightness),.55*layer*patches);
  `,
  fantasy: `
    outgoingLight=mix(outgoingLight,vec3(1.,.29,.57)*(.58+.42*lightness),.73*layer*patches);
  `,
  neon: `
    outgoingLight+=mix(vec3(.016,.65,1.),vec3(.91,.018,.58),patches)*layer*.47*smoothstep(.6,.95,sparkle);
  `,
};
function shade(material, id, state) {
  const before = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + '/space-weather/' + id;
  const uniform = 'uniform vec3 orbitalClimate; varying vec3 terrainPoint; varying float deposit;\n';
  material.onBeforeCompile = function (shader, renderer) {
    before.call(this, shader, renderer);
    shader.uniforms.orbitalClimate = state;
    const mask = ['aurora', 'home', 'ocean'].includes(id);
    shader.vertexShader =
      uniform +
      (mask ? 'attribute float basin;\n' : '') +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        terrainPoint=position;
        deposit=${mask ? 'basin' : id === 'frost' ? 'dot(normalize(position),normal)' : '0.'};
        ${id === 'aurora' ? 'transformed+=normalize(position)*orbitalClimate.y*deposit;' : ''}
      `,
      );
    shader.fragmentShader =
      uniform +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float storm=orbitalClimate.x, layer=orbitalClimate.y, windTime=orbitalClimate.z;
      vec3 site=terrainPoint;
      float patches=.5+.5*sin(dot(site,vec3(2.71,-2.,1.))+sin(3.21*site.z))*cos(1.7*site.y-site.z);
      float sparkle=sin(dot(site,vec3(8.,4.,-5.))+windTime*.86)*cos(dot(site,vec3(3.,-9.,2.)));
      float lightness=clamp(dot(outgoingLight,vec3(.25,.57,.18)),.0,1.);
      ${weatherColors[id]}
      float shade=.5+.5*sin(site.x*.62+1.6*sin(.73*site.y)+site.z*.73+.28*windTime);
      outgoingLight*=1.-storm*(.06+.14*shade);
      #include <opaque_fragment>
    `,
      );
  };
}

// A pair of broken cloud belts, made of rounded, tangential lobes.
// The gaps leave the surface and landing star readable on approach.
function stormClouds(parent, id) {
  const colors = { home: 0x849bce, aurora: 0xc9e2ff, magma: 0x725876 };
  if (!colors[id]) return null;
  const rng = dice(811 + id.charCodeAt(1));
  const puff = new T.SphereGeometry(1, 12, 8);
  const mat = new T.MeshStandardMaterial({ roughness: 1, transparent: true, depthWrite: false, opacity: 0 });
  const clouds = new T.InstancedMesh(puff, mat, 18 * 9);
  const pose = new T.Object3D();
  const color = new T.Color(colors[id]);
  let cursor = 0;
  for (let i = 0; i < 18; i++) {
    const latitude = (i % 2 ? -1 : 1) * (0.33 + rng() * 0.52);
    const bearing = i * 2.39996;
    const radius = 12.19 + rng() * 0.51,
      size = 0.74 + rng() * 0.63;
    const slant = (rng() - 0.5) * 0.16;
    for (let j = 0; j < 9; j++) {
      const u = j < 5 ? (j - 2) * 0.49 : (j - 6.5) * 0.33;
      const h = (1 - 0.48 * Math.abs(u)) * size;
      const rise = j < 5 ? 0 : 0.32 + 0.39 * rng();
      pose.rotation.set(
        -latitude + u * slant + (rng() - 0.5) * 0.082,
        bearing + u * 0.183 * size,
        0.0,
        'YXZ',
      );
      pose.position.set(0, 0, radius + rise * h).applyQuaternion(pose.quaternion);
      pose.scale.set((1.01 + 0.36 * rng()) * h, (0.65 + 0.47 * rng()) * h, (0.62 + 0.43 * rng()) * h);
      pose.updateMatrix();
      clouds.setMatrixAt(cursor, pose.matrix);
      clouds.setColorAt(cursor++, color.clone().multiplyScalar(0.72 + 0.47 * rise + rng() * 0.14));
    }
  }
  clouds.renderOrder = 4;
  parent.add(clouds);
  return {
    tick(sky) {
      clouds.visible = sky.amount > 0.005;
      mat.opacity = sky.amount * (id === 'aurora' ? 0.81 : 0.92);
      clouds.rotation.y = sky.time * 0.053;
    },
    dispose() {
      clouds.removeFromParent();
      clouds.dispose();
      puff.dispose();
      mat.dispose();
    },
  };
}

export function orbitalWeather(id, body, { earth, sea, scenery, region, sample }) {
  const state = { value: new T.Vector3() };
  const ground = earth.geometry;
  const mesh = id === 'ocean' ? sea : earth;
  if (id === 'home') {
    ground.setAttribute('basin', new T.BufferAttribute(hollows(ground), 1));
  } else if (id === 'aurora' || id === 'ocean') {
    // The sea and land in the orbital mesh have identical indexing.
    const pos = ground.attributes.position;
    const data = new Float32Array(pos.count);
    const n = new T.Vector3();
    for (let i = 0; i < pos.count; i++) {
      const h = n.fromBufferAttribute(pos, i).length() - R;
      data[i] = id === 'aurora' ? driftHeight(n.normalize(), h) : h;
    }
    mesh.geometry.setAttribute('basin', new T.BufferAttribute(data, 1));
  }
  shade(mesh.material, id, state);
  const frost = [];
  if (id === 'aurora') {
    for (const obj of scenery.children) {
      // The baked trees and mountains normally share a material with other worlds.
      if (!obj.material.isMeshStandardMaterial || !obj.material.vertexColors) continue;
      obj.material = obj.material.clone();
      shade(obj.material, 'frost', state);
      frost.push(obj.material);
    }
  }
  const clouds = stormClouds(body, id);
  const drops = precipitation(body, false, true);
  drops.reset(id, region?.sample || sample);
  const layer = restingLayer(body, ground, id, true);
  return {
    update(sky, diameter) {
      if (!sky) return;
      state.value.set(sky.amount, sky.surface.depth, sky.time);
      clouds?.tick(sky);
      // Below this size the tiny falling particles would just shimmer.
      drops.tick(sky, 0, 0, 1 - smooth(62, 157, diameter));
      layer?.tick(sky, 0);
    },
    dispose() {
      for (const m of frost) m.dispose();
      clouds?.dispose();
      drops.dispose();
      layer?.dispose();
    },
  };
}

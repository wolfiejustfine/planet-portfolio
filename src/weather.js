import * as T from 'three';
import { powder } from './surface.js';
import { bake } from './shapes.js';

// The terrain, grass and baked scenery use the same local coordinates. Clouds
// drift across a continuous sphere even while the player rotates the world.
const breeze = { value: 0 },
  gustPower = { value: 1 },
  wet = { value: 0 },
  daylight = { value: 1 },
  evening = { value: 0 };
export function weatherTime(seconds, night, sunset, weather) {
  gustPower.value = 1 + (weather ? weather.amount * weather.climate.gust : 0);
  wet.value = weather?.id === 'home' ? Math.max(weather.amount, weather.surface.depth * 0.64) : 0;
  breeze.value = seconds;
  daylight.value = 1 - night;
  evening.value = sunset;
}

const bend = `
  vec3 upTree = normalize(treeRoot);
  float heightTree = max(0., dot(position-treeRoot,upTree));
  vec3 flowTree = vec3(1.,.34,-.53);
  flowTree -= upTree*dot(flowTree,upTree);
  float phaseTree = dot(treeRoot,vec3(1.63,.69,-.94)) - breeze*2.85;
  float gustTree = sin(phaseTree*.48+.47*sin(phaseTree*.33 + breeze*.42));
  float swayTree = .21 + .67*gustTree + .23*sin(phaseTree+.6);
  float flexTree = min(.235, .058*heightTree)*smoothstep(.08,1.58,heightTree);
  transformed += gustPower*flexTree*(flowTree*swayTree + cross(upTree,flowTree)*(.21*sin(.72*phaseTree+1.)));
`;
function wind(shader) {
  shader.uniforms.breeze = breeze;
  shader.uniforms.gustPower = gustPower;
  shader.vertexShader =
    'uniform float breeze, gustPower; attribute vec3 treeRoot;\n' +
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + bend);
}

export function landLight(material, swaying = false, frosting = false) {
  const compile = material.onBeforeCompile,
    key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + (swaying ? '/grove' : '/soil') + (frosting ? '/frost' : '');
  material.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer);
    if (swaying) wind(shader);
    if (frosting) {
      shader.uniforms.powder = powder;
      shader.vertexShader =
        'varying float upward;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          'upward=dot(normalize(position),normal);\n#include <project_vertex>',
        );
      shader.fragmentShader =
        'varying float upward;uniform float powder;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
         float frost=smoothstep(.88-.51*powder,1.-.20*powder,upward)*smoothstep(0.,.61,powder);
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.95,1.),.78*frost);
        `,
        );
    }
    Object.assign(shader.uniforms, { breeze, daylight, evening, wet, gustPower });
    shader.vertexShader =
      'varying vec3 landPoint;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        'landPoint=transformed;\n#include <project_vertex>',
      );
    shader.fragmentShader =
      'varying vec3 landPoint;uniform float breeze,daylight,evening,wet;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        vec3 pCloud = normalize(landPoint)*10. - vec3(.52,.18,-.28)*breeze;
        float mist = .48*sin(dot(pCloud,vec3(1.07,.59,-.41))+.63*sin(pCloud.y*1.35))
                   + .34*cos(dot(pCloud,vec3(.39,-1.34,.83))-.32)
                   + .22*sin(dot(pCloud,vec3(1.81,-.44,1.5))+.57)
                   + .11*cos(dot(pCloud,vec3(2.53,1.99,-.67)));
        float shade = daylight*smoothstep(-.22,.58,mist);
        outgoingLight *= mix(vec3(1.04,1.025,1.),vec3(.54,.65,.82),shade);
        float edgeLight=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        outgoingLight += vec3(1.,.46,.14)*edgeLight*(.055*daylight+.28*evening)*(1.-shade*.82);
        // Rain darkens the soil, with a cool skylight reflection at grazing angles.
        outgoingLight *= 1.-wet*.14;
        outgoingLight += vec3(.32,.54,.74)*edgeLight*wet*(.21+.34*daylight);
        #include <opaque_fragment>
      `,
      );
  };
  return material;
}

// The original materials also appear on HUD and orbit models. Give only
// ground-level batches their own shader, and deform the shadow pass identically.
export function lightBatches(root, trees = false, frosting = false) {
  if (trees) bake(root, true);
  for (const mesh of root.children) {
    const m = mesh.material;
    if (!m?.isMeshStandardMaterial || m.transparent) continue;
    const copy = m.clone();
    copy.onBeforeCompile = m.onBeforeCompile;
    mesh.material = landLight(copy, trees, frosting);
    if (trees) {
      mesh.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
      mesh.customDepthMaterial.onBeforeCompile = wind;
    }
  }
  return () => {
    for (const mesh of root.children) {
      if (mesh.material?.isMeshStandardMaterial && !mesh.material.transparent) mesh.material.dispose();
      mesh.customDepthMaterial?.dispose();
    }
  };
}

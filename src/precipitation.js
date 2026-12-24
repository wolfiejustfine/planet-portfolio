import * as T from 'three';
import { R } from './terrain.js';
import { powder } from './surface.js';
import { dice } from './paint.js';

// One reusable instanced mesh for every world. A particle starts or ends at
// a point on the actual terrain. Wind lies in that point's tangent plane.
// Shader kind, maximum particle count and cycles per second.
const fields = {
  home: [0, 6200, 1.05],
  aurora: [1, 4850, 0.18],
  amber: [2, 2000, 0.26],
  ocean: [3, 1870, 0.19],
  neon: [4, 1080, 0.58],
  fantasy: [5, 2830, 0.21],
  magma: [6, 3650, 0.3],
};

const common = `
uniform int kind;
uniform float time, power, walk, night, speed;
varying vec2 p;
varying vec4 style;
const int rain=0, snow=1, leaf=2, bubble=3, comet=4, petal=5, ash=6;
`;
const vertexShader =
  common +
  `
attribute vec4 landing, seed;
uniform float powder;
void main(){
  #ifdef FROM_SPACE
    float density=power;
  #else
    float density=power*mix(.17,1.,walk);
  #endif
  float opacity=(1.-smoothstep(density*.63,density,seed.w))*smoothstep(0.,.26,power);
  if(opacity<.001){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  vec3 up=normalize(landing.xyz);
  vec3 flow=vec3(1.,.34,-.53);
  flow-=up*dot(up,flow);
  vec3 across=cross(up,flow);
  float phase=fract(time*speed*(.81+.38*seed.z)+seed.x);
  float swirl=seed.y*45.+time*(1.55+seed.z);
  bool rising=kind==bubble || (kind==ash && seed.z>.39);
  bool ripple=kind==rain && phase>.76;
  bool tumbling=kind==leaf || kind==petal;
  float life=kind==rain ? min(phase/.76,1.) : phase;
  float level=rising ? life : 1.-life;
  float height=(3.9+1.7*seed.y)*mix(.44,1.,walk);
  float drift=kind==rain ? .19 : kind==comet ? -.71 : kind==leaf ? .8 : .39;
  vec3 travel=up - flow*drift;
  vec3 offset=travel*level*height;
  if(kind!=rain && kind!=comet){
    float breeze=(tumbling ? .56 : .33)*sin(3.14159*life);
    offset+=breeze*(flow*sin(swirl)+across*cos(swirl*.78));
    if(tumbling)offset+=breeze*up*.41*cos(swirl*1.41);
    if(kind==bubble)opacity*=mix(.78,1.,landing.w);
  }
  opacity*=smoothstep(0.,.07,phase)*(1.-smoothstep(.84,1.,phase));
  vec3 root=landing.xyz+up*.032+offset;
  if(kind==snow) root+=up*(.16*powder*(1.-level));
  vec4 eye=modelViewMatrix*vec4(root,1.);
  float depth=-eye.z;
  opacity*=smoothstep(1.,3.45,depth)*mix(.8,1.-.83*smoothstep(12.,22.,depth),walk);
  float scale=mix(1.63,1.,walk)*smoothstep(0.,3.3,depth);
  #ifdef FROM_SPACE
    scale*=kind==bubble?2.45:kind==snow?2.16:kind==rain?1.83:1.32;
  #endif
  float size=(.49+.51*seed.y)*scale;
  vec2 q=position.xy*2.;
  p=q;
  float turn=0.;
  float info=seed.z;
  if(ripple){
    float age=(phase-.76)/.24;
    float radius=(.032+.183*age)*size;
    vec3 right=normalize(cross(up,abs(up.y)<.98 ? vec3(0.,1.,0.) : vec3(1.,0.,0.)));
    eye.xyz+=mat3(modelViewMatrix)*(right*q.x+cross(up,right)*q.y)*radius;
    info=-1.-age;
    opacity*=mix(.58,1.,landing.w)*(1.-age*age)*walk;
  }else if(kind==rain || kind==comet){
    // Project the fall vector through the same perspective as its head.
    vec3 dir=mat3(modelViewMatrix)*travel;
    vec2 axis=dir.xy+eye.xy*(dir.z/max(.1,depth));
    float elongation=clamp(length(axis),.19,1.3);
    axis=normalize(axis+vec2(.0001));
    float width=kind==rain ? .018 : .132;
    float tail=kind==rain ? .23 : .57;
    eye.xy+=size*(width*q.x*vec2(axis.y,-axis.x)+tail*elongation*axis*(q.y+1.));
  }else{
    float radius=.079;
    if(kind==snow) {
      radius=.037+.069*seed.y;
      turn=swirl*.37;
    }else if(tumbling){
      radius=kind==leaf ? .146 : .134;
      turn=swirl*mix(-1.,1.,seed.x)+.64*sin(swirl);
      q.x*=.35+.65*abs(cos(swirl*1.3));
    }else if(kind==bubble){
      radius=.084+.115*seed.y;
    }else if(kind==ash){
      radius=rising ? .101 : .071;
      turn=swirl;
      if(!rising)q.x*=.56;
    }
    float c=cos(turn), s=sin(turn);
    eye.xy+=mat2(c,s,-s,c)*q*radius*size;
  }
  style=vec4(seed.x,seed.y,info,opacity);
  gl_Position=projectionMatrix*eye;
}
`;

const fragmentShader =
  common +
  `
float spot(float r,float soft){
  return 1.-smoothstep(1.-soft,1.,r);
}
void main(){
  float r=length(p);
  float alpha=style.w;
  vec3 color=vec3(1.);
  if(kind==rain) {
    color=mix(vec3(.76,.93,1.),vec3(.5,.8,1.),night);
    if(style.z<0.){
      float age=-1.-style.z;
      float ring=spot(abs(r-.78)/.19,.8);
      alpha*=ring+.34*spot(r,.9)*(1.-age);
    }else{
      float trail=(1.-p.y)*.5;
      alpha*=.76*spot(abs(p.x),.9)*pow(trail,.62)*smoothstep(-1.,-.84,p.y);
    }
  }else if(kind==snow){
    // Soft distant powder, with six branches visible on the near flakes.
    float a=atan(p.y,p.x+.00001);
    float arm=abs(sin(a*3.))*r;
    float flake=spot(arm/.24,.65)*spot(r,.34);
    float dust=spot(r/.78,.68);
    alpha*=min(1.,.42*spot(r,1.)+mix(dust,flake,smoothstep(.53,.86,style.y)));
    color=mix(vec3(.59,.85,1.),vec3(1.),spot(r,.72));
  }else if(kind==leaf || kind==petal){
    float x=abs(p.x);
    float tint=style.x;
    float margin;
    if(kind==leaf){
      // A pointed central lobe, two side lobes and a fine stem.
      float centre=1.-abs(p.y-.20)*1.31-x*2.35;
      float side=1.-abs(p.y-.35*x+.12)*3.2-abs(x-.39)*2.1;
      float base=1.-abs(p.y+.32+.26*x)*5.5-abs(x-.31)*2.62;
      margin=max(max(centre,side),base);
      margin=max(margin,min(.045-x,.91-abs(p.y)));
      color=mix(vec3(.97,.19,.025),vec3(1.,.81,.06),tint);
      color*=.81+.21*step(0.,p.x)+.16*p.y;
      color+=vec3(.38,.27,.11)*spot(x/.055,.67);
    }else{
      float fold=abs(p.x+.09*p.y);
      float outline=length(vec2((fold-.18)*1.59,p.y*1.14+.14));
      margin=1.-outline-.32*max(0.,1.-fold*5.)*smoothstep(.15,.55,p.y);
      color=mix(vec3(1.,.27,.57),vec3(1.,.94,.97),clamp(.42+.51*p.y+.45*tint,0.,1.));
      color+=vec3(.16,.3,.04)*spot(length(vec2(p.x*3.,p.y+.6))/.5,.8);
    }
    alpha*=smoothstep(-.075,.055,margin);
    color*=1.-night*.14;
  }else if(kind==bubble){
    vec3 pearl=.73+.27*cos(vec3(.3,2.1,4.2)+p.y*4.+p.x*2.+style.x*5.);
    float edge=pow(min(1.,r),4.);
    float sparkle=spot(length((p-vec2(-.33,.51))*vec2(4.6,6.6)),.42)
                +.86*spot(length(p-vec2(.31,-.65))*9.,.55);
    color=mix(pearl,vec3(1.),min(1.,sparkle+.52*edge));
    alpha*=spot(r,.13)*min(1.,.11+edge*1.28+sparkle);
  }else if(kind==comet){
    #ifdef SETTLED
      float spike=spot(pow(abs(p.x),.56)+pow(abs(p.y),.56),.62);
      float halo=spot(r,.98);
      color=mix(vec3(.05,.96,1.),vec3(.99,.16,.86),style.x);
      color=mix(color,vec3(1.),min(1.,spike*1.65));
      alpha*=min(1.,spike*2.7+.66*halo+.43*spot(abs(r-.62)/.12,.96));
    #else
    float tail=.5+.5*p.y;
    float x=abs(p.x);
    vec2 h=vec2(p.x,(p.y+.72)*4.);
    float star=spot(pow(abs(h.x),.63)+pow(abs(h.y),.63),.64);
    color=mix(vec3(.12,.99,1.),vec3(1.,.34,.98),style.x);
    color=mix(color,vec3(1.),min(1.,star*2.+.64*spot(x/.116,.6)));
    alpha*=min(1.,star*1.65+.43*spot(length(h),.87)
               +smoothstep(0.,.15,tail)*pow(1.-tail,1.43)*(1.3*spot(x/.28,.9)+.5*spot(x,.92)));
    #endif
  }else{
    if(style.z>.39){
      float spark=spot(length(vec2(p.x*4.,p.y*2.)),.75);
      alpha*=min(1.,spark+.67*spot(r,.99));
      color=vec3(1.,.27,.03)+spark*vec3(0.,.65,.21);
    }else{
      alpha*=.84*spot(abs(p.x)+abs(p.y),.38);
      color=mix(vec3(.26,.12,.19),vec3(.91,.67,.54),style.x);
    }
  }
  if(alpha<.006) discard;
  gl_FragColor=vec4(color,alpha);
}
`;

export function precipitation(parent, compact, fromSpace = false) {
  const capacity = fromSpace ? 1100 : Math.max(...Object.values(fields).map((field) => field[1]));
  const quad = new T.PlaneGeometry(1, 1);
  const geom = new T.InstancedBufferGeometry();
  geom.setIndex(quad.index);
  geom.setAttribute('position', quad.attributes.position);
  const landing = new T.InstancedBufferAttribute(new Float32Array(4 * capacity), 4);
  const seed = new T.InstancedBufferAttribute(new Float32Array(4 * capacity), 4);
  geom.setAttribute('landing', landing);
  geom.setAttribute('seed', seed);
  const uniforms = {
    powder: fromSpace ? { value: 0 } : powder,
    time: { value: 0 },
    kind: { value: 0 },
    power: { value: 0 },
    walk: { value: 0 },
    night: { value: 0 },
    speed: { value: 0 },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    defines: fromSpace ? { FROM_SPACE: 1 } : {},
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  });
  material.forceSinglePass = true;
  const mesh = new T.Mesh(geom, material);
  if (fromSpace) geom.boundingSphere = new T.Sphere(new T.Vector3(), 16);
  mesh.frustumCulled = fromSpace;
  mesh.visible = false;
  mesh.renderOrder = 6;
  parent.add(mesh);

  return {
    reset(id, floor) {
      const [kind, count, speed] = fields[id];
      uniforms.kind.value = kind;
      uniforms.speed.value = speed;
      const random = dice(571 + kind * 7919);
      const n = new T.Vector3();
      geom.instanceCount = fromSpace
        ? Math.min(capacity, Math.floor(count * 0.24))
        : Math.floor(count * (compact ? 0.69 : 1));
      for (let i = 0; i < geom.instanceCount; i++) {
        n.setFromSphericalCoords(1, Math.acos(2 * random() - 1), 2 * Math.PI * random());
        const h = floor(n);
        n.multiplyScalar(R + Math.max(0, h));
        landing.setXYZW(i, n.x, n.y, n.z, Number(h <= 0.01));
        seed.setXYZW(i, random(), random(), random(), random());
      }
      landing.needsUpdate = seed.needsUpdate = true;
    },
    tick(weather, dark, walk, orbit) {
      const power = (weather?.amount ?? 0) * (1 - orbit);
      mesh.visible = power > 0.003;
      if (!mesh.visible) return;
      uniforms.time.value = weather.time;
      uniforms.power.value = power;
      uniforms.night.value = dark;
      uniforms.walk.value = walk;
      if (fromSpace) uniforms.powder.value = weather.surface.depth;
    },
    dispose() {
      mesh.removeFromParent();
      geom.dispose();
      material.dispose();
    },
  };
}

// Reuse the falling silhouettes in a thin layer on the real terrain. Plants
// and rocks occlude it, and each patch has a different burial threshold.
export function restingLayer(parent, ground, id, fromSpace = false) {
  if (!['amber', 'fantasy', 'neon'].includes(id)) return null;
  const kind = fields[id][0];
  const random = dice(18093 + kind);
  const { position, normal } = ground.attributes,
    index = ground.index.array;
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3(),
    n = new T.Vector3();
  const anchors = [],
    slopes = [],
    seeds = [];
  const samples = fromSpace ? (id === 'neon' ? 950 : 3400) : id === 'neon' ? 1810 : 10600;
  function point(attr, j, u, v) {
    return a
      .fromBufferAttribute(attr, index[j])
      .multiplyScalar(1 - u)
      .addScaledVector(b.fromBufferAttribute(attr, index[j + 1]), u * (1 - v))
      .addScaledVector(c.fromBufferAttribute(attr, index[j + 2]), u * v);
  }
  for (let i = 0; i < samples; i++) {
    const j = Math.floor((random() * index.length) / 3) * 3;
    const u = Math.sqrt(random()),
      v = random();
    point(position, j, u, v);
    if (a.length() < R + 0.055 || Math.hypot(a.x, a.y, a.z - R) < 1.22) continue;
    n.copy(a).normalize();
    const x = a.x,
      y = a.y,
      z = a.z;
    point(normal, j, u, v).normalize();
    if (a.dot(n) < 0.81) continue;
    // Keep uniform surface density where the sphere's meridians meet.
    if (random() > Math.sqrt(1 - n.y * n.y)) continue;
    anchors.push(x, y, z);
    slopes.push(a.x, a.y, a.z);
    const patch = Math.sin(2.7 * x - 2 * y + z) * Math.cos(1.7 * y - z);
    seeds.push(random(), random(), random(), Math.min(0.96, Math.max(0, random() * 0.91 + 0.26 * patch)));
  }
  const geom = new T.InstancedBufferGeometry();
  const quad = new T.PlaneGeometry(1, 1);
  geom.setIndex(quad.index);
  geom.setAttribute('position', quad.attributes.position);
  geom.setAttribute('anchor', new T.InstancedBufferAttribute(new Float32Array(anchors), 3));
  geom.setAttribute('slope', new T.InstancedBufferAttribute(new Float32Array(slopes), 3));
  geom.setAttribute('seed', new T.InstancedBufferAttribute(new Float32Array(seeds), 4));
  geom.instanceCount = seeds.length / 4;
  const uniforms = { time: { value: 0 }, kind: { value: kind }, power: { value: 0 }, night: { value: 0 } };
  const mat = new T.ShaderMaterial({
    uniforms,
    defines: { SETTLED: 1, ...(fromSpace ? { FROM_SPACE: 1 } : {}) },
    transparent: true,
    depthWrite: false,
    fragmentShader,
    vertexShader:
      common +
      `
    attribute vec3 anchor,slope;
    attribute vec4 seed;
    void main(){
      float t=smoothstep(seed.w,seed.w+.14,power);
      if(t<.001){
        gl_Position=vec4(2.,2.,2.,1.);
        return;
      }
      vec3 up=normalize(slope);
      vec3 right=normalize(cross(up,abs(up.y)>.96?vec3(1.,0.,0.):vec3(0.,1.,0.)));
      float angle=seed.x*38.;
      float c=cos(angle),s=sin(angle);
      p=position.xy*2.;
      vec2 uv=mat2(c,s,-s,c)*p;
      float size=(.61+.56*seed.y)*(kind==comet?.245:.166);
      #ifdef FROM_SPACE
        size*=kind==comet?1.55:1.96;
      #endif
      vec3 loc=anchor+(right*uv.x+cross(up,right)*uv.y)*size;
      float lift=kind==comet?.043:.036+.073*seed.z+.016*p.x*p.x;
      vec4 eye=modelViewMatrix*vec4(loc+lift*up,1.);
      float pulse=kind==comet?.79+.21*sin(seed.y*78.+time*2.4):1.;
      #ifdef FROM_SPACE
        style=vec4(seed.xyz,t*pulse);
      #else
        style=vec4(seed.xyz,t*pulse*(1.-smoothstep(13.,24.,-eye.z)*.81));
      #endif
      gl_Position=projectionMatrix*eye;
    }
    `,
  });
  const mesh = new T.Mesh(geom, mat);
  if (fromSpace) geom.boundingSphere = new T.Sphere(new T.Vector3(), 14);
  mesh.frustumCulled = fromSpace;
  mesh.visible = false;
  mesh.renderOrder = 3;
  parent.add(mesh);
  return {
    tick(weather, night) {
      mesh.visible = weather.surface.depth > 0.005;
      uniforms.time.value = weather.time;
      uniforms.power.value = weather.surface.depth;
      uniforms.night.value = night;
    },
    dispose() {
      mat.dispose();
    },
  };
}

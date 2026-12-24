import * as T from 'three';
import { PI, tau, v, group, box, cyl, ball, star, hoop, bake, rod, north, front, special } from './shapes.js';
import { dice } from './paint.js';
import { wildMesh } from './wildmesh.js';
import { orbitalWeather } from './orbitalWeather.js';
import { model } from './buildings.js';
import { paintHouse } from './identity.js';

const { smoothstep: smooth } = T.MathUtils;
const leaves = {
  home: ['#73c82d', '#248f37', '#35b661'],
  amber: ['#e94d23', '#ffa430', '#f7791a'],
  aurora: ['#6cb6ff', '#927cff', '#9afaff'],
  neon: ['#ff5ad8', '#1df6ff', '#7358fd'],
  ocean: ['#02b67a', '#7fcb29', '#18de99'],
  fantasy: ['#ed56ce', '#ff8468', '#9d54f3'],
  magma: ['#752749', '#482d5d', '#db4a25'],
};
const northPole = v(0, 1, 0);
const glass = special(new T.MeshBasicMaterial({ color: '#fff99d' }));
const ice = special(new T.MeshStandardMaterial({ color: '#64eaff', emissive: '#307dce', roughness: 0.19 }));
const gem = special(new T.MeshStandardMaterial({ color: '#ffbb14', emissive: '#d74d04', roughness: 0.26 }));
const city = special(new T.MeshBasicMaterial({ color: '#5cffff' }));
const hot = special(new T.MeshBasicMaterial({ color: '#ff7823' }));
const taupe = '#42304c';

function surface(parent, n, r) {
  const g = group(parent);
  g.position.copy(n).multiplyScalar(r);
  let forward = front.clone().addScaledVector(n, -n.z);
  if (forward.lengthSq() < 0.0001) forward = north.clone().negate();
  forward.normalize();
  g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(v().crossVectors(n, forward), n, forward));
  return g;
}
function landmark(g, id, hero) {
  const frozen = id === 'aurora',
    amber = id === 'amber';
  const roof = frozen ? '#4b80cc' : amber ? '#e35221' : '#de3757';
  const wall = frozen ? '#e0e9fb' : '#ffdfaa';
  cyl(g, '#765584', 0, 0, 0, 1.48, 1.22, 0.42);
  cyl(g, '#ffb255', 0, 0.21, 0, 1.45, 1.5, 0.14);
  cyl(g, wall, 0, 0.79, 0, 1.06, 1.16, 1.27, 24);
  for (let i = 0; i < 8; i++) {
    const pane = group(g);
    pane.rotation.y = (i * PI) / 4;
    box(pane, '#994146', 0, 0.78, 1.08, 0.51, 0.89, 0.17, 0.08);
    box(pane, glass, 0, 0.78, 1.145, 0.4, 0.77, 0.13, 0.06);
    box(pane, roof, 0, 0.78, 1.22, 0.045, 0.78, 0.03);
  }
  cyl(g, '#645299', 0, 1.49, 0, 1.26, 1.29, 0.21, 32);
  ball(g, roof, 0, 1.51, 0, 1.23, 0.99, 1.23, 24);
  for (let i = 0; i < 6; i++) {
    const rib = hoop(g, '#ffc251', 0, 1.5, 0, 1.224, 0.022, 20, PI);
    rib.scale.y = 0.81;
    rib.rotation.y = (i * PI) / 6;
  }
  if (frozen && hero) {
    // Gimballed brass telescope pointing off the silhouette.
    const barrel = group(g, 0, 2.01, 0.31);
    barrel.rotation.z = -1.05;
    cyl(barrel, '#203568', 0, 1.32, 0, 0.33, 0.29, 2.68);
    for (const y of [0.65, 1.36, 2.56]) cyl(barrel, '#ffb94b', 0, y, 0, 0.39, 0.39, 0.18);
    cyl(barrel, '#61edfe', 0, 2.67, 0, 0.29, 0.29, 0.05);
  } else if (hero) {
    cyl(g, '#ffc36d', 0, 2.8, 0, 0.045, 0.059, 1.1, 10);
    ball(g, '#ffd66c', 0, 3.38, 0, 0.16);
    for (let i = 0; i < 4; i++) {
      const blade = group(g, 0, 3.38, 0);
      blade.rotation.z = (i * PI) / 2 + 0.24;
      ball(blade, '#ffbf35', 0, 0.42, 0, 0.18, 0.36, 0.065);
    }
  } else ball(g, glass, 0, 2.54, 0, 0.17);
}
function volcano(g, rand) {
  cyl(g, '#51334e', 0, 1.15, 0, 1.04, 2.14, 2.52, 12);
  cyl(g, '#a0353d', 0, 2.17, 0, 0.92, 1.37, 0.72, 12);
  cyl(g, hot, 0, 2.57, 0, 0.77, 0.91, 0.08, 16);
  hoop(g, glass, 0, 2.61, 0, 0.79, 0.07).rotation.x = PI / 2;
  for (let j = 0; j < 7; j++) {
    const vent = group(g);
    vent.rotation.y = (tau * j) / 7;
    rod(vent, hot, [0, 2.59, 0.91], [0.24, 2.08, 1.4], 0.092);
    rod(vent, hot, [0.24, 2.08, 1.4], [-0.16, 1.32, 1.66], 0.078);
    ball(vent, glass, 0, 3 + rand(), rand(), 0.075, 0.15, 0.075, 7);
  }
}
function tower(g, h, neon) {
  const color = neon ? '#382f80' : '#fff4d8';
  cyl(g, color, 0, h * 0.5, 0, 0.54, 0.83, h, neon ? 6 : 20);
  for (let j = 1; j < 5; j++)
    cyl(
      g,
      neon ? (j % 2 ? city : '#fc36a4') : '#eb4340',
      0,
      (h * j) / 5,
      0,
      0.84 - 0.055 * j,
      0.84 - 0.055 * j,
      neon ? 0.09 : 0.32,
    );
  cyl(g, '#2d4268', 0, h, 0, 0.94, 0.72, 0.23);
  cyl(g, neon ? city : glass, 0, h + 0.37, 0, 0.6, 0.6, 0.68);
  cyl(g, neon ? '#bf45ff' : '#ff4537', 0, h + 1.04, 0, 0.05, 0.97, 0.86);
  ball(g, glass, 0, h + 1.5, 0, 0.16);
}
function sprout(g, id, rand) {
  const c = leaves[id][Math.floor(rand() * 3)];
  if (id === 'aurora' || id === 'magma' || id === 'neon') {
    if (id === 'aurora' && rand() < 0.48) {
      for (let j = 0; j < 3; j++) {
        cyl(g, '#2b8a9c', 0, 0.6 + j * 0.51, 0, 0.08, 0.73 - j * 0.1, 1.19, 10);
        cyl(g, '#d7faff', 0, 0.82 + j * 0.51, 0, 0.01, 0.57 - j * 0.09, 0.95, 10);
      }
    } else {
      const k = id === 'aurora' && rand() < 0.38 ? ice : c;
      const crystal = group(g);
      crystal.rotation.z = rand() * 0.66 - 0.33;
      cyl(crystal, k, 0, 0.52, 0, 0.41, 0.51, 1.44, 5);
      cyl(crystal, k, 0, 1.55, 0, 0.01, 0.41, 0.66, 5);
      if (id === 'neon') cyl(crystal, city, 0, 1.15, 0, 0.39, 0.39, 0.13, 5);
    }
  } else if (id === 'fantasy') {
    cyl(g, '#ffe7c9', 0, 0.6, 0, 0.27, 0.39, 1.5, 10);
    ball(g, '#ffdb93', 0, 1.17, 0, 0.95, 0.18, 0.95, 12);
    ball(g, c, 0, 1.38, 0, 1, 0.61, 1, 14);
    for (let i = 0; i < 6; i++)
      ball(g, glass, 0.72 * Math.cos(i), 1.81, 0.72 * Math.sin(i), 0.124, 0.054, 0.124, 7);
  } else if (id === 'ocean') {
    cyl(g, '#a56b36', 0, 0.94, 0, 0.08, 0.18, 2, 8);
    for (let i = 0; i < 6; i++) {
      const leaf = group(g, 0, 1.86, 0);
      leaf.rotation.y = (i * PI) / 3;
      ball(leaf, c, 0, 0.05, 0.56, 0.27, 0.13, 0.79, 7).rotation.x = 0.23;
    }
  } else {
    cyl(g, '#81402a', 0, 0.58, 0, 0.12, 0.19, 1.34, 8);
    ball(g, c, 0, 1.36, 0, 0.76, 0.96, 0.78, 11);
    ball(g, c, 0.39, 1.21, 0.2, 0.55, 0.72, 0.52, 9);
    ball(g, c, -0.49, 1.19, 0.04, 0.5, 0.65, 0.49, 9);
  }
}

// Organic continents on a closed sphere. Heights, shoreline colour, footings
// and vertex contact shadows all use the same local coordinates.
function terrain(theme, details, rand) {
  const { id, land, sea } = theme;
  const ocean = id === 'ocean',
    fire = id === 'magma',
    winter = id === 'aurora';
  const marks = [];
  function level({ x, y, z }) {
    const value =
      Math.sin(6 * x + 2 * z + Math.sin(y * 8)) * 0.44 +
      Math.sin(7 * y - 3 * x + z * 2) * 0.34 +
      Math.cos(7 * z + x * 6 + y * 4) * 0.31 +
      Math.sin(17 * x + 12 * y) * Math.sin(z * 12) * 0.115;
    return (
      (fire ? Math.abs(value) - 0.13 : value + (ocean ? -0.12 : 0.37)) * (1 - smooth(z, 0.81, 0.97)) +
      0.46 * smooth(z, 0.81, 0.97)
    );
  }
  const altitude = (a) => 9.94 + Math.max(0, Math.min(1, a * 2.7)) * 0.27 + Math.max(0, a - 0.1) * 0.39;
  const at = (n) => altitude(level(n));
  const pad = surface(details, front, 10.43);
  cyl(pad, '#ac5d33', 0, 0.05, 0, 1.8, 1.93, 0.32, 48);
  cyl(pad, '#ffe0a2', 0, 0.26, 0, 1.83, 1.78, 0.16, 48);
  cyl(pad, '#354589', 0, 0.37, 0, 1.45, 1.45, 0.09, 48);
  star(pad, '#ffb21f', 0, 0.5, 0, 1.2).rotation.x = -PI / 2;
  star(pad, glass, 0, 0.62, 0, 1.08).rotation.x = -PI / 2;
  const stars = [];
  const towns = [
    [0.15, 0.812],
    [-0.62, 0.24],
    [0.6, 0.145],
    [-0.31, -0.5],
    [0.48, -0.56],
    [-0.48, 0.67],
  ];
  const houseDirs = towns.map(([x, y]) => v(x, y, Math.sqrt(1 - x * x - y * y)));
  for (const [i, n] of houseDirs.entries()) {
    if (id === 'home' && !theme.levels[i]) continue;
    const house = surface(details, n, at(n) - 0.06);
    const hero = i === 0;
    marks.push([n, 0.235]);
    house.scale.setScalar((hero ? 1.26 : i === 5 ? 0.59 : 0.77) * (1 + 0.09 * (theme.levels[i] - 1)));
    if (id === 'home') {
      // Reuse earned architecture and the owner's roof on the flight model.
      // Keep the baked models separate from the terrain batch.
      const plinth = surface(details.parent, n, at(n));
      const building = model(i, theme.levels[i]).root;
      if (!i) paintHouse(building)(theme);
      plinth.add(building);
      plinth.scale.setScalar(i === 0 ? 0.91 : 0.64);
      cyl(house, '#d49157', 0, -0.045, 0, 1.58, 1.69, 0.2, 24);
    } else if (fire && hero) volcano(house, rand);
    else if (id === 'neon' || (ocean && hero)) tower(house, hero ? 4 : 1.55 + rand(), !ocean);
    else if (id === 'fantasy' && hero) {
      house.scale.setScalar(2.07);
      sprout(house, id, rand);
    } else landmark(house, id, hero);
    const points = [];
    for (let j = 0; j <= 18; j++) {
      const t = j / 18,
        p = front.clone().lerp(n, t);
      p.x += 0.052 * Math.sin(t * tau) * n.y;
      p.y -= 0.052 * Math.sin(t * tau) * n.x;
      p.normalize();
      points.push(p.multiplyScalar(at(p) - 0.16));
      if (j === 8 || j === 14) {
        const lamp = points[j].clone().add(v(n.y, -n.x, 0).normalize().multiplyScalar(0.5));
        lamp.setLength(at(lamp.clone().normalize()) + 0.15);
        ball(details, glass, ...lamp.toArray(), 0.099, 0.099, 0.099, 8);
        stars.push(lamp);
      }
    }
    const road = new T.CatmullRomCurve3(points);
    details.add(
      new T.Mesh(
        new T.TubeGeometry(road, 22, 0.343, 7),
        new T.MeshStandardMaterial({ color: id === 'neon' ? '#53e4ff' : '#ffc486' }),
      ),
    );
  }
  const seed = Math.floor(rand() * 87);
  for (let i = 0; i < (winter ? 508 : 364); i++) {
    const z = rand() * 2 - 1,
      r = Math.sqrt(1 - z * z),
      a = tau * rand(),
      n = v(r * Math.cos(a), r * Math.sin(a), z);
    if (z > 0.956 || level(n) < 0.093 || houseDirs.some((p) => n.distanceToSquared(p) < 0.041)) continue;
    if (
      z > 0.51 &&
      houseDirs.some((p) => Math.abs(p.x * n.y - p.y * n.x) < 0.057 && p.x * n.x + p.y * n.y > 0)
    )
      continue;
    const size = (0.31 + rand() * 0.73) * (n.z > 0.56 ? 0.91 : 1);
    const g = surface(details, n, at(n) - 0.09);
    g.rotateY(rand() * tau);
    g.scale.setScalar(size);
    sprout(g, id, rand);
    marks.push([n, 0.117 * size]);
  }
  // The reverse hemisphere is inhabited too. It is revealed during a flyby.
  for (let i = 0; i < 8; i++) {
    const n = v(Math.cos(i * 2.4), Math.sin(i * 2.4), -0.4 - i * 0.19).normalize();
    const g = surface(details, n, at(n) - 0.1);
    g.scale.setScalar(0.68 + rand() * 0.38);
    if (fire) volcano(g, rand);
    else if (ocean || id === 'neon') tower(g, 2 + rand(), !ocean);
    else landmark(g, id, i === 0);
    marks.push([n, 0.22]);
  }
  const geo = new T.SphereGeometry(10, 144, 90),
    a = geo.attributes.position;
  const landC = new T.Color(land),
    seaC = new T.Color(sea);
  const shore = new T.Color(fire ? '#ffcd42' : winter ? '#dcfaff' : ocean ? '#ffe397' : '#ffd192');
  const color = new T.Color(),
    cols = [],
    p = v();
  for (let i = 0; i < a.count; i++) {
    p.fromBufferAttribute(a, i).normalize();
    const t = level(p);
    color
      .copy(seaC)
      .multiplyScalar(0.39 + 0.61 * smooth(t, -0.6, 0))
      .lerp(shore, smooth(t, -0.079, 0.033))
      .lerp(landC, smooth(t, 0.028, 0.113));
    let shade =
      0.91 + 0.105 * Math.cos(p.x * 19 + p.y * 7) * Math.sin(p.z * 18) + 0.05 * Math.cos(p.y * 47 + seed);
    for (const [n, r] of marks) {
      const d = p.distanceToSquared(n);
      if (d < r * r) shade *= 0.45 + 0.55 * smooth(d, 0, r * r);
    }
    color.multiplyScalar(shade);
    cols.push(color.r, color.g, color.b);
    p.multiplyScalar(altitude(t));
    a.setXYZ(i, p.x, p.y, p.z);
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  const globe = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.74 }));
  // Wet ground belongs to this world alone. Keep it out of the building batch.
  bake(details);
  details.add(globe);
  return { stars, earth: globe, sample: (n) => at(n) - 10 };
}

// Translucent folded curtain with filaments, placed around the polar cap.
function aurora(parent) {
  const geom = new T.PlaneGeometry(1, 1, 112, 1);
  const material = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 } },
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      uniform float clock; varying vec2 uv0;
      void main(){
        uv0=uv;
        float a=uv.x*6.283185;
        float wave=sin(a*4.+clock*.56);
        float r=8.9+sin(a*3.+clock*.7)*1.12+uv.y*1.6;
        float height=9.42+wave*1.22+sin(a*2.-clock*.6)+uv.y*(4.4+wave);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(r*cos(a),height,r*sin(a),1.);
      }`,
    fragmentShader: `
      varying vec2 uv0; uniform float clock;
      void main(){
        float x=uv0.x*6.283185;float y=uv0.y;
        float light=(.67+.12*sin(78.*x+clock)+.09*sin(57.*x+clock*1.3)+.19*sin(14.*x+clock*.6));
        vec3 c=mix(vec3(.12,1.,.73),vec3(.39,.28,1.),smoothstep(.19,.89,y));
        gl_FragColor=vec4(c,light*smoothstep(0.,.16,y)*pow(1.-y,1.55));
      }`,
  });
  const sky = new T.Mesh(geom, material);
  sky.frustumCulled = false;
  sky.renderOrder = 3;
  parent.add(sky);
  return (t) => (material.uniforms.clock.value = t);
}
function rimLight(parent, theme) {
  const mat = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    uniforms: { tone: { value: new T.Color(theme.tint) } },
    vertexShader: `
      varying float glow;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        glow=pow(1.-abs(dot(normalize(normalMatrix*normal),normalize(p.xyz))),2.9);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying float glow;uniform vec3 tone;
      void main(){gl_FragColor=vec4(tone,glow*.84);}
    `,
  });
  parent.add(new T.Mesh(new T.SphereGeometry(10.73, 78, 50), mat));
}
export function makeGlobe(w, halo) {
  const root = group(null),
    body = group(root),
    terrainGroup = group(body);
  const rand = dice(78538 + w.id.charCodeAt(1) * 23);
  root.position.copy(w.center);
  root.scale.setScalar(w.r / 10);
  const facing = w.center.clone().normalize().negate();
  root.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(facing, v(), northPole));
  // Offset the meridian so the star and the skyline are both visible.
  body.rotation.order = 'YXZ';
  body.rotation.x = 0.12;
  const wild = w.wild ? wildMesh(w.id, w.palette) : null;
  if (wild) body.add(wild.root);
  const cityModel = wild ? null : terrain(w, terrainGroup, rand);
  const lights = cityModel?.stars || [];
  const climate = orbitalWeather(w.id, body, wild || cityModel);
  const lamps = new T.SpriteMaterial({
    map: halo,
    color: '#ffb342',
    opacity: 0.43,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  for (const p of lights) {
    const glow = new T.Sprite(lamps);
    glow.position.copy(p);
    glow.scale.setScalar(0.82);
    body.add(glow);
  }
  rimLight(root, w);
  const air = new T.Sprite(
    new T.SpriteMaterial({
      map: halo,
      color: w.tint,
      transparent: true,
      depthWrite: false,
      opacity: 0.32,
      blending: T.AdditiveBlending,
    }),
  );
  air.scale.setScalar(38);
  root.add(air);
  const band = group(root),
    weather = group(root),
    satellite = group(root);
  let wave;
  if (w.id === 'amber' || w.id === 'neon') {
    const gold = w.id === 'amber';
    band.rotation.order = 'ZXY';
    band.rotation.z = gold ? 0.29 : -0.6;
    band.rotation.x = gold ? 1.26 : 1.04;
    const orbit = group(band);
    for (let i = 0; i < 190; i++) {
      const a = (i / 190) * tau,
        d = 14.75 + rand() * 1.25,
        size = 0.076 + rand() ** 3 * 0.47;
      const tint = gold ? (i % 4 ? gem : '#ffda56') : i % 4 ? '#ee53fb' : city;
      ball(orbit, tint, d * Math.cos(a), d * Math.sin(a), rand() - 0.5, size, size * 0.94, size * 0.89, 8);
    }
    hoop(orbit, gold ? '#ffbd42' : city, 0, 0, 0, 14.54, 0.052, 128);
    hoop(orbit, gold ? glass : '#fc79e7', 0, 0, 0, 15.78, 0.036, 128);
    bake(orbit);
  }
  if (w.id === 'aurora') wave = aurora(root);
  if (['home', 'amber', 'ocean', 'fantasy'].includes(w.id)) {
    for (let i = 0; i < 12; i++) {
      const g = group(weather);
      g.rotation.y = (i * tau) / 12;
      const puff = group(g, 0, rand() * 12 - 5, 11.42);
      const tint = w.id === 'fantasy' ? '#ffcffb' : '#fffbef';
      for (let j = -2; j < 3; j++)
        ball(puff, tint, 0.58 * j, 0, 0, 0.75, 0.22 + rand() * 0.45 * (1 - Math.abs(j) * 0.34), 0.6, 10);
      puff.scale.setScalar(0.42 + rand() * 0.7);
    }
    bake(weather);
  }
  const moon = w.id === 'aurora' || w.id === 'fantasy' || w.id === 'ocean';
  if (moon) {
    ball(satellite, w.id === 'aurora' ? '#fff5ff' : w.tint, 0, 0, 0, 1.13, 1.13, 1.13, 24);
    for (let i = 0; i < 8; i++) {
      const p = v(rand() - 0.5, rand() - 0.5, rand())
        .normalize()
        .multiplyScalar(1.05);
      ball(satellite, '#bdaede', ...p.toArray(), 0.174, 0.178, 0.166, 9);
    }
    bake(satellite);
  }
  const inv = new T.Quaternion().copy(root.quaternion).invert();
  return {
    root,
    body,
    dispose() {
      climate.dispose();
      cityModel?.earth.material.dispose();
      if (wild) {
        wild.root.removeFromParent();
        wild.dispose();
      }
      root.traverse((obj) => {
        if (obj.isMesh) obj.geometry.dispose();
      });
      air.material.dispose();
      lamps.dispose();
      for (const obj of root.children) if (obj.material?.isShaderMaterial) obj.material.dispose();
    },
    animate(t, lens, sky, diameter) {
      wild?.tick(t, sky?.amount);
      climate.update(sky, diameter);
      body.rotation.y = 0.048 * Math.sin(t * 0.27) + 0.015 * t - 0.1;
      if (band.children.length) band.children[0].rotation.z = t * 0.127;
      weather.rotation.y = 0.029 * t;
      wave?.(t);
      satellite.position.set(
        13.5 * Math.cos(t * 0.17 + 0.31),
        8 + 1.6 * Math.cos(t * 0.2),
        12 * Math.sin(t * 0.17 + 0.31),
      );
      air.position
        .copy(root.position)
        .sub(lens.position)
        .normalize()
        .applyQuaternion(inv)
        .multiplyScalar(2.6);
    },
  };
}

// From the ground the orbital band can be seen edge-on over the horizon.
export function landscapeSky(parent, id) {
  const sky = group(parent);
  const wave = id === 'aurora' ? aurora(sky) : null;
  if (id === 'amber' || id === 'neon') {
    const gold = id === 'amber',
      rand = dice(42);
    sky.rotation.order = 'ZXY';
    sky.rotation.z = gold ? 0.29 : -0.6;
    sky.rotation.x = gold ? 1.26 : 1.04;
    const ring = group(sky);
    for (let i = 0; i < 164; i++) {
      const a = (i / 164) * tau,
        r = 14.75 + rand() * 1.25,
        b = 0.053 + rand() ** 3 * 0.25;
      ball(
        ring,
        gold ? gem : i % 4 ? '#ec6aff' : city,
        r * Math.cos(a),
        r * Math.sin(a),
        rand() - 0.5,
        b,
        b * 0.89,
        b * 0.92,
        7,
      );
    }
    hoop(ring, gold ? '#ffcd54' : city, 0, 0, 0, 14.54, 0.035, 112);
    hoop(ring, gold ? glass : '#fc79e7', 0, 0, 0, 15.78, 0.023, 112);
    bake(ring);
    for (const obj of ring.children) obj.castShadow = false;
  }
  return {
    tick(t) {
      wave?.(t);
      if (!wave && sky.children.length) sky.children[0].rotation.z = t * 0.069;
    },
    dispose() {
      sky.removeFromParent();
      sky.traverse((o) => {
        o.geometry?.dispose();
        if (o.material?.isShaderMaterial) o.material.dispose();
      });
    },
  };
}

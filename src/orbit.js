import * as T from 'three';
import { PI, tau, v, group } from './shapes.js';
import { dice, paint } from './paint.js';
import { descent } from './descent.js';
import { makeGlobe } from './globes.js';
import nebula from './nebula.png';

export function approachHeight(aspect) {
  return 24 + 14 * (1 - T.MathUtils.smoothstep(aspect, 0.48, 1.3));
}

// An infinitely distant panorama, independent of translation. Blend the two
// ends over a narrow longitude, and fade to navy near either pole.
function backdrop(scene) {
  const texture = new T.TextureLoader().load(nebula);
  texture.wrapS = T.RepeatWrapping;
  const dome = new T.Mesh(
    new T.SphereGeometry(1020, 48, 28),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { sky: { value: texture } },
      vertexShader: `
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
      fragmentShader: `
      varying vec3 ray;uniform sampler2D sky;
      void main(){
        vec3 n=normalize(ray);
        float x=fract(0.489+atan(n.x,-n.z)*0.15915494);
        float y=.541+asin(n.y)*.31831;
        vec3 a=texture2D(sky,vec2(.055+.89*x,y)).rgb;
        if(x<.06)a=mix(texture2D(sky,vec2(.945+.89*x,y)).rgb,a,smoothstep(0.,.06,x));
        a=mix(a,vec3(.01,.041,.14),smoothstep(.885,.99,abs(n.y)));
        gl_FragColor=vec4(a*.83,1.);
      }
    `,
    }),
  );
  dome.renderOrder = -10;
  scene.add(dome);
  const rand = dice(10983);
  const specks = [];
  for (let i = 0; i < 3200; i++) {
    const a = rand() * tau,
      z = rand() * 2 - 1,
      d = Math.sqrt(1 - z * z);
    specks.push(960 * d * Math.cos(a), 960 * z, 960 * d * Math.sin(a));
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(specks, 3));
  dome.add(
    new T.Points(
      geo,
      new T.PointsMaterial({
        color: '#bfe8ff',
        size: 1.55,
        sizeAttenuation: false,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      }),
    ),
  );
  const twinkle = paint(96, 96, (c) => {
    c.translate(48, 48);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 48);
    g.addColorStop(0, '#ccffff');
    g.addColorStop(0.15, '#52dfff96');
    g.addColorStop(1, '#0d56f600');
    c.fillStyle = g;
    c.fillRect(-48, -48, 96, 96);
    c.beginPath();
    c.moveTo(0, -37);
    for (let i = 0; i < 4; i++) {
      c.quadraticCurveTo(2, -2, 37, 0);
      c.rotate(PI / 2);
    }
    c.fillStyle = '#fffeec';
    c.fill();
  });
  const glints = [];
  for (let i = 0; i < 115; i++) {
    const a = rand() * tau,
      e = rand() * 1.34 - 0.67;
    const flare = new T.Sprite(
      new T.SpriteMaterial({
        map: twinkle,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    flare.position.set(Math.sin(a), e, -Math.cos(a)).normalize().multiplyScalar(815);
    flare.scale.setScalar(8 + rand() ** 2 * 24);
    dome.add(flare);
    glints.push(flare);
  }
  // Wisps and travelling pulses live on the sky sphere, far behind all
  // possible positions of the rocket. They never imply a selectable route.
  const signals = [];
  for (let j = 0; j < 4; j++) {
    const set = group(dome);
    set.rotation.y = (j * PI) / 2;
    const paths = [
      [
        [-0.61, 0.5],
        [-0.35, 0.336],
        [-0.205, 0.333],
        [-0.079, 0.282],
        [0.093, 0.335],
        [0.187, 0.322],
        [0.38, 0.49],
      ],
      [
        [-0.079, 0.282],
        [-0.03, 0.22],
        [0.061, 0.188],
        [0.104, 0.126],
      ],
      [
        [-0.35, 0.336],
        [-0.246, 0.427],
        [-0.18, 0.63],
      ],
    ];
    for (const points of paths) {
      const curve = new T.CatmullRomCurve3(
        points.map(([x, y]) => v(x, y, -1).normalize().multiplyScalar(790)),
      );
      const wire = new T.Mesh(
        new T.TubeGeometry(curve, 64, 0.61, 4),
        new T.MeshBasicMaterial({
          color: '#5ad3ff',
          opacity: 0.28,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      );
      set.add(wire);
      const pulse = new T.Sprite(
        new T.SpriteMaterial({ map: twinkle, blending: T.AdditiveBlending, depthWrite: false }),
      );
      pulse.scale.setScalar(21);
      set.add(pulse);
      signals.push({ pulse, curve, offset: rand() });
    }
  }
  return (pos, time) => {
    dome.position.copy(pos);
    for (const [i, sprite] of glints.entries())
      sprite.material.opacity = 0.55 + 0.38 * Math.cos(1.73 * time + i);
    for (const { pulse, curve, offset } of signals) {
      const f = (time * 0.093 + offset) % 1;
      curve.getPoint(f, pulse.position);
      pulse.material.opacity = Math.min(1, f * 12, (1 - f) * 12);
    }
  };
}

function asteroids(scene) {
  const rand = dice(577);
  const cluster = group(scene);
  const stone = new T.DodecahedronGeometry(1, 0);
  const mat = new T.MeshStandardMaterial({ color: '#9384c6', flatShading: true });
  const field = new T.InstancedMesh(stone, mat, 316);
  field.frustumCulled = false;
  cluster.add(field);
  const chip = new T.Object3D();
  const objects = Array.from({ length: field.count }, (_, i) => {
    const a = (i / field.count) * 5 * tau + rand() * 0.41;
    const r = 39 + rand() * 99;
    const p = v(Math.cos(a) * r, Math.sin(a * 4 + 1) * 29 + rand() * 12 - 6, Math.sin(a) * r);
    const start = [
      [-7.6, 2.38, -9],
      [6.68, -3.3, -8],
      [6.5, -2.8, -9],
      [-6.3, 1.58, -10],
    ];
    if (start[i]) p.fromArray(start[i]);
    return { p, size: i < 2 ? 0.55 : i < 4 ? 0.19 : 0.05 + rand() ** 3 * 0.76, phase: rand() * tau };
  });
  return (time, pos) => {
    for (const [i, { p, size, phase }] of objects.entries()) {
      chip.position.copy(p);
      chip.position.y += Math.sin(time * 0.25 + phase) * 0.55;
      const d = chip.position.distanceTo(pos);
      const k = size * T.MathUtils.smoothstep(d, 2.5, 8);
      chip.scale.set(k * 1.14, k * 0.71, k);
      chip.rotation.set(phase + time * 0.13, phase - time * 0.22, phase * 0.6);
      chip.updateMatrix();
      field.setMatrixAt(i, chip.matrix);
    }
    field.instanceMatrix.needsUpdate = true;
  };
}

// A trailing camera shares the actual ship, coordinates and steering model
// with the cockpit. Particles are released into world space at the nozzle.
function chase(scene, makeShip, halo) {
  const rig = group(scene),
    body = group(rig),
    { ship, fire } = makeShip(body);
  ship.position.y = -1.52;
  body.rotation.x = -PI / 2;
  for (const [i, tongue] of fire.children.entries())
    tongue.material.color.set(['#0baffa', '#5df4ff', '#fffde8', '#51eaff'][i]);
  const flame = new T.Sprite(
    new T.SpriteMaterial({ map: halo, color: '#4fcbff', blending: T.AdditiveBlending, depthWrite: false }),
  );
  flame.position.y = -0.7;
  flame.scale.set(1.7, 2.4, 1);
  fire.add(flame);
  const count = 178,
    rand = dice(9863),
    points = new T.BufferGeometry();
  const vertices = new T.BufferAttribute(new Float32Array(count * 3), 3);
  const color = new T.BufferAttribute(new Float32Array(count * 4), 4);
  points.setAttribute('position', vertices);
  points.setAttribute('color', color);
  const dust = new T.Points(
    points,
    new T.PointsMaterial({
      transparent: true,
      vertexColors: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      map: halo,
      size: 0.115,
    }),
  );
  dust.frustumCulled = false;
  scene.add(dust);
  const motes = Array.from({ length: count }, () => ({ age: 2, p: v(), vel: v() }));
  let last = -1;
  return (s, lens, aspect) => {
    rig.visible = dust.visible = !!s.external;
    if (!s.external) {
      last = -1;
      return;
    }
    const wide = T.MathUtils.smoothstep(aspect, 0.6, 1.3);
    const boost = Math.min(1, Math.abs(s.speed) / 30);
    rig.position.copy(s.pos);
    rig.quaternion.copy(lens.quaternion);
    rig.rotateZ(-0.64 + s.bank * 0.42);
    rig.scale.set(0.54, 0.54, 0.73).multiplyScalar(1 + 0.36 * (1 - wide));
    fire.scale.y = (0.82 + boost * 0.75) * (1 + 0.08 * Math.sin(53 * s.time));
    lens.translateX(1.78 + 0.62 * wide);
    lens.translateY(1.58);
    lens.translateZ(7.93);
    const dt = last < 0 ? 0 : s.time - last;
    for (const [i, m] of motes.entries()) {
      m.age += dt * 1.52;
      if (last < 0 || m.age > 1) {
        m.age = last < 0 ? rand() : rand() * 0.035;
        m.vel.set(rand() - 0.5, rand() - 0.5, 3.8 + rand() * 2.9).applyQuaternion(rig.quaternion);
        m.p
          .set((rand() - 0.5) * 0.24, (rand() - 0.5) * 0.24, 1.1 * (1 + 0.36 * (1 - wide)))
          .applyQuaternion(rig.quaternion)
          .add(rig.position);
        if (last < 0) m.p.addScaledVector(m.vel, m.age * 0.7);
      } else m.p.addScaledVector(m.vel, dt);
      vertices.setXYZ(i, m.p.x, m.p.y, m.p.z);
      color.setXYZW(i, 0.35, 0.91, 1, (1 - m.age) ** 1.55);
    }
    last = s.time;
    vertices.needsUpdate = color.needsUpdate = true;
  };
}

export function flightSpace(makeShip) {
  const scene = new T.Scene(),
    lens = new T.PerspectiveCamera(54, 1, 0.1, 1800);
  const sky = backdrop(scene),
    rocks = asteroids(scene),
    worlds = new Map();
  const sun = new T.DirectionalLight('#fff1d2', 2.55);
  const rim = new T.DirectionalLight('#97deff', 2.15);
  scene.add(sun, rim, new T.HemisphereLight('#fff5fe', '#8c81ed', 1.55));
  const halo = paint(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [where, tint] of [
      [0, '#fff'],
      [0.46, '#fff8'],
      [0.59, '#fff3'],
      [0.78, '#fff1'],
      [1, '#fff0'],
    ])
      g.addColorStop(where, tint);
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  const follow = chase(scene, makeShip, halo);
  function prepare(choices) {
    for (const w of choices) {
      const fingerprint = JSON.stringify([w.wild, w.palette, w.levels, w.land, w.roof]);
      let item = worlds.get(w.id);
      if (!item || item.fingerprint !== fingerprint) {
        if (item) {
          item.root.removeFromParent();
          item.dispose();
        }
        item = makeGlobe(w, halo);
        item.fingerprint = fingerprint;
        worlds.set(w.id, item);
        scene.add(item.root);
      }
    }
  }
  const p = v(),
    coord = v();
  function draw(renderer, w, h, s) {
    lens.position.copy(s.pos);
    lens.rotation.set(s.pitch, -s.yaw, s.bank * 0.115, 'YXZ');
    lens.aspect = w / h;
    const tan = Math.max(0.531, 0.872 / lens.aspect);
    lens.fov = (360 / PI) * Math.atan(tan);
    follow(s, lens, w / h);
    lens.updateProjectionMatrix();
    lens.projectionMatrix.elements[9] = s.external ? -0.048 : -0.164;
    lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert();
    lens.updateMatrixWorld();
    sky(lens.position, s.time);
    sun.position.set(-5, 7, 4).applyQuaternion(lens.quaternion);
    rim.position.set(6, 1, -5).applyQuaternion(lens.quaternion);
    rocks(s.time, s.pos);
    const f = h / (2 * tan);
    for (const slot of s.worlds) {
      const item = worlds.get(slot.id);
      const z = -p.copy(slot.center).applyMatrix4(lens.matrixWorldInverse).z;
      const d = (2 * f * slot.r) / Math.max(1, z);
      coord.copy(slot.center).project(lens);
      const x = w * (1 + coord.x) * 0.5,
        y = h * (1 - coord.y) * 0.5;
      const visible = z > 0 && x > 18 && x < w - 18 && y > 35 && y < h * 0.68;
      slot.project(x, y, d, visible);
      item.root.visible = z > -slot.r * 1.9;
      if (item.root.visible) item.animate(s.time, lens, slot.weather, d);
    }
    renderer.clearDepth();
    renderer.render(scene, lens);
  }
  // Carry the last view of the destination into the detailed descent.
  // This blended hand-off never interrupts the flight or freezes the cockpit.
  const buffer = new T.WebGLRenderTarget(1, 1);
  const transition = new T.Scene(),
    flat = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  flat.position.z = 2;
  const veil = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial({
      map: buffer.texture,
      transparent: true,
      depthWrite: false,
      depthTest: false,
    }),
  );
  transition.add(veil);
  function capture(renderer, w, h, destination) {
    const scale = Math.min(1, 1280 / Math.max(w, h));
    buffer.setSize(Math.round(w * scale), Math.round(h * scale));
    renderer.setRenderTarget(buffer);
    renderer.clear();
    renderer.render(scene, lens);
    renderer.setRenderTarget(null);
    if (!destination?.wild) return null;
    // Keep the actual incoming bearing, including spin and the angle from an orbit.
    const planet = worlds.get(destination.id).body;
    const pos = planet.worldToLocal(lens.position.clone());
    const rotation = planet.getWorldQuaternion(new T.Quaternion()).invert().multiply(lens.quaternion);
    return descent(pos, rotation, lens.fov);
  }
  function blend(renderer, time) {
    if (time >= 0.31) return;
    const scale = 1 + time * 0.68;
    veil.scale.setScalar(scale);
    veil.position.y = 0.162 * (1 - scale);
    veil.material.opacity = 1 - T.MathUtils.smoothstep(time, 0, 0.31);
    renderer.render(transition, flat);
  }
  return { prepare, draw, capture, blend };
}

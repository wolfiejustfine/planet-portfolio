import { at, floor, chart, outlooks, BRIDGE, PIER } from './terrain.js';
import { navigation } from './navigation.js';
import { softMap } from './paint.js';
import { signName } from './cottage.js';
import * as T from 'three';
import { PI, R, v, front, dir, group, glow, clearGeometryCache } from './shapes.js';
import { astronaut } from './buildings.js';
import { places, turf, waterMat, makeWorld } from './world.js';
import { makeSky } from './sky.js';
const clamp = T.MathUtils.clamp,
  mix = T.MathUtils.lerp;
const quat = () => new T.Quaternion(),
  Y = v(0, 1, 0),
  X = v(1, 0, 0),
  Z = v(0, 0, 1);
const look = (n, up) =>
  quat()
    .setFromRotationMatrix(new T.Matrix4().makeBasis(dir(n, up).cross(n), dir(n, up), n))
    .invert();
const ease = (x) => x * x * (3 - 2 * x);
export function init(canvas, labels, events) {
  const compactGPU = matchMedia('(pointer:coarse)').matches || innerWidth < 680;
  const r = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  r.autoClear = false;
  r.shadowMap.enabled = true;
  r.shadowMap.type = T.PCFSoftShadowMap;
  r.shadowMap.autoUpdate = false;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 0.1, 152);
  const world = group(scene),
    hemi = new T.HemisphereLight('#fff8df', '#bbdeff', 1.85);
  const light = new T.DirectionalLight('#fff4d7', 2.38);
  light.position.set(-11, 15, 21);
  light.castShadow = true;
  const rim = new T.DirectionalLight('#cff0ff', 1.46);
  rim.position.set(6, 4, -6);
  const sh = light.shadow;
  sh.mapSize.setScalar(compactGPU ? 1024 : 2048);
  Object.assign(sh.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 53 });
  sh.camera.updateProjectionMatrix();
  sh.normalBias = 0.023;
  sh.bias = -0.00017;
  sh.radius = 2;
  const fill = new T.DirectionalLight('#ffecd8', 1.17);
  fill.position.set(1, -8, 3);
  scene.add(hemi, light, rim, fill);
  const sky = makeSky(),
    { sites, obstacles, boat, effects, terrain, pickDeck, waterSurface, season, foliage } = makeWorld(world);
  const nav = navigation(obstacles);
  const fade = { value: new T.Vector4() },
    sizeBuffer = new T.Vector2();
  // Fade obstructions only in front of the walking avatar, even for merged canopies.
  const patched = new Map();
  world.traverse((o) => {
    if (!o.isMesh || o.material.transparent || o === terrain || o === waterSurface) return;
    // Geometry batches also include small props. Only trees and buildings occlude the avatar.
    if (o.parent.name !== 'grove' && o.parent.userData.site === undefined) return;
    const original = o.material;
    if (patched.has(original)) {
      o.material = patched.get(original);
      return;
    }
    const m = original.clone();
    m.onBeforeCompile = original.onBeforeCompile;
    m.customProgramCacheKey = original.customProgramCacheKey;
    // Keep evening windows and the dynamic nameplate bound to their live materials.
    if (!original.vertexColors && !original.alphaTest) return;
    o.material = m;
    patched.set(original, m);
    const compile = m.onBeforeCompile,
      key = m.customProgramCacheKey();
    m.onBeforeCompile = function (s, r) {
      compile.call(m, s, r);
      s.uniforms.avatarCut = fade;
      s.fragmentShader =
        'uniform vec4 avatarCut;\n' +
        s.fragmentShader.replace(
          '#include <clipping_planes_fragment>',
          `
        #include <clipping_planes_fragment>
        if (avatarCut.z>0. && 1./gl_FragCoord.w < avatarCut.w){
          float d=length((gl_FragCoord.xy-avatarCut.xy)*vec2(1.44,.94))/avatarCut.z;
          if(d<1.38 && fract(dot(gl_FragCoord.xy,vec2(.75488,.56984)))>.075+.925*smoothstep(.86,1.38,d))discard;
        }`,
        );
    };
    m.customProgramCacheKey = () => key + '-screen';
  });

  const player = group(world);
  const hero = astronaut(player);
  const footShadow = new T.Mesh(
    new T.PlaneGeometry(1.25, 0.84),
    new T.MeshBasicMaterial({
      map: softMap(),
      color: '#311d39',
      transparent: true,
      opacity: 0.61,
      depthWrite: false,
    }),
  );
  player.add(footShadow);
  footShadow.rotation.x = -PI / 2;
  const bob = boat.quaternion.clone();
  const spot = new T.PointLight(0xffc465, 0, 6);
  spot.position.set(0, 1, 12.6);
  spot.visible = false;
  scene.add(spot);
  clearGeometryCache();
  let w,
    h,
    asp,
    mobile,
    view = quat(),
    actor = quat(),
    night = false,
    follow = false,
    focus = -1,
    near = -1;
  let zoom = 1,
    sZoom = 1,
    flight = null,
    modeMix = 0,
    peek = 0,
    stick = [0, 0],
    stepTime = 0,
    moving = 0,
    heading = 0,
    auto = null,
    aim = null,
    pitch = 0.794;
  let paused = false,
    need = true,
    lastShadow = quat().set(0, 0, 0, -1),
    cursor = null;
  const keys = new Set(),
    contacts = new Map(),
    ray = new T.Raycaster(),
    ndc = new T.Vector2(),
    tempCam = v();
  const stamp = () => performance.now() / 1000;
  let posing = false,
    composition = 0;
  const portraitZoom = () => clamp(asp * 1.91, 0.7, 1.47);
  function resize() {
    const width = innerWidth,
      height = innerHeight;
    if (!width || !height) return;
    const ratio = Math.min(
      window.devicePixelRatio || 1,
      Math.sqrt((compactGPU ? 1100000 : 2200000) / (width * height)),
      compactGPU ? 1.55 : 2,
    );
    if (w === width && h === height && ratio === r.getPixelRatio()) return;
    w = width;
    h = height;
    asp = w / h;
    if (posing && focus < 0) zoom = portraitZoom();
    if (posing && focus >= 0 && homeView) homeView.zoom = portraitZoom();
    mobile = w < 680;
    r.setDrawingBufferSize(w, h, ratio);
    camera.aspect = asp;
    camera.updateProjectionMatrix();
    need = true;
  }
  addEventListener('resize', resize);
  resize();
  function setNight(val) {
    night = val;
    effects.night(val);
    hemi.color.set(val ? '#acbcff' : '#fff8df');
    hemi.groundColor.set(val ? '#8a6ac0' : '#bbdeff');
    hemi.intensity = val ? 1 : 1.59;
    light.intensity = val ? 1.18 : 2.38;
    light.color.set(val ? '#809cff' : '#fff4d7');
    rim.color.set(val ? '#9c8bff' : '#cff0ff');
    rim.intensity = val ? 2.54 : 1.46;
    glow.emissiveIntensity = val ? 3 : 0.35;
    fill.intensity = val ? 0.696 : 1.17;
    fill.color.set(val ? '#90bfff' : '#ffe6c8');
    spot.position.set(-1.18, -0.61, 12.58);
    spot.visible = val;
    spot.intensity = val ? 3.59 : 0;
    need = true;
  }
  let homeView = null,
    movementRemainder = 0;
  function moveCamera(goal, dur = 0.74, go = false) {
    aim = null;
    labels.forEach((label) => label.classList.remove('hot'));
    canvas.style.cursor = follow ? 'crosshair' : 'grab';
    flight = { start: stamp(), dur, from: view.clone(), to: goal.clone(), go, walkStart: actor.clone() };
    auto = null;
    cursor = null;
    keys.clear();
    stick = [0, 0];
    need = true;
  }
  function mode(walk, reset = false) {
    posing = false;
    homeView = null;
    follow = walk;
    focus = -1;
    zoom = 1;
    pitch = 0.794;
    if (reset) {
      actor.identity();
      heading = 0;
      setNear(-1);
    }
    moveCamera(walk ? actor : quat());
    events.mode(walk);
  }
  function visit(i) {
    const site = outlooks[i];
    if (!site) return;
    const origin = site.n || at(site.x, site.y);
    const portrait = asp < 0.78;
    const goal =
      portrait && i === 0
        ? at(-0.21, 10.52)
        : portrait && i === 1
          ? at(-0.31, 9.21)
          : site.target || at(...site.towards);
    posing = false;
    homeView = null;
    follow = true;
    focus = -1;
    heading = i === 0 ? -0.58 : i === 1 ? 0.36 : i === 2 ? -0.46 : 0;
    setNear(-1);
    pitch = site.pitch;
    zoom = portrait ? (i === 0 ? 0.89 : 1.02) : site.zoom;
    moveCamera(look(origin, goal), 0.94, true);
    events.mode(true);
  }
  function entrance(i) {
    const { n } = places[i];
    const spot = n.clone().multiplyScalar(Math.cos(0.266)).addScaledVector(dir(n, front), Math.sin(0.266));
    return look(spot, n);
  }
  function approach(i) {
    // A small lateral shift leaves the doorway clear and keeps the visitor on dry land.
    const facing = entrance(i).premultiply(quat().setFromAxisAngle(Y, 0.151));
    homeView = null;
    follow = true;
    focus = -1;
    setNear(-1);
    posing = true;
    heading = 0.27;
    pitch = 0.577;
    zoom = portraitZoom();
    moveCamera(facing, 0.84, true);
    events.mode(true);
  }
  function focusSite(i) {
    if (!homeView) homeView = { zoom, pitch, heading, near, view: view.clone(), actor: actor.clone() };
    focus = i;
    zoom = 1;
    const target = i === 1 ? entrance(i) : look(places[i].door, places[i].n);
    moveCamera(target, 0.86, true);
    heading = PI;
  }
  function leaveSite() {
    focus = -1;
    if (!homeView) return;
    const saved = homeView;
    zoom = saved.zoom;
    pitch = saved.pitch;
    heading = saved.heading;
    setNear(saved.near);
    moveCamera(saved.view, 0.67);
    flight.returnTo = saved.actor;
    // Keep this pose available if a gallery item is chosen during the return.
  }
  function setNear(n) {
    if (n !== near) {
      near = n;
      events.proximity(n);
    }
  }
  function zoomBy(v) {
    zoom = clamp(zoom * v, follow ? 0.7 : 0.78, follow ? 1.49 : 1.86);
  }
  function spin(dx, dy) {
    if (flight || focus !== -1) return;
    if (follow) {
      need = true;
      posing = false;
      actor.premultiply(quat().setFromAxisAngle(front, -dx * 0.007));
      pitch = clamp(pitch + dy * 0.004, 0.47, 1.3);
      view.copy(actor);
      return;
    }
    view
      .premultiply(quat().setFromAxisAngle(Y, (dx * 0.005) / zoom))
      .premultiply(quat().setFromAxisAngle(X, (dy * 0.005) / zoom));
    need = true;
  }
  function screen(x, y) {
    ray.setFromCamera(ndc.set((2 * x) / w - 1, 1 - (2 * y) / h), camera);
    const terrainHit = ray.intersectObjects([terrain, waterSurface, pickDeck], false)[0];
    const hit = terrainHit?.point;
    const meshes = ray.intersectObjects(sites, true);
    if (meshes.length && (!hit || meshes[0].distance < ray.ray.origin.distanceTo(hit) + 0.15)) {
      let node = meshes[0].object;
      while (node && node.userData.site === undefined) node = node.parent;
      if (node) return node.userData.site;
    }
    if (!hit) return null;
    const local = hit.normalize().applyQuaternion(world.quaternion.clone().invert());
    if (terrainHit.object === pickDeck) {
      const [x, y] = chart(local);
      return y > 0 ? at(x, BRIDGE) : at(PIER, Math.max(-7.12, y));
    }
    return local;
  }
  function distance() {
    const a = [...contacts.values()];
    return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
  }
  // A touch also generates a click. Open the sheet on that click, so it cannot
  // land on the newly displayed backdrop or trigger a control inside the sheet.
  let picked = -1;
  canvas.addEventListener('click', () => {
    const site = picked;
    picked = -1;
    if (site >= 0 && !paused && focus < 0) events.open(site);
  });
  canvas.addEventListener('pointerdown', (e) => {
    picked = -1;
    if (e.button !== 0 || paused || focus !== -1) return;
    canvas.setPointerCapture(e.pointerId);
    contacts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    cursor = contacts.size === 1 ? { x: e.clientX, y: e.clientY } : null;
    auto = null;
  });
  canvas.addEventListener('pointermove', (e) => {
    const c = contacts.get(e.pointerId);
    if (!c) {
      if (e.pointerType === 'mouse' && focus < 0 && !paused) aim = [e.clientX, e.clientY];
      return;
    }
    let l = contacts.size > 1 ? distance() : 0;
    let dx = e.clientX - c.x,
      dy = e.clientY - c.y;
    c.x = e.clientX;
    c.y = e.clientY;
    if (cursor && Math.hypot(c.x - cursor.x, c.y - cursor.y) > 5) cursor = null;
    if (l > 0) zoomBy(distance() / l);
    else if (!cursor) spin(dx, dy);
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!contacts.delete(e.pointerId)) return;
    if (!cursor || paused || focus !== -1) return;
    cursor = null;
    const hit = screen(e.clientX, e.clientY);
    if (typeof hit === 'number') {
      picked = hit;
      return;
    }
    if (follow && hit && !flight) {
      const n = front.clone().applyQuaternion(actor.clone().invert());
      const points = nav.route(n, hit);
      auto = points.length ? points : null;
    }
  });
  function cancelPointer(e) {
    if (!contacts.delete(e.pointerId)) return;
    picked = -1;
    cursor = null;
  }
  canvas.addEventListener('pointercancel', cancelPointer);
  canvas.addEventListener('lostpointercapture', cancelPointer);
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      if (focus === -1 && !paused) zoomBy(Math.exp(-e.deltaY * 0.0012));
    },
    { passive: false },
  );
  function movement(dt) {
    const has = (a, b) => (keys.has(a) || keys.has(b) ? 1 : 0);
    let x = has('KeyD', 'ArrowRight') - has('KeyA', 'ArrowLeft') + stick[0],
      y = has('KeyW', 'ArrowUp') - has('KeyS', 'ArrowDown') + stick[1];
    if (x || y) auto = null;
    if (auto) {
      let q = auto[0].clone().applyQuaternion(actor);
      if (q.z > 0.999995) {
        auto.shift();
        if (!auto.length) auto = null;
      } else {
        x = q.x;
        y = q.y;
      }
    }
    let vel = Math.hypot(x, y);
    let normal = front.clone().applyQuaternion(actor.clone().invert());
    if (vel > (auto ? 0.001 : 0.01)) {
      posing = false;
      let a =
        (((keys.has('ShiftLeft') || keys.has('ShiftRight') ? 5.8 : 3.72) * dt) / R) *
        (auto ? 1 : Math.min(vel, 1));
      let delta = v(x, y, 0).normalize().applyQuaternion(actor.clone().invert());
      const next = nav.step(normal, delta, a * R);
      if (next === normal || next.distanceToSquared(normal) < 1e-12) vel = 0;
      if (auto && next.distanceToSquared(normal) < 0.00000017) auto = null;
      actor.multiply(quat().setFromUnitVectors(next, normal));
      normal.copy(next);
      if (vel > 0) stepTime += dt * 13;
      let t = Math.atan2(x, -y) - heading;
      heading += Math.atan2(Math.sin(t), Math.cos(t)) * (1 - Math.exp(-16 * dt));
    }
    moving += (Number(vel > (auto ? 0.001 : 0.01)) - moving) * (1 - Math.exp(-18 * dt));
    view.copy(actor);
    let id = -1,
      best = 100;
    for (let o of places) {
      let d = o.n.distanceTo(normal) * R;
      if (d < best && d < (o.id === near ? 3.9 : 3.56)) {
        id = o.id;
        best = d;
      }
    }
    const [u, w] = chart(normal);
    if ((Math.abs(u) < 2.66 && w > 4.63 && w < 8.36) || (Math.abs(u) < 1.76 && w < -4.18)) id = -1;
    setNear(id);
  }
  let cameraLift = 0;
  function pose(dt, tm) {
    let lift = 0;
    if (flight) {
      let u = still.matches ? 1 : clamp((tm - flight.start) / flight.dur, 0, 1),
        t = ease(u);
      view.slerpQuaternions(flight.from, flight.to, t);
      if (flight.go) {
        actor.slerpQuaternions(flight.walkStart, flight.to, t);
        lift = Math.sin(PI * u) * 2.65;
      }
      if (flight.returnTo) {
        actor.slerpQuaternions(flight.walkStart, flight.returnTo, t);
        lift = Math.sin(PI * u) * 1.32;
        if (u === 1) homeView = null;
      }
      if (u === 1) {
        if (flight.go && follow) setNear(focus);
        flight = null;
      }
    } else if (follow && focus < 0 && !paused) {
      // Fixed input integration keeps the approach to a curb stable at low frame rates.
      const step = 1 / 120;
      movementRemainder += dt;
      while (movementRemainder >= step) {
        movement(step);
        movementRemainder -= step;
      }
    } else moving = 0;
    if (still.matches) tm = 0;
    world.quaternion.copy(view);
    const local = actor
        .clone()
        .invert()
        .multiply(quat().setFromAxisAngle(Y, -0.151 * peek)),
      n = front.clone().applyQuaternion(local);
    const elev = floor(n);
    player.position.copy(n).multiplyScalar(R + elev + lift);
    footShadow.position.y = 0.024 - lift;
    footShadow.material.opacity = 0.62 / (1 + lift * 3);
    player.quaternion.copy(local).multiply(quat().setFromAxisAngle(X, PI / 2));
    player.scale.setScalar(mix(1.13, 1, modeMix));
    hero.body.rotation.y = heading - (PI - 0.41) * peek;
    hero.body.position.y = 0.019 + 0.011 * Math.sin(tm * 3) + Math.abs(Math.sin(stepTime)) * 0.066 * moving;
    hero.head.rotation.z = Math.sin(tm * 1.52) * 0.044;
    [1, -1].forEach((sign, i) => {
      hero.arms[i].rotation.x = sign * moving * Math.cos(stepTime) * 0.773;
      hero.legs[i].rotation.x = -sign * moving * Math.cos(stepTime) * 0.727;
    });
    boat.quaternion.copy(bob);
    boat.rotateZ(Math.cos(tm * 2.7) * 0.106);
    const damping = still.matches ? 1 : 1 - Math.exp(-7.3 * dt);
    sZoom = mix(sZoom, zoom, damping);
    modeMix = mix(modeMix, Number(follow || focus >= 0), damping);
    peek = mix(peek, Number(focus >= 0), damping);

    composition = mix(composition, Number(posing && focus < 0), damping);
    world.quaternion.premultiply(quat().setFromAxisAngle(Y, -0.151 * composition));
    const k = modeMix,
      visitDistance = mobile
        ? Math.max(17.5, 6.96 / asp)
        : Math.max(10.65, 7.99 / (asp - clamp(w * 0.405, 366, 456) / h)),
      dist = mix(12.4 - 2.25 * composition, visitDistance, peek) / sZoom;
    const angle = mix(pitch, 0.68, peek);
    cameraLift = mix(cameraLift, elev * (1 - peek) + lift * 0.36, still.matches ? 1 : 1 - Math.exp(-11 * dt));
    const fov = mix(32, mix(46, 41, peek), k);
    camera.fov = fov;
    camera.up.set(0, 1 - 0.74 * composition, composition);
    let startDist =
      R /
      Math.sin(
        Math.atan(
          Math.min(h < 520 ? 0.605 : 0.656, asp * (w < 630 ? 0.737 : 0.734)) *
            Math.tan((fov * PI) / 360) *
            sZoom,
        ),
      );
    camera.position.set(
      -1.54 * composition,
      -Math.cos(angle) * dist * k,
      mix(startDist, R + cameraLift + Math.sin(angle) * dist, k),
    );
    if (arrival !== null) {
      const t = still.matches ? 1 : clamp((stamp() - arrival) / 0.69, 0, 1);
      const far = 1 - ease(t);
      camera.position.z += 52 * far;
      camera.position.x -= 7 * far;
      if (t === 1) arrival = null;
    }
    camera.lookAt(
      tempCam.set(
        0,
        k * mix(1 + 0.27 * composition, 1.81, peek),
        k * (R + cameraLift + 0.37 + 0.64 * composition),
      ),
    );
    const x = mobile ? 0 : clamp(w * 0.405, 366, 456) / 2;
    camera.setViewOffset(
      w,
      h,
      peek * x - (h * (asp < 0.78 ? 0.572 : 0.78) * composition) / (2 * dist * Math.tan((fov * PI) / 360)),
      peek * (mobile ? h * (h < 611 ? 0.3 : 0.228) : 0) +
        h * 0.016 * (1 - k) +
        composition * h * (asp < 0.78 ? (h < 700 ? 0.092 : 0.06) : 0),
      w,
      h,
    );
    camera.updateMatrixWorld();
    fade.value.z = 0;
    if (follow && !flight && focus < 0 && k > 0.9) {
      const centre = n
        .clone()
        .multiplyScalar(R + elev + 0.91)
        .applyQuaternion(world.quaternion)
        .applyMatrix4(camera.matrixWorldInverse);
      const depth = -centre.z;
      centre.applyMatrix4(camera.projectionMatrix);
      r.getDrawingBufferSize(sizeBuffer);
      fade.value.set(
        (1 + centre.x) * sizeBuffer.x * 0.5,
        (1 + centre.y) * sizeBuffer.y * 0.5,
        (sizeBuffer.y * 0.52) / (depth * Math.tan((fov * PI) / 360)),
        depth - 0.45,
      );
    }
  }
  const updatelabels = () => {
    if (focus >= 0 || paused) return;
    const slots = [],
      cpos = camera.position;
    const compact = w < 620 || h < 540;
    for (let i = 0; i < 6; i++) {
      const el = labels[i],
        o = places[i],
        normal = o.n.clone().applyQuaternion(view);
      const dot = normal.dot(cpos) / cpos.length();
      let hide = dot < 0.284 || follow;
      if (hide) {
        el.hidden = true;
        continue;
      }
      el.hidden = false;
      let top = normal
          .clone()
          .multiplyScalar(R + 3.33)
          .project(camera),
        center = normal
          .clone()
          .multiplyScalar(R + 0.7)
          .project(camera);
      const W = el.offsetWidth,
        H = el.offsetHeight;
      const narrow = asp < 0.86;
      const lower = !follow && top.y < -(narrow ? 0.115 : 0.247);
      let dx = follow
        ? 0
        : Math.sign(top.x) * Math.min(W * 0.55, Math.abs(top.x) * 180) * (mobile ? 0.48 : 1);
      let cx = (w * (1 + top.x)) / 2 + dx,
        cy = (h * (1 - top.y)) / 2 + (lower ? 1 : -1) * (H * 0.61 + 5);
      if (!follow && Math.abs(center.y) < 0.22 && !compact) {
        cx += Math.sign(top.x) * W * 0.158;
        cy += 11;
      }
      cx = clamp(cx, W / 2 + 9, w - W / 2 - 9);
      cy = clamp(cy, (compact ? 80 : 92) + H * 0.5, h - (compact ? 78 : 94) - H * 0.5);
      if (!follow && narrow) {
        if (Math.abs(center.y) < 0.132) {
          cy = h * (1 - center.y) * 0.5 + (center.y > 0.02 ? -1 : 1) * Math.min(0.126 * w, 74);
          cx = top.x < 0 ? W / 2 + 9 : w - W / 2 - 9;
        } else
          cy = clamp(
            cy + (lower ? 1 : -1) * Math.min(40, 0.078 * w),
            93,
            h - (w < 630 ? (h <= 680 ? 224 : 255) : 96),
          );
      }
      if (!follow && !narrow && Math.abs(top.x) > 0.25 && Math.abs(center.y) > 0.25 && w > 890) {
        cx = clamp(cx + Math.sign(top.x) * Math.min(46, h * 0.057), W / 2 + 9, w - W / 2 - 9);
      }

      if (
        Math.abs(top.x) > 1.3 ||
        Math.abs(top.y) > 1.2 ||
        slots.some((a) => Math.abs(a.x - cx) < (a.w + W) / 2 + 3 && Math.abs(a.y - cy) < H + 5)
      ) {
        el.hidden = true;
        continue;
      }
      if (asp > 1.55 && h < 530 && Math.abs(center.y) > 0.25)
        cx = clamp(cx + Math.sign(top.x) * 0.46 * W, W / 2 + 9, w - W / 2 - 9);
      slots.push({ x: cx, y: cy, w: W });
      el.style.translate = Math.round(cx) + 'px ' + Math.round(cy) + 'px';
      el.classList.toggle('below', cy > h * (1 - center.y) * 0.5);
      const cxDelta = clamp((w * (1 + center.x)) / 2 - cx, -W * 0.28, W * 0.28);
      el.style.setProperty('--pin', Math.round(cxDelta) + 'px');
    }
  };
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let last = stamp(),
    idleSince = last;
  let contextLost = false,
    covered = false;
  let arrival = null;
  // Save the position to which closing a sheet would have returned us.
  function bookmark() {
    const target = homeView || {};
    return {
      actor: (target.actor || (flight?.go ? flight.to : actor)).clone(),
      view: (target.view || flight?.to || view).clone(),
      follow,
      near: target.near ?? near,
      pitch: target.pitch ?? pitch,
      heading: target.heading ?? heading,
      zoom: target.zoom ?? zoom,
      posing,
      stepTime,
      cameraLift,
      aspect: asp,
    };
  }
  function arrive(saved, theme, animate) {
    resetInput();
    homeView = flight = auto = null;
    focus = -1;
    follow = saved?.follow ?? false;
    posing = saved?.posing ?? false;
    zoom = sZoom = posing && saved.aspect !== asp ? portraitZoom() : (saved?.zoom ?? 1);
    pitch = saved?.pitch ?? 0.794;
    heading = saved?.heading ?? 0;
    stepTime = saved?.stepTime ?? 0;
    cameraLift = saved?.cameraLift ?? 0;
    moving = movementRemainder = peek = 0;
    modeMix = Number(follow);
    composition = Number(posing);
    view.copy(saved?.view || quat());
    actor.copy(saved?.actor || quat());
    near = saved?.near ?? -1;
    events.mode(follow);
    events.proximity(near);
    labels.forEach((label) => label.classList.remove('hot'));
    canvas.style.cursor = follow ? 'crosshair' : 'grab';
    foliage(theme);
    arrival = animate && !still.matches ? stamp() : null;
    paused = covered = false;
  }
  const lastView = quat(),
    lastProjection = new T.Matrix4(),
    lastCamera = new T.Matrix4();
  const invalidate = () => {
    need = true;
  };
  still.addEventListener('change', invalidate);
  document.fonts.ready.then(invalidate);
  function resetInput() {
    keys.clear();
    contacts.clear();
    cursor = aim = null;
    picked = -1;
    stick = [0, 0];
    last = stamp();
    need = true;
  }
  addEventListener('blur', resetInput);
  document.addEventListener('visibilitychange', resetInput);
  canvas.addEventListener('webglcontextlost', () => {
    contextLost = true;
    resetInput();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    contextLost = false;
    invalidate();
  });
  function frame() {
    requestAnimationFrame(frame);
    const tm = stamp(),
      dt = Math.min(0.085, tm - last);
    if (document.hidden || contextLost || covered) return;
    const idle =
      !need &&
      !flight &&
      arrival === null &&
      !contacts.size &&
      !keys.size &&
      !auto &&
      moving < 0.001 &&
      !stick[0] &&
      !stick[1] &&
      Math.abs(zoom - sZoom) < 0.002 &&
      Math.abs(modeMix - Math.round(modeMix)) < 0.002;
    if (!idle) idleSince = tm;
    // Reduced motion holds all animations at t=0. Allow proximity and pose
    // to settle after a flight, then stop submitting duplicate GPU work.
    if (idle && !aim && (tm - last < (paused ? 1 / 18 : 1 / 36) || (still.matches && tm - idleSince > 0.3)))
      return;
    last = tm;
    const zoomChanging = Math.abs(zoom - sZoom) >= 0.002;
    pose(dt, tm);
    effects.tick(tm, modeMix > 0.2, still.matches);
    season(still.matches ? 0 : tm, night, camera, modeMix > 0.19);
    if (
      need ||
      // Refresh once after zoom settles, using the final visible geometry.
      (zoomChanging && Math.abs(zoom - sZoom) < 0.002) ||
      lastShadow.angleTo(world.quaternion) > 0.001 ||
      flight ||
      moving > 0.1 ||
      Math.abs(peek - Math.round(peek)) > 0.01
    ) {
      r.shadowMap.needsUpdate = true;
      lastShadow.copy(world.quaternion);
    }
    const refreshLabels =
      need ||
      (!follow &&
        (!lastView.equals(view) ||
          !lastCamera.equals(camera.matrixWorldInverse) ||
          !lastProjection.equals(camera.projectionMatrix)));
    need = false;
    r.clear();
    sky(r, w, h, still.matches ? 0 : tm, night);
    r.clearDepth();
    r.render(scene, camera);
    if (aim && !contacts.size) {
      let hit = screen(...aim);
      canvas.style.cursor = typeof hit === 'number' ? 'pointer' : follow ? 'crosshair' : 'grab';
      labels.forEach((l, i) => l.classList.toggle('hot', hit === i));
      aim = null;
    }
    if (refreshLabels) {
      updatelabels();
      lastView.copy(view);
      lastCamera.copy(camera.matrixWorldInverse);
      lastProjection.copy(camera.projectionMatrix);
    }
  }
  frame();
  return {
    bookmark,
    arrive,
    cover(value) {
      covered = value;
      resetInput();
    },
    signName(name) {
      signName(name);
      invalidate();
    },
    approach,
    visit,
    mode,
    focusSite,
    leaveSite,
    zoomBy,
    setNight,
    keys,
    get near() {
      return near;
    },
    get walking() {
      return follow;
    },
    setStick(x, y) {
      stick = [x, y];
    },
    pause(v) {
      paused = v;
      keys.clear();
      stick = [0, 0];
      auto = null;
      contacts.clear();
      cursor = null;
      need = true;
    },
    recolor(a, b) {
      turf.color.set(a);
      waterMat.color.set(b);
      need = true;
    },
  };
}

import * as T from 'three';
import { PI, R, v, front, north, dir, group, basis, glow, clearGeometryCache } from './shapes.js';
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
  sh.mapSize.set(2048, 2048);
  Object.assign(sh.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 53 });
  sh.camera.updateProjectionMatrix();
  sh.normalBias = 0.023;
  sh.bias = -0.00017;
  sh.radius = 2;
  scene.add(hemi, light, rim);
  const sky = makeSky(),
    { sites, obstacles, boat } = makeWorld(world);
  const player = group(world);
  const hero = astronaut(player);
  const bob = boat.quaternion.clone();
  const spot = new T.PointLight(0xffc465, 0, 6);
  spot.position.set(0, 1, 12.6);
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
    tempCam = v(),
    tempV = v();
  const stamp = () => performance.now() / 1000;
  function resize() {
    w = innerWidth;
    h = innerHeight;
    asp = w / h;
    mobile = w < 680;
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, Math.sqrt(2450000 / (w * h)), 2));
    r.setSize(w, h, false);
    camera.aspect = asp;
    camera.updateProjectionMatrix();
    need = true;
  }
  addEventListener('resize', resize);
  resize();
  function setNight(val) {
    night = val;
    hemi.color.set(val ? '#acbcff' : '#fff8df');
    hemi.groundColor.set(val ? '#8a6ac0' : '#bbdeff');
    hemi.intensity = val ? 1 : 1.85;
    light.intensity = val ? 1.18 : 2.38;
    light.color.set(val ? '#809cff' : '#fff4d7');
    rim.color.set(val ? '#9c8bff' : '#cff0ff');
    rim.intensity = val ? 2.54 : 1.46;
    glow.emissiveIntensity = val ? 3 : 0.35;
    spot.intensity = val ? 6 : 0;
    need = true;
  }
  function moveCamera(goal, dur = 0.74, go = false) {
    flight = { start: stamp(), dur, from: view.clone(), to: goal.clone(), go, walkStart: actor.clone() };
    auto = null;
    cursor = null;
    keys.clear();
    stick = [0, 0];
    need = true;
  }
  function mode(walk, reset = false) {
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
  function focusSite(i) {
    focus = i;
    zoom = 1;
    const a = places[i];
    const target = look(a.door, a.n);
    moveCamera(target, 0.86, true);
    heading = PI;
  }
  function leaveSite() {
    focus = -1;
    zoom = 1;
    moveCamera(follow ? actor : quat(), 0.61);
    if (!follow) {
      actor.identity();
      heading = 0;
      setNear(-1);
    }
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
  function project(n) {
    return n.clone().applyQuaternion(view).project(camera);
  }
  function screen(x, y) {
    ray.setFromCamera(ndc.set((2 * x) / w - 1, 1 - (2 * y) / h), camera);
    const hit = ray.ray.intersectSphere(new T.Sphere(v(), R), v());
    const meshes = ray.intersectObjects(sites, true);
    if (meshes.length && (!hit || meshes[0].distance < ray.ray.origin.distanceTo(hit) + 0.15))
      return sites.indexOf(meshes[0].object.parent);
    return hit ? hit.normalize().applyQuaternion(view.clone().invert()) : null;
  }
  function distance() {
    const a = [...contacts.values()];
    return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
  }
  canvas.addEventListener('pointerdown', (e) => {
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
    contacts.delete(e.pointerId);
    if (!cursor || paused || focus !== -1) return;
    cursor = null;
    const hit = screen(e.clientX, e.clientY);
    if (typeof hit === 'number') {
      events.open(hit);
      return;
    }
    if (follow && hit) auto = hit;
  });
  canvas.addEventListener('pointercancel', (e) => {
    cursor = null;
    contacts.delete(e.pointerId);
  });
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
      let q = auto.clone().applyQuaternion(actor);
      if (q.z > 0.99989) auto = null;
      else {
        x = q.x;
        y = q.y;
      }
    }
    let vel = Math.hypot(x, y);
    let normal = front.clone().applyQuaternion(actor.clone().invert());
    if (vel > 0.01) {
      let a =
        (((keys.has('ShiftLeft') || keys.has('ShiftRight') ? 5.8 : 3.72) * dt) / R) *
        (auto ? 1 : Math.min(vel, 1));
      let delta = v(x, y, 0).normalize().applyQuaternion(actor.clone().invert());
      let next = normal.clone().addScaledVector(delta, a).normalize();
      for (const o of obstacles) {
        const limit = (o.size + 0.164) / R;
        if (next.distanceToSquared(o.n) < limit * limit) {
          let side = dir(o.n, next);
          next.copy(o.n).multiplyScalar(Math.cos(limit)).addScaledVector(side, Math.sin(limit));
        }
      }
      if (auto && next.distanceToSquared(normal) < 0.00000017) auto = null;
      actor.multiply(quat().setFromUnitVectors(next, normal));
      normal.copy(next);
      stepTime += dt * 13;
      let t = Math.atan2(x, -y) - heading;
      heading += Math.atan2(Math.sin(t), Math.cos(t)) * (1 - Math.exp(-16 * dt));
    }
    moving += (Number(vel > 0.01) - moving) * (1 - Math.exp(-18 * dt));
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
    setNear(id);
  }
  function pose(dt, tm) {
    let lift = 0;
    if (flight) {
      let u = clamp((tm - flight.start) / flight.dur, 0, 1),
        t = ease(u);
      view.slerpQuaternions(flight.from, flight.to, t);
      if (flight.go) {
        actor.slerpQuaternions(flight.walkStart, flight.to, t);
        lift = Math.sin(PI * u) * 2.65;
      }
      if (u === 1) {
        if (flight.go && follow) setNear(focus);
        flight = null;
      }
    } else if (follow && focus < 0 && !paused) movement(dt);
    else moving = 0;
    world.quaternion.copy(view);
    const local = actor
        .clone()
        .invert()
        .multiply(quat().setFromAxisAngle(Y, -0.112 * peek)),
      n = front.clone().applyQuaternion(local);
    let elev = 0.044 + 0.078 * clamp((0.197 - n.distanceTo(front)) * 28, 0, 1);
    player.position.copy(n).multiplyScalar(R + elev + lift);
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
    const damping = 1 - Math.exp(-7.3 * dt);
    sZoom = mix(sZoom, zoom, damping);
    modeMix = mix(modeMix, Number(follow || focus >= 0), damping);
    peek = mix(peek, Number(focus >= 0), damping);

    const k = modeMix,
      dist =
        (focus >= 0
          ? mobile
            ? Math.max(17.5, 6.96 / asp)
            : Math.max(10.65, 7.99 / (asp - clamp(w * 0.405, 366, 456) / h))
          : 12.4) / sZoom;
    const angle = focus >= 0 ? 0.68 : pitch;
    const fov = mix(32, focus >= 0 ? 41 : 46, k);
    camera.fov = fov;
    camera.up.copy(Y);
    let startDist =
      R /
      Math.sin(
        Math.atan(Math.min(0.788, asp * (w < 630 ? 0.737 : 0.734)) * Math.tan((fov * PI) / 360) * sZoom),
      );
    camera.position.set(0, -Math.cos(angle) * dist * k, mix(startDist, R + Math.sin(angle) * dist, k));
    camera.lookAt(tempCam.set(0, k * (focus >= 0 ? 1.81 : 1), k * (R + 0.37)));
    const x = mobile ? 0 : clamp(w * 0.405, 366, 456) / 2;
    camera.setViewOffset(
      w,
      h,
      peek * x,
      peek * (mobile ? h * (h < 611 ? 0.3 : 0.228) : 0) + h * 0.016 * (1 - k),
      w,
      h,
    );
    camera.updateMatrixWorld();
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
        } else cy = clamp(cy + (lower ? 1 : -1) * Math.min(40, 0.078 * w), 93, h - (w < 630 ? 151 : 96));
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
  let last = stamp(),
    lastFrame = 0;
  function frame() {
    requestAnimationFrame(frame);
    const tm = stamp(),
      dt = Math.min(0.085, tm - last);
    if (document.hidden) return;
    if (
      !need &&
      !flight &&
      !contacts.size &&
      !keys.size &&
      !auto &&
      !moving &&
      !stick[0] &&
      !stick[1] &&
      Math.abs(zoom - sZoom) < 0.002 &&
      Math.abs(modeMix - Math.round(modeMix)) < 0.002 &&
      tm - lastFrame < (paused ? 1 / 18 : 1 / 36)
    )
      return;
    last = tm;
    lastFrame = tm;
    pose(dt, tm);
    if (
      need ||
      lastShadow.angleTo(view) > 0.001 ||
      flight ||
      moving > 0.1 ||
      Math.abs(peek - Math.round(peek)) > 0.01
    ) {
      r.shadowMap.needsUpdate = true;
      lastShadow.copy(view);
    }
    need = false;
    r.clear();
    sky(r, w, h, tm, night);
    r.clearDepth();
    r.render(scene, camera);
    if (aim && !contacts.size) {
      let hit = screen(...aim);
      canvas.style.cursor = typeof hit === 'number' ? 'pointer' : follow ? 'crosshair' : 'grab';
      labels.forEach((l, i) => l.classList.toggle('hot', hit === i));
      aim = null;
    }
    updatelabels();
  }
  frame();
  return {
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

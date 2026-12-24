import { sunlight } from './daylight.js';
import { surfaceLight } from './lighting.js';
import { surfaceFrame, driftHeight } from './surface.js';
import { precipitation } from './precipitation.js';
import { weatherTime } from './weather.js';
import { sunbeams } from './sunbeams.js';
import { makeShip, spaceport } from './rocket.js';
import { cockpit } from './cockpit.js';
import { growMeadow, meadowTheme } from './meadow.js';
import { wildMesh } from './wildmesh.js';
import { landscapeSky } from './globes.js';
import { flightSpace } from './orbit.js';
import { steerFlight } from './spaceflight.js';
import { sparks } from './plots.js';
import { at, height as elevation, floor as townFloor, chart, outlooks, BRIDGE, PIER } from './terrain.js';
import { navigation } from './navigation.js';
import { softMap } from './paint.js';
import { signName } from './cottage.js';
import * as T from 'three';
import { PI, R, v, front, dir, group, glow, clearGeometryCache } from './shapes.js';
import { traveller } from './traveller.js';
import { footfall } from './tracks.js';
import { gait, WALK, RUN, WALK_SCALE, stanceDuration } from './gait.js';
import { jumpMotion } from './jump.js';
import { silhouette } from './silhouette.js';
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
    stencil: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  r.autoClear = false;
  r.shadowMap.enabled = true;
  r.shadowMap.type = T.PCFSoftShadowMap;
  r.shadowMap.autoUpdate = false;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 0.1, 152);
  scene.fog = new T.Fog('#bddffd', 90, 100);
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
  let need = true;
  const settlement = group(world);
  const sky = makeSky(() => {
      need = true;
    }),
    {
      sites,
      paths,
      lots,
      develop,
      obstacles,
      boat,
      effects,
      terrain,
      pickDeck,
      waterSurface,
      season,
      blocked,
      foliage,
    } = makeWorld(settlement, world);
  let lawn, grass;
  const cityNav = navigation(obstacles);
  let nav = cityNav,
    wild,
    skyDetails;
  const groundLevel = (n) => (wild ? wild.region.sample(n) : townFloor(n));
  const floor = (n) => {
    const h = groundLevel(n);
    return wild?.region.id === 'aurora' && localWeather?.id === 'aurora'
      ? h + driftHeight(n, h) * localWeather.surface.depth
      : h;
  };
  const showers = precipitation(world, compactGPU);
  function landscape(id, palette = 0) {
    if (wild && wild.region.id === id && wild.region.palette === palette) return;
    if (!id && !wild && lawn) {
      lawn.tint(meadowTheme('home', palette));
      return;
    }
    if (wild) {
      wild.root.removeFromParent();
      skyDetails.dispose();
      grass.dispose();
      wild.dispose();
      wild = null;
      skyDetails = null;
    }
    settlement.visible = !id;
    if (id) {
      wild = wildMesh(id, palette, true);
      grass = growMeadow(wild.root, wild.earth.geometry, id, compactGPU);
      grass.tint(meadowTheme(id, palette));
      skyDetails = landscapeSky(wild.root, id);
      world.add(wild.root);
      nav = navigation(wild.region.obstacles, wild.region);
      setNear(-1);
    } else {
      nav = cityNav;
      lawn ??= growMeadow(settlement, terrain.geometry, 'home', compactGPU, blocked);
      lawn.tint(meadowTheme('home', palette));
      grass = lawn;
    }
    showers.reset(id || 'home', groundLevel);
    labels.forEach((label) => {
      label.hidden = !!id;
      label.classList.remove('hot');
    });
    auto = aim = null;
    need = true;
  }
  // A single, non-pickable rim follows the active door, even at night.
  const threshold = new T.Mesh(
    new T.PlaneGeometry(1.68, 1.96),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec2 p;
        void main(){
          p = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec2 p;
        void main(){
          vec2 q = abs(p) - vec2(.413,.548);
          float border = abs(length(max(q,0.)) + min(max(q.x,q.y),0.) - .072);
          float edge = 1. - smoothstep(.005,.031,border);
          float halo = 1. - smoothstep(0.,.23,border);
          gl_FragColor = vec4(mix(vec3(1.,.66,.25),vec3(1.,.98,.76),edge),
                              .64*edge + .32*halo*halo);
        }`,
    }),
  );
  threshold.raycast = () => {};
  const player = group(world);
  const hero = traveller(player);
  const outline = silhouette(player);
  let inspection = null,
    nature,
    previewCanvas,
    reveal,
    celebrating = false;
  const dust = sparks();
  const pulse = group(world);
  const gleam = new T.SpriteMaterial({
    map: softMap(),
    color: '#ffc83a',
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  for (let j = 0; j < 9; j++) {
    const dot = new T.Sprite(gleam);
    dot.scale.setScalar(j === 0 ? 1.52 : 1 - j * 0.098);
    pulse.add(dot);
  }
  pulse.visible = false;
  const ready = (i) => !wild && !!lots[i]?.level;
  function apply(profile, levels, theme, canvas, travellerProfile = profile, empty = null) {
    const settling = wild && !empty && !inspection;
    landscape(empty, !empty || empty === 'home' ? profile.palette || 0 : 0);
    if ((!wild || empty === 'home') && develop(levels, profile)) cityNav.refresh();
    // A lake, plot or building may now occupy the previous wilderness position.
    if (settling && !nav.free(front.clone().applyQuaternion(actor.clone().invert()))) {
      actor.identity();
      if (follow) view.identity();
      heading = PI;
      jump.reset();
      flight = null;
    }
    hero.dress(travellerProfile);
    cabin.dress(travellerProfile.shirt);
    previewCanvas = canvas;
    if (!wild && nature !== theme) {
      nature = theme;
      foliage(theme);
    }
    need = true;
  }
  // Draw a front view of the current rig using this renderer. The tiny preview
  // is copied only on change. Mesh clones share geometry and materials.
  const fitting = new T.Scene();
  const lens = new T.OrthographicCamera(-2.15, 2.15, 1.01, -1.01, 0.1, 21);
  const lamp = new T.DirectionalLight('#fff0dd', 2.42);
  lamp.position.set(-4, 5, 6);
  lens.position.set(0, 1.3, 8);
  lens.lookAt(0, 0.9, 0);
  fitting.add(lamp, new T.HemisphereLight('#fff7e8', '#e3dcff', 1.92));
  function portrait(target) {
    const figure = hero.body.clone(),
      house = lots[0].structure.clone();
    figure.rotation.set(0, 0.22, 0);
    figure.position.set(-1.1, 0.009, 0);
    house.position.set(0.9, 0.06, 0);
    house.rotation.y = -0.42;
    house.scale.setScalar(lots[0].level === 5 ? 0.327 : lots[0].level >= 3 ? 0.381 : 0.46);
    fitting.add(figure, house);
    const scale = Math.min(1, canvas.width / target.width, canvas.height / target.height);
    const width = Math.floor(target.width * scale),
      height = Math.floor(target.height * scale);
    const viewport = r.getViewport(new T.Vector4());
    r.setViewport(0, 0, width / r.getPixelRatio(), height / r.getPixelRatio());
    r.clear();
    const shadowDirty = r.shadowMap.needsUpdate;
    r.render(fitting, lens);
    r.shadowMap.needsUpdate = shadowDirty;
    const ctx = target.getContext('2d');
    ctx.clearRect(0, 0, target.width, target.height);
    ctx.drawImage(canvas, 0, canvas.height - height, width, height, 0, 0, target.width, target.height);
    r.setViewport(viewport);
    fitting.remove(figure, house);
    previewCanvas = null;
  }
  const stride = gait();
  const jump = jumpMotion();
  const audio = events.audio;
  const lastDirection = new T.Vector2();
  const probe = v();
  // Sample the same walkable deck or terrain used for collisions. Express
  // each sole's height in rig space, with a limit for abrupt edges.
  function support(x, z, yaw) {
    const s = player.scale.y,
      radius = player.position.length();
    const c = Math.cos(yaw),
      d = Math.sin(yaw);
    probe
      .set(c * x + d * z, 0, c * z - d * x)
      .applyQuaternion(player.quaternion)
      .multiplyScalar(s)
      .add(player.position)
      .normalize();
    return clamp((R + floor(probe) - radius) / s, -0.105, 0.105);
  }
  const footShadow = new T.Mesh(
    new T.PlaneGeometry(1.04, 0.74),
    new T.MeshBasicMaterial({
      map: softMap(),
      color: '#311d39',
      transparent: true,
      opacity: 0.61,
      depthWrite: false,
    }),
  );
  player.add(footShadow);
  const dock = spaceport(world, player, hero, footShadow, events.audio);
  const cabin = cockpit();
  let cruise = null,
    space = null,
    entryView = null,
    course = null;
  function pilotMode(value) {
    if (value) document.body.dataset.pilot = value;
    else delete document.body.dataset.pilot;
  }
  let sequence = null,
    atStar = false;
  function showLaunch(value) {
    if (atStar === value) return;
    atStar = value;
    events.star(value);
  }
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
    solar = sunlight(12),
    follow = false,
    focus = -1,
    near = -1;
  let zoom = 1,
    sZoom = 1,
    flight = null,
    modeMix = 0,
    peek = 0,
    stick = [0, 0],
    heading = PI,
    auto = null,
    aim = null,
    pitch = 0.794;
  let paused = false,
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
  const portraitZoom = () => clamp(asp * 1.75, 0.69, 1.08);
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
  const shafts = sunbeams(compactGPU);
  const illuminate = surfaceLight(scene, hemi, light, rim, fill, spot, glow, effects);
  let clock,
    localWeather,
    weatherAmount = 0,
    lastWindShadow = 0;
  function setClock(next, forecast) {
    clock = next;
    localWeather = forecast;
    weatherAmount = forecast.amount;
    solar = clock.light;
    illuminate(solar, wild?.region.id, localWeather);
    need = true;
  }
  let homeView = null,
    movementRemainder = 0;
  function moveCamera(goal, dur = 0.74, go = false) {
    jump.reset();
    stride.reset();
    lastDirection.set(0, 0);
    aim = null;
    labels.forEach((label) => label.classList.remove('hot'));
    canvas.style.cursor = follow ? 'crosshair' : 'grab';
    flight = {
      start: stamp(),
      dur,
      from: view.clone(),
      to: goal.clone(),
      go,
      walkStart: actor.clone(),
      // A sheet opened at the door should only move the camera.
      height: go ? Math.min(2.65, actor.angleTo(goal) * R * 0.6) : 0,
    };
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
    pitch = wild ? 0.686 : 0.794;
    if (reset) {
      actor.identity();
      heading = PI;
      setNear(-1);
    }
    moveCamera(walk ? actor : quat());
    events.mode(walk);
  }
  function visit(i) {
    if (wild) {
      const site = wild.region.vistas[i];
      if (!site) return;
      posing = false;
      homeView = null;
      follow = true;
      focus = -1;
      heading = PI;
      setNear(-1);
      pitch = site.pitch;
      zoom = 1.19;
      moveCamera(look(site.n, site.target), 0.9, true);
      events.mode(true);
      return;
    }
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
    const angle = 0.339;
    const { n } = places[i];
    const spot = n.clone().multiplyScalar(Math.cos(angle)).addScaledVector(dir(n, front), Math.sin(angle));
    return look(spot, n);
  }
  function approach(i) {
    // Put both feet on the path, facing the door between its two lights.
    const facing = entrance(i);
    homeView = null;
    follow = true;
    focus = -1;
    setNear(-1);
    posing = true;
    heading = PI;
    pitch = 0.655;
    zoom = portraitZoom();
    moveCamera(facing, 0.84, true);
    events.mode(true);
  }
  function focusSite(i) {
    if (wild) return;
    if (!homeView) homeView = bookmark();
    focus = i;
    zoom = 1;
    moveCamera(entrance(i), 0.86, true);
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
    flight.height = Math.min(1.32, actor.angleTo(saved.actor) * R * 0.6);
    // Keep this pose available if a gallery item is chosen during the return.
  }
  function setNear(n) {
    if (n !== near) {
      if (ready(n) && follow && focus < 0 && !paused) audio.door();
      near = n;
      events.proximity(n);
    }
  }
  function zoomBy(v) {
    if (inspection?.close) {
      inspection.zoom = clamp(inspection.zoom * v, 0.58, 2.1);
      need = true;
      return;
    }
    zoom = clamp(zoom * v, follow ? 0.7 : 0.78, follow ? (wild ? 2.45 : 1.77) : 1.86);
  }
  function spin(dx, dy) {
    if (flight || focus !== -1) return;
    if (inspection?.close) {
      inspection.yaw -= dx * 0.008;
      inspection.tilt = clamp(inspection.tilt + dy * 0.005, 0.035, 1.39);
      need = true;
      return;
    }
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
    if (atStar && ray.intersectObject(dock.beacon, true).length) return 'launch';
    const terrainHit = ray.intersectObjects(
      wild ? [wild.earth, wild.sea] : [terrain, waterSurface, pickDeck],
      false,
    )[0];
    const hit = terrainHit?.point;
    const meshes = wild ? [] : ray.intersectObjects(sites, true);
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
    if (site === 'launch' && atStar && !paused) events.launch();
    else if (site >= 0 && !paused && focus < 0) events.open(site);
  });
  for (const surface of [canvas, ...labels]) {
    surface.addEventListener('contextmenu', (e) => e.preventDefault());
    surface.addEventListener('pointerdown', pointerDown);
  }
  function pointerDown(e) {
    picked = -1;
    const right = e.pointerType === 'mouse' && e.button === 2;
    if (e.currentTarget !== canvas && !right) return;
    if ((!right && e.button !== 0) || paused || focus !== -1) return;
    canvas.setPointerCapture(e.pointerId);
    contacts.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY,
      rotate: right || e.pointerType !== 'mouse',
    });
    cursor = !right && contacts.size === 1 ? { x: e.clientX, y: e.clientY } : null;
    if (right) {
      aim = null;
      canvas.style.cursor = 'grabbing';
      return;
    }
    if (auto) stride.speed = 0;
    auto = null;
  }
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
    else if (!cursor && c.rotate) spin(e.pointerType === 'mouse' ? -dx : dx, dy);
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!contacts.delete(e.pointerId)) return;
    if (e.pointerType === 'mouse') aim = [e.clientX, e.clientY];
    if (!cursor || paused || focus !== -1) return;
    cursor = null;
    const hit = screen(e.clientX, e.clientY);
    if (typeof hit === 'number' || hit === 'launch') {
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
    canvas.style.cursor = follow ? 'crosshair' : 'grab';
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
  function plantedLeg() {
    // At a run, contact follows the short aerial phase of the stride.
    return Math.floor(stride.phase / PI + 2 - (1 - stanceDuration(stride.run)) * 0.5) % 2;
  }
  function stampBoot(n, side, reach) {
    return footfall(
      localWeather,
      n,
      actor,
      heading,
      side,
      reach,
      groundLevel,
      (wild?.earth ?? terrain).geometry,
    );
  }
  function movement(dt) {
    const has = (a, b) => (keys.has(a) || keys.has(b) ? 1 : 0);
    let x = has('KeyD', 'ArrowRight') - has('KeyA', 'ArrowLeft') + stick[0],
      y = has('KeyW', 'ArrowUp') - has('KeyS', 'ArrowDown') + stick[1];
    if (x || y) auto = null;
    if (auto) {
      let q = auto[0].clone().applyQuaternion(actor);
      if (q.z > 0.999995) {
        auto.shift();
        if (!auto.length) {
          auto = null;
          stride.speed = 0;
        }
      } else {
        x = q.x;
        y = q.y;
      }
    }
    const input = Math.hypot(x, y);
    const active = input > (auto ? 0.001 : 0.01);
    const pace = keys.has('ShiftLeft') || keys.has('ShiftRight') ? RUN : WALK;
    const target = active ? pace * (auto ? 1 : Math.min(input, 1)) : 0;
    if (active) lastDirection.set(x / input, y / input);
    let distance = stride.pace(target, dt);
    if (auto) {
      // Never coast past a tap target or over a path corner.
      distance = active ? Math.min(input * R, distance) : 0;
    }
    const inverse = actor.clone().invert();
    const normal = front.clone().applyQuaternion(inverse);
    let travelled = 0;
    if (distance > 0) {
      posing = false;
      const delta = v(lastDirection.x, lastDirection.y, 0).applyQuaternion(inverse);
      const next = nav.step(normal, delta, distance);
      travelled = normal.distanceTo(next) * (R + floor(normal));
      if (travelled < 0.00001) {
        stride.speed = travelled = 0;
        auto = null;
      } else {
        const actual = next.clone().applyQuaternion(actor);
        const t = Math.atan2(actual.x, -actual.y) - heading;
        heading += Math.atan2(Math.sin(t), Math.cos(t)) * (1 - Math.exp(-16 * dt));
        actor.multiply(quat().setFromUnitVectors(next, normal));
        normal.copy(next);
      }
    }
    const supportLeg = plantedLeg();
    stride.advance(travelled, dt);
    if (jump.active) {
      const airborne = jump.height > 0;
      jump.tick(dt, floor(normal), audio);
      if (airborne && !jump.height) {
        const left = stampBoot(normal, -1, 0.035),
          right = stampBoot(normal, 1, 0.035);
        if (left || right) audio.step(normal, 1, 0, left || right);
      }
      if (!jump.active) need = true;
    } else if (travelled > 0.001 && supportLeg !== plantedLeg()) {
      const touch = stampBoot(normal, plantedLeg() === 0 ? 1 : -1, 0.04 + 0.19 * stride.weight);
      audio.step(normal, stride.weight, stride.run, touch);
    }
    view.copy(actor);
    if (wild) {
      setNear(-1);
      return;
    }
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
      if (flight.go || flight.returnTo) {
        actor.slerpQuaternions(flight.walkStart, flight.returnTo || flight.to, t);
        lift = Math.sin(PI * u) * flight.height;
        if (u === 1 && flight.returnTo) homeView = null;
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
    } else stride.reset();
    if (still.matches) tm = 0;
    const damping = still.matches ? 1 : 1 - Math.exp(-7.3 * dt);
    sZoom = mix(sZoom, zoom, damping);
    modeMix = mix(modeMix, Number(follow || focus >= 0), damping);
    peek = mix(peek, Number(focus >= 0), damping);
    composition = mix(composition, Number(posing && focus < 0), damping);
    world.quaternion.copy(view);
    const local = actor.clone().invert(),
      n = front.clone().applyQuaternion(local);
    const elev = floor(n);
    const height = lift + jump.height;
    player.position.copy(n).multiplyScalar(R + elev + height);
    player.scale.setScalar(mix(1.13, WALK_SCALE, modeMix));
    footShadow.position.y = 0.024 - height / player.scale.y;
    footShadow.material.opacity = 0.62 / (1 + height * 3);
    player.quaternion.copy(local).multiply(quat().setFromAxisAngle(X, PI / 2));
    hero.pose(
      tm,
      stride.phase,
      stride.weight,
      heading,
      stride.run,
      follow && !flight && !jump.height ? support : null,
      jump.tuck,
      jump.compression,
    );
    showLaunch(
      !!(
        follow &&
        !inspection &&
        !flight &&
        !paused &&
        focus < 0 &&
        !jump.active &&
        n.distanceTo(front) * R < (atStar ? 1.64 : 1.42)
      ),
    );
    dock.idle(atStar, tm, camera);
    audio.environment(n, modeMix, solar.dark, localWeather);
    boat.quaternion.copy(bob);
    boat.rotateZ(Math.cos(tm * 2.7) * 0.106);

    const k = modeMix,
      visitDistance = mobile
        ? Math.max(17.5, 6.96 / asp)
        : Math.max(10.65, 7.99 / (asp - clamp(w * 0.405, 366, 456) / h)),
      dist =
        mix(
          (wild && !mobile ? 10.3 : 12.4) +
            (mobile && h <= 700 && asp < 0.78 && !inspection ? 2.6 * composition : 0),
          visitDistance,
          peek,
        ) / sZoom;
    const angle = mix(pitch, 0.68, peek);
    cameraLift = mix(cameraLift, elev * (1 - peek) + lift * 0.36, still.matches ? 1 : 1 - Math.exp(-11 * dt));
    const fov = mix(32, mix(46, 41, peek), k);
    camera.fov = fov;
    camera.up.set(0, 1, 0);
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
      0,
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
      peek * x,
      peek * (mobile ? h * (h < 611 ? 0.3 : 0.228) : 0) +
        h * 0.016 * (1 - k) -
        h * (mobile || h < 520 ? 0.018 : 0.049) * k * (1 - composition) * (1 - peek) +
        composition * h * (asp < 0.78 ? (h <= 700 ? -0.013 : 0.026) : 0),
      w,
      h,
    );
    if (inspection && follow) {
      camera.setViewOffset(w, h, 0, -h * (h < 530 ? 0.13 : 0.072), w, h);
    }
    if (inspection && !follow) {
      // Off-axis framing leaves the panel outside the usable part of the view.
      const { right, bottom } = events.insets();
      const width = w - right,
        height = h - bottom;
      if (inspection.close) {
        const { id, yaw, tilt, zoom: lens } = inspection;
        const center =
          R +
          elevation(places[id].n) +
          (id === 0 && lots[0].reward.parent ? 2.89 : [2.62, 2.52, 2.5, 2.38, 2.67, 2.75][id]);
        tempCam.set(0, 0, center);
        camera.fov = 32;
        const distance =
          (Math.max(
            id === 0 && lots[0].reward.parent ? 8.38 : id >= 4 ? 7.88 : 7.33,
            (5.86 * height) / width,
          ) *
            h) /
          height /
          (0.5735 * lens);
        camera.position
          .set(Math.sin(yaw) * Math.cos(tilt), -Math.cos(yaw) * Math.cos(tilt), Math.sin(tilt))
          .multiplyScalar(distance)
          .add(tempCam);
        camera.up.set(0, 0, 1);
        camera.lookAt(tempCam);
      } else {
        camera.position.z =
          R / Math.sin(Math.atan(((0.67 * Math.min(width, height)) / h) * Math.tan((PI * 16) / 180) * sZoom));
        camera.lookAt(tempCam);
      }
      camera.setViewOffset(w, h, right / 2, bottom / 2, w, h);
    }
    if (celebrating) {
      // Travel with the pulse from the central star, then hold the finished facade
      // in the unobstructed space above the two skippable actions.
      const z = celebrating;
      const d = z.travel;
      const height = Math.max(138, h - events.prizeHeight());
      camera.fov = 34;
      tempCam.set(0, -3.29 * (1 - d), R + mix(0.55, z.top, d));
      const angle = mix(1.17, 0.35, d);
      const distance = (Math.max(8.67, (6.42 * height) / w) * h) / height / 0.611;
      camera.position.set(0.13, -Math.cos(angle), Math.sin(angle)).multiplyScalar(distance).add(tempCam);
      camera.up.set(0, 0, 1);
      camera.lookAt(tempCam);
      camera.setViewOffset(w, h, 0, (h - height) * 0.5, w, h);
    }
    camera.updateMatrixWorld();
    // Let distant vegetation fade into the sky without fogging the globe
    // in overview or washing out the portfolio when opening a project.
    scene.fog.near = camera.position.distanceTo(tempCam) + 2.35 + 10 * (1 - k) + 4 * peek;
    if (inspection?.close) scene.fog.near = camera.position.distanceTo(tempCam) + 1.4;
    scene.fog.far = scene.fog.near + 8.5;
    outline.visible = follow && !flight && focus < 0 && k > 0.9;
    threshold.visible = outline.visible && ready(near);
    if (threshold.visible && threshold.parent !== sites[near]) {
      sites[near].add(threshold);
      threshold.position.set(0, 0.815, near === 2 ? 1.605 : 1.31);
    }
  }
  const updatelabels = () => {
    if (focus >= 0 || paused) return;
    const slots = [],
      cpos = camera.position;
    const compact = w < 620 || h < 540;
    const controls = follow ? [] : events.hudBounds();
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
          .multiplyScalar(R + (ready(i) ? [0, 3.33, 3.44, 4.31, 4.88, 5.34][lots[i].level] : 1.91))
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
            w < 520 ? 137 : 93,
            h - (w < 630 ? (h <= 680 ? 236 : 255) : 96),
          );
      }
      if (!follow && !narrow && Math.abs(top.x) > 0.25 && Math.abs(center.y) > 0.25 && w > 890) {
        cx = clamp(cx + Math.sign(top.x) * Math.min(46, h * 0.057), W / 2 + 9, w - W / 2 - 9);
      }

      if (asp > 1.55 && h < 530 && Math.abs(center.y) > 0.25)
        cx = clamp(cx + Math.sign(top.x) * 0.46 * W, W / 2 + 9, w - W / 2 - 9);
      // Avoid covering a building marker with an instrument or touch target.
      const marginX = W / 2 + 9,
        marginY = H / 2 + 11;
      const fits = (x, y) =>
        controls.every(
          (rect) =>
            x <= rect.left - marginX ||
            x >= rect.right + marginX ||
            y <= rect.top - marginY ||
            y >= rect.bottom + marginY,
        );
      if (!fits(cx, cy)) {
        let best = Infinity,
          nextX = cx,
          nextY = cy;
        const trySlot = (x, y) => {
          if (x < marginX || x > w - marginX || y < marginY || y > h - marginY) return;
          const distance = Math.hypot(x - cx, y - cy);
          if (distance >= best || !fits(x, y)) return;
          best = distance;
          nextX = x;
          nextY = y;
        };
        for (const box of controls) {
          trySlot(cx, box.bottom + marginY);
          trySlot(cx, box.top - marginY);
          trySlot(box.right + marginX, cy);
          trySlot(box.left - marginX, cy);
        }
        cx = nextX;
        cy = nextY;
      }
      if (
        Math.abs(top.x) > 1.3 ||
        Math.abs(top.y) > 1.2 ||
        slots.some((a) => Math.abs(a.x - cx) < (a.w + W) / 2 + 3 && Math.abs(a.y - cy) < H + 5)
      ) {
        el.hidden = true;
        continue;
      }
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
      stepTime: target.stepTime ?? stride.phase,
      cameraLift: target.cameraLift ?? cameraLift,
      aspect: target.aspect ?? asp,
    };
  }
  function arrive(saved, animate) {
    resetInput();
    homeView = flight = auto = null;
    focus = -1;
    follow = saved?.follow ?? false;
    posing = saved?.posing ?? false;
    zoom = sZoom = posing && saved.aspect !== asp ? portraitZoom() : (saved?.zoom ?? 1);
    pitch = saved?.pitch ?? (wild ? 0.686 : 0.794);
    heading = saved?.heading ?? PI;
    stride.phase = saved?.stepTime ?? PI / 2;
    cameraLift = saved?.cameraLift ?? 0;
    movementRemainder = peek = 0;
    modeMix = Number(follow);
    composition = Number(posing);
    view.copy(saved?.view || quat());
    actor.copy(saved?.actor || quat());
    near = wild ? -1 : (saved?.near ?? -1);
    events.mode(follow);
    events.proximity(near);
    labels.forEach((label) => label.classList.remove('hot'));
    canvas.style.cursor = follow ? 'crosshair' : 'grab';
    arrival = animate && !still.matches ? stamp() : null;
    paused = covered = false;
  }
  function inspect(id, how) {
    const saved = inspection?.saved ?? bookmark();
    if (how === 'exit') {
      inspection = null;
      arrive(saved, false);
      return;
    }
    inspection = { saved, id, close: how === 'close', yaw: 0.245, tilt: 0.237, zoom: 1 };
    if (how === 'walk') {
      const target = entrance(id);
      arrive(
        {
          actor: target,
          view: target,
          follow: true,
          posing: true,
          zoom: portraitZoom(),
          pitch: 0.655,
          near: id,
          aspect: asp,
        },
        false,
      );
    } else {
      const facing = inspection.close ? look(places[id].n, front.clone().negate()) : quat();
      arrive({ actor: quat(), view: facing }, false);
    }
  }
  function avoidBuild() {
    if (!follow) return;
    auto = null;
    const pos = front.clone().applyQuaternion(actor.clone().invert());
    if (nav.free(pos)) return;
    const i = lots.findIndex((l) => pos.distanceTo(l.solid.n) * R < l.solid.size + 0.18);
    if (i >= 0) inspect(i, 'walk');
  }
  function celebrate(i, grow, upgrade = false) {
    const saved = bookmark();
    // A student might be standing on the very plot about to grow.
    const n = front.clone().applyQuaternion(saved.actor.clone().invert());
    if (grow && n.distanceTo(places[i].n) * R < lots[i].solid.size + 0.18) {
      saved.actor = entrance(i);
      if (saved.follow) {
        saved.view = saved.actor.clone();
        saved.near = i;
      }
    }
    const target = look(places[i].n, front.clone().negate());
    arrive({ actor: entrance(i), view: target }, false);
    celebrating = { travel: 1, top: lots[i].level >= 4 ? 2.77 : 2.08 };
    paused = true;
    const node = grow ? lots[i].structure : lots[i].reward;
    player.visible = false;
    // Keep the doorway still during an upgrade. Only the upper structure
    // unfolds. Capture original coordinates for exact restoration on skip.
    const areas = [];
    if (upgrade && !still.matches) {
      for (const obj of node.children) {
        const pos = obj.geometry?.attributes.position;
        if (pos) areas.push([pos, pos.array.slice()]);
      }
    }
    const finish = () => {
      for (const [pos, orig] of areas) {
        pos.array.set(orig);
        pos.needsUpdate = true;
      }
      for (const m of node.children) m.visible = true;
      effects.facade(i, true);
      node.scale.setScalar(1);
      pulse.visible = false;
      dust.removeFromParent();
      reveal = null;
      need = true;
    };
    if (!still.matches) {
      sites[i].add(dust);
      reveal = { start: stamp(), node, areas, upgrade, finish, i };
      effects.facade(i, false);
    }
    return () => {
      finish();
      celebrating = false;
      player.visible = true;
      arrive(saved, false);
    };
  }
  function construction(tm) {
    const { node, areas, upgrade, finish, i } = reveal;
    const t = still.matches ? 1 : clamp((tm - reveal.start) / 2.12, 0, 1);
    celebrating.travel = ease(clamp((t - 0.135) / 0.332, 0, 1));
    pulse.visible = t < 0.436;
    if (pulse.visible)
      pulse.children.forEach((s, j) => {
        const u = clamp((t - j * 0.013) / 0.315, 0, 1),
          n = paths[i](u);
        s.position.copy(n).multiplyScalar(R + elevation(n) + 0.317);
      });
    const rise = ease(clamp((t - 0.279) / 0.455, 0, 1));
    if (upgrade) {
      for (const [pos, orig] of areas) {
        for (let j = 1; j < orig.length; j += 3)
          if (orig[j] > 1.91) pos.array[j] = 1.91 + (orig[j] - 1.91) * rise;
        pos.needsUpdate = true;
      }
    } else {
      const width = 0.77 + 0.23 * rise;
      node.scale.set(width, 0.025 + 0.975 * rise, width);
    }
    for (const obj of node.children) {
      if (obj.isGroup || obj.material?.isMeshBasicMaterial) obj.visible = rise > 0.89;
    }
    if (rise > 0.89) effects.facade(i, true);
    dust.position.y = t * 1.25 - 0.71;
    dust.rotation.y = 0.49 * t;
    dust.children.forEach((s, j) => {
      const u = clamp((t - 0.458 - (j % 4) * 0.047) * 2.5, 0, 1);
      s.scale.setScalar(Math.sin(PI * u));
    });
    if (t === 1) finish();
    need = true;
  }
  const lastView = quat(),
    lastProjection = new T.Matrix4(),
    lastCamera = new T.Matrix4();
  const invalidate = () => {
    need = true;
  };
  still.addEventListener('change', () => {
    // No frames were submitted during the reduced-motion idle period.
    last = stamp();
    invalidate();
  });
  document.fonts.ready.then(invalidate);
  function resetInput() {
    jump.reset();
    canvas.style.cursor = follow ? 'crosshair' : 'grab';
    stride.reset();
    lastDirection.set(0, 0);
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
    audio.flight(null);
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
    if (document.hidden || contextLost) return;
    if (covered) {
      if (!need && !cruise && !course) return;
      need = false;
      last = tm;
      r.clear();
      if (course) {
        const { pilot, reached } = steerFlight(course, dt);
        audio.flight(pilot, course.ready?.id, course.external);
        space.draw(r, w, h, course);
        if (reached) entryView = space.capture(r, w, h, course.target);
        if (!course.external) cabin.draw(r, w, h, tm, pilot);
        if (reached) course.arrive();
      } else if (cruise) {
        const t = tm - cruise.start;
        const u = Math.min(t / cruise.duration, 1);
        const speed = ease(Math.min(u * 4, 1));
        audio.flight({ thrust: speed, warp: speed });
        cabin.draw(r, w, h, tm, {
          text: cruise.title,
          level: 1,
          thrust: 0.26 + 0.74 * speed,
          warp: speed,
          bank: Math.sin(u * PI) * 0.5,
          glint: Math.sqrt(u),
        });
      } else cabin.draw(r, w, h, tm, { text: 'Навигация', level: 1, thrust: 0.26 });
      return;
    }
    if (reveal) construction(tm);
    const idle =
      !need &&
      !clock?.changing &&
      !sequence &&
      !flight &&
      arrival === null &&
      !contacts.size &&
      !keys.size &&
      !auto &&
      !jump.active &&
      stride.weight < 0.001 &&
      !stick[0] &&
      !stick[1] &&
      Math.abs(zoom - sZoom) < 0.002 &&
      Math.abs(modeMix - Math.round(modeMix)) < 0.002;
    if (!idle) idleSince = tm;
    // Reduced motion holds all animations at t=0. Allow proximity and pose
    // to settle after a flight, then stop submitting duplicate GPU work.
    if (
      idle &&
      !aim &&
      (tm - last < (paused ? 1 / 18 : 1 / 36) || (still.matches && (!follow || tm - idleSince > 0.3)))
    )
      return;
    const elapsed = tm - last;
    last = tm;
    const hold = paused || !!sequence;
    if (localWeather) events.advanceWeather(localWeather.id);
    const changing = localWeather && weatherAmount !== localWeather.amount;
    if (changing) {
      if (weatherAmount > 0.15 !== localWeather.active) events.weatherChanged();
      weatherAmount = localWeather.amount;
    }
    const moved = clock?.tick(elapsed, hold, still.matches);
    if (moved || changing) {
      solar = clock.light;
      illuminate(solar, wild?.region.id, localWeather);
    }
    if (moved) {
      events.timeChanged();
      if (!clock.changing && (!clock.auto || still.matches)) need = true;
    }
    const zoomChanging = Math.abs(zoom - sZoom) >= 0.002;
    let reached = false;
    if (sequence) {
      reached = dock.tick(tm - sequence.start, camera, tempCam, w, h);
      scene.fog.near = camera.position.distanceTo(tempCam) + 4.5;
      scene.fog.far = scene.fog.near + 17;
    } else pose(dt, tm);
    const cover = localWeather?.cover ?? 0;
    const haze = cover * modeMix;
    scene.fog.near -= 2.45 * haze;
    scene.fog.far -= 3.36 * haze;
    surfaceFrame(localWeather, solar, still.matches, player.visible && !sequence ? player.position : null);
    showers.tick(localWeather, solar.dark, modeMix, dock.orbit);
    weatherTime(still.matches ? 0 : tm, solar.dark, solar.dusk + 0.5 * solar.dawn, localWeather);
    grass.tick(
      still.matches ? 0 : tm,
      camera,
      world.quaternion,
      player.visible && !sequence ? player.position : null,
    );
    if (wild) {
      const t = still.matches ? 0 : tm;
      wild.tick(t, localWeather?.amount ?? 0);
      if (localWeather) {
        wild.tracks?.tick(localWeather, solar.dark);
        wild.litter?.tick(localWeather, solar.dark);
      }
      skyDetails.tick(t);
    } else {
      effects.tick(tm, modeMix > 0.2, still.matches);
      season(still.matches ? 0 : tm, solar, camera, modeMix > 0.19);
    }
    if (
      need ||
      clock?.changing ||
      (!still.matches && tm - lastWindShadow > (compactGPU ? 0.19 : 0.115)) ||
      sequence ||
      // Refresh once after zoom settles, using the final visible geometry.
      (zoomChanging && Math.abs(zoom - sZoom) < 0.002) ||
      lastShadow.angleTo(world.quaternion) > 0.001 ||
      flight ||
      jump.active ||
      stride.weight > 0.001 ||
      Math.abs(peek - Math.round(peek)) > 0.01
    ) {
      r.shadowMap.needsUpdate = true;
      lastShadow.copy(world.quaternion);
      lastWindShadow = tm;
    }
    const refreshLabels =
      need ||
      (!follow &&
        (!lastView.equals(view) ||
          !lastCamera.equals(camera.matrixWorldInverse) ||
          !lastProjection.equals(camera.projectionMatrix)));
    need = false;
    if (previewCanvas) portrait(previewCanvas);
    r.clear();
    const sunUV = sky(
      r,
      w,
      h,
      still.matches ? 0 : tm,
      solar,
      camera,
      world.quaternion,
      sequence ? 1 : modeMix,
      dock.orbit,
      wild?.region.id,
      localWeather,
    );
    r.clearDepth();
    r.render(scene, camera);
    if (!sequence && solar.sun > 0)
      shafts(r, sunUV, solar, modeMix * (1 - cover) ** 2, still.matches ? 0 : tm);
    if (sequence) {
      const pilot = dock.pilot;
      audio.flight(pilot);
      if (pilot) {
        if (!document.body.dataset.pilot) pilotMode(sequence.out ? 'launch' : 'landing');
        if (sequence.approach) space.blend(r, tm - sequence.start);
        cabin.draw(r, w, h, tm, pilot);
      } else if (document.body.dataset.pilot) pilotMode(null);
    }
    if (aim && !contacts.size) {
      let hit = screen(...aim);
      canvas.style.cursor =
        typeof hit === 'number' || hit === 'launch' ? 'pointer' : follow ? 'crosshair' : 'grab';
      labels.forEach((l, i) => l.classList.toggle('hot', hit === i));
      aim = null;
    }
    if (refreshLabels && !wild) {
      updatelabels();
      lastView.copy(view);
      lastCamera.copy(camera.matrixWorldInverse);
      lastProjection.copy(camera.projectionMatrix);
    }
    if (sequence && (reached || still.matches)) sequence.done();
  }
  function rocketScene(out, label, done, approach) {
    const saved = bookmark();
    if (!out) {
      // The first pose samples the landing site before the next animation frame.
      // Keep the ground bus closed until the pilot actually leaves the cabin.
      audio.flight({ thrust: 1, warp: 0.77 });
      arrive({ follow: true, cameraLift: floor(front) }, false);
      pose(0, stamp());
    }
    resetInput();
    showLaunch(false);
    paused = true;
    outline.visible = threshold.visible = false;
    dock.start(out, camera, label, approach, approach && wild ? entryView : null);
    entryView = null;
    if (approach) pilotMode('landing');
    sequence = { start: stamp(), done, out, approach };
    return () => {
      sequence = null;
      pilotMode(null);
      dock.stop();
      arrive(saved, false);
    };
  }
  apply(events.profile, events.levels, events.theme, null, events.profile, events.empty);
  frame();
  return {
    apply,
    rocketScene,
    get atStar() {
      return atStar;
    },
    celebrate,
    inspect,
    avoidBuild,
    bookmark,
    arrive,
    fly(state) {
      space ??= flightSpace(makeShip);
      space.prepare(state.worlds);
      course = state;
      covered = true;
      pilotMode('orbit');
      resetInput();
    },
    cover(value, title, duration) {
      course = null;
      covered = value;
      cruise = title ? { title, duration, start: stamp() } : null;
      pilotMode(value ? (title ? 'cruise' : 'map') : null);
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
    setClock,
    keys,
    get near() {
      return near;
    },
    get walking() {
      return follow;
    },
    jump() {
      if (follow && !paused && !covered && !contextLost && focus < 0) {
        jump.request();
        need = true;
      }
    },
    setStick(x, y) {
      stick = [x, y];
    },
    pause(v) {
      paused = v;
      jump.reset();
      stride.reset();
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

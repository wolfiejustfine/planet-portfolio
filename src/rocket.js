import * as T from 'three';
import { PI, R, tau, v, group, mesh, ball, box, cyl, solid, star, hoop, bake, special } from './shapes.js';
import { approachHeight } from './orbit.js';
import { WALK_SCALE } from './gait.js';
import { softMap } from './paint.js';

const { lerp: mix, clamp, smoothstep: smooth } = T.MathUtils;
const red = '#f5433b',
  cherry = '#c72e43',
  enamel = '#fff6e5',
  blue = '#293979',
  gold = '#ffb737';
const port = 1.65,
  radius = 0.705,
  seatDepth = 0.083;
const luminous = (color) => special(new T.MeshBasicMaterial({ color }), false);
const haze = (color, opacity) =>
  new T.MeshBasicMaterial({
    color,
    transparent: true,
    depthWrite: false,
    opacity,
    side: T.DoubleSide,
  });
function turn(parent, color, profile) {
  return mesh(
    parent,
    new T.LatheGeometry(
      profile.map(([r, y]) => new T.Vector2(r, y)),
      56,
    ),
    color,
  );
}

// Cut a circular opening out of the curved pressure hull. The walking rig
// can pass through it and sit behind the glass with its original hairstyle.
function cabin(parent) {
  const pos = [],
    ids = [],
    sides = 48;
  for (let j = 0; j <= 32; j++) {
    const a = (PI * j) / 32;
    const edge = Math.asin((0.463 * Math.sin(a)) / radius);
    for (let i = 0; i <= sides; i++) {
      const t = mix(edge, tau - edge, i / sides);
      const n = pos.length / 3;
      pos.push(radius * Math.sin(t), port - 0.463 * Math.cos(a), radius * Math.cos(t));
      if (i && j) ids.push(n - sides - 2, n - sides - 1, n, n - sides - 2, n, n - 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(ids);
  g.computeVertexNormals();
  mesh(parent, g, enamel);
  ball(parent, '#142553', 0, port, -0.37, 0.546, 0.62, 0.196, 28);
  // Face the tapered sleeve inward so the aperture stays open.
  const lip = turn(parent, blue, [
    [0.431, 0.12],
    [0.465, -0.125],
  ]);
  lip.position.set(0, port, 0.641);
  lip.rotation.x = PI / 2;
  hoop(parent, blue, 0, port, 0.654, 0.478, 0.086, 48);
  hoop(parent, gold, 0, port, 0.738, 0.47, 0.043, 50);
  hoop(parent, '#ffc999', 0, port, 0.757, 0.437, 0.016, 48);
  for (let j = 0; j < 12; j++) {
    const a = (j * tau) / 12;
    ball(parent, enamel, 0.478 * Math.sin(a), port + 0.478 * Math.cos(a), 0.778, 0.016, 0.016, 0.011, 7);
  }
  for (const s of [-1, 1]) {
    const band = group(parent);
    band.rotation.y = s * 1.31;
    star(band, gold, 0, port, 0.697, 0.154);
    for (let i = 0; i < 3; i++) box(band, blue, 0, 1.87 + i * 0.063, 0.701, 0.21, 0.033, 0.022, 0.01);
  }
}
export function makeShip(root) {
  const ship = group(root),
    shell = group(ship);
  const ice = luminous('#8effff');
  turn(shell, blue, [
    [0, 0.12],
    [0.386, 0.12],
    [0.408, 0.16],
    [0.299, 0.42],
    [0.32, 0.5],
  ]);
  turn(shell, ice, [
    [0.38, 0.17],
    [0.405, 0.17],
    [0.392, 0.21],
    [0.32, 0.21],
  ]);
  turn(shell, gold, [
    [0.27, 0.32],
    [0.38, 0.34],
    [0.4, 0.42],
    [0.32, 0.48],
  ]);
  turn(shell, red, [
    [0.31, 0.408],
    [0.42, 0.416],
    [0.506, 0.53],
    [0.587, 0.712],
    [0.565, 0.753],
  ]);
  turn(shell, enamel, [
    [0.563, 0.697],
    [0.653, 0.916],
    [0.69, 1.05],
    [radius, port - 0.463],
  ]);
  turn(shell, enamel, [
    [radius, port + 0.463],
    [0.691, 2.257],
    [0.634, 2.483],
    [0.593, 2.581],
  ]);
  turn(shell, red, [
    [0.603, 2.565],
    [0.574, 2.659],
    [0.471, 2.86],
    [0.307, 3.073],
    [0.154, 3.213],
    [0.051, 3.262],
    [0, 3.267],
  ]);
  for (const [y, r, t, c] of [
    [2.568, 0.602, 0.022, gold],
    [2.453, 0.638, 0.02, red],
    [0.72, 0.575, 0.023, gold],
    [0.9, 0.65, 0.029, red],
    [0.48, 0.465, 0.026, cherry],
  ])
    hoop(shell, c, 0, y, 0, r, t, 48).rotation.x = PI / 2;
  ball(shell, gold, 0, 3.263, 0, 0.081);
  ball(shell, ice, 0, 3.301, 0, 0.055);
  cabin(shell);
  for (const s of [-1, 1]) {
    const base = group(shell);
    if (s < 0) base.rotation.y = PI;
    const fin = solid(
      base,
      red,
      [
        [0.45, 0.65],
        [0.614, 1.147],
        [0.827, 1.021],
        [1.013, 0.831],
        [1.143, 0.52],
        [1.164, 0.109],
        [1.12, 0.054],
        [1.023, 0.054],
        [0.886, 0.323],
        [0.647, 0.499],
      ],
      0.24,
      0.043,
    );
    fin.position.z = -0.12;
    ball(base, cherry, 1.088, 0.096, 0, 0.152, 0.117, 0.202, 16);
    cyl(base, blue, 1.087, 0.017, 0, 0.137, 0.155, 0.12, 24);
    cyl(base, gold, 1.087, 0.038, 0, 0.144, 0.15, 0.034, 24);
    const trim = solid(
      base,
      enamel,
      [
        [0.895, 0.605],
        [1.084, 0.665],
        [1.12, 0.54],
        [0.963, 0.484],
      ],
      0.014,
      0.01,
    );
    trim.position.z = s > 0 ? 0.16 : -0.174;
    ball(base, '#ffb536', 0.79, 0.847, s * 0.163, 0.093, 0.093, 0.03);
    ball(base, ice, 0.79, 0.847, s * 0.188, 0.061, 0.061, 0.016);
  }
  star(shell, gold, 0, 2.329, 0.68, 0.106);
  bake(shell);
  const hinge = group(ship, 0.51, port, 0.8);
  const lid = group(hinge, -0.51);
  hoop(lid, '#47bcdc', 0, 0, 0, 0.424, 0.025, 48);
  hoop(lid, '#dcfaff', 0, 0, 0.013, 0.407, 0.01, 48);
  cyl(lid, blue, 0.506, 0, 0, 0.055, 0.055, 0.259, 12);
  for (const s of [-1, 1]) cyl(lid, gold, 0.506, s * 0.106, 0, 0.061, 0.061, 0.046, 12);
  const reflection = luminous('#f0ffff');
  ball(lid, reflection, -0.226, 0.249, 0.148, 0.081, 0.025, 0.018).rotation.z = 0.69;
  ball(lid, reflection, -0.309, 0.149, 0.15, 0.028);
  bake(lid);
  const glass = mesh(lid, new T.SphereGeometry(0.412, 36, 14, 0, tau, 0, PI / 2), haze('#65e7ff', 0.128));
  glass.rotation.x = PI / 2;
  glass.scale.y = 0.56;
  glass.material.side = T.FrontSide;
  glass.castShadow = false;
  const fire = group(ship, 0, 0.14);
  for (const [color, r, length] of [
    ['#ff8032', 0.337, 1.75],
    ['#ffdb3d', 0.272, 1.29],
    ['#fffccd', 0.188, 0.87],
  ]) {
    const tongue = turn(fire, haze(color, 0.63), [
      [0, -length],
      [r * 0.75, -length * 0.45],
      [r, -0.128],
      [r * 0.92, 0],
    ]);
    tongue.castShadow = false;
  }
  const jetGlow = new T.Sprite(
    new T.SpriteMaterial({
      map: softMap(),
      color: '#ffbb4e',
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  fire.add(jetGlow);
  jetGlow.scale.setScalar(1.7);
  jetGlow.position.y = -0.32;
  return { ship, shell, hinge, fire };
}

// Everything is built once, outside terrain picking, collision and the six lots.
// Local +Y points up from the star and +Z points towards the front camera.
export function spaceport(world, player, hero, shadow, audio) {
  const pad = group(world, 0, 0, R + 0.172);
  pad.rotation.x = PI / 2;
  const stage = group(pad),
    marker = group(pad);
  stage.visible = marker.visible = false;
  const { ship, shell, hinge, fire } = makeShip(stage);
  hinge.name = 'hatch';
  fire.name = 'plume';
  const lamp = new T.PointLight('#ffefd6', 0, 4, 1.3);
  lamp.name = 'cabin light';
  lamp.position.set(0, 1.83, 1.55);
  ship.add(lamp);

  const beacon = group(marker);
  for (const item of shell.children) {
    const ghost = new T.Mesh(item.geometry, haze('#5bf4ff', 0.66));
    ghost.material.side = T.FrontSide;
    beacon.add(ghost);
  }
  hoop(beacon, luminous('#ffffff'), 0, port, 0.799, 0.424, 0.064, 28);
  const outline = luminous('#bafffc');
  for (const [y, r] of [
    [0.73, 0.585],
    [2.56, 0.6],
  ])
    hoop(beacon, outline, 0, y, 0, r, 0.029, 30).rotation.x = PI / 2;
  const base = hoop(marker, luminous('#97ffff'), 0, 0.024, 0, 0.835, 0.023, 48);
  base.rotation.x = PI / 2;
  const projected = cyl(marker, haze('#62fbff', 0.09), 0, 1.09, 0, 0.39, 0.095, 2.14, 24);
  projected.castShadow = false;
  beacon.scale.setScalar(0.274);

  const rings = [0.78, 1.13, 1.53].map((r, j) => {
    const parent = group(stage, 0, 0.025 + j * 0.01, 0);
    const material = luminous(j === 1 ? '#fff5b0' : '#ffb82b');
    for (let i = 0; i < 5; i++) {
      const pivot = group(parent);
      pivot.rotation.y = (i * tau) / 5;
      hoop(pivot, material, 0, 0, 0, r, 0.021, 22, 1.056).rotation.x = PI / 2;
      star(pivot, material, r, 0.01, 0.08, 0.081).rotation.x = -PI / 2;
    }
    return bake(parent);
  });
  const column = cyl(stage, haze('#91fcff', 0), 0, 2.8, 0, 0.57, 1.22, 5.6, 42);
  column.castShadow = false;
  const motes = group(stage),
    bright = luminous('#fff6a6');
  for (let i = 0; i < 23; i++) {
    const a = 2.4 * i;
    const o = star(motes, bright, 1.41 * Math.cos(a), 0, 1.41 * Math.sin(a), 0.027 + 0.019 * (i % 4));
    o.rotation.z = a;
    o.castShadow = false;
  }
  const vapor = group(stage);
  const white = haze('#fff4dd', 0.7);
  white.side = T.FrontSide;
  for (let i = 0; i < 18; i++) {
    const puff = ball(vapor, white, 0, 0, 0, 1, 1, 1, 10);
    puff.castShadow = false;
  }
  const stars = document.querySelector('#specks');
  let takeoff,
    initial,
    lastTime,
    caption,
    status,
    orbit = 0;
  const zero = new T.Quaternion(),
    target = v(),
    orientation = new T.Quaternion();
  const upright = new T.Quaternion().setFromAxisAngle(v(1, 0, 0), PI / 2);
  const liftOff = 3.22,
    flightTime = 2.45,
    touchDown = 1.03;
  const pilot = { text: '', level: 0, thrust: 0, warp: 0, bank: 0, glint: 0 };
  let inside = false,
    inbound = false;

  const observer = v();
  function idle(active, t, camera) {
    marker.visible = active;
    if (!active) return;
    beacon.position.set(0, 1.72 + 0.093 * Math.sin(3 * t), 0);
    observer.copy(camera.position).applyQuaternion(orientation.copy(world.quaternion).invert());
    beacon.rotation.y = Math.atan2(observer.x, -observer.y) + 0.4 * Math.sin(1.7 * t);
    beacon.rotation.z = -0.26;
    base.material.color.setRGB(0.38 + 0.22 * Math.cos(t * 3), 0.98, 1);
  }
  function start(out, camera, label, approach, descent) {
    inbound = approach;
    if (inbound) stars.style.setProperty('--orbit', 1);
    takeoff = out;
    status = label;
    lastTime = -1;
    caption = '';
    initial = {
      descent,
      camera: camera.position.clone(),
      fov: camera.fov,
      angle: camera.quaternion.clone(),
      world: world.quaternion.clone(),
      actor: player.quaternion.clone(),
      scale: player.scale.x,
      radius: player.position.length(),
      facing: 0.88 + T.MathUtils.euclideanModulo(hero.body.rotation.y - 0.88 + PI, tau) - PI,
    };
    marker.visible = false;
    stage.visible = true;
    lamp.visible = true;
    shadow.visible = false;
  }
  function say(text) {
    if (caption !== text) status((caption = text));
  }
  function tick(elapsed, camera, focus, w, h) {
    const out = takeoff;
    // Touchdown and its exit choreography are timed from the same instant.
    const t = out ? elapsed : elapsed - flightTime + touchDown;
    inside = out ? t >= 2.82 : t < 1.15;
    player.visible = !inside;
    const intro = out ? 1 - smooth(t, 0, 0.73) : 0;
    const end = out ? 0 : smooth(t, 2.29, 3.08);
    // Time on the pad runs forward for boarding and backward for disembarking.
    const padTime = out ? t : 3.72 - 1.09 * t;
    const appear = smooth(padTime, 0.64, 1.39);
    const aboard = smooth(padTime, 1.72, 2.45);
    const hatch = smooth(padTime, 1.19, 1.73) - smooth(padTime, 2.41, 2.81);
    const jumping = clamp((padTime - 1.72) / 0.73, 0, 1);
    const arc = 4 * jumping * (1 - jumping);
    const seat = smooth(padTime, 2.32, 2.52);
    const progress = clamp((out ? t - liftOff : touchDown - t) / flightTime, 0, 1);
    const altitude = inbound ? approachHeight(w / h) * progress ** 2 : 78 * progress ** 2.6;
    const burn = out ? smooth(t, 2.99, 3.26) : 1 - smooth(t, 0.93, 1.15);
    const push = out
      ? 0.065 * Math.sin(PI * smooth(t, 3.05, 3.34))
      : 0.052 * Math.sin(PI * smooth(t, 1.03, 1.27));
    const settle = out ? 0 : Math.sin(PI * smooth(t, 1.08, 1.34)) * 0.065;
    ship.position.y = altitude + push + settle + (1 - appear) * 0.39;
    ship.scale.setScalar(appear);
    ship.visible = !inside && appear > 0.001;
    hinge.rotation.y = hatch * 1.94;
    // Dim the cabin light as the traveller passes directly beneath it.
    lamp.intensity = appear * 2.04 * (1 - 0.94 * (smooth(padTime, 1.91, 2.15) - smooth(padTime, 2.23, 2.41)));
    fire.visible = burn > 0.01;
    fire.scale.y = (1.03 + 0.11 * Math.sin(43 * t)) * burn;

    // Swing the camera towards the star before the rocket occupies the pad.
    world.quaternion.copy(zero).slerp(initial.world, intro);
    const shift = 1 - aboard;
    const approach = out ? 1 - smooth(t, 0.05, 0.69) : 0;
    const walkOff = out ? 0 : smooth(t, 2.35, 3.05);
    const x = -1.375 * (1 - walkOff) * (1 - smooth(jumping, 0, 0.82));
    // Lead with the feet, then straighten up inside the hatch. Keep the
    // head centred on the porthole as the pilot settles into the seat.
    const tip = 0.82 * smooth(padTime, 1.97, 2.2) * (1 - smooth(padTime, 2.2, 2.43));
    const scale = mix(WALK_SCALE, 0.95, seat);
    const rise = clamp((padTime - 1.72) / 0.46, 0, 1);
    const jumpY = -0.104 + 1.4 * rise * (2 - rise);
    const z = mix(0.61 + 0.682 * arc, seatDepth, smooth(padTime, 2.025, 2.355)) - 0.61 * walkOff;
    const y =
      ship.position.y * aboard + mix(jumpY, port - 1.37 * scale * Math.cos(tip), smooth(padTime, 2.18, 2.31));
    const norm = v(x, -z, R + 0.172 + y);
    orientation.copy(upright).slerp(initial.actor, approach);
    player.quaternion.copy(orientation);
    player.rotateX(tip);
    player.position.copy(norm);
    if (approach)
      player.position
        .set(0, 1, 0)
        .applyQuaternion(player.quaternion)
        .multiplyScalar(mix(norm.length(), initial.radius, approach) + 0.58 * Math.sin(PI * approach));
    player.scale.setScalar(mix(scale, initial.scale, approach));
    const heading = mix((0.88 + 0.52 * arc) * shift + walkOff * 2.26, initial.facing, approach);
    const walk = out ? 0 : Math.sin(PI * walkOff);
    hero.pose(
      t,
      t * 15,
      walk,
      heading,
      0,
      null,
      0.91 * arc,
      0.54 * Math.sin(PI * smooth(padTime, 1.51, 1.85)),
    );
    shadow.visible = aboard < 0.7;
    shadow.position.y = 0.016 - Math.max(0, y + 0.103) / player.scale.x;
    shadow.material.opacity = 0.58 * shift;

    const magic = smooth(padTime, 0.49, 0.94) * (1 - smooth(padTime, 1.48, 2.12));
    column.material.opacity = 0.22 * magic;
    column.visible = motes.visible = magic > 0.001;
    column.scale.x = column.scale.z = 0.97 + 0.077 * Math.sin(t * 23);
    motes.rotation.y = t * 1.63;
    motes.children.forEach((s, i) => {
      const u = (t * 0.89 + i * 0.618) % 1;
      s.position.y = 0.12 + u * 3.49;
      s.scale.setScalar(magic * Math.sin(PI * u));
    });
    rings.forEach((o, j) => {
      const sz = smooth(padTime, 0.39 + j * 0.079, 0.91 + j * 0.12);
      o.visible = sz > 0.001;
      o.scale.setScalar(sz);
      o.rotation.y = (j % 2 ? -1 : 1) * t * (2.45 - 0.51 * j);
    });
    const smoke = out ? clamp((t - 3.09) / 1.06, 0, 1) : clamp((t - 0.78) / 0.89, 0, 1);
    vapor.visible = smoke > 0 && smoke < 1;
    white.opacity = 0.83 * (1 - smooth(smoke, 0.31, 1));
    if (vapor.visible)
      vapor.children.forEach((p, i) => {
        const a = i * 2.4,
          u = smooth(smoke, 0.023 * (i % 5), 1);
        const r = 0.38 + u * (1.63 + (i % 4) * 0.35);
        p.position.set(r * Math.cos(a), 0.065 + u * (0.39 + 0.046 * (i % 8)), r * Math.sin(a));
        p.scale.setScalar((0.29 + 0.05 * (i % 5)) * Math.sin(PI * Math.sqrt(u)));
      });

    const threshold = out ? 1.72 : 1.24;
    if (lastTime >= 0 && lastTime < threshold && t >= threshold) out ? audio.jump() : audio.land();
    if (lastTime >= 0 && lastTime < 2.8 && t >= 2.8 && out) audio.door();
    lastTime = t;
    if (inside) {
      // The visor replaces the exterior hull. Start at eye level on the pad,
      // rise past the buildings, then bank into an arc above the plaza.
      const rise = ship.position.y;
      const bend = smooth(progress, 0.04, 0.74);
      const bank = Math.sin(progress * PI) * (out ? 1 : -1);
      const pad = R + 0.172;
      camera.position.set(-rise * 0.24 * bend, -seatDepth + rise * (0.35 + 0.59 * bend), pad + port + rise);
      target.set(0, -6.5 * (1 - smooth(progress, 0.02, 0.49)), pad * (1 - smooth(progress, 0.3, 0.76)));
      camera.up.set(0, 0, 1);
      camera.lookAt(target);
      camera.rotateZ(0.082 * bank);
      // The planet drops beneath the canopy as we point towards the stars.
      if (out) camera.rotateX(1.09 * smooth(progress, 0.74, 1));
      camera.fov = 61 + 8 * bend + 17 * (1 - smooth(w / h, 0.48, 1.3));
      if (initial.descent) {
        initial.descent(camera, target, progress, pad, port);
        camera.rotateZ(0.055 * bank);
      }
      camera.setViewOffset(w, h, 0, h * 0.081, w, h);
      camera.updateMatrixWorld();
      focus.copy(target);
      orbit = smooth(progress, 0.27, 0.68);
      stars.style.setProperty('--orbit', orbit);
      pilot.glint = out || inbound ? 0 : 1 - smooth(elapsed, 0, 0.45);
      pilot.text = out
        ? t < liftOff
          ? 'К старту!'
          : progress < 0.8
            ? 'Взлёт'
            : 'На орбите'
        : progress > 0.34
          ? 'Снижение'
          : t < touchDown
            ? 'Посадка'
            : 'На месте!';
      pilot.level = progress;
      pilot.thrust = out
        ? 0.12 + 0.83 * smooth(t, 2.88, 3.98) - 0.57 * smooth(progress, 0.89, 1)
        : 0.15 + 0.85 * progress;
      pilot.warp = out
        ? smooth(progress, 0.79, 0.92) * (1 - 0.63 * smooth(progress, 0.92, 1))
        : 0.77 * (1 - smooth(elapsed, 0, 0.61));
      pilot.bank = bank;
      say(pilot.text);
      return out && progress >= 1;
    }
    orbit = 0;
    stars.style.removeProperty('--orbit');
    say(
      out
        ? t < 1.53
          ? 'Вызываем ракету'
          : 'Экипаж на борт!'
        : t < 2.4
          ? 'Мягкая посадка!'
          : 'Можно гулять!',
    );
    const wide = w / h;
    const frame = mix(1.04, h < 530 ? 0.93 : 0.844, smooth(padTime, 1.58, 2.92));
    const cameraRange = Math.max(7.5, 5.65 / wide) * frame;
    const angle = 0.194 - 0.142 * smooth(padTime, 1.4, 2.65);
    const azimuth = -0.178 * (1 - smooth(padTime, 1.53, 2.83));
    target.set(-0.275 * shift, 0, R + 0.172 + 1.565);
    camera.position
      .set(Math.sin(azimuth) * Math.cos(angle), -Math.cos(azimuth) * Math.cos(angle), Math.sin(angle))
      .multiplyScalar(cameraRange)
      .add(target);
    camera.up.set(0, 0, 1);
    camera.lookAt(target);
    camera.position.lerp(initial.camera, intro + end);
    camera.quaternion.slerp(initial.angle, intro + end);
    camera.fov = mix(36, initial.fov, intro + end);
    camera.setViewOffset(w, h, 0, -0.024 * h * (1 - intro - end), w, h);
    camera.updateMatrixWorld();
    focus.copy(target);
    return !out && t >= 3.08;
  }
  function stop() {
    player.visible = true;
    inside = false;
    orbit = 0;
    stars.style.removeProperty('--orbit');
    stage.visible = false;
    shadow.visible = true;
  }
  return {
    idle,
    start,
    tick,
    stop,
    beacon,
    get pilot() {
      return inside ? pilot : null;
    },
    get orbit() {
      return orbit;
    },
  };
}

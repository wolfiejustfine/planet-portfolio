import { Vector3, MathUtils } from 'three';
import { groundName } from './skywatch.js';
const { clamp, damp } = MathUtils;

// One stationary neighbourhood. The first launch is at the origin looking
// along -Z. Nothing is re-positioned when the pilot turns or changes target.
export const system = {
  home: [[-14.4, -14.5, -12.78], 10.4, '#aaff91'],
  amber: [[-36, 10, -79], 9.1, '#ffc35d'],
  aurora: [[22, -0.5, -50], 9.65, '#76fbff'],
  ocean: [[67, 10, 1], 10.0, '#52deff'],
  neon: [[36, -10, 62], 8.7, '#ec94ff'],
  fantasy: [[-32, 14, 66], 10.6, '#ffabea'],
  magma: [[-64, -5, 4], 9.25, '#ff8352'],
};

const wrap = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));
const vec = () => new Vector3();
const yawOf = (a) => Math.atan2(a.x, -a.z);
const pitchOf = (a) => Math.atan2(a.y, Math.hypot(a.x, a.z));
const delta = vec(),
  towards = vec(),
  tangent = vec(),
  axis = vec();
const keepClear = 1.84;
const limit = 235;

export function createFlight(current, details = {}) {
  const worlds = Object.entries(system).map(([id, [p, r, tint]]) => ({
    id,
    center: new Vector3(...p),
    r,
    tint,
    title: id,
    ...details[id],
  }));
  const start = worlds.find((w) => w.id === current);
  const inward = start.center.clone().normalize().negate();
  const pos = current === 'home' ? vec() : start.center.clone().addScaledVector(inward, start.r * 2.35);
  const yaw = current === 'home' ? 0 : yawOf(inward);
  const pitch = current === 'home' ? 0 : pitchOf(inward);
  return {
    worlds,
    current,
    pos,
    front: vec(),
    yaw,
    pitch,
    aimYaw: yaw,
    aimPitch: pitch,
    speed: 1.55,
    turn: 0,
    bank: 0,
    time: 0,
    flow: 0,
    keys: new Set(),
    target: null,
    orbit: false,
    ready: null,
    focus: null,
    orbitAxis: vec(),
  };
}

export function steerTo(s, world, orbit = false) {
  s.target = world;
  s.orbit = orbit;
  s.aimYaw = s.yaw;
  s.aimPitch = s.pitch;
  if (orbit) {
    // Circle in the plane containing the ship's current bearing. This also
    // works when starting nearly over a pole.
    delta.subVectors(s.pos, world.center).normalize();
    tangent.set(Math.cos(s.yaw), 0, Math.sin(s.yaw));
    s.orbitAxis.crossVectors(delta, tangent).normalize();
  }
  if (!world) s.speed *= 0.36;
}

export function lookAround(s, x, y) {
  if (s.target) steerTo(s, null);
  s.aimYaw = wrap(s.aimYaw + x);
  s.aimPitch = clamp(s.aimPitch + y, -1.545, 1.545);
}

// If a planet eclipses our destination, take the near tangent around its
// exclusion sphere. Only assisted flight uses this steering correction.
function bearing(s, world, distance) {
  towards.subVectors(world.center, s.pos).normalize();
  let first = distance,
    obstacle;
  for (const other of s.worlds) {
    if (other === world) continue;
    delta.subVectors(other.center, s.pos);
    const along = delta.dot(towards);
    if (along <= 0 || along >= first) continue;
    const margin = other.r * (keepClear + 0.12);
    if (delta.lengthSq() - along * along < margin * margin) {
      first = along;
      obstacle = other;
    }
  }
  if (!obstacle) return towards;
  axis.subVectors(obstacle.center, s.pos);
  const d = axis.length();
  axis.normalize();
  tangent.copy(towards).addScaledVector(axis, -towards.dot(axis));
  if (tangent.lengthSq() < 1e-8) tangent.set(-axis.z, 0, axis.x);
  if (tangent.lengthSq() < 1e-8) tangent.set(1, 0, 0);
  const sin = Math.min(1, (obstacle.r * (keepClear + 0.2)) / d);
  return towards
    .copy(axis)
    .multiplyScalar(Math.sqrt(1 - sin * sin))
    .addScaledVector(tangent.normalize(), sin);
}

function tick(s, dt) {
  s.time += dt;
  const keys = s.keys,
    held = (a, b) => Number(keys.has(a) || keys.has(b));
  const yaw = held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft');
  const pitch = held('ArrowUp', 'KeyR') - held('ArrowDown', 'KeyF');
  const power = held('KeyW', 'forward'),
    brake = held('KeyS', 'reverse');
  const boost = held('Space', 'ShiftLeft') || keys.has('ShiftRight');
  const strafe = held('KeyE', 'right') - held('KeyQ', 'left');
  if (yaw || pitch || power || brake || strafe) lookAround(s, yaw * dt * 1.35, pitch * dt * 1.01);

  const w = s.target;
  let throttle = boost ? 38 : power ? 17 : brake ? -11 : 0;
  if (w) {
    const dist = s.pos.distanceTo(w.center);
    if (s.orbit) {
      const offset = delta.subVectors(s.pos, w.center);
      offset.applyAxisAngle(s.orbitAxis, dt * (boost ? 0.83 : 0.385));
      offset.setLength(damp(dist, w.r * 4.05, 1.6, dt));
      s.pos.copy(w.center).add(offset);
      towards.copy(offset).normalize().negate();
      throttle = 0;
    } else {
      bearing(s, w, dist);
      const closing = dist - w.r * 4.11;
      throttle = clamp(closing * 1.42, -5, boost ? 45 : 22);
    }
    s.aimYaw = yawOf(towards);
    s.aimPitch = pitchOf(towards);
  }
  const old = s.yaw;
  s.yaw = wrap(old + wrap(s.aimYaw - old) * (1 - Math.exp(-dt * (w ? 3.9 : 15))));
  s.pitch = damp(s.pitch, s.aimPitch, w ? 4.8 : 15, dt);
  s.turn = clamp((wrap(s.yaw - old) / dt) * 0.68, -1, 1);
  s.bank = damp(s.bank, -s.turn, 6, dt);
  const cos = Math.cos(s.pitch);
  s.front.set(Math.sin(s.yaw) * cos, Math.sin(s.pitch), -Math.cos(s.yaw) * cos);
  if (w) throttle *= Math.max(0, s.front.dot(towards)) ** 4;
  if (!w && s.pos.length() > limit - 30 && s.pos.dot(s.front) * throttle > 0)
    throttle *= clamp((limit - s.pos.length()) / 30, 0, 1);
  s.speed = damp(s.speed, throttle, w ? 5 : power || brake || boost ? 3.6 : s.time < 3 ? 0.63 : 2.6, dt);
  if (!s.orbit) {
    s.pos.addScaledVector(s.front, s.speed * dt);
    if (strafe) s.pos.addScaledVector(tangent.set(Math.cos(s.yaw), 0, Math.sin(s.yaw)), strafe * 14 * dt);
    s.pos.clampLength(0, limit);
  }
  s.flow += dt * (0.14 + Math.abs(s.speed) / 30);
  s.ready = null;
  s.focus = null;
  let best = 0;
  for (const slot of s.worlds) {
    delta.subVectors(s.pos, slot.center);
    const d = delta.length(),
      safe = slot.r * keepClear;
    if (d < safe) {
      s.pos.copy(slot.center).addScaledVector(delta, safe / d);
    }
    slot.distance = Math.max(d, safe);
    const alignment = -delta.dot(s.front) / d;
    slot.km = Math.round((slot.distance - slot.r) * 10);
    if (alignment > Math.cos(0.073 + Math.asin(slot.r / slot.distance)) && alignment > best) {
      best = alignment;
      s.focus = slot;
    }
    if (slot.distance <= slot.r * 4.62 && alignment > 0.94 && (!w || w === slot)) s.ready = slot;
  }
}
export function steerFlight(s, dt) {
  // Substeps keep clearing distances independent of the display refresh rate.
  const steps = Math.max(1, Math.ceil(dt * 90));
  for (let i = 0; i < steps; i++) tick(s, Math.max(dt / steps, 1e-7));
  // Sample the same world clocks as the landing scene, including during free flight.
  if (s.weather) for (const world of s.worlds) world.weather = s.weather(world.id);
  const target = s.target || s.ready || s.focus;
  const sky = target?.weather;
  const condition = sky?.active ? sky.climate.name : sky?.surface.depth >= 0.08 ? groundName(sky) : null;
  const moving = Math.abs(s.speed);
  const pilot = {
    text: target?.title || (s.pos.length() > limit - 13 ? 'Развернись' : 'Свободный полёт'),
    legend: target
      ? (s.orbit ? 'ОБЛЁТ' : condition || target.name || 'ДОМОЙ') + ' · ' + target.km + ' км'
      : 'П И Л О Т',
    bank: s.bank + 0.025 * Math.sin(s.time * 1.41),
    level: target ? clamp(target.km / 1250, 0, 1) : 1,
    thrust: clamp(0.08 + (s.orbit ? 0.32 : moving / 38), 0, 1),
    warp: clamp(s.speed / 44, 0, 0.82),
    course: s.turn,
    flow: s.flow,
  };
  s.hud?.(s);
  return { pilot, reached: s.land };
}

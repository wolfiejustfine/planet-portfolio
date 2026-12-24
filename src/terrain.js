import { Vector3 } from 'three';

// Planet-local arc coordinates in metres. The seam runs through the far hemisphere.
export const R = 10;
const { sin, cos, hypot, abs, min, max, atan2 } = Math;
export const clamp = (t) => max(0, min(1, t));
export const blend = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => {
  const u = clamp((x - a) / (b - a));
  return u * u * (3 - 2 * u);
};
export function at(x, y) {
  const phi = x / R,
    theta = y / R;
  return new Vector3(sin(phi), cos(phi) * sin(theta), cos(phi) * cos(theta));
}
export function chart(n) {
  return [R * Math.asin(min(1, max(-1, n.x))), R * atan2(n.y, n.z)];
}
export const BRIDGE = 6.18,
  HALF = 1.72,
  PIER = -0.78;
export const bridgeTop = (x) => 0.238 + 0.35 * cos(Math.PI * 0.5 * min(1, abs(x) / HALF));
export const dockTop = 0.135;
export const lakes = [
  { x: 0, y: 3.88, w: 1.55, h: 1.19, phase: 0.91 },
  { x: 0.21, y: -7.68, w: 2.86, h: 2.32, phase: 2.3 },
  { x: 3.28, y: 28.2, w: 3.12, h: 2.34, phase: 1.6 },
];
export function shoreScale(a, lake) {
  return (
    1 +
    0.079 * sin(3 * a + lake.phase) +
    0.083 * cos(4 * a - 0.6) +
    0.041 * sin(6 * a + 0.9) +
    0.023 * cos(9 * a)
  );
}
export function shore(lake, a, r = 1) {
  const k = shoreScale(a, lake) * r;
  return [lake.x + lake.w * k * cos(a), lake.y + lake.h * k * sin(a)];
}
export function channel(y) {
  return 0.391 * sin((y - BRIDGE) * 2.031) * smooth(9.23, 7.98, y) + 0.19 * smooth(8.1, 9.38, y);
}
export function riverWidth(y) {
  return (
    0.58 +
    0.12 * cos(y * 2.52) +
    0.24 * Math.exp(-((y - 8.04) ** 2) / 0.21) +
    0.22 * smooth(5.75, 4.92, y) +
    0.287 * smooth(8.35, 8.84, y)
  );
}
// Positive on land. The lakes and the meandering run share a single continuous shore.
export function bank(x, y) {
  let d = 99;
  for (const l of lakes) {
    const dx = (x - l.x) / l.w;
    const dy = (y - l.y + (y - l.y < -Math.PI * R ? 2 * Math.PI * R : 0)) / l.h;
    if (abs(dx) < 2.5 && abs(dy) < 2.5) d = min(d, (hypot(dx, dy) - shoreScale(atan2(dy, dx), l)) * l.h);
  }
  if (y > 3.7 && y < 11.94) {
    const creek = max(abs(x - channel(y)) - riverWidth(y), 4.21 - y, y - 10.54);
    const k = max(0.32 - abs(d - creek), 0);
    d = min(d, creek) - (k * k) / 1.28;
  }
  return d;
}
export function level(y) {
  if (y > 4.9 && y < 12)
    return -0.105 + 0.065 * (min(y, 8) - 4.9) + 1.02 * smooth(8.24, 8.63, y) + 1.67 * smooth(9.33, 9.78, y);
  return -0.105;
}
const plots = [
  [-0.442, 0.49],
  [0.439, 0.5],
  [0.639, 0.006],
  [0.394, -0.459],
  [-0.377, -0.462],
  [-0.652, 0.008],
];
export const anchors = plots.map(([x, y]) => new Vector3(x, y, Math.sqrt(1 - x * x - y * y)));
export function trailRadius(a) {
  a = atan2(sin(a), cos(a));
  return (
    11.46 +
    0.76 * sin(a * 4 - 0.32) +
    0.64 * cos(a * 7) +
    2.42 * Math.exp(-((a - 1.6) ** 2) / 0.18) +
    1.19 * Math.exp(-((a + 1.57) ** 2) / 0.141)
  );
}
export function loop(a, offset = 0) {
  const u = (trailRadius(a) + offset) / R;
  return new Vector3(sin(u) * cos(a), sin(u) * sin(a), cos(u));
}
export function loopDistance(n) {
  const a = atan2(n.y, n.x);
  return R * Math.acos(min(1, max(-1, n.z))) - trailRadius(a);
}
export const approaches = [
  [
    [-1.56, 6.18],
    [-2.08, 6.09],
    [-2.26, 5.47],
    [-2.16, 4.6],
    [-1.85, 3.54],
    [-1.67, 2.77],
    [-1.35, 2.12],
  ],
  [
    [1.56, 6.18],
    [2.12, 6.05],
    [2.23, 5.37],
    [1.98, 4.64],
    [1.9, 3.69],
    [1.56, 2.84],
    [1.22, 2.04],
  ],
  [
    [-0.78, -5.51],
    [-0.74, -4.76],
    [-0.21, -3.84],
    [0.06, -3.25],
    [0, -2.36],
    [0, -1.7],
  ],
  [
    [-2.15, 5.42],
    [-2.3, 6.64],
    [-3.13, 7.76],
    [-4.8, 8.43],
    [-5.7, 9.42],
    [-6.25, 10.94],
  ],
  [
    [2.07, 5.44],
    [2.46, 6.7],
    [3.25, 7.52],
    [4.12, 8.45],
    [5.53, 9.44],
    [6.68, 9.75],
  ],
  [
    [0, -3.94],
    [1.12, -4.33],
    [2.39, -5.75],
    [3.37, -7.04],
    [3.22, -8.66],
    [3.91, -10.65],
    [4.5, -11.8],
  ],
];
export function relief(n, x, y, d) {
  const X = n.x * R,
    Y = n.y * R,
    Z = n.z * R;
  const r = hypot(X, Y, Z - R);
  const undulation =
    0.23 * sin(0.86 * X + 0.32 * Y) * cos(Y * 0.59 - 0.61 * Z) +
    0.195 * sin(0.72 * Y + Z * 0.38) +
    0.09 * cos(X * 1.41 + Z * 1.05) * sin(Y * 1.24) +
    0.22;
  let town = smooth(1.95, 5.1, r);
  if (n.z > 0.3)
    for (const a of anchors) {
      const dist = n.distanceToSquared(a) * R * R;
      if (dist < 15) town *= smooth(2.07, 3.76, Math.sqrt(dist));
    }
  let h = town * undulation + smooth(6.5, 10, r) * (0.3 * sin(Y * 0.57 + X * 0.42) + 0.18);
  // A terraced spring with an accessible ramp down the far side.
  if (y > 6.48 && y < 14.4 && abs(x) < 4.2) {
    const back = smooth(14.31, 10.91, y),
      f = x + 0.15 * sin(y * 3 + x);
    const shelf =
      smooth(2.95, 1.94, abs(f - 0.14)) * smooth(7.51 + 0.25 * sin(3 * x), 8.28 + 0.21 * sin(3 * x), y);
    const cap =
      smooth(2.37, 1.84, abs(f + 0.1)) * smooth(8.83 + 0.15 * cos(3 * x), 9.31 + 0.1 * cos(3 * x), y);
    h = blend(h, 1.18 + undulation * 0.56, shelf * back);
    h = blend(h, 2.76 + 0.25 * undulation, cap * back);
  }
  // Other outcrops are asymmetric. Soft sides lead onto sharply cut shelves.
  if (r > 7) {
    for (const [a, b, c, width, height] of ridges) {
      const u = X - a,
        v = Y - b,
        w = Z - c,
        q = u * u + v * v + w * w;
      if (q > width * width * 1.65) continue;
      const t = Math.sqrt(q) / width + 0.042 * sin(u * 3 + w) * cos(v * 2) + 0.04 * cos(w * 3 - v);
      const slope = smooth(-1.6, 1.6, v + u * 0.44);
      h +=
        height *
        blend(0.51 * smooth(1, 0.855, t) + 0.49 * smooth(0.72, 0.58, t), smooth(1.18, 0.16, t), slope);
    }
    h = blend(h, 0.39 + undulation * 0.81, 0.82 * smooth(1.41, 0.4, abs(loopDistance(n))));
  }
  if (d < 1.38) {
    const wet = level(y) - 0.048 + 0.34 * smooth(-0.52, 0.47, d) - 0.34 * smooth(-0.52, 0.47, 0);
    h = blend(wet, h, smooth(0.13, 1.25, d));
  }
  if (abs(x) < 2.65 && abs(y - BRIDGE) < 1.56) {
    h = blend(
      h,
      0.195,
      smooth(2.65, 1.29, abs(x)) * smooth(1.56, 0.64, abs(y - BRIDGE)) * smooth(0.08, 0.61, d),
    );
  }
  if (abs(x - PIER) < 1.2 && abs(y + 5.25) < 1.2)
    h = blend(h, 0.083, smooth(1.18, 0.51, hypot(x - PIER, y + 5.25)) * smooth(-0.1, 0.38, d));
  return h;
}
const ridges = [
  [-7.3, 4.72, 4.92, 2.37, 1.03],
  [7.54, 4.42, 4.86, 2.61, 1.06],
  [-7.76, -4.39, 4.51, 2.05, 0.95],
  [6.84, -5.32, 4.9, 2.35, 0.8],
  [-7.27, 5.19, -4.37, 3.6, 1.68],
  [4.55, -8.36, -2.94, 3.75, 1.24],
  [-2.97, -3.92, -8.65, 3.48, 1.45],
  [8.94, 2.4, -3.64, 3.06, 1.17],
];
export function height(n) {
  const [x, y] = chart(n);
  return relief(n, x, y, bank(x, y));
}
export function deck(x, y) {
  if (abs(x) <= HALF && abs(y - BRIDGE) < 0.75) return bridgeTop(x);
  if (abs(x - PIER) < 0.57 && y >= -7.39 && y <= -5.01) return dockTop;
  return -Infinity;
}
export function floor(n) {
  const [x, y] = chart(n);
  const r = n.distanceTo(centre) * R;
  const h = relief(n, x, y, bank(x, y));
  if (r < 1.92) {
    const paving = 0.1 + 0.072 * clamp((1 - r) * 3) - 0.047 * clamp((r - 1) / 0.82);
    return blend(paving + (r * r) / (2 * R), h + 0.048, smooth(1.728, 1.92, r));
  }
  let offset = 0.008;
  if (r < 6.85) {
    for (let i = 0; i < anchors.length; i++) {
      const end = anchors[i],
        l = R * Math.acos(end.z),
        t = (R * Math.acos(n.z)) / l;
      if (t > 1.01) continue;
      const side = (n.x * end.y - n.y * end.x) / Math.sqrt(1 - end.z ** 2);
      const gap = abs(side - 0.026 * sin(t * 2 * Math.PI) * (i % 2 === 0 ? 1 : -1)) * R;
      if (gap < 0.68) offset = max(offset, blend(0.008, t < 0.742 ? 0.074 : 0.036, smooth(0.68, 0.4, gap)));
    }
  }
  // Blend a short ramp from each bank into the end plank, also at low stick input.
  let top = max(h + offset, deck(x, y));
  if (abs(y - BRIDGE) < 0.43 && abs(x) > HALF)
    top = blend(top, bridgeTop(HALF), smooth(HALF + 0.19, HALF, abs(x)));
  if (abs(x - PIER) < 0.42 && y > -5.01) top = blend(top, dockTop, smooth(-4.81, -5.01, y));
  return top;
}
const centre = new Vector3(0, 0, 1);
export function forbidden(n) {
  const [x, y] = chart(n);
  if (abs(x) <= HALF + 0.12 && abs(y - BRIDGE) < 1.06) {
    if (abs(y - BRIDGE) < 0.285) return false;
    return true;
  }
  if (abs(x - PIER) < 0.32 && y >= -7.19 && y <= -4.98) return false;
  return bank(x, y) < 0.15;
}
export const outlooks = [
  { name: 'Водопад', x: 2.15, y: 7.4, towards: [1.52, 10.56], pitch: 0.79, zoom: 1.37 },
  { name: 'Мост', x: 0, y: BRIDGE, towards: [-0.96, 9.21], pitch: 0.72, zoom: 1.28 },
  { name: 'Причал', x: PIER, y: -5.52, towards: [-1.04, -8.39], pitch: 0.78, zoom: 1.33 },
  { name: 'Лесная тропа', n: loop(2.97), target: loop(2.57), pitch: 0.57, zoom: 1.29 },
  { name: 'Цветочная поляна', x: 0.23, y: -3.67, towards: [2.68, -6.47], pitch: 0.59, zoom: 1.32 },
  { name: 'Сосновый бор', n: loop(0.42), target: loop(0.83), pitch: 0.59, zoom: 1.31 },
];

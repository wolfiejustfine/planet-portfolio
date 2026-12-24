import * as T from 'three';
import { tau, v, group, mesh, bake, ball, box, cyl, hoop, rod, glow } from './shapes.js';

const skin = '#cd7951',
  cheek = '#db8255',
  shirt = '#f34b2b',
  cuff = '#bf2c21',
  denim = '#24578a',
  dark = '#17385e',
  shoe = '#189668',
  hair = '#612619',
  espresso = '#401a13',
  ivory = '#fff4dc',
  metal = '#322b3a';

// A section contains height, width radius, depth radius and the fore/aft
// offset. Non-circular sections let the jaw, shoulders and shoes round off
// without inflating the profile when seen from above.
function form(parent, color, sections, steps = 16, power = 1, shape = null) {
  const pos = [],
    tri = [];
  const round = (x) => Math.sign(x) * Math.abs(x) ** power;
  for (let j = 0; j < sections.length; j++) {
    const [y, rx, rz, z = 0] = sections[j];
    for (let i = 0; i < steps; i++) {
      const a = (tau * i) / steps;
      const point = v(rx * round(Math.sin(a)), y, z + rz * round(Math.cos(a)));
      if (shape) shape(point, a, j);
      pos.push(point.x, point.y, point.z);
      if (j === 0) continue;
      const left = (j - 1) * steps + i,
        right = (j - 1) * steps + ((i + 1) % steps);
      tri.push(left, right, left + steps, right, right + steps, left + steps);
    }
  }
  const top = (sections.length - 1) * steps;
  for (let i = 1; i < steps - 1; i++) tri.push(0, i + 1, i, top, top + i, top + i + 1);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(tri);
  g.computeVertexNormals();
  return mesh(parent, g, color);
}
function curve(parent, color, points, width) {
  const path = new T.CatmullRomCurve3(points.map((p) => v(...p)));
  mesh(parent, new T.TubeGeometry(path, 9, width, 6, false), color);
  for (const p of [points[0], points.at(-1)]) ball(parent, color, ...p, width, width, width, 7);
}
function portrait(head) {
  form(
    head,
    cheek,
    [
      [-0.261, 0.045, 0.082, 0.041],
      [-0.245, 0.117, 0.157, 0.041],
      [-0.211, 0.181, 0.199, 0.025],
      [-0.146, 0.216, 0.224, 0.015],
      [-0.073, 0.237, 0.233, 0.008],
      [0.016, 0.241, 0.234, 0.002],
      [0.101, 0.235, 0.22, -0.005],
      [0.176, 0.214, 0.195, -0.009],
      [0.224, 0.134, 0.139, -0.016],
      [0.248, 0.04, 0.05],
    ],
    28,
    0.86,
  );
  for (const s of [-1, 1]) {
    ball(head, skin, s * 0.235, -0.066, -0.009, 0.055, 0.071, 0.044, 12);
    ball(head, '#b35940', s * 0.253, -0.067, 0.024, 0.024, 0.039, 0.013, 10);
    const x = s * 0.103;
    const eye = ball(head, '#291923', x, -0.042, 0.225, 0.022, 0.035, 0.012, 13);
    eye.rotation.y = s * 0.34;
    ball(head, '#fff6db', x + 0.002, -0.028, 0.237, 0.006, 0.007, 0.004, 8);
    curve(
      head,
      espresso,
      [
        [s * 0.064, 0.019, 0.235],
        [s * 0.101, 0.037, 0.228],
        [s * 0.143, 0.028, 0.204],
      ],
      0.012,
    );
  }
  ball(head, '#db7950', 0, -0.091, 0.239, 0.038, 0.033, 0.031, 14);
  curve(
    head,
    '#7c3127',
    [
      [-0.055, -0.146, 0.236],
      [-0.025, -0.156, 0.24],
      [0.014, -0.156, 0.24],
      [0.054, -0.14, 0.235],
    ],
    0.008,
  );
  // A fitted cap with a lower hairline at the nape, sculpted sideburns,
  // a side part and a short swept fringe.
  form(
    head,
    hair,
    [
      [-0.176, 0.181, 0.207, -0.012],
      [-0.158, 0.213, 0.232, -0.012],
      [-0.106, 0.241, 0.248, -0.013],
      [0.073, 0.262, 0.256, -0.014],
      [0.177, 0.252, 0.237, -0.019],
      [0.231, 0.214, 0.201, -0.017],
      [0.27, 0.139, 0.135, -0.013],
      [0.286, 0.035, 0.045, -0.012],
    ],
    40,
    0.94,
    (p, a, j) => {
      const f = Math.cos(a),
        s = Math.sin(a);
      const hairline = T.MathUtils.smoothstep(f, -0.17, 0.73);
      const temple = 0.115 * Math.exp(-((f - 0.44) ** 2) / 0.027);
      const lift = 0.294 * hairline - temple + 0.012 * s;
      p.y += lift * [1, 1, 0.91, 0.39, 0.09, 0, 0, 0][j];
      p.x -= Math.max(0, j - 3) * 0.008;
      p.z += Math.max(0, f) * (0.022 + 0.016 * Math.max(0, -s));
    },
  );
  const lock = ball(head, '#5d2818', -0.064, 0.174, 0.194, 0.194, 0.082, 0.08, 18);
  lock.rotation.z = 0.266;
  lock.rotation.y = -0.23;
  ball(head, hair, 0.155, 0.156, 0.154, 0.092, 0.073, 0.082, 14).rotation.z = -0.49;
  curve(
    head,
    '#70321d',
    [
      [-0.207, 0.148, 0.209],
      [-0.147, 0.17, 0.262],
      [-0.052, 0.199, 0.27],
      [0.054, 0.241, 0.226],
    ],
    0.007,
  );
  curve(
    head,
    '#482015',
    [
      [0.1, 0.195, 0.214],
      [0.1, 0.243, 0.133],
      [0.094, 0.265, 0.017],
      [0.081, 0.256, -0.114],
    ],
    0.009,
  );
  for (const s of [-1, 1]) {
    ball(head, hair, s * 0.226, 0.022, 0.108, 0.031, 0.087, 0.036, 10);
  }
}

function jersey(body) {
  form(
    body,
    denim,
    [
      [0.492, 0.145, 0.096],
      [0.54, 0.18, 0.126],
      [0.622, 0.171, 0.128],
    ],
    16,
    0.85,
  );
  cyl(body, skin, 0, 1.116, 0, 0.089, 0.092, 0.166, 16);
  form(
    body,
    shirt,
    [
      [0.565, 0.177, 0.127],
      [0.581, 0.192, 0.141],
      [0.639, 0.187, 0.135],
      [0.773, 0.172, 0.137],
      [0.91, 0.19, 0.143],
      [0.987, 0.199, 0.133],
      [1.028, 0.172, 0.115],
      [1.061, 0.105, 0.096],
    ],
    20,
    0.86,
  );
  form(
    body,
    cuff,
    [
      [0.566, 0.179, 0.129],
      [0.58, 0.193, 0.142],
      [0.593, 0.193, 0.142],
    ],
    20,
    0.86,
  );
  form(
    body,
    cuff,
    [
      [1.039, 0.137, 0.107],
      [1.067, 0.108, 0.101],
      [1.072, 0.091, 0.092],
    ],
    20,
  );
  // A miniature orbit badge on the shirt.
  ball(body, ivory, 0, 0.851, 0.141, 0.085, 0.085, 0.012, 18);
  ball(body, '#ffb024', 0, 0.851, 0.154, 0.047, 0.047, 0.009, 14);
  const orbit = hoop(body, '#e36534', 0, 0.851, 0.162, 0.065, 0.008, 18);
  orbit.scale.y = 0.39;
  orbit.rotation.z = 0.41;
}
function makeLantern() {
  const lantern = group();
  const loop = hoop(lantern, metal, 0, -0.059, 0, 0.058, 0.011, 14);
  loop.rotation.y = 0.62;
  cyl(lantern, metal, 0, -0.128, 0, 0.032, 0.093, 0.069, 8);
  cyl(lantern, metal, 0, -0.168, 0, 0.098, 0.098, 0.021, 8);
  cyl(lantern, '#eca849', 0, -0.185, 0, 0.083, 0.083, 0.014, 8);
  cyl(lantern, glow, 0, -0.244, 0, 0.074, 0.064, 0.125, 8);
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      rod(lantern, metal, [x * 0.061, -0.175, z * 0.059], [x * 0.051, -0.319, z * 0.051], 0.011, 6);
    }
  cyl(lantern, metal, 0, -0.321, 0, 0.077, 0.081, 0.039, 8);
  return bake(lantern);
}
function arm(side) {
  const upper = group(null, side * 0.18, 0.97, 0);
  form(
    upper,
    shirt,
    [
      [-0.169, 0.078, 0.084],
      [-0.148, 0.082, 0.089],
      [-0.022, 0.086, 0.102],
      [0.031, 0.076, 0.083],
      [0.064, 0.044, 0.048],
      [0.069, 0.018, 0.021],
    ],
    12,
  );
  cyl(upper, cuff, 0, -0.157, 0, 0.086, 0.084, 0.025, 12);
  form(
    upper,
    skin,
    [
      [-0.326, 0.051, 0.056, 0.024],
      [-0.23, 0.064, 0.064, 0.002],
      [-0.141, 0.07, 0.07],
    ],
    12,
  );
  cyl(upper, metal, 0, -0.316, 0.023, 0.058, 0.057, 0.058, 12);
  if (side < 0) {
    box(upper, '#22435c', -0.053, -0.316, 0.032, 0.026, 0.067, 0.067, 0.012);
    box(upper, '#58d4df', -0.067, -0.316, 0.032, 0.006, 0.038, 0.038);
  }
  ball(upper, cheek, 0, -0.39, 0.049, 0.063, 0.078, 0.073, 12);
  ball(upper, skin, -side * 0.044, -0.381, 0.095, 0.028, 0.044, 0.034, 9);
  return bake(upper);
}
function leg(side) {
  const thigh = group(null, side * 0.099, 0.539, 0);
  form(
    thigh,
    denim,
    [
      [-0.225, 0.073, 0.072],
      [-0.173, 0.08, 0.08],
      [-0.053, 0.091, 0.105],
      [0.032, 0.089, 0.106],
    ],
    12,
    0.85,
  );
  const shin = group(null, 0, -0.193, 0);
  form(
    shin,
    denim,
    [
      [-0.224, 0.077, 0.074],
      [-0.174, 0.078, 0.08],
      [-0.073, 0.078, 0.081],
      [-0.01, 0.076, 0.079],
      [0.037, 0.052, 0.059],
    ],
    12,
  );
  cyl(shin, dark, 0, -0.199, 0, 0.081, 0.081, 0.037, 12);
  form(
    shin,
    shoe,
    [
      [-0.315, 0.089, 0.143, 0.044],
      [-0.276, 0.091, 0.146, 0.044],
      [-0.25, 0.084, 0.128, 0.03],
      [-0.217, 0.073, 0.085],
      [-0.19, 0.069, 0.069],
    ],
    14,
    0.76,
  );
  form(
    shin,
    ivory,
    [
      [-0.345, 0.08, 0.132, 0.046],
      [-0.336, 0.094, 0.151, 0.046],
      [-0.301, 0.094, 0.151, 0.046],
      [-0.29, 0.087, 0.143, 0.046],
    ],
    14,
    0.74,
  );
  for (const dz of [0, 0.027])
    box(shin, ivory, 0, -0.224 - dz * 0.53, 0.081 + dz, 0.111, 0.018, 0.018, 0.007);
  bake(thigh);
  bake(shin);
  thigh.add(shin);
  return { thigh, shin };
}

export function traveller(parent) {
  const body = group(parent),
    head = group(null, 0, 1.37, 0.004);
  jersey(body);
  portrait(head);
  head.scale.set(0.862, 0.954, 0.924);
  bake(body);
  bake(head);
  const arms = [arm(-1), arm(1)],
    legs = [leg(-1), leg(1)],
    lantern = makeLantern();
  lantern.position.set(0.007, -0.411, 0.05);
  arms[1].add(lantern);
  body.add(head, ...arms, legs[0].thigh, legs[1].thigh);
  function pose(time, phase, weight, heading) {
    const stride = Math.cos(phase) * weight;
    const sway = Math.sin(phase) * weight;
    body.rotation.y = heading + 0.044 * stride;
    let sole = Infinity;
    head.rotation.set(
      -0.036 + 0.022 * Math.sin(time * 2.1),
      -0.052 * stride + 0.049 * Math.sin(time * 1.14),
      0.023 * Math.sin(time * 1.63),
    );
    for (let i = 0; i < 2; i++) {
      const side = i * 2 - 1;
      arms[i].rotation.set(
        side * stride * (i ? 0.33 : 0.56) - 0.07,
        0,
        side * (0.294 + 0.035 * weight),
        'ZXY',
      );
      // Bend the knee on the forward swing. Follow the lower of the two soles
      // so the stride stays planted at intermediate walking speeds too.
      const swing = Math.max(0, -side * sway);
      const hip = -side * stride * 0.61 - 0.11 * weight - 0.66 * swing;
      const knee = 0.11 * weight + 1.54 * swing;
      legs[i].thigh.rotation.x = hip;
      legs[i].shin.rotation.x = knee;
      const tilt = hip + knee,
        tip = Math.sin(tilt);
      const ankle = 0.539 - 0.193 * Math.cos(hip);
      sole = Math.min(sole, ankle - 0.345 * Math.cos(tilt) - 0.046 * tip - 0.132 * Math.abs(tip));
    }
    body.position.y = 0.006 - sole + 0.004 * Math.sin(time * 2.7) * (1 - weight);
    lantern.quaternion.copy(arms[1].quaternion).invert();
    lantern.rotateX(0.12 * sway + 0.025 * Math.sin(time * 1.68));
  }
  return { pose };
}

import * as T from 'three';
import { group, ball, bake, hoop, rod, star } from './shapes.js';
import { hairColors, shirts, roofs } from './course.js';

// Index only the painted vertices once, before the first colour change. The
// materials are shared with other models, the local geometry buffers are not.
function dye(root, swatches) {
  const tones = swatches.map((hex) => new T.Color(hex));
  const parts = [];
  root.traverse((obj) => {
    const attr = obj.geometry?.attributes.color;
    if (!attr) return;
    const ids = tones.map(() => []);
    const c = new T.Color();
    for (let i = 0; i < attr.count; i++) {
      c.fromBufferAttribute(attr, i);
      const n = tones.findIndex(
        (t) => Math.abs(t.r - c.r) + Math.abs(t.g - c.g) + Math.abs(t.b - c.b) < 1e-6,
      );
      if (n >= 0) ids[n].push(i);
    }
    if (ids.some((a) => a.length)) parts.push({ attr, ids });
  });
  let current = 0;
  return (value, palette, amounts) => {
    if (current === value) return;
    current = value;
    const colors = tones.map((tone, i) =>
      value ? new T.Color(palette[value]).multiplyScalar(amounts[i]) : tone,
    );
    for (const { attr, ids } of parts) {
      ids.forEach((list, i) => {
        for (const id of list) colors[i].toArray(attr.array, id * 3);
      });
      attr.needsUpdate = true;
    }
  };
}

export function paintHouse(site) {
  const tint = dye(site, [
    '#fa6331',
    '#ff8243',
    '#ff7542',
    '#ee5432',
    '#ff9952',
    '#ff8845',
    '#ff9b4e',
    '#ff914a',
    '#51b995',
    '#22bca4',
    '#29c8af',
    '#11b7ac',
  ]);
  return ({ roof = 0 }) =>
    tint(roof, roofs, [0.86, 1.08, 1, 0.76, 1.24, 1.06, 1.16, 1.19, 0.87, 0.7, 0.82, 0.96]);
}

// The same head joint drives the portrait, the walker and the occlusion pass.
function girlDetails(head) {
  const face = group(head);
  const bob = group(head), ringlets = group(head), ribbons = group(head);
  const chestnut = '#612619', shade = '#5d2818';
  ball(bob, shade, 0, -0.085, -0.168, 0.302, 0.282, 0.155, 22);
  for (const s of [-1, 1]) {
    rod(face, '#291923', [s * 0.112, -0.03, 0.23], [s * 0.138, -0.012, 0.217], 0.008, 7);
    ball(face, '#f08067', s * 0.149, -0.094, 0.197, 0.035, 0.016, 0.009, 10).rotation.y = s * 0.55;
    // Curved front strands frame the face for all three cuts.
    ball(face, chestnut, s * 0.238, -0.036, 0.104, 0.044, 0.158, 0.052, 14).rotation.z = -s * 0.117;
    ball(bob, chestnut, s * 0.239, -0.081, -0.021, 0.099, 0.256, 0.165, 18).rotation.z = s * 0.17;
    ball(bob, chestnut, s * 0.178, -0.183, -0.179, 0.134, 0.175, 0.146, 16);
    for (let j = 0; j < 4; j++) {
      const a = 0.32 + j * 0.49;
      for (let k = 0; k < 2; k++) {
        const r = 0.128 - 0.015 * k;
        ball(ringlets, (j + k) % 2 ? chestnut : shade, s * (0.25 + 0.021 * k) * Math.sin(a),
          0.008 - k * 0.168 - 0.019 * (j % 2), -0.246 * Math.cos(a), r, r * 1.24, r, 13);
      }
    }
    const tie = group(ribbons, s * 0.232, 0.191, -0.184);
    tie.rotation.z = -s * 0.34;
    for (const side of [-1, 1]) {
      ball(tie, '#6accda', side * 0.055, 0, 0, 0.06, 0.049, 0.025, 10);
      ball(tie, '#6accda', side * 0.036, -0.072, 0, 0.023, 0.088, 0.016, 10).rotation.z = side * 0.39;
    }
    ball(tie, '#ffc24c', 0, 0, -0.014, 0.035);
  }
  const pin = star(face, '#ffcb44', -0.204, 0.099, 0.235, 0.077);
  pin.rotation.set(-0.2, -0.43, 0.28);
  return [face, bob, ringlets, ribbons].map((part) => bake(part));
}

export function wardrobe(body, head) {
  const curls = group(head),
    buns = group(head);
  for (let j = 0; j < 11; j++) {
    const a = (j * Math.PI * 2) / 11;
    ball(
      curls,
      j % 3 ? '#612619' : '#70321d',
      0.206 * Math.sin(a),
      0.15 + 0.037 * Math.cos(a),
      0.185 * Math.cos(a),
      0.108,
      0.117 + 0.022 * Math.cos(4 * a),
      0.114,
      11,
    );
  }
  for (let side of [-1, 1]) {
    ball(curls, '#612619', 0.098 * side, 0.25, 0, 0.151, 0.115, 0.169, 12);
    ball(buns, '#612619', side * 0.216, 0.24, -0.068, 0.135, 0.144, 0.137, 16);
    const band = hoop(buns, '#ffc24c', side * 0.193, 0.184, -0.062, 0.119, 0.018, 20);
    band.rotation.set(Math.PI / 2, side * 0.44, 0);
  }
  bake(curls);
  bake(buns);
  const [details, ...cuts] = girlDetails(head);
  const hair = dye(head, ['#612619', '#5d2818', '#70321d', '#482015']);
  const cloth = dye(body, ['#f34b2b', '#bf2c21']);
  function show(part, visible) {
    // The stencil pass shares these very matrices, including inactive strands.
    part.visible = visible;
    part.scale.setScalar(visible ? 1 : 0);
  }
  return ({ hair: style = 0, color = 0, shirt = 0, gender = 'boy' }) => {
    show(curls, style === 1);
    show(buns, style === 2);
    show(details, gender === 'girl');
    cuts.forEach((cut, i) => show(cut, gender === 'girl' && style === i));
    hair(color, hairColors, [1, 0.93, 1.24, 0.59]);
    cloth(shirt, shirts, [1, 0.57]);
  };
}

import * as T from 'three';
import { group, ball, bake, hoop } from './shapes.js';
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
  const hair = dye(head, ['#612619', '#5d2818', '#70321d', '#482015']);
  const cloth = dye(body, ['#f34b2b', '#bf2c21']);
  return ({ hair: style = 0, color = 0, shirt = 0 }) => {
    // The stencil pass shares these very matrices, including inactive strands.
    for (const [i, part] of [curls, buns].entries()) {
      part.visible = style === i + 1;
      part.scale.setScalar(part.visible ? 1 : 0);
    }
    hair(color, hairColors, [1, 0.93, 1.24, 0.59]);
    cloth(shirt, shirts, [1, 0.57]);
  };
}

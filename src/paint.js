import * as T from 'three';
import { special, tau } from './shapes.js';

// Every art layer has its own seed. New details never move an existing landmark.
export function dice(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export function paint(w, h, draw, repeat = 1, ry = repeat) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(repeat, ry);
  tex.anisotropy = 4;
  return tex;
}
function dab(c, x, y, rx, ry, a, col) {
  c.fillStyle = col;
  c.beginPath();
  c.ellipse(x, y, rx, ry, a, 0, tau);
  c.fill();
}
function flecks(c, size, r, k, max, ratio, palette) {
  for (let i = 0; i < k; i++) {
    const x = r() * size,
      y = r() * size,
      w = max * (0.22 + 0.78 * r()),
      h = w * ratio,
      a = r() * 2.2 - 1.1,
      col = palette[Math.floor(r() * palette.length)];
    const dx = x < w ? size : x > size - w ? -size : 0,
      dy = y < w ? size : y > size - w ? -size : 0;
    dab(c, x, y, w, h, a, col);
    if (dx) dab(c, x + dx, y, w, h, a, col);
    if (dy) dab(c, x, y + dy, w, h, a, col);
    if (dx && dy) dab(c, x + dx, y + dy, w, h, a, col);
  }
}
export function meadow() {
  return paint(
    512,
    512,
    (c, s) => {
      const r = dice(47286);
      c.fillStyle = '#edfae4';
      c.fillRect(0, 0, s, s);
      flecks(c, s, r, 280, 65, 0.66, ['#408f8c19', '#ffffa43a', '#4276651c', '#ffffff41']);
      flecks(c, s, r, 1800, 18, 0.53, ['#4f8e9116', '#ffffc940', '#fff79526', '#5a758519']);
      flecks(c, s, r, 4900, 6, 0.42, ['#68827325', '#ffffff72', '#d0f0b37c', '#61846b2a']);
      for (let i = 0; i < 690; i++) {
        let x = 6 + r() * 500,
          y = 6 + r() * 500;
        dab(c, x - 1.5, y, 3.8, 1, 0.95, '#39806360');
        dab(c, x + 1.6, y - 0.5, 3.8, 1.3, -1.1, '#4265615c');
        dab(c, x + 2, y, 3, 1, -1.05, '#ffffffaa');
      }
    },
    14,
    7,
  );
}
function grit() {
  return paint(256, 256, (c, s) => {
    const r = dice(212);
    c.fillStyle = '#fff9ed';
    c.fillRect(0, 0, s, s);
    flecks(c, s, r, 140, 35, 0.6, ['#b75e3514', '#f4bd7521', '#ffffff80']);
    flecks(c, s, r, 850, 8, 0.6, ['#ac512018', '#fffffd84', '#873d2712']);
    flecks(c, s, r, 2200, 2.1, 0.69, ['#8d351429', '#ffffffab', '#a579501a']);
  });
}
function grain(vertical) {
  return paint(256, 256, (c, s) => {
    const r = dice(439207);
    if (vertical) {
      c.translate(s, 0);
      c.rotate(Math.PI / 2);
    }
    c.fillStyle = '#fef1d4';
    c.fillRect(0, 0, s, s);
    for (let i = 0; i < 106; i++) {
      let y = r() * 256,
        x = r() * 320 - 130;
      c.strokeStyle = ['#7b321c39', '#fffcdaae', '#81381d4d', '#a024101e'][i % 4];
      c.lineWidth = r() * 4 + 1;
      c.beginPath();
      c.moveTo(x, y);
      c.bezierCurveTo(x + 95, y + 24 * r() - 12, x + 113, y + 19 * r() - 10, x + 204, y + r() * 6);
      c.stroke();
    }
    for (let [x, y] of [
      [45, 38],
      [168, 157],
      [112, 222],
    ]) {
      for (let i = 0; i < 4; i++) dab(c, x, y, 27 - i * 7, 16 - i * 4, 0, i % 2 ? '#8f381758' : '#fffcddaa');
    }
  });
}
const surfaces = new Map();
function family(generate) {
  let batch;
  return (color) => {
    if (!batch)
      batch = special(new T.MeshStandardMaterial({ map: generate(), vertexColors: true, roughness: 0.88 }));
    const id = batch.uuid + color;
    if (!surfaces.has(id)) {
      const m = new T.MeshStandardMaterial({ color, map: batch.map });
      m.userData.batch = batch;
      surfaces.set(id, m);
    }
    return surfaces.get(id);
  };
}
export const cedar = family(() => grain(false)),
  post = family(() => grain(true)),
  stone = family(grit);
export const glass = special(
  new T.MeshStandardMaterial({
    color: '#50bee2',
    emissive: '#ff991f',
    emissiveIntensity: 0,
    roughness: 0.31,
  }),
);
export const clock = { value: 0 };
export function breeze(m, strength) {
  m.onBeforeCompile = (shader) => {
    shader.uniforms.seconds = clock;
    shader.vertexShader =
      'uniform float seconds;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed.x += ' +
          strength +
          ' * uv.y * (sin(seconds*2.35+position.x*2.4+position.z)+.49*sin(seconds*3.1+position.y*4.3));',
      );
  };
  m.customProgramCacheKey = () => 'wind' + strength;
  return m;
}
let cachedSoft;
export function softMap() {
  return (cachedSoft ??= paint(128, 128, (c, s) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [k, col] of [
      [0, '#ffffffe8'],
      [0.18, '#fff2c39f'],
      [0.54, '#ffb34e41'],
      [1, '#ffad2800'],
    ])
      g.addColorStop(k, col);
    c.fillStyle = g;
    c.fillRect(0, 0, s, s);
  }));
}

import * as T from 'three';
import { PI, tau, group, box, cyl, ball, star, bake, special } from './shapes.js';
import { dice, paint } from './paint.js';
import { shirts } from './course.js';

function gradient(c, y, h, ...colors) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  colors.forEach((value, i) => g.addColorStop(i / (colors.length - 1), value));
  return g;
}
function pill(c, x, y, w, h, r, fill) {
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}
function dot(c, x, y, r, color) {
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fillStyle = color;
  c.fill();
}
function line(c, w, color) {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.stroke();
}

// The inner edge of the canopy follows the viewport. The console and controls
// use the same physical scale in both axes, including in portrait orientation.
function canopy(c, w, h, unit, compact) {
  const glass = Math.min(w, h);
  c.save();
  c.scale(w, h);
  c.beginPath();
  c.moveTo(-0.024, 0.88);
  c.bezierCurveTo(-0.018, 0.5, -0.08, 0.04, 0.3, -0.017);
  c.bezierCurveTo(0.43, -0.039, 0.57, -0.039, 0.7, -0.017);
  c.bezierCurveTo(1.08, 0.04, 1.018, 0.5, 1.024, 0.88);
  c.lineTo(1.26, -0.36);
  c.lineTo(-0.26, -0.36);
  c.closePath();
  c.restore();
  c.fillStyle = '#192553';
  c.fill();
  // Rounded enamel rim, brass trim and a thin illuminated weather seal.
  for (const [width, col] of [
    [0.19, '#101e4c42'],
    [0.17, '#16245359'],
    [0.153, '#6ceaff80'],
    [0.14, '#141c49'],
    [0.13, '#68eaff'],
    [0.12, '#405282'],
    [0.099, '#182044'],
    [0.091, '#f8a131'],
    [0.083, '#ffe9a2'],
    [0.077, '#672e55'],
    [0.071, '#e83a49'],
    [0.055, '#ff8366'],
    [0.046, '#fff6dd'],
    [0.024, '#bfc4ef'],
    [0.019, '#45548c'],
    [0.008, '#192553'],
  ])
    line(c, glass * width, col);
  for (const side of [0, 1]) {
    c.save();
    if (side) {
      c.translate(w, 0);
      c.scale(-1, 1);
    }
    c.scale(w, h);
    c.beginPath();
    c.moveTo(0.051, 0.29);
    c.quadraticCurveTo(0.08, 0.14, 0.205, 0.083);
    c.quadraticCurveTo(0.092, 0.17, 0.066, 0.3);
    c.closePath();
    c.fillStyle = '#d2faff25';
    c.fill();
    c.beginPath();
    c.moveTo(0.054, 0.36);
    c.lineTo(0.046, 0.45);
    c.lineCap = 'round';
    line(c, 0.007, '#d7f9ff26');
    c.restore();
  }
  c.save();
  c.translate(w * 0.5, 0);
  c.scale(unit, unit);
  pill(c, -96, -36, 192, 69, 32, '#11204b');
  pill(c, -94, -41, 188, 69, 31, gradient(c, 0, 29, '#697db4', '#2c396f'));
  pill(c, -69, -23, 138, 41, 20, '#142051');
  for (let i = -1; i <= 1; i++) pill(c, i * 34 - 12, 3, 24, 7, 5, i ? '#6cdeff' : '#ffe77a');
  c.restore();

  c.save();
  c.translate(w / 2, h);
  c.scale(unit, unit);
  const x = w / (2 * unit),
    b = compact ? 165 : 290;
  // Raised instrument hood with swept side panels below the glass.
  c.beginPath();
  c.moveTo(-x - 32, -176);
  c.quadraticCurveTo(-x * 0.81, -102, -b - 72, -116);
  c.bezierCurveTo(-b - 30, -123, -b - 47, -166, -b - 5, -177);
  c.bezierCurveTo(-b * 0.45, -198, b * 0.45, -198, b + 5, -177);
  c.bezierCurveTo(b + 47, -166, b + 30, -123, b + 72, -116);
  c.quadraticCurveTo(x * 0.81, -102, x + 32, -176);
  c.lineTo(x + 32, 50);
  c.lineTo(-x - 32, 50);
  c.closePath();
  c.lineJoin = 'round';
  line(c, 38, '#28336733');
  line(c, 26, '#1b2451');
  line(c, 20, '#f49231');
  line(c, 15, '#ffdf72');
  line(c, 10, '#fff9e0');
  c.fillStyle = gradient(c, -193, 205, '#8894ce', '#424c91', '#1d285c', '#141c43');
  c.fill();
  line(c, 4, '#152355');
  c.translate(0, -95);
  for (const sign of [-1, 1]) {
    c.save();
    c.scale(sign, 1);
    // Outer instrument pods have lit keys and small louvres.
    const extra = Math.min(630, x - 18) - (b + 150);
    if (extra > 52) {
      c.translate(b + 146, 0);
      c.rotate(-0.16);
      pill(c, 0, -12, extra, 98, 19, '#7983b0');
      pill(c, 1, -17, extra - 2, 98, 19, gradient(c, -17, 98, '#111a46', '#303766'));
      const n = Math.min(5, Math.floor(extra / 37));
      const stride = (extra - 20) / n;
      for (let j = 0; j < n; j++) {
        const key = ['#67ffff', '#90ffcd', '#ffcc45', '#ff5e65', '#67afff'][j];
        pill(c, 12 + j * stride, 0, stride - 5, 25, 7, '#090f39');
        pill(c, 12 + j * stride, -2, stride - 5, 22, 6, gradient(c, -2, 22, '#fff', key, key));
      }
      for (let i = 0; i < 3; i++) pill(c, 16, 36 + i * 11, extra - 32, 5, 4, '#0e1845');
    }
    c.restore();
    for (const z of [-1, 1]) {
      const px = sign * (b - 10),
        py = 63 * z;
      dot(c, px, py, 6, '#293461');
      dot(c, px, py - 1, 4, '#96acd9');
      pill(c, px - 2.8, py - 2, 5.6, 2, 1, '#506390');
    }
    if (!compact) {
      const offset = sign * 218;
      dot(c, offset, 0, 65, '#171b48');
      dot(c, offset, -3, 63, '#97a3d8');
      dot(c, offset, 0, 60, '#2c3967');
      dot(c, offset, 0, 55, '#151e49');
      for (let j = 0; j < 23; j++) {
        c.save();
        c.translate(offset, 0);
        c.rotate(-2.2 + j * 0.2);
        pill(c, -2.8, -49, 5.6, j % 2 ? 7 : 13, 2, j >= 19 ? '#ff846b' : j >= 14 ? '#ffdb6f' : '#65e9ff');
        c.restore();
      }
      c.fillStyle = '#c9e6ff';
      c.font = '900 15px nunito, sans-serif';
      c.textAlign = 'center';
      c.fillText(sign < 0 ? 'ТЯГА' : 'ВЫСОТА', offset, 35);
    }
  }
  pill(c, -151, -76, 302, 154, 33, '#161c4a');
  pill(c, -148, -75, 296, 148, 32, gradient(c, -75, 150, '#ced4fe', '#828ac4', '#444e89'));
  pill(c, -142, -70, 284, 138, 27, '#0b143b');
  pill(c, -136, -65, 272, 127, 23, gradient(c, -65, 125, '#153778', '#0d2051'));
  c.restore();
}

// One articulated pair of gloves. Local +Z faces the pilot. Thumb on the
// inboard edge of the grip; sleeve and cuff angle back towards the elbow.
function control(sleeve) {
  const root = group(null);
  const blue = '#253476',
    white = '#f9fbff',
    ice = '#b9ccf2',
    gold = '#ffb137';
  cyl(root, blue, 0, -111, -16, 20, 30, 235, 32);
  cyl(root, '#6175bb', 0, 8, -14, 22, 22, 116, 32);
  box(root, blue, -3, 48, -11, 69, 73, 53, 19);
  box(root, '#586bb5', -3, 51, 7, 61, 60, 25, 12);
  box(root, '#243568', -8, 56, 20, 42, 37, 8, 4);
  ball(root, '#ff4949', -8, 57, 24, 16, 14, 9, 24);
  ball(root, '#ffb490', -12, 64, 31, 6, 2, 1, 16).rotation.z = 0.34;
  const wrist = group(root, 19, -46, 19);
  wrist.rotation.z = 0.51;
  wrist.rotation.x = -0.19;
  cyl(wrist, sleeve, 0, -164, 0, 36, 62, 280, 32);
  cyl(wrist, blue, 0, -33, 0, 39, 41, 26, 32);
  cyl(wrist, gold, 0, -27, 0, 42, 42, 10, 32);
  cyl(wrist, white, 0, -9, 0, 40, 44, 24, 32);
  cyl(wrist, ice, 0, 4, 0, 37, 38, 7, 32);
  // Curled fingertips on the far side, raised knuckles and palm on the near side.
  for (let i = 0; i < 4; i++) {
    const y = 24 - 15 * i;
    ball(root, ice, -18, y, -19, 18, 10, 15, 16);
    ball(root, white, 25 - i * 2, y, 1, 24 - i, 12, 23, 20);
  }
  ball(root, white, 10, -4, 24, 38, 42, 25, 28).rotation.z = 0.36;
  ball(root, ice, -17, 5, 22, 17, 33, 17, 22).rotation.z = -0.42;
  ball(root, white, -18, 18, 29, 17, 33, 16, 24).rotation.z = -0.28;
  const patch = group(root, 16, -7, 47);
  patch.rotation.y = 0.17;
  patch.rotation.x = 0.075;
  ball(patch, ice, 0, 0, 0, 18, 17, 3.8, 24);
  ball(patch, blue, 0, 0, 2, 15, 14, 3, 24);
  star(patch, gold, 0, 0, 5, 10);
  return bake(root);
}

// Bake the non-moving trim only on resize. Keep the animated display small
// so star flight never needs to upload a full-screen texture per frame.
function overlay(scene, order) {
  const canvas = document.createElement('canvas');
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.minFilter = T.LinearFilter;
  map.generateMipmaps = false;
  const plane = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      depthTest: false,
    }),
  );
  scene.add(plane);
  plane.renderOrder = order;
  return { canvas, map, plane };
}
function instruments(c, text, thrust, level, compact, legend = 'А В Т О П И Л О Т') {
  c.clearRect(-300, -80, 600, 160);
  if (!compact) {
    for (const s of [-1, 1]) {
      c.save();
      c.translate(s * 218, 0);
      c.rotate(-2.2 + 4.4 * (s > 0 ? level : thrust));
      c.fillStyle = '#ff7657';
      c.beginPath();
      c.moveTo(-5, 0);
      c.lineTo(0, -38);
      c.lineTo(5, 0);
      c.fill();
      dot(c, 0, 0, 10, '#606fae');
      dot(c, 0, 0, 7, '#ffecb6');
      c.restore();
    }
  }
  c.save();
  c.beginPath();
  c.roundRect(-135, -64, 270, 125, 23);
  line(c, 2, '#57d6ff');
  c.textAlign = 'center';
  c.font = '900 15px nunito, sans-serif';
  c.fillStyle = '#7bf4ff';
  c.fillText(legend, 0, -32, 148);
  for (const s of [-1, 1]) dot(c, s * 86, -37, 4, '#67ffca');
  c.fillStyle = '#fff';
  c.font = '1000 30px nunito, sans-serif';
  c.fillText(text, 0, 10, 244);
  for (let i = 0; i < 16; i++) {
    const active = i < 16 * thrust;
    pill(c, -102 + i * 13, 29, 9, 13, 3, active ? (i < 12 ? '#53f5ee' : '#ffc657') : '#304e87');
  }
  c.restore();
}

// Perspective projection of particles passing the front window. Their tails
// stretch as the ship accelerates. This uses one reusable geometry buffer.
function slipstream(scene) {
  const rnd = dice(9624);
  const items = Array.from({ length: 196 }, () => {
    const angle = rnd() * tau;
    return {
      x: Math.cos(angle),
      y: Math.sin(angle),
      z: rnd(),
      r: 0.065 + rnd() * 0.27,
      size: 0.5 + rnd() * 1.55,
    };
  });
  const geo = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array(items.length * 9), 3);
  pos.setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position', pos);
  const colors = [];
  for (let i = 0; i < items.length; i++) {
    const col = new T.Color(['#62ebff', '#c6bdff', '#fff8b6', '#ffbef8', '#fdffff'][i % 5]);
    for (const alpha of [0, 0.9, 0.9]) colors.push(col.r, col.g, col.b, alpha);
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 4));
  const streaks = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: T.DoubleSide,
      vertexColors: true,
    }),
  );
  streaks.material.forceSinglePass = true;
  streaks.frustumCulled = false;
  streaks.renderOrder = -1;
  scene.add(streaks);
  return (time, speed, w, h, course) => {
    streaks.visible = speed > 0.001;
    if (!streaks.visible) return;
    const k = Math.min(w, h);
    streaks.material.opacity = speed;
    let j = 0;
    for (const p of items) {
      const z = 1.05 - ((p.z + time * 0.87) % 1);
      const r = (p.r * k) / z;
      const tail = (p.r * k) / (z + 0.135 * speed);
      const s = (p.size * k) / 800;
      const drift = course * w * 0.087;
      pos.setXYZ(j++, p.x * tail - drift, p.y * tail + h * 0.581, 0);
      pos.setXYZ(j++, p.x * r + p.y * s - drift, p.y * r - p.x * s + h * 0.581, 0);
      pos.setXYZ(j++, p.x * r - p.y * s - drift, p.y * r + p.x * s + h * 0.581, 0);
    }
    pos.needsUpdate = true;
  };
}

export function cockpit() {
  const layer = new T.Scene(),
    controls = new T.Scene();
  const lens = new T.OrthographicCamera(-1, 1, 1, 0, 1, 2400);
  lens.position.z = 1200;
  const frame = overlay(layer, 0),
    dial = overlay(layer, 1);
  dial.canvas.width = 1200;
  dial.canvas.height = 320;
  const screen = dial.canvas.getContext('2d');
  screen.setTransform(2, 0, 0, 2, 600, 160);
  const trails = slipstream(layer);
  // A distant light on the flight path resolves into the approaching world.
  const light = new T.Sprite(
    new T.SpriteMaterial({
      depthWrite: false,
      depthTest: false,
      transparent: true,
      blending: T.AdditiveBlending,
      map: paint(256, 256, (c) => {
        c.translate(128, 128);
        const halo = c.createRadialGradient(0, 0, 0, 0, 0, 128);
        halo.addColorStop(0, '#fffff8');
        halo.addColorStop(0.08, '#a8feffcf');
        halo.addColorStop(0.27, '#71c6ff8c');
        halo.addColorStop(1, '#563dff00');
        c.fillStyle = halo;
        c.fillRect(-128, -128, 256, 256);
        c.fillStyle = '#fffbda';
        c.beginPath();
        c.moveTo(0, -39);
        for (let j = 0; j < 4; j++) {
          c.quadraticCurveTo(2, -2, 39, 0);
          c.rotate(PI / 2);
        }
        c.fill();
      }),
    }),
  );
  light.renderOrder = -2;
  layer.add(light);
  const fabric = special(new T.MeshStandardMaterial({ color: shirts[0] }));
  const right = control(fabric),
    left = right.clone();
  const sun = new T.DirectionalLight('#fff0d3', 2.45);
  sun.position.set(-4, 8, 7);
  const rim = new T.DirectionalLight('#67eaff', 2.75);
  rim.position.set(1, 3, -4);
  controls.add(right, left, sun, rim, new T.HemisphereLight('#f0f8ff', '#8593f5', 1.8));

  let width, height, density, unit, compact;
  function size(w, h, pixelRatio) {
    width = w;
    height = h;
    density = pixelRatio;
    lens.left = -w / 2;
    lens.right = w / 2;
    lens.top = h;
    lens.updateProjectionMatrix();
    compact = w / h < 1.11;
    unit = Math.min(w / (compact ? 612 : 870), h / 800);
    // WebGL allocates texture storage at a fixed size. Release it before
    // changing the dimensions, e.g. when a phone is turned mid-flight.
    frame.map.dispose();
    frame.canvas.width = Math.round(w * pixelRatio);
    frame.canvas.height = Math.round(h * pixelRatio);
    const c = frame.canvas.getContext('2d');
    c.scale(pixelRatio, pixelRatio);
    canopy(c, w, h, unit, compact);
    frame.map.needsUpdate = true;
    frame.plane.scale.set(w, h, 1);
    frame.plane.position.y = h / 2;
    dial.plane.scale.set(600 * unit, 160 * unit, 1);
    dial.plane.position.y = 95 * unit;
  }
  function draw(
    renderer,
    w,
    h,
    time,
    { text, level, thrust, warp = 0, bank = 0, glint = 0, course = 0, flow = time, legend },
  ) {
    const densityNow = renderer.getPixelRatio();
    if (width !== w || height !== h || density !== densityNow) size(w, h, densityNow);
    instruments(screen, text, thrust, level, compact, legend);
    dial.map.needsUpdate = true;
    trails(flow, warp, w, h, course);
    light.visible = glint > 0;
    light.material.opacity = glint;
    light.position.y = h * 0.581;
    light.scale.setScalar(Math.min(w, h) * (0.1 + 0.58 * glint ** 3));
    for (const side of [-1, 1]) {
      const arm = side === 1 ? right : left;
      const reach = side * bank * 15;
      arm.scale.set(unit * side, unit, unit).multiplyScalar(1.16);
      arm.position.set(side * (compact ? 226 : 365) * unit, (109 + thrust * 18 + reach) * unit, 0);
      arm.rotation.set(-0.08 - thrust * 0.14, -0.28 * side, side * 0.14 + bank * 0.09);
    }
    renderer.clearDepth();
    renderer.render(layer, lens);
    renderer.render(controls, lens);
  }
  return { draw, dress: (shirt) => fabric.color.set(shirts[shirt] || shirts[0]) };
}

import * as T from 'three';
import { paint, dice, clock } from './paint.js';
import { mesh, special, tau } from './shapes.js';

// One atlas for the five marquees, exhibition prints and miniature arcade screens.
// Cells have a gutter to keep the colours apart at distant mip levels.
const cells = {
  arcade: [0, 0, 1024, 176],
  lab: [0, 176, 1024, 176],
  cinema: [0, 352, 1024, 176],
  studio: [0, 528, 1024, 176],
  expo: [0, 704, 1024, 176],
  flight: [0, 880, 256, 420],
  orbit: [256, 880, 256, 420],
  moon: [512, 880, 256, 420],
  sun: [768, 880, 256, 420],
  heart: [0, 1300, 256, 236],
  rocket: [256, 1300, 256, 236],
  atom: [512, 1300, 256, 236],
  wave: [768, 1300, 256, 236],
};
function lettering(c, w, h, title, text, top, bottom, shadow) {
  const gradient = c.createLinearGradient(0, 0, 0, h);
  gradient.addColorStop(0, top);
  gradient.addColorStop(1, bottom);
  c.fillStyle = gradient;
  c.fillRect(0, 0, w, h);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '1000 130px nunito, sans-serif';
  c.fillStyle = shadow;
  c.fillText(title, w / 2, h * 0.57, w * 0.91);
  c.fillStyle = text;
  c.fillText(title, w / 2, h * 0.51, w * 0.91);
}
function artwork(c) {
  const rand = dice(2214);
  function cell(name, render) {
    const [x, y, w, h] = cells[name];
    c.save();
    c.translate(x, y);
    c.beginPath();
    c.rect(0, 0, w, h);
    c.clip();
    render(w, h);
    c.restore();
  }
  function ellipse(x, y, rx, ry, col, angle = 0) {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(x, y, rx, ry, angle, 0, tau);
    c.fill();
  }
  function stroke(x, y, rx, ry, col, width, angle = 0) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, angle, 0, tau);
    c.strokeStyle = col;
    c.lineWidth = width;
    c.stroke();
  }
  function poly(color, pts) {
    c.fillStyle = color;
    c.beginPath();
    for (const [x, y] of pts) c.lineTo(x, y);
    c.closePath();
    c.fill();
  }
  function spark(x, y, r) {
    poly(
      '#fff4ab',
      Array.from({ length: 8 }, (_, i) => [
        x + Math.cos((i * tau) / 8) * r * (i % 2 ? 0.28 : 1),
        y + Math.sin((i * tau) / 8) * r * (i % 2 ? 0.28 : 1),
      ]),
    );
  }
  const legend = [
    ['arcade', 'ИГРОВОЙ ЦЕНТР', '#83fff7', '#282060', '#211445', '#934cdd'],
    ['lab', 'ЛАБОРАТОРИЯ', '#fffcdc', '#16848f', '#104560', '#163c50'],
    ['cinema', 'К И Н О', '#b82843', '#fffbe1', '#ffdb87', '#efa65a'],
    ['studio', 'СТУДИЯ ЗВУКА', '#ffe0ec', '#381943', '#251a49', '#aa3987'],
    ['expo', 'ПАВИЛЬОН', '#ffe27d', '#254faa', '#1e326e', '#101943'],
  ];
  for (const [name, ...args] of legend) cell(name, (w, h) => lettering(c, w, h, ...args));
  for (const name of ['flight', 'orbit', 'moon', 'sun'])
    cell(name, (w, h) => {
      const sunset = name === 'sun' || name === 'orbit';
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, sunset ? '#422351' : '#101843');
      g.addColorStop(0.58, sunset ? '#e45158' : '#296ac1');
      g.addColorStop(1, sunset ? '#ffcb51' : '#7ef4e4');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 36; i++) spark(rand() * w, rand() * h * 0.76, rand() * 7 + 1);
      const planet = sunset ? '#ffda78' : '#84edff';
      ellipse(125, 155, 78, 78, planet);
      if (name === 'orbit') stroke(125, 155, 117, 25, '#fff0c8', 11, -0.32);
      if (name === 'moon') ellipse(96, 132, 68, 64, '#204984');
      for (let i = 0; i < 3; i++) {
        const ridge = [[0, h]];
        for (let j = 0; j <= 6; j++) ridge.push([(j * w) / 6, 242 + 47 * i + rand() * 74]);
        ridge.push([w, h]);
        poly((sunset ? ['#de5553', '#8a3853', '#3d2149'] : ['#5584c4', '#364489', '#191d55'])[i], ridge);
      }
      if (name === 'flight') {
        c.save();
        c.translate(117, 182);
        c.rotate(0.52);
        poly('#ff852b', [
          [-16, 58],
          [16, 58],
          [0, 183],
        ]);
        poly('#ffda50', [
          [-8, 58],
          [8, 58],
          [0, 148],
        ]);
        poly('#fe3f50', [
          [0, -46],
          [57, 57],
          [0, 37],
          [-57, 57],
        ]);
        ellipse(0, -10, 32, 89, '#fffbe6');
        poly('#ec3b49', [
          [-25, -63],
          [0, -110],
          [25, -63],
        ]);
        ellipse(0, -19, 21, 21, '#192352');
        ellipse(0, -19, 14, 14, '#21d4ff');
        c.restore();
      }
      if (name === 'flight' || name === 'orbit') {
        c.textAlign = 'center';
        c.fillStyle = '#ffedad';
        c.font = '1000 41px nunito, sans-serif';
        c.fillText(name === 'flight' ? 'ПЕРВЫЙ ПОЛЁТ' : 'ОРБИТА', 128, 328, 228);
        c.fillStyle = '#fff';
        c.fillText('ПРИМЕР',128,385,214);
      } else {
        spark(184, 75, 25);
        spark(65, 201, 14);
      }
    });
  for (const name of ['heart', 'rocket', 'atom', 'wave'])
    cell(name, (w, h) => {
      c.fillStyle = '#111736';
      c.fillRect(0, 0, w, h);
      if (name === 'atom') {
        for (let i = 0; i < 3; i++) stroke(128, 118, 92, 34, '#59edf3', 8, (i * tau) / 6);
        ellipse(128, 118, 21, 21, '#ffd44c');
      } else if (name === 'wave') {
        for (let i = 0; i < 13; i++) {
          const size = 12 + 68 * Math.pow(Math.sin(i * 0.72), 2);
          c.fillStyle = i % 2 ? '#ff8fc9' : '#71f1ee';
          c.fillRect(i * 16 + 27, 118 - size, 10, 2 * size);
        }
      } else {
        const rows =
          name === 'heart'
            ? ['01100110', '12111111', '12111111', '11111111', '01111110', '00111100', '00011000']
            : ['00011000', '00111100', '00122100', '00111100', '01111110', '11011011', '00100100'];
        rows.forEach((row, j) =>
          [...row].forEach((value, i) => {
            if (value !== '0') {
              c.fillStyle = value === '2' ? '#ffefac' : name === 'heart' ? '#fe5087' : '#4df5e9';
              c.fillRect(24 + 26 * i, 26 + j * 26, 26, 26);
            }
          }),
        );
      }
      c.fillStyle = '#a1ccff23';
      for (let j = 0; j < h; j += 8) c.fillRect(0, j, w, 3);
    });
}
const map = paint(1024, 1536, artwork);
document.fonts.ready.then(() => {
  artwork(map.image.getContext('2d'));
  map.needsUpdate = true;
});
const print = special(new T.MeshBasicMaterial({ map }), false);
export function sign(p, name, x, y, z, w, h) {
  const [left, top, width, height] = cells[name],
    g = new T.PlaneGeometry(w, h),
    uv = g.attributes.uv;
  for (let i = 0; i < 4; i++)
    uv.setXY(
      i,
      (left + 6 + uv.getX(i) * (width - 12)) / 1024,
      1 - (top + 6 + (1 - uv.getY(i)) * (height - 12)) / 1536,
    );
  return mesh(p, g, print, x, y, z);
}

// Coloured LED trims share one shader. The clock stops when reduced motion is enabled.
const lamps = special(new T.MeshBasicMaterial({ vertexColors: true }), false);
const night = { value: 0 };
lamps.onBeforeCompile = (s) => {
  s.uniforms.seconds = clock;
  s.uniforms.evening = night;
  s.vertexShader =
    'uniform float seconds; varying vec3 fixture;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n fixture=position;\nif(abs(position.x)>1.0 && position.z>1.253 && position.z<1.304 && position.y>1.583 && position.y<1.92) { float bar=floor((abs(position.x)-.99)*14.); transformed.y=1.753+(position.y-1.753)*(.74+.26*sin(seconds*4.3+bar*2.)); }',
    );
  s.fragmentShader =
    'varying vec3 fixture; uniform float seconds, evening;\n' +
    s.fragmentShader.replace(
      '#include <color_fragment>',
      `
 #include <color_fragment>
 float shimmer=sin(seconds*2.7+fixture.x*5.2+fixture.y*1.6);
 diffuseColor.rgb *= (.94+.16*shimmer)+evening*(.5+.28*shimmer);
 `,
    );
};
const tints = new Map();
export function led(color) {
  if (!tints.has(color)) {
    const m = new T.MeshBasicMaterial({ color });
    m.userData.batch = lamps;
    tints.set(color, m);
  }
  return tints.get(color);
}
export function eveningLights(on) {
  night.value = Number(on);
}

// Bake each light's falloff into the local coordinates of its building.
// The facade gets a warm pool at the entrance and reflected light above the sign.
const litMaterials = new Map();
export function lightFacade(site) {
  for (const o of site.children) {
    const source = o.material;
    if (!source?.isMeshStandardMaterial || !source.vertexColors) continue;
    if (!litMaterials.has(source)) {
      const m = source.clone();
      m.onBeforeCompile = (s) => {
        s.uniforms.evening = night;
        s.vertexShader =
          'varying vec3 facade;\n' +
          s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n facade=position;');
        s.fragmentShader =
          'varying vec3 facade; uniform float evening;\n' +
          s.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
    float inside = smoothstep(.47, 1.11, facade.z);
    float porch = inside*exp(-dot(facade.xy-vec2(0.,.95),facade.xy-vec2(0.,.95))*.91);
    float wash = inside*exp(-7.*abs(facade.y-1.42));
    float bounce = smoothstep(1.95, 2.67, facade.y) * (.28+.5*smoothstep(-.21,.66,facade.z));
    outgoingLight *= .94+.06*smoothstep(.15, .41, facade.y);
    outgoingLight += diffuseColor.rgb * (porch*.148 + evening * vec3(1.,.51,.205)*(porch*.84+wash*.85+bounce*.76));
    outgoingLight += vec3(.083,.029,.008) * (porch+wash) * evening;
    #include <opaque_fragment>
    `,
          );
      };
      m.customProgramCacheKey = () => 'venue-porch';
      litMaterials.set(source, m);
    }
    o.material = litMaterials.get(source);
  }
}

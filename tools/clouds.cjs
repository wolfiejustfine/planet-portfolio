// Bake four original cloud banks. Only the compact light/opacity atlas ships to the browser.
// Run from the project root with pngjs available, as in the visual tests.
const { PNG } = require('pngjs');
const { writeFileSync } = require('node:fs');
const width = 384,
  height = 176;
const profiles = [
  [
    [53, 25],
    [91, 37],
    [128, 57],
    [168, 47],
    [212, 49],
    [258, 33],
    [302, 26],
    [339, 15],
  ],
  [
    [50, 21],
    [84, 31],
    [125, 39],
    [168, 47],
    [212, 56],
    [257, 60],
    [298, 36],
    [334, 21],
  ],
  [
    [49, 21],
    [86, 27],
    [120, 43],
    [150, 35],
    [187, 34],
    [231, 48],
    [266, 40],
    [303, 31],
    [331, 18],
  ],
  [
    [54, 17],
    [95, 28],
    [148, 51],
    [200, 64],
    [245, 38],
    [291, 19],
    [336, 13],
  ],
];
let seed = 97581;
const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const clamp = (x) => Math.min(1, Math.max(0, x));
const png = new PNG({ width, height: height * profiles.length });

function sculpt(profile, row) {
  const depth = new Float32Array(width * height);
  function lobe(cx, cy, cz, r, level) {
    const ry = r * (0.71 + 0.36 * random());
    for (let y = Math.max(0, Math.floor(cy - ry)); y < Math.min(height, cy + ry + 1); y++) {
      for (let x = Math.max(0, Math.floor(cx - r)); x < Math.min(width, cx + r + 1); x++) {
        const d = 1 - ((x - cx) / r) ** 2 - ((y - cy) / ry) ** 2;
        if (d <= 0) continue;
        const i = x + y * width,
          z = cz + r * Math.sqrt(d);
        const blend = Math.max(0, 4 - Math.abs(depth[i] - z));
        depth[i] = Math.max(depth[i], z) + (blend * blend) / 16;
      }
    }
    if (level > 0)
      for (let i = 0; i < 10; i++) {
        const a = (6.283 * (i + random())) / 10,
          f = 0.72 + 0.27 * random();
        lobe(
          cx + r * f * Math.cos(a),
          cy + ry * f * Math.sin(a),
          cz + r * (0.26 + 0.54 * random()),
          r * (0.205 + 0.24 * random()),
          level - 1,
        );
      }
  }
  for (const [x, r] of profile) {
    lobe(x, 132 - r * 0.9, 4, r, 2);
    lobe(x + random() * 11, 124 - r * 0.27, r * 0.78, r * 0.48, 2);
  }
  const depthAt = (x, y) =>
    depth[Math.max(0, Math.min(width - 1, x)) + Math.max(0, Math.min(height - 1, y)) * width];
  // Soft self-shadow and a rim facing the sun, stored independently of the sky palette.
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const z = depthAt(x, y);
      if (!z) continue;
      const dx = depthAt(x + 2, y) - depthAt(x - 2, y),
        dy = depthAt(x, y + 2) - depthAt(x, y - 2);
      const direct = (dx * 0.46 + dy * 0.82 + 1.6) / Math.hypot(dx, dy, 4);
      let shadow = 0;
      for (let j = 3; j <= 64; j += 3) shadow = Math.max(shadow, (depthAt(x - (j >> 1), y - j) - z) / j);
      const rim = depthAt(x - 2, y - 5) === 0 ? 0.15 : 0;
      const light = clamp(
        0.721 + 0.18 * direct - 0.17 * clamp(shadow - 0.3) + rim - 0.31 * clamp((y - 77) / 68),
      );
      const edge = Math.min(x, width - x, y, height - y);
      const opacity = clamp((edge - 4) / 13) * clamp((163 - y) / 19);
      const k = 4 * (x + (y + row * height) * width);
      png.data[k] = png.data[k + 1] = png.data[k + 2] = Math.round(255 * light);
      png.data[k + 3] = Math.round(255 * opacity);
    }
}
// Slight diffusion of the brightest ridges. Blur in premultiplied space.
function soften() {
  const src = Buffer.from(png.data);
  for (let y = 2; y < png.height - 2; y++)
    for (let x = 2; x < width - 2; x++) {
      let a = 0,
        light = 0;
      for (let j = -2; j <= 2; j++)
        for (let i = -2; i <= 2; i++) {
          const k = 4 * (x + i + (y + j) * width),
            v = src[k + 3] * (3 - Math.abs(i)) * (3 - Math.abs(j));
          light += v * src[k];
          a += v;
        }
      const k = 4 * (x + y * width);
      if (a) png.data[k] = png.data[k + 1] = png.data[k + 2] = Math.round(light / a);
      png.data[k + 3] = Math.round(a / 81);
    }
}
profiles.forEach(sculpt);
soften();
soften();
writeFileSync('src/cumulus.png', PNG.sync.write(png, { colorType: 4 }));

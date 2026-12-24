import day0 from './maps/day0.webp';
import day1 from './maps/day1.webp';
import day2 from './maps/day2.webp';
import day3 from './maps/day3.webp';
import day4 from './maps/day4.webp';
import day5 from './maps/day5.webp';
import { levelsFor } from './evolution.js';
import night0 from './maps/night0.webp';
import night1 from './maps/night1.webp';
import night2 from './maps/night2.webp';
import night3 from './maps/night3.webp';
import night4 from './maps/night4.webp';
import night5 from './maps/night5.webp';

const day = [day0, day1, day2, day3, day4, day5];
const night = [night0, night1, night2, night3, night4, night5];
// A fixed view allows six radial slices to be assembled independently.
// Keep at most the twelve source layers and the currently requested composite.
const layers = new Map();
function layer(src) {
  if (!layers.has(src)) {
    const img = new Image();
    img.src = src;
    layers.set(
      src,
      img.decode().then(() => img),
    );
  }
  return layers.get(src);
}
let recent;
export function mapFor(d, levels = levelsFor(d), dark = d.night) {
  const sources = dark ? night : day;
  const key = [dark, d.done === 6, ...levels].join('/');
  if (recent?.key === key) return recent.promise;
  const promise = Promise.all(levels.map((l) => layer(sources[l]))).then((images) => {
    const canvas = document.createElement('canvas');
    const size = (canvas.width = canvas.height = 880);
    const c = canvas.getContext('2d');
    c.drawImage(images[0], 0, 0);
    for (let i = 1; i < 6; i++) {
      if (images[i] === images[0]) continue;
      c.save();
      c.beginPath();
      c.moveTo(size / 2, size / 2);
      for (const a of [i - 2.5, i - 1.5])
        c.lineTo(size * (0.5 + Math.cos((a * Math.PI) / 3)), size * (0.5 + Math.sin((a * Math.PI) / 3)));
      c.closePath();
      c.clip();
      c.drawImage(images[i], 0, 0);
      c.restore();
    }
    if (d.done === 6) {
      c.font = '900 62px nunito';
      c.lineWidth = 7;
      c.strokeStyle = '#fffbc2';
      c.fillStyle = '#ffae19';
      c.strokeText('★', 206, 174);
      c.fillText('★', 206, 174);
    }
    return canvas.toDataURL('image/webp', 0.94);
  });
  recent = { key, promise };
  return promise;
}

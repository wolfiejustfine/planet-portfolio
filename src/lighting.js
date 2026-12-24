import * as T from 'three';
const palette = (...colors) => colors.map((color) => new T.Color(color));

// All colours are mixed in Three's linear light space. The morning key is
// peach with a cool skylight, while the western light is deeper amber.
const sky = palette('#bddffd', '#ffdfd0', '#ffa575', '#46568a');
const upper = palette('#fff8df', '#fff4fa', '#ffd7ad', '#acbcff');
const bounce = palette('#bbdeff', '#adbaee', '#a087d0', '#8a6ac0');
const sun = palette('#fff4d7', '#ffd096', '#ffba66', '#809cff');
const lava = palette('#fff4d7', '#ffd096', '#ffba66', '#ff8b67');
const back = palette('#cff0ff', '#ffa1b4', '#ff8170', '#9c8bff');
const soft = palette('#ffe6c8', '#fbddeb', '#ffbeab', '#90bfff');

export function surfaceLight(scene, hemi, key, rim, fill, spot, glow, effects) {
  const morning = document.querySelector('#firstLight');
  const evening = document.querySelector('#afterglow');
  const stars = document.querySelector('#specks');
  const nightSky = document.querySelector('.sky .night');
  nightSky.style.transition = 'none';
  spot.position.set(-1.18, -0.61, 12.58);
  const overcast = document.querySelector('#overcast');
  const fog = new T.Color(),
    high = new T.Color();
  const midnight = new T.Color('#18224c');
  let lastClimate;
  return (light, region, weather) => {
    const { dawn, dusk, dark, lamps, east } = light;
    const day = 1 - dawn - dusk - dark;
    const tone = (target, [a, b, c, d]) =>
      target.setRGB(
        day * a.r + dawn * b.r + dusk * c.r + dark * d.r,
        day * a.g + dawn * b.g + dusk * c.g + dark * d.g,
        day * a.b + dawn * b.b + dusk * c.b + dark * d.b,
      );
    // Normalize CSS alpha for the layers underneath the two twilight skies.
    const visible = 1 - dawn - dusk;
    nightSky.style.opacity = visible > 0.00001 ? Math.min(1, dark / visible) : 0;
    evening.style.opacity = dawn < 1 ? dusk / (1 - dawn) : 0;
    morning.style.opacity = dawn;
    const cover = weather?.cover ?? 0;
    stars.style.setProperty('--stars', (0.055 + 0.945 * dark + 0.095 * dawn + 0.045 * dusk) * (1 - cover));

    tone(scene.fog.color, sky);
    tone(hemi.color, upper);
    tone(hemi.groundColor, bounce);
    tone(key.color, region === 'magma' ? lava : sun);
    tone(rim.color, back);
    tone(fill.color, soft);
    hemi.intensity = 1.59 - 0.31 * dusk - 0.12 * dawn - (region ? 0.21 : 0.59) * dark;
    key.intensity = 2.38 + 1.23 * dusk + 0.8 * dawn - 1.2 * dark;
    const x = (1 - dark) * 17 * east - 11 * dark;
    key.position.set(x, 15 + 4 * (dusk + dawn), 21 - 13 * (dusk + dawn));
    rim.position.set(-x * 0.5, 4, -6);
    rim.intensity = 1.46 + 1.83 * dusk + 1.12 * dawn + 1.08 * dark;
    fill.intensity = 1.17 - 0.26 * dusk - 0.16 * dawn - 0.474 * dark;
    if (cover) {
      const { climate } = weather;
      if (lastClimate !== climate) {
        overcast.style.background = 'linear-gradient(165deg,' + climate.sky + ' 4%,' + climate.mist + ' 85%)';
        lastClimate = climate;
      }
      fog.set(climate.mist).lerp(midnight, 0.9 * dark);
      high.set(climate.sky).lerp(midnight, 0.65 * dark);
      scene.fog.color.lerp(fog, cover);
      hemi.color.lerp(fog, cover * (0.47 - 0.34 * dark));
      key.color.lerp(fog, cover * 0.64);
      rim.color.lerp(high, cover * 0.52);
      key.intensity *= 1 - 0.65 * cover;
      fill.intensity *= 1 - 0.16 * cover;
      hemi.intensity += 0.18 * cover;
    }
    overcast.style.opacity = cover * (1 - 0.69 * dark);
    glow.emissiveIntensity = 0.35 + dusk + 0.45 * dawn + 2.65 * lamps;
    spot.visible = lamps > 0.001;
    spot.intensity = 3.59 * lamps;
    effects.night(lamps);
  };
}

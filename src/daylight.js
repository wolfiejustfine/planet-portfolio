// The clock advances only on the active planet. Its continuous weights are
// shared by the sky, real shadow caster, windows, flora and water.
export const daySeconds = 240;
export const presets = { sunrise: 6, day: 12, sunset: 18, night: 0 };
export function phaseAt(hour) {
  return hour < 4 || hour >= 20 ? 'night' : hour < 8.5 ? 'sunrise' : hour < 15.5 ? 'day' : 'sunset';
}
const clamp = (x) => Math.max(0, Math.min(1, x));
function smooth(a, b, t) {
  const x = clamp((t - a) / (b - a));
  return x * x * (3 - 2 * x);
}

export function sunlight(hour) {
  const h = ((hour % 24) + 24) % 24;
  const morning = smooth(4, 6, h),
    evening = smooth(18, 20, h);
  const dawn = morning * (1 - smooth(6, 9, h));
  const dusk = smooth(15, 18, h) * (1 - evening);
  const dark = 1 - morning + evening;
  const arc = Math.PI * clamp((h - 4) / 16);
  // Reset the sun's path only while its disc and direct light are invisible.
  return {
    dawn,
    dusk,
    dark,
    east: Math.cos(arc),
    height: Math.sin(arc),
    sun: smooth(4.65, 5.9, h) * (1 - smooth(18.1, 19.35, h)),
    moon: smooth(0.22, 0.96, dark),
    lamps: smooth(0.03, 0.85, dark),
  };
}

export function planetClock(hour, auto = true) {
  let light = sunlight(hour),
    fade = null;
  return {
    hour,
    auto,
    get light() {
      return light;
    },
    get changing() {
      return !!fade;
    },
    seek(next, instant = false) {
      this.auto = false;
      this.hour = next;
      const target = sunlight(next);
      if (instant) {
        fade = null;
        light = target;
      } else {
        // When jumping straight to night keep the disc on the same horizon.
        // While hidden it can change sides ready for the next sunrise.
        const from = { ...light };
        if (!from.sun) from.east = target.east;
        if (!target.sun) target.east = from.east;
        fade = { from, target, time: 0 };
        light = { ...light };
      }
    },
    tick(seconds, hold = false, still = false) {
      if (fade) {
        fade.time += seconds;
        const t = still ? 1 : smooth(0, 1.35, fade.time);
        if (t === 1) {
          light = fade.target;
          fade = null;
        } else {
          for (const key in light) light[key] = fade.from[key] + (fade.target[key] - fade.from[key]) * t;
          // Direct sunrise/sunset previews travel over the canopy.
          const span = fade.target.east - fade.from.east;
          light.height = Math.min(1, light.height + 0.53 * span * span * t * (1 - t));
        }
        return true;
      }
      if (!this.auto || hold || still || seconds <= 0) return false;
      this.hour = (this.hour + (24 * seconds) / daySeconds) % 24;
      light = sunlight(this.hour);
      return true;
    },
  };
}

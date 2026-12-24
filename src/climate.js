// A forecast belongs to one open planet. The sun can be paused or moved
// without interrupting a shower. No wall-clock callbacks survive takeoff.
export const climates = {
  home: { name: 'Дождь', icon: 'rain', sky: '#4762a2', mist: '#b7e5ff', shade: 0.93, gust: 0.45 },
  aurora: { name: 'Снегопад', icon: 'snow', sky: '#5974c9', mist: '#d8fcff', shade: 0.68, gust: 0.54 },
  amber: { name: 'Листопад', icon: 'leaf', sky: '#e98262', mist: '#ffe9a7', shade: 0.26, gust: 0.94 },
  ocean: { name: 'Пузырьки', icon: 'bubbles', sky: '#1385ca', mist: '#a1fff1', shade: 0.43, gust: 0.58 },
  neon: { name: 'Звездопад', icon: 'comet', sky: '#372483', mist: '#9b5bfb', shade: 0.83, gust: 0.16 },
  fantasy: { name: 'Лепестки', icon: 'flower', sky: '#b05fdb', mist: '#ffd1ec', shade: 0.33, gust: 0.52 },
  magma: { name: 'Пеплопад', icon: 'embers', sky: '#72365e', mist: '#ff9261', shade: 0.75, gust: 0.66 },
};

export function forecast(id, random = Math.random) {
  let remaining = 14 + random() * 8;
  let event = false,
    fade = null;

  function transition(target, seconds) {
    fade = { from: local.amount, target, seconds, elapsed: 0 };
  }
  function advance(seconds) {
    if (!fade) return;
    fade.elapsed += seconds;
    const t = Math.min(1, fade.elapsed / fade.seconds);
    local.amount = fade.from + (fade.target - fade.from) * t * t * (3 - 2 * t);
    if (t === 1) {
      local.amount = fade.target;
      fade = null;
    }
  }

  const local = {
    id,
    climate: climates[id],
    time: 0,
    amount: 0,
    mode: 'auto',
    get active() {
      return this.amount > 0.15;
    },
    get cover() {
      // Clouds gather first and linger as the last drops fall.
      return this.climate.shade * this.amount * (2 - this.amount);
    },
    choose(mode, instant = false) {
      if (mode === this.mode) return;
      this.mode = mode;
      transition(mode === 'auto' ? Number(event) : Number(mode === 'event'), 1.65);
      if (instant) advance(2);
    },
    tick(seconds, hold = false, still = false) {
      const before = this.amount;
      if (hold) return false;
      if (still) {
        if (fade && this.mode !== 'auto') advance(2);
        return this.amount !== before;
      }
      this.time += seconds;
      if (this.mode === 'auto') {
        // Consume a long frame in sections so crossings retain their fades.
        while (seconds >= remaining) {
          advance(remaining);
          seconds -= remaining;
          event = !event;
          remaining = event ? 26 + random() * 13 : 43 + random() * 36;
          transition(Number(event), 6 + random() * 2);
        }
        remaining -= seconds;
      }
      advance(seconds);
      return this.amount !== before;
    },
  };
  return local;
}

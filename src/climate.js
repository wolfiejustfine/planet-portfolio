import { deposits } from './deposits.js';

// A forecast is independent of the renderer, character and solar clock.
export const climates = {
  home: { name: 'Дождь', icon: 'rain', sky: '#4762a2', mist: '#b7e5ff', shade: 0.93, gust: 0.45 },
  aurora: { name: 'Снегопад', icon: 'snow', sky: '#5974c9', mist: '#d8fcff', shade: 0.68, gust: 0.54 },
  amber: { name: 'Листопад', icon: 'leaf', sky: '#e98262', mist: '#ffe9a7', shade: 0.26, gust: 0.94 },
  ocean: { name: 'Пузырьки', icon: 'bubbles', sky: '#1385ca', mist: '#a1fff1', shade: 0.43, gust: 0.58 },
  neon: { name: 'Звездопад', icon: 'comet', sky: '#372483', mist: '#9b5bfb', shade: 0.83, gust: 0.16 },
  fantasy: { name: 'Лепестки', icon: 'flower', sky: '#b05fdb', mist: '#ffd1ec', shade: 0.33, gust: 0.52 },
  magma: { name: 'Пеплопад', icon: 'embers', sky: '#72365e', mist: '#ff9261', shade: 0.75, gust: 0.66 },
};

export function forecast(id, random = Math.random, first, saved) {
  const surface = deposits(id);
  let remaining = first ?? 14 + random() * 8;
  let event = false,
    fade = null;

  function transition(target, seconds) {
    const from = local.amount;
    // At this point precipitation starts exceeding runoff, or vice versa.
    // Split here so a long frame cannot borrow water from an empty pool.
    const u = (surface.balance - from) / (target - from);
    const turn = u > 0 && u < 1 ? 0.5 - Math.sin(Math.asin(1 - 2 * u) / 3) : 0;
    fade = { from, target, seconds, turn, elapsed: 0 };
  }
  // The antiderivative of smoothstep gives the precipitation that actually
  // reached the surface, including when a frame spans an entire transition.
  const integral = (t) => t * t * t * (1 - 0.5 * t);
  function depositInterval(start, end) {
    const dt = (end - start) * fade.seconds;
    const rain =
      fade.from * dt + (fade.target - fade.from) * fade.seconds * (integral(end) - integral(start));
    surface.collect(dt, rain);
  }
  function advance(seconds, collect = true) {
    if (fade) {
      const dt = Math.min(seconds, fade.seconds - fade.elapsed);
      const start = fade.elapsed / fade.seconds;
      fade.elapsed += dt;
      seconds -= dt;
      const t = fade.elapsed / fade.seconds;
      const span = fade.target - fade.from;
      if (collect) {
        if (start < fade.turn && t > fade.turn) {
          depositInterval(start, fade.turn);
          depositInterval(fade.turn, t);
        } else depositInterval(start, t);
      }
      local.amount = fade.from + span * t * t * (3 - 2 * t);
      if (t >= 1) {
        local.amount = fade.target;
        fade = null;
      }
    }
    if (collect && seconds > 0) surface.collect(seconds, local.amount * seconds);
  }

  const local = {
    id,
    climate: climates[id],
    surface,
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
      if (instant) {
        advance(2, false);
        if (mode === 'event') surface.preview();
      }
    },
    // Manual weather is local to the visit. Let it run its course on departure,
    // even if the player just set the sky to clear during a snowfall.
    release() {
      if (this.mode === 'auto') return;
      event = this.mode === 'event';
      remaining = 14 + random() * 8;
      this.mode = 'auto';
    },
    snapshot() {
      return {
        event,
        remaining,
        mode: this.mode,
        amount: this.amount,
        depth: surface.depth,
        fade: fade && [fade.from, fade.target, fade.seconds, fade.elapsed],
      };
    },
    tick(seconds, hold = false, still = false) {
      const before = this.amount;
      if (hold) return false;
      if (still) {
        if (fade && this.mode !== 'auto') {
          advance(2, false);
          if (this.mode === 'event') surface.preview();
        }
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
  // Only restore numeric weather data. GPU buffers, footsteps and ripples are transient.
  const unit = (n) => Number.isFinite(n) && n >= 0 && n <= 1;
  if (
    saved &&
    unit(saved.depth) &&
    unit(saved.amount) &&
    typeof saved.event === 'boolean' &&
    ['auto', 'clear', 'event'].includes(saved.mode) &&
    Number.isFinite(saved.remaining) &&
    saved.remaining > 0 &&
    saved.remaining <= 90
  ) {
    const target = Number(saved.mode === 'auto' ? saved.event : saved.mode === 'event');
    const [from, to, span, elapsed] = Array.isArray(saved.fade) ? saved.fade : [];
    if (
      unit(from) &&
      target === to &&
      Number.isFinite(span) &&
      span >= 1 &&
      span <= 8 &&
      Number.isFinite(elapsed) &&
      elapsed >= 0 &&
      elapsed < span
    ) {
      local.amount = from;
      transition(to, span);
      advance(elapsed, false);
    } else local.amount = target;
    event = saved.event;
    remaining = saved.remaining;
    local.mode = saved.mode;
    surface.depth = saved.depth;
  }
  return local;
}

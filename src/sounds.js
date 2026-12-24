import sample from './garden.flac';
import cues from './garden.json';
import { bank, chart, deck } from './terrain.js';

// All cues are recordings from one embedded, lossless audio sprite. No network
// requests or new audio elements on a change of scene or a trip to another planet.
export function sounds() {
  const key = 'planet.effects.muted';
  let muted = false, ctx, buffer, master, garden, stream, outside = true;
  let failed = false, nextBird = 3, nextDog = 18, lastStep = -1;
  try { muted = localStorage.getItem(key) === '1'; } catch {}

  function play(name, level, rate = 1, loop = false) {
    if (!buffer || (!loop && (muted || document.hidden || !outside))) return;
    const [start, length] = cues[name];
    const voice = ctx.createBufferSource(), gain = ctx.createGain();
    voice.buffer = buffer;
    gain.gain.value = level;
    voice.playbackRate.value = rate;
    voice.connect(gain).connect(master);
    if (loop) {
      voice.loopStart = start;
      voice.loopEnd = start + length;
      voice.loop = true;
      voice.start(0, start);
    } else {
      voice.start(0, start, length);
      voice.onended = () => { voice.disconnect(); gain.disconnect(); };
    }
    return gain.gain;
  }
  function wake() {
    if (muted || failed || document.hidden || !window.AudioContext) return;
    if (!ctx) {
      try {
        ctx = new AudioContext();
        master = ctx.createGain();
        master.connect(ctx.destination);
        ctx.decodeAudioData(sample.buffer.slice(0)).then(decoded => {
          buffer = decoded;
          garden = play('grove', 0, 1, true);
          stream = play('water', 0, 1, true);
          mix();
        }).catch(() => { failed = true; });
      } catch { failed = true; }
    }
    if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
  }
  function mix() {
    if (!master) return;
    master.gain.setTargetAtTime(muted || !outside || document.hidden ? 0 : 1, ctx.currentTime, 0.023);
  }
  // Browsers require a real user gesture, including on an exported file.
  for (const type of ['pointerdown', 'pointerup', 'keydown'])
    document.addEventListener(type, wake, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => {
    mix();
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {});
    else if (!muted) wake();
  });
  let nextMix = 0;
  function environment(n, walk, dark) {
    if (!buffer || muted || !outside || ctx.currentTime < nextMix) return;
    const now = ctx.currentTime;
    nextMix = now + 0.10;
    const distance = Math.max(0, bank(...chart(n)));
    const water = Math.max(0, 1 - distance / 3.2);
    stream.setTargetAtTime(0.13 * water * walk, now, 0.23);
    garden.setTargetAtTime((0.015 + 0.039 * walk) * (dark ? 0.38 : 1), now, 0.32);
    if (walk < 0.9 || dark) return;
    if (now >= nextBird) {
      play('bird', 0.16, 0.88 + 0.23 * Math.random());
      nextBird = now + 9 + Math.random() * 12;
    } else if (now >= nextDog && nextBird - now > 2) {
      play('dog', 0.082, 0.94 + 0.1 * Math.random());
      nextDog = now + 32 + Math.random() * 18;
    }
  }
  return {
    get muted() { return muted; },
    toggle() {
      muted = !muted;
      try { localStorage.setItem(key, muted ? '1' : '0'); } catch {}
      if (!muted) wake();
      mix();
      if (!muted) play('bubble', 0.14);
    },
    outside(value) {
      outside = value;
      nextMix = 0;
      mix();
    },
    environment,
    button: () => play('bubble', 0.115, 1.07),
    door: () => play('drop', 0.14),
    jump: () => play('leap', 0.23, 1.32),
    land: () => play('land', 0.33, 0.83),
    step(n, weight, running) {
      const wood = Number.isFinite(deck(...chart(n)));
      const min = wood ? 5 : 0, count = wood ? 3 : 5;
      let i = min + Math.floor(Math.random() * count);
      if (i === lastStep) i = min + (i - min + 1) % count;
      lastStep = i;
      play('step' + i, (wood ? 0.29 : 0.36) * weight, 0.96 + 0.1 * Math.random() + 0.08 * running);
    },
  };
}

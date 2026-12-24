import rain from './rain.mp3';
import breeze from './breeze.mp3';
import { flightAudio } from './flightAudio.js';
import sample from './garden.flac';
import footing from './footing.flac';
import theme from './meadow.mp3';
import cues from './garden.json';
import { bank, chart, deck } from './terrain.js';

const defaults = { music: 35, effects: 80 };
const settings = 'planet.volume.v1';
const valid = v => [v?.music, v?.effects].every(n => Number.isInteger(n) && n >= 0 && n <= 100);

// One context, two independent buses. These are listener preferences, so they
// stay local to the device and never travel with a student's exported profile.
export function sounds() {
  const steps = { snow: [0, .5], splash: [.5, .6] };
  let rainLevel, windLevel, surfaces, home = true;
  // Each ambience decodes on first use and feeds the same outdoor effects
  // bus as the stream. Release the voice after the last drops have faded.
  function ambience(bytes) {
    let decoding, clip, voice, gain, level = 0, rate = 1;
    function update() {
      if (!clip || (!level && !voice)) return;
      const now = ctx.currentTime;
      if (!voice) {
        const node = ctx.createBufferSource(), channel = ctx.createGain();
        node.buffer = clip;
        node.loop = true;
        channel.gain.value = 0;
        node.connect(channel).connect(effects);
        node.onended = () => { node.disconnect(); channel.disconnect(); };
        // Enter the loop at the listener's current time. A new landscape
        // shouldn't restart the same gust at the same instant.
        node.playbackRate.value = rate;
        node.start(now, now % clip.duration);
        voice = node;
        gain = channel.gain;
      }
      gain.setTargetAtTime(level, now, level ? .16 : .055);
      if (!level) {
        voice.stop(now + .42);
        voice = null;
      }
    }
    return (value, speed = 1) => {
      if (value === level && speed === rate) return;
      if (speed !== rate && voice) voice.playbackRate.setTargetAtTime(speed, ctx.currentTime, .14);
      rate = speed;
      if (value === level) return;
      level = value;
      if (!decoding) {
        decoding = ctx.decodeAudioData(bytes.buffer.slice(0)).then(decoded => {
          clip = decoded;
          update();
        }).catch(err => console.warn('Не удалось загрузить звук погоды', err));
      } else update();
    };
  }
  let levels = { ...defaults }, restore = { ...defaults };
  try {
    const saved = JSON.parse(localStorage.getItem(settings));
    if (valid(saved?.levels)) levels = saved.levels;
    else if (localStorage.getItem('planet.effects.muted') === '1') levels = { music: 0, effects: 0 };
    if (valid(saved?.restore) && (saved.restore.music || saved.restore.effects)) restore = saved.restore;
  } catch {}
  const muted = () => !levels.music && !levels.effects;
  let inFlight = false;
  let ship, ctx, buffer, master, music, effects, garden, stream, outside = true;
  let failed = false, themeRequested = false, nextBird = 3, nextDog = 18, lastStep = -1;

  function play(name, level, rate = 1, loop = false) {
    if (!buffer || (!loop && (!levels.effects || document.hidden || !outside))) return;
    const [start, length] = steps[name] || cues[name];
    const voice = ctx.createBufferSource(), gain = ctx.createGain();
    voice.buffer = steps[name] ? surfaces : buffer;
    gain.gain.value = level;
    voice.playbackRate.value = rate;
    voice.connect(gain).connect(effects);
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
    if (muted() || failed || document.hidden || !window.AudioContext) return;
    if (!ctx) {
      try {
        ctx = new AudioContext();
        ship = flightAudio(ctx);
        rainLevel = ambience(rain);
        windLevel = ambience(breeze);
        master = ctx.createGain();
        effects = ctx.createGain();
        music = ctx.createGain();
        effects.gain.value = music.gain.value = master.gain.value = 0;
        effects.connect(master);
        music.connect(master);
        master.connect(ctx.destination);
        mix();
        ctx.decodeAudioData(footing.buffer.slice(0)).then(decoded => {
          surfaces = decoded;
        }).catch(err => console.warn('Не удалось загрузить шаги по снегу и воде', err));
        ctx.decodeAudioData(sample.buffer.slice(0)).then(decoded => {
          buffer = decoded;
          garden = play('grove', 0, 1, true);
          stream = play('water', 0, 1, true);
          mix();
        }).catch(err => console.warn('Не удалось загрузить эффекты', err));
      } catch { failed = true; }
    }
    if (ctx && levels.music && !themeRequested) {
      themeRequested = true;
      ctx.decodeAudioData(theme.buffer.slice(0)).then(decoded => {
        const track = ctx.createBufferSource();
        track.buffer = decoded;
        track.loop = true;
        track.connect(music);
        track.start();
      }).catch(err => console.warn('Не удалось загрузить музыку', err));
    }
    if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
  }
  function mix() {
    if (!master) return;
    const now = ctx.currentTime;
    if (!levels.effects || inFlight) {
      rainLevel(0);
      windLevel(0);
      nextMix = 0;
    }
    ship.volume(document.hidden ? 0 : levels.effects / 100);
    effects.gain.setTargetAtTime(levels.effects / 100, now, 0.018);
    // Keep headroom for coincident footfalls and interface sounds.
    music.gain.setTargetAtTime(0.8 * levels.music / 100, now, 0.025);
    master.gain.setTargetAtTime(inFlight || !outside || document.hidden ? 0 : 1, now, 0.035);
  }
  function apply() {
    try { localStorage.setItem(settings, JSON.stringify({ levels, restore })); } catch {}
    wake();
    mix();
    nextMix = 0;
  }
  // Browsers require a real user gesture, including on an exported file.
  for (const type of ['pointerdown', 'pointerup', 'keydown'])
    document.addEventListener(type, wake, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => {
    mix();
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {});
    else wake();
  });
  let nextMix = 0;
  function environment(n, walk, dark, weather) {
    home = weather?.id === 'home';
    if (!buffer || !levels.effects || inFlight || !outside || ctx.currentTime < nextMix) return;
    const now = ctx.currentTime;
    nextMix = now + 0.10;
    const distance = Math.max(0, bank(...chart(n)));
    const water = home ? Math.max(0, 1 - distance / 3.2) : 0;
    const strength = weather?.amount > .005 ? weather.amount : 0;
    const gain = strength * (.3 + .7 * walk);
    rainLevel(weather?.id === 'home' ? .34 * gain : 0);
    const gust = weather?.climate.gust ?? 0;
    windLevel(gain * gust * .54, .77 + .46 * gust);
    stream.setTargetAtTime(0.13 * water * walk, now, 0.23);
    const gardenWorld = home || ['amber', 'fantasy', 'ocean'].includes(weather?.id);
    garden.setTargetAtTime(gardenWorld ? (0.015 + 0.039 * walk) * (1 - 0.62 * dark) * (1 - .7 * strength) : 0, now, 0.32);
    if (!gardenWorld || walk < 0.9 || dark > 0.4 || strength > .23) return;
    if (now >= nextBird) {
      play('bird', 0.16, 0.88 + 0.23 * Math.random());
      nextBird = now + 9 + Math.random() * 12;
    } else if (home && now >= nextDog && nextBird - now > 2) {
      play('dog', 0.082, 0.94 + 0.1 * Math.random());
      nextDog = now + 32 + Math.random() * 18;
    }
  }
  return {
    get muted() { return muted(); },
    volume: channel => levels[channel],
    setVolume(channel, value) {
      if (channel !== 'music' && channel !== 'effects') return;
      const next = { ...levels, [channel]: value };
      if (!valid(next)) return;
      levels = next;
      apply();
    },
    toggle() {
      if (muted()) levels = { ...restore };
      else {
        restore = { ...levels };
        levels = { music: 0, effects: 0 };
      }
      apply();
      if (levels.effects) play('bubble', 0.14);
    },
    outside(value) {
      outside = value;
      nextMix = 0;
      mix();
    },
    environment,
    flight(pilot, ready, external = false) {
      if (inFlight !== !!pilot) {
        inFlight = !!pilot;
        mix();
      }
      ship?.fly(pilot && levels.effects ? { ...pilot, ready, outside: external } : null);
    },
    button: () => play('bubble', 0.115, 1.07),
    door: () => play('drop', 0.14),
    jump: () => play('leap', 0.23, 1.32),
    land: () => play('land', 0.33, 0.83),
    step(n, weight, running, contact) {
      if (surfaces && contact) {
        const rate = (contact === 'splash' ? .84 : .94) + .13 * Math.random() + .07 * running;
        play(contact, (contact === 'snow' ? .27 : .26) * weight, rate);
        return;
      }
      const wood = home && Number.isFinite(deck(...chart(n)));
      const min = wood ? 5 : 0, count = wood ? 3 : 5;
      let i = min + Math.floor(Math.random() * count);
      if (i === lastStep) i = min + (i - min + 1) % count;
      lastStep = i;
      play('step' + i, (wood ? 0.29 : 0.36) * weight, 0.96 + 0.1 * Math.random() + 0.08 * running);
    },
  };
}

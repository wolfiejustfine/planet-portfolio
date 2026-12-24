import cabin from './cabin.mp3';
import drive from './drive.mp3';
import radar from './radar.mp3';

// Listener inside the ship. Keep the two loops running through the handover
// from takeoff to free flight so the engine never retriggers on a camera cut.
export function flightAudio(ctx) {
  const output = ctx.createGain();
  output.gain.value = 0;
  output.connect(ctx.destination);
  let samples,
    loading,
    voices,
    release,
    state,
    ping,
    lastPing = -Infinity,
    notified;
  function channel(buffer, loop = true) {
    const source = ctx.createBufferSource(),
      gain = ctx.createGain();
    source.buffer = buffer;
    source.loop = loop;
    gain.gain.value = 0;
    source.connect(gain).connect(output);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
    };
    source.start();
    return { source, level: gain.gain, rate: source.playbackRate };
  }
  function update() {
    if (!state || !samples) return;
    if (!voices) voices = [channel(samples[0]), channel(samples[1])];
    const [air, engine] = voices,
      now = ctx.currentTime;
    const { thrust, warp = 0, bank = 0, outside, ready } = state;
    const load = Math.min(1, thrust + 0.12 * Math.abs(bank));
    air.level.setTargetAtTime(outside ? 0.035 : 0.23 - 0.075 * load, now, 0.12);
    air.rate.setTargetAtTime(1 + 0.11 * load, now, 0.23);
    engine.level.setTargetAtTime((0.027 + 0.35 * load + 0.088 * warp) * (outside ? 1.18 : 1), now, 0.095);
    engine.rate.setTargetAtTime(0.75 + 0.53 * load + 0.21 * warp, now, 0.18);
    if (ready && ready !== notified && now - lastPing > 2.4) {
      ping = channel(samples[2], false);
      ping.level.value = 0.55;
      notified = ready;
      lastPing = now;
    }
  }
  return {
    volume(value) {
      output.gain.setTargetAtTime(value, ctx.currentTime, 0.025);
    },
    fly(next) {
      if (!next && !state) return;
      state = next;
      if (!state) {
        notified = null;
        ping?.level.setTargetAtTime(0, ctx.currentTime, 0.018);
        ping = null;
        if (!voices) return;
        for (const voice of voices) voice.level.setTargetAtTime(0, ctx.currentTime, 0.07);
        release = setTimeout(() => {
          for (const voice of voices) voice.source.stop();
          voices = release = null;
        }, 500);
        return;
      }
      if (release) {
        clearTimeout(release);
        release = null;
      }
      if (!loading) {
        loading = Promise.all([cabin, drive, radar].map((data) => ctx.decodeAudioData(data.buffer.slice(0))))
          .then((decoded) => {
            samples = decoded;
            update();
          })
          .catch((error) => console.warn('Не удалось загрузить звуки полёта', error));
      }
      update();
    },
  };
}

import { voice } from './studio.js';
const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};
export function cinema({ el, $, icon, openSite, finish, data, accessible, audio: mixer }) {
  // A seek must never fill a gap in playback.
  let watched = 0;
  let t = 0,
    start,
    id,
    playing = false,
    muted = false;
  const audio = voice() ? new Audio(voice()) : null;
  if (audio) audio.volume = mixer.volume('effects') / 100;
  const stars = Array.from(
    { length: 72 },
    (_, i) =>
      '<circle cx="' +
      (((i * 311.58) % 624) - 12) +
      '" cy="' +
      (((i * 257) % 390) - 30) +
      '" r="' +
      (0.9 + (i % 3) * 0.65) +
      '" opacity="' +
      (0.45 + (i % 6) * 0.1) +
      '"/>',
  ).join('');
  const clouds = [
    [68, 175, 1.1],
    [487, 123, 0.82],
    [571, 210, 0.67],
    [127, 49, 0.55],
    [320, 270, 1.3],
  ]
    .map(
      ([x, y, s]) =>
        '<g transform="translate(' +
        x +
        ' ' +
        y +
        ') scale(' +
        s +
        ')"><ellipse rx="64" ry="15"/><circle cx="-24" cy="-13" r="20"/><circle cy="-22" r="28"/><circle cx="25" cy="-10" r="16"/></g>',
    )
    .join('');
  el.innerHTML =
    '<p>Короткий мультфильм о запуске с нашей планеты.</p>' +
    '<svg id="screen" viewBox="0 0 600 360" role="img" aria-label="Ракета взлетает с маленькой зелёной планеты и выходит на орбиту">' +
    '<defs><linearGradient id="evening" x2=".2" y2="1"><stop stop-color="#181c60"/><stop offset="1" stop-color="#8975ee"/></linearGradient><linearGradient id="blue" x2="0" y2="1"><stop stop-color="#477cec"/><stop offset="1" stop-color="#9bf2ff"/></linearGradient><linearGradient id="bell" x2="1" y2="0"><stop stop-color="#c1ccf6"/><stop offset=".54" stop-color="white"/><stop offset="1" stop-color="#c8ebf3"/></linearGradient></defs>' +
    '<rect width="600" height="360" fill="url(#evening)"/><rect id="daylight" width="600" height="360" fill="url(#blue)"/><g fill="white" id="starfield">' +
    stars +
    '</g>' +
    '<g id="sat"><g transform="rotate(-20)"><ellipse rx="91" ry="19" fill="none" stroke="#ffd99e" stroke-width="8"/><circle r="49" fill="#ff9777"/><path d="M-45-18h90M-39-29h77" stroke="#ffb797" stroke-width="6"/><path d="M-91 0a91 19 0 0 0 182 0" fill="none" stroke="#ffe0a6" stroke-width="8"/></g></g>' +
    '<g fill="#fff" id="mist" opacity=".8">' +
    clouds +
    '</g>' +
    '<g id="ground"><circle r="260" fill="#62d5ed" stroke="#c1f3ff" stroke-width="6"/><path fill="#8bd858" d="M-253-55Q-240-256 0-260Q191-255 241-90Q95-55 65-121Q10-147-23-80Q-140 31-253-55"/>' +
    '<path fill="#f3db8e" d="M-112-218Q-8-135 171-185L184-169Q-27-118-138-210"/><g transform="rotate(-27) translate(0 -252)"><rect x="-30" y="-35" width="60" height="41" rx="4" fill="#ffce77"/><path fill="#ff6944" d="M-40-33 0-69 40-33Z"/><rect x="-8" y="-18" width="16" height="24" rx="4" fill="#2f478f"/></g>' +
    [17, 35, 48, -46, -57, 9]
      .map(
        (n) =>
          '<g transform="rotate(' +
          n +
          ') translate(0 -250)"><path d="M0 0V-30" stroke="#8e685a" stroke-width="8"/><path fill="#319972" d="M-24-9 0-78 24-9Z"/><path fill="#76db85" d="M-18-35 0-78 18-35Z"/></g>',
      )
      .join('') +
    '</g>' +
    '<g id="ship"><g id="plume"><path d="M-14 40 Q-36 71 0 115 Q36 71 14 40Z" fill="#ff962d"/><path d="M-10 41 Q-19 69 0 91 Q19 69 10 41Z" fill="#ffed76"/></g>' +
    '<path d="M-16 7Q-52 10-47 62L-18 40M16 7Q52 10 47 62L18 40" fill="#f25362"/><rect x="-19" y="30" width="38" height="21" rx="5" fill="#253965"/><path d="M0-78Q-47-39-24 39H24Q47-39 0-78" fill="url(#bell)"/><path d="M0-78Q-16-64-23-42Q0-34 23-42Q16-64 0-78" fill="#ff6462"/><circle cy="-10" r="17" stroke="#27428b" stroke-width="6" fill="#4fcad8"/><path d="M-7-13Q-7-19 1-19" stroke="white" stroke-width="4" stroke-linecap="round" fill="none"/></g>' +
    '<text id="count" x="416" y="162" fill="white" font-size="68" font-weight="1000"></text></svg>' +
    '<div id="transport"><button class="action" id="play" aria-label="Воспроизвести">' +
    icon('play') +
    '</button><input id="seek" aria-label="Время воспроизведения" type="range" min="0" max="12" value="0" step=".01"><small id="clock"></small></div>' +
    '<button id="speak" class="soft">' +
    icon('mic') +
    (audio ? 'Озвучка включена' : 'Добавить голос пилота') +
    '</button>';
  const seek = $('#seek'),
    play = $('#play'),
    xform = (q, s) => $(q).setAttribute('transform', s);
  function draw() {
    const up = smooth((t - 2.45) / 3.35),
      turn = smooth((t - 4) / 4),
      far = smooth((t - 5) / 6);
    $('#daylight').setAttribute('opacity', 1 - up * 0.94);
    $('#mist').setAttribute('opacity', 0.86 * (1 - up));
    xform('#mist', 'translate(' + -8 * t + ' ' + up * 210 + ')');
    xform('#starfield', 'translate(' + -22 * turn + ' ' + up * 16 + ')');
    xform(
      '#sat',
      'translate(' + (514 - 92 * turn) + ' ' + (61 + 177 * up) + ') scale(' + (0.45 + 0.44 * up) + ')',
    );
    xform(
      '#ground',
      'translate(' +
        (300 - far * 138) +
        ' ' +
        (520 + 133 * up - far * 413) +
        ') scale(' +
        (1 - 0.63 * far) +
        ') rotate(' +
        -far * 63 +
        ')',
    );
    xform(
      '#ship',
      'translate(' +
        (300 - 106 * up + 305 * far) +
        ' ' +
        (208 - up * 82 + Math.cos(t * 2.7) * 3 - 37 * turn) +
        ') scale(' +
        (1 - turn * 0.44) +
        ') rotate(' +
        (turn * 83 + far * 8) +
        ')',
    );
    xform(
      '#plume',
      'translate(0 41) scale(1 ' +
        smooth((t - 2.15) * 3) * (0.87 + Math.sin(34 * t) * 0.13) +
        ') translate(0 -41)',
    );
    $('#count').textContent = t < 2.4 ? 3 - Math.floor(t / 0.8) : '';
    $('#clock').textContent = '0:' + String(Math.floor(t)).padStart(2, '0') + ' / 0:12';
    seek.value = t;
  }
  function pause() {
    cancelAnimationFrame(id);
    playing = false;
    audio?.pause();
    play.innerHTML = icon('play');
    play.setAttribute('aria-label', 'Воспроизвести');
  }
  function sync() {
    if (!audio || muted) return;
    try {
      audio.currentTime = t;
      if (t < audio.duration || !isFinite(audio.duration))
        audio.play().catch(() => {
          $('#speak') && ($('#speak').textContent = 'Выбрать другую запись');
        });
    } catch {}
  }
  function frame() {
    t = Math.min(12, (performance.now() - start) / 1000);
    draw();
    watched = Math.max(t, watched);
    if (t >= 12) {
      pause();
      finish();
    }
    else id = requestAnimationFrame(frame);
  }
  play.onclick = () => {
    if (playing) {
      pause();
      return;
    }
    if (t >= 12) t = 0;
    if (data.done === 3 && t > watched) t = watched;
    playing = true;
    start = performance.now() - t * 1000;
    play.innerHTML = icon('pause');
    play.setAttribute('aria-label', 'Пауза');
    sync();
    frame();
  };
  seek.oninput = () => {
    t = +seek.value;
    if (data.done === 3 && t > watched) {
      t = watched;
      $('#movieHint').textContent = 'Сначала досмотри фильм. Назад можно перематывать в любой момент.';
    }
    start = performance.now() - t * 1000;
    draw();
    if (playing) {
      audio?.pause();
      sync();
    }
  };
  if (!accessible(4)) {
    $('#speak').innerHTML = icon('mic') + 'Как открыть студию?';
    el.insertAdjacentHTML('beforeend', '<small id="movieHint" role="status">Досмотри фильм до конца, чтобы построить Студию звука.</small>');
  }
  if (data.done === 3 && accessible(4))
    el.insertAdjacentHTML('beforeend', '<small id="movieHint" role="status">Для задания досмотри фильм до конца.</small>');
  $('#speak').onclick = () => {
    if (!accessible(4)) {
      $('#movieHint').textContent = 'Нажми ▶ и досмотри фильм. После этого появится Студия звука.';
      return;
    }
    if (!audio || audio.error) {
      openSite(4);
      return;
    }
    muted = !muted;
    if (muted) audio.pause();
    else if (playing) sync();
    $('#speak').innerHTML = icon('mic') + (muted ? 'Озвучка выключена' : 'Озвучка включена');
  };
  draw();
  const visibility = () => { if (document.hidden && playing) pause(); };
  document.addEventListener('visibilitychange', visibility);
  return () => {
    document.removeEventListener('visibilitychange', visibility);
    pause();
  };
}

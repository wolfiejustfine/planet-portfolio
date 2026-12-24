import bird from './bird.mp3';
let clip = null;
export const voice = () => clip?.url;
function storeClip(blob, name, download) {
  if (clip) URL.revokeObjectURL(clip.url);
  clip = { url: URL.createObjectURL(blob), name, download };
}
export function studio({ el, $, icon, openSite, finish, audio, data }) {
  el.innerHTML =
    '<div class="sample"><b>Встроенный пример · Пение птицы</b><small>Как звучит лес на планете? Можно пройти задание без микрофона.</small><button class="soft" id="sample">' +
    icon('play') + 'Послушать пример</button></div>' +
    '<p><b>Моя озвучка</b> · Запиши фразу для мультфильма «Первый полёт» или выбери свой аудиофайл.</p>' +
    '<blockquote>«Три, два, один… Старт! Вижу озеро, домики и дорожки. Вся моя планета как на ладони!»</blockquote>' +
    '<div class="inline"><button class="action" id="record">' +
    icon('mic') +
    'Записать</button><button class="soft" id="upload">Выбрать файл</button></div><input hidden type="file" accept="audio/*" id="localAudio">' +
    '<small id="status" role="status"></small><div id="playback"></div><small>Звук хранится в памяти вкладки до перезагрузки. В мультфильме прозвучат первые 12 секунд.</small>';
  let rec = null,
    stream = null,
    closed = false,
    timer,
    parts = [];
  const status = (t) => {
    $('#status').textContent = t;
  };
  const sampleURL = URL.createObjectURL(new Blob([bird], { type: 'audio/mpeg' }));
  const example = new Audio(sampleURL);
  example.volume = audio.volume('effects') / 100;
  const sampleButton = $('#sample');
  if (!example.volume) sampleButton.textContent = 'Показать пример без звука';
  sampleButton.onclick = () => {
    $('audio')?.pause();
    example.currentTime = 0;
    example.play().catch(() => { if (!closed) status('Не удалось включить пример. Попробуй ещё раз.'); });
  };
  example.onplaying = () => {
    sampleButton.textContent = 'Птица поёт…';
  };
  example.onended = () => {
    if (closed) return;
    sampleButton.textContent = 'Послушать ещё раз';
    finish();
  };
  function render() {
    const target = $('#playback');
    target.innerHTML = '';
    if (!clip) return;
    target.innerHTML =
      '<b></b><audio controls preload="metadata"></audio><div class="meter"><button class="textAction" id="watch">' +
      icon('film') +
      'В кинотеатр</button><a id="download" class="textAction">Скачать</a></div>';
    const player = $('audio');
    player.src = clip.url;
    player.volume = audio.volume('effects') / 100;
    player.onplay = () => example.pause();
    const reviewed = () => {
      if (closed || data.done !== 4 || $('#heard')) return;
      target.insertAdjacentHTML('beforeend', '<button class="action" id="heard">Завершить прослушивание</button>');
      $('#heard').onclick = finish;
    };
    player.ontimeupdate = () => {
      if (player.played.length && player.played.end(0) - player.played.start(0) > .5) reviewed();
    };
    player.onended = () => { if (player.played.length) reviewed(); };
    $('#playback b').textContent = clip.name;
    $('audio').onerror = () => {
      if (!closed) status('Браузер не смог открыть этот файл. Попробуй MP3 или WAV.');
    };
    $('#watch').onclick = () => openSite(3);
    $('#download').href = clip.url;
    $('#download').download = clip.download;
  }
  function stop() {
    clearInterval(timer);
    if (rec?.state === 'recording') rec.stop();
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
  }
  $('#record').onclick = async () => {
    if (rec?.state === 'recording') {
      stop();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      status('Здесь запись недоступна. Можно выбрать свой файл.');
      return;
    }
    const btn = $('#record');
    example.pause();
    sampleButton.disabled = true;
    btn.disabled = true;
    $('#upload').disabled = true;
    $('audio')?.pause();
    status('Разреши доступ к микрофону для записи.');
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (closed) {
        stop();
        return;
      }
      rec = new MediaRecorder(stream);
      parts = [];
      rec.ondataavailable = (e) => {
        if (e.data.size) parts.push(e.data);
      };
      rec.onstop = () => {
        stop();
        if (closed) return;
        const type = rec.mimeType || parts[0]?.type || 'audio/webm';
        if (parts.length)
          storeClip(
            new Blob(parts, { type }),
            'Моя запись',
            'pilot.' + (type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm'),
          );
        btn.innerHTML = icon('mic') + 'Записать';
        btn.disabled = false;
        $('#upload').disabled = false;
        sampleButton.disabled = false;
        status(
          parts.length ? 'Запись готова. Послушай её вместе с мультфильмом.' : 'Не удалось записать звук.',
        );
        render();
      };
      rec.start();
      btn.disabled = false;
      btn.innerHTML = '■ Стоп';
      let s = 0;
      status('Идёт запись · 0 из 12 с');
      timer = setInterval(() => {
        s++;
        status('Идёт запись · ' + s + ' из 12 с');
        if (s >= 12) stop();
      }, 1000);
    } catch {
      stop();
      if (!closed) {
        status('Нет доступа к микрофону. Выбери готовый файл или разреши запись в браузере.');
        btn.disabled = false;
        $('#upload').disabled = false;
        sampleButton.disabled = false;
      }
    }
  };
  $('#upload').onclick = () => $('#localAudio').click();
  $('#localAudio').onchange = (e) => {
    let f = e.target.files[0];
    if (!f) return;
    if (!f.type.startsWith('audio/')) {
      status('Выбери аудиофайл.');
      return;
    }
    $('audio')?.pause();
    storeClip(f, f.name, f.name);
    status('Реплика добавлена в мультфильм.');
    render();
  };
  render();
  return () => {
    closed = true;
    example.pause();
    URL.revokeObjectURL(sampleURL);
    stop();
    $('audio')?.pause();
  };
}

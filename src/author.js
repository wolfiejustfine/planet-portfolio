import { hairColors, shirts, roofs, prizes } from './course.js';

const colours = [
  ['Каштан', 'Ночь', 'Медь', 'Мёд', 'Сирень', 'Океан'],
  ['Коралл', 'Небо', 'Ирис', 'Мята', 'Малина', 'Мандарин'],
  ['Черепица', 'Василёк', 'Лаванда', 'Бирюза', 'Арбуз'],
];
const styleNames = ['Чёлка', 'Кудри', 'Пучки'];

function choices(field, label, colors, names) {
  return `<fieldset><legend>${label}</legend><div class="picks">
    ${colors
      .map(
        (c, i) => `<button type="button" data-choice="${field}" data-index="${i}"
       title="${names[i]}" aria-label="${names[i]}" style="--dye:${c}">${c ? '' : names[i]}</button>`,
      )
      .join('')}
  </div></fieldset>`;
}
export function author({
  data,
  progress,
  profile,
  preview,
  exportPlanet,
  $,
  el,
  icon,
  finish,
  alternative,
  palettes,
  storage,
}) {
  let draft;
  function cancel() {
    if (draft) preview(data);
    draft = null;
    $('#modal').classList.remove('editing');
  }
  function render() {
    cancel();
    el.innerHTML =
      '<div class="authorLine"><span class="avatar"></span><div><h3 id="name"></h3><span id="grade"></span></div></div><p id="bio"></p>' +
      '<button class="soft" id="edit">' +
      icon('edit') +
      'Изменить профиль и планету</button>' +
      '<button class="soft" id="export">' +
      icon('globe') +
      'Скачать планету</button>' +
      '<small>В копию войдут профиль, облик, палитра, освещение, задания, награды, уровни, названия и описания работ, их номера и ссылки. Запись, рекорд, посещения и громкость в файл не попадут.</small>' +
      (data.done === 6 ? '<div class="award">' + icon('prize') + 'Мастер планеты · 6 из 6</div>' : '') +
      (alternative ? '<div class="slots"><small></small><a class="soft"></a></div>' : '');
    if (alternative) {
      $('.slots small').textContent = data.legacy
        ? 'Это прежнее портфолио. Все здания открыты. Новый курс сохранится отдельно.'
        : 'У этого курса своё сохранение. Прежнее портфолио доступно в любой момент.';
      $('.slots a').href = alternative;
      $('.slots a').textContent = data.legacy ? 'Открыть отдельный курс' : 'Вернуться в прежнее портфолио';
    }
    $('#export').onclick = exportPlanet;
    $('#name').textContent = data.name || (data.gender === 'girl' ? 'Путешественница' : 'Путешественник');
    $('.avatar').textContent = Array.from(data.name)[0] || '★';
    $('#grade').textContent = (data.planet || 'Моя планета') + ' · ' + data.grade + ' класс';
    $('#bio').textContent = data.bio || 'Здесь можно рассказать о себе и своих проектах.';
    $('#edit').onclick = edit;
    $('#modal').scrollTop = 0;
  }
  function edit() {
    draft = { ...data };
    let chosen = !!(data.done || data.legacy || data.name);
    $('#modal').classList.add('editing');
    el.innerHTML = `<form id="personal">
      <div class="heroSetup">
        <div class="preview"><canvas width="510" height="240"></canvas><b></b></div>
        <fieldset class="heroChoice"><legend>Пол персонажа</legend>
          <div class="picks">
            <label><input type="radio" name="gender" value="boy">Мальчик</label>
            <label><input type="radio" name="gender" value="girl">Девочка</label>
          </div>
        </fieldset>
      </div>
      <div class="fields"><label>Имя или псевдоним<input id="nickname" autocomplete="off" maxlength="28" required placeholder="Например, Мира"></label>
      <label>Класс<select id="gradeInput">${[8, 9, 10, 11].map((n) => '<option>' + n + '</option>').join('')}</select></label></div>
      <label>Название планеты<input id="planetName" maxlength="26" autocomplete="off" required placeholder="Например, Лучистая"></label>
      ${choices('hair', chosen ? 'Причёска' : 'Выбери причёску', ['', '', ''], styleNames)}
      ${choices('color', 'Цвет волос', hairColors, colours[0])}
      ${choices('shirt', 'Футболка', shirts, colours[1])}
      ${choices('roof', 'Крыша и фасад', roofs, colours[2])}
      <label>Природа<select id="theme">${palettes.map(([title], i) => '<option value="' + i + '">' + title + '</option>').join('')}</select></label>
      <fieldset><legend>Украшения · ${Math.min(data.done, 5)} из 5</legend>
      <div class="trophies">${prizes
        .slice(0, 5)
        .map(
          (title, i) => `<button type="button" data-decor="${i}" ${i >= data.done ? 'disabled' : ''}>
      ${icon(i >= data.done ? 'star' : 'check')}${title}${i >= data.done ? ' · за задание ' + (i + 1) : ''}</button>`,
        )
        .join('')}</div></fieldset>
      <label>О себе · по желанию<textarea rows="2" id="about" maxlength="280"></textarea></label>
      <small id="saveInfo"></small>
      <div class="inline saveRow"><button class="action" id="saveProfile">Сохранить</button>
      <button type="button" class="textAction" id="cancel">Отмена</button></div>
    </form>`;
    const hairLegend = $('[data-choice=hair]').closest('fieldset').querySelector('legend');
    const genders = el.querySelectorAll('input[name=gender]');
    function chooseLook() {
      chosen = true;
      hairLegend.textContent = 'Причёска';
      hint();
      refresh();
    }
    for (const radio of genders) {
      radio.onchange = () => {
        draft.gender = radio.value;
        chooseLook();
      };
    }
    $('#nickname').value = data.name;
    $('#planetName').value = data.planet;
    $('#gradeInput').value = data.grade;
    $('#about').value = data.bio;
    $('#theme').value = data.palette;
    for (const f of [$('#nickname'), $('#planetName')]) {
      f.oninvalid = () => f.setCustomValidity('Заполни поле');
    }
    const hint = () =>
      ($('#saveInfo').textContent = storage.issue || 'Изменения сохранятся на этом устройстве.');
    hint();
    function refresh() {
      const [title, land, sea] = palettes[draft.palette];
      for (const radio of genders) radio.checked = chosen && radio.value === draft.gender;
      $('.preview').style.background = `linear-gradient(160deg,#DDE4E7,${sea}88 71%,${land} 72%)`;
      $('.preview b').textContent = $('#planetName').value.trim() || title;
      el.querySelectorAll('[data-choice]').forEach((btn) => {
        const { choice, index } = btn.dataset;
        btn.setAttribute('aria-pressed', (chosen || choice !== 'hair') && draft[choice] === +index);
      });
      el.querySelectorAll('[data-decor]').forEach((btn) => {
        btn.setAttribute('aria-pressed', !!(draft.decor & (1 << btn.dataset.decor)));
      });
      const canvas = $('.preview canvas');
      canvas.setAttribute('aria-label', (draft.gender === 'girl' ? 'Девочка' : 'Мальчик') + ' и Дом автора');
      preview(draft, canvas);
    }
    $('#personal').oninput = (e) => {
      e.target.setCustomValidity('');
      if (e.target.id === 'theme') draft.palette = +e.target.value;
      if (e.target.id === 'nickname') draft.name = e.target.value.trim();
      if (['theme', 'planetName', 'nickname'].includes(e.target.id)) refresh();
    };
    el.querySelectorAll('[data-choice]').forEach(
      (btn) =>
        (btn.onclick = () => {
          draft[btn.dataset.choice] = +btn.dataset.index;
          if (btn.dataset.choice === 'roof') refresh();
          else chooseLook();
        }),
    );
    el.querySelectorAll('[data-decor]').forEach(
      (btn) =>
        (btn.onclick = () => {
          draft.decor ^= 1 << btn.dataset.decor;
          refresh();
        }),
    );
    $('#cancel').onclick = render;
    $('#personal').onsubmit = (e) => {
      e.preventDefault();
      for (const id of ['#nickname', '#planetName']) {
        const f = $(id);
        if (!f.value.trim()) {
          f.setCustomValidity('Заполни поле');
          return f.reportValidity();
        }
      }
      if (!chosen) {
        $('#saveInfo').textContent = 'Выбери персонажа, причёску, цвет волос или футболку.';
        const first = $('[data-choice=hair]');
        first.focus();
        first.scrollIntoView({ block: 'center' });
        hairLegend.textContent = 'Выбери причёску, цвет волос или футболку';
        first.parentElement.parentElement.classList.add('chooseMe');
        return;
      }
      Object.assign(data, draft, {
        name: $('#nickname').value.trim(),
        planet: $('#planetName').value.trim(),
        grade: $('#gradeInput').value,
        bio: $('#about').value.trim(),
      });
      draft = null;
      cancel();
      profile();
      if (!finish()) {
        progress();
        render();
      }
    };
    refresh();
    $('#modal').scrollTop = 0;
  }
  if (!data.done && !data.legacy && !data.name) edit();
  else render();
  return cancel;
}

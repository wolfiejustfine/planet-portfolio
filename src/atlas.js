import { icon } from './icons.js';
import { destinations } from './guests.js';
import { mapFor } from './maps.js';
import { emptyHome, biomes } from './wilderness.js';
import home from './home.webp';
import aurora from './aurora.webp';
import amber from './amber.webp';
import ocean from './ocean.webp';
import magma from './magma.webp';
import fantasy from './fantasy.webp';
import neon from './neon.webp';
export const natureMaps = { home, aurora, amber, ocean, magma, fantasy, neon };
const rocket = `<svg class="rocket" viewBox="0 0 124 185" aria-hidden="true">
<defs>
<linearGradient id="hull"><stop stop-color="#abaff5"/><stop offset=".37" stop-color="#fff"/><stop offset=".7" stop-color="#f8f6ff"/><stop offset="1" stop-color="#7480db"/></linearGradient>
<linearGradient id="red"><stop stop-color="#be335b"/><stop offset=".48" stop-color="#ff8470"/><stop offset="1" stop-color="#ef4347"/></linearGradient>
<linearGradient id="jet" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".5" stop-color="#ffcf44"/><stop offset="1" stop-color="#ff586c" stop-opacity="0"/></linearGradient>
</defs>
<path d="M43 120Q42 150 62 183Q86 150 81 120" fill="url(#jet)"/>
<path d="M35 78Q4 98 11 141L42 116M89 78Q120 98 113 141L82 116" fill="url(#red)"/>
<path fill="#6251b7" d="M46 110H78L85 131H39Z"/>
<path fill="url(#hull)" d="M62 4Q13 48 36 116Q62 128 88 116Q112 48 62 4Z"/>
<path fill="url(#red)" d="M62 4Q42 22 36 44Q62 35 88 44Q81 22 62 4M62 86Q48 106 62 138Q76 106 62 86"/>
<circle cx="62" cy="63" r="18" fill="#5845ab"/><circle cx="62" cy="62" r="13" fill="#44cdff"/><circle cx="58" cy="57" r="5" fill="#fff"/></svg>`;

// Paint distant stars once, with a fixed seed. No animation loop on the map.
function cosmos() {
  let seed = 814;
  const r = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  return Array.from({ length: 224 }, (_, i) => {
    const size = i % 15 === 0 ? 10 + r() * 11 : 1 + r() * 3;
    return (
      '<i style="left:' +
      Math.floor(r() * 1000) / 10 +
      '%;top:' +
      Math.floor(r() * 1000) / 10 +
      '%;width:' +
      size.toFixed(1) +
      'px;opacity:' +
      (0.28 + r() * 0.72).toFixed(2) +
      '"></i>'
    );
  }).join('');
}
export function createAtlas({ owner, select, close, travel }) {
  const dialog = document.querySelector('#atlas');
  const get = (s) => dialog.querySelector(s);
  const map = {
    home: { title: 'Моя планета', featured: 1, titles: ['', 'Таблица Шульте'] },
    ...destinations,
  };
  const images = { ...natureMaps };
  const natural = (id) => id !== 'home' || emptyHome(owner);
  const feature = (id) => icon('star') + (natural(id) ? biomes[id].kind : 'Задания ' + owner.done + ' из 6');
  const x = '<button class="xclose" aria-label="Закрыть">' + icon('close') + '</button>';
  function build() {
    dialog.innerHTML = `<div class="spaceStars">${cosmos()}</div>
 <div class="atlasMap">
  <header><h2 id="mapTitle">Карта планет</h2><p>Выбери планету для путешествия</p>${x}</header>
  <div class="orbits">
  <svg class="tracks" viewBox="0 0 1000 500" preserveAspectRatio="none" aria-hidden="true">
    <g fill="none" stroke="#bce9ff" stroke-width="1.6" opacity=".8" stroke-linecap="round" stroke-dasharray="4 9"><path d="M155 175Q291 28 500 268Q730 27 842 168Q765 486 491 389T155 175Z"/></g>
  </svg>
  <div class="shuttle">${rocket}</div>
  ${Object.entries(map)
    .map(
      ([id, place]) => `<button data-world="${id}">
    <span class="orb"><img alt="" draggable="false" ${id === 'home' ? '' : `src="${images[id]}"`}><span class="moonlet"></span></span>
    <span class="passport"><span class="here">${icon('center')}Вы здесь</span><strong>${place.title}</strong><b></b><small>${feature(id)}</small></span>
  </button>`,
    )
    .join('')}
  </div>
 </div>
 <div class="previewLayer" hidden><section role="group" aria-labelledby="previewName"><img alt="" class="portrait">${x}<small id="previewName"></small><h3></h3><p></p><div class="showcase"></div><button class="primary" id="depart"></button></section></div>
 <div class="transit" hidden><button class="glass" id="skipCruise">Пропустить</button><div class="jet">${rocket.replaceAll('hull', 'hull2').replaceAll('red', 'paint2').replaceAll('jet', 'jet2')}</div><strong role="status"></strong></div>`;
    get('header button').onclick = () => close(false);
    get('.previewLayer button').onclick = () => close(true);
    get('.previewLayer').onclick = (e) => {
      if (e.target === get('.previewLayer')) close(true);
    };
    dialog.querySelectorAll('[data-world]').forEach((btn) => (btn.onclick = () => select(btn.dataset.world)));
  }
  let flying = false,
    draw = 0;
  dialog.oncancel = (e) => {
    e.preventDefault();
    if (flying) get('#skipCruise').click();
    else close(!get('.previewLayer').hidden);
  };
  function show(current, selected) {
    if (!dialog.childElementCount) build();
    flying = false;
    get('.transit').hidden = true;
    const layer = get('.previewLayer'),
      area = get('.atlasMap');
    area.hidden = false;
    area.inert = !!selected;
    layer.hidden = !selected;
    map.home.name = owner.name || (owner.gender === 'girl' ? 'Путешественница' : 'Путешественник');
    map.home.title = owner.planet || 'Моя планета';
    const request = ++draw;
    const own = get('[data-world=home]');
    (emptyHome(owner) ? Promise.resolve(natureMaps.home) : mapFor(owner)).then((src) => {
      if (draw !== request) return;
      images.home = src;
      own.querySelector('img').src = src;
      if (selected === 'home') get('.portrait').src = src;
    });
    own.querySelector('strong').textContent = map.home.title;
    own.querySelector('small').innerHTML = feature('home');
    dialog.querySelectorAll('[data-world]').forEach((btn) => {
      const id = btn.dataset.world;
      btn.querySelector('.here').hidden = id !== current;
      btn.querySelector('b').textContent = natural(id) ? 'Уровень 0' : map[id].name;
      btn.setAttribute('aria-current', String(id === current));
    });
    if (!dialog.open) dialog.showModal();
    if (!selected) {
      const target = dialog.dataset.selected || '';
      (get('[data-world="' + target + '"]') || get('header .xclose')).focus({ preventScroll: true });
      delete dialog.dataset.selected;
      return;
    }
    dialog.dataset.selected = selected;
    const place = map[selected];
    if (images[selected]) get('.portrait').src = images[selected];
    const wild = natural(selected);
    get('#previewName').textContent = place.title + ' · ' + (wild ? 'Уровень 0' : 'Своя планета');
    get('.previewLayer h3').textContent = wild ? biomes[selected].kind : place.name;
    get('.previewLayer p').textContent = wild
      ? biomes[selected].story
      : 'Твои задания и любимые места. Ракета приземлится на звезде в центре площади.';
    get('.showcase').innerHTML = wild ? icon('globe') + 'Без поселений' : feature(selected);
    const cta = get('#depart');
    const same = selected === current;
    cta.innerHTML =
      icon(same ? 'globe' : selected === 'home' ? 'home' : 'orbit') +
      (same ? 'Продолжить' : selected === 'home' ? 'Домой' : 'Высадиться');
    cta.onclick = () => (same ? close(false) : travel(selected));
    cta.focus({ preventScroll: true });
  }
  function hide() {
    flying = false;
    if (dialog.open) dialog.close();
    delete dialog.dataset.selected;
  }
  function fly(title, skip) {
    if (!dialog.childElementCount) build();
    flying = true;
    get('.previewLayer').hidden = true;
    get('.atlasMap').hidden = true;
    get('.transit').hidden = false;
    get('#skipCruise').onclick = skip;
    get('.transit strong').textContent = title;
    if (!dialog.open) dialog.showModal();
    get('#skipCruise').focus({ preventScroll: true });
  }
  return { show, hide, fly };
}

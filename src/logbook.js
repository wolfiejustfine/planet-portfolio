import atlas from './miniatures.webp';
import { destinations } from './guests.js';
import { natureMaps } from './atlas.js';
import { groundName } from './skywatch.js';
import { icon } from './icons.js';

export function journal({ owner, skies, here, travel, lock, refresh, press }) {
  const book = document.querySelector('#logbook');
  const button = document.querySelector('#journal');
  const list = document.querySelector('#reportsList');
  document.documentElement.style.setProperty('--miniatures', 'url("' + atlas + '")');
  let timer;
  const reports = Object.keys(natureMaps).map((id) => {
    const row = document.createElement('button');
    row.dataset.report = id;
    row.innerHTML =
      '<img alt=""><span><b></b><small></small></span><i></i><strong></strong><em>' +
      icon('rocket') +
      '</em>';
    row.querySelector('img').src = natureMaps[id];
    row.onclick = () => {
      close();
      if (id !== here()) travel(id);
    };
    list.append(row);
    return { id, row };
  });
  function update() {
    for (const { id, row } of reports) {
      const sky = skies.read(id);
      const name = id === 'home' ? owner.planet || 'Моя планета' : destinations[id].title;
      const local = id === here();
      const label = sky.active ? sky.climate.name : 'Ясно';
      const surface = groundName(sky);
      const key = [name, local, label, surface].join('|');
      if (row.dataset.state === key) continue;
      row.dataset.state = key;
      row.classList.toggle('local', local);
      row.classList.toggle('cloudy', sky.active);
      row.querySelector('b').textContent = name;
      row.querySelector('small').textContent = surface;
      row.querySelector('i').innerHTML = icon(sky.active ? sky.climate.icon : 'sun');
      row.querySelector('strong').textContent = label;
      row.querySelector('em').innerHTML = icon(local ? 'center' : 'rocket');
      row.title = local ? 'Вы здесь' : 'Взять курс на планету «' + name + '»';
      row.setAttribute('aria-label', name + '. ' + label + '. ' + surface + '. ' + row.title);
    }
    refresh();
  }
  function close() {
    if (!book.open) return;
    clearInterval(timer);
    book.close();
    lock(false);
    button.focus({ preventScroll: true });
  }
  const task = book.querySelector('#bookQuest');
  task.onclick = () => document.querySelector(here() === 'home' ? '#progress' : '#profile').click();
  function open() {
    if (book.open) return;
    lock(true);
    const home = here() === 'home';
    task.querySelector('small').textContent = home
      ? owner.done === 6
        ? 'Задания выполнены'
        : 'Твоя цель'
      : 'Сейчас здесь';
    task.querySelector('b').textContent = home
      ? document.querySelector('#goal').textContent
      : destinations[here()].title;
    update();
    book.showModal();
    book.scrollTop = 0;
    book.querySelector('.closeBook').focus({ preventScroll: true });
    timer = setInterval(() => {
      if (!document.hidden) update();
    }, 1000);
  }
  button.onclick = open;
  book.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  book.addEventListener(
    'click',
    (e) => {
      const target = e.target.closest('button');
      if (target) {
        if (target !== task) press();
        if (!target.dataset.report) close();
      } else if (e.target === book) {
        const box = book.getBoundingClientRect();
        if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
          close();
      }
    },
    true,
  );
  book.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      const options = Array.from(book.querySelectorAll('button')).filter((b) => b.offsetWidth);
      const end = e.shiftKey ? 0 : options.length - 1;
      if (e.target === options[end]) {
        e.preventDefault();
        options[e.shiftKey ? options.length - 1 : 0].focus();
      }
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const options = Array.from(book.querySelectorAll('button')).filter((b) => b.offsetWidth);
      e.preventDefault();
      options[
        (options.indexOf(e.target) + (e.key === 'ArrowUp' ? -1 : 1) + options.length) % options.length
      ].focus();
    }
  });
  return {
    open,
    close,
    get visible() {
      return book.open;
    },
  };
}

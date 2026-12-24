import { icon } from './icons.js';
import { emptyHome } from './wilderness.js';
import { levelsFor } from './evolution.js';
import { createFlight, system, lookAround, steerTo } from './spaceflight.js';

const controls = [
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'KeyA',
  'KeyD',
  'KeyW',
  'KeyS',
  'KeyR',
  'KeyF',
  'KeyQ',
  'KeyE',
  'ShiftLeft',
  'ShiftRight',
  'Space',
];
export function helm({ owner, palettes, destinations }) {
  const panel = document.createElement('section');
  panel.id = 'helm';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Полёт');
  panel.innerHTML = `
    <div id="windshield"><div class="sight" aria-hidden="true"></div></div>
    <div class="flightTip"></div>
    <button id="leaveCourse">${icon('back')}<span>Вернуться</span></button>
    <button id="outsideView" aria-label="Вид снаружи" aria-pressed="false" title="Сменить камеру · V">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"><path d="M3 7h4l2-3h6l2 3h4v13H3Z"/><circle cx="12" cy="13" r="4"/></svg></button>
    <button id="navToggle" aria-controls="navigator" aria-expanded="false">${icon('orbit')} Планеты</button>
    <div id="navigator" hidden></div>
    <div id="approach" hidden><button id="circleWorld">${icon('orbit')} Облететь</button><button id="landHere">${icon('rocket')} Сесть</button></div>
    <div class="power" aria-label="Тяга"><button data-power="forward" aria-label="Вперёд">⌃</button><button data-power="reverse" aria-label="Тормоз и задний ход">⌄</button></div>
    <div class="flightReader" role="status"></div>`;
  document.body.append(panel);
  const el = (q) => panel.querySelector(q);
  const back = el('#leaveCourse'),
    nav = el('#navigator'),
    toggle = el('#navToggle'),
    surface = el('#windshield'),
    approach = el('#approach'),
    circle = el('#circleWorld'),
    reader = el('.flightReader'),
    tip = el('.flightTip');
  let session,
    drag = null,
    handled = false,
    previous = '',
    hasFlown = false;
  function showNav(value) {
    nav.hidden = !value;
    toggle.setAttribute('aria-expanded', String(value));
    if (value) tip.hidden = true;
  }
  toggle.onclick = () => showNav(nav.hidden);
  const cam = el('#outsideView');
  function camera(outside) {
    session.external = outside;
    panel.classList.toggle('outside', outside);
    cam.setAttribute('aria-pressed', String(outside));
    cam.setAttribute('aria-label', outside ? 'В кабину' : 'Вид снаружи');
    showNav(false);
    tip.hidden = true;
  }
  cam.onclick = () => camera(!session.external);
  function choose(w, orbit = false) {
    if (!session) return;
    showNav(false);
    tip.hidden = true;
    steerTo(session, w, orbit);
    update(session);
  }
  function update(s) {
    const id = s.target?.id || '';
    const mode = s.orbit ? 'orbit' : id ? 'course' : 'manual';
    if (previous !== id + mode) {
      previous = id + mode;
      panel.dataset.mode = mode;
      panel.dataset.target = id;
      back.lastElementChild.textContent = id ? 'Сбросить курс' : 'Вернуться';
      reader.textContent = id ? (s.orbit ? 'Облёт · ' : 'Курс · ') + s.target.title : 'Свободный полёт';
      s.change(id);
      for (const w of s.worlds) {
        w.button.setAttribute('aria-pressed', String(w === s.target));
        w.row.setAttribute('aria-pressed', String(w === s.target));
      }
    }
    const ready = s.ready && (!s.target || s.target === s.ready);
    approach.hidden = !ready;
    circle.hidden = s.orbit;
    if (ready && approach.dataset.worldId !== s.ready.id) {
      approach.dataset.worldId = s.ready.id;
      el('#landHere').setAttribute('aria-label', 'Сесть на планету «' + s.ready.title + '»');
    }
    if (s.time > 6 || s.keys.size || ready) tip.hidden = true;
    if (!nav.hidden)
      for (const w of s.worlds) {
        const text = w.km + ' км';
        if (w.row.lastElementChild.textContent !== text) w.row.lastElementChild.textContent = text;
      }
  }
  function cancel() {
    if (!session) return;
    if (!nav.hidden) showNav(false);
    else if (session.target) choose(null);
    else session.exit();
  }
  back.onclick = cancel;
  circle.onclick = () => {
    if (session?.ready) choose(session.ready, true);
  };
  const touchDown = () => {
    if (!session?.ready || session.land || (session.target && session.target !== session.ready)) return;
    reset();
    session.target = session.ready;
    camera(false);
    session.land = true;
    showNav(false);
  };
  el('#landHere').onclick = touchDown;
  function reset() {
    session?.keys.clear();
    tap = null;
    drag = null;
    for (const button of panel.querySelectorAll('[data-power]')) button.classList.remove('held');
  }
  addEventListener('blur', reset);
  document.addEventListener('visibilitychange', reset);
  addEventListener('keyup', (e) => session?.keys.delete(e.code));
  panel.querySelectorAll('[data-power]').forEach((button) => {
    button.onpointerdown = (e) => {
      if (!session) return;
      button.setPointerCapture(e.pointerId);
      button.classList.add('held');
      session.keys.add(button.dataset.power);
      showNav(false);
    };
    button.onlostpointercapture =
      button.onpointerup =
      button.onpointercancel =
        () => {
          session?.keys.delete(button.dataset.power);
          button.classList.remove('held');
        };
    button.onclick = (e) => {
      if (e.detail || !session) return;
      choose(null);
      session.speed = button.dataset.power === 'forward' ? 16 : -10;
    };
  });
  surface.onpointerdown = (e) => {
    if (!session || session.land || drag || e.button !== 0) return;
    handled = !nav.hidden;
    showNav(false);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  surface.onpointermove = (e) => {
    if (!session || !drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!handled && Math.hypot(dx, dy) < 5) return;
    if (!surface.hasPointerCapture(e.pointerId)) surface.setPointerCapture(e.pointerId);
    handled = true;
    tip.hidden = true;
    lookAround(session, (dx * 3.1) / Math.min(innerWidth, 850), (-dy * 2.15) / Math.min(innerHeight, 790));
    drag.x = e.clientX;
    drag.y = e.clientY;
  };
  // A swipe can suppress the following browser click on touch screens.
  // Activate a stationary tap on release; suppress its compatibility click.
  let tap;
  panel.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') return;
    const button = e.target.closest('button:not([data-power])');
    if (button) tap = { id: e.pointerId, x: e.clientX, y: e.clientY, button };
  });
  panel.addEventListener('pointercancel', (e) => {
    if (tap?.id === e.pointerId) tap = null;
  });
  panel.addEventListener('pointerup', (e) => {
    if (!tap || tap.id !== e.pointerId) return;
    const { button, x, y } = tap;
    tap = null;
    if (Math.hypot(x - e.clientX, y - e.clientY) > 7 || (surface.contains(button) && handled)) return;
    button.click();
  });
  panel.addEventListener(
    'click',
    (e) => {
      if (e.pointerType === 'touch' && e.detail) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true,
  );
  const endDrag = (e) => {
    if (e.pointerId === drag?.id) drag = null;
  };
  surface.onpointerup = surface.onpointercancel = surface.onlostpointercapture = endDrag;
  surface.onpointerleave = (e) => {
    if (!surface.hasPointerCapture(e.pointerId)) endDrag(e);
  };
  function key(e) {
    if (!session || session.land || e.ctrlKey || e.altKey || e.metaKey) return;
    const k = e.code,
      num = /^Digit[1-7]$/.test(k);
    if (k === 'Enter' && panel.contains(e.target) && e.target.matches('button')) return;
    if (!num && ![...controls, 'KeyH', 'KeyM', 'KeyV', 'KeyO', 'Enter', 'Escape', 'KeyX'].includes(k)) return;
    e.preventDefault();
    if (e.repeat) return;
    if (controls.includes(k)) {
      showNav(false);
      session.keys.add(k);
      return;
    }
    if (num) choose(session.worlds[Number(k.slice(-1)) - 1]);
    if (k === 'KeyV') cam.click();
    if (k === 'KeyH') choose(session.worlds[0]);
    if (k === 'KeyM') showNav(nav.hidden);
    if (k === 'KeyO' && !session.orbit) circle.click();
    if (k === 'Escape') cancel();
    if (k === 'KeyX') {
      choose(null);
      session.speed = 0;
    }
    if (k === 'Enter') {
      if (session.ready) touchDown();
      else if (session.focus) choose(session.focus);
    }
  }
  function start(current, selected, events) {
    const profiles = {};
    for (const id of Object.keys(system)) {
      const local = id === 'home',
        d = local ? owner : destinations[id];
      const [land, sea] = local
        ? palettes[d.palette].slice(1)
        : id === 'amber'
          ? ['#ffaf3d', '#db6741']
          : id === 'aurora'
            ? ['#93bcff', '#21e4ed']
            : [d.land, d.sea];
      profiles[id] = {
        title: local ? owner.planet || 'Моя планета' : d.title,
        name: local ? 'Домой' : 'Уровень 0',
        wild: !local || emptyHome(owner),
        palette: local ? d.palette : 0,
        land,
        sea,
        levels: levelsFor(d, null, !local),
        roof: d.roof,
      };
    }
    const s = (session = Object.assign(createFlight(current, profiles), events, { hud: update }));
    panel.hidden = false;
    previous = '';
    handled = false;
    camera(false);
    tip.textContent = matchMedia('(pointer:coarse)').matches
      ? 'Веди пальцем, чтобы повернуть. Нажми на планету, чтобы подлететь.'
      : 'Тяни мышью или рули стрелками · W и S — тяга · Пробел — ускорение';
    tip.hidden = hasFlown || !!selected;
    hasFlown = true;
    for (const w of s.worlds) {
      const b = (w.button = document.createElement('button')),
        row = (w.row = document.createElement('button'));
      b.className = 'course';
      b.dataset.world = w.id;
      b.setAttribute('aria-label', 'Курс на ' + w.title);
      b.setAttribute('tabindex', '-1');
      b.hidden = true;
      const name = document.createElement('span');
      name.textContent = w.title;
      b.append(name);
      surface.append(b);
      row.innerHTML = '<i></i><b></b><small></small>';
      row.dataset.course = w.id;
      row.children[1].textContent = w.title;
      nav.append(row);
      for (const btn of [b, row]) {
        btn.style.setProperty('--tone', w.tint);
        btn.onclick = (e) => {
          if (btn === b && handled && e.detail) return;
          choose(w);
          if (btn === row) toggle.blur();
          btn.blur();
        };
      }
      w.project = (x, y, d, visible) => {
        b.hidden = !visible;
        if (!visible) return;
        b.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) translate(-50%,-50%)';
        b.style.setProperty('--size', Math.max(46, d * 1.08) + 'px');
        b.style.setProperty(
          '--nameY',
          Math.min(d * 0.62 + 8, innerHeight * (s.external ? 0.85 : 0.663) - y) + 'px',
        );
        name.hidden =
          (!s.external && (s.ready === w || s.target === w)) ||
          ((d < innerWidth * 0.038 || x < 55 || x > innerWidth - 55) && !b.matches(':hover'));
        b.style.zIndex = Math.round(1000 - w.distance);
      };
    }
    if (selected)
      steerTo(
        s,
        s.worlds.find((w) => w.id === selected),
      );
    update(s);
    return s;
  }
  function stop() {
    reset();
    session = null;
    panel.hidden = true;
    delete approach.dataset.worldId;
    nav.replaceChildren();
    surface.querySelectorAll('.course').forEach((b) => b.remove());
  }
  return { start, stop, key };
}

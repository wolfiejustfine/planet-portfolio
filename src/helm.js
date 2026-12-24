import { icon } from './icons.js';
import { levelsFor } from './evolution.js';

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
function destination(id, owner, palettes, destinations) {
  const local = id === 'home';
  const world = local ? owner : destinations[id];
  const [, land, sea] = palettes[world.palette];
  const cold = id === 'aurora';
  return {
    id,
    land: cold ? '#599bd6' : land,
    sea: cold ? '#36e8f4' : sea,
    title: local ? owner.planet || 'Моя планета' : world.title,
    name: local ? 'Домой' : world.name,
    tint: local ? '#a5ffac' : cold ? '#79eeff' : '#ffce65',
    trees: local
      ? ['#328953', '#8ac945', '#56b972']
      : cold
        ? ['#b8e4ff', '#9281de', '#76fbff']
        : ['#ffc14b', '#f68026', '#ea5041'],
    levels: levelsFor(world, null, !local),
    roof: world.roof,
    progress: 0,
  };
}

// A steering command changes the bearing, not the active portfolio. Only
// reaching a world or explicitly skipping the approach changes the session.
export function helm({ owner, palettes, destinations }) {
  const panel = document.createElement('section');
  panel.id = 'helm';
  panel.setAttribute('aria-label', 'Управление ракетой');
  panel.hidden = true;
  panel.innerHTML = `
    <div id="windshield">
      <div class="sight" aria-hidden="true"></div>
      <button class="course" aria-keyshortcuts="ArrowLeft A"><span></span></button>
      <button class="course" aria-keyshortcuts="ArrowRight D"><span></span></button>
    </div>
    <button id="leaveCourse">${icon('back')}<span></span></button>
    <button id="skipCourse" hidden>Пропустить</button>
    <div class="flightReader" role="status"></div>`;
  document.body.append(panel);
  const surface = panel.querySelector('#windshield'),
    back = panel.querySelector('#leaveCourse'),
    skip = panel.querySelector('#skipCourse'),
    buttons = Array.from(panel.querySelectorAll('.course')),
    reader = panel.querySelector('.flightReader');
  let session,
    drag = null,
    ignoreClick = false;
  function steer(which, update = true) {
    const s = session;
    if (!s) return;
    const target = s.choices[which];
    if (target && s.selected === target.id) {
      s.boost = true;
      return;
    }
    s.selected = target?.id || '';
    s.aim = target ? (which ? 1 : -1) : 0;
    s.boost = false;
    panel.dataset.target = s.selected;
    back.querySelector('span').textContent = target ? 'Сбросить курс' : 'Вернуться';
    skip.hidden = !target;
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === which)));
    reader.textContent = target
      ? 'Курс на планету «' + target.title + '». Повторное нажатие ускоряет полёт.'
      : 'Нажми на планету или поверни ракету стрелками влево и вправо.';
    if (update) s.change(s.selected);
  }
  function cancel() {
    if (!session) return;
    if (session.selected) steer(-1);
    else session.exit();
  }
  back.onclick = cancel;
  skip.onclick = () => session?.skip();
  buttons.forEach((btn, i) => {
    btn.onclick = (e) => {
      if (!ignoreClick || !e.detail) steer(i);
    };
  });
  surface.onpointerdown = (e) => {
    if (!session || !e.isPrimary || e.button !== 0) return;
    ignoreClick = false;
    drag = { id: e.pointerId, x: e.clientX, initial: session.turn };
  };
  surface.onpointerleave = () => {
    if (session && !session.selected && !drag) session.aim = 0;
  };
  surface.onpointermove = (e) => {
    if (!session) return;
    if (!drag && !session.selected && e.pointerType === 'mouse') {
      session.aim = clamp((e.clientX / innerWidth - 0.5) * 0.51, -0.22, 0.22);
      return;
    }
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!ignoreClick && Math.abs(dx) < 9) return;
    if (!ignoreClick) {
      surface.setPointerCapture(e.pointerId);
      ignoreClick = true;
      steer(-1);
    }
    const backwards = dx * drag.initial < 0;
    session.aim = clamp(drag.initial + ((backwards ? 2 : 1) * dx) / Math.min(200, innerWidth * 0.23), -1, 1);
  };
  surface.onpointerup = (e) => {
    if (!session || !drag || drag.id !== e.pointerId) return;
    if (ignoreClick) steer(Math.abs(session.aim) < 0.37 ? -1 : Number(session.aim > 0));
    drag = null;
  };
  surface.onpointercancel = surface.onlostpointercapture = () => {
    if (drag && ignoreClick && session) steer(-1);
    drag = null;
  };
  function key(e) {
    if (!session || e.ctrlKey || e.altKey || e.metaKey) return;
    const code = e.code;
    if (
      !['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight', 'Escape', 'Space', 'Enter', 'ArrowDown', 'KeyS'].includes(
        code,
      )
    )
      return;
    if (code === 'Enter' && panel.contains(e.target) && e.target.matches('button')) return;
    e.preventDefault();
    if (e.repeat) return;
    if (code === 'Escape') cancel();
    else if (code === 'KeyS' || code === 'ArrowDown') steer(-1);
    else if (code === 'Space' || code === 'Enter') {
      if (session.selected) session.boost = true;
      else if (buttons.includes(e.target)) steer(buttons.indexOf(e.target));
    } else steer(Number(code === 'KeyD' || code === 'ArrowRight'));
  }
  function start(current, selected, events) {
    const choices = ['amber', 'home', 'aurora']
      .filter((k) => k !== current)
      .map((id) => destination(id, owner, palettes, destinations));
    const s = (session = {
      ...events,
      choices,
      turn: 0,
      aim: 0,
      bank: 0,
      speed: 0.38,
      time: 0,
      flow: performance.now() / 1000,
      selected: '',
      boost: false,
    });
    ignoreClick = false;
    panel.hidden = false;
    choices.forEach((target, i) => {
      const btn = buttons[i];
      btn.dataset.world = target.id;
      btn.setAttribute('aria-label', target.title + ' · ' + target.name);
      btn.firstElementChild.textContent = target.title;
      btn.style.setProperty('--tone', target.tint);
      btn.style.opacity = 0;
      target.project = (x, y, d, opacity) => {
        const padding = Math.min(innerWidth * 0.16, 93);
        const safe = clamp(x, padding, innerWidth - padding);
        const size = Math.max(54, d * 1.16);
        btn.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) translate(-50%,-50%)';
        btn.style.setProperty('--size', size + 'px');
        btn.style.setProperty(
          '--nameY',
          clamp(y + size / 2 + 10, innerHeight * 0.21, innerHeight * 0.69) - y + 'px',
        );
        btn.style.setProperty('--inset', safe - x + 'px');
        btn.style.opacity = opacity;
        btn.classList.toggle('port', x < padding);
        btn.classList.toggle('starboardSide', x > innerWidth - padding);
      };
    });
    steer(
      choices.findIndex((t) => t.id === selected),
      false,
    );
    return s;
  }
  function stop() {
    session = null;
    drag = null;
    panel.hidden = true;
    for (const b of buttons) delete b.dataset.world;
  }
  return { start, stop, key };
}

export function steerFlight(s, dt) {
  // Damped rudder and throttle: a sharp reversal banks the cockpit, then
  // the sticks settle as the planet enters the centre of the windscreen.
  const approach = (x, to, k) => x + (to - x) * (1 - Math.exp(-dt * k));
  s.time += dt;
  const old = s.turn;
  s.turn = approach(old, s.aim, 4.35);
  const velocity = dt ? (s.turn - old) / dt : 0;
  s.bank = approach(s.bank, clamp(-velocity * 0.74, -1, 1), 8.2);
  const aligned = Math.max(0, 1 - Math.abs(s.aim - s.turn));
  s.speed = approach(s.speed, s.selected ? 0.4 + 0.6 * aligned : 0.39 + 0.06 * Math.sin(s.time * 1.15), 2.6);
  s.flow += dt * (0.26 + s.speed * 0.74);
  let destination;
  for (const slot of s.choices) {
    if (slot.id !== s.selected) {
      slot.progress = approach(slot.progress, 0, 1.82);
      continue;
    }
    destination = slot;
    slot.progress = Math.min(1, slot.progress + dt * aligned ** 3 * s.speed * (s.boost ? 0.98 : 0.32));
  }
  const progress = destination?.progress || 0;
  const pilot = {
    text: destination?.title || 'Выбери планету',
    legend: destination?.name || 'ТВОЙ КУРС',
    bank: s.bank + 0.042 * Math.sin(s.time * 1.3),
    level: 1,
    thrust: s.speed,
    warp: 0.23 + 0.54 * s.speed,
    course: s.turn,
    flow: s.flow,
    glint: 0,
  };
  return { pilot, reached: progress >= 1 };
}

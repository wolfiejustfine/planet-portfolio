const paths = {
  volume: '<path d="M3 9h4l5-4v14l-5-4H3zM15 8.5a5 5 0 0 1 0 7M18 5a10 10 0 0 1 0 14"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
  jump: '<path d="M12 17V4m-6 6 6-6 6 6M5 20h14" stroke-width="2.7"/>',
 comet:'<path d="m8 10-1 3-4 2 3 2 1 4 3-3 4 .5-2-4 1-3-3 .5Z" fill="currentColor"/><path d="m5 10 7-7m0 4 5-5m0 9 5-5m-6 10 6-6"/>',
 orbit:'<circle cx="11" cy="13" r="7.5"/><path d="M4.6 9.5C-3 16 0 21 11 15s14-12 5-9M19 1v6m-3-3h6M18 18v4m-2-2h4" stroke-width="1.8"/>',
 compass:'<circle cx="12" cy="12" r="9.5"/><path d="m16.6 7.4-3 6.2-6.2 3 3-6.2z"/>',
 pine:'<path d="M12 2 5 11h3l-5 7h18l-5-7h3zM12 18v4"/>',
 flower:'<circle cx="12" cy="12" r="2"/><path d="M9 8C5 0 19 0 15 8c8-4 8 9 0 8 4 8-10 8-6 0-8 1-8-12 0-8Z"/>',
 sail:'<path d="m3 16 2 4h14l2-4zM11 3v10H4ZM14 6l6 7h-6Z"/>',
 falls:'<path d="M3 4h7c4 0 4 6 4 11m-5 0V9q0-2-2-2H3m14-3h4m-3 3v7M3 19q2-3 5 0t5 0 5 0 3 0"/>',
 bridge:'<path d="M2 14q10-8 20 0M3 9q9-8 18 0M5 8v11m14-11v11M12 6v4"/>',
 tree:'<path d="M12 22v-8m-5 3a5 5 0 0 1-2-9 7 7 0 0 1 14 0 5 5 0 0 1-2 9Z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  moon: '<path d="M20.9 13A9 9 0 0 1 11 3a9 9 0 1 0 9.9 10Z"/><path d="M17 2v5m-2.5-2.5h5"/>',
  sun: '<circle cx="12" cy="12" r="4.5"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.5 1.5m12.6 12.6 1.5 1.5m0-15.6-1.5 1.5M5.7 18.3l-1.5 1.5"/>',
  help: '<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 0 1 6 0c0 2.9-3 2.5-3 5m0 3h.01"/>',
  star: '<path fill="#ffca39" stroke="#f59b19" stroke-width="1.6" d="M10.6 3.2q1.4-2.6 2.8 0l2.4 4.9 5.1.7q2.6.4.7 2.4l-3.8 3.9.9 5.1q.3 2.5-2 1.3L12 19l-4.9 2.5q-2.2 1.1-1.8-1.4l.9-5-3.9-3.9q-1.9-2 1-2.4l4.8-.7Z"/>',
  globe:
    '<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4" ry="9.5"/><path d="M3 9h18M3 15h18"/>',
  walk: '<circle cx="13.5" cy="4" r="1.65" fill="currentColor"/><path d="M6 13l1.4-3.5L12 8l3.6 5 3.5.5M12 8l-1.4 7 4.5 2.6.8 4.4m-5.3-7L9 19l-4 3"/>',
  center:
    '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  minus: '<path d="M5 12h14"/>',
  home: '<path d="m2 11 10-8 10 8M5 9v12h14V9M10 21v-7h4v7"/>',
  game: '<path d="M7 6h10q3 0 4 5l1 5q0 5-4 2l-3-3H9l-3 3q-4 3-4-2l1-5q1-5 4-5Z"/><path d="M6 11h4m-2-2v4m7-2h.01M18 10h.01"/>',
  lab: '<path d="M8 3h8m-6 0v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M7 15c3-2 7 2 10 0"/>',
  film: '<rect x="2.5" y="4" width="19" height="16" rx="3"/><path d="m10 9 5 3-5 3z" fill="currentColor" stroke-width="1.4"/>',
  mic: '<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v1a7 7 0 0 0 14 0v-1m-7 8v4m-4 0h8"/>',
  prize: '<path d="M6 4h12v5a6 6 0 0 1-12 0ZM6 6H2q0 6 5 6m11-6h4q0 6-5 6m-5 3v5m-5 1h10"/>',
  close: '<path d="M6 6l12 12M6 18 18 6"/>',
  back: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  next: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  edit: '<path d="M13 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12q2 0 2-2v-7M17 3l4 4-10 10-5 1 1-5Z"/>',
  play: '<path fill="currentColor" d="m6 4 13 8-13 8z"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="4"/>',
  link: '<path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 1 0-7-7l-2 2m3 6a5 5 0 0 0-7 0l-3 3a5 5 0 1 0 7 7l2-2"/>',
};
export const icon = (k) =>
  '<svg class="ico" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  paths[k] +
  '</svg>';

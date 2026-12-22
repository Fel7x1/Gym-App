// UI-Bausteine: Elemente, Icons, Sheets, Toast, Haptik, Konfetti.

export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'html') el.innerHTML = v;
      else if (k in el && typeof v !== 'string') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
  }
  append(el, children);
  return el;
}
function append(el, children) {
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}
export function svgEl(tag, attrs = {}) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) el.setAttribute(k, v);
  return el;
}

/* ---------- Icons (Linien, 24er Raster) ---------- */
const P = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  dumbbell: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
  food: '<path d="M7 3v8a2 2 0 0 0 2 2v8M5 3v5M9 3v5M17 21V3c-2.2 1.2-3 3.6-3 7 0 1.7.9 3 3 3"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  chev: '<path d="m9 5 7 7-7 7"/>',
  back: '<path d="m15 5-7 7 7 7"/>',
  left: '<path d="m15 5-7 7 7 7"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  up: '<path d="m6 15 6-6 6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M7 9v6M10 9v6M13 9v6M16.5 9v6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>',
  drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  scale: '<rect x="3" y="4" width="18" height="16" rx="4"/><path d="M8.5 10a5 5 0 0 1 7 0L12 12.5"/>',
  steps: '<path d="M8 3c-2 0-3 2-3 5s1 4 2 6h3c.5-2 1-3.5 1-6S10 3 8 3zM16 8c-2 0-3 2-3 5s1 4 2 6h3c.5-2 1-3.5 1-6s-1-5-3-5zM7 17h3v1.5a1.5 1.5 0 0 1-3 0zM15 22h3"/>',
  coffee: '<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3v3M12 3v3"/>',
  pill: '<rect x="3" y="9" width="18" height="7" rx="3.5" transform="rotate(-35 12 12.5)"/><path d="m9.3 8.6 4.6 6.6"/>',
  cart: '<path d="M3 4h2l2.4 11h10.2L20 7H6.2"/><circle cx="9" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/>',
  blood: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/><path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M19 19v2H6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  ruler: '<rect x="3" y="8" width="18" height="8" rx="2"/><path d="M7 8v3M11 8v4M15 8v3M19 8v2"/>',
  cloud: '<path d="M7 18a5 5 0 0 1-.6-9.96A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9z"/><path d="M12 11v6M9.5 13.5 12 11l2.5 2.5"/>',
  share: '<path d="M12 3v12M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  flame: '<path d="M12 21c4 0 7-2.7 7-6.5 0-3.8-3-6.5-4.5-8.5-.5 2.5-2 3.5-3 4C11 7.5 10 5 8.5 3 7 6 5 8.5 5 12.5 5 17.5 8 21 12 21z"/>',
  heart: '<path d="M12 20s-7.5-4.6-9-9.5C1.9 6.7 5 4 8 4c1.8 0 3.2 1 4 2.3C12.8 5 14.2 4 16 4c3 0 6.1 2.7 5 6.5-1.5 4.9-9 9.5-9 9.5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>',
  leaf: '<path d="M5 19c0-8 5-14 15-15-1 10-7 15-15 15zM5 19l7-7"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/>',
  play: '<path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5z"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
  // 1.2.0: Linien-Icons statt Emojis
  camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".9"/>',
  note: '<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h5"/>',
  trend: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
  trendDown: '<path d="M3 7l6 6 4-4 8 8M15 17h6v-6"/>',
  swap: '<path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
  glass: '<path d="M6 3h12l-1.5 17a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1zM6.5 9h11"/>',
  bowl: '<path d="M3 11h18a9 9 0 0 1-18 0zM8.5 7.5c0-1.5 1-2 1-3.5M12.5 7.5c0-1.5 1-2 1-3.5"/>',
  run: '<circle cx="13.5" cy="4.5" r="1.8"/><path d="M7 21l3.5-6 3 2.5V21M5 11.5 8.5 8h5l2.5 3.5 3 .5M10.5 15l1.5-6"/>',
  alert: '<path d="M12 3.5 2.5 20h19zM12 10v4.5M12 17.2v.01"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  gamepad: '<path d="M7 8h10a4 4 0 0 1 4 4l.5 4a2.5 2.5 0 0 1-4.3 1.8L15 16H9l-2.2 1.8A2.5 2.5 0 0 1 2.5 16L3 12a4 4 0 0 1 4-4zM8 10.5v3.5M6.25 12.25h3.5M15.5 11.5h.01M17.5 13.5h.01"/>',
  box: '<path d="M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14a4 4 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/>',
  arrowUp: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  arrowDown: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 3 3 5-6"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  sunrise: '<path d="M4 18h16M7 14a5 5 0 0 1 10 0M12 4v4M4.9 8.9l1.4 1.4M19.1 8.9l-1.4 1.4M9 21h6"/>',
  history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2"/>',
  sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5zM3 13l9 5 9-5"/>',
  zap: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  // 2.0.0
  chevDown: '<path d="m6 9 6 6 6-6"/>',
  speaker: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
  mute: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>',
  pause: '<rect x="6.5" y="5" width="3.6" height="14" rx="1.2"/><rect x="13.9" y="5" width="3.6" height="14" rx="1.2"/>',
  skip: '<path d="M5 5.5v13a.8.8 0 0 0 1.2.7l9.3-6.5a.8.8 0 0 0 0-1.4L6.2 4.8A.8.8 0 0 0 5 5.5zM17.5 5h2.5v14h-2.5z"/>',
  back15: '<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5M4 4v4.5h4.5"/>',
  listDots: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
  seat: '<path d="M7 4v8a2 2 0 0 0 2 2h7M7 14l-1 6M16 14v6M11 9h5"/>',
  readBook: '<path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5c-3.5-.5-6.5 0-8.5 1.5zM12 6.5v13"/>',
  wind: '<path d="M3 9h11a3 3 0 1 0-3-3M3 15h15a3 3 0 1 1-3 3M3 12h7"/>',
  stretch: '<circle cx="12" cy="4.5" r="1.8"/><path d="M4 9l8 1.5L20 9M12 10.5V15l-4 6M12 15l4 6"/>',
  fire: '<path d="M12 21c4 0 7-2.7 7-6.5 0-3.8-3-6.5-4.5-8.5-.5 2.5-2 3.5-3 4C11 7.5 10 5 8.5 3 7 6 5 8.5 5 12.5 5 17.5 8 21 12 21z"/>',
  // 2.1.0
  thermo: '<path d="M14.5 14.2V5.5a2.5 2.5 0 0 0-5 0v8.7a4.5 4.5 0 1 0 5 0z"/><path d="M12 10v7.5"/>',
  pauseLine: '<path d="M8.5 5.5v13M15.5 5.5v13"/>',
  // 2.2.0
  meat: '<path d="M15.4 15.63a7.875 6 135 1 1 6.23-6.23 4.5 3.43 135 0 0-6.23 6.23M8.29 12.71l-2.6 2.6a2.5 2.5 0 1 0-1.65 4.65A2.5 2.5 0 1 0 8.7 18.3l2.59-2.59"/>',
  walk: '<path d="M13 3.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6zM12.5 9.5 10.5 15l3.5 2.5 1 4M10.5 15l-3 6M12.5 9.5 9 11l-1 3M12.5 9.5l2 2.5 3 .8"/>',
};
const FILLED = new Set(['play', 'pause', 'skip']);
export const hasIcon = (name) => !!P[name];
export function icon(name, cls = '') {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('width', '20');
  s.setAttribute('height', '20');
  s.setAttribute('fill', FILLED.has(name) ? 'currentColor' : 'none');
  s.setAttribute('stroke', FILLED.has(name) ? 'none' : 'currentColor');
  s.setAttribute('stroke-width', '1.9');
  s.setAttribute('stroke-linecap', 'round');
  s.setAttribute('stroke-linejoin', 'round');
  if (cls) s.setAttribute('class', cls);
  s.innerHTML = P[name] || '';
  return s;
}

/* ---------- Haptik ---------- */
let hapticEl;
export function haptic(kind = 'light') {
  try {
    if (navigator.vibrate) { navigator.vibrate(kind === 'heavy' ? [30, 40, 30] : kind === 'success' ? [15, 30, 15] : 12); return; }
    // iOS (ab 18): Klick auf ein verstecktes Switch-Label erzeugt ein haptisches Feedback.
    if (!hapticEl) {
      hapticEl = h('label', { style: { position: 'fixed', left: '-100px', top: '0', opacity: '0', pointerEvents: 'none' }, 'aria-hidden': 'true' },
        h('input', { type: 'checkbox', switch: true, tabindex: '-1' }));
      document.body.append(hapticEl);
    }
    hapticEl.click();
    if (kind === 'heavy' || kind === 'success') setTimeout(() => hapticEl.click(), 120);
  } catch { /* egal */ }
}

/* ---------- Toast ---------- */
let toastTimer;
export function toast(msg, ms = 2200) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.hidden = false;
  t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), ms);
}

/* ---------- Sheets (von unten) ---------- */
const sheetStack = [];
/**
 * Öffnet ein Bottom-Sheet. render(api) liefert den Inhalt; api.refresh() rendert neu.
 */
export function sheet(title, render, { onClose, actions } = {}) {
  const root = document.getElementById('sheets');
  const backdrop = h('div', { class: 'backdrop' });
  const body = h('div');
  const titleEl = h('h2', null, title);
  const el = h('div', { class: 'sheet', role: 'dialog' },
    h('div', { class: 'grab' }),
    h('div', { class: 'sheet-h' }, titleEl,
      h('div', { class: 'row' }, actions || null,
        h('button', { class: 'icon-btn', 'aria-label': 'Schließen', onclick: () => api.close() }, icon('x')))),
    body);
  const api = {
    el, body,
    closed: false,
    setTitle(t) { titleEl.textContent = t; },
    refresh() {
      const st = el.scrollTop;
      try { body.replaceChildren(render(api) || ''); } catch (e) {
        console.error(e);
        body.replaceChildren(h('pre', { class: 'xs', style: { whiteSpace: 'pre-wrap', wordBreak: 'break-word', color: 'var(--yellow)' } }, 'Fehler: ' + (e?.message || e) + '\nDeine Daten sind sicher. Bitte Screenshot an Claude schicken.'));
      }
      el.scrollTop = st;
    },
    close() {
      if (api.closed) return;
      api.closed = true;
      el.classList.add('closing'); backdrop.classList.add('closing');
      setTimeout(() => { el.remove(); backdrop.remove(); }, 220);
      sheetStack.splice(sheetStack.indexOf(api), 1);
      onClose?.();
    },
  };
  backdrop.addEventListener('click', () => api.close());
  // Wischen nach unten zum Schließen (nur am Griff/Kopf)
  let y0 = null;
  el.addEventListener('touchstart', (e) => { if (el.scrollTop <= 0 && e.target.closest('.grab, .sheet-h')) y0 = e.touches[0].clientY; }, { passive: true });
  el.addEventListener('touchmove', (e) => {
    if (y0 == null) return;
    const dy = e.touches[0].clientY - y0;
    if (dy > 0) el.style.transform = `translateY(${dy}px)`;
  }, { passive: true });
  el.addEventListener('touchend', (e) => {
    if (y0 == null) return;
    const dy = e.changedTouches[0].clientY - y0;
    y0 = null;
    if (dy > 110) api.close(); else el.style.transform = '';
  });
  root.append(backdrop, el);
  sheetStack.push(api);
  api.refresh();
  return api;
}
export function closeAllSheets() { [...sheetStack].forEach((s) => s.close()); }
export function topSheet() { return sheetStack[sheetStack.length - 1]; }

/** Kleines Menü unter einem Knopf (wie „…“ in iOS). items: [{icon, label, onclick} | null für eine Trennlinie] */
export function popMenu(anchor, items) {
  const r = anchor.getBoundingClientRect();
  const close = () => {
    window.removeEventListener('hashchange', close); document.removeEventListener('keydown', onKey);
    root.classList.add('closing'); setTimeout(() => root.remove(), 160);
  };
  const onKey = (e) => { if (e.key === 'Escape') { close(); anchor.focus(); } };
  const menu = h('div', { class: 'pop', role: 'menu', style: { top: r.bottom + 8 + 'px', right: Math.max(12, document.documentElement.clientWidth - r.right) + 'px' } },
    items.map((it) => (it ? h('button', { role: 'menuitem', onclick: () => { haptic(); close(); it.onclick(); } }, icon(it.icon), h('span', null, it.label)) : h('div', { class: 'pop-sep', role: 'separator' }))));
  const root = h('div', { class: 'pop-back', onclick: (e) => { if (e.target === root) close(); } }, menu);
  document.body.append(root);
  window.addEventListener('hashchange', close); document.addEventListener('keydown', onKey);
  return close;
}

/** Schalter wie in den iOS-Einstellungen */
export function iosSwitch(label, on, onToggle) {
  return h('button', { class: 'sw' + (on ? ' on' : ''), role: 'switch', 'aria-checked': on ? 'true' : 'false', 'aria-label': label, onclick: () => { haptic(); onToggle(!on); } }, h('i'));
}

export function confirmSheet(text, { ok = 'Ja', danger = false } = {}) {
  return new Promise((resolve) => {
    let answered = false;
    const s = sheet('Sicher?', () => h('div', null,
      h('p', { class: 'muted', style: { marginBottom: '18px' } }, text),
      h('div', { class: 'col' },
        h('button', { class: 'btn block ' + (danger ? 'danger' : 'primary'), onclick: () => { answered = true; s.close(); resolve(true); } }, ok),
        h('button', { class: 'btn block', onclick: () => s.close() }, 'Abbrechen'))),
    { onClose: () => { if (!answered) resolve(false); } });
  });
}

/** Einfaches Eingabe-Sheet für Felder. fields: [{key,label,type,value,step,placeholder,options}] */
export function formSheet(title, fields, onSave, { saveLabel = 'Speichern', extra } = {}) {
  const vals = {};
  for (const f of fields) vals[f.key] = f.value ?? '';
  const s = sheet(title, () => h('div', null,
    fields.map((f) => field(f, vals)),
    extra ? extra() : null,
    h('button', { class: 'btn primary block mt', onclick: () => { if (onSave(vals) !== false) { haptic('success'); s.close(); } } }, saveLabel)));
  setTimeout(() => s.el.querySelector('input')?.focus(), 350);
  return s;
}
export function field(f, vals) {
  const onInput = (e) => { vals[f.key] = f.type === 'checkbox' ? e.target.checked : e.target.value; f.onInput?.(vals[f.key]); };
  let input;
  if (f.type === 'select') {
    input = h('select', { onchange: onInput }, f.options.map((o) => h('option', { value: o.value, selected: String(o.value) === String(vals[f.key]) }, o.label)));
  } else if (f.type === 'textarea') {
    input = h('textarea', { placeholder: f.placeholder || '', oninput: onInput }, vals[f.key]);
  } else if (f.type === 'scale') {
    const wrap = h('div', { class: 'scale' });
    const draw = () => wrap.replaceChildren(...[1, 2, 3, 4, 5].map((n) => h('button', {
      class: Number(vals[f.key]) === n ? 'on' : '', onclick: () => { vals[f.key] = n; haptic(); draw(); },
    }, n)));
    draw();
    return h('div', { class: 'field' }, h('span', null, f.label), wrap, f.hint ? h('div', { class: 'xs dim' }, f.hint) : null);
  } else {
    const isNum = f.type === 'number';
    input = h('input', {
      type: isNum ? 'text' : (f.type || 'text'),
      inputmode: isNum ? (f.int ? 'numeric' : 'decimal') : null,
      value: vals[f.key] ?? '', placeholder: f.placeholder || '', oninput: onInput,
    });
  }
  return h('label', { class: 'field' }, h('span', null, f.label), input, f.hint ? h('div', { class: 'xs dim' }, f.hint) : null);
}

/** Checkbox-Zeile */
export function checkRow(label, on, onToggle, sub) {
  return h('div', { class: 'check' + (on ? ' done' : ''), onclick: () => { haptic(); onToggle(!on); } },
    h('div', { class: 'box' + (on ? ' on' : '') }, icon('check')),
    h('div', { class: 'grow' }, h('div', { class: 't' }, label), sub ? h('div', { class: 'xs muted' }, sub) : null));
}

/** Wie checkRow, aber für Einstellungen: Text wird beim Anhaken nicht durchgestrichen */
export function toggleRow(label, on, onToggle, sub) {
  const el = checkRow(label, on, onToggle, sub);
  el.classList.remove('done');
  return el;
}

export function seg(options, value, onChange) {
  return h('div', { class: 'seg' }, options.map((o) => h('button', {
    class: o.value === value ? 'on' : '', onclick: () => { haptic(); onChange(o.value); },
  }, o.label)));
}
export function chips(options, value, onChange) {
  return h('div', { class: 'chips' }, options.map((o) => h('button', {
    class: 'chip' + (o.value === value ? ' on' : ''), onclick: () => { haptic(); onChange(o.value); },
  }, o.label)));
}

/** Listenzeile im iOS-Stil: farbiges Quadrat mit weißem Icon (wie Einstellungen), ohne Farbe ein schlichtes Icon */
export function li({ icon: ic, emoji, title, sub, right, onclick, color, cls = '' }) {
  return h(onclick ? 'button' : 'div', { class: 'li' + (ic || emoji ? ' has-ico' : '') + (cls ? ' ' + cls : ''), onclick },
    ic || emoji ? h('div', { class: 'ico', style: color ? { color: '#fff', background: color } : { color: 'var(--accent)', background: 'transparent' } }, ic ? icon(ic) : emoji) : null,
    h('div', { class: 'grow' }, h('div', { class: 't' }, title), sub ? h('div', { class: 's' }, sub) : null),
    right ?? null,
    onclick ? h('span', { class: 'chev' }, icon('chev')) : null);
}

export function bar(pct, color = 'var(--accent)', cls = '') {
  return h('div', { class: 'bar ' + cls }, h('i', { style: { width: Math.max(0, Math.min(100, pct)) + '%', background: color } }));
}

/** Leerer Zustand: erstes Argument ist ein Icon-Name (Linien-Icon) */
export function empty(ic, text) {
  return h('div', { class: 'empty' }, h('div', { class: 'e' }, P[ic] ? icon(ic) : ic), text);
}

/** Kleine runde Icon-Plakette (statt Emoji) */
export function badgeIcon(name, color = 'var(--muted)') {
  return h('span', { class: 'ico-badge', style: { color, background: color.startsWith('#') ? color + '22' : 'var(--card2)' } }, icon(name));
}

/** Stepper: großer −/+ Knopf mit Zahl in der Mitte (Zahl antippen = tippen) */
export function stepper({ value, step = 1, min = 0, max = 9999, unit = '', dec = 1, sub, onChange, small = false, label, inline = false }) {
  const fmtV = (v) => (v == null ? '–' : Number(v).toLocaleString('de-DE', { maximumFractionDigits: dec }));
  const wrap = h('div', { class: 'stepper' + (small ? ' small' : '') + (inline ? ' inline' : '') });
  const set = (v) => {
    v = v == null ? null : Math.min(max, Math.max(min, Math.round(v * 1000) / 1000));
    value = v; onChange(v); draw();
  };
  const input = h('input', {
    type: 'text', inputmode: dec ? 'decimal' : 'numeric', class: 'stepper-in', 'aria-label': label || unit,
    onfocus: (e) => e.target.select(),
    onchange: (e) => { const n = parseFloat(String(e.target.value).replace(',', '.')); set(Number.isFinite(n) ? n : null); },
  });
  const fit = () => { input.style.width = (Math.max(1, (input.value || '–').length) + 0.6) + 'ch'; };
  input.addEventListener('input', fit);
  const unitEl = h('span', { class: 'u' });
  const subEl = sub ? h('div', { class: 'stepper-sub' }) : null;
  function draw() {
    input.value = value == null ? '' : fmtV(value);
    input.placeholder = '–';
    fit();
    unitEl.textContent = unit ? ' ' + unit : '';
    if (subEl) subEl.textContent = typeof sub === 'function' ? sub(value) : sub;
  }
  wrap.append(
    h('button', { class: 'st-btn', 'aria-label': `${label || ''} minus ${String(step).replace('.', ',')}`, onclick: () => { haptic(); set((value ?? 0) - step); } }, icon('minus')),
    h('div', { class: 'st-mid' }, h('div', { class: 'st-val' }, input, unitEl), subEl),
    h('button', { class: 'st-btn', 'aria-label': `${label || ''} plus ${String(step).replace('.', ',')}`, onclick: () => { haptic(); set((value ?? 0) + step); } }, icon('plus')));
  draw();
  return wrap;
}

/* ---------- Konfetti ---------- */
export function confetti() {
  const c = document.getElementById('confetti');
  const ctx = c.getContext('2d');
  const dpr = devicePixelRatio || 1;
  c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  c.hidden = false;
  const colors = ['#30D158', '#FFD60A', '#0A84FF', '#FF453A', '#BF5AF2', '#ffffff'];
  const parts = Array.from({ length: 140 }, () => ({
    x: innerWidth / 2 + (Math.random() - .5) * 80, y: innerHeight * .35,
    vx: (Math.random() - .5) * 13, vy: -Math.random() * 13 - 4,
    r: Math.random() * 6 + 4, a: Math.random() * 6, va: (Math.random() - .5) * .4,
    c: colors[(Math.random() * colors.length) | 0],
  }));
  const t0 = performance.now();
  (function frame(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of parts) {
      p.vy += .32; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.va;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c;
      ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); ctx.restore();
    }
    if (t - t0 < 2600) requestAnimationFrame(frame); else c.hidden = true;
  })(t0);
}

/* ---------- Ton (Timer-Ende) ---------- */
let audioCtx;
export function unlockAudio() {
  try { audioCtx ||= new (window.AudioContext || window.webkitAudioContext)(); if (audioCtx.state === 'suspended') audioCtx.resume(); } catch { /* */ }
}
export function beep(times = 3) {
  try {
    unlockAudio();
    for (let i = 0; i < times; i++) {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.frequency.value = 880; o.type = 'sine';
      const t = audioCtx.currentTime + i * .28;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.25, t + .02); g.gain.linearRampToValueAtTime(0, t + .2);
      o.connect(g).connect(audioCtx.destination); o.start(t); o.stop(t + .22);
    }
  } catch { /* */ }
}

/* ---------- Rad-Auswahl (wie iOS Picker) ---------- */
/**
 * Zahl per Drehrad wählen: ganze Zahl + Nachkommastelle. value: Zahl, onChange(v).
 * opts: {min, max, dec: Schritt der Nachkommastelle (0.1), unit}
 */
export function wheelPicker({ value, min = 30, max = 250, step = 0.1, unit = 'kg', onChange }) {
  const decs = Math.round(1 / step);
  const ints = []; for (let i = Math.floor(min); i <= Math.ceil(max); i++) ints.push(i);
  const fr = []; for (let i = 0; i < decs; i++) fr.push(i);
  let iv = Math.floor(value ?? (min + max) / 2), dv = Math.round(((value ?? iv) - iv) * decs);
  if (dv >= decs) { iv += 1; dv = 0; }
  const ROW = 38;
  const mk = (arr, cur, cls, fmtF) => {
    const w = h('div', { class: 'wheel ' + cls }, h('div', { class: 'pad' }), arr.map((x) => h('div', { 'data-v': x, class: x === cur ? 'on' : '' }, fmtF(x))), h('div', { class: 'pad' }));
    let t;
    w.addEventListener('scroll', () => {
      const i = Math.max(0, Math.min(arr.length - 1, Math.round(w.scrollTop / ROW)));
      const v = arr[i];
      [...w.querySelectorAll('[data-v]')].forEach((el) => el.classList.toggle('on', Number(el.dataset.v) === v));
      clearTimeout(t);
      t = setTimeout(() => { if (cls === 'dec') dv = v; else iv = v; haptic(); onChange(Math.round((iv + dv / decs) * 1000) / 1000); }, 90);
    }, { passive: true });
    // Antippen einer Zeile springt dorthin
    w.addEventListener('click', (e) => { const el = e.target.closest('[data-v]'); if (el) w.scrollTo({ top: arr.indexOf(Number(el.dataset.v)) * ROW, behavior: 'smooth' }); });
    requestAnimationFrame(() => { w.scrollTop = Math.max(0, arr.indexOf(cur)) * ROW; });
    return w;
  };
  const sep = String((0.1).toLocaleString('de-DE')).charAt(1);
  return h('div', { class: 'wheel-wrap' },
    mk(ints, iv, 'int', (x) => x),
    mk(fr, dv, 'dec', (x) => sep + String(x).padStart(String(decs - 1).length, '0')),
    unit ? h('div', { class: 'wheel-u' }, unit) : null);
}

/** Großer Titel wie in iOS (Überschrift im Inhalt) */
export function largeTitle({ caption, title, sub, right, small = false }) {
  return h('div', { class: 'lt' },
    h('div', { class: 'grow' },
      caption ? h('div', { class: 'lt-cap' }, caption) : null,
      h('h1', { class: small ? 'md' : null }, title),
      sub ? h('div', { class: 'lt-sub' }, sub) : null),
    right || null);
}

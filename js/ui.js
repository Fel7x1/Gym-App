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
};
export function icon(name, cls = '') {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('width', '20');
  s.setAttribute('height', '20');
  s.setAttribute('fill', name === 'play' ? 'currentColor' : 'none');
  s.setAttribute('stroke', 'currentColor');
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
      body.replaceChildren(render(api) || '');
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

export function li({ icon: ic, emoji, title, sub, right, onclick, color }) {
  return h(onclick ? 'button' : 'div', { class: 'li', onclick },
    ic || emoji ? h('div', { class: 'ico', style: color ? { color, background: color + '22' } : null }, ic ? icon(ic) : emoji) : null,
    h('div', { class: 'grow' }, h('div', { class: 't' }, title), sub ? h('div', { class: 's' }, sub) : null),
    right ?? null,
    onclick ? h('span', { class: 'chev' }, icon('chev')) : null);
}

export function bar(pct, color = 'var(--accent)', cls = '') {
  return h('div', { class: 'bar ' + cls }, h('i', { style: { width: Math.max(0, Math.min(100, pct)) + '%', background: color } }));
}

export function empty(emoji, text) {
  return h('div', { class: 'empty' }, h('div', { class: 'e' }, emoji), text);
}

/* ---------- Konfetti ---------- */
export function confetti() {
  const c = document.getElementById('confetti');
  const ctx = c.getContext('2d');
  const dpr = devicePixelRatio || 1;
  c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  c.hidden = false;
  const colors = ['#5ee6b5', '#ffd166', '#64b5ff', '#f2777a', '#a78bfa', '#ffffff'];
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

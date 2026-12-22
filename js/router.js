// Hash-Router ohne Tableiste (2.0.0, Apple-Stil Variante B).
// Jede Ansicht liefert {title, node, caption?, subtitle?, actions?, back?, fab?, titleRight?, noTitle?, navTitle?, fixedTitle?, modal?}.
// „Heute“ ist die Zentrale; alle anderen Seiten haben oben links einen runden Zurück-Knopf
// und lassen sich vom linken Rand nach rechts wischen (wie in iOS).
import { h, icon, haptic, topSheet } from './ui.js';

const routes = {};
let current = null;
const stack = []; // eigener Verlauf in dieser Sitzung (für Richtung der Animation und „Zurück“)
let replacing = false;

export function route(path, fn) { routes[path] = fn; }
/** Start-Protokoll (siehe index.html): merkt sich, wo die App gerade ist */
export const step = (s) => window.__boot?.step?.(s);

export function go(path) {
  if (location.hash.slice(1) === path) render();
  else location.hash = path;
}
/** Seite ersetzen, ohne einen neuen Verlaufseintrag (z. B. nach „Training beenden“) */
export function replace(path) {
  if (location.hash.slice(1) === path) return render();
  replacing = true;
  location.replace('#' + path);
}

function parse() {
  const raw = location.hash.slice(1) || 'heute';
  const [tab, ...rest] = raw.split('/');
  return { raw, tab, sub: rest.join('/') };
}
const parentOf = (raw) => (raw.includes('/') ? raw.split('/').slice(0, -1).join('/') : 'heute');
let lastOut = null;

/** Eine Ebene zurück: im eigenen Verlauf, sonst zur übergeordneten Seite */
export function back() {
  const p = parse();
  if (p.raw === 'heute') return;
  haptic();
  if (stack.length > 1) history.back();
  else replace(lastOut?.back || parentOf(p.raw));
}

export function render(keepScroll = true) {
  const p = parse();
  const wild = Object.keys(routes).find((k) => k.endsWith('/*') && p.raw.startsWith(k.slice(0, -1)));
  const fn = routes[p.raw] || (wild && routes[wild]) || routes[p.tab] || routes.heute;
  const top = document.getElementById('top');
  const view = document.getElementById('view');
  const same = current === p.raw;
  // Richtung bestimmen (vor / zurück / Blatt)
  let dir = 'fade';
  if (!same) {
    if (replacing) { stack[stack.length - 1] = p.raw; dir = 'fade'; }
    else if (stack.length > 1 && stack[stack.length - 2] === p.raw) { stack.pop(); dir = 'pop'; }
    else { stack.push(p.raw); dir = current == null ? 'fade' : 'push'; }
    if (stack.length > 60) stack.splice(0, stack.length - 60);
  }
  replacing = false;
  const y = window.scrollY;
  let out;
  step('view:' + p.raw);
  try { out = fn(p); } catch (e) { console.error(e); out = errorView(e, p); }
  step('draw:' + p.raw);
  if (out.modal && dir === 'push') dir = 'modal';
  const isHome = p.raw === 'heute';
  const backTo = out.back === false ? null : (out.back || (isHome ? null : parentOf(p.raw)));
  lastOut = { back: backTo };
  const close = out.modal ? h('button', { class: 'glass', 'aria-label': 'Schließen', onclick: back }, icon('x')) : null;
  top.replaceChildren(
    h('div', { class: 'nav-l' }, backTo && !out.modal ? h('button', { class: 'glass back', 'aria-label': 'Zurück', onclick: back }, icon('back')) : null),
    h('div', { class: 'nav-c' }, out.navTitle ?? out.title ?? ''),
    h('div', { class: 'nav-r' }, ...[].concat(out.actions || []).map(glassify), close));
  top.className = out.fixedTitle ? 'fixed-title scrolled' : '';
  const head = out.noTitle ? null : h('div', { class: 'lt' },
    h('div', { class: 'grow' },
      out.caption ? h('div', { class: 'lt-cap' }, out.caption) : null,
      h('h1', null, out.title),
      out.subtitle ? h('div', { class: 'lt-sub' }, out.subtitle) : null),
    out.titleRight || null);
  if (!same) { view.className = ''; void view.offsetWidth; view.className = 'anim-' + dir; }
  view.style.transform = ''; view.style.opacity = '';
  view.replaceChildren(...[head, out.node].filter(Boolean));
  document.getElementById('fab')?.replaceChildren(...(out.fab ? [out.fab] : []));
  if (same && keepScroll) window.scrollTo(0, y); else window.scrollTo(0, 0);
  current = p.raw;
  onScroll();
  step('idle');
  document.dispatchEvent(new Event('app:render')); // offene Blätter, die Tageswerte zeigen, ziehen mit
}

/** Knöpfe in der Navigationsleiste im Glas-Stil */
function glassify(el) {
  if (!(el instanceof Element)) return el;
  if (el.classList.contains('icon-btn')) { el.classList.remove('icon-btn'); el.classList.add('glass'); }
  else if (el.classList.contains('btn')) { el.className = 'glass pill' + (el.classList.contains('primary') ? ' acc' : '') + (el.classList.contains('danger') ? ' danger' : ''); }
  return el;
}

function onScroll() {
  const top = document.getElementById('top');
  if (!top || top.classList.contains('fixed-title')) return;
  const y = window.scrollY;
  top.classList.toggle('scrolled', y > 6);
  top.classList.toggle('titled', y > 44);
}
window.addEventListener('scroll', onScroll, { passive: true });

/** Statt schwarzem Bildschirm: Fehler anzeigen, Zurück bleibt nutzbar, Backup erreichbar. */
export function errorBox(e, where) {
  const msg = (e && (e.message || String(e))) || 'Unbekannter Fehler';
  const at = String(e?.stack || '').split('\n').find((l) => /\.js/.test(l)) || '';
  return h('div', { class: 'card warn' },
    h('div', { class: 'bold mb' }, where ? `${where} konnte nicht angezeigt werden` : 'Fehler beim Anzeigen'),
    h('div', { class: 'small muted mb' }, 'Deine Daten sind sicher gespeichert. Bitte einen Screenshot an Claude schicken.'),
    h('pre', { class: 'xs', style: { whiteSpace: 'pre-wrap', wordBreak: 'break-word', margin: 0, color: 'var(--yellow)' } }, msg + (at ? '\n' + at.trim().replace(/^.*\/(js\/)/, '$1') : '')));
}
function errorView(e, p) {
  return {
    title: 'Fehler',
    node: h('div', null, errorBox(e, p.raw === 'heute' ? 'Heute' : null),
      h('button', { class: 'btn primary block mb', onclick: () => go('mehr/backup') }, 'Backup sichern'),
      h('button', { class: 'btn block mb', onclick: () => location.reload() }, 'Neu laden'),
      p.tab !== 'mehr' ? h('button', { class: 'btn block', onclick: () => go('mehr') }, 'Zu „Mehr“') : null),
  };
}

/* ---------- Vom linken Rand wischen = zurück ---------- */
let sw = null;
const blocked = () => current === 'heute' || topSheet() || document.querySelector('#timer.full, .mplayer, .pop-back');
document.addEventListener('touchstart', (e) => {
  if (e.touches.length !== 1 || blocked()) { sw = null; return; }
  const t = e.touches[0];
  if (t.clientX > 28) { sw = null; return; }
  sw = { x0: t.clientX, y0: t.clientY, dx: 0, on: false, t0: performance.now() };
}, { passive: true });
document.addEventListener('touchmove', (e) => {
  if (!sw) return;
  const t = e.touches[0];
  const dx = t.clientX - sw.x0, dy = t.clientY - sw.y0;
  if (!sw.on) {
    if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx)) { sw = null; return; }
    if (dx > 12) { sw.on = true; document.getElementById('app').classList.add('swiping'); }
    else return;
  }
  e.preventDefault();
  sw.dx = Math.max(0, dx);
  const v = document.getElementById('view');
  v.style.transform = `translateX(${sw.dx}px)`;
  v.style.opacity = String(1 - Math.min(.5, sw.dx / innerWidth / 1.4));
}, { passive: false });
document.addEventListener('touchend', () => {
  if (!sw) return;
  const s = sw; sw = null;
  if (!s.on) return;
  const v = document.getElementById('view');
  document.getElementById('app').classList.remove('swiping');
  const fast = s.dx > 50 && s.dx / (performance.now() - s.t0) > .45;
  v.style.transition = 'transform .22s ease, opacity .22s ease';
  if (s.dx > innerWidth * .33 || fast) {
    v.style.transform = `translateX(${innerWidth}px)`; v.style.opacity = '0';
    setTimeout(() => { v.style.transition = ''; back(); }, 200);
  } else {
    v.style.transform = ''; v.style.opacity = '';
    setTimeout(() => { v.style.transition = ''; }, 230);
  }
});
document.addEventListener('touchcancel', () => {
  if (!sw) return;
  sw = null;
  const v = document.getElementById('view');
  document.getElementById('app').classList.remove('swiping');
  v.style.transform = ''; v.style.opacity = '';
});

window.addEventListener('hashchange', () => render(false));

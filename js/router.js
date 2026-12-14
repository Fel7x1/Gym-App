// Einfacher Hash-Router. Jede Ansicht liefert {title, node, actions?, back?}.
import { h, icon, haptic } from './ui.js';

const routes = {};
let current = null;

export const TABS = [
  { id: 'training', label: 'Training', icon: 'dumbbell' },
  { id: 'ernaehrung', label: 'Ernährung', icon: 'food' },
  { id: 'heute', label: 'Heute', icon: 'home', center: true },
  { id: 'fortschritt', label: 'Fortschritt', icon: 'chart' },
  { id: 'mehr', label: 'Mehr', icon: 'more' },
];

export function route(path, fn) { routes[path] = fn; }
/** Start-Protokoll (siehe index.html): merkt sich, wo die App gerade ist */
export const step = (s) => window.__boot?.step?.(s);

export function go(path) {
  if (location.hash.slice(1) === path) render();
  else location.hash = path;
}

function parse() {
  const raw = location.hash.slice(1) || 'heute';
  const [tab, ...rest] = raw.split('/');
  return { raw, tab, sub: rest.join('/') };
}

export function render(keepScroll = true) {
  const p = parse();
  renderTabs(p.tab); // zuerst: Tabs bleiben bedienbar, auch wenn eine Ansicht einen Fehler hat
  const wild = Object.keys(routes).find((k) => k.endsWith('/*') && p.raw.startsWith(k.slice(0, -1)));
  const fn = routes[p.raw] || (wild && routes[wild]) || routes[p.tab] || routes.heute;
  const top = document.getElementById('top');
  const view = document.getElementById('view');
  const same = current === p.raw;
  const y = window.scrollY;
  let out;
  step('view:' + p.raw);
  try { out = fn(p); } catch (e) { console.error(e); out = errorView(e, p); }
  step('draw:' + p.raw);
  top.replaceChildren(...[
    out.back ? h('button', { class: 'back', onclick: () => history.length > 1 ? history.back() : go(out.back) }, icon('back'), 'Zurück') : null,
    out.subtitle ? h('div', { class: 'grow' }, h('h1', null, out.title), h('div', { class: 'top-sub' }, out.subtitle)) : h('h1', null, out.title),
    out.actions ? h('div', { class: 'top-actions' }, out.actions) : null,
  ].filter(Boolean));
  top.className = out.back ? 'sub' : out.subtitle ? 'greet' : '';
  if (!same) view.style.animation = 'none', void view.offsetWidth, view.style.animation = '';
  view.replaceChildren(out.node);
  document.getElementById('fab')?.replaceChildren(...(out.fab ? [out.fab] : []));
  if (same && keepScroll) window.scrollTo(0, y); else window.scrollTo(0, 0);
  current = p.raw;
  step('idle');
}

/** Statt schwarzem Bildschirm: Fehler anzeigen, Tabs bleiben nutzbar, Backup erreichbar. */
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

function renderTabs(active) {
  const nav = document.getElementById('tabs');
  nav.replaceChildren(...TABS.map((t) => h('button', {
    class: (t.id === active ? 'on' : '') + (t.center ? ' center' : ''),
    onclick: () => { haptic(); if (t.id === active && location.hash.includes('/')) go(t.id); else go(t.id); },
  }, t.center ? h('span', { class: 'pill' }, icon(t.icon)) : icon(t.icon), t.label)));
}

window.addEventListener('hashchange', () => render(false));

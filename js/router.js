// Einfacher Hash-Router. Jede Ansicht liefert {title, node, actions?, back?}.
import { h, icon, haptic } from './ui.js';

const routes = {};
let current = null;

export const TABS = [
  { id: 'heute', label: 'Heute', icon: 'home' },
  { id: 'training', label: 'Training', icon: 'dumbbell' },
  { id: 'ernaehrung', label: 'Ernährung', icon: 'food' },
  { id: 'fortschritt', label: 'Fortschritt', icon: 'chart' },
  { id: 'mehr', label: 'Mehr', icon: 'more' },
];

export function route(path, fn) { routes[path] = fn; }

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
  const wild = Object.keys(routes).find((k) => k.endsWith('/*') && p.raw.startsWith(k.slice(0, -1)));
  const fn = routes[p.raw] || (wild && routes[wild]) || routes[p.tab] || routes.heute;
  const top = document.getElementById('top');
  const view = document.getElementById('view');
  const same = current === p.raw;
  const y = window.scrollY;
  const out = fn(p);
  top.replaceChildren(...[
    out.back ? h('button', { class: 'back', onclick: () => history.length > 1 ? history.back() : go(out.back) }, icon('back'), 'Zurück') : null,
    h('h1', null, out.title),
    out.actions ? h('div', { class: 'top-actions' }, out.actions) : null,
  ].filter(Boolean));
  top.className = out.back ? 'sub' : '';
  if (!same) view.style.animation = 'none', void view.offsetWidth, view.style.animation = '';
  view.replaceChildren(out.node);
  if (same && keepScroll) window.scrollTo(0, y); else window.scrollTo(0, 0);
  current = p.raw;
  renderTabs(p.tab);
}

function renderTabs(active) {
  const nav = document.getElementById('tabs');
  nav.replaceChildren(...TABS.map((t) => h('button', {
    class: t.id === active ? 'on' : '',
    onclick: () => { haptic(); if (t.id === active && location.hash.includes('/')) go(t.id); else go(t.id); },
  }, icon(t.icon), t.label)));
}

window.addEventListener('hashchange', () => render(false));

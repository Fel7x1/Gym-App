// Pausentimer (läuft über Zeitstempel, überlebt also auch App-Wechsel).
import { h, icon, haptic, beep, unlockAudio } from './ui.js';
import { setting, setSetting } from './db.js';

let tick = null;
let fired = false;

export function startRest(sec, label = 'Pause') {
  unlockAudio();
  setSetting('rest', { end: Date.now() + sec * 1000, total: sec, label });
  fired = false;
  run();
}
export function stopRest() {
  setSetting('rest', null);
  clearInterval(tick); tick = null;
  document.getElementById('timer').hidden = true;
}
function adjust(d) {
  const r = setting('rest', null);
  if (!r) return;
  r.end += d * 1000; r.total = Math.max(5, r.total + d);
  setSetting('rest', r);
  fired = false;
  draw();
}
function draw() {
  const r = setting('rest', null);
  const el = document.getElementById('timer');
  if (!r) { el.hidden = true; return; }
  const left = Math.round((r.end - Date.now()) / 1000);
  const doneAgo = -left;
  if (left <= 0 && !fired) { fired = true; haptic('heavy'); beep(3); }
  if (doneAgo > 30) { stopRest(); return; }
  const shown = Math.max(0, left);
  el.hidden = false;
  el.className = left <= 0 ? 'done' : '';
  el.replaceChildren(
    h('div', { class: 'prog', style: { width: Math.max(0, Math.min(100, (1 - left / r.total) * 100)) + '%' } }),
    h('div', { class: 'tt' }, left <= 0 ? 'Los!' : `${Math.floor(shown / 60)}:${String(shown % 60).padStart(2, '0')}`),
    h('div', { class: 'grow small', style: { opacity: .8 } }, left <= 0 ? 'Nächster Satz' : r.label),
    h('button', { class: 'icon-btn', onclick: () => { haptic(); adjust(-15); } }, h('span', { class: 'xs bold' }, '−15')),
    h('button', { class: 'icon-btn', onclick: () => { haptic(); adjust(15); } }, h('span', { class: 'xs bold' }, '+15')),
    h('button', { class: 'icon-btn', 'aria-label': 'Timer stoppen', onclick: () => { haptic(); stopRest(); } }, icon('x')),
  );
}
function run() {
  clearInterval(tick);
  draw();
  tick = setInterval(draw, 250);
}
export function resumeTimer() {
  if (setting('rest', null)) { fired = (setting('rest').end < Date.now()); run(); }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) resumeTimer(); });

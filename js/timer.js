// Pausentimer 2.0.0 (Entwurf „Pause“): Vollbild mit großem Ring nach dem Speichern eines Satzes,
// verkleinerbar zur schwebenden Kapsel. Läuft über Zeitstempel, überlebt also App-Wechsel.
// Grenzen von iOS: Ton nur, solange die App offen ist; Vibration nur bei einem Tipp.
import { h, icon, haptic, beep, unlockAudio, svgEl } from './ui.js';
import { setting, setSetting } from './db.js';

let tick = null;
let fired = false;
let ui = null; // Verweise auf die gerade gezeichneten Elemente
let wake = null;

const soundOn = () => setting('restSound', true);
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const clock = (ms) => {
  const t = Math.max(0, Math.floor(ms / 1000));
  const hh = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, ss = t % 60;
  return (hh ? hh + ':' + String(m).padStart(2, '0') : m) + ':' + String(ss).padStart(2, '0');
};

export function startRest(sec, label = 'Pause', ctx = null) {
  unlockAudio();
  setSetting('rest', { end: Date.now() + sec * 1000, total: sec, label, ctx, mini: !!setting('restMini', false) });
  fired = false;
  keepAwake();
  build();
  run();
}
export function stopRest() {
  setSetting('rest', null);
  clearInterval(tick); tick = null;
  ui = null;
  const el = document.getElementById('timer');
  el.hidden = true; el.className = ''; el.replaceChildren();
  document.body.style.overflow = '';
  wake?.release?.().catch(() => {}); wake = null;
}
function adjust(d) {
  const r = setting('rest', null);
  if (!r) return;
  const left = Math.max(0, r.end - Date.now());
  if (left <= 0) { r.end = Date.now() + d * 1000; r.total = d; } // „+30 s Pause“ nach Ende
  else { r.end += d * 1000; r.total = Math.max(5, r.total + d); }
  if (r.end < Date.now()) r.end = Date.now();
  setSetting('rest', r);
  fired = r.end <= Date.now();
  build();
  draw();
}
function setMini(on) {
  const r = setting('rest', null);
  if (!r) return;
  r.mini = on;
  setSetting('rest', r);
  setSetting('restMini', on); // nächste Pause startet so, wie Felix es zuletzt mochte
  build(); draw();
}
async function keepAwake() {
  try { if ('wakeLock' in navigator && !wake) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener?.('release', () => { wake = null; }); } } catch { /* nicht schlimm */ }
}

/** Ring als SVG; gibt Bogen zurück, damit er pro Tick nur aktualisiert wird */
function ring(size, r, stroke, track) {
  const c = 2 * Math.PI * r;
  const svg = svgEl('svg', { viewBox: `0 0 ${size} ${size}`, 'aria-hidden': 'true' });
  svg.append(svgEl('circle', { cx: size / 2, cy: size / 2, r, fill: 'none', stroke: track, 'stroke-width': stroke }));
  const arc = svgEl('circle', { class: 'arc', cx: size / 2, cy: size / 2, r, fill: 'none', stroke: 'var(--accent)', 'stroke-width': stroke, 'stroke-linecap': 'round', 'stroke-dasharray': c, 'stroke-dashoffset': 0 });
  svg.append(arc);
  return { svg, arc, c };
}

function build() {
  const r = setting('rest', null);
  const el = document.getElementById('timer');
  if (!r) { el.hidden = true; return; }
  el.hidden = false;
  const ctx = r.ctx || {};
  const nx = ctx.next;
  if (r.mini) {
    document.body.style.overflow = '';
    const rg = ring(48, 20, 5, 'rgba(255,255,255,.12)');
    const t = h('div', { class: 'm-t' });
    const sub = h('div', { class: 'm-s' });
    el.className = 'mini';
    el.replaceChildren(
      h('button', { class: 'row grow', style: { gap: '10px', textAlign: 'left', minWidth: 0 }, 'aria-label': 'Pause groß anzeigen', onclick: () => { haptic(); setMini(false); } },
        h('div', { class: 'm-ring' }, rg.svg), h('div', { class: 'grow' }, t, sub)),
      h('button', { class: 'glass', 'aria-label': '15 Sekunden mehr', onclick: () => { haptic(); adjust(15); } }, '+15'),
      h('button', { class: 'glass', 'aria-label': 'Pause überspringen', onclick: () => { haptic(); stopRest(); } }, icon('skip')));
    ui = { mode: 'mini', rg, t, sub, nx };
    return;
  }
  document.body.style.overflow = 'hidden';
  const rg = ring(300, 134, 18, '#1C1C1E');
  const lab = h('div', { class: 'p-lab' });
  const t = h('div', { class: 'p-time' });
  const of = h('div', { class: 'p-of' });
  const ctrl = h('div', { class: 'p-ctrl' });
  const go = h('div', { style: { width: '100%', display: 'flex', justifyContent: 'center' } });
  const elapsed = h('div');
  el.className = 'full';
  el.replaceChildren(
    h('div', { class: 'p-head' },
      h('button', { class: 'glass', 'aria-label': 'Verkleinern', onclick: () => { haptic(); setMini(true); } }, icon('chevDown')),
      h('div', { class: 'c' }, h('div', null, ctx.wname || 'Training'), ctx.wstart ? elapsed : null),
      h('button', { class: 'glass', 'aria-label': soundOn() ? 'Ton aus' : 'Ton an', onclick: () => { haptic(); setSetting('restSound', !soundOn()); build(); draw(); } }, icon(soundOn() ? 'speaker' : 'mute'))),
    ctx.saved ? h('div', { class: 'p-saved' }, icon('check'), ctx.saved) : null,
    h('div', { class: 'p-ring' }, rg.svg, h('div', { class: 'mid' }, lab, t, of)),
    ctrl,
    nx ? h('div', { class: 'p-next' },
      h('div', { class: 'cap' }, nx.newEx ? 'Als Nächstes · neue Übung' : 'Als Nächstes'),
      h('div', { class: 'nm' }, `${nx.name} · ${nx.set}`),
      h('div', { class: 'tg' }, [nx.target, nx.last].filter(Boolean).join(' · ')),
      nx.device ? h('div', { class: 'dv' }, icon('sliders'), h('span', null, h('span', { class: 'muted' }, 'Gerät: '), nx.device)) : null) : null,
    go);
  ui = { mode: 'full', rg, lab, t, of, ctrl, go, elapsed, ctx, nx, state: null };
}

function draw() {
  const r = setting('rest', null);
  if (!r) { stopRest(); return; }
  if (!ui) build();
  const left = Math.round((r.end - Date.now()) / 1000);
  const doneAgo = -left;
  if (left <= 0 && !fired) {
    fired = true;
    haptic('heavy');
    if (soundOn()) beep(3);
    if (ui.mode === 'full') { /* Ende-Ansicht wird unten gezeichnet */ }
  }
  // Nach dem Ende bleibt „Los!“ eine Weile stehen, dann verschwindet der Timer von selbst
  if (doneAgo > (ui.mode === 'full' ? 120 : 45)) { stopRest(); return; }
  const shown = Math.max(0, left);
  const frac = left <= 0 ? 1 : Math.max(0, Math.min(1, left / r.total));
  ui.rg.arc.setAttribute('stroke-dashoffset', String(ui.rg.c * (1 - frac)));
  const el = document.getElementById('timer');
  el.classList.toggle('done', left <= 0);
  if (ui.mode === 'mini') {
    ui.t.textContent = left <= 0 ? 'Los!' : mmss(shown);
    ui.sub.textContent = left <= 0 ? (ui.nx ? `${ui.nx.set} wartet` : 'Weiter geht’s') : `Pause${ui.nx ? ' · dann ' + ui.nx.set : ''}`;
    return;
  }
  if (ui.ctx.wstart) ui.elapsed.textContent = clock(Date.now() - ui.ctx.wstart);
  const state = left <= 0 ? 'end' : 'run';
  ui.lab.textContent = left <= 0 ? '' : 'Pause';
  ui.t.textContent = left <= 0 ? 'Los!' : mmss(shown);
  ui.of.textContent = left <= 0 ? (ui.nx ? `${ui.nx.set} wartet` : 'Pause vorbei') : `von ${mmss(r.total)}`;
  if (ui.state !== state) {
    ui.state = state;
    if (state === 'run') {
      ui.ctrl.replaceChildren(
        h('button', { class: 'glass', 'aria-label': '15 Sekunden weniger', onclick: () => { haptic(); adjust(-15); } }, '−15'),
        h('button', { class: 'glass pill', onclick: () => { haptic(); stopRest(); } }, icon('skip'), 'Überspringen'),
        h('button', { class: 'glass', 'aria-label': '15 Sekunden mehr', onclick: () => { haptic(); adjust(15); } }, '+15'));
      ui.go.replaceChildren();
    } else {
      ui.ctrl.replaceChildren(h('button', { class: 'glass pill', onclick: () => { haptic(); adjust(30); } }, '+30 s Pause'));
      ui.go.replaceChildren(h('button', { class: 'btn primary p-go', onclick: () => { haptic('success'); stopRest(); window.scrollTo({ top: 0, behavior: 'smooth' }); } },
        icon('play'), ui.nx ? `${ui.nx.set} starten` : 'Weiter'));
    }
  }
}
function run() {
  clearInterval(tick);
  draw();
  tick = setInterval(draw, 250);
}
export function resumeTimer() {
  const r = setting('rest', null);
  if (!r) return;
  fired = r.end < Date.now();
  build();
  run();
  if (r.end > Date.now()) keepAwake();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !setting('rest', null)) return;
  if (!tick) resumeTimer(); else { draw(); if (setting('rest', null)?.end > Date.now()) keepAwake(); }
});

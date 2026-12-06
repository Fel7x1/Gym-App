// Meditation & Dehnen: eigene Abläufe aus Schritten (Text + Dauer), Schritt-Timer.
import { h, icon, sheet, toast, haptic, confirmSheet, seg, empty, li, beep, unlockAudio, confetti } from '../ui.js';
import { all, get, put, del, day, updDay } from '../db.js';
import { todayStr, weekDates, num, fmt, uid } from '../util.js';
import { render } from '../router.js';

export const KINDS = { meditation: { label: 'Meditation', emoji: '🧘' }, stretch: { label: 'Dehnen', emoji: '🤸' } };
const routines = () => all('routines').sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name, 'de'));
const totalSec = (r) => r.steps.reduce((s, x) => s + (Number(x.sec) || 0), 0);
const mmss = (sec) => `${Math.floor(sec / 60)}:${String(Math.max(0, Math.round(sec % 60))).padStart(2, '0')}`;

export function mindView() {
  const list = routines();
  const week = weekDates();
  const sessions = week.flatMap((d) => day(d).mind || []);
  const minutes = sessions.reduce((s, x) => s + (x.min || 0), 0);
  return {
    title: 'Meditation & Dehnen', back: 'mehr',
    node: h('div', null,
      h('div', { class: 'grid2 mb' },
        h('div', { class: 'card tight center', style: { marginBottom: 0 } }, h('div', { class: 'mid' }, sessions.length), h('div', { class: 'xs muted' }, 'Einheiten diese Woche')),
        h('div', { class: 'card tight center', style: { marginBottom: 0 } }, h('div', { class: 'mid' }, fmt(minutes)), h('div', { class: 'xs muted' }, 'Minuten (Mo–So)'))),
      Object.entries(KINDS).map(([k, v]) => {
        const rs = list.filter((r) => r.kind === k);
        return h('div', null,
          h('div', { class: 'section-t' }, `${v.emoji} ${v.label}`),
          rs.length ? h('div', { class: 'list' }, rs.map((r) => h('div', { class: 'li' },
            h('button', { class: 'grow', style: { textAlign: 'left' }, onclick: () => editRoutine(r) },
              h('div', { class: 't' }, r.name), h('div', { class: 's' }, `${r.steps.length} Schritte · ${mmss(totalSec(r))} Min.`)),
            h('button', { class: 'btn sm primary', onclick: () => play(r) }, icon('play'), 'Start')))) : h('div', { class: 'small muted mb' }, `Noch keine ${v.label}-Abläufe.`),
          h('button', { class: 'btn block mb', onclick: () => editRoutine({ kind: k }) }, icon('plus'), `${v.label} anlegen`));
      }),
      h('p', { class: 'xs muted center' }, 'Baue deine Abläufe selbst: jeder Schritt hat einen Text (was du tust) und eine Dauer. Beim Start führt dich der Timer Schritt für Schritt durch.')),
  };
}

function editRoutine(existing) {
  const r = existing.id ? structuredClone(existing) : { name: '', kind: existing.kind || 'meditation', steps: [{ text: '', sec: 60 }] };
  const s = sheet(existing.id ? 'Ablauf bearbeiten' : 'Neuer Ablauf', () => h('div', null,
    h('label', { class: 'field' }, h('span', null, 'Name'), h('input', { value: r.name, placeholder: r.kind === 'stretch' ? 'z. B. Hüfte & Rücken abends' : 'z. B. Atemmeditation 10 Min.', oninput: (e) => (r.name = e.target.value) })),
    h('div', { class: 'field' }, h('span', null, 'Art'), seg(Object.entries(KINDS).map(([value, v]) => ({ value, label: v.label })), r.kind, (v) => { r.kind = v; })),
    h('div', { class: 'section-t' }, `Schritte · gesamt ${mmss(totalSec(r))} Min.`),
    r.steps.map((st, i) => h('div', { class: 'step-edit' },
      h('div', { class: 'row between mb' }, h('span', { class: 'small bold' }, `Schritt ${i + 1}`),
        h('div', { class: 'row', style: { gap: '4px' } },
          i > 0 ? h('button', { class: 'icon-btn', onclick: () => { r.steps.splice(i - 1, 0, r.steps.splice(i, 1)[0]); s.refresh(); } }, icon('up')) : null,
          h('button', { class: 'icon-btn', onclick: () => { r.steps.splice(i + 1, 0, { ...st }); s.refresh(); } }, icon('copy')),
          r.steps.length > 1 ? h('button', { class: 'icon-btn', onclick: () => { r.steps.splice(i, 1); s.refresh(); } }, icon('trash')) : null)),
      h('textarea', { placeholder: 'Was tust du? z. B. „Tief in den Bauch einatmen …“', oninput: (e) => (st.text = e.target.value) }, st.text),
      h('div', { class: 'row mt-s', style: { gap: '8px' } }, h('span', { class: 'small muted' }, 'Dauer (Sek.)'),
        h('input', { inputmode: 'numeric', value: st.sec, style: { maxWidth: '90px' }, oninput: (e) => (st.sec = num(e.target.value) || 0) }),
        [30, 60, 120].map((v) => h('button', { class: 'chip', onclick: () => { st.sec = v; s.refresh(); } }, v < 60 ? v + ' s' : v / 60 + ' Min.'))))),
    h('button', { class: 'btn block', onclick: () => { r.steps.push({ text: '', sec: r.steps.at(-1)?.sec || 60 }); s.refresh(); } }, icon('plus'), 'Schritt hinzufügen'),
    h('button', { class: 'btn primary block mt', onclick: () => {
      if (!r.name.trim()) return toast('Bitte einen Namen eingeben');
      r.steps = r.steps.filter((x) => x.text.trim() || x.sec);
      if (!r.steps.length) return toast('Mindestens ein Schritt');
      r.name = r.name.trim();
      put('routines', r); haptic('success'); s.close(); render();
    } }, 'Speichern'),
    existing.id ? h('button', { class: 'btn danger block mt', onclick: async () => {
      if (await confirmSheet(`„${r.name}“ löschen?`, { ok: 'Löschen', danger: true })) { del('routines', r.id); s.close(); render(); }
    } }, 'Löschen') : null));
}

/* ---------- Player ---------- */
function play(r) {
  unlockAudio();
  const st = { i: 0, left: Number(r.steps[0].sec) || 0, end: null, paused: false, started: Date.now(), done: false };
  let wake = null;
  try { navigator.wakeLock?.request('screen').then((w) => (wake = w)).catch(() => {}); } catch { /* */ }
  const startStep = () => { st.left = Number(r.steps[st.i].sec) || 0; st.end = Date.now() + st.left * 1000; };
  startStep();
  const tick = setInterval(() => {
    if (st.paused || st.done) return;
    st.left = Math.max(0, (st.end - Date.now()) / 1000);
    if (st.left <= 0) next(true);
    else upd();
  }, 250);
  const s = sheet(r.name, () => {
    const step = r.steps[st.i];
    const tot = totalSec(r);
    const doneSec = r.steps.slice(0, st.i).reduce((a, x) => a + (Number(x.sec) || 0), 0) + ((Number(step.sec) || 0) - st.left);
    return h('div', { class: 'player' },
      st.done ? h('div', null, h('div', { style: { fontSize: '48px' } }, KINDS[r.kind]?.emoji || '✨'), h('div', { class: 'step-t' }, 'Geschafft. Gut gemacht!'),
        h('button', { class: 'btn primary block mt', onclick: () => s.close() }, 'Fertig'))
        : h('div', null,
          h('div', { class: 'small muted' }, `Schritt ${st.i + 1} von ${r.steps.length}`),
          h('div', { class: 'step-t' }, step.text || '…'),
          h('div', { class: 'clock', id: 'pl-clock' }, mmss(Math.ceil(st.left))),
          h('div', { class: 'bar mb' }, h('i', { id: 'pl-bar', style: { width: (tot ? (doneSec / tot) * 100 : 0) + '%', background: 'var(--accent)' } })),
          r.steps[st.i + 1] ? h('div', { class: 'xs muted mb' }, 'Danach: ' + (r.steps[st.i + 1].text || '').slice(0, 80)) : h('div', { class: 'xs muted mb' }, 'Letzter Schritt'),
          h('div', { class: 'grid3' },
            h('button', { class: 'btn', disabled: st.i === 0, onclick: () => { st.i = Math.max(0, st.i - 1); startStep(); s.refresh(); } }, icon('left')),
            h('button', { class: 'btn primary', onclick: () => { st.paused = !st.paused; if (!st.paused) st.end = Date.now() + st.left * 1000; haptic(); s.refresh(); } }, st.paused ? 'Weiter' : 'Pause'),
            h('button', { class: 'btn', onclick: () => next(false) }, icon('right')))));
  }, { onClose: () => { clearInterval(tick); try { wake?.release(); } catch { /* */ } if (!st.done) finish(true); } });
  function upd() {
    const c = s.el.querySelector('#pl-clock');
    if (c) c.textContent = mmss(Math.ceil(st.left));
    const step = r.steps[st.i], tot = totalSec(r);
    const doneSec = r.steps.slice(0, st.i).reduce((a, x) => a + (Number(x.sec) || 0), 0) + ((Number(step.sec) || 0) - st.left);
    const b = s.el.querySelector('#pl-bar');
    if (b && tot) b.style.width = (doneSec / tot) * 100 + '%';
  }
  function next(auto) {
    if (auto) { beep(st.i === r.steps.length - 1 ? 3 : 1); haptic('success'); }
    if (st.i >= r.steps.length - 1) { finish(false); return; }
    st.i++; startStep(); s.refresh();
  }
  function finish(aborted) {
    if (st.done) return;
    st.done = true;
    const min = Math.round((Date.now() - st.started) / 60000);
    if (!aborted || min >= 1) {
      const date = todayStr();
      updDay(date, { mind: [...(day(date).mind || []), { id: uid(), rid: r.id, name: r.name, kind: r.kind, min: Math.max(1, min), at: Date.now() }] });
    }
    if (!aborted) { confetti(); s.refresh(); }
    render();
  }
}
export { get, empty, li };

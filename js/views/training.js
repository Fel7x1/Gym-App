// Tab „Training“: eigene Pläne, Training loggen, Pausentimer, Progression, PRs, Volumen, Deload.
import { h, icon, sheet, toast, haptic, confetti, confirmSheet, formSheet, field, chips, empty, li, unlockAudio, bar, stepper, seg, toggleRow, popMenu } from '../ui.js';
import { all, get, put, del, setting, setSetting } from '../db.js';
import { fmt, fmtMax, num, todayStr, addDays, relDay, fmtDate, uid, round, norm, weekDates, daysBetween } from '../util.js';
import { MUSCLES } from '../data/exercises.js';
import { allExercises, exById, e1rm, isWork, workouts, activeWorkout, exHistory, lastSession, bestE1RM, progression, warmupSets, weeklyVolume, nextPlanDay, deloadState, deloadActive, deloadSuggestion, isUni, setUni, normUni, setText, recordFor, exRecords, planMinutes, exDevice, setExDevice, deviceText, wantsWarmup, setWarmup } from '../core/training.js';
import { stretchSuggestion, openRoutine } from './mind.js';
import { volumeTargets } from '../core/settings.js';
import { startRest, stopRest } from '../timer.js';
import { lineChart } from '../charts.js';
import { render, go } from '../router.js';
import { badge } from './common.js';
import { offCard, openOff } from './offtime.js';

const refresh = () => render();
const DEFAULT_TARGET = { sets: 3, rmin: 8, rmax: 12, rir: 2, rest: 120 };
const fmtRest = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const plans = () => all('plans').sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

/* =================== Übersicht =================== */
export function trainingView() {
  const act = activeWorkout();
  if (act) return activeView(act);
  const next = nextPlanDay();
  const ps = plans();
  const recent = [...workouts()].reverse().slice(0, 12);
  return {
    title: 'Training',
    actions: [h('button', { class: 'icon-btn', 'aria-label': 'Mehr zum Training', 'aria-haspopup': 'menu', onclick: (e) => { haptic(); trainingMenu(e.currentTarget); } }, icon('more'))],
    node: h('div', null,
      offCard(),
      deloadCard(),
      ps.length ? h('div', { class: 'card accent' },
        h('div', { class: 'small muted' }, 'Als Nächstes'),
        h('div', { class: 'row between' }, h('div', { class: 'mid' }, next.name), deloadActive() ? badge('Deload') : null),
        h('div', { class: 'small muted mb' }, next.items.length ? `${next.items.length} Übungen${planMinutes(next) ? ' · ca. ' + planMinutes(next) + ' Min.' : ''} · ` + next.items.map((i) => exById(i.ex).name).join(', ') : 'Noch keine Übungen'),
        h('button', { class: 'btn primary block', onclick: () => startWorkout(next.id) }, icon('play'), 'Training starten'),
        ps.length > 1 ? h('div', { class: 'chips mt' }, ps.filter((p) => p.id !== next.id).map((p) => h('button', { class: 'chip', onclick: () => startWorkout(p.id) }, p.name))) : null)
        : h('div', { class: 'card accent' },
          h('div', { class: 'mid mb' }, 'Dein Plan, deine Regeln'),
          h('p', { class: 'small muted mb' }, 'Lege deine Trainingstage an (z. B. „Push A“), wähle Übungen, Sätze, Wiederholungsbereich, Ziel-RIR und Pause.'),
          h('button', { class: 'btn primary block', onclick: () => go('training/plaene') }, icon('plus'), 'Trainingstag anlegen')),
      h('div', { class: 'grid2 mb' },
        h('button', { class: 'btn', onclick: () => go('training/plaene') }, icon('list'), 'Pläne'),
        h('button', { class: 'btn', onclick: () => startWorkout(null) }, icon('plus'), 'Ohne Plan')),
      volumeCard(),
      h('div', { class: 'section-t' }, 'Verlauf'),
      recent.length ? h('div', { class: 'list' }, recent.map((w) => {
        const sets = w.ex.reduce((s, e) => s + e.sets.filter(isWork).length, 0);
        const prs = w.ex.reduce((s, e) => s + e.sets.filter((x) => x.pr).length, 0);
        return li({ icon: w.deload ? 'leaf' : 'dumbbell', title: w.name, sub: `${relDay(w.date)} · ${sets} Sätze · ${w.ex.length} Übungen${w.end && w.start ? ' · ' + Math.round((w.end - w.start) / 60000) + ' Min.' : ''}`, right: prs ? h('span', { class: 'badge g' }, icon('trophy'), String(prs)) : null, onclick: () => workoutDetail(w) });
      })) : empty('trend', 'Noch keine Trainings gespeichert.')),
  };
}

/** „…“ oben rechts: Dinge, die man selten braucht */
function trainingMenu(anchor) {
  popMenu(anchor, [
    { icon: 'listDots', label: 'Übungen', onclick: () => go('training/uebungen') },
    { icon: 'sliders', label: 'Volumen-Ziele', onclick: editVolumeTargets },
    null,
    { icon: 'thermo', label: 'Krank oder Pause', onclick: () => openOff() },
  ]);
}

/* =================== Deload =================== */
export function deloadCard() {
  const act = deloadActive();
  if (act) {
    return h('div', { class: 'card' },
      h('div', { class: 'row mb' }, h('span', { class: 'ico-badge', style: { color: '#66D4CF', background: '#66D4CF22' } }, icon('leaf')), h('div', { class: 'grow' }, h('div', { class: 'bold' }, 'Deload aktiv'), h('div', { class: 'small muted' }, `bis ${fmtDate(act.until)} · Sätze ca. halbiert, Gewicht −10 %`))),
      h('button', { class: 'btn sm', onclick: async () => {
        if (!await confirmSheet('Deload jetzt beenden?', { ok: 'Beenden' })) return;
        const st = deloadState(); st.history.push({ ...st.active, until: todayStr() }); st.active = null; setSetting('deload', st); refresh();
      } }, 'Beenden'));
  }
  const sug = deloadSuggestion();
  if (!sug) return null;
  return h('div', { class: 'card warn' },
    h('div', { class: 'row mb' }, h('span', { class: 'yellow' }, icon('compass')), h('div', { class: 'bold grow' }, 'Eine leichtere Woche könnte helfen')),
    h('div', { class: 'small mb' }, 'Mehrere Signale deuten auf Ermüdung hin:'),
    h('ul', { class: 'small', style: { margin: '0 0 10px', paddingLeft: '18px', color: '#c7c7cc' } }, sug.signals.map((s) => h('li', null, s))),
    h('div', { class: 'xs muted mb' }, 'Vorschlag: 5–7 Tage mit etwa halb so vielen Sätzen und ca. 10 % weniger Gewicht. Du entscheidest.'),
    h('div', { class: 'grid2' },
      h('button', { class: 'btn primary sm', onclick: () => {
        const st = deloadState(); st.active = { start: todayStr(), until: addDays(todayStr(), 6), reasons: sug.signals }; setSetting('deload', st); haptic('success'); toast('Deload gestartet'); refresh();
      } }, 'Deload starten'),
      h('button', { class: 'btn sm', onclick: () => { const st = deloadState(); st.snoozeUntil = addDays(todayStr(), 7); setSetting('deload', st); refresh(); } }, 'Nicht jetzt')));
}

/* =================== Wochenvolumen =================== */
function volumeCard() {
  const vol = weeklyVolume();
  const tg = volumeTargets();
  const keys = Object.keys(MUSCLES).filter((m) => vol[m] || tg[m][0] > 0);
  return h('div', { class: 'card' },
    h('div', { class: 'card-h' }, h('h3', null, 'Volumen diese Woche'), h('button', { class: 'plain-btn', onclick: editVolumeTargets }, 'Ziele')),
    h('div', { class: 'xs muted mb' }, 'Harte Sätze je Muskel · indirekt beteiligte zählen ½ · Feld = Zielbereich'),
    keys.map((m) => {
      const v = vol[m] || 0, [lo, hi] = tg[m];
      const max = Math.max(hi, v, 1) * 1.1;
      const color = v >= lo && v <= hi ? 'var(--accent)' : v > hi ? 'var(--yellow)' : '#0A84FF';
      return h('div', { class: 'vol' }, h('span', { class: 'ellipsis' }, MUSCLES[m]),
        h('div', { class: 'bar' }, h('div', { class: 'range', style: { left: (lo / max) * 100 + '%', width: ((hi - lo) / max) * 100 + '%' } }), h('i', { style: { width: (v / max) * 100 + '%', background: color, position: 'relative' } })),
        h('span', { class: 'num small', style: { textAlign: 'right' } }, fmtMax(v, 1)));
    }));
}
function editVolumeTargets() {
  const tg = volumeTargets();
  const vals = {};
  for (const m in MUSCLES) { vals[m + '_lo'] = tg[m][0]; vals[m + '_hi'] = tg[m][1]; }
  const s = sheet('Volumen-Ziele (Sätze/Woche)', () => h('div', null,
    Object.entries(MUSCLES).map(([m, l]) => h('div', { class: 'row', style: { marginBottom: '8px' } },
      h('span', { class: 'grow small' }, l),
      h('input', { inputmode: 'numeric', value: vals[m + '_lo'], style: { width: '72px', textAlign: 'center' }, oninput: (e) => (vals[m + '_lo'] = e.target.value) }),
      h('span', { class: 'muted' }, '–'),
      h('input', { inputmode: 'numeric', value: vals[m + '_hi'], style: { width: '72px', textAlign: 'center' }, oninput: (e) => (vals[m + '_hi'] = e.target.value) }))),
    h('button', { class: 'btn primary block mt', onclick: () => {
      const out = {};
      for (const m in MUSCLES) out[m] = [num(vals[m + '_lo']) ?? 0, num(vals[m + '_hi']) ?? 0];
      setSetting('volumeTargets', out); s.close(); refresh();
    } }, 'Speichern')));
}

/* =================== Training starten =================== */
export function startWorkout(dayId) {
  if (activeWorkout()) { go('training'); return; }
  unlockAudio();
  const day = dayId ? get('plans', dayId) : null;
  const deload = !!deloadActive();
  const w = { id: uid(), date: todayStr(), start: Date.now(), dayId: day?.id || null, name: day?.name || 'Freies Training', deload, ex: [] };
  for (const it of day?.items || []) w.ex.push(buildExercise(it.ex, { sets: it.sets, rmin: it.rmin, rmax: it.rmax, rir: it.rir, rest: it.rest }, deload, it.note));
  setSetting('activeWorkout', w);
  haptic('success');
  go('training');
}
function buildExercise(exId, target, deload, note) {
  const t = { ...DEFAULT_TARGET, ...target };
  const last = lastSession(exId);
  const prog = progression(exId, t);
  const ex = exById(exId);
  const n = deload ? Math.max(1, Math.ceil(t.sets / 2)) : t.sets;
  const sets = [];
  for (let i = 0; i < n; i++) {
    const prev = last?.sets[i] || last?.sets[last.sets.length - 1];
    let w = prog?.w ?? prev?.w ?? null;
    let r = prog?.type === 'up' ? t.rmin : (prev?.r ?? t.rmin);
    if (deload && w) w = round(w * 0.9, (ex.inc || 2.5) >= 2.5 ? 2.5 : 1);
    if (deload) r = Math.min(r, t.rmin);
    const set = { w, r, rir: null, wu: false, done: false };
    if (isUni(exId)) {
      const pl = prev?.L, pr = prev?.R;
      set.L = { w: deload || !pl ? w : (prog?.type === 'up' ? w : pl.w), r: pl && !deload && prog?.type !== 'up' ? pl.r : r };
      set.R = { w: deload || !pr ? w : (prog?.type === 'up' ? w : pr.w), r: pr && !deload && prog?.type !== 'up' ? pr.r : r };
    }
    sets.push(set);
  }
  // 2.0.0: Aufwärmsätze nur, wenn Felix sie für diese Übung eingeschaltet hat
  const firstW = sets[0]?.w;
  const wu = wantsWarmup(exId) && firstW ? warmupSets(firstW, ex.inc).map((x) => ({ w: x.w, r: x.r, rir: null, wu: true, done: false })) : [];
  return { ex: exId, target: t, sets: [...wu, ...sets], note: '', planNote: note || '', prog: prog?.text || null, progType: prog?.type || null };
}

function save(act) { setSetting('activeWorkout', act); }

/* =================== Aktives Training (2.0.0, Apple-Stil) =================== */
// Oben: Übung groß, Geräte-Einstellung, Satz-Tabelle (Satz | Letztes Mal | kg | Wdh. | RIR | ✓),
// darunter ±-Knöpfe, RIR, großer Speichern-Knopf. Unten alle Übungen – erledigte lassen sich jederzeit nachbearbeiten.
const nextOpen = (e) => e.sets.findIndex((s) => !s.done);
function focusIdx(act) {
  if (act.focus != null && act.ex[act.focus] && nextOpen(act.ex[act.focus]) >= 0) return act.focus;
  const i = act.ex.findIndex((e) => nextOpen(e) >= 0);
  return i >= 0 ? i : (act.focus != null && act.ex[act.focus] ? act.focus : act.ex.length - 1);
}
const kg = (v) => (v == null ? '–' : fmtMax(v, 2));
export const clockText = (ms) => {
  const t = Math.max(0, Math.floor(ms / 1000));
  const hh = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, ss = t % 60;
  return (hh ? hh + ':' + String(m).padStart(2, '0') : m) + ':' + String(ss).padStart(2, '0');
};
let clock = null;
function elapsedClock(act) {
  const el = h('small', null, clockText(Date.now() - act.start));
  clearInterval(clock);
  clock = setInterval(() => { if (!el.isConnected) { clearInterval(clock); clock = null; return; } el.textContent = clockText(Date.now() - act.start); }, 1000);
  return el;
}
const setLabel = (e, x) => (x.wu ? 'A' + (e.sets.filter((y) => y.wu).indexOf(x) + 1) : String(e.sets.filter((y) => !y.wu).indexOf(x) + 1));
const targetText = (t) => `Ziel ${t.sets} × ${t.rmin}–${t.rmax} Wdh.${t.rir != null ? ' · RIR ' + fmtMax(t.rir, 1) : ''} · Pause ${fmtRest(t.rest)}`;
/** „Letztes Mal“ für einen Satz: gleicher Arbeitssatz der letzten Einheit */
function lastFor(e, x, last) {
  if (x.wu || !last) return '–';
  const i = e.sets.filter((y) => !y.wu).indexOf(x);
  const ls = last.sets[i];
  return ls ? (ls.L && ls.R ? setText(ls, { unit: false, short: true }) : `${kg(ls.w)} × ${ls.r}`) : '–';
}
const focusOn = (act, i) => { haptic(); act.focus = i; save(act); refresh(); window.scrollTo(0, 0); };

function activeView(act) {
  const fi = focusIdx(act);
  const e = act.ex[fi];
  return {
    title: act.name,
    navTitle: h('div', null, act.name, elapsedClock(act)),
    fixedTitle: true, noTitle: true,
    actions: [h('button', { class: 'btn danger', onclick: () => finishWorkout(act) }, 'Beenden')],
    node: h('div', null,
      e ? focusView(act, e, fi) : h('div', { class: 'card' }, empty('dumbbell', 'Noch keine Übung. Füge eine hinzu.')),
      act.ex.length ? exerciseList(act, fi) : null,
      h('button', { class: 'btn block mb mt', onclick: () => pickExercise((id) => { act.ex.push(buildExercise(id, {}, act.deload)); act.focus = act.ex.length - 1; save(act); refresh(); }) }, icon('plus'), 'Übung hinzufügen'),
      h('button', { class: 'btn primary block mb', onclick: () => finishWorkout(act) }, icon('check'), 'Training beenden'),
      h('button', { class: 'btn ghost block', onclick: async () => {
        if (await confirmSheet('Training verwerfen? Die Sätze werden nicht gespeichert.', { ok: 'Verwerfen', danger: true })) { setSetting('activeWorkout', null); stopRest(); go('heute'); }
      } }, 'Verwerfen')),
  };
}

function focusView(act, e, idx) {
  const ex = exById(e.ex);
  const t = e.target;
  const last = lastSession(e.ex, act.id);
  const ni = nextOpen(e);
  const s = ni >= 0 ? e.sets[ni] : null;
  const work = e.sets.filter((x) => !x.wu);
  const uni = isUni(e.ex);
  if (s && s.rir === undefined) s.rir = null;
  if (s && !s.wu && s.rir == null && t.rir != null && !s._rirSet) { s.rir = Math.round(t.rir); s._rirSet = true; }
  const dev = exDevice(e.ex);
  const anyDone = e.sets.some((x) => x.done);
  const cap = act.deload ? ` · Deload` : '';
  // Werte der aktuellen Zeile live mitschreiben, wenn ±-Knöpfe gedrückt werden
  const cur = { w: null, r: null };
  const upd = () => { if (cur.w) cur.w.textContent = kg(s.w); if (cur.r) cur.r.textContent = s.r ?? '–'; };
  const rows = e.sets.map((x) => {
    const isCur = x === s;
    const box = (v, key) => { const el = h('span', { class: isCur ? 'bx' : '' }, v); if (isCur && key) cur[key] = el; return el; };
    return h('button', {
      class: 'sr' + (isCur ? ' cur' : '') + (!x.done && !isCur ? ' todo' : ''),
      'aria-label': `${x.wu ? 'Aufwärmsatz' : 'Satz'} ${setLabel(e, x)}${x.done ? ', erledigt, antippen zum Bearbeiten' : ''}`,
      onclick: () => { if (x.done) editDoneSet(act, e, x); },
    },
      h('span', { class: 'no' + (x.wu ? ' wu' : '') }, setLabel(e, x)),
      h('span', { class: 'last' }, lastFor(e, x, last)),
      box(x.L && x.R && x.done && x.L.w !== x.R.w ? `${kg(x.L.w)}/${kg(x.R.w)}` : kg(x.w), 'w'),
      box(x.L && x.R && x.done && x.L.r !== x.R.r ? `${x.L.r}/${x.R.r}` : (x.r ?? '–'), 'r'),
      box(x.wu ? '–' : x.rir != null ? (x.rir >= 4 ? '4+' : String(x.rir)) : '–'),
      h('span', { class: 'ck ' + (x.done ? 'on' : 'off') }, x.done ? icon('check') : null, x.pr ? null : null));
  });
  const nextI = (() => { for (let k = 1; k <= act.ex.length; k++) { const j = (idx + k) % act.ex.length; if (j !== idx && nextOpen(act.ex[j]) >= 0) return j; } return -1; })();
  return h('div', null,
    h('div', { class: 'ex-head' },
      h('div', { class: 'grow' },
        h('div', { class: 'lt-cap' }, `Übung ${idx + 1} von ${act.ex.length}${cap}`),
        h('h1', null, ex.name),
        h('div', { class: 'lt-sub' }, targetText(t))),
      h('button', { class: 'glass', 'aria-label': 'Optionen und Technik', onclick: () => exerciseMenu(act, e, idx) }, icon('more'))),
    dev ? h('button', { class: 'device-row', onclick: () => editDevice(e.ex, refresh) }, icon('sliders'), h('span', { class: 'grow' }, h('span', { class: 's' }, 'Gerät: '), deviceText(dev)), h('span', { class: 'chev' }, icon('chev')))
      : !anyDone ? h('button', { class: 'plain-btn', style: { fontSize: '15px', margin: '-6px 4px 8px' }, onclick: () => editDevice(e.ex, refresh) }, '+ Geräte-Einstellung (Sitz, Loch …)') : null,
    e.prog && s && !s.wu ? h('div', { class: 'hint ' + (e.progType === 'up' ? 'up' : ''), style: { margin: '0 0 12px' } }, icon(e.progType === 'up' ? 'trend' : 'target'), h('span', null, e.prog)) : null,
    e.planNote || e.note ? h('div', { class: 'xs muted mb row', style: { gap: '6px', padding: '0 4px' } }, icon('note'), [e.planNote, e.note].filter(Boolean).join(' · ')) : null,
    h('div', { class: 'stbl' },
      h('div', { class: 'sr hd' }, h('span', null, 'SATZ'), h('span', null, 'LETZTES MAL'), h('span', null, 'KG'), h('span', null, 'WDH.'), h('span', null, 'RIR'), h('span')),
      rows),
    s ? h('div', null,
      uni && !s.wu ? h('div', { class: 'mb' }, seg([{ value: false, label: 'Beide Seiten gleich' }, { value: true, label: 'Links / Rechts' }], !!e.lr, (v) => { e.lr = v; if (v) ensureLR(s); save(act); refresh(); })) : null,
      h('div', { class: 'stp-card' },
        stepRows(e, s, () => { save(act); upd(); }),
        s.wu ? null : h('div', { class: 'rir-seg' },
          h('div', { class: 'xs muted', style: { margin: '4px 0 6px' } }, 'RIR – Wiederholungen im Tank'),
          seg([0, 1, 2, 3, 4].map((v) => ({ value: v, label: v === 4 ? '4+' : String(v) })), s.rir == null ? null : Math.min(4, s.rir), (v) => { s.rir = v; save(act); refresh(); }))),
      h('button', { class: 'btn primary block save-set', onclick: () => saveSet(act, e, s) }, icon('check'), s.wu ? `Aufwärmsatz ${setLabel(e, s).slice(1)} speichern` : `Satz ${setLabel(e, s)} speichern`))
      : h('div', { class: 'hint up' }, icon('checkCircle'), h('span', null, 'Übung geschafft. Weiter mit der nächsten oder einen Satz anhängen.')),
    h('div', { class: 'row mt', style: { gap: '8px', flexWrap: 'wrap' } },
      h('button', { class: 'btn xs', onclick: () => { const p = work.at(-1); const ns = { w: p?.w ?? null, r: p?.r ?? t.rmin, rir: null, wu: false, done: false }; if (p?.L) { ns.L = { ...p.L }; ns.R = { ...p.R }; } e.sets.push(ns); save(act); refresh(); } }, '+ Satz'),
      e.sets.some((x) => !x.done) ? h('button', { class: 'btn xs', onclick: () => { const i = e.sets.map((x) => x.done).lastIndexOf(false); if (i >= 0) e.sets.splice(i, 1); save(act); refresh(); } }, '− Satz') : null,
      h('span', { class: 'grow' }),
      h('button', { class: 'btn xs', onclick: () => warmupSheet(act, e) }, icon('flame'), 'Aufwärmen')),
    nextI >= 0 ? h('button', { class: 'next-line', onclick: () => focusOn(act, nextI) }, h('span', null, 'Als Nächstes: ', h('b', null, exById(act.ex[nextI].ex).name)), icon('chev')) : null);
}

/** Zeilen „Gewicht“ und „Wiederholungen“ mit runden −/+ (bei L/R je Seite) */
function stepRows(e, s, onChange) {
  const ex = exById(e.ex);
  const inc = ex.inc || 2.5;
  const row = (label, sub, st) => h('div', { class: 'stp-row' }, h('div', { class: 'lab' }, label, sub ? h('small', null, sub) : null), st);
  const wSt = (obj, lab) => stepper({ value: obj.w, step: inc, min: 0, max: 1000, unit: 'kg', dec: 2, inline: true, label: lab + 'Gewicht', onChange: (v) => { obj.w = v; onChange(); } });
  const rSt = (obj, lab) => stepper({ value: obj.r, step: 1, min: 0, max: 100, unit: '', dec: 0, inline: true, label: lab + 'Wiederholungen', onChange: (v) => { obj.r = v; onChange(); } });
  if (isUni(e.ex) && e.lr && !s.wu) {
    ensureLR(s);
    return h('div', null,
      row('Links', 'Gewicht', wSt(s.L, 'Links ')), row('Links', 'Wiederholungen', rSt(s.L, 'Links ')),
      row('Rechts', 'Gewicht', wSt(s.R, 'Rechts ')), row('Rechts', 'Wiederholungen', rSt(s.R, 'Rechts ')));
  }
  const ps = isUni(e.ex) && !s.wu ? 'pro Seite · ' : '';
  return h('div', null, row('Gewicht', `${ps}Schritt ${fmtMax(inc, 2)} kg`, wSt(s, '')), row('Wiederholungen', s.wu ? 'Aufwärmen' : `Ziel ${e.target.rmin}–${e.target.rmax}`, rSt(s, '')));
}

/** Liste aller Übungen: erledigte bleiben antippbar und lassen sich nachträglich ändern */
function exerciseList(act, fi) {
  return h('div', null,
    h('div', { class: 'section-t' }, 'Übungen in diesem Training'),
    h('div', { class: 'list exlist' }, act.ex.map((e, i) => {
      const ex = exById(e.ex);
      const done = e.sets.filter((x) => x.done);
      const fin = nextOpen(e) < 0;
      const state = i === fi && !fin ? 'cur' : fin || done.length ? 'done' : 'open';
      const best = done.filter((x) => !x.wu).sort((a, b) => (b.w ?? 0) - (a.w ?? 0) || b.r - a.r)[0];
      return h('button', { class: 'li has-ico', onclick: () => (done.length && i !== fi ? exSheet(act, e, i) : focusOn(act, i)) },
        h('div', { class: 'ico ' + state, style: { borderRadius: '50%' } }, state === 'done' ? icon('check') : h('span', { style: { fontSize: '14px', fontWeight: 700 } }, String(i + 1))),
        h('div', { class: 'grow' },
          h('div', { class: 't' }, ex.name, isUni(e.ex) ? h('span', { class: 'badge', style: { marginLeft: '6px' } }, 'L/R') : null),
          h('div', { class: 's' }, `${done.filter((x) => !x.wu).length}/${e.sets.filter((x) => !x.wu).length} Sätze${best ? ' · bester ' + setText(best) : ''}${i === fi && !fin ? ' · jetzt' : ''}`)),
        h('span', { class: 'chev' }, icon(done.length && i !== fi ? 'edit' : 'chev')));
    })));
}

/** Übung, die schon (teilweise) erledigt ist: Sätze ansehen und ändern, ohne die aktuelle Übung zu verlassen */
function exSheet(act, e, idx) {
  const ex = exById(e.ex);
  const sh = sheet(ex.name, () => {
    const done = e.sets.filter((x) => x.done);
    return h('div', null,
      h('div', { class: 'small muted mb' }, 'Antippen zum Ändern. Du bleibst bei deiner aktuellen Übung.'),
      h('div', { class: 'card', style: { padding: '4px 16px' } }, done.map((x) => h('button', { class: 'done-set', onclick: () => editDoneSet(act, e, x, () => sh.refresh()) },
        h('span', { class: 'ds-no' + (x.wu ? ' wu' : '') }, setLabel(e, x)),
        h('span', { class: 'grow bold' }, setText(x)),
        x.pr ? h('span', { class: 'acc' }, icon('trophy')) : null,
        x.rir != null && !x.wu ? h('span', { class: 'xs muted' }, 'RIR ' + fmtMax(x.rir, 1)) : null,
        h('span', { class: 'chev' }, icon('edit'))))),
      h('button', { class: 'btn block mb', onclick: () => {
        const p = e.sets.filter((x) => x.done && !x.wu).at(-1) || e.sets.at(-1);
        const ns = { w: p?.w ?? null, r: p?.r ?? e.target.rmin, rir: p?.rir ?? null, wu: false, done: true };
        if (p?.L) { ns.L = { ...p.L }; ns.R = { ...p.R }; }
        const lastDone = e.sets.map((x) => x.done).lastIndexOf(true);
        e.sets.splice(lastDone + 1, 0, ns); save(act); refresh(); sh.refresh();
        editDoneSet(act, e, ns, () => sh.refresh());
      } }, icon('plus'), 'Satz nachtragen'),
      nextOpen(e) >= 0 ? h('button', { class: 'btn block mb', onclick: () => { sh.close(); focusOn(act, idx); } }, 'Zu dieser Übung wechseln') : null,
      h('button', { class: 'btn ghost block', onclick: () => { sh.close(); exerciseMenu(act, e, idx); } }, 'Weitere Optionen'));
  });
}

/** Geräte-Einstellung (Sitzhöhe, Lehne, Loch/Stift, Notiz) – wird über dem ersten Satz gezeigt */
export function editDevice(exId, after) {
  const d = exDevice(exId) || {};
  formSheet(`Gerät · ${exById(exId).name}`, [
    { key: 'seat', label: 'Sitzhöhe', value: d.seat || '', placeholder: 'z. B. 4' },
    { key: 'back', label: 'Lehne', value: d.back || '', placeholder: 'z. B. 2' },
    { key: 'pin', label: 'Loch / Stift / Ablage', value: d.pin || '', placeholder: 'z. B. 9' },
    { key: 'note', label: 'Sonstiges', value: d.note || '', placeholder: 'z. B. Bank flach, Griff eng' },
  ], (v) => { setExDevice(exId, v); toast('Gerät gespeichert'); after?.(); });
}

/** Werte für L/R vorbereiten (Standard: beide Seiten gleich) */
function ensureLR(s) {
  if (!s.L) s.L = { w: s.w, r: s.r };
  if (!s.R) s.R = { w: s.w, r: s.r };
}

/** Steppers für Gewicht und Wiederholungen eines Satzes (auch zum Bearbeiten erledigter Sätze) */
function setEditor(e, s, onChange = () => {}) {
  const ex = exById(e.ex);
  const inc = ex.inc || 2.5;
  const uni = isUni(e.ex);
  const split = uni && e.lr;
  const wSt = (obj, label, small) => stepper({ value: obj.w, step: inc, min: 0, max: 1000, unit: 'kg', dec: 2, small, label: label + ' Gewicht', sub: small ? null : `Schritt ${fmtMax(inc, 2)} kg`, onChange: (v) => { obj.w = v; onChange(); } });
  const rSt = (obj, label, small) => stepper({ value: obj.r, step: 1, min: 0, max: 100, unit: 'Wdh.', dec: 0, small, label: label + ' Wiederholungen', onChange: (v) => { obj.r = v; onChange(); } });
  if (split) {
    ensureLR(s);
    return h('div', { class: 'lr-grid' },
      ['L', 'R'].map((side) => h('div', { class: 'lr-col' },
        h('div', { class: 'lr-h' }, side === 'L' ? 'Links' : 'Rechts'),
        wSt(s[side], side === 'L' ? 'Links' : 'Rechts', true),
        rSt(s[side], side === 'L' ? 'Links' : 'Rechts', true))));
  }
  return h('div', { class: 'col', style: { gap: '10px' } }, wSt(s, uni ? 'Pro Seite' : '', false), rSt(s, uni ? 'Pro Seite' : '', false));
}
function rirChips(e, s, onChange) {
  const opts = [0, 1, 2, 3, 4];
  return h('div', null,
    h('div', { class: 'xs muted', style: { margin: '14px 0 6px' } }, 'RIR (Wdh. im Tank)'),
    h('div', { class: 'rir-grid' }, opts.map((v) => h('button', {
      class: 'rir' + (s.rir === v || (v === 4 && s.rir >= 4) ? ' on' : ''), 'aria-label': `RIR ${v === 4 ? '4 oder mehr' : v}`,
      onclick: () => { haptic(); s.rir = s.rir === v ? null : v; onChange(); },
    }, v === 4 ? '4+' : String(v)))));
}

function saveSet(act, e, s) {
  unlockAudio();
  if (s.r == null) s.r = e.target.rmin;
  if (isUni(e.ex) && !s.wu) {
    if (!e.lr) { s.L = { w: s.w, r: s.r }; s.R = { w: s.w, r: s.r }; }
    else { ensureLR(s); }
    normUni(s);
  }
  if (s.w == null && !s.wu) s.w = 0;
  s.done = true;
  delete s._rirSet;
  haptic('success');
  if (!s.wu && s.r) {
    const others = act.ex.filter((x) => x.ex === e.ex).flatMap((x) => x.sets.filter((y) => y.done && !y.wu && y !== s));
    const rec = recordFor(e.ex, s, act.id, others);
    if (rec) { s.pr = true; confetti(); toast(`Rekord! ${exById(e.ex).name}: ${rec.text.split(': ')[1]}`, 3500); }
  }
  // nächsten Arbeitssatz mit dem gerade benutzten Gewicht vorbelegen
  const nx = e.sets.find((x) => !x.done && !x.wu);
  if (nx && !s.wu) {
    nx.w = s.w;
    if (s.L && nx) { nx.L = { w: s.L.w, r: nx.L?.r ?? nx.r ?? s.L.r }; nx.R = { w: s.R.w, r: nx.R?.r ?? nx.r ?? s.R.r }; }
  }
  const isLast = e.sets.every((x) => x.done);
  if (isLast) { act.focus = null; act.focus = focusIdx(act); }
  save(act); refresh();
  // Pause mit Vorschau auf den nächsten Satz
  const ne = act.ex[focusIdx(act)];
  const nsI = ne ? nextOpen(ne) : -1;
  const ns = nsI >= 0 ? ne.sets[nsI] : null;
  const saved = `${s.wu ? 'Aufwärmsatz' : 'Satz ' + setLabel(e, s)} gespeichert · ${setText(s)}`;
  if (!ns) { toast('Alle Sätze geschafft – tippe auf „Beenden“', 3500); return; }
  const lastNe = lastSession(ne.ex, act.id);
  const ctx = {
    saved, wname: act.name, wstart: act.start,
    next: {
      name: exById(ne.ex).name, set: ns.wu ? 'Aufwärmsatz' : 'Satz ' + setLabel(ne, ns), newEx: ne !== e,
      target: `Ziel ${ns.w != null ? kg(ns.w) + ' kg × ' : ''}${ns.r ?? ne.target.rmin}${!ns.wu && ne.target.rir != null ? ' · RIR ' + fmtMax(ne.target.rir, 1) : ''}`,
      last: !ns.wu && lastFor(ne, ns, lastNe) !== '–' ? 'zuletzt ' + lastFor(ne, ns, lastNe) : '',
      device: deviceText(exDevice(ne.ex)),
    },
  };
  startRest(s.wu ? 60 : isLast ? Math.min(e.target.rest, 120) : e.target.rest, ns.wu ? 'Aufwärmen' : 'Pause', ctx);
}

function editDoneSet(act, e, s, after) {
  const copy = structuredClone(s);
  const refresh = () => { render(); after?.(); };
  const sh = sheet(s.wu ? 'Aufwärmsatz' : 'Satz bearbeiten', () => h('div', null,
    isUni(e.ex) && !s.wu ? h('div', { class: 'mb' }, seg([{ value: false, label: 'Beide gleich' }, { value: true, label: 'Links / Rechts' }], !!e.lr, (v) => { e.lr = v; ensureLR(copy); sh.refresh(); })) : null,
    setEditor(e, copy),
    s.wu ? null : rirChips(e, copy, () => sh.refresh()),
    h('button', { class: 'btn primary block mt', onclick: () => {
      if (isUni(e.ex) && !copy.wu) { if (!e.lr) { copy.L = { w: copy.w, r: copy.r }; copy.R = { w: copy.w, r: copy.r }; } normUni(copy); }
      Object.assign(s, copy); save(act); sh.close(); refresh();
    } }, 'Speichern'),
    h('button', { class: 'btn block mt-s', onclick: () => { s.done = false; s.pr = false; save(act); sh.close(); refresh(); } }, icon('refresh'), 'Wieder offen'),
    h('button', { class: 'btn danger block mt-s', onclick: () => { e.sets.splice(e.sets.indexOf(s), 1); save(act); sh.close(); refresh(); } }, icon('trash'), 'Satz löschen')));
}

function exerciseMenu(act, e, idx) {
  const ex = exById(e.ex);
  const s = sheet(ex.name, () => h('div', null,
    ex.note ? h('div', { class: 'card' }, h('div', { class: 'small bold mb' }, 'Technik'), h('p', { class: 'small', style: { color: '#c7c7cc' } }, ex.note)) : null,
    h('div', { class: 'card tight' }, toggleRow('Einseitig (Links/Rechts pro Satz)', isUni(e.ex), (on) => {
      setUni(e.ex, on);
      for (const x of e.sets.filter((y) => !y.done)) { if (on) ensureLR(x); else { delete x.L; delete x.R; } }
      save(act); s.refresh(); refresh();
    }, 'Für einarmige/einbeinige Übungen. Standard: beide Seiten gleich, bei Bedarf getrennt.')),
    h('div', { class: 'card tight' }, toggleRow('Aufwärmsätze vorschlagen', wantsWarmup(e.ex), (on) => {
      setWarmup(e.ex, on);
      const anyDone = e.sets.some((x) => x.done);
      if (on && !anyDone && !e.sets.some((x) => x.wu)) {
        const w = e.sets.find((x) => !x.wu)?.w;
        const ws = warmupSets(w, ex.inc);
        if (ws.length) e.sets = [...ws.map((x) => ({ w: x.w, r: x.r, rir: null, wu: true, done: false })), ...e.sets];
        else toast('Erst ein Arbeitsgewicht eintragen – dann rechnet die App die Aufwärmsätze aus', 3500);
      }
      if (!on) e.sets = e.sets.filter((x) => !(x.wu && !x.done));
      save(act); s.refresh(); refresh();
    }, 'Gilt ab jetzt für diese Übung: leichte Sätze vor dem ersten Arbeitssatz (z. B. 40 %, 60 %, 75 %, 85 %).')),
    h('div', { class: 'list' },
      li({ icon: 'sliders', title: 'Geräte-Einstellung', sub: deviceText(exDevice(e.ex)) || 'Sitzhöhe, Lehne, Loch …', onclick: () => { s.close(); editDevice(e.ex, refresh); } }),
      li({ icon: 'target', title: 'Ziel ändern', sub: `${e.target.sets} × ${e.target.rmin}–${e.target.rmax} · RIR ${e.target.rir} · ${fmtRest(e.target.rest)}`, onclick: () => { s.close(); editTarget(e.target, () => { save(act); refresh(); }); } }),
      li({ icon: 'note', title: 'Notiz', sub: e.note || 'z. B. Sitzposition, Griff', onclick: () => { s.close(); formSheet('Notiz', [{ key: 'n', label: 'Notiz', type: 'textarea', value: e.note }], (v) => { e.note = v.n; save(act); refresh(); }); } }),
      li({ icon: 'trend', title: 'Verlauf & Rekorde', onclick: () => { s.close(); exerciseDetail(e.ex); } }),
      idx > 0 ? li({ icon: 'up', title: 'Nach oben', onclick: () => { act.ex.splice(idx - 1, 0, act.ex.splice(idx, 1)[0]); act.focus = idx - 1; save(act); s.close(); refresh(); } }) : null,
      idx < act.ex.length - 1 ? li({ icon: 'down', title: 'Nach unten', onclick: () => { act.ex.splice(idx + 1, 0, act.ex.splice(idx, 1)[0]); act.focus = idx + 1; save(act); s.close(); refresh(); } }) : null,
      li({ icon: 'swap', title: 'Übung tauschen', onclick: () => { s.close(); pickExercise((id) => { act.ex[idx] = buildExercise(id, e.target, act.deload); save(act); refresh(); }); } }),
      li({ icon: 'trash', title: 'Aus diesem Training entfernen', onclick: () => { act.ex.splice(idx, 1); act.focus = null; save(act); s.close(); refresh(); } }))));
}

function warmupSheet(act, e) {
  const ex = exById(e.ex);
  const work = e.sets.find((s) => !s.wu)?.w || '';
  const st = { w: work };
  const s = sheet('Aufwärm-Rechner', () => {
    const sets = warmupSets(num(st.w), ex.inc);
    return h('div', null,
      h('label', { class: 'field' }, h('span', null, 'Arbeitsgewicht (kg)'), h('input', { inputmode: 'decimal', value: st.w, oninput: (ev) => { st.w = ev.target.value; draw(); } })),
      h('div', { id: 'wu-list' }, list(sets)),
      h('button', { class: 'btn primary block mt', onclick: () => {
        const ws = warmupSets(num(st.w), ex.inc);
        if (!ws.length) return;
        e.sets = [...ws.map((x) => ({ w: x.w, r: x.r, rir: null, wu: true, done: false })), ...e.sets.filter((x) => !x.wu)];
        save(act); s.close(); refresh();
      } }, 'Als Aufwärmsätze einfügen'));
  });
  function list(sets) {
    return sets.length ? h('div', { class: 'card' }, sets.map((x, i) => h('div', { class: 'kv' }, h('span', null, `Satz ${i + 1}`), h('span', { class: 'v' }, `${fmtMax(x.w, 2)} kg × ${x.r}`))),
      h('div', { class: 'xs muted mt-s' }, 'Kurze Pausen (30–60 s), nicht ermüden.')) : h('div', { class: 'small muted' }, 'Gewicht eingeben.');
  }
  function draw() { s.el.querySelector('#wu-list').replaceChildren(list(warmupSets(num(st.w), ex.inc))); }
}

function finishWorkout(act) {
  const done = act.ex.reduce((s, e) => s + e.sets.filter((x) => x.done).length, 0);
  if (!done) { toast('Noch kein Satz abgehakt'); return; }
  const vals = { energy: 3, joints: 4, soreness: 3, motivation: 3, note: '' };
  formSheet('Kurzer Check', [
    { key: 'energy', label: 'Energie', type: 'scale', hint: '1 = leer, 5 = top' },
    { key: 'joints', label: 'Gelenke', type: 'scale', hint: '1 = Schmerzen, 5 = alles gut' },
    { key: 'soreness', label: 'Muskelkater (vom letzten Training)', type: 'scale', hint: '1 = stark, 5 = keiner' },
    { key: 'motivation', label: 'Motivation', type: 'scale', hint: '1 = keine, 5 = hoch' },
    { key: 'note', label: 'Notiz (optional)', type: 'textarea' },
  ].map((f) => ({ ...f, value: vals[f.key] })), (v) => {
    const w = structuredClone(act);
    w.end = Date.now();
    w.check = { energy: v.energy, joints: v.joints, soreness: v.soreness, motivation: v.motivation };
    w.note = v.note;
    w.ex = w.ex.map((e) => ({ ex: e.ex, target: e.target, note: e.note, sets: e.sets.filter((s) => s.done).map(({ _rirSet, ...x }) => x) })).filter((e) => e.sets.length);
    put('workouts', w);
    setSetting('activeWorkout', null);
    stopRest();
    haptic('success');
    go('heute');
    setTimeout(() => workoutSummary(w, { fresh: true }), 380);
  }, { saveLabel: 'Training speichern' });
}

/* =================== Zusammenfassung nach dem Training =================== */
function wStats(w) {
  const sets = w.ex.flatMap((e) => e.sets.filter(isWork));
  return {
    sets: sets.length,
    vol: Math.round(sets.reduce((a, x) => a + (x.L && x.R ? (x.L.w * x.L.r + x.R.w * x.R.r) / 2 : x.w * x.r), 0)),
    reps: sets.reduce((a, x) => a + x.r, 0),
    prs: w.ex.reduce((a, e) => a + e.sets.filter((x) => x.pr).length, 0),
    min: w.end && w.start ? Math.round((w.end - w.start) / 60000) : null,
  };
}
/** Letztes Training desselben Tages (gleicher Plan oder Name) vor diesem */
function previousSame(w) {
  const list = workouts().filter((x) => x.id !== w.id && (w.dayId ? x.dayId === w.dayId : x.name === w.name) && (x.date < w.date || (x.date === w.date && (x.start || 0) < (w.start || 0))));
  return list[list.length - 1] || null;
}
export function workoutSummary(w, { fresh = false } = {}) {
  const st = wStats(w);
  const prev = previousSame(w);
  const pv = prev ? wStats(prev) : null;
  const pct = (a, b) => (b ? Math.round(((a - b) / b) * 100) : null);
  const dVol = pv ? pct(st.vol, pv.vol) : null;
  const tile = (label, val, unit, sub) => h('div', { class: 'tile' }, h('div', { class: 'lbl' }, label), h('div', { class: 'val' }, val, unit ? h('small', null, unit) : null), sub ? h('div', { class: 'xs muted' }, sub) : null);
  const stretch = (() => { try { return stretchSuggestion(w); } catch { return null; } })();
  const s = sheet(fresh ? 'Zusammenfassung' : w.name, () => h('div', null,
    fresh ? h('div', { class: 'sum-hero' }, h('div', { class: 'done-ico' }, icon('checkCircle')), h('h2', null, `${w.name} geschafft`),
      h('div', { class: 'small muted' }, fmtDate(w.date, { weekday: 'long', day: 'numeric', month: 'long' }) + (w.deload ? ' · Deload' : '')))
      : h('div', { class: 'small muted mb' }, `${fmtDate(w.date, { weekday: 'long', day: 'numeric', month: 'long' })}${w.deload ? ' · Deload' : ''}`),
    h('div', { class: 'sum-grid' },
      tile('Dauer', st.min != null ? fmt(st.min) : '–', 'Min.'),
      tile('Arbeitssätze', fmt(st.sets), null, pv ? `letztes Mal ${fmt(pv.sets)}` : null),
      tile('Volumen', fmt(st.vol), 'kg', dVol != null ? `${dVol > 0 ? '+' : dVol < 0 ? '−' : '±'}${Math.abs(dVol)} % zum letzten ${w.name}` : 'Gewicht × Wdh.'),
      tile('Rekorde', fmt(st.prs), null, st.prs ? 'neue Bestleistungen' : 'diesmal keine')),
    h('div', { class: 'section-t', style: { marginTop: '6px' } }, 'Übungen'),
    w.ex.map((e) => {
      const ws = e.sets.filter(isWork);
      const best = [...ws].sort((a, b) => e1rm(b.w, b.r) - e1rm(a.w, a.r))[0];
      const lastE = prev?.ex.find((x) => x.ex === e.ex);
      const lastBest = lastE ? [...lastE.sets.filter(isWork)].sort((a, b) => e1rm(b.w, b.r) - e1rm(a.w, a.r))[0] : null;
      const better = best && lastBest ? Math.sign(e1rm(best.w, best.r) - e1rm(lastBest.w, lastBest.r)) : null;
      return h('div', { class: 'card', style: { padding: '12px 16px' } },
        h('div', { class: 'row between' }, h('div', { class: 'bold ellipsis' }, exById(e.ex).name),
          better != null ? h('span', { class: 'badge ' + (better > 0 ? 'g' : better < 0 ? 'y' : '') }, better > 0 ? 'stärker' : better < 0 ? 'schwächer' : 'gleich') : null),
        h('div', { class: 'small muted', style: { marginTop: '4px' } }, e.sets.map((x) => (x.wu ? 'A ' : '') + setText(x, { short: true }) + (x.pr ? ' 🏆' : '')).join('  ·  ')),
        lastBest ? h('div', { class: 'xs dim', style: { marginTop: '3px' } }, `Bester Satz ${best ? setText(best) : '–'} · letztes Mal ${setText(lastBest)}`) : null,
        e.note ? h('div', { class: 'xs muted mt-s' }, e.note) : null);
    }),
    w.check ? h('div', { class: 'card' }, h('div', { class: 'bold mb' }, 'Dein Check'),
      h('div', { class: 'small' }, `Energie ${w.check.energy}/5 · Gelenke ${w.check.joints}/5 · Muskelkater ${w.check.soreness}/5 · Motivation ${w.check.motivation}/5`),
      w.note ? h('div', { class: 'small muted mt-s' }, w.note) : null) : null,
    fresh && stretch ? h('div', { class: 'card', style: { background: 'rgba(0,169,159,.16)' } },
      h('div', { class: 'row' }, h('span', { class: 'ico-badge', style: { background: 'var(--teal)', color: '#fff' } }, icon('leaf')),
        h('div', { class: 'grow' }, h('div', { class: 'bold' }, stretch.name), h('div', { class: 'small muted' }, `Passend zu deinem Training · ca. ${fmt(stretch.min)} Min., mit Stimme`))),
      h('button', { class: 'btn primary block mt', style: { background: 'var(--teal)', color: '#fff' }, onclick: () => { s.close(); openRoutine(stretch.id); } }, icon('play'), 'Jetzt dehnen')) : null,
    fresh ? h('button', { class: 'btn primary block mt', onclick: () => s.close() }, 'Fertig')
      : h('button', { class: 'btn danger block', onclick: async () => { if (await confirmSheet('Dieses Training löschen?', { ok: 'Löschen', danger: true })) { del('workouts', w.id); s.close(); refresh(); } } }, icon('trash'), 'Löschen')));
  if (fresh && st.prs) setTimeout(() => confetti(), 250);
  return s;
}

/* =================== Verlauf =================== */
function workoutDetail(w) { return workoutSummary(w); }

/* =================== Pläne =================== */
export function plansView() {
  const ps = plans();
  return {
    title: 'Trainingstage', back: 'training',
    node: h('div', null,
      h('p', { class: 'small muted mb' }, 'Die Reihenfolge bestimmt, welcher Tag als Nächstes vorgeschlagen wird.'),
      ps.length ? h('div', { class: 'list' }, ps.map((p, i) => h('div', { class: 'li' },
        h('button', { class: 'grow', style: { textAlign: 'left' }, onclick: () => go('training/plan/' + p.id) },
          h('div', { class: 't' }, p.name), h('div', { class: 's' }, `${p.items.length} Übungen · ${p.items.reduce((s, x) => s + (x.sets || 0), 0)} Sätze`)),
        i > 0 ? h('button', { class: 'icon-btn', onclick: () => { swapOrder(ps, i, i - 1); } }, icon('up')) : null,
        h('button', { class: 'icon-btn', onclick: () => go('training/plan/' + p.id) }, icon('edit'))))) : empty('cal', 'Noch keine Trainingstage.'),
      h('button', { class: 'btn primary block', onclick: () => formSheet('Neuer Trainingstag', [{ key: 'name', label: 'Name', placeholder: 'z. B. Push A' }], (v) => {
        if (!v.name.trim()) return false;
        const p = put('plans', { name: v.name.trim(), order: ps.length, items: [] });
        setTimeout(() => go('training/plan/' + p.id), 250);
      }) }, icon('plus'), 'Trainingstag anlegen')),
  };
}
function swapOrder(ps, a, b) {
  ps.forEach((p, i) => (p.order = i));
  [ps[a].order, ps[b].order] = [ps[b].order, ps[a].order];
  put('plans', ps[a]); put('plans', ps[b]); haptic(); refresh();
}

export function planEditView(p) {
  const id = p.sub.split('/')[1];
  const plan = get('plans', id);
  if (!plan) return { title: 'Nicht gefunden', back: 'training/plaene', node: empty('info', 'Dieser Trainingstag existiert nicht mehr.') };
  const savePlan = () => { put('plans', plan); refresh(); };
  return {
    title: plan.name, back: 'training/plaene',
    actions: [h('button', { class: 'icon-btn', onclick: () => formSheet('Umbenennen', [{ key: 'name', label: 'Name', value: plan.name }], (v) => { plan.name = v.name.trim() || plan.name; savePlan(); }) }, icon('edit'))],
    node: h('div', null,
      plan.items.length ? h('div', { class: 'list' }, plan.items.map((it, i) => h('div', { class: 'li' },
        h('button', { class: 'grow', style: { textAlign: 'left' }, onclick: () => editTarget(it, savePlan, true) },
          h('div', { class: 't' }, exById(it.ex).name, isUni(it.ex) ? h('span', { class: 'badge', style: { marginLeft: '6px' } }, 'L/R') : null),
          h('div', { class: 's' }, `${it.sets} × ${it.rmin}–${it.rmax} · RIR ${it.rir} · Pause ${fmtRest(it.rest)}${it.note ? ' · ' + it.note : ''}`)),
        i > 0 ? h('button', { class: 'icon-btn', onclick: () => { plan.items.splice(i - 1, 0, plan.items.splice(i, 1)[0]); savePlan(); } }, icon('up')) : null,
        h('button', { class: 'icon-btn', onclick: () => { plan.items.splice(i, 1); savePlan(); } }, icon('x'))))) : empty('dumbbell', 'Füge Übungen hinzu.'),
      h('button', { class: 'btn primary block mb', onclick: () => pickExercise((exId) => { const it = { id: uid(), ex: exId, ...DEFAULT_TARGET }; plan.items.push(it); savePlan(); editTarget(it, savePlan, true); }) }, icon('plus'), 'Übung hinzufügen'),
      h('button', { class: 'btn block mb', onclick: () => startWorkout(plan.id) }, icon('play'), 'Diesen Tag jetzt trainieren'),
      h('button', { class: 'btn danger block', onclick: async () => { if (await confirmSheet(`„${plan.name}“ löschen? Gespeicherte Trainings bleiben erhalten.`, { ok: 'Löschen', danger: true })) { del('plans', plan.id); go('training/plaene'); } } }, 'Trainingstag löschen')),
  };
}

function editTarget(t, after, withNote) {
  formSheet(exById(t.ex)?.name || 'Ziel', [
    { key: 'sets', label: 'Arbeitssätze', type: 'number', int: true, value: t.sets },
    { key: 'rmin', label: 'Wiederholungen min', type: 'number', int: true, value: t.rmin },
    { key: 'rmax', label: 'Wiederholungen max', type: 'number', int: true, value: t.rmax },
    { key: 'rir', label: 'Ziel-RIR', type: 'number', value: t.rir, hint: 'Wiederholungen in Reserve (meist 1–3)' },
    { key: 'rest', label: 'Pause (Sekunden)', type: 'number', int: true, value: t.rest, hint: 'z. B. 180 für Grundübungen, 90 für Isolation' },
    ...(withNote ? [{ key: 'note', label: 'Notiz (optional)', value: t.note || '' }] : []),
  ], (v) => {
    t.sets = Math.max(1, num(v.sets) || 3); t.rmin = num(v.rmin) || 8; t.rmax = Math.max(t.rmin, num(v.rmax) || t.rmin);
    t.rir = num(v.rir); t.rest = num(v.rest) || 120; if (withNote) t.note = v.note;
    after();
  });
}

/* =================== Übungen =================== */
export function pickExercise(onPick) {
  const st = { q: '', m: 'all' };
  const input = h('input', { type: 'search', placeholder: 'Übung suchen …', oninput: (e) => { st.q = e.target.value; draw(); } });
  const listEl = h('div');
  const s = sheet('Übung wählen', () => h('div', null, h('div', { class: 'mb' }, input),
    h('div', { class: 'mb' }, chips([{ value: 'all', label: 'Alle' }, ...Object.entries(MUSCLES).map(([k, l]) => ({ value: k, label: l }))], st.m, (v) => { st.m = v; s.refresh(); })),
    listEl,
    h('button', { class: 'btn ghost block mt', onclick: () => editExercise(null, (ex) => { s.close(); onPick(ex.id); }) }, icon('plus'), 'Eigene Übung anlegen')));
  function draw() {
    const words = norm(st.q).split(/\s+/).filter(Boolean);
    const list = allExercises().filter((e) => (st.m === 'all' || e.primary.includes(st.m) || e.secondary.includes(st.m)) && words.every((w) => norm(e.name).includes(w)));
    listEl.replaceChildren(list.length ? h('div', { class: 'list' }, list.map((e) => h('button', { class: 'li', onclick: () => { haptic(); s.close(); onPick(e.id); } },
      h('div', { class: 'grow' }, h('div', { class: 't' }, e.name), h('div', { class: 's' }, e.primary.map((m) => MUSCLES[m]).join(', ') + (e.equip ? ' · ' + e.equip : '')))))) : empty('search', 'Nichts gefunden.'));
  }
  draw();
}

export function exercisesView() {
  const st = exercisesView.st ||= { m: 'all' };
  const list = allExercises().filter((e) => st.m === 'all' || e.primary.includes(st.m));
  return {
    title: 'Übungen', back: 'training',
    actions: [h('button', { class: 'icon-btn acc', onclick: () => editExercise(null, () => refresh()) }, icon('plus'))],
    node: h('div', null,
      h('div', { class: 'mb' }, chips([{ value: 'all', label: 'Alle' }, ...Object.entries(MUSCLES).map(([k, l]) => ({ value: k, label: l }))], st.m, (v) => { st.m = v; refresh(); })),
      h('div', { class: 'list' }, list.map((e) => {
        const top = exRecords(e.id).top;
        return li({ title: e.name, sub: e.primary.map((m) => MUSCLES[m]).join(', ') + (e.secondary.length ? ' (+ ' + e.secondary.map((m) => MUSCLES[m]).join(', ') + ')' : ''), right: top ? h('span', { class: 'small muted num' }, setText(top.set || top, { short: true })) : null, onclick: () => exerciseDetail(e.id) });
      }))),
  };
}

/** Echte Kennzahlen je Einheit für das Diagramm */
export const EX_METRICS = {
  top: { label: 'Gewicht', unit: 'kg', dec: 1, get: (x) => x.top, hint: 'Schwerstes Gewicht pro Einheit' },
  volume: { label: 'Volumen', unit: 'kg', dec: 0, get: (x) => x.volume, hint: 'Gewicht × Wdh., alle Arbeitssätze' },
  reps: { label: 'Wdh.', unit: '', dec: 0, get: (x) => x.reps, hint: 'Wiederholungen gesamt pro Einheit' },
  e1rm: { label: '1RM (geschätzt)', unit: 'kg', dec: 1, get: (x) => x.best, hint: 'Nur eine Schätzung aus Gewicht und Wdh. – kein echter Rekord' },
};
export function exerciseChart(hist, metric = 'top') {
  const m = EX_METRICS[metric] || EX_METRICS.top;
  return h('div', null,
    lineChart([{ points: hist.map((x) => ({ x: x.date, y: m.get(x), note: x.sets.map((s) => setText(s, { short: true })).join(', ') })), color: 'var(--accent)', dots: true, fill: true }], { unit: m.unit, dec: m.dec, hint: m.hint + ' · antippen für Sätze' }));
}

let detailMetric = 'top';
export function exerciseDetail(exId) {
  const ex = exById(exId);
  const hist = exHistory(exId);
  const rec = exRecords(exId);
  const bestVol = hist.length ? hist.reduce((a, b) => (b.volume > a.volume ? b : a)) : null;
  const s = sheet(ex.name, () => h('div', null,
    h('div', { class: 'small muted mb' }, [ex.primary.map((m) => MUSCLES[m]).join(', '), ex.secondary.length ? 'indirekt: ' + ex.secondary.map((m) => MUSCLES[m]).join(', ') : null, ex.equip].filter(Boolean).join(' · ')),
    ex.note ? h('div', { class: 'card' }, h('div', { class: 'small bold mb' }, 'Technik'), h('p', { class: 'small', style: { color: '#c7c7cc', lineHeight: 1.5 } }, ex.note)) : null,
    hist.length ? h('div', null,
      h('div', { class: 'grid2 mb' },
        h('div', { class: 'card tight', style: { marginBottom: 0 } }, h('div', { class: 'xs muted row', style: { gap: '5px' } }, icon('trophy'), 'Rekord (schwerster Satz)'), h('div', { class: 'mid' }, setText(rec.top.set || rec.top)), h('div', { class: 'xs muted' }, relDay(rec.top.date))),
        h('div', { class: 'card tight', style: { marginBottom: 0 } }, h('div', { class: 'xs muted' }, 'Bestes Volumen'), h('div', { class: 'mid' }, fmt(bestVol.volume) + ' kg'), h('div', { class: 'xs muted' }, `${relDay(bestVol.date)} · ${hist.length} Einheiten`))),
      h('div', { class: 'card' },
        h('div', { class: 'card-h' }, h('h3', null, 'Verlauf')),
        h('div', { class: 'mb' }, seg(Object.entries(EX_METRICS).map(([value, m]) => ({ value, label: m.label === '1RM (geschätzt)' ? '1RM ≈' : m.label })), detailMetric, (v) => { detailMetric = v; s.refresh(); })),
        exerciseChart(hist, detailMetric)),
      rec.repsAt.length > 1 ? h('div', { class: 'card' }, h('h3', { class: 'h3 mb' }, 'Beste Wiederholungen je Gewicht'),
        [...rec.repsAt].sort((a, b) => b.w - a.w).slice(0, 6).map((x) => h('div', { class: 'kv' }, h('span', null, fmtMax(x.w, 2) + ' kg'), h('span', { class: 'v' }, `${x.r} Wdh. `, h('span', { class: 'xs muted' }, relDay(x.date)))))) : null,
      h('div', { class: 'card' }, h('h3', { class: 'h3 mb' }, 'Letzte Einheiten'),
        [...hist].reverse().slice(0, 10).map((x) => h('div', { class: 'kv' }, h('span', { class: 'muted' }, relDay(x.date)), h('span', { class: 'v small', style: { textAlign: 'right' } }, x.sets.map((y) => setText(y, { short: true })).join('  ')))))) : h('div', { class: 'small muted mb' }, 'Noch keine Sätze geloggt.'),
    h('div', { class: 'card tight' }, toggleRow('Einseitig (Links/Rechts pro Satz)', isUni(exId), (on) => { setUni(exId, on); s.refresh(); }, 'Für einarmige oder einbeinige Übungen')),
    h('button', { class: 'btn block mt', onclick: () => editExercise(ex, () => refresh()) }, icon('edit'), ex.src === 'base' ? 'Anpassen (eigene Kopie)' : 'Bearbeiten')));
  return s;
}

export function editExercise(existing, after) {
  const e = existing ? structuredClone(existing) : { name: '', primary: [], secondary: [], equip: '', note: '', inc: 2.5 };
  const vals = { name: e.name, equip: e.equip || '', note: e.note || '', inc: e.inc ?? 2.5 };
  const s = sheet(existing ? 'Übung bearbeiten' : 'Eigene Übung', () => h('div', null,
    field({ key: 'name', label: 'Name' }, vals),
    h('div', { class: 'field' }, h('span', null, 'Hauptmuskeln (zählen 1 Satz)'),
      h('div', { class: 'chips', style: { flexWrap: 'wrap' } }, Object.entries(MUSCLES).map(([k, l]) => h('button', { class: 'chip' + (e.primary.includes(k) ? ' on' : ''), onclick: () => { e.primary = toggle(e.primary, k); e.secondary = e.secondary.filter((x) => x !== k); s.refresh(); } }, l)))),
    h('div', { class: 'field' }, h('span', null, 'Indirekt beteiligt (zählen ½ Satz)'),
      h('div', { class: 'chips', style: { flexWrap: 'wrap' } }, Object.entries(MUSCLES).filter(([k]) => !e.primary.includes(k)).map(([k, l]) => h('button', { class: 'chip' + (e.secondary.includes(k) ? ' on' : ''), onclick: () => { e.secondary = toggle(e.secondary, k); s.refresh(); } }, l)))),
    field({ key: 'equip', label: 'Gerät', placeholder: 'z. B. Kabel, Maschine' }, vals),
    field({ key: 'inc', label: 'Gewichtssprung (kg)', type: 'number', hint: 'Um wie viel die Progression erhöht' }, vals),
    field({ key: 'note', label: 'Technik-Notiz', type: 'textarea' }, vals),
    h('button', { class: 'btn primary block', onclick: () => {
      if (!vals.name.trim() || !e.primary.length) return toast('Name und Hauptmuskel wählen');
      Object.assign(e, { name: vals.name.trim(), equip: vals.equip, note: vals.note, inc: num(vals.inc) || 2.5 });
      if (!e.id) e.id = 'cx-' + uid();
      e.src = 'custom';
      put('exercises', e); haptic('success'); s.close(); after?.(e); refresh();
    } }, 'Speichern'),
    existing?.src === 'custom' ? h('button', { class: 'btn danger block mt', onclick: async () => { if (await confirmSheet('Übung löschen? Verlauf bleibt erhalten.', { ok: 'Löschen', danger: true })) { del('exercises', e.id); s.close(); refresh(); } } }, 'Löschen') : null));
}
const toggle = (arr, k) => (arr.includes(k) ? arr.filter((x) => x !== k) : [...arr, k]);

export { bar, weekDates, daysBetween };

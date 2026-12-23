// Trainings-Logik: Übungen, 1RM, Progression, Volumen, Deload-Erkennung.
import { all, get, setting, setSetting } from '../db.js';
import { BASE_EXERCISES } from '../data/exercises.js';
import { lifestyle } from './settings.js';
import { todayStr, addDays, weekDates, weekdayIdx, avg, round, daysBetween } from '../util.js';
import { offPeriods, offAt } from './offtime.js';
import { BASE, progOf, activeProgramId, activeSince, planDays, planState, programById, dayItems, runMinutes, isRun } from './programs.js';

const baseMap = new Map(BASE_EXERCISES.map((e) => [e.id, e]));
export function allExercises() {
  const custom = all('exercises');
  const overridden = new Set(custom.map((e) => e.id));
  return [...BASE_EXERCISES.filter((e) => !overridden.has(e.id)), ...custom].sort((a, b) => a.name.localeCompare(b.name, 'de'));
}
export function exById(id) {
  return get('exercises', id) || baseMap.get(id) || { id, name: 'Unbekannte Übung', primary: [], secondary: [], inc: 2.5 };
}

export function e1rm(w, r) {
  if (!w || !r) return 0;
  if (r === 1) return w;
  return w * (1 + Math.min(r, 15) / 30);
}
export const isWork = (s) => s.done && !s.wu && s.w != null && s.r > 0;

/* ---------- Einseitige Übungen (L/R) ---------- */
// Markierung pro Übung in den Einstellungen, damit auch Übungen aus der Bibliothek ohne Kopie gehen.
export const isUni = (exId) => !!setting('uniEx', {})[exId];
export function setUni(exId, on) {
  const m = setting('uniEx', {});
  if (on) m[exId] = true; else delete m[exId];
  setSetting('uniEx', m);
}
/** Bei L/R zählt für Fortschritt, Rekorde und Volumen die schwächere Seite. */
export function normUni(s) {
  if (!s.L || !s.R) return s;
  const l = e1rm(s.L.w || 0, s.L.r || 0), r = e1rm(s.R.w || 0, s.R.r || 0);
  const weak = l <= r ? s.L : s.R;
  s.w = weak.w; s.r = weak.r;
  return s;
}
const kg = (v) => (v == null ? '–' : Number(v).toLocaleString('de-DE', { maximumFractionDigits: 2 }));
/** Satz als Text: „80 kg × 8“, einseitig „20 kg × L 10 / R 9“ */
export function setText(s, { unit = true, short = false } = {}) {
  const u = unit ? ' kg' : '';
  if (s.L && s.R) {
    if (s.L.w === s.R.w) return short ? `${kg(s.L.w)}×${s.L.r}/${s.R.r}` : `${kg(s.L.w)}${u} × L ${s.L.r} / R ${s.R.r}`;
    return short ? `L ${kg(s.L.w)}×${s.L.r} R ${kg(s.R.w)}×${s.R.r}` : `L ${kg(s.L.w)}${u} × ${s.L.r} · R ${kg(s.R.w)}${u} × ${s.R.r}`;
  }
  return short ? `${kg(s.w)}×${s.r}` : `${kg(s.w)}${u} × ${s.r}`;
}

/** Geschätzte Dauer eines Trainingstags in Minuten (mit den Sätzen dieser Woche) */
export function planMinutes(plan) {
  if (isRun(plan)) return runMinutes(plan);
  const sec = dayItems(plan).reduce((s, it) => s + (it.sets || 3) * ((it.rest || 120) + 45), 0);
  return sec ? Math.round((sec / 60 + 8) / 5) * 5 : null;
}

/* ---------- Echte Rekorde (statt geschätztem 1RM) ---------- */
/** Bestleistungen einer Übung in einem Plan: schwerstes Gewicht (mit Wdh.) und meiste Wdh. je Gewicht */
export function exRecords(exId, excludeWid, prog) {
  let top = null; // {w, r, date}
  const repsAt = []; // [{w, r, date}] beste Wiederholungen je Gewicht
  for (const x of exHistory(exId, excludeWid, prog)) {
    for (const s of x.sets) {
      if (!top || s.w > top.w || (s.w === top.w && s.r > top.r)) top = { w: s.w, r: s.r, date: x.date, set: s };
      const cur = repsAt.find((y) => y.w === s.w);
      if (!cur) repsAt.push({ w: s.w, r: s.r, date: x.date });
      else if (s.r > cur.r) Object.assign(cur, { r: s.r, date: x.date });
    }
  }
  return { top, repsAt };
}
/**
 * Ist dieser Satz ein echter Rekord? Neues Höchstgewicht oder mehr Wiederholungen
 * als je zuvor bei diesem oder einem höheren Gewicht. others = schon abgehakte Sätze dieses Trainings.
 */
export function recordFor(exId, s, excludeWid, others = [], prog) {
  const rec = exRecords(exId, excludeWid, prog);
  if (!rec.top || !s.w || !s.r) return null; // erst ab der 2. Einheit
  const prev = [...rec.repsAt, ...others.filter((o) => o !== s && o.w != null).map((o) => ({ w: o.w, r: o.r }))];
  const maxW = Math.max(...prev.map((p) => p.w));
  if (s.w > maxW) return { type: 'weight', text: `Neues Höchstgewicht: ${setText(s)}` };
  const bestReps = Math.max(0, ...prev.filter((p) => p.w >= s.w).map((p) => p.r));
  if (s.r > bestReps) return { type: 'reps', text: `Wiederholungs-Rekord: ${setText(s)}` };
  return null;
}

export const workouts = () => all('workouts').sort((a, b) => (a.date === b.date ? (a.start || 0) - (b.start || 0) : a.date < b.date ? -1 : 1));
export const activeWorkout = () => setting('activeWorkout', null);

/** Verlauf einer Übung in einem Plan (Standard: der aktive): [{date, wid, sets, best, top, light}]. light: Entlastung oder Deload */
export function exHistory(exId, excludeWid, prog = activeProgramId()) {
  const out = [];
  for (const w of workouts()) {
    if (w.id === excludeWid || progOf(w) !== prog) continue;
    for (const e of w.ex) {
      if (e.ex !== exId) continue;
      const sets = e.sets.filter(isWork);
      if (!sets.length) continue;
      const topW = Math.max(...sets.map((s) => s.w));
      out.push({
        date: w.date, wid: w.id, sets, target: e.target, light: !!w.deload,
        best: Math.max(...sets.map((s) => e1rm(s.w, s.r))), top: topW,
        topReps: Math.max(...sets.filter((s) => s.w === topW).map((s) => s.r)),
        volume: sets.reduce((a, s) => a + s.w * s.r, 0), reps: sets.reduce((a, s) => a + s.r, 0),
      });
    }
  }
  return out;
}
/** Pläne, in denen es zu dieser Übung schon Sätze gibt */
export const exPrograms = (exId) => [...new Set(workouts().filter((w) => w.ex.some((e) => e.ex === exId && e.sets.some(isWork))).map(progOf))];
/**
 * Letzte Einheit einer Übung, an der sich das nächste Gewicht orientiert. Leichte Wochen zählen nicht, danach geht es mit dem Gewicht von davor weiter.
 * Steht die Übung mehrmals pro Woche mit verschiedenen Wiederholungsbereichen im Plan (target), zählt die Einheit mit demselben Bereich.
 */
export function lastSession(exId, { exclude, prog, target } = {}) {
  const all = exHistory(exId, exclude, prog), heavy = all.filter((x) => !x.light);
  const last = (heavy.length ? heavy : all).at(-1) || null;
  if (!last || !target || sameRange(last.target, target)) return last;
  return heavy.findLast((x) => sameRange(x.target, target) && daysBetween(x.date, last.date) <= 14) || last;
}
const sameRange = (a, b) => !a || (a.rmin === b.rmin && a.rmax === b.rmax);
export function bestE1RM(exId, excludeWid) {
  return Math.max(0, ...exHistory(exId, excludeWid).map((x) => x.best));
}
/** 1RM mit eingerechneten Reserven (RIR): vergleicht Einheiten mit verschiedener Anstrengung */
export const e1rmRir = (s, target) => (s.w > 0 ? s.w * (1 + Math.min(s.r + (s.rir ?? target?.rir ?? 2), 20) / 30) : 0);

/** Doppelte Progression: Vorschlag für die nächste Einheit. weekly: Plan mit Wochenplanung (RIR genau, Startgewicht bei neuem Bereich) */
export function progression(exId, target, { weekly = false, ...opt } = {}) {
  const last = lastSession(exId, { ...opt, target: weekly ? target : null });
  if (!last || !target) return null;
  const ex = exById(exId);
  const inc = ex.inc || 2.5;
  const sets = last.sets;
  const topW = Math.max(...sets.map((s) => s.w));
  const atTop = sets.filter((s) => s.w === topW);
  if (weekly && topW > 0 && !sameRange(last.target, target)) {
    const r = Math.round((target.rmin + target.rmax) / 2), e = avg(atTop.map((s) => e1rmRir(s, last.target)));
    const w = Math.max(inc, Math.floor(e / (1 + (r + (target.rir ?? 2)) / 30) / inc + 1e-6) * inc);
    return { type: 'shift', w, r, text: `Neuer Bereich ${target.rmin}–${target.rmax} Wdh. → etwa ${fmtKg(w)} kg, geschätzt aus deinen letzten Sätzen.` };
  }
  const slack = weekly ? 0 : 1;
  const allTop = atTop.length >= Math.min(target.sets || 1, sets.length) &&
    atTop.every((s) => s.r >= target.rmax && (s.rir == null || target.rir == null || s.rir >= target.rir - slack));
  if (allTop) return { type: 'up', w: round(topW + inc, 0.25), r: target.rmin, text: `Alle Sätze bei ${target.rmax}+ Wdh. geschafft → nächstes Mal ${fmtKg(topW + inc)} kg, Start bei ${target.rmin} Wdh.` };
  const minR = Math.min(...atTop.map((s) => s.r));
  if (minR < target.rmin) return { type: 'hold', w: topW, text: `Letztes Mal unter ${target.rmin} Wdh. → Gewicht halten (${fmtKg(topW)} kg), sauber in den Bereich kommen.` };
  return { type: 'reps', w: topW, text: `Ziel: ${fmtKg(topW)} kg, pro Satz +1 Wdh. bis ${target.rmax} Wdh. bei RIR ${rirText(target) || '–'}.` };
}
const fmtKg = (v) => String(round(v, 0.25)).replace('.', ',');
/** Ziel-RIR als Text: „2“ oder „1–2“ */
export const rirText = (t) => (t?.rir == null ? '' : kg(t.rir) + (t.rirHi > t.rir ? '–' + kg(t.rirHi) : ''));

/** Aufwärmsätze */
export function warmupSets(work, inc = 2.5) {
  if (!work || work <= 0) return [];
  const step = inc >= 2.5 ? 2.5 : 1;
  const scheme = work >= 60 ? [[.4, 8], [.6, 5], [.75, 3], [.85, 1]] : work >= 30 ? [[.5, 8], [.7, 5], [.85, 2]] : [[.5, 10], [.75, 5]];
  return scheme.map(([p, r]) => ({ w: Math.max(step, round(work * p, step)), r }));
}

/** Wochenvolumen je Muskel (indirekt = ½) */
export function weeklyVolume(date = todayStr(), includeActive = true) {
  const dates = new Set(weekDates(date));
  const list = workouts().filter((w) => dates.has(w.date));
  const act = activeWorkout();
  if (includeActive && act && dates.has(act.date)) list.push(act);
  const vol = {};
  for (const w of list) for (const e of w.ex) {
    const n = e.sets.filter(isWork).length;
    if (!n) continue;
    const ex = exById(e.ex);
    for (const m of ex.primary || []) vol[m] = (vol[m] || 0) + n;
    for (const m of ex.secondary || []) vol[m] = (vol[m] || 0) + n * 0.5;
  }
  return vol;
}

/* ---------- Was steht an? ---------- */
const doneOf = (dayId, list) => list.findLast((w) => w.dayId === dayId) || null;
/** Feste Wochentage: Einheiten der Woche rund um date, [{day, date, done: Training oder null}]. Leer, wenn der Plan nur eine Reihenfolge hat. */
export function weekSessions(date = todayStr(), prog = activeProgramId()) {
  const dates = weekDates(date), start = programById(prog)?.cyc?.start || '';
  const list = workouts().filter((w) => dates.includes(w.date));
  return planDays(prog).filter((d) => d.wd != null).map((day) => ({ day, date: dates[day.wd], done: doneOf(day.id, list) }))
    .filter((s) => s.done || s.date >= start).sort((a, b) => a.day.wd - b.day.wd);
}
/** Nächste Einheit: {day, date}. Mit Wochentagen erst heute, dann der nächste Tag. Ohne feste Tage der nächste in der Reihenfolge (date = null). */
export function planNext(today = todayStr()) {
  const days = planDays();
  if (!days.length) return null;
  if (days.some((d) => d.wd != null)) {
    for (let i = 0; i < 60; i++) {
      const s = weekSessions(addDays(today, i * 7)).find((x) => !x.done && x.date >= today);
      if (s) return s;
    }
    return null;
  }
  const list = workouts(), at = (d) => list.findLastIndex((w) => w.dayId === d.id);
  // Ein Lauf ist erledigt, wenn er seit dem Krafttraining, das nach ihm kommt, schon dran war. So bringt ein vorgezogener Lauf die Reihenfolge nicht durcheinander.
  const lifts = days.filter((d) => !isRun(d)), order = lifts.length ? lifts : days;
  const last = Math.max(...order.map(at)), from = days.findIndex((d) => last >= 0 && list[last].dayId === d.id);
  for (let i = 1; i <= days.length; i++) {
    const day = days[(from + i) % days.length];
    if (!lifts.length || !isRun(day)) return { day, date: null };
    let k = from + i; while (isRun(days[k % days.length])) k++;
    if (at(day) <= at(days[k % days.length])) return { day, date: null };
  }
  return { day: days[0], date: null };
}
export const nextPlanDay = () => planNext()?.day || null;
/** Ist an diesem Tag laut Plan frei? true oder false bei festen Wochentagen, null, wenn der Plan dazu nichts sagt (nur Reihenfolge, noch nicht aktiv oder nicht gestartet). */
export function planRest(date) {
  const days = planDays(), ps = planState(undefined, date);
  if (!days.some((d) => d.wd != null) || date < (activeSince() || todayStr()) || ps?.state === 'before') return null;
  return !!ps?.pause || !days.some((d) => d.wd === weekdayIdx(date));
}

/* ---------- Deload ---------- */
export const deloadState = () => setting('deload', { active: null, snoozeUntil: null, history: [] });
export function deloadActive() {
  const d = deloadState();
  return d.active && d.active.until >= todayStr() ? d.active : null;
}

export function deloadSignals() {
  const today = todayStr();
  const signals = [];
  const recent = workouts().filter((w) => daysBetween(w.date, today) <= 10 && progOf(w) === activeProgramId() && !w.deload);
  // 1) Leistungsabfall über mehrere Übungen
  const exIds = [...new Set(recent.flatMap((w) => w.ex.map((e) => e.ex)))];
  let checked = 0; const dropped = [];
  for (const id of exIds) {
    const h = exHistory(id).filter((x) => !x.light && daysBetween(x.date, today) <= 42);
    if (h.length < 3) continue;
    checked++;
    const last = h[h.length - 1];
    const prevBest = Math.max(...h.slice(-4, -1).map((x) => x.best));
    if (last.best < prevBest * 0.97) dropped.push(exById(id).name);
  }
  if (dropped.length >= 2 && dropped.length >= checked * 0.3) signals.push(`Leistung gefallen bei ${dropped.length} Übungen (${dropped.slice(0, 3).join(', ')}${dropped.length > 3 ? ' …' : ''})`);
  // 2) Sätze unter Ziel trotz hoher Anstrengung
  let hard = 0, total = 0;
  for (const w of recent) for (const e of w.ex) {
    if (!e.target) continue;
    for (const s of e.sets.filter(isWork)) {
      total++;
      if (s.r < e.target.rmin && s.rir != null && s.rir <= 1) hard++;
    }
  }
  if (total >= 8 && hard / total >= 0.3) signals.push(`${Math.round(hard / total * 100)} % der Sätze unter dem Wiederholungsziel bei RIR ≤ 1`);
  // RIR-Trend: Sätze fühlen sich schwerer an als geplant
  const rirDiffs = [];
  for (const w of recent) for (const e of w.ex) for (const s of e.sets.filter(isWork)) if (s.rir != null && e.target?.rir != null) rirDiffs.push(s.rir - e.target.rir);
  if (rirDiffs.length >= 8 && avg(rirDiffs) <= -1) signals.push(`RIR im Schnitt ${String(avg(rirDiffs).toFixed(1)).replace('.', ',')} unter Ziel (Sätze härter als geplant)`);
  // 3) Schlaf
  const l = lifestyle();
  const sleeps = Array.from({ length: 7 }, (_, i) => get('days', addDays(today, -i))?.sleep).filter(Boolean);
  if (sleeps.length >= 4) {
    const hrs = avg(sleeps.map((s) => s.h).filter(Boolean));
    const q = avg(sleeps.map((s) => s.q).filter(Boolean));
    if (hrs && hrs < l.sleepGoal - 1) signals.push(`Schlaf im Schnitt nur ${String(hrs.toFixed(1)).replace('.', ',')} h`);
    else if (q && q <= 2.5) signals.push('Schlafqualität in der letzten Woche schlecht');
  }
  // 4) Check nach dem Training
  const checks = workouts().filter((w) => w.check).slice(-3).map((w) => w.check);
  if (checks.length >= 2) {
    const score = avg(checks.map((c) => avg([c.energy, c.joints, c.soreness, c.motivation].filter(Boolean))));
    const joints = checks.filter((c) => c.joints && c.joints <= 2).length;
    if (score <= 2.5) signals.push('Energie/Motivation nach dem Training dauerhaft niedrig');
    else if (joints >= 2) signals.push('Gelenke melden sich in mehreren Einheiten');
  }
  return signals;
}

export function deloadSuggestion() {
  const st = deloadState();
  const today = todayStr();
  if (deloadActive()) return null;
  if (st.snoozeUntil && st.snoozeUntil > today) return null;
  // Der Plan hat diese oder nächste Woche schon eine leichte Woche: nichts vorschlagen
  const ps = planState();
  if (ps?.week && [ps.n - 1, ps.n].some((i) => { const w = ps.p.cyc.weeks[i]; const s = w && ps.p.cyc.stages.find((x) => x.id === w.st); return s?.light || s?.test; })) return null;
  const lastEnd = st.history?.[st.history.length - 1]?.until;
  if (lastEnd && daysBetween(lastEnd, today) < 21) return null;
  const signals = deloadSignals();
  if (signals.length < 2) return null;
  const weeksSince = lastEnd ? Math.floor(daysBetween(lastEnd, today) / 7) : null;
  return { signals, weeksSince };
}

/** Trainingswochen-Serie (Wochen mit mind. 1 Training). Wochen mit 3 oder mehr Tagen krank/Pause unterbrechen sie nicht. */
export function weekStreak() {
  const ws = new Set(workouts().map((w) => weekDates(w.date)[0]));
  const off = offPeriods();
  const frozen = (d) => off.length > 0 && weekDates(d).filter((x) => offAt(x, off)).length >= 3;
  let n = 0, d = weekDates(todayStr())[0];
  if (!ws.has(d)) d = addDays(d, -7);
  while (ws.has(d) || frozen(d)) { if (ws.has(d)) n++; d = addDays(d, -7); }
  return n;
}

/* ---------- 2.0.0: Geräte-Einstellungen und Aufwärmsätze je Übung ---------- */
/** Geräte-Einstellung einer Übung: {seat, back, pin, note} – erscheint über dem ersten Satz. Je Plan, weil ein anderes Studio andere Geräte hat. */
const devKey = (exId, prog) => (prog === BASE ? exId : `${prog}|${exId}`);
export const exDevice = (exId, prog = activeProgramId()) => setting('exDevice', {})[devKey(exId, prog)] || null;
export function setExDevice(exId, d, prog = activeProgramId()) {
  const m = { ...setting('exDevice', {}) };
  const clean = Object.fromEntries(Object.entries(d || {}).map(([k, v]) => [k, String(v ?? '').trim()]).filter(([, v]) => v));
  if (Object.keys(clean).length) m[devKey(exId, prog)] = clean; else delete m[devKey(exId, prog)];
  setSetting('exDevice', m);
}
export function deviceText(d) {
  if (!d) return '';
  return [d.seat && `Sitz ${d.seat}`, d.back && `Lehne ${d.back}`, d.pin && `Loch/Stift ${d.pin}`, d.note].filter(Boolean).join(' · ');
}
/** Aufwärmsätze automatisch vorschlagen – Felix entscheidet pro Übung */
export const wantsWarmup = (exId) => !!setting('warmEx', {})[exId];
export function setWarmup(exId, on) {
  const m = { ...setting('warmEx', {}) };
  if (on) m[exId] = true; else delete m[exId];
  setSetting('warmEx', m);
}

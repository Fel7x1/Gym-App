// Trainings-Logik: Übungen, 1RM, Progression, Volumen, Deload-Erkennung.
import { all, get, setting } from '../db.js';
import { BASE_EXERCISES } from '../data/exercises.js';
import { lifestyle } from './settings.js';
import { todayStr, addDays, weekDates, avg, round, daysBetween } from '../util.js';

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

export const workouts = () => all('workouts').sort((a, b) => (a.date === b.date ? (a.start || 0) - (b.start || 0) : a.date < b.date ? -1 : 1));
export const activeWorkout = () => setting('activeWorkout', null);

/** Verlauf einer Übung: [{date, wid, sets, best, top}] */
export function exHistory(exId, excludeWid) {
  const out = [];
  for (const w of workouts()) {
    if (w.id === excludeWid) continue;
    for (const e of w.ex) {
      if (e.ex !== exId) continue;
      const sets = e.sets.filter(isWork);
      if (!sets.length) continue;
      out.push({ date: w.date, wid: w.id, sets, target: e.target, best: Math.max(...sets.map((s) => e1rm(s.w, s.r))), top: Math.max(...sets.map((s) => s.w)) });
    }
  }
  return out;
}
export function lastSession(exId, excludeWid) {
  const h = exHistory(exId, excludeWid);
  return h[h.length - 1] || null;
}
export function bestE1RM(exId, excludeWid) {
  return Math.max(0, ...exHistory(exId, excludeWid).map((x) => x.best));
}

/** Doppelte Progression: Vorschlag für die nächste Einheit */
export function progression(exId, target, excludeWid) {
  const last = lastSession(exId, excludeWid);
  if (!last || !target) return null;
  const ex = exById(exId);
  const inc = ex.inc || 2.5;
  const sets = last.sets;
  const topW = Math.max(...sets.map((s) => s.w));
  const atTop = sets.filter((s) => s.w === topW);
  const allTop = atTop.length >= Math.min(target.sets || 1, sets.length) &&
    atTop.every((s) => s.r >= target.rmax && (s.rir == null || target.rir == null || s.rir >= target.rir - 1));
  if (allTop) return { type: 'up', w: round(topW + inc, 0.25), r: target.rmin, text: `Alle Sätze bei ${target.rmax}+ Wdh. geschafft → nächstes Mal ${fmtKg(topW + inc)} kg, Start bei ${target.rmin} Wdh.` };
  const minR = Math.min(...atTop.map((s) => s.r));
  if (minR < target.rmin) return { type: 'hold', w: topW, text: `Letztes Mal unter ${target.rmin} Wdh. → Gewicht halten (${fmtKg(topW)} kg), sauber in den Bereich kommen.` };
  return { type: 'reps', w: topW, text: `Ziel: ${fmtKg(topW)} kg, pro Satz +1 Wdh. bis ${target.rmax} Wdh. bei RIR ${target.rir ?? '–'}.` };
}
const fmtKg = (v) => String(round(v, 0.25)).replace('.', ',');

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

/** Nächster Trainingstag in der Reihenfolge */
export function nextPlanDay() {
  const days = all('plans').sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  if (!days.length) return null;
  const last = [...workouts()].reverse().find((w) => w.dayId && days.some((d) => d.id === w.dayId));
  if (!last) return days[0];
  const i = days.findIndex((d) => d.id === last.dayId);
  return days[(i + 1) % days.length];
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
  const recent = workouts().filter((w) => daysBetween(w.date, today) <= 10);
  // 1) Leistungsabfall über mehrere Übungen
  const exIds = [...new Set(recent.flatMap((w) => w.ex.map((e) => e.ex)))];
  let checked = 0; const dropped = [];
  for (const id of exIds) {
    const h = exHistory(id).filter((x) => daysBetween(x.date, today) <= 42);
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
  const lastEnd = st.history?.[st.history.length - 1]?.until;
  if (lastEnd && daysBetween(lastEnd, today) < 21) return null;
  const signals = deloadSignals();
  if (signals.length < 2) return null;
  const weeksSince = lastEnd ? Math.floor(daysBetween(lastEnd, today) / 7) : null;
  return { signals, weeksSince };
}

/** Trainingswochen-Serie (Wochen mit mind. 1 Training) */
export function weekStreak() {
  const ws = new Set(workouts().map((w) => weekDates(w.date)[0]));
  let n = 0, d = weekDates(todayStr())[0];
  if (!ws.has(d)) d = addDays(d, -7);
  while (ws.has(d)) { n++; d = addDays(d, -7); }
  return n;
}

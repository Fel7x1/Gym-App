// Laufen (2.3.0). Ein Lauf ist ein Training ohne Übungen: {id, date, start, end, name, prog, dayId?, kind: 'run', ex: [], run}
//   run: {type, sec, km?, hr?, hrMax?, effort? (1–10)}. Läufe zählen über alle Pläne hinweg, sie hängen nicht am Studio.
import { workouts } from './training.js';
import { isRun } from './programs.js';
import { todayStr, addDays, weekDates, isoWeek, fmtMax, avg, sum } from '../util.js';

export const RUN_TYPES = ['Locker', 'Lang', 'Tempo', 'Intervalle'];
export const EASY = ['Locker', 'Lang'];
export const runs = () => workouts().filter(isRun);

/** Sekunden pro Kilometer, null ohne Strecke */
export const pace = (w) => (w.run.km > 0 && w.run.sec > 0 ? w.run.sec / w.run.km : null);
export const paceText = (s) => { const t = Math.round(s); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
export const durText = (sec) => { const h = Math.floor(sec / 3600); return h ? `${h}:${paceText(sec % 3600).padStart(5, '0')}` : paceText(sec); };
/** Kurz: „5,2 km · 31:20 Min. · 6:01 /km“ */
export function runText(w) {
  const p = pace(w), { km, sec } = w.run;
  return [km ? `${fmtMax(km, 2)} km` : null, `${durText(sec)} ${sec >= 3600 ? 'Std.' : 'Min.'}`, p ? `${paceText(p)} /km` : null].filter(Boolean).join(' · ');
}

/** Kilometer, Minuten und Läufe je Kalenderwoche, die letzten n */
export function runWeeks(n = 8) {
  const list = runs();
  return Array.from({ length: n }, (_, i) => {
    const dates = weekDates(addDays(todayStr(), (i - n + 1) * 7)), rs = list.filter((w) => dates.includes(w.date));
    return { kw: isoWeek(dates[0]), dates, n: rs.length, km: sum(rs, (w) => w.run.km), min: sum(rs, (w) => w.run.sec) / 60 };
  });
}

/**
 * Wirst du bei gleichem Puls schneller? Rechnet jeden gleichmäßigen Lauf auf denselben Puls um (Tempo steigt etwa im Verhältnis zum Puls).
 * {hr, points: [{w, y: Sekunden pro km}], from, to: Schnitt der ersten und letzten Läufe, null bei zu wenigen}
 */
export function runFitness(list = runs()) {
  const rs = list.filter((w) => w.run.hr && pace(w) && w.run.type !== 'Intervalle');
  if (!rs.length) return null;
  const hrs = rs.slice(-10).map((w) => w.run.hr).sort((a, b) => a - b);
  const hr = Math.round(hrs[Math.floor(hrs.length / 2)] / 5) * 5;
  // Bei stark anderem Puls stimmt die Umrechnung nicht mehr
  const points = rs.filter((w) => Math.abs(w.run.hr - hr) <= 20).map((w) => ({ w, y: (pace(w) * w.run.hr) / hr }));
  const k = Math.min(3, Math.floor(points.length / 2));
  if (points.length < 4) return { hr, points, from: null, to: null };
  return { hr, points, from: avg(points.slice(0, k).map((p) => p.y)), to: avg(points.slice(-k).map((p) => p.y)) };
}

/** Bestwerte: weiteste Strecke, längste Dauer, schnellstes Tempo (ab 2 km) */
export function runBests(list = runs()) {
  const best = (rs, get, sign = 1) => rs.reduce((a, w) => (a == null || sign * get(w) > sign * get(a) ? w : a), null);
  return { km: best(list.filter((w) => w.run.km), (w) => w.run.km), sec: best(list, (w) => w.run.sec), pace: best(list.filter((w) => w.run.km >= 2 && pace(w)), pace, -1) };
}
/** Letzter Lauf derselben Art davor */
export const previousRun = (w) => runs().filter((x) => x.id !== w.id && x.run.type === w.run.type && (x.date < w.date || (x.date === w.date && x.start < w.start))).at(-1) || null;

// Freigabe für mehr Sätze (2.3.0): Prüft vor einer höheren Stufe Leistung, Gelenke und Schlaf. Die App schlägt nur vor, Felix entscheidet.
import { get } from '../db.js';
import { todayStr, addDays, lastNDates, daysBetween, avg } from '../util.js';
import { planDays, applyStage, stageAt, saveProgram, programById, progOf } from './programs.js';
import { exById, exHistory, e1rmRir, workouts } from './training.js';

const DAYS = 14;
export const MIN_SLEEP = 7;

/** Leistung einer Übung in den letzten 2 Wochen gegen die Einheit davor: 'ok', 'drop' oder null (zu wenig Daten) */
export function exTrend(exId, prog, today = todayStr()) {
  const best = (x) => Math.max(...x.sets.map((s) => e1rmRir(s, x.target)));
  const h = exHistory(exId, null, prog).filter((x) => !x.light && best(x) > 0);
  const last = h.at(-1), prev = h.at(-2);
  if (!prev || daysBetween(last.date, today) > DAYS) return null;
  return best(last) >= best(prev) * 0.97 ? 'ok' : 'drop'; // bis 3 % ist normales Rauschen
}

/**
 * Prüfung für die wartende Stufe aus planState():
 *   sleep: {avg, n, ok}, joints: {worst, n, ok} – ok ist null ohne Daten
 *   groups: [{muscle, items: [Übungs-Ids], add: Sätze dazu, good, n, ok}] – nur Muskeln, die mehr Sätze bekämen
 */
export function releaseCheck(ps, today = todayStr()) {
  const { p, gate, stage } = ps, prog = p.id;
  const sl = lastNDates(7, today).map((d) => get('days', d)?.sleep?.h).filter(Boolean);
  const js = workouts().filter((w) => progOf(w) === prog && w.check?.joints && w.date > addDays(today, -DAYS)).map((w) => w.check.joints);
  const items = planDays(prog).flatMap((d) => d.items || []);
  const main = (it) => (exById(it.ex).primary || [])[0];
  const groups = [];
  for (const it of items) {
    const add = (applyStage(it, gate)?.sets || 0) - (applyStage(it, stageAt(p.cyc, ps.n - 1, it.id))?.sets || 0);
    if (add <= 0) continue;
    const muscle = main(it);
    let g = groups.find((x) => x.muscle === muscle);
    if (!g) groups.push(g = { muscle, items: [], add: 0 });
    g.items.push(it.id); g.add += add;
  }
  for (const g of groups) {
    // Wie im Plan: Bei 5 Brustübungen reichen 4 ohne Rückgang, bei 2 müssen es beide sein
    const trend = [...new Set(items.filter((it) => main(it) === g.muscle).map((it) => it.ex))].map((ex) => exTrend(ex, prog, today));
    g.n = trend.length; g.good = trend.filter((t) => t === 'ok').length; g.unknown = trend.filter((t) => t == null).length;
    g.ok = g.good >= Math.ceil(g.n * 0.8);
  }
  return {
    from: stage, to: gate, groups: groups.sort((a, b) => b.add - a.add),
    sleep: { avg: avg(sl), n: sl.length, ok: sl.length ? avg(sl) >= MIN_SLEEP : null },
    joints: { worst: js.length ? Math.min(...js) : null, n: js.length, ok: js.length ? Math.min(...js) >= 4 : null },
  };
}

/** Stufe freigeben. hold: Übungen, die auf ihrer bisherigen Stufe bleiben */
export function release(prog, stageId, hold = []) {
  const p = programById(prog), { [stageId]: _, ...later } = p.cyc.later || {};
  saveProgram({ ...p, cyc: { ...p.cyc, later, ok: { ...p.cyc.ok, [stageId]: { at: todayStr(), hold } } } });
}
/** „Noch nicht“: bis zur nächsten Woche nicht mehr auf „Heute“ fragen */
export function postpone(prog, stageId) {
  const p = programById(prog);
  saveProgram({ ...p, cyc: { ...p.cyc, later: { ...p.cyc.later, [stageId]: todayStr() } } });
}

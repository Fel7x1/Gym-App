// Auswertungen: Gewichtstrend, Wochenrückblick, lokale Tipps.
import { all, get, setting } from '../db.js';
import { todayStr, addDays, lastNDates, avg, slope, daysBetween, parseDate, sum } from '../util.js';
import { targets, profile, GOALS, lifestyle, stepsGoal, fiberTarget } from './settings.js';
import { dayTotals, weekStats } from './nutrition.js';
import { workouts, exHistory, isWork, exById } from './training.js';
import { isRun, progOf, activeProgramId } from './programs.js';
import { caffeineSummary, waterTotal } from '../views/lifestyle.js';
import { weekDates, isoWeek } from '../util.js';
import { stepsOf, socialMin } from './activity.js';
import { offPeriods, offAt } from './offtime.js';

export function weights(days = 120) {
  const from = addDays(todayStr(), -days);
  return all('days').filter((d) => d.weight && d.id >= from).sort((a, b) => (a.id < b.id ? -1 : 1)).map((d) => ({ x: d.id, y: d.weight }));
}
export function avg7(date, ws = weights(200)) {
  const from = addDays(date, -6);
  const v = ws.filter((p) => p.x >= from && p.x <= date).map((p) => p.y);
  return v.length ? avg(v) : null;
}

export function weightTrend() {
  const ws = weights(200);
  const today = todayStr();
  const a = avg7(today, ws), b = avg7(addDays(today, -7), ws);
  const weekly = a && b ? ((a - b) / b) * 100 : null;
  const goal = GOALS[profile().goal] || GOALS.bulk;
  const [lo, hi] = goal.rate;
  // Trend über 3 Wochen (7-Tage-Schnitte)
  const recent = ws.filter((p) => daysBetween(p.x, today) <= 21);
  let rate = null, enough = false;
  if (recent.length >= 8 && daysBetween(recent[0].x, today) >= 14) {
    const pts = recent.map((p) => [daysBetween(recent[0].x, p.x), avg7(p.x, ws)]);
    const s = slope(pts);
    const base = avg(recent.map((p) => p.y));
    rate = s != null ? (s * 7 / base) * 100 : null;
    enough = rate != null;
  }
  let advice = null;
  if (enough) {
    if (rate < lo) advice = { dir: +1, kcal: 125, text: `Trend ${fmtP(rate)} %/Woche liegt unter dem Zielkorridor (${fmtP(lo)} bis ${fmtP(hi)} %). Vorschlag: +100–150 kcal pro Tag.` };
    else if (rate > hi) advice = { dir: -1, kcal: -125, text: `Trend ${fmtP(rate)} %/Woche liegt über dem Zielkorridor (${fmtP(lo)} bis ${fmtP(hi)} %). Vorschlag: −100–150 kcal pro Tag.` };
    else advice = { dir: 0, kcal: 0, text: `Trend ${fmtP(rate)} %/Woche liegt im Zielkorridor. Kalorien so lassen.` };
  }
  return { ws, current: a, prev: b, weekly, rate, corridor: [lo, hi], advice, enough };
}
const fmtP = (v) => (v > 0 ? '+' : '') + v.toFixed(2).replace('.', ',');

/** Wochen (Mo–So): offset 0 = diese Woche (bis heute), -1 = letzte Woche */
export function weekRange(offset = 0) {
  const t = todayStr();
  return weekDates(addDays(t, offset * 7)).filter((d) => d <= t);
}

/** Gewicht je Kalenderwoche (Mo–So): Ø, Anzahl Wiegungen, Tageswerte */
export function weekWeight(offset = 0) {
  const t = todayStr();
  const dates = weekDates(addDays(t, offset * 7));
  const vals = dates.map((d) => ({ d, w: get('days', d)?.weight ?? null }));
  const ws = vals.filter((v) => v.w != null).map((v) => v.w);
  return { dates, start: dates[0], kw: isoWeek(dates[0]), avg: ws.length ? avg(ws) : null, n: ws.length, vals };
}
/** Diese Woche gegen Vorwoche (Mo–So) – Veränderung in kg und % */
export function weightWeekCompare() {
  const cur = weekWeight(0), prev = weekWeight(-1);
  const diff = cur.avg != null && prev.avg != null ? cur.avg - prev.avg : null;
  const pct = diff != null ? (diff / prev.avg) * 100 : null;
  const goal = GOALS[profile().goal] || GOALS.bulk;
  return { cur, prev, diff, pct, corridor: goal.rate, inCorridor: pct != null && pct >= goal.rate[0] && pct <= goal.rate[1] };
}
export function weightWeeks(n = 8) {
  return Array.from({ length: n }, (_, i) => weekWeight(i - n + 1));
}
/** Kennzahlen: n Tage bis end, oder direkt eine Liste von Daten */
export function periodStats(n = 7, end = todayStr()) {
  const dates = Array.isArray(n) ? n : lastNDates(n, end);
  const logged = dates.filter((d) => all('log').some((e) => e.date === d));
  const tots = logged.map((d) => dayTotals(d));
  const days = dates.map((d) => get('days', d) || {});
  const ws = workouts().filter((w) => dates.includes(w.date));
  const sets = ws.reduce((s, w) => s + w.ex.reduce((a, e) => a + e.sets.filter(isWork).length, 0), 0);
  const supps = setting('supplements', []);
  const suppDays = supps.length ? days.filter((d) => d.supps && supps.every((s) => d.supps[s.id])).length : null;
  const lateCaf = dates.filter((d) => caffeineSummary(d).late.length).length;
  return {
    dates, loggedDays: logged.length,
    kcal: avg(tots.map((t) => t.kcal)), p: avg(tots.map((t) => t.p)), c: avg(tots.map((t) => t.c)), f: avg(tots.map((t) => t.f)),
    fib: avg(tots.map((t) => t.fib)), free: avg(tots.map((t) => t.free)), sat: avg(tots.map((t) => t.sat)),
    sleep: avg(days.map((d) => d.sleep?.h).filter(Boolean)), sleepQ: avg(days.map((d) => d.sleep?.q).filter(Boolean)),
    steps: avg(days.map((d) => stepsOf(d)).filter(Boolean)), water: avg(dates.map((d) => waterTotal(d)).filter(Boolean)),
    social: avg(days.map((d) => socialMin(d)).filter((v) => v != null)), socialDays: days.filter((d) => socialMin(d) != null).length,
    treadmill: days.filter((d) => d.cardio?.kmh).length,
    energy: avg(days.map((d) => d.mood?.energy).filter(Boolean)), mood: avg(days.map((d) => d.mood?.mood).filter(Boolean)), stress: avg(days.map((d) => d.mood?.stress).filter(Boolean)),
    workouts: ws.length, runs: ws.filter(isRun).length, runKm: sum(ws, (w) => w.run?.km), sets, cardio: dates.filter((d, i) => days[i].cardio || ws.some((w) => isRun(w) && w.date === d)).length, light: days.filter((d) => d.light).length,
    suppDays, lateCaf, weightAvg: avg(days.map((d) => d.weight).filter(Boolean)),
  };
}

/** Stagnation: Übungen des aktiven Plans ohne neues Bestes in den letzten 3 Einheiten (leichte Wochen zählen nicht) */
export function stagnating() {
  const ids = [...new Set(workouts().filter((w) => progOf(w) === activeProgramId()).slice(-30).flatMap((w) => w.ex.map((e) => e.ex)))];
  const out = [];
  for (const id of ids) {
    const h = exHistory(id).filter((x) => !x.light);
    if (h.length < 5) continue;
    const before = Math.max(...h.slice(0, -3).map((x) => x.best));
    const recent = Math.max(...h.slice(-3).map((x) => x.best));
    if (recent <= before * 1.005 && daysBetween(h[h.length - 1].date, todayStr()) <= 21) out.push(exById(id).name);
  }
  return out;
}

export function tips() {
  let s = periodStats(weekRange(0));
  if (s.loggedDays < 3) s = periodStats(weekRange(-1)); // Wochenanfang: letzte Woche (Mo–So) bewerten
  const t = targets();
  const l = lifestyle();
  const out = [];
  if (s.loggedDays >= 3) {
    if (s.p < t.p * 0.9) out.push({ e: 'bowl', t: `Eiweiß im Schnitt ${Math.round(t.p - s.p)} g unter Ziel. Eine Portion Skyr/Quark oder Hähnchen extra schließt die Lücke.` });
    if (s.kcal < t.kcal * 0.9) out.push({ e: 'bowl', t: `Im Schnitt ${Math.round(t.kcal - s.kcal)} kcal unter Ziel. Für Muskelaufbau lieber regelmäßig das Ziel treffen.` });
    if (s.fib < fiberTarget() - 8) out.push({ e: 'leaf', t: `Ballaststoffe nur ${Math.round(s.fib)} g. Haferflocken, Hülsenfrüchte, Beeren und Leinsamen helfen.` });
    if (s.free && s.kcal && s.free * 4 / s.kcal > 0.1) out.push({ e: 'alert', t: 'Freier Zucker über 10 % der Kalorien. Säfte und Süßes reduzieren.' });
  }
  if (s.sleep && s.sleep < l.sleepGoal - 0.5) out.push({ e: 'moon', t: `Schlaf im Schnitt ${s.sleep.toFixed(1).replace('.', ',')} h. Feste Schlafenszeit und Abendroutine helfen – Schlaf ist Teil des Trainings.` });
  if (s.steps && s.steps < stepsGoal() * 0.85) out.push({ e: 'steps', t: `Schritte im Schnitt ${Math.round(s.steps)}. Ein Spaziergang nach dem Essen bringt schnell 2.000 mehr.` });
  if (s.lateCaf >= 2) out.push({ e: 'coffee', t: `An ${s.lateCaf} Tagen Koffein nach dem Cutoff. Das kann den Tiefschlaf stören.` });
  if (s.water && s.water < t.water * 0.8) out.push({ e: 'drop', t: 'Du trinkst eher zu wenig. Eine Flasche in Sichtweite hilft.' });
  const ws = weekStats(todayStr());
  if (new Date().getDay() === 0 && ws.plants.length < 20) out.push({ e: 'leaf', t: `Diese Woche ${ws.plants.length} Pflanzensorten. Kräuter, Nüsse und Samen zählen auch.` });
  for (const name of stagnating().slice(0, 2)) out.push({ e: 'trendDown', t: `Stagnation bei ${name}: Schlaf und Kalorien prüfen, Technik/RIR ehrlich bewerten oder die Übung variieren.` });
  const wt = weightTrend();
  if (wt.advice && wt.advice.dir !== 0) out.push({ e: 'scale', t: wt.advice.text });
  return out;
}

/** Erfassungs-Serie (Tage in Folge mit Ernährungseinträgen). Tage mit krank/Pause unterbrechen sie nicht. */
export function logStreak() {
  const dates = new Set(all('log').map((e) => e.date));
  const off = offPeriods();
  let d = todayStr(), n = 0;
  if (!dates.has(d)) d = addDays(d, -1);
  while (dates.has(d) || offAt(d, off)) { if (dates.has(d)) n++; d = addDays(d, -1); }
  return n;
}
export { sum, parseDate };

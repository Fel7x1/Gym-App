// Gewohnheiten-Kalender (2.1.0): prüft jeden Tag aus den vorhandenen Einträgen, was geschafft wurde.
// Kreatin, Schritte, Schlaf, Eiweiß, Training oder Ruhetag. Nichts davon muss extra abgehakt werden.
import { all, get, setting, setSetting } from '../db.js';
import { targets, lifestyle, profile } from './settings.js';
import { stepsOf } from './activity.js';
import { workouts, activeWorkout, planNext, planRest } from './training.js';
import { isRun } from './programs.js';
import { offPeriods, offAt } from './offtime.js';
import { todayStr, addDays, daysBetween, weekStart, fmt, fmtMax } from '../util.js';

export const HABITS = [
  { k: 'creatine', name: 'Kreatin', short: 'Kreatin', color: '#63E6E2' },
  { k: 'steps', name: 'Schritte', short: 'Schritte', color: '#FF453A' },
  { k: 'sleep', name: 'Schlaf', short: 'Schlaf', color: '#7D7AFF' },
  { k: 'protein', name: 'Eiweiß', short: 'Eiweiß', color: '#FF9F0A' },
  { k: 'training', name: 'Training / Ruhetag', short: 'Training', color: '#30D158' },
];

/** Kreatin aus den Supplements: am Namen erkannt, sonst das für die Kreatin-Erinnerung gewählte */
export function creatineList() {
  const list = setting('supplements', []);
  const byName = list.filter((s) => /kreatin|creatin/i.test(s.name || ''));
  if (byName.length) return byName;
  const ids = setting('reminders', {}).creatineIds;
  return Array.isArray(ids) ? list.filter((s) => ids.includes(s.id)) : [];
}

/* ---------- Ziele mit Verlauf ---------- */
// Ändert sich ein Ziel, gilt das neue erst ab diesem Tag. Sonst würden alte Tage und der Rekord nachträglich kippen.
// 'habitGoals': [{from, g, since?}]. Der erste Eintrag gilt für alles davor und lässt sich am Tag der Einrichtung (since) noch korrigieren.
const goalsNow = () => {
  const l = lifestyle();
  return { p: targets().p, sleep: l.sleepGoal, steps: [l.stepsTarget, l.stepsStart, l.stepsStep, l.stepsStartDate || null], days: Number(profile().days) || 0 };
};
export function syncGoals(today = todayStr()) {
  const hist = setting('habitGoals', []);
  const g = goalsNow(), last = hist[hist.length - 1];
  if (last && JSON.stringify(last.g) === JSON.stringify(g)) return hist;
  if (last && (last.from === today || last.since === today)) last.g = g;
  else hist.push(last ? { from: today, g } : { from: '', since: today, g });
  setSetting('habitGoals', hist);
  return hist;
}
function goalsAt(hist, date) {
  let g = hist[0].g;
  for (const x of hist) if (x.from <= date) g = x.g;
  const [target, start, step, since] = g.steps;
  const steps = since ? Math.min(target, start + Math.max(0, Math.floor(daysBetween(since, date) / 7)) * step) : target;
  return { protein: Math.round(g.p) || 0, sleepMin: Math.round((g.sleep || 0) * 60), steps, rest: Math.max(0, 7 - g.days), days: g.days };
}

const hm = (min) => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`;

/**
 * Auswertung aller Tage. day(date) → {date, state, off, rows: [{k, name, st, detail, gap}], ok}
 *   st: 'ok' geschafft, 'miss' gefehlt, 'open' heute noch offen
 *   state: 'full' alle, 'good' genug für die Serie, 'low' zu wenig, 'off' krank/Pause, 'none' vor dem ersten Eintrag oder in der Zukunft
 */
export function habitIndex({ today = todayStr(), periods = offPeriods() } = {}) {
  const hist = syncGoals(today);
  const cre = creatineList();
  const habits = HABITS.filter((x) => x.k !== 'creatine' || cre.length);
  const total = habits.length, need = Math.ceil(total * 0.6); // 3 von 5 (ohne Kreatin 3 von 4)

  // Einmal durch alle Einträge, statt für jeden Tag neu zu suchen
  const protein = new Map(), byDate = new Map();
  let first = null;
  const seen = (d) => { if (d && d <= today && (!first || d < first)) first = d; };
  for (const e of all('log')) { protein.set(e.date, (protein.get(e.date) || 0) + (e.food?.per?.p || 0) * (e.g || 0) / 100); seen(e.date); }
  for (const w of workouts()) { if (!byDate.has(w.date)) byDate.set(w.date, []); byDate.get(w.date).push(w); seen(w.date); }
  for (const d of all('days')) if (d.sleep?.h || stepsOf(d) || Object.values(d.supps || {}).some(Boolean)) seen(d.id);

  /** Der wievielte Tag ohne Training ist das in dieser Woche? (kranke Tage zählen nicht) */
  const restNo = (date) => {
    let n = 0;
    for (let d = weekStart(date); d <= date; d = addDays(d, 1)) if (d >= first && !byDate.has(d) && !offAt(d, periods)) n++;
    return n;
  };

  const check = {
    creatine(d, isToday) {
      const x = cre.find((s) => d.supps?.[s.id]);
      if (!x) return { st: isToday ? 'open' : 'miss', detail: isToday ? 'noch nicht abgehakt' : 'nicht abgehakt' };
      const dose = x.perUnit != null && x.unit ? `${fmtMax(x.perUnit * (x.units || 1), 1)} ${x.unit} ` : '';
      return { st: 'ok', detail: dose + 'genommen' };
    },
    steps(d, isToday, g) {
      const v = stepsOf(d);
      if (v >= g.steps) return { st: 'ok', detail: `${fmt(v)} Schritte` };
      if (isToday) return { st: 'open', detail: v ? `${fmt(v)} bisher · Ziel ${fmt(g.steps)}` : `Ziel ${fmt(g.steps)}`, gap: v ? `noch ${fmt(g.steps - v)}` : '' };
      return v ? { st: 'miss', detail: `${fmt(v)} von ${fmt(g.steps)}`, gap: `${fmt(g.steps - v)} fehlten` } : { st: 'miss', detail: 'nicht eingetragen' };
    },
    sleep(d, isToday, g) {
      const v = d.sleep?.h ? Math.round(d.sleep.h * 60) : 0;
      if (v && v >= g.sleepMin) return { st: 'ok', detail: `${hm(v)} h` };
      if (!v) return { st: isToday ? 'open' : 'miss', detail: isToday ? 'noch nicht eingetragen' : 'nicht eingetragen' };
      return { st: 'miss', detail: `${hm(v)} von ${hm(g.sleepMin)} h`, gap: `${g.sleepMin - v} Min. fehlten` };
    },
    protein(d, isToday, g) {
      const v = Math.round(protein.get(d.id) || 0);
      if (v && v >= g.protein) return { st: 'ok', detail: `${fmt(v)} g` };
      if (isToday) return { st: 'open', detail: v ? `${fmt(v)} g bisher · Ziel ${fmt(g.protein)} g` : `Ziel ${fmt(g.protein)} g`, gap: v ? `noch ${fmt(g.protein - v)} g` : '' };
      return v ? { st: 'miss', detail: `${fmt(v)} von ${fmt(g.protein)} g`, gap: `${fmt(g.protein - v)} g fehlten` } : { st: 'miss', detail: 'nichts eingetragen' };
    },
    // Es gibt keinen festen Wochenplan: Wer 4 Tage pro Woche trainieren will, hat 3 Ruhetage frei. Erst weitere Tage ohne Training fehlen.
    training(d, isToday, g) {
      const ws = byDate.get(d.id);
      if (ws) return { st: 'ok', detail: `${ws.map((w) => w.name).join(', ')} ${ws.some(isRun) ? 'erledigt' : 'trainiert'}`, workouts: ws };
      const n = restNo(d.id);
      if (isToday) {
        const act = activeWorkout(), next = planNext(today)?.day;
        if (act) return { st: 'open', detail: `${act.name} läuft gerade` };
        if (planRest(today)) return { st: 'open', detail: n <= g.rest ? 'Laut Plan frei, zählt heute als Ruhetag' : 'Laut Plan frei' };
        const name = next ? `${next.name} steht an` : 'Noch kein Training';
        return { st: 'open', detail: n <= g.rest ? `${name}, sonst zählt heute als Ruhetag` : name };
      }
      if (n <= g.rest) return { st: 'ok', detail: g.rest < 7 ? `Ruhetag (${n} von ${g.rest} diese Woche)` : 'Ruhetag' };
      return { st: 'miss', detail: g.rest ? `kein Training, ${g.rest === 1 ? 'der Ruhetag war' : `alle ${g.rest} Ruhetage waren`} schon genutzt` : 'nicht trainiert' };
    },
  };

  const memo = new Map();
  function day(date) {
    if (memo.has(date)) return memo.get(date);
    const isToday = date === today, off = offAt(date, periods);
    let out;
    if (!first && !isToday || date > today || (first && date < first)) out = { date, state: off ? 'off' : 'none', off, rows: [], ok: 0, isToday };
    else {
      const d = get('days', date) || { id: date }, g = goalsAt(hist, date);
      const rows = habits.map((x) => ({ ...x, gap: '', ...check[x.k](d, isToday, g) }));
      const ok = rows.filter((r) => r.st === 'ok').length;
      out = { date, off, rows, ok, isToday, goals: g, state: off ? 'off' : ok === total ? 'full' : ok >= need ? 'good' : 'low' };
    }
    memo.set(date, out);
    return out;
  }

  /** Tage in Folge mit mindestens need Gewohnheiten. Krank/Pause wird übersprungen, heute zählt erst, wenn es reicht. */
  function streak() {
    let run = 0, best = 0;
    if (first) for (let d = first; d < today; d = addDays(d, 1)) {
      const x = day(d);
      if (x.off) continue;
      run = x.ok >= need ? run + 1 : 0;
      if (run > best) best = run;
    }
    const t = day(today);
    if (!t.off && t.ok >= need) run++;
    return { cur: run, best: Math.max(best, run) };
  }

  /** Monatsbilanz über abgeschlossene Tage (ohne heute, ohne krank/Pause) */
  function month(dates) {
    const ds = dates.filter((d) => first && d >= first && d < today).map(day).filter((x) => !x.off);
    const per = habits.map((x, i) => ({ ...x, ok: ds.filter((y) => y.rows[i].st === 'ok').length, n: ds.length }));
    const missed = per.filter((x) => x.n - x.ok > 0).sort((a, b) => a.ok - b.ok).slice(0, 2).map((x) => ({ ...x, miss: x.n - x.ok }));
    return { n: ds.length, per, missed };
  }
  return { today, first, habits, total, need, day, streak, month };
}

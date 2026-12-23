// „Mein Tag“ (2.2.0): tägliche Checkliste mit Morgen, Tag und Abend.
// Plan: Einstellung 'myDay' = [{id, sec, name, sub?, at?, opt?, days?, link?, arg?, icon?, since?}]
//   sec: 'm' Morgen, 'd' Tag, 'e' Abend. at: Minuten nach dem Aufstehen (m) oder vor dem Schlafen (e).
//   opt: „Kann“ (Bonus, zählt nicht zum Tagesziel). days: Wochentage 0 (Mo) bis 6 (So), fehlt = jeden Tag.
//   link: Der Punkt liest einen vorhandenen Eintrag und hakt sich damit selbst ab (siehe READ).
// Haken: Tageswert day.myDay = {[id]: true | 'rest'}. Was die App schon weiß, wird nicht doppelt gespeichert.
import { all, get, day, updDay, setting, setSetting } from '../db.js';
import { lifestyle, mealById, targets, stepsGoal, profile } from './settings.js';
import { mealEntries, dayTotals } from './nutrition.js';
import { stepsOf } from './activity.js';
import { planRest } from './training.js';
import { creatineList } from './habits.js';
import { offAt } from './offtime.js';
import { waterTotal } from '../views/lifestyle.js';
import { todayStr, nightDate, timeToMin, weekdayIdx, weekDates } from '../util.js';

export const SECTIONS = [
  { k: 'm', name: 'Morgen', icon: 'sunrise' },
  { k: 'd', name: 'Tag', icon: 'sun' },
  { k: 'e', name: 'Abend', icon: 'moon' },
];

/** Startliste. Alles lässt sich in der App ändern, löschen und ergänzen. */
export const DEFAULT_PLAN = [
  { id: 'wiegen', sec: 'm', at: 0, name: 'Wiegen und Schlaf', link: 'morning' },
  { id: 'glas', sec: 'm', at: 5, name: '500 ml Wasser', link: 'drink', arg: 500 },
  { id: 'bett', sec: 'm', at: 10, name: 'Bett machen', sub: 'und kurz durchlüften' },
  { id: 'licht', sec: 'm', at: 15, name: 'Morgenlicht', sub: '10 Min. nach draußen', link: 'light' },
  { id: 'aufrecht', sec: 'm', at: 30, name: 'Aufrecht in den Tag', link: 'routine', arg: 'tpl-aufrecht-in-den-tag-kurz' },
  { id: 'dusche', sec: 'm', at: 40, name: 'Kalt duschen', sub: 'zum Schluss 30 Sekunden', opt: true },
  { id: 'fruehstueck', sec: 'm', at: 50, name: 'Frühstück', link: 'meal', arg: 'fr' },
  { id: 'training', sec: 'd', name: 'Training', link: 'training' },
  { id: 'kreatin', sec: 'd', name: 'Kreatin', link: 'creatine' },
  { id: 'schritte', sec: 'd', name: 'Schritte', link: 'steps' },
  { id: 'eiweiss', sec: 'd', name: 'Eiweiß', link: 'protein' },
  { id: 'wasser', sec: 'd', name: 'Wasser', link: 'water' },
  { id: 'spazieren', sec: 'd', name: 'Spazieren', sub: '20 Min.', opt: true, icon: 'walk' },
  { id: 'vorbereiten', sec: 'e', at: 105, name: 'Morgen vorbereiten', sub: 'Tasche, Essen, Kleidung' },
  { id: 'dehnen', sec: 'e', at: 90, name: 'Dehnen', link: 'routine', arg: 'tpl-abend-ganzkoerper', opt: true },
  { id: 'abendcheck', sec: 'e', at: 70, name: 'Abend-Check', link: 'evening' },
  { id: 'dimmen', sec: 'e', at: 60, name: 'Licht dimmen', sub: 'Schlafzimmer auf 18 °C' },
  { id: 'handyweg', sec: 'e', at: 45, name: 'Handy weg und lesen', sub: 'letzter Haken des Tages' },
];

export const myPlan = () => setting('myDay', DEFAULT_PLAN);
export const savePlan = (list) => setSetting('myDay', list);

/** Haken setzen (true, beim Training auch 'rest' für Ruhetag) oder entfernen */
export function setTick(date, id, value) {
  const ticks = { ...day(date).myDay };
  if (value) ticks[id] = value; else delete ticks[id];
  updDay(date, { myDay: ticks });
}

const goal = (now, target) => ({ ok: target > 0 && now >= target, now, target, fixed: true });
/**
 * Verbundene Einträge lesen: (Tageswerte, Punkt) → {ok, now?, target?, fixed?} oder null.
 *   fixed: lässt sich nicht von Hand abhaken, nur eintragen
 *   null: Den Eintrag gibt es nicht mehr (z. B. gelöschte Routine), dann wird von Hand abgehakt
 */
const READ = {
  morning: (d) => ({ ok: !!d.weight && !!d.sleep?.h, fixed: true }),
  light: (d) => ({ ok: !!d.light }),
  drink: (d, x) => ({ ok: waterTotal(d.id) >= x.arg }),
  meal: (d, x) => (mealById(x.arg) ? { ok: mealEntries(d.id, x.arg).length > 0 } : null),
  routine: (d, x) => (get('routines', x.arg) ? { ok: (d.mind || []).some((r) => r.rid === x.arg && r.full !== false) } : null),
  evening: (d) => ({ ok: [d.social, d.read, d.evMood, d.gamed].every((v) => v != null) }),
  training: (d, x) => {
    const trained = all('workouts').some((w) => w.date === d.id);
    return { ok: trained || !!restDay(d, x.id), rest: !trained && restDay(d, x.id), fixed: true };
  },
  creatine: (d) => { const list = creatineList(); return { ok: list.some((s) => d.supps?.[s.id]), hidden: !list.length }; },
  supp: (d, x) => (setting('supplements', []).some((s) => s.id === x.arg) ? { ok: !!d.supps?.[x.arg] } : null),
  steps: (d) => goal(stepsOf(d) || 0, stepsGoal()),
  protein: (d) => goal(Math.round(dayTotals(d.id).p), targets().p),
  water: (d) => goal(waterTotal(d.id), targets().water),
};
/** 'set' von Hand eingetragen, 'plan' laut Trainingsplan frei, 'week' weil das Wochenziel schon geschafft ist, sonst null */
function restDay(d, id) {
  if (d.myDay?.[id] === 'rest') return 'set';
  const free = planRest(d.id); // Pläne mit festen Wochentagen (2.3.0)
  if (free != null) return free ? 'plan' : null;
  const need = Number(profile().days) || 0;
  return need && trainedDays(d.id) >= need ? 'week' : null;
}
/** Trainingstage in dieser Woche vor diesem Datum */
export function trainedDays(date) {
  const week = new Set(weekDates(date).filter((x) => x < date));
  return new Set(all('workouts').filter((w) => week.has(w.date)).map((w) => w.date)).size;
}

/** Punkt mit Stand an diesem Tag */
function withState(x, date) {
  const d = day(date), mark = !!d.myDay?.[x.id];
  const read = x.link ? READ[x.link]?.(d, x) : null;
  if (!read) return { ...x, link: null, ok: mark, mark };
  return { ...x, ...read, ok: read.ok || (mark && !read.fixed), mark };
}
const onDay = (x, date) => !x.days || x.days.includes(weekdayIdx(date));

const MORNING_GRACE = 180; // so lange nach dem letzten Morgenpunkt zeigt der Ring noch den Morgen

/**
 * Stand der Liste: {date, off, wake, planned, bed, secs: [{k, name, icon, items, must, ok}], cur, next, due, ok, must}
 *   wake: heute aufgestanden, planned: übliche Aufstehzeit, bed: Schlafenszeit
 *   cur: Abschnitt, den der Ring zählt. next: nächster offener Punkt darin. due: Er ist jetzt dran.
 *   Uhrzeiten in Minuten ab 0 Uhr des Listentages (nach Mitternacht also über 1440).
 */
export function dayPlan(now = new Date()) {
  const date = nightDate(now), life = lifestyle(), off = offAt(date);
  const clock = now.getHours() * 60 + now.getMinutes() + (date === todayStr(now) ? 0 : 1440);
  // Später aufgestanden (laut Morgen-Check)? Dann verschiebt sich der ganze Morgen.
  const planned = timeToMin(life.wake) ?? 390;
  const wake = timeToMin(day(date).sleep?.wake) ?? planned;
  let bed = timeToMin(life.bedtime) ?? 1350;
  if (bed < 720) bed += 1440;

  const list = myPlan().filter((x) => onDay(x, date)).map((x) => withState(x, date)).filter((x) => !x.hidden);
  const secs = SECTIONS.map((s) => {
    const items = list.filter((x) => x.sec === s.k).map((x) => (s.k === 'd' ? x : { ...x, time: s.k === 'm' ? wake + (x.at || 0) : bed - (x.at || 0) }));
    if (s.k !== 'd') items.sort((a, b) => a.time - b.time);
    const must = items.filter((x) => !x.opt);
    return { ...s, items, must: must.length, ok: must.filter((x) => x.ok).length };
  });
  const cur = current(secs, clock);
  const next = cur && cur.k !== 'd' && !off ? cur.items.find((x) => !x.opt && !x.ok) || null : null;
  return {
    date, off, wake, planned, bed, secs, cur, next, due: !!next && next.time <= clock,
    ok: secs.reduce((n, s) => n + s.ok, 0), must: secs.reduce((n, s) => n + s.must, 0),
  };
}
/** Morgen, bis alles erledigt oder er lange vorbei ist, dann Tag, ab dem ersten Abendpunkt Abend */
function current([m, d, e], clock) {
  if (e.must && clock >= e.items[0].time) return e;
  const open = m.ok < m.must;
  if (open && clock < m.items[m.items.length - 1].time + MORNING_GRACE) return m;
  if (d.must) return d;
  if (m.must && !open) return m;
  return e.must ? e : m.must ? m : null;
}

/** Alle Muss-Punkte vom Abend geschafft? Dann ist auch die Abendroutine erledigt. */
export function eveningDone(date) {
  if (day(date).evening) return true;
  const must = myPlan().filter((x) => x.sec === 'e' && !x.opt && onDay(x, date)).map((x) => withState(x, date)).filter((x) => !x.hidden);
  return must.length > 0 && must.every((x) => x.ok);
}

/** Für den Analyse-Export: wie oft jeder Punkt an den Tagen geschafft war, an denen die Liste benutzt wurde */
export function planStats(dates) {
  const used = dates.filter((d) => Object.keys(day(d).myDay || {}).length && !offAt(d));
  return { days: used.length, rows: myPlan().map((x) => {
    const ds = used.filter((d) => onDay(x, d) && !(x.since > d));
    return { name: x.name, opt: !!x.opt, n: ds.length, ok: ds.filter((d) => withState(x, d).ok).length };
  }).filter((x) => x.n) };
}

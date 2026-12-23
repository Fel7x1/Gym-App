// Krank / Pause (2.1.0): Zeiträume, in denen nichts zählt. Die Serie bleibt stehen, die Bilanz lässt die Tage aus.
// Gespeichert als Einstellung 'offTime': [{kind: 'krank'|'pause', from: 'YYYY-MM-DD', to: 'YYYY-MM-DD' | null, plan?}], to = null heißt „Ende offen“.
// plan (2.3.0): Id des Trainingsplans, dessen Wochen in dieser Zeit mitpausieren.
import { setting, setSetting } from '../db.js';
import { todayStr, addDays, daysBetween } from '../util.js';

export const OFF_KINDS = {
  krank: { label: 'Krank', icon: 'thermo', back: 'Wieder fit' },
  pause: { label: 'Pause', icon: 'pauseLine', back: 'Weiter geht’s' },
};

export const offPeriods = () => setting('offTime', []).filter((p) => p && OFF_KINDS[p.kind] && p.from).sort((a, b) => (a.from < b.from ? -1 : 1));
const covers = (p, date) => p.from <= date && (p.to == null || p.to >= date);

/** 'krank' | 'pause' | null an diesem Tag. Bei „Ende offen“ gelten Tage nach heute noch nicht als markiert. */
export function offAt(date, periods = offPeriods()) {
  const p = periods.find((x) => covers(x, date));
  if (!p || (p.to == null && date > p.from && date > todayStr())) return null;
  return p.kind;
}
/** Zeitraum rund um einen Tag: {kind, from, to, n: der wievielte Tag, len: Länge oder null bei „Ende offen“} */
export function offRun(date, periods = offPeriods()) {
  const p = periods.find((x) => covers(x, date));
  return p ? { ...p, n: daysBetween(p.from, date) + 1, len: p.to ? daysBetween(p.from, p.to) + 1 : null } : null;
}
/** „Tag 1 von 3“, bei offenem Ende nur „Tag 2“, bei einem einzelnen Tag „1 Tag“ */
export function offText(run) {
  if (run.len === 1) return '1 Tag';
  return `Tag ${run.n}${run.len ? ` von ${run.len}` : ''}`;
}
/** Als Nächstes geplanter Zeitraum (Beginn nach heute) */
export const plannedOff = (today = todayStr()) => offPeriods().find((p) => p.from > today) || null;

/** Zeitraum aus der Liste ausschneiden (Reste davor und danach bleiben) */
function cut(periods, from, to) {
  const out = [];
  for (const p of periods) {
    if ((p.to != null && p.to < from) || (to != null && p.from > to)) { out.push(p); continue; }
    if (p.from < from) out.push({ ...p, to: addDays(from, -1) });
    if (to != null && (p.to == null || p.to > to)) out.push({ ...p, from: addDays(to, 1) });
  }
  return out;
}
/** Sortieren und direkt aneinander grenzende Zeiträume gleicher Art verbinden */
function join(periods) {
  const out = [];
  for (const p of [...periods].sort((a, b) => (a.from < b.from ? -1 : 1))) {
    const last = out[out.length - 1];
    if (last && last.kind === p.kind && last.plan === p.plan && last.to != null && addDays(last.to, 1) === p.from) last.to = p.to;
    else out.push({ kind: p.kind, from: p.from, to: p.to ?? null, ...(p.plan ? { plan: p.plan } : {}) });
  }
  return out;
}
/** Liste, wie sie nach dem Eintragen aussähe (auch für die Vorschau im Blatt). old = Zeitraum, der dabei ersetzt wird. */
export function withOff({ kind, from, to = null, plan }, old = null) {
  let ps = offPeriods();
  if (old) ps = cut(ps, old.from, old.to);
  return join([...cut(ps, from, to), { kind, from, to, plan }]);
}
/** Liste ohne diesen Zeitraum */
export const withoutOff = ({ from, to }) => join(cut(offPeriods(), from, to));
export function setOff(p, old = null) { setSetting('offTime', withOff(p, old)); }
/** Zeitraum oder einzelnen Tag wieder freigeben */
export function clearOff(from, to = from) { setSetting('offTime', withoutOff({ from, to })); }
/** „Wieder fit“: Ab heute zählt alles wieder normal */
export function endOff(today = todayStr()) {
  const run = offRun(today);
  if (run) clearOff(today, run.to);
}

// Trainingspläne (2.3.0): mehrere Pläne, genau einer ist aktiv. Jeder hat eigene Trainingstage, Gewichte und Rekorde.
// Einstellung 'programs': [{id, name, note?, gone?, cyc?}]. Trainingstage (Store 'plans') und Trainings tragen prog = id.
//   Fehlt prog, gehört der Eintrag zum ersten Plan (BASE). So passen alle Daten und Backups von vor 2.3.0 ohne Umbau.
// Einstellung 'activeProgram': {id, since?, next?: {id, on}}. next: Plan wechselt an diesem Tag von selbst.
// Wochenplanung cyc (optional):
//   start:  gewünschter Starttag. Woche 1 beginnt am ersten Montag ab dann, Tage davor sind die „Vorwoche“.
//   stages: Stufen [{id, name, sets?: {m: 'abs'|'rel', n}, reps?: [min, max], rir?: [von, bis?], light?, load?, test?, gate?}]
//           light: Entlastung (load % weniger Gewicht, zählt nicht für die Steigerung). test: 1. Satz schwer, Rest leicht.
//           gate: Diese Stufe gilt erst nach Freigabe, bis dahin bleibt die vorige.
//   weeks:  [{st: Stufen-Id, rir?: [von, bis?], note?}], eine Zeile je Woche
//   pauses: [{from, to|null}], ok: {[Stufe]: {at, hold: [Übungs-Ids, die auf der alten Stufe bleiben]}}, later: {[Stufe]: Datum}
import { all, setting, setSetting, put, del } from '../db.js';
import { todayStr, addDays, weekStart, uid } from '../util.js';
import { offPeriods } from './offtime.js';

export const BASE = 'base';
export const progOf = (x) => x?.prog || BASE;

/** Name für den Plan aus der Zeit vor 2.3.0, abgeleitet aus seinen Trainingstagen */
function baseName(days) {
  const has = (re) => days.some((d) => re.test(d.name || ''));
  return has(/push/i) && has(/pull/i) ? 'Push Pull Legs' : 'Mein Plan';
}
function stored() {
  const list = [...setting('programs', [])];
  const legacy = all('plans').filter((d) => !d.prog);
  if (!list.some((p) => p.id === BASE) && (legacy.length || !list.length)) list.unshift({ id: BASE, name: baseName(legacy) });
  return list;
}
export const programs = () => stored().filter((p) => !p.gone);
export const programById = (id) => stored().find((p) => p.id === id) || null;
export const programName = (id) => programById(id)?.name || 'Früherer Plan';
/** Änderung speichern: gibt den gespeicherten Plan zurück */
export function saveProgram(p) {
  const list = stored(), i = list.findIndex((x) => x.id === p.id);
  if (i >= 0) list[i] = p; else list.push(p);
  setSetting('programs', list);
  return p;
}

/* ---------- Aktiver Plan ---------- */
function activeState(today = todayStr()) {
  const st = setting('activeProgram', {}), list = programs();
  const ok = (id) => list.some((p) => p.id === id);
  if (st.next && ok(st.next.id) && st.next.on <= today) return { id: st.next.id, since: st.next.on, next: null };
  return { id: ok(st.id) ? st.id : list[0]?.id || BASE, since: st.since || null, next: st.next && ok(st.next.id) ? st.next : null };
}
export const activeProgramId = () => activeState().id;
export const activeProgram = () => programById(activeProgramId()) || { id: BASE, name: 'Mein Plan' };
/** Seit wann dieser Plan aktiv ist (null = schon immer) */
export const activeSince = () => activeState().since;
/** Geplanter Wechsel: {id, on} oder null */
export const nextProgram = () => activeState().next;
export function activate(id) { setSetting('activeProgram', { id, since: todayStr(), next: null }); }
export function scheduleProgram(id, on) { const s = activeState(); setSetting('activeProgram', { id: s.id, since: s.since, next: id ? { id, on } : null }); }

/* ---------- Trainingstage ---------- */
export const planDays = (id = activeProgramId()) => all('plans').filter((d) => progOf(d) === id).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
export const isRun = (x) => x?.kind === 'run';

export function createProgram({ name, copy = null }) {
  const src = copy && programById(copy);
  const p = { id: uid(), name };
  if (src?.note) p.note = src.note;
  if (src?.cyc) { const { ok, later, ...cyc } = structuredClone(src.cyc); p.cyc = { ...cyc, pauses: [], start: nextMonday() }; }
  saveProgram(p);
  if (src) for (const d of planDays(copy)) addDay(p.id, structuredClone(d));
  return p;
}
export function addDay(prog, { id, u, ...d }) {
  return put('plans', { ...d, prog, order: planDays(prog).length, items: (d.items || []).map((it) => ({ ...it, id: uid() })) });
}
/** Plan löschen: Trainingstage weg, der Name bleibt für die gespeicherten Trainings erhalten */
export function removeProgram(id) {
  for (const d of planDays(id)) del('plans', d.id);
  const { cyc, note, ...p } = programById(id);
  saveProgram({ ...p, gone: true });
}

/* ---------- Wochenplanung ---------- */
export const nextMonday = (d = todayStr()) => (weekStart(d) === d ? d : addDays(weekStart(d), 7));
/** Ab so vielen Pausentagen (Mo bis So) zählt eine Woche nicht und wird wiederholt */
export const SKIP_DAYS = 4;

/** Alle Pausen eines Plans: eigene und die aus „Krank oder Pause“, bei denen der Plan mitpausiert */
function pausesOf(p, off) {
  return [...(p.cyc.pauses || []), ...off.filter((x) => x.plan === p.id).map(({ from, to, kind }) => ({ from, to, kind }))];
}
/** Kalenderwochen des Plans: [{n, monday, skip}]. skip: Woche fiel in eine Pause und kommt danach noch einmal. */
export function planWeeks(p, { today = todayStr(), off = offPeriods() } = {}) {
  const ps = pausesOf(p, off), out = [];
  const paused = (d) => ps.some((x) => x.from <= d && (x.to ?? today) >= d);
  for (let c = nextMonday(p.cyc.start), n = 1; n <= p.cyc.weeks.length && out.length < 300; c = addDays(c, 7)) {
    let k = 0;
    for (let i = 0; i < 7; i++) if (paused(addDays(c, i))) k++;
    const skip = k >= SKIP_DAYS;
    out.push({ n, monday: c, skip });
    if (!skip) n++;
  }
  return out;
}
export const planEnd = (weeks) => addDays(weeks[weeks.length - 1].monday, 6);

/**
 * Stand der Wochenplanung an einem Tag, null ohne Planung.
 *   state: 'before' noch nicht gestartet, 'pre' Vorwoche, 'run' läuft, 'done' geschafft
 *   n von total, week: Zeile aus cyc.weeks, planned: geplante Stufe, stage: geltende Stufe, gate: Stufe, die auf Freigabe wartet
 *   pause: laufende Pause {from, to, kind?}
 */
export function planState(p = activeProgram(), date = todayStr(), opt = {}) {
  if (!p?.cyc?.weeks?.length) return null;
  const { cyc } = p, weeks = planWeeks(p, opt), total = cyc.weeks.length;
  const base = { p, total, weeks, start: cyc.start, monday: weeks[0].monday, end: planEnd(weeks) };
  base.pause = pausesOf(p, opt.off || offPeriods()).find((x) => x.from <= date && (x.to == null || x.to >= date)) || null;
  if (date < cyc.start && date < weeks[0].monday) return { ...base, state: 'before', n: 0 };
  if (date > base.end) return { ...base, state: 'done', n: total };
  const cur = weeks.find((w) => date <= addDays(w.monday, 6));
  const pre = date < cur.monday, week = cyc.weeks[cur.n - 1];
  const planned = stageById(cyc, week.st), stage = stageAt(cyc, cur.n - 1);
  return { ...base, state: pre ? 'pre' : 'run', n: cur.n, skip: cur.skip, week, planned, stage, gate: planned.gate && !cyc.ok?.[planned.id] ? planned : null };
}
export const stageById = (cyc, id) => cyc.stages.find((s) => s.id === id) || cyc.stages[0];
/** Geltende Stufe in Woche i (ab 0), für eine Übung: Ohne Freigabe gilt weiter die letzte Stufe davor. */
export function stageAt(cyc, i, itemId = null) {
  for (let k = i; k >= 0; k--) {
    const s = stageById(cyc, cyc.weeks[k].st);
    if (k < i && (s.light || s.test)) continue;
    const ok = cyc.ok?.[s.id];
    if (s.gate && (!ok || (itemId && ok.hold?.includes(itemId)))) continue;
    return s;
  }
  return cyc.stages.find((s) => !s.gate && !s.light && !s.test) || cyc.stages[0];
}

/** Übung mit den Werten einer Stufe. Eigener Wert der Übung geht vor Regel der Stufe, die geht vor Grundwert. null = entfällt. */
export function applyStage(it, s, week = null) {
  const own = it.st?.[s?.id] || {};
  if (own.off) return null;
  const { st, ...out } = it;
  const n = s?.sets;
  out.sets = own.sets ?? (n ? Math.max(1, n.m === 'rel' ? (it.sets || 3) + n.n : n.n) : it.sets);
  const reps = own.reps || s?.reps;
  if (reps) [out.rmin, out.rmax] = reps;
  const rir = week?.rir || own.rir || s?.rir;
  if (rir) { out.rir = rir[0]; if (rir[1] > rir[0]) out.rirHi = rir[1]; else delete out.rirHi; }
  if (own.ex) { out.ex = own.ex; delete out.alt; }
  return out;
}
/** Übungen eines Trainingstags mit den Werten, die in dieser Woche gelten */
export function dayItems(day, ps = planState(programById(progOf(day)))) {
  const items = day?.items || [];
  if (!ps?.week) return items;
  const { cyc } = ps.p;
  return items.map((it) => applyStage(it, stageAt(cyc, ps.n - 1, it.id), ps.week)).filter(Boolean);
}
/** Minuten eines geplanten Laufs in dieser Woche */
export function runMinutes(day, ps = planState(programById(progOf(day)))) {
  return (ps?.week && day.run?.weeks?.[ps.n - 1]) || day.run?.min || null;
}
/** Arbeitssätze pro Woche in einer Stufe */
export const stageSets = (days, s) => days.reduce((a, d) => a + (d.items || []).reduce((b, it) => b + (applyStage(it, s)?.sets || 0), 0), 0);

/* ---------- Plan pausieren ---------- */
export function pausePlan(p, from, to = null) {
  const cur = programById(p.id);
  const rest = (cur.cyc.pauses || []).filter((x) => x.to != null && x.to < from);
  saveProgram({ ...cur, cyc: { ...cur.cyc, pauses: [...rest, { from, to }] } });
}
/** Ab heute geht es weiter. Geplante Pausen in der Zukunft entfallen auch. */
export function resumePlan(p, today = todayStr()) {
  const cur = programById(p.id), last = addDays(today, -1);
  const pauses = (cur.cyc.pauses || []).filter((x) => x.from < today).map((x) => (x.to == null || x.to >= today ? { ...x, to: last } : x));
  saveProgram({ ...cur, cyc: { ...cur.cyc, pauses } });
}

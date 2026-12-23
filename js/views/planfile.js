// Plan aus Datei öffnen (2.3.0): liest eine JSON-Datei mit einem fertigen Trainingsplan. Die Datei bleibt auf dem Gerät.
// Aufbau: {app: 'gym-app', type: 'plan', v: 1, name, note?, start?, exercises: [{id: 'px-…', name, primary, secondary, equip, inc, note, uni?}],
//   stages: [...], weeks: [...] (wie cyc in core/programs.js), days: [{name, wd?, note?, items: [{ex, sets, rmin, rmax, rir, rirHi?, rest, note?, alt?, st?}]} | {name, wd?, kind: 'run', run, note?}]}
import { h, icon, sheet, toast, haptic } from '../ui.js';
import { get, put } from '../db.js';
import { uid, WD, fmt, parseDate, todayStr } from '../util.js';
import { MUSCLES } from '../data/exercises.js';
import { programs, saveProgram, addDay, planState, nextMonday, isRun } from '../core/programs.js';
import { allExercises, setUni } from '../core/training.js';
import { RUN_TYPES } from '../core/runs.js';
import { chooseActive, spanText } from './programs.js';
import { go } from '../router.js';

export const isPlanFile = (json) => json?.app === 'gym-app' && json.type === 'plan';

/* ---------- Prüfen: nur bekannte Felder, sinnvolle Werte ---------- */
const text = (v, max = 400) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const int = (v, lo, hi, def = null) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : def);
const range = (v, lo, hi) => { const a = int(v?.[0], lo, hi), b = int(v?.[1], lo, hi); return a == null ? null : b != null && b > a ? [a, b] : [a]; };
const list = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v != null && v !== '' && v !== false));
const muscles = (v) => list(v, 6).filter((m) => typeof m === 'string' && Object.hasOwn(MUSCLES, m));
const fail = (msg) => { throw new Error(msg); };

export function readPlan(json) {
  if (json?.app === 'gym-app' && json.data) fail('Das ist ein Backup. Öffne es unter Mehr, Backup & Sync.');
  if (!isPlanFile(json)) fail('Das ist keine Plan-Datei der Gym-App.');
  if (json.v > 1) fail('Diese Plan-Datei braucht eine neuere Version der App.');
  const exercises = list(json.exercises, 100).map((e) => ({ ...exercise(e), uni: !!e?.uni })).filter((e) => /^px-[\w-]{1,60}$/.test(e.id) && e.name && e.primary.length);
  const known = new Map([...exercises, ...allExercises()].map((e) => [e.id, e])); // schon Vorhandenes geht vor
  const stages = list(json.stages, 20).filter((s) => /^[\w-]{1,20}$/.test(s?.id)).map((s) => clean({
    id: s.id, name: text(s.name, 40) || s.id, rir: range(s.rir, 0, 10), light: !!s.light, test: !!s.test && !s.light, gate: !!s.gate && !s.light,
    sets: ['abs', 'rel'].includes(s.sets?.m) && Number.isFinite(s.sets.n) ? { m: s.sets.m, n: int(s.sets.n, -10, 20) } : null,
    reps: pair(s.reps), load: s.light || s.test ? int(s.load, 0, 80, 10) : null,
  }));
  const ids = new Set(stages.map((s) => s.id));
  const weeks = stages.length ? list(json.weeks, 60).map((w, i) => (ids.has(w?.st) ? clean({ st: w.st, rir: range(w.rir, 0, 10), note: text(w.note, 200) }) : fail(`Woche ${i + 1} in der Datei hat keine gültige Stufe.`))) : [];
  const days = list(json.days, 20).map((d) => day(d, known, ids, weeks.length));
  if (!days.length) fail('In der Datei stehen keine Trainingstage.');
  const start = /^\d{4}-\d{2}-\d{2}$/.test(json.start) && todayStr(parseDate(json.start)) === json.start ? json.start : nextMonday();
  return { name: text(json.name, 60) || 'Neuer Plan', note: text(json.note, 2000), days, exercises, cyc: weeks.length ? { start, stages, weeks, pauses: [] } : null };
}
const pair = (v) => { const a = int(v?.[0], 1, 100), b = int(v?.[1], 1, 100); return a == null || b == null ? null : [Math.min(a, b), Math.max(a, b)]; };
const exercise = (e) => ({ id: text(e?.id, 64), name: text(e?.name, 80), primary: muscles(e?.primary), secondary: muscles(e?.secondary), equip: text(e?.equip, 40), note: text(e?.note), inc: e?.inc > 0 && e.inc <= 50 ? Number(e.inc) : 2.5 });
function day(d, known, stages, nWeeks) {
  const base = clean({ name: text(d?.name, 60) || 'Trainingstag', note: text(d?.note, 600) });
  if (Number.isInteger(d?.wd) && d.wd >= 0 && d.wd <= 6) base.wd = d.wd;
  if (isRun(d)) {
    const r = d.run || {}, weeks = list(r.weeks, 60).map((m) => int(m, 0, 600, 0));
    return { ...base, kind: 'run', items: [], run: clean({ type: RUN_TYPES.includes(r.type) ? r.type : RUN_TYPES[0], min: int(r.min, 1, 600, 30), km: r.km > 0 && r.km <= 200 ? Number(r.km) : null, weeks: nWeeks && weeks.length === nWeeks ? weeks : null }) };
  }
  const items = list(d?.items, 40).map((it) => {
    if (!known.has(it?.ex)) fail(`Unbekannte Übung in „${base.name}“.`);
    const reps = pair([it.rmin, it.rmax]) || [8, 12], alt = typeof it.alt === 'string' ? known.get(it.alt) : it.alt;
    const own = Object.entries(it.st || {}).filter(([k]) => stages.has(k)).map(([k, o]) => [k, clean({ sets: int(o?.sets, 1, 20), reps: pair(o?.reps), rir: range(o?.rir, 0, 10), ex: known.has(o?.ex) ? o.ex : null, off: !!o?.off })]).filter(([, o]) => Object.keys(o).length);
    const out = clean({ ex: it.ex, sets: int(it.sets, 1, 20, 3), rmin: reps[0], rmax: reps[1], rest: int(it.rest, 10, 900, 120), note: text(it.note), st: own.length ? Object.fromEntries(own) : null });
    const rir = range([it.rir, it.rirHi], 0, 10);
    out.rir = rir ? rir[0] : null;
    if (rir?.[1]) out.rirHi = rir[1];
    if (alt?.id && text(alt.name) && muscles(alt.primary).length) { const { note, ...a } = exercise(alt); out.alt = a; }
    return out;
  });
  return { ...base, items };
}

/* ---------- Anlegen ---------- */
export function addPlan(plan) {
  for (const { uni, ...e } of plan.exercises) {
    if (!get('exercises', e.id)) { put('exercises', { ...e, src: 'custom' }); if (uni) setUni(e.id, true); } // schon vorhanden: deine Änderungen bleiben
  }
  const p = saveProgram({ id: uid(), name: plan.name, ...(plan.note ? { note: plan.note } : {}), ...(plan.cyc ? { cyc: plan.cyc } : {}) });
  for (const d of plan.days) addDay(p.id, d);
  return p;
}

/* ---------- Blätter ---------- */
/** Datei wählen oder Text einfügen. json: schon gelesene Datei (z. B. über „Backup einspielen“ gewählt) */
export function openImport(json = null) {
  if (json) return tryPreview(() => json);
  const area = h('textarea', { placeholder: 'Inhalt der Datei hier einfügen', 'aria-label': 'Inhalt der Datei', style: { minHeight: '90px', fontSize: '13px' } });
  const s = sheet('Plan aus Datei öffnen', () => h('div', null,
    h('p', { class: 'muted', style: { margin: '0 0 16px', lineHeight: 1.45 } }, 'Wähle eine Plan-Datei (.json), zum Beispiel aus der App „Dateien“. Du siehst erst eine Vorschau. Deine anderen Pläne bleiben, wie sie sind.'),
    h('label', { class: 'btn primary block mb', style: { position: 'relative' } }, icon('cloud'), 'Datei wählen',
      h('input', { type: 'file', accept: 'application/json,.json', 'aria-label': 'Plan-Datei wählen', style: { position: 'absolute', inset: 0, opacity: 0 }, onchange: async (e) => { const f = e.target.files[0]; if (!f) return; const t = await f.text(); e.target.value = ''; load(t); } })),
    h('details', { class: 'pg-paste' }, h('summary', null, 'Stattdessen Text einfügen'), area, h('button', { class: 'btn block mt-s', onclick: () => load(area.value) }, 'Weiter'))));
  const load = (t) => { if (tryPreview(() => JSON.parse(t))) s.close(); };
  return s;
}
function tryPreview(parse) {
  let plan;
  try { plan = readPlan(parse()); } catch (e) { toast(e instanceof SyntaxError ? 'Die Datei konnte nicht gelesen werden' : e.message, 4000); return null; }
  return preview(plan);
}
const runLine = (r) => { const m = r.weeks || [r.min], lo = Math.min(...m), hi = Math.max(...m); return `${r.type} · ${lo < hi ? `${lo} bis ${hi}` : lo} Min.`; };
function preview(plan) {
  const ps = plan.cyc ? planState({ id: '-', cyc: plan.cyc }) : null, twin = programs().some((p) => p.name === plan.name);
  const added = plan.exercises.filter((e) => !get('exercises', e.id)).length;
  const s = sheet(plan.name, () => h('div', null,
    ps ? h('p', { class: 'muted', style: { margin: '0 0 14px', lineHeight: 1.45 } }, `${ps.total} Wochen. ${spanText(ps)}`) : null,
    h('div', { class: 'list' }, plan.days.map((d) => h('div', { class: 'li' }, d.wd != null ? h('span', { class: 'pg-wd' }, WD[d.wd]) : null,
      h('div', { class: 'grow' }, h('div', { class: 't' }, d.name), h('div', { class: 's' }, isRun(d) ? runLine(d.run) : `${fmt(d.items.length)} Übungen`))))),
    added ? h('p', { class: 'small muted', style: { margin: '0 4px 12px' } }, `${added} neue Übungen kommen in deine Übungsliste.`) : null,
    h('p', { class: 'small muted', style: { margin: '0 4px 16px', lineHeight: 1.45 } }, 'Gewichte sind nicht dabei, die legst du beim ersten Training selbst fest.'),
    twin ? h('div', { class: 'hint warn', style: { marginBottom: '14px' } }, icon('alert'), h('span', null, 'Du hast schon einen Plan mit diesem Namen. Dieser kommt zusätzlich dazu.')) : null,
    h('button', { class: 'btn primary block', onclick: () => {
      const p = addPlan(plan);
      haptic('success'); s.close(); toast('Plan hinzugefügt');
      go('training/programm/' + p.id);
      setTimeout(() => { if (planState(p)?.state === 'before') chooseActive(p); }, 450);
    } }, 'Plan hinzufügen')));
  return s;
}

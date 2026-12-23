// Pläne bearbeiten (2.3.0): Trainingstag, Lauf, Übung je Stufe, Wochen und Stufen.
import { h, icon, sheet, toast, haptic, confirmSheet, formSheet, field, chips, seg, stepper, iosSwitch, toggleRow } from '../ui.js';
import { get, put, del } from '../db.js';
import { fmt, fmtMax, num, uid, addDays, fmtRange, WD, WD_LONG } from '../util.js';
import { programById, saveProgram, planDays, planState, planWeeks, progOf, stageById, stageSets, applyStage, isRun, nextMonday } from '../core/programs.js';
import { exById, isUni, workouts } from '../core/training.js';
import { RUN_TYPES } from '../core/runs.js';
import { pickExercise, startWorkout, fmtRest, DEFAULT_TARGET } from './training.js';
import { itemText, longDate, spanText, weekTitle, wave } from './programs.js';
import { render, go, back } from '../router.js';

const missing = (title, to) => ({ title: 'Nicht gefunden', back: to, node: h('div', { class: 'empty' }, title) });
const row = (label, sub, right, cls = '') => h('div', { class: 'off-row ' + cls }, h('div', { class: 'lab' }, label, sub ? h('small', null, sub) : null), right);
const step = (label, value, onChange, opt = {}) => stepper({ value, inline: true, min: 1, max: 30, dec: 0, label, onChange, ...opt });
/** RIR aus zwei Feldern: [von] oder [von, bis], null = kein Ziel */
const toRir = (a, b) => { const x = num(a), y = num(b); return x == null ? (y == null ? null : [y]) : y != null && y > x ? [x, y] : [x]; };
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/* =================== Trainingstag =================== */
let editStage = null; // Stufe, deren Werte in der Liste stehen, null = Grundwerte
export function dayEditView(route) {
  const day = get('plans', route.sub.split('/')[1]);
  if (!day) return missing('Diesen Trainingstag gibt es nicht mehr.', 'training/plaene');
  const p = programById(progOf(day)), stages = p?.cyc?.stages || [];
  if (!stages.some((s) => s.id === editStage)) editStage = null;
  const save = () => { put('plans', day); render(); };
  return {
    title: day.name, back: 'training/programm/' + progOf(day), caption: p?.name,
    actions: [h('button', { class: 'icon-btn', 'aria-label': 'Umbenennen', onclick: () => formSheet('Umbenennen', [{ key: 'name', label: 'Name', value: day.name }], (v) => { day.name = v.name.trim() || day.name; save(); }) }, icon('edit'))],
    node: h('div', null,
      weekdayRow(day, save),
      isRun(day) ? runEditor(day, p, save) : itemsEditor(day, stages, save),
      h('button', { class: 'btn block mb', onclick: () => startWorkout(day.id) }, icon(isRun(day) ? 'run' : 'play'), isRun(day) ? 'Lauf eintragen' : 'Diesen Tag jetzt trainieren'),
      h('button', { class: 'btn danger block', onclick: async () => {
        if (await confirmSheet(`„${day.name}“ löschen? Gespeicherte Trainings bleiben erhalten.`, { ok: 'Löschen', danger: true })) { del('plans', day.id); back(); }
      } }, 'Trainingstag löschen')),
  };
}
function weekdayRow(day, save) {
  return h('div', { class: 'off-card pg-form', style: { marginTop: 0 } }, h('div', { class: 'off-row md-days' },
    h('div', { class: 'lab' }, 'Fester Wochentag', h('small', null, day.wd == null ? 'keiner, es zählt die Reihenfolge' : `immer ${WD_LONG[day.wd].toLowerCase()}s, zum Aufheben noch mal antippen`)),
    h('div', { role: 'group', 'aria-label': 'Wochentag' }, WD.map((w, i) => h('button', { class: day.wd === i ? 'on' : '', 'aria-label': WD_LONG[i], 'aria-pressed': String(day.wd === i), onclick: () => {
      haptic(); if (day.wd === i) delete day.wd; else day.wd = i; save();
    } }, w)))));
}
function itemsEditor(day, stages, save) {
  const stage = stages.find((s) => s.id === editStage) || null;
  const items = day.items || (day.items = []);
  return h('div', null,
    stages.length ? h('div', { class: 'mb' }, chips([{ value: null, label: 'Grundwerte' }, ...stages.map((s) => ({ value: s.id, label: s.name }))], stage?.id ?? null, (v) => { editStage = v; render(); }),
      h('div', { class: 'xs muted', style: { margin: '8px 4px 0' } }, stage ? `So trainierst du in der Stufe „${stage.name}“. Änderungen gelten nur dort.` : 'Gelten überall, wo eine Stufe nichts anderes sagt.')) : null,
    items.length ? h('div', { class: 'list' }, items.map((it, i) => {
      const x = stage ? applyStage(it, stage) : it;
      return h('div', { class: 'li' },
        h('button', { class: 'grow', style: { textAlign: 'left' }, onclick: () => { haptic(); openItem(day, it, stage, save); } },
          h('div', { class: 't' + (x ? '' : ' muted') }, exById(x?.ex || it.ex).name, isUni(it.ex) ? h('span', { class: 'badge', style: { marginLeft: '6px' } }, 'L/R') : null),
          h('div', { class: 's' }, x ? `${itemText(x)} · Pause ${fmtRest(x.rest)}` : 'entfällt in dieser Stufe'),
          it.note && !stage ? h('div', { class: 's ellipsis' }, it.note) : null),
        i > 0 && !stage ? h('button', { class: 'icon-btn', 'aria-label': 'Nach oben', onclick: () => { haptic(); items.splice(i - 1, 0, items.splice(i, 1)[0]); save(); } }, icon('up')) : null,
        stage ? h('span', { class: 'chev' }, icon('chev')) : h('button', { class: 'icon-btn', 'aria-label': 'Entfernen', onclick: () => { haptic(); items.splice(i, 1); save(); } }, icon('x')));
    })) : h('div', { class: 'empty' }, 'Füge Übungen hinzu.'),
    h('button', { class: 'btn primary block mb', onclick: () => pickExercise((ex) => { const it = { id: uid(), ex, ...DEFAULT_TARGET }; items.push(it); editStage = null; save(); openItem(day, it, null, save); }) }, icon('plus'), 'Übung hinzufügen'));
}

/** Übung im Plan: Grundwerte oder die abweichenden Werte einer Stufe */
function openItem(day, it, stage, save) {
  const cur = stage ? applyStage(it, stage) || applyStage({ ...it, st: null }, stage) : it;
  const own = it.st?.[stage?.id] || {};
  const v = { sets: cur.sets, rmin: cur.rmin, rmax: cur.rmax, rir: cur.rir ?? '', rirHi: cur.rirHi ?? '', rest: cur.rest, note: it.note || '' };
  const st = { off: !!own.off, ex: cur.ex, alt: it.alt || null };
  const n = (key, label, opt) => field({ key, label, type: 'number', ...opt }, v);
  const s = sheet(exById(st.ex).name, () => h('div', null,
    stage ? h('p', { class: 'small muted mb' }, `Werte für die Stufe „${stage.name}“`) : null,
    stage ? h('div', { class: 'card tight' }, toggleRow('In dieser Stufe weglassen', st.off, (on) => { st.off = on; s.refresh(); })) : null,
    st.off ? null : h('div', null,
      n('sets', 'Arbeitssätze', { int: true }),
      h('div', { class: 'grid2' }, n('rmin', 'Wdh. von', { int: true }), n('rmax', 'Wdh. bis', { int: true })),
      h('div', { class: 'grid2' }, n('rir', 'RIR von'), n('rirHi', 'RIR bis (optional)')),
      stage ? null : h('div', null, n('rest', 'Pause (Sekunden)', { int: true, hint: 'z. B. 180 für Grundübungen, 90 für Isolation' }), field({ key: 'note', label: 'Technik-Hinweis (optional)', type: 'textarea' }, v)),
      h('button', { class: 'off-row md-link pg-pick', onclick: () => { haptic(); pickExercise((ex) => { if (stage) st.ex = ex; else st.alt = altOf(ex); s.setTitle(exById(st.ex).name); s.refresh(); }); } },
        h('div', { class: 'lab' }, stage ? 'Andere Übung in dieser Stufe' : 'Ersatzübung'), h('span', { class: 'ellipsis' }, stage ? (st.ex === it.ex ? 'Nein' : exById(st.ex).name) : st.alt?.name || 'Keine'), h('span', { class: 'chev' }, icon('chev'))),
      !stage && st.alt ? h('button', { class: 'plain-btn', style: { fontSize: '15px', margin: '6px 4px' }, onclick: () => { st.alt = null; s.refresh(); } }, 'Ersatzübung entfernen') : null),
    h('button', { class: 'btn primary block mt', onclick: store }, 'Speichern'),
    stage && Object.keys(own).length ? h('button', { class: 'btn ghost block', onclick: () => { delete it.st[stage.id]; haptic(); s.close(); save(); } }, 'Eigene Werte dieser Stufe entfernen') : null));
  function store() {
    const sets = Math.max(1, num(v.sets) || 3), rmin = num(v.rmin) || 8, rmax = Math.max(rmin, num(v.rmax) || rmin), rir = toRir(v.rir, v.rirHi);
    if (stage) {
      // Nur merken, was von der Regel der Stufe abweicht. Dann wirken spätere Änderungen an Grundwert und Stufe weiter.
      const ref = applyStage({ ...it, st: null }, stage), o = {};
      if (st.off) o.off = true;
      else {
        if (sets !== ref.sets) o.sets = sets;
        if (rmin !== ref.rmin || rmax !== ref.rmax) o.reps = [rmin, rmax];
        if (rir && !same(rir, toRir(ref.rir, ref.rirHi))) o.rir = rir;
        if (st.ex !== it.ex) o.ex = st.ex;
      }
      it.st = { ...it.st, [stage.id]: o };
      if (!Object.keys(o).length) delete it.st[stage.id];
    } else {
      Object.assign(it, { sets, rmin, rmax, rir: rir ? rir[0] : null, rest: num(v.rest) || 120, note: v.note.trim() });
      if (rir?.[1]) it.rirHi = rir[1]; else delete it.rirHi;
      if (st.alt) it.alt = st.alt; else delete it.alt;
    }
    haptic('success'); s.close(); save();
  }
  return s;
}
/** Ersatzübung als Kopie der wichtigsten Angaben. Sie kommt erst in die Übungsliste, wenn du sie nutzt. */
const altOf = (id) => { const { name, primary, secondary, equip, inc } = exById(id); return { id, name, primary, secondary, equip, inc }; };

/* ---------- Lauf im Plan ---------- */
function runEditor(day, p, save) {
  const r = day.run, weeks = p?.cyc?.weeks;
  const set = (patch) => { Object.assign(r, patch); save(); };
  const quiet = (fn) => (x) => { fn(x); put('plans', day); }; // Schritte neu zeichnen ihren Knopf selbst
  return h('div', null,
    h('div', { class: 'off-card' },
      row('Art', null, null), h('div', { style: { padding: '0 0 14px' } }, chips(RUN_TYPES.map((t) => ({ value: t, label: t })), r.type, (type) => set({ type }))),
      row('Dauer', r.weeks ? 'Grundwert' : null, step('Dauer', r.min, quiet((x) => { r.min = x; }), { step: 5, max: 300, unit: 'Min.' })),
      row('Strecke', 'optional', step('Strecke', r.km ?? null, quiet((x) => { if (x) r.km = x; else delete r.km; }), { step: 0.5, min: 0, max: 100, dec: 1, unit: 'km' })),
      weeks ? row('Dauer je Woche', 'für jede Woche einzeln', iosSwitch('Dauer je Woche', !!r.weeks, (on) => { if (on) r.weeks = weeks.map(() => r.min || 20); else delete r.weeks; save(); })) : null),
    r.weeks && weeks ? h('div', { class: 'off-card' }, weeks.map((w, i) => row(`Woche ${i + 1}`, stageById(p.cyc, w.st).name, step(`Woche ${i + 1}`, r.weeks[i] ?? r.min, quiet((x) => { r.weeks[i] = x; }), { step: 5, max: 300, unit: 'Min.' })))) : null,
    h('label', { class: 'field' }, h('span', null, 'Hinweis (optional)'), h('textarea', { placeholder: 'z. B. so locker, dass du noch reden kannst', onchange: (e) => { day.note = e.target.value.trim(); put('plans', day); } }, day.note || '')));
}

/* =================== Wochen und Stufen =================== */
/** Wochenplanung anlegen oder neu starten */
export function startWeeks(p) {
  const old = p.cyc, st = { start: nextMonday(), n: 12 };
  const s = sheet(old ? 'Plan neu starten' : 'Wochen planen', () => {
    const set = (patch) => { Object.assign(st, patch); s.refresh(); };
    const cyc = old ? { ...old, start: st.start, pauses: [] } : { start: st.start, weeks: Array(st.n).fill({ st: 'a' }), stages: [{ id: 'a' }] };
    return h('div', { class: 'off-sheet' },
      h('div', { class: 'off-card', style: { marginTop: 0 } },
        row('Start', null, h('input', { type: 'date', 'aria-label': 'Starttag', value: st.start, onchange: (e) => { if (e.target.value) set({ start: e.target.value }); } })),
        old ? null : row('Dauer', null, step('Wochen', st.n, (n) => { if (n) set({ n }); }, { max: 52, unit: st.n === 1 ? 'Woche' : 'Wochen' }))),
      h('p', { class: 'small muted', style: { margin: '0 4px 16px', lineHeight: 1.45 } }, spanText(planState({ id: p.id, cyc }))),
      h('button', { class: 'btn primary pill block off-cta', onclick: () => {
        // Drei Stufen als Startpunkt, alles lässt sich ändern. Welche Woche welche Stufe hat, entscheidest du selbst.
        const next = old ? { ...old, start: st.start, pauses: [], ok: {}, later: {} } : {
          start: st.start, pauses: [], weeks: Array.from({ length: st.n }, () => ({ st: 's1' })),
          stages: [{ id: 's1', name: 'Aufbau' }, { id: 's2', name: 'Steigerung', sets: { m: 'rel', n: 1 } }, { id: 's3', name: 'Entlastung', light: true, load: 10, sets: { m: 'abs', n: 2 }, rir: [4] }],
        };
        saveProgram({ ...programById(p.id), cyc: next });
        haptic('success'); s.close(); render();
        if (!old) setTimeout(() => go('training/wochen/' + p.id), 250); else toast('Plan startet neu, Gewichte bleiben');
      } }, old ? 'Neu starten' : 'Weiter'));
  });
}

export function weeksView(route) {
  const p = programById(route.sub.split('/')[1]);
  if (!p?.cyc) return missing('Dieser Plan hat keine Wochenplanung.', 'training/plaene');
  const { cyc } = p, ps = planState(p), days = planDays(p.id);
  const save = () => { saveProgram({ ...p, cyc }); render(); };
  const dates = new Map(planWeeks(p).filter((w) => !w.skip).map((w) => [w.n, w.monday])), started = workouts().some((w) => progOf(w) === p.id);
  return {
    title: 'Wochen', caption: p.name, back: 'training/programm/' + p.id,
    node: h('div', null,
      h('div', { class: 'hc' }, h('div', { class: 'pg-now', style: { marginTop: 0 } }, h('div', { class: 'grow' }, h('div', { class: 'hc-name' }, weekTitle(ps)), h('div', { class: 'small muted' }, `Ende ${longDate(ps.end)}`)), wave(ps, days))),
      h('div', { class: 'off-card' }, row('Start', started ? 'verschiebt alle Wochen' : null, h('input', { type: 'date', 'aria-label': 'Starttag', value: cyc.start, onchange: (e) => { if (e.target.value) { cyc.start = e.target.value; save(); } } }))),
      h('div', { class: 'section-t' }, 'Wochen'),
      h('div', { class: 'list' }, cyc.weeks.map((w, i) => {
        const s = stageById(cyc, w.st), mon = dates.get(i + 1), cur = ps.state === 'run' && ps.n === i + 1;
        return h('button', { class: 'li', onclick: () => { haptic(); openWeek(cyc, i, save); } },
          h('span', { class: 'pg-wd' + (cur ? ' cur' : '') }, i + 1),
          h('div', { class: 'grow' }, h('div', { class: 't' }, s.name, w.rir ? h('span', { class: 'muted' }, ` · RIR ${w.rir.join('–')}`) : null), h('div', { class: 's ellipsis' }, [mon ? fmtRange(mon, addDays(mon, 6)) : null, w.note].filter(Boolean).join(' · '))),
          h('span', { class: 'li-v small' }, `${fmt(stageSets(days, s))} Sätze`), h('span', { class: 'chev' }, icon('chev')));
      }), h('button', { class: 'li md-add', onclick: () => { haptic(); cyc.weeks.push({ st: cyc.weeks.at(-1)?.st || cyc.stages[0].id }); save(); } }, icon('plus'), 'Woche anhängen')),
      h('div', { class: 'section-t' }, 'Stufen'),
      h('div', { class: 'list' }, cyc.stages.map((s) => h('button', { class: 'li', onclick: () => { haptic(); openStage(cyc, s, save); } },
        h('div', { class: 'grow' }, h('div', { class: 't' }, s.name), h('div', { class: 's' }, stageText(s, days))), h('span', { class: 'chev' }, icon('chev')))),
        h('button', { class: 'li md-add', onclick: () => { haptic(); openStage(cyc, null, save); } }, icon('plus'), 'Stufe hinzufügen')),
      h('p', { class: 'xs muted', style: { margin: '0 4px 16px', lineHeight: 1.45 } }, 'Eine Stufe gilt für alle Übungen. Einzelne Übungen passt du im Trainingstag an, oben die Stufe wählen.'),
      h('button', { class: 'btn danger block', onclick: async () => {
        if (!await confirmSheet('Wochenplanung entfernen? Trainingstage, Gewichte und Rekorde bleiben.', { ok: 'Entfernen', danger: true })) return;
        const { cyc: _, ...rest } = p; saveProgram(rest); back();
      } }, 'Wochenplanung entfernen')),
  };
}
function stageText(s, days) {
  const own = days.some((d) => (d.items || []).some((it) => it.st?.[s.id]));
  return [s.gate ? 'erst nach Freigabe' : null, s.sets ? (s.sets.m === 'rel' ? `${s.sets.n > 0 ? '+' : '−'}${Math.abs(s.sets.n)} ${Math.abs(s.sets.n) === 1 ? 'Satz' : 'Sätze'} je Übung` : `${s.sets.n} ${s.sets.n === 1 ? 'Satz' : 'Sätze'} je Übung`) : null,
    s.reps ? `${s.reps.join('–')} Wdh.` : null, s.rir ? `RIR ${s.rir.join('–')}` : null, s.light && s.load ? `Gewicht −${fmtMax(s.load)} %` : null, s.test ? 'Testsatz, dann leicht' : null, own ? 'eigene Werte je Übung' : null].filter(Boolean).join(' · ') || 'Grundwerte';
}

function openWeek(cyc, i, save) {
  const w = structuredClone(cyc.weeks[i]);
  const note = h('textarea', { placeholder: 'z. B. Startgewichte finden', oninput: (e) => { w.note = e.target.value; } }, w.note || '');
  const s = sheet(`Woche ${i + 1}`, () => h('div', null,
    h('div', { class: 'field' }, h('span', null, 'Stufe'), chips(cyc.stages.map((x) => ({ value: x.id, label: x.name })), w.st, (v) => { w.st = v; s.refresh(); })),
    h('div', { class: 'field' }, h('span', null, 'RIR in dieser Woche'), seg([{ value: null, label: 'wie Stufe' }, ...[1, 2, 3, 4].map((v) => ({ value: v, label: String(v) }))], w.rir && !w.rir[1] ? w.rir[0] : w.rir ? undefined : null, (v) => { if (v == null) delete w.rir; else w.rir = [v]; s.refresh(); })),
    h('label', { class: 'field' }, h('span', null, 'Notiz (optional)'), note),
    h('button', { class: 'btn primary block', onclick: () => { w.note = (w.note || '').trim(); if (!w.note) delete w.note; cyc.weeks[i] = w; haptic('success'); s.close(); save(); } }, 'Speichern'),
    cyc.weeks.length > 1 ? h('button', { class: 'btn ghost block', style: { color: 'var(--red)' }, onclick: () => { cyc.weeks.splice(i, 1); s.close(); save(); } }, 'Woche entfernen') : null));
}

function openStage(cyc, old, save) {
  const st = { name: '', load: 10, ...structuredClone(old || {}) };
  const name = h('input', { value: st.name, placeholder: 'z. B. Schwer', maxlength: '40', oninput: (e) => { st.name = e.target.value; } });
  const s = sheet(old ? 'Stufe ändern' : 'Neue Stufe', () => {
    const set = (patch) => { Object.assign(st, patch); s.refresh(); };
    const mode = st.sets?.m || null;
    const flag = (key, label, sub, more = {}) => row(label, sub, iosSwitch(label, !!st[key], (on) => set({ [key]: on, ...(on ? more : {}) })));
    return h('div', { class: 'off-sheet' },
      h('label', { class: 'field' }, h('span', null, 'Name'), name),
      h('div', { class: 'field' }, h('span', null, 'Sätze je Übung'), seg([{ value: null, label: 'Grundwert' }, { value: 'rel', label: 'Mehr/weniger' }, { value: 'abs', label: 'Feste Zahl' }], mode, (m) => set({ sets: m ? { m, n: m === 'rel' ? 1 : 3 } : null }))),
      mode ? h('div', { class: 'off-card' }, row(mode === 'rel' ? 'Unterschied' : 'Sätze', null, step('Sätze', st.sets.n, (n) => { st.sets.n = n ?? 0; }, mode === 'rel' ? { min: -5, max: 5 } : { max: 10 }))) : null,
      h('div', { class: 'field' }, h('span', null, 'RIR'), seg([{ value: null, label: 'Grundwert' }, ...[0, 1, 2, 3, 4].map((v) => ({ value: v, label: String(v) }))], st.rir && !st.rir[1] ? st.rir[0] : st.rir ? undefined : null, (v) => set({ rir: v == null ? null : [v] }))),
      h('div', { class: 'field' }, h('span', null, 'Wiederholungen'), seg([{ value: false, label: 'Grundwert' }, { value: true, label: 'Eigener Bereich' }], !!st.reps, (on) => set({ reps: on ? [8, 12] : null }))),
      st.reps ? h('div', { class: 'off-card' }, row('von', null, step('Von', st.reps[0], (v) => { st.reps[0] = v || 1; }, { max: 50 })), row('bis', null, step('Bis', st.reps[1], (v) => { st.reps[1] = v || 1; }, { max: 50 }))) : null,
      h('div', { class: 'off-card' },
        flag('light', 'Leichte Woche', 'Danach geht es mit dem Gewicht von davor weiter', { test: false, gate: false }),
        flag('test', 'Testwoche', 'Erster Satz schwer, der Rest leicht mit RIR 4', { light: false }),
        st.light || st.test ? row('Weniger Gewicht', st.test ? 'für die leichten Sätze' : null, step('Weniger Gewicht', st.load, (v) => { st.load = v ?? 0; }, { step: 5, min: 0, max: 60, unit: '%' })) : null,
        flag('gate', 'Erst nach Freigabe', 'Die App prüft Leistung, Gelenke und Schlaf und fragt dich', { light: false })),
      h('button', { class: 'btn primary pill block off-cta', onclick: () => {
        if (!st.name.trim()) return toast('Bitte einen Namen eingeben');
        const out = { id: old?.id || uid(), name: st.name.trim() };
        for (const k of ['sets', 'reps', 'rir', 'light', 'test', 'gate']) if (st[k]) out[k] = st[k];
        if (out.reps) out.reps.sort((a, b) => a - b);
        if (out.light || out.test) out.load = st.load;
        if (old) cyc.stages[cyc.stages.indexOf(old)] = out; else cyc.stages.push(out);
        haptic('success'); s.close(); save();
      } }, 'Speichern'),
      old && cyc.stages.length > 1 ? h('button', { class: 'btn ghost block', style: { color: 'var(--red)' }, onclick: () => {
        const used = cyc.weeks.findIndex((w) => w.st === old.id);
        if (used >= 0) return toast(`Woche ${used + 1} nutzt diese Stufe noch`);
        cyc.stages.splice(cyc.stages.indexOf(old), 1); s.close(); save();
      } }, 'Stufe entfernen') : null);
  });
}

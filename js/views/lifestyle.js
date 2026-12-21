// Schlaf, Schritte, Wasser, Gewicht, Tagescheck, Koffein, Supplements.
import { h, icon, sheet, toast, haptic, formSheet, field, checkRow, seg, confirmSheet, empty, li, toggleRow, wheelPicker } from '../ui.js';
import { day, updDay, setting, setSetting, all, get, put } from '../db.js';
import { logCaffeine, drinkMl } from '../core/nutrition.js';
import { fmt, fmtMax, num, todayStr, addDays, nowTime, timeToMin, minToTime, uid, avg, lastNDates, weekDates, relDay } from '../util.js';
import { lifestyle, saveLifestyle, targets, stepsGoal, profile, latestWeight } from '../core/settings.js';
import { estimateSteps, cardioSteps, stepsOf, CARDIO_TYPES } from '../core/activity.js';
import { lineChart, barChart } from '../charts.js';
import { render } from '../router.js';
import { kv, progressRow } from './common.js';

const refresh = () => render();

/* ---------- Schnelleingaben ---------- */
export function openWeight(date = todayStr()) {
  const d = day(date);
  // 2.0.0: Drehrad wie in iOS, vorbelegt mit dem letzten Gewicht
  const prev = all('days').filter((x) => x.weight && x.id < date).sort((a, b) => (a.id < b.id ? 1 : -1))[0];
  const st = { w: d.weight ?? prev?.weight ?? latestWeight() ?? profile().weight ?? 75, bf: d.bf ?? '', more: d.bf != null };
  const wk = weekDates(date).map((x) => day(x).weight).filter(Boolean);
  const save = () => {
    const w = Math.round(st.w * 10) / 10;
    if (!(w >= 30 && w <= 300)) { toast('Bitte realistischen Wert wählen'); return; }
    updDay(date, { weight: w, bf: num(st.bf) });
    haptic('success'); s.close(); refresh();
    toast(`${fmtMax(w, 1)} kg gespeichert`);
  };
  const s = sheet('Gewicht', () => h('div', null,
    h('div', { class: 'small muted center', style: { marginTop: '-6px' } }, date === todayStr() ? 'Heute' : relDay(date)),
    wheelPicker({ value: st.w, min: 35, max: 200, step: 0.1, unit: 'kg', onChange: (v) => { st.w = v; } }),
    st.more ? field({ key: 'bf', label: 'Körperfett % (optional)', type: 'number' }, st) : h('button', { class: 'plain-btn', style: { fontSize: '15px' }, onclick: () => { st.more = true; s.refresh(); } }, '+ Körperfett'),
    h('p', { class: 'small muted', style: { margin: '10px 4px 0' } }, [prev ? `${relDay(prev.id)} ${fmtMax(prev.weight, 1)} kg` : null, wk.length ? `Ø diese Woche ${fmtMax(avg(wk), 1)} kg` : null].filter(Boolean).join(' · ') + (prev || wk.length ? '. ' : '') + 'Am besten morgens nach dem Aufstehen wiegen.'),
    h('button', { class: 'btn primary block mt', onclick: save }, 'Speichern'),
    d.weight ? h('button', { class: 'btn ghost block mt-s', style: { color: 'var(--red)' }, onclick: () => { updDay(date, { weight: null, bf: null }); s.close(); refresh(); toast('Gewicht gelöscht'); } }, 'Eintrag löschen') : null),
  { actions: h('button', { class: 'icon-btn', style: { background: 'var(--accent)', color: '#000' }, 'aria-label': 'Speichern', onclick: save }, icon('check')) });
}

export function openSleep(date = todayStr()) {
  const d = day(date);
  const l = lifestyle();
  const vals = { bed: d.sleep?.bed || l.bedtime, wake: d.sleep?.wake || l.wake, h: d.sleep?.h ?? '', q: d.sleep?.q || 3 };
  const calc = () => { const b = timeToMin(vals.bed), w = timeToMin(vals.wake); if (b == null || w == null) return null; return Math.round((((w - b) + 1440) % 1440) / 6) / 10; };
  const s = sheet(date === todayStr() ? 'Schlaf letzte Nacht' : `Schlaf · Nacht auf ${relDay(date)}`, () => h('div', null,
    h('div', { class: 'grid2' },
      field({ key: 'bed', label: 'Eingeschlafen', type: 'time', onInput: () => upd() }, vals),
      field({ key: 'wake', label: 'Aufgewacht', type: 'time', onInput: () => upd() }, vals)),
    field({ key: 'h', label: 'Schlafdauer (Stunden)', type: 'number', placeholder: String(calc() ?? '') }, vals),
    field({ key: 'q', label: 'Qualität (1 = schlecht, 5 = super)', type: 'scale' }, vals),
    h('button', { class: 'btn primary block mt', onclick: () => {
      const hrs = num(vals.h) ?? calc();
      updDay(date, { sleep: { h: hrs, q: vals.q, bed: vals.bed, wake: vals.wake } });
      haptic('success'); s.close(); refresh();
    } }, 'Speichern')));
  function upd() { const i = s.el.querySelectorAll('input')[2]; if (i && !vals.h) i.placeholder = String(calc() ?? '').replace('.', ','); }
}

export function openSteps(date = todayStr()) {
  const d = day(date);
  const ts = cardioSteps(d);
  formSheet(date === todayStr() ? 'Schritte' : `Schritte · ${relDay(date)}`, [{ key: 's', label: `Schritte aus der Health-App (Ziel ${fmt(stepsGoal())})`, type: 'number', int: true, value: d.steps ?? '', hint: 'Steht in der Health-App unter „Schritte“.' }], (v) => {
    updDay(date, { steps: num(v.s) }); refresh();
  }, { extra: () => h('div', { class: 'mb' },
    ts ? h('div', { class: 'small muted mb' }, `Dazu kommen ${fmt(ts)} geschätzte Schritte vom Laufband (${d.cardio.min} Min. · ${fmtMax(d.cardio.kmh, 1)} km/h).`) : null,
    h('button', { class: 'btn block', onclick: () => openCardio(date, 'Laufband') }, icon('run'), ts ? 'Laufband ändern' : 'Laufband eintragen')) });
}

/** Wasser gesamt: manuell + alkoholfreie Getränke aus der Ernährung */
export function waterTotal(date) {
  return (day(date).water || 0) + drinkMl(date);
}
export function addWater(date, ml) {
  const d = day(date);
  updDay(date, { water: Math.max(0, (d.water || 0) + ml) });
  haptic();
  refresh();
}

export function openDayCheck(date = todayStr()) {
  const d = day(date);
  const vals = { energy: d.mood?.energy || 3, mood: d.mood?.mood || 3, stress: d.mood?.stress || 3 };
  formSheet('Wie geht’s dir?', [
    { key: 'energy', label: 'Energie', type: 'scale', hint: '1 = platt, 5 = voller Energie' },
    { key: 'mood', label: 'Stimmung', type: 'scale', hint: '1 = mies, 5 = super' },
    { key: 'stress', label: 'Stress', type: 'scale', hint: '1 = entspannt, 5 = sehr gestresst' },
  ].map((f) => ({ ...f, value: vals[f.key] })), (v) => { updDay(date, { mood: { energy: v.energy, mood: v.mood, stress: v.stress } }); refresh(); });
}

/** Cardio inkl. Laufband: Minuten + km/h ergeben geschätzte Schritte */
export function openCardio(date = todayStr(), preset) {
  const d = day(date);
  const c = d.cardio || {};
  const known = CARDIO_TYPES.includes(c.type);
  const st = { type: preset || (known ? c.type : c.type ? 'Sonstiges' : 'Laufband'), min: c.min ?? 30, kmh: c.kmh ?? 5.5, incline: c.incline ?? '', other: known ? '' : (c.type || ''), add: c.addSteps !== false };
  const s = sheet('Cardio', () => {
    const tm = st.type === 'Laufband';
    const est = tm ? estimateSteps(num(st.min), num(st.kmh)) : null;
    return h('div', null,
      h('div', { class: 'field' }, h('span', null, 'Art'),
        h('div', { class: 'chips', style: { flexWrap: 'wrap' } }, CARDIO_TYPES.map((t) => h('button', { class: 'chip' + (st.type === t ? ' on' : ''), onclick: () => { haptic(); st.type = t; s.refresh(); } }, t)))),
      st.type === 'Sonstiges' ? field({ key: 'other', label: 'Was?', placeholder: 'z. B. Schwimmen' }, st) : null,
      h('div', { class: tm ? 'grid2' : '' },
        field({ key: 'min', label: 'Dauer (Minuten)', type: 'number', int: true, onInput: upd }, st),
        tm ? field({ key: 'kmh', label: 'Tempo (km/h)', type: 'number', onInput: upd }, st) : null),
      tm ? field({ key: 'incline', label: 'Steigung % (optional)', type: 'number' }, st) : null,
      tm ? h('div', { class: 'card tight', id: 'tm-est', style: { marginBottom: '10px' } }, estText(est)) : null,
      tm ? toggleRow('Zu den Schritten des Tages dazuzählen', st.add, (on) => { st.add = on; s.refresh(); }, 'Aus, wenn dein iPhone die Schritte schon gezählt hat (z. B. in der Hosentasche).') : null,
      h('button', { class: 'btn primary block mt', onclick: save }, 'Speichern'),
      d.cardio ? h('button', { class: 'btn danger block mt', onclick: () => { updDay(date, { cardio: null }); s.close(); refresh(); } }, icon('trash'), 'Cardio entfernen') : null);
  });
  function estText(est) {
    if (!est) return h('div', { class: 'small muted' }, 'Minuten und km/h eingeben.');
    return h('div', null, h('div', { class: 'row between' }, h('span', { class: 'small muted' }, 'Geschätzte Schritte'), h('b', { class: 'num', style: { fontSize: '20px' } }, '≈ ' + fmt(est.steps))),
      h('div', { class: 'xs muted mt-s' }, `${fmtMax(est.km, 2)} km · Schätzung aus Tempo und Körpergröße (${profile().height || 178} cm)`));
  }
  function upd() { const el = s.el.querySelector('#tm-est'); if (el) el.replaceChildren(estText(st.type === 'Laufband' ? estimateSteps(num(st.min), num(st.kmh)) : null)); }
  function save() {
    const min = num(st.min);
    if (!min) { toast('Bitte Minuten eingeben'); return; }
    const out = { min, type: st.type === 'Sonstiges' ? (st.other.trim() || 'Sonstiges') : st.type };
    if (st.type === 'Laufband') {
      const est = estimateSteps(min, num(st.kmh));
      Object.assign(out, { kmh: num(st.kmh), incline: num(st.incline), steps: est?.steps || null, km: est?.km || null, addSteps: st.add });
    }
    updDay(date, { cardio: out });
    haptic('success'); s.close(); refresh();
    if (out.steps && st.add) toast(`+ ${fmt(out.steps)} Schritte (geschätzt)`);
  }
  return s;
}

/** Wasser schnell eintragen */
export function openWater(date = todayStr()) {
  const t = targets();
  const s = sheet('Wasser', () => {
    const w = waterTotal(date), manual = day(date).water || 0;
    return h('div', null,
      h('div', { class: 'row between mb' }, h('div', null, h('span', { class: 'big' }, fmtMax(w / 1000, 2)), h('span', { class: 'muted' }, ` / ${fmtMax(t.water / 1000, 1)} l`))),
      h('div', { class: 'bar mb' }, h('i', { style: { width: Math.min(100, w / t.water * 100) + '%', background: 'var(--blue)' } })),
      drinkMl(date) ? h('div', { class: 'xs muted mb' }, `davon ${fmtMax(drinkMl(date) / 1000, 2)} l aus Getränken`) : null,
      h('div', { class: 'grid3 mb' }, [250, 330, 500].map((ml) => h('button', { class: 'btn', onclick: () => { addWater(date, ml); s.refresh(); } }, '+' + ml))),
      h('button', { class: 'btn ghost block', disabled: !manual, onclick: () => { addWater(date, -250); s.refresh(); } }, '−250 ml (korrigieren)'));
  });
  return s;
}

/* ---------- Koffein ---------- */
export const DEFAULT_DRINKS = [
  { name: 'Espresso', mg: 65 }, { name: 'Kaffee (Tasse)', mg: 90 }, { name: 'Cappuccino', mg: 75 },
  { name: 'Energy Drink 250 ml', mg: 80 }, { name: 'Pre-Workout', mg: 200 }, { name: 'Cola 330 ml', mg: 32 },
  { name: 'Schwarztee', mg: 45 }, { name: 'Grüntee', mg: 30 },
];
export const drinks = () => setting('cafDrinks', DEFAULT_DRINKS);

function bedMin() {
  const b = timeToMin(lifestyle().bedtime) ?? 1350;
  return b < 720 ? b + 1440 : b;
}
export function cutoffTime() {
  return minToTime(bedMin() - lifestyle().cutoffH * 60);
}
/** Alle Koffein-Einträge eines Tages: manuelle + aus erfassten Getränken */
export function cafEntries(date) {
  return [...(day(date).caf || []), ...logCaffeine(date)].sort((a, b) => (timeToMin(a.time) ?? 0) - (timeToMin(b.time) ?? 0));
}
/** Koffein im Körper zu einer Uhrzeit (Minuten), Halbwertszeit 5 h */
export function caffeineAt(date, atMin) {
  return cafEntries(date).reduce((s, c) => {
    const t = timeToMin(c.time);
    const dt = atMin - t;
    return dt < 0 ? s : s + c.mg * Math.pow(0.5, dt / 300);
  }, 0);
}
export function caffeineSummary(date = todayStr()) {
  const caf = cafEntries(date);
  const total = caf.reduce((s, c) => s + c.mg, 0);
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const cut = timeToMin(cutoffTime());
  const late = caf.filter((c) => { const t = timeToMin(c.time); return cut != null && (t >= cut || t < 240); });
  return { total, now: caffeineAt(date, nowMin), atBed: caffeineAt(date, bedMin()), late, cutoff: cutoffTime(), pastCutoff: nowMin >= cut };
}

export function openCaffeine(date = todayStr()) {
  const st = { time: nowTime() };
  const s = sheet('Koffein', () => {
    const sum = caffeineSummary(date);
    const caf = cafEntries(date);
    return h('div', null,
      h('div', { class: 'grid3 mb' },
        statBox(fmt(sum.total), 'mg heute'), statBox(fmt(sum.now), 'mg im Körper'), statBox(fmt(sum.atBed), 'mg beim Schlafen', sum.atBed > 50 ? 'yellow' : 'acc')),
      h('div', { class: 'small muted mb' }, `Letzter Koffein-Zeitpunkt: ${sum.cutoff} Uhr (${lifestyle().cutoffH} h vor ${lifestyle().bedtime} Uhr). Halbwertszeit ca. 5 h.`),
      sum.pastCutoff ? h('div', { class: 'hint warn' }, 'Cutoff ist vorbei – Koffein jetzt würde deinen Schlaf beeinträchtigen.') : null,
      h('div', { class: 'section-t' }, 'Hinzufügen'),
      h('div', { class: 'row mb', style: { gap: '10px' } }, h('span', { class: 'small muted' }, 'Uhrzeit'),
        h('input', { type: 'time', value: st.time, style: { maxWidth: '150px' }, oninput: (e) => (st.time = e.target.value) }),
        h('button', { class: 'plain-btn', onclick: () => { st.time = nowTime(); s.refresh(); } }, 'Jetzt')),
      h('div', { class: 'chips', style: { flexWrap: 'wrap' } }, drinks().map((d) => h('button', { class: 'chip', onclick: () => add(d) }, `${d.name} · ${d.mg} mg`)),
        h('button', { class: 'chip', onclick: () => formSheet('Eigenes Getränk', [{ key: 'name', label: 'Name' }, { key: 'mg', label: 'Koffein (mg)', type: 'number', int: true }, { key: 'save', label: 'Als Schnellauswahl merken', type: 'select', value: 'ja', options: [{ value: 'ja', label: 'Ja' }, { value: 'nein', label: 'Nein' }] }], (v) => {
          const d = { name: v.name || 'Getränk', mg: num(v.mg) || 0 };
          if (v.save === 'ja') setSetting('cafDrinks', [...drinks(), d]);
          add(d);
        }) }, '+ Eigenes')),
      h('div', { class: 'section-t' }, relDay(date)),
      caf.length ? h('div', { class: 'list' }, caf.map((c) => h('div', { class: 'li' },
        h('button', { class: 'grow', style: { textAlign: 'left' }, onclick: () => editEntry(c) },
          h('div', { class: 't' }, c.log ? [h('span', { class: 'inl-ico drink' }, icon('glass')), c.name] : c.name), h('div', { class: 's' }, `${c.time} Uhr · ${c.mg} mg${c.log ? ' · aus Getränken' : ''} · ändern`)),
        sum.late.some((x) => x.id === c.id) ? h('span', { class: 'badge y' }, 'spät') : null,
        c.log ? null : h('button', { class: 'icon-btn', onclick: () => { updDay(date, { caf: (day(date).caf || []).filter((x) => x.id !== c.id) }); s.refresh(); refresh(); } }, icon('trash'))))) : h('div', { class: 'small muted' }, 'Noch nichts.'),
      h('div', { class: 'xs muted mt-s' }, 'Getränke mit Koffein aus der Ernährung (z. B. Kaffee, Energy Drink) werden automatisch gezählt.'));
  });
  function editEntry(c) {
    if (c.log) {
      const e = get('log', c.id);
      if (!e) return;
      return import('./food.js').then((m) => m.openAmount(e.food, { g: e.g, time: e.time, addLabel: 'Speichern', onAdd: (g, time) => { put('log', { ...e, g, time }); s.refresh(); refresh(); } }));
    }
    formSheet('Koffein bearbeiten', [
      { key: 'name', label: 'Name', value: c.name },
      { key: 'mg', label: 'Koffein (mg)', type: 'number', int: true, value: c.mg },
      { key: 'time', label: 'Uhrzeit', type: 'time', value: c.time },
    ], (v) => {
      updDay(date, { caf: (day(date).caf || []).map((x) => (x.id === c.id ? { ...x, name: v.name || x.name, mg: num(v.mg) ?? x.mg, time: v.time || x.time } : x)) });
      s.refresh(); refresh();
    });
  }
  function add(d) {
    const time = st.time || nowTime();
    const cut = timeToMin(cutoffTime());
    updDay(date, { caf: [...(day(date).caf || []), { id: uid(), name: d.name, mg: d.mg, time }] });
    haptic('success');
    if (timeToMin(time) >= cut) toast('Achtung: nach deinem Koffein-Cutoff', 2600);
    s.refresh(); refresh();
  }
}
function statBox(v, l, cls = '') {
  return h('div', { class: 'card tight center', style: { marginBottom: 0 } }, h('div', { class: 'mid ' + cls }, v), h('div', { class: 'xs muted' }, l));
}

/* ---------- Supplements ---------- */
export const supplements = () => setting('supplements', []);
const SUPP_NUTRIENTS = [
  { value: '', label: '– keiner –' }, { value: 'vitD', label: 'Vitamin D (µg)' }, { value: 'mg', label: 'Magnesium (mg)' },
  { value: 'zn', label: 'Zink (mg)' }, { value: 'fe', label: 'Eisen (mg)' }, { value: 'b12', label: 'Vitamin B12 (µg)' },
  { value: 'fol', label: 'Folat (µg)' }, { value: 'ca', label: 'Calcium (mg)' }, { value: 'iod', label: 'Jod (µg)' },
  { value: 'vitC', label: 'Vitamin C (mg)' }, { value: 'epa', label: 'EPA+DHA (g)' }, { value: 'k', label: 'Kalium (mg)' },
];
const NUT_UNIT = { vitD: 'µg', mg: 'mg', zn: 'mg', fe: 'mg', b12: 'µg', fol: 'µg', ca: 'mg', iod: 'µg', vitC: 'mg', epa: 'g', k: 'mg' };
function convert(amount, from, nutrient) {
  const to = NUT_UNIT[nutrient];
  if (!to || amount == null) return null;
  if (from === 'IE') return nutrient === 'vitD' ? amount / 40 : null;
  const f = { g: 1e6, mg: 1e3, 'µg': 1 };
  if (!f[from] || !f[to]) return null;
  return amount * f[from] / f[to];
}
export function suppDoseText(s) {
  const per = s.perUnit != null ? `${fmtMax(s.perUnit, 2)} ${s.unit}` : '';
  const total = s.perUnit != null ? ` = ${fmtMax(s.perUnit * (s.units || 1), 2)} ${s.unit}` : '';
  return `${fmtMax(s.units || 1, 1)} ${s.form || 'Einheit'}${per ? ' à ' + per : ''}${s.units > 1 ? total : ''}${s.time ? ' · ' + s.time : ''}`;
}
export function editSupplement(existing, after) {
  const s0 = existing || { name: '', form: 'Kapsel', units: 1, perUnit: '', unit: 'mg', nutrient: '', time: 'morgens' };
  let fs;
  fs = formSheet(existing ? 'Supplement bearbeiten' : 'Neues Supplement', [
    { key: 'name', label: 'Name', value: s0.name, placeholder: 'z. B. Vitamin D3' },
    { key: 'form', label: 'Einheit', value: s0.form, type: 'select', options: ['Kapsel', 'Tablette', 'Tropfen', 'Messlöffel', 'Gramm', 'Portion'].map((x) => ({ value: x, label: x })) },
    { key: 'units', label: 'Anzahl pro Tag', type: 'number', value: s0.units },
    { key: 'perUnit', label: 'Wirkstoff pro Einheit', type: 'number', value: s0.perUnit ?? '' },
    { key: 'unit', label: 'Maßeinheit', type: 'select', value: s0.unit, options: ['mg', 'µg', 'g', 'IE'].map((x) => ({ value: x, label: x })) },
    { key: 'nutrient', label: 'Zählt zu Mikronährstoff (optional)', type: 'select', value: s0.nutrient || '', options: SUPP_NUTRIENTS },
    { key: 'time', label: 'Zeitpunkt', value: s0.time || '', placeholder: 'z. B. morgens zum Frühstück' },
  ], (v) => {
    if (!v.name.trim()) { toast('Name fehlt'); return false; }
    const list = supplements();
    const item = { id: s0.id || uid(), name: v.name.trim(), form: v.form, units: num(v.units) || 1, perUnit: num(v.perUnit), unit: v.unit, nutrient: v.nutrient || null, time: v.time };
    item.amount = item.nutrient ? convert(item.perUnit, item.unit, item.nutrient) : null;
    const i = list.findIndex((x) => x.id === item.id);
    if (i >= 0) list[i] = item; else list.push(item);
    setSetting('supplements', list);
    after?.(); refresh();
  }, {
    extra: existing ? () => h('button', { class: 'btn danger block', onclick: async () => {
      if (await confirmSheet(`„${s0.name}“ löschen?`, { ok: 'Löschen', danger: true })) { setSetting('supplements', supplements().filter((x) => x.id !== s0.id)); after?.(); refresh(); fs.close(); }
    } }, 'Löschen') : null,
  });
}
/** Bis 04:00 Uhr zählen Häkchen noch für gestern (z. B. Kreatin vor dem Schlafen nach Mitternacht) */
let suppPick = null; // null = automatisch, sonst Datum
let suppPickSet = 0;
export function suppAutoDate() {
  const now = new Date();
  return now.getHours() < 4 ? addDays(todayStr(), -1) : todayStr();
}
export function suppCard(date = null) {
  const auto = suppAutoDate();
  if (suppPick && Date.now() - suppPickSet > 30 * 60000) suppPick = null; // Auswahl nach 30 Min. zurücksetzen
  const target = date || suppPick || auto;
  const list = supplements();
  const d = day(target);
  const taken = d.supps || {};
  const done = list.filter((s) => taken[s.id]).length;
  const today = todayStr(), yest = addDays(today, -1);
  const showToggle = !date && list.length;
  return h('div', { class: 'card' },
    h('div', { class: 'card-h' }, h('h3', null, 'Supplements'), h('span', { class: 'badge ' + (list.length && done === list.length ? 'g' : '') }, `${done}/${list.length}`)),
    showToggle ? h('div', { class: 'mb' }, seg([{ value: yest, label: 'Gestern' }, { value: today, label: 'Heute' }], target, (v) => { suppPick = v; suppPickSet = Date.now(); refresh(); })) : null,
    showToggle && target !== today ? h('div', { class: 'xs muted mb' }, auto !== today && !suppPick ? 'Bis 4 Uhr zählen Häkchen noch für gestern.' : 'Du hakst gerade für gestern ab.') : null,
    list.length ? list.map((s) => checkRow(s.name, !!taken[s.id], (on) => { updDay(target, { supps: { ...(day(target).supps || {}), [s.id]: on } }); refresh(); }, suppDoseText(s)))
      : h('div', null, h('div', { class: 'small muted mb' }, 'Lege deine Supplements mit Dosis an (z. B. Kreatin, Omega-3, D3, Magnesium).'),
        h('button', { class: 'btn sm', onclick: () => location.hash = 'mehr/supplements' }, 'Einrichten')));
}

/* ---------- Seiten unter „Mehr“ ---------- */
export function supplementsPage() {
  const list = supplements();
  const days = [...weekDates(addDays(todayStr(), -7)), ...weekDates()].filter((d) => d <= todayStr()); // letzte + diese Woche (Mo–So)
  const adherence = list.map((s) => ({ s, n: days.filter((dt) => day(dt).supps?.[s.id]).length }));
  return {
    title: 'Supplements', back: 'mehr',
    node: h('div', null,
      suppCard(),
      h('div', { class: 'section-t' }, 'Verwalten'),
      list.length ? h('div', { class: 'list' }, list.map((s) => li({ icon: 'pill', color: '#66D4CF', title: s.name, sub: suppDoseText(s) + (s.nutrient ? ' · zählt zu Mikros' : ''), onclick: () => editSupplement(s) }))) : null,
      h('button', { class: 'btn primary block', onclick: () => editSupplement(null) }, icon('plus'), 'Supplement hinzufügen'),
      !list.length ? h('div', { class: 'chips mt', style: { flexWrap: 'wrap' } }, [
        { name: 'Kreatin', form: 'Gramm', units: 5, perUnit: 1, unit: 'g', time: 'täglich' },
        { name: 'Omega-3', form: 'Kapsel', units: 2, perUnit: 500, unit: 'mg', nutrient: 'epa', time: 'zum Essen' },
        { name: 'Vitamin D3', form: 'Tropfen', units: 1, perUnit: 1000, unit: 'IE', nutrient: 'vitD', time: 'morgens' },
        { name: 'Magnesium', form: 'Kapsel', units: 1, perUnit: 200, unit: 'mg', nutrient: 'mg', time: 'abends' },
      ].map((p) => h('button', { class: 'chip', onclick: () => editSupplement({ ...p }) }, '+ ' + p.name))) : null,
      list.length ? h('div', null, h('div', { class: 'section-t' }, 'Einnahme letzte & diese Woche (Mo–So)'),
        h('div', { class: 'card' }, adherence.map(({ s, n }) => progressRow(s.name, n, days.length, 'Tage')))) : null),
  };
}

export function caffeinePage() {
  const sum = caffeineSummary();
  const days = lastNDates(14);
  const l = lifestyle();
  return {
    title: 'Koffein', back: 'mehr',
    node: h('div', null,
      h('div', { class: 'card accent tap', onclick: () => openCaffeine() },
        h('div', { class: 'grid3' },
          h('div', null, h('div', { class: 'mid' }, fmt(sum.total)), h('div', { class: 'xs muted' }, 'mg heute')),
          h('div', null, h('div', { class: 'mid' }, fmt(sum.now)), h('div', { class: 'xs muted' }, 'mg jetzt im Körper')),
          h('div', null, h('div', { class: 'mid ' + (sum.atBed > 50 ? 'yellow' : '') }, fmt(sum.atBed)), h('div', { class: 'xs muted' }, `mg um ${l.bedtime}`))),
        h('div', { class: 'small mt' }, `Cutoff heute: `, h('b', null, sum.cutoff + ' Uhr'))),
      h('button', { class: 'btn primary block mb', onclick: () => openCaffeine() }, icon('plus'), 'Getränk eintragen'),
      h('div', { class: 'card' }, h('h3', { class: 'h3 mb' }, 'Letzte 14 Tage'),
        barChart(days.map((d) => ({ label: relDay(d), short: d.slice(8), value: cafEntries(d).reduce((s, c) => s + c.mg, 0) })), { unit: 'mg', target: 400 }),
        h('div', { class: 'xs muted' }, 'Gestrichelt: 400 mg (sichere Tagesmenge für Erwachsene laut EFSA).')),
      h('div', { class: 'card' }, h('h3', { class: 'h3 mb' }, 'Einstellungen'),
        kv('Schlafenszeit', l.bedtime + ' Uhr'), kv('Cutoff', `${l.cutoffH} h vorher`),
        h('button', { class: 'btn sm mt', onclick: () => location.hash = 'mehr/schlaf' }, 'Ändern'))),
  };
}

export const EVENING = ['Bildschirme aus / Nachtmodus', 'Licht dimmen', 'Schlafzimmer kühl (ca. 18 °C)', 'Morgen vorbereiten (Tasche, Essen)', 'Kurz runterkommen (lesen, dehnen)'];

export function sleepPage() {
  const l = lifestyle();
  const days = lastNDates(28);
  const sleeps = days.map((d) => ({ x: d, y: day(d).sleep?.h })).filter((p) => p.y);
  const last7 = weekDates().filter((d) => d <= todayStr()).map((d) => day(d)); // diese Woche (Mo–So)
  const avgH = avg(last7.map((d) => d.sleep?.h).filter(Boolean));
  const avgQ = avg(last7.map((d) => d.sleep?.q).filter(Boolean));
  const avgSteps = avg(last7.map((d) => stepsOf(d)).filter(Boolean));
  const cardioWeek = weekDates().filter((d) => day(d).cardio).length;
  const lightDays = last7.filter((d) => d.light).length;
  const vals = { ...l };
  const save = () => {
    saveLifestyle({ ...l, sleepGoal: num(vals.sleepGoal) || 8, bedtime: vals.bedtime, wake: vals.wake, eveningReminder: vals.eveningReminder, cutoffH: num(vals.cutoffH) || 9,
      stepsTarget: num(vals.stepsTarget) || 8000, stepsStart: num(vals.stepsStart) || 6000, stepsStep: num(vals.stepsStep) || 500,
      stepsStartDate: l.stepsStartDate || todayStr(), cardioPerWeek: num(vals.cardioPerWeek) || 2 });
    haptic('success'); toast('Gespeichert'); refresh();
  };
  const t = todayStr();
  return {
    title: 'Schlaf & Alltag', back: 'mehr',
    node: h('div', null,
      h('div', { class: 'grid2 mb' },
        tile('moon', 'Schlaf Ø Woche', avgH ? fmtMax(avgH, 1) : '–', 'h', () => openSleep()),
        tile('star', 'Qualität Ø Woche', avgQ ? fmtMax(avgQ, 1) : '–', '/5', () => openSleep()),
        tile('steps', 'Schritte Ø Woche', avgSteps ? fmt(avgSteps) : '–', '', () => openSteps()),
        tile('heart', 'Cardio diese Woche', cardioWeek, `/${l.cardioPerWeek}`, () => openCardio())),
      h('div', { class: 'card' }, h('h3', { class: 'h3 mb' }, 'Schlafdauer (28 Tage)'),
        lineChart([{ points: sleeps, color: '#BF5AF2', dots: true, fill: true }], { unit: 'h', band: [l.sleepGoal - 0.5, l.sleepGoal + 1], dec: 1 })),
      h('div', { class: 'card' }, h('h3', { class: 'h3 mb' }, 'Heute'),
        checkRow('Morgenlicht (10–30 Min. draußen)', !!day(t).light, (on) => { updDay(t, { light: on }); refresh(); }, `${lightDays}/${last7.length} Tage diese Woche`),
        checkRow('Abendroutine erledigt', !!day(t).evening, (on) => { updDay(t, { evening: on }); refresh(); }, EVENING.join(' · ')),
        h('button', { class: 'btn sm mt-s', onclick: () => openDayCheck() }, 'Energie, Stimmung, Stress eintragen')),
      h('div', { class: 'section-t' }, 'Ziele & Zeiten'),
      h('div', { class: 'card' },
        h('div', { class: 'grid2' },
          field({ key: 'sleepGoal', label: 'Schlafziel (h)', type: 'number' }, vals),
          field({ key: 'cutoffH', label: 'Koffein-Cutoff (h vor Schlaf)', type: 'number' }, vals),
          field({ key: 'bedtime', label: 'Schlafenszeit', type: 'time' }, vals),
          field({ key: 'wake', label: 'Aufstehen', type: 'time' }, vals),
          field({ key: 'eveningReminder', label: 'Abendroutine ab', type: 'time' }, vals),
          field({ key: 'cardioPerWeek', label: 'Cardio pro Woche', type: 'number', int: true }, vals)),
        h('div', { class: 'section-t', style: { marginTop: '6px' } }, 'Schritte – langsam steigern'),
        h('div', { class: 'grid3' },
          field({ key: 'stepsStart', label: 'Start', type: 'number', int: true }, vals),
          field({ key: 'stepsStep', label: '+ pro Woche', type: 'number', int: true }, vals),
          field({ key: 'stepsTarget', label: 'Ziel', type: 'number', int: true }, vals)),
        h('div', { class: 'xs muted mb' }, `Aktuelles Tagesziel: ${fmt(stepsGoal())} Schritte`),
        h('button', { class: 'btn primary block', onclick: save }, 'Speichern'))),
  };
}

export function tile(ic, label, val, unit, onclick, cls = '') {
  return h('button', { class: 'tile ' + cls, onclick: () => { haptic(); onclick(); } },
    h('div', { class: 'lbl' }, icon(ic), label),
    h('div', { class: 'val' }, val, unit ? h('small', null, unit) : null));
}
export { targets, seg, empty };

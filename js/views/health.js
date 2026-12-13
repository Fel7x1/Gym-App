// Blutwerte und Körpermaße.
import { h, icon, sheet, formSheet, confirmSheet, empty, li, chips } from '../ui.js';
import { all, put, del, setting, setSetting } from '../db.js';
import { fmtMax, todayStr, fmtDate, num } from '../util.js';
import { profile } from '../core/settings.js';
import { lineChart } from '../charts.js';
import { render } from '../router.js';

const refresh = () => render();

// Referenzbereiche (Richtwerte für Erwachsene; Labor-Angaben haben Vorrang)
export const MARKERS = [
  { k: 'ldl', label: 'LDL-Cholesterin', unit: 'mg/dl', hi: 116 },
  { k: 'hdl', label: 'HDL-Cholesterin', unit: 'mg/dl', lo: 40, loF: 50 },
  { k: 'tg', label: 'Triglyceride', unit: 'mg/dl', hi: 150 },
  { k: 'chol', label: 'Gesamtcholesterin', unit: 'mg/dl', hi: 200 },
  { k: 'hba1c', label: 'HbA1c', unit: '%', hi: 5.7 },
  { k: 'glu', label: 'Nüchternglukose', unit: 'mg/dl', lo: 70, hi: 100 },
  { k: 'ferritin', label: 'Ferritin', unit: 'ng/ml', lo: 30, hi: 300 },
  { k: 'vitd', label: 'Vitamin D (25-OH)', unit: 'ng/ml', lo: 30, hi: 60 },
  { k: 'b12', label: 'Vitamin B12', unit: 'pg/ml', lo: 300, hi: 900 },
  { k: 'hb', label: 'Hämoglobin', unit: 'g/dl', lo: 13.5, hi: 17.5, loF: 12, hiF: 15.5 },
  { k: 'tsh', label: 'TSH', unit: 'mU/l', lo: 0.4, hi: 4 },
  { k: 'crp', label: 'CRP', unit: 'mg/l', hi: 5 },
  { k: 'crea', label: 'Kreatinin', unit: 'mg/dl', lo: 0.7, hi: 1.3 },
  { k: 'alt', label: 'GPT (ALT)', unit: 'U/l', hi: 50 },
  { k: 'uric', label: 'Harnsäure', unit: 'mg/dl', hi: 7 },
  { k: 'o3i', label: 'Omega-3-Index', unit: '%', lo: 8, hi: 11 },
  { k: 'testo', label: 'Testosteron', unit: 'ng/ml', lo: 3, hi: 10 },
];
const customMarkers = () => setting('customMarkers', []);
const allMarkers = () => [...MARKERS, ...customMarkers()];
const marker = (k) => allMarkers().find((m) => m.k === k) || { k, label: k, unit: '' };

function range(m) {
  const f = profile().sex === 'f';
  return { lo: (f && m.loF) || m.lo, hi: (f && m.hiF) || m.hi };
}
function status(m, v) {
  const { lo, hi } = range(m);
  if ((lo != null && v < lo) || (hi != null && v > hi)) return 'r';
  return 'g';
}
function rangeText(m) {
  const { lo, hi } = range(m);
  if (lo != null && hi != null) return `${fmtMax(lo, 1)}–${fmtMax(hi, 1)} ${m.unit}`;
  if (hi != null) return `< ${fmtMax(hi, 1)} ${m.unit}`;
  if (lo != null) return `> ${fmtMax(lo, 1)} ${m.unit}`;
  return m.unit;
}

export function bloodView() {
  const rows = all('blood');
  const byKey = {};
  for (const r of rows) (byKey[r.key] ||= []).push(r);
  for (const k in byKey) byKey[k].sort((a, b) => (a.date < b.date ? -1 : 1));
  const keys = Object.keys(byKey);
  return {
    title: 'Blutwerte', back: 'mehr',
    actions: [h('button', { class: 'icon-btn acc', onclick: () => addBlood() }, icon('plus'))],
    node: h('div', null,
      h('p', { class: 'small muted mb' }, 'Referenzbereiche sind Richtwerte – maßgeblich ist dein Laborbefund und deine Ärztin bzw. dein Arzt.'),
      keys.length ? h('div', { class: 'list' }, keys.map((k) => {
        const m = marker(k), last = byKey[k][byKey[k].length - 1];
        const st = status(m, last.value);
        return li({ title: m.label, sub: `${fmtDate(last.date, { day: 'numeric', month: 'short', year: 'numeric' })} · Ref. ${rangeText(m)}`,
          right: h('span', { class: 'row', style: { gap: '6px' } }, h('span', { class: 'dot ' + st }), h('b', { class: 'num' }, fmtMax(last.value, 2)), h('span', { class: 'xs muted' }, m.unit)),
          onclick: () => markerDetail(k) });
      })) : empty('blood', 'Noch keine Blutwerte. Trage deinen letzten Befund ein.'),
      h('button', { class: 'btn primary block', onclick: () => addBlood() }, icon('plus'), 'Werte eintragen')),
  };
}

function addBlood(preKey) {
  const st = { date: todayStr(), vals: {} };
  const s = sheet('Blutwerte eintragen', () => h('div', null,
    h('label', { class: 'field' }, h('span', null, 'Datum der Blutabnahme'), h('input', { type: 'date', value: st.date, oninput: (e) => (st.date = e.target.value) })),
    h('div', { class: 'xs muted mb' }, 'Nur ausfüllen, was im Befund steht.'),
    allMarkers().filter((m) => !preKey || m.k === preKey).map((m) => h('div', { class: 'row', style: { marginBottom: '8px' } },
      h('div', { class: 'grow' }, h('div', { class: 'small bold' }, m.label), h('div', { class: 'xs muted' }, 'Ref. ' + rangeText(m))),
      h('input', { inputmode: 'decimal', style: { width: '110px', textAlign: 'right' }, placeholder: m.unit, oninput: (e) => (st.vals[m.k] = e.target.value) }))),
    !preKey ? h('button', { class: 'plain-btn mb', onclick: () => formSheet('Eigener Marker', [{ key: 'label', label: 'Name' }, { key: 'unit', label: 'Einheit' }, { key: 'lo', label: 'Untergrenze (optional)', type: 'number' }, { key: 'hi', label: 'Obergrenze (optional)', type: 'number' }], (v) => {
      if (!v.label.trim()) return false;
      setSetting('customMarkers', [...customMarkers(), { k: 'c_' + Date.now().toString(36), label: v.label.trim(), unit: v.unit, lo: num(v.lo), hi: num(v.hi) }]);
      s.refresh();
    }) }, '+ Eigenen Marker anlegen') : null,
    h('button', { class: 'btn primary block mt', onclick: () => {
      let n = 0;
      for (const [k, v] of Object.entries(st.vals)) { const x = num(v); if (x != null) { put('blood', { date: st.date, key: k, value: x }); n++; } }
      s.close(); refresh();
    } }, 'Speichern')));
}

function markerDetail(k) {
  const m = marker(k);
  const s = sheet(m.label, () => {
    const rows = all('blood').filter((r) => r.key === k).sort((a, b) => (a.date < b.date ? -1 : 1));
    const { lo, hi } = range(m);
    return h('div', null,
      h('div', { class: 'small muted mb' }, 'Referenz: ' + rangeText(m)),
      rows.length > 1 ? h('div', { class: 'card' }, lineChart([{ points: rows.map((r) => ({ x: r.date, y: r.value })), color: 'var(--accent)', dots: true }], { unit: m.unit, dec: 2, band: lo != null && hi != null ? [lo, hi] : null, target: lo == null || hi == null ? (hi ?? lo) : null })) : null,
      h('div', { class: 'list' }, [...rows].reverse().map((r) => h('div', { class: 'li' },
        h('span', { class: 'dot ' + status(m, r.value) }),
        h('div', { class: 'grow' }, h('div', { class: 't num' }, `${fmtMax(r.value, 2)} ${m.unit}`), h('div', { class: 's' }, fmtDate(r.date, { day: 'numeric', month: 'long', year: 'numeric' }))),
        h('button', { class: 'icon-btn', onclick: async () => { if (await confirmSheet('Wert löschen?', { ok: 'Löschen', danger: true })) { del('blood', r.id); s.refresh(); refresh(); } } }, icon('trash'))))),
      h('button', { class: 'btn block', onclick: () => { s.close(); addBlood(k); } }, icon('plus'), 'Neuen Wert'));
  });
}

/* ---------- Körpermaße ---------- */
const MEASURES = [['waist', 'Taille'], ['chest', 'Brust'], ['arm', 'Oberarm'], ['thigh', 'Oberschenkel'], ['hip', 'Hüfte'], ['neck', 'Hals'], ['calf', 'Wade']];
let mSel = 'waist';
export function measuresView() {
  const rows = all('measures').sort((a, b) => (a.date < b.date ? -1 : 1));
  const last = rows[rows.length - 1];
  const first = rows[0];
  const pts = rows.filter((r) => r[mSel] != null).map((r) => ({ x: r.date, y: r[mSel] }));
  return {
    title: 'Körpermaße', back: 'mehr',
    actions: [h('button', { class: 'icon-btn acc', onclick: addMeasure }, icon('plus'))],
    node: h('div', null,
      last ? h('div', { class: 'card' },
        h('div', { class: 'card-h' }, h('h3', null, 'Aktuell'), h('span', { class: 'xs muted' }, fmtDate(last.date))),
        MEASURES.filter(([k]) => last[k] != null).map(([k, l]) => {
          const d = first && first !== last && first[k] != null ? last[k] - first[k] : null;
          return h('div', { class: 'kv' }, h('span', null, l), h('span', { class: 'v' }, `${fmtMax(last[k], 1)} cm`, d != null ? h('span', { class: 'xs muted' }, `  (${d > 0 ? '+' : ''}${fmtMax(d, 1)})`) : null));
        })) : empty('ruler', 'Miss alle 2–4 Wochen morgens an denselben Stellen.'),
      rows.length > 1 ? h('div', { class: 'card' }, h('div', { class: 'mb' }, chips(MEASURES.map(([k, l]) => ({ value: k, label: l })), mSel, (v) => { mSel = v; refresh(); })),
        lineChart([{ points: pts, color: 'var(--accent)', dots: true }], { unit: 'cm', dec: 1 })) : null,
      h('button', { class: 'btn primary block', onclick: addMeasure }, icon('plus'), 'Maße eintragen'),
      rows.length ? h('div', null, h('div', { class: 'section-t' }, 'Alle Messungen'),
        h('div', { class: 'list' }, [...rows].reverse().map((r) => li({ title: fmtDate(r.date, { day: 'numeric', month: 'long', year: 'numeric' }), sub: MEASURES.filter(([k]) => r[k] != null).map(([k, l]) => `${l} ${fmtMax(r[k], 1)}`).join(' · '),
          onclick: async () => { if (await confirmSheet('Messung löschen?', { ok: 'Löschen', danger: true })) { del('measures', r.id); refresh(); } } })))) : null),
  };
}
function addMeasure() {
  formSheet('Körpermaße (cm)', [{ key: 'date', label: 'Datum', type: 'date', value: todayStr() }, ...MEASURES.map(([k, l]) => ({ key: k, label: l, type: 'number' }))], (v) => {
    const r = { date: v.date || todayStr() };
    let any = false;
    for (const [k] of MEASURES) { const x = num(v[k]); if (x != null) { r[k] = x; any = true; } }
    if (!any) return false;
    put('measures', r); refresh();
  });
}

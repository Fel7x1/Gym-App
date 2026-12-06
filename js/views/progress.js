// Tab „Fortschritt“: Gewicht, Kraft, Kennzahlen, Wochenrückblick, Tipps.
import { h, icon, chips, haptic, toast, empty, li, seg } from '../ui.js';
import { all, get } from '../db.js';
import { fmt, fmtMax, todayStr, lastNDates, relDay, avg, fmtDate } from '../util.js';
import { targets, saveTargets, lifestyle, stepsGoal, fiberTarget } from '../core/settings.js';
import { dayTotals } from '../core/nutrition.js';
import { workouts, exHistory, exById, weekStreak } from '../core/training.js';
import { weightTrend, avg7, periodStats, tips, logStreak, weekRange } from '../core/insights.js';
import { waterTotal } from './lifestyle.js';
import { lineChart } from '../charts.js';
import { openWeight } from './lifestyle.js';
import { kv, badge } from './common.js';
import { render, go } from '../router.js';

const st = { metric: 'kcal', ex: null, range: 30, week: 0 };
const refresh = () => render();

export function progressView() {
  return {
    title: 'Fortschritt',
    node: h('div', null,
      streakRow(),
      weightCard(),
      reviewCard(),
      tipsCard(),
      metricCard(),
      strengthCard(),
      h('div', { class: 'section-t' }, 'Körper & Gesundheit'),
      h('div', { class: 'list' },
        li({ emoji: '📸', title: 'Fortschrittsfotos', sub: 'Foto-Tag & Vergleich', onclick: () => go('mehr/fotos') }),
        li({ emoji: '📏', title: 'Körpermaße', onclick: () => go('mehr/masse') }),
        li({ emoji: '🩸', title: 'Blutwerte', onclick: () => go('mehr/blut') }))),
  };
}

function streakRow() {
  const items = [
    ['🔥', logStreak(), 'Tage erfasst'],
    ['🏋️', weekStreak(), 'Wochen aktiv'],
    ['💪', workouts().length, 'Trainings'],
  ];
  return h('div', { class: 'grid3 mb' }, items.map(([e, v, l]) => h('div', { class: 'card tight center', style: { marginBottom: 0 } },
    h('div', { style: { fontSize: '20px' } }, e), h('div', { class: 'mid' }, fmt(v)), h('div', { class: 'xs muted' }, l))));
}

function weightCard() {
  const wt = weightTrend();
  const pts = wt.ws.filter((p) => p.x >= lastNDates(90)[0]);
  const avgPts = pts.map((p) => ({ x: p.x, y: avg7(p.x, wt.ws) }));
  const t = targets();
  return h('div', { class: 'card' },
    h('div', { class: 'card-h' }, h('h3', null, 'Gewicht'), h('button', { class: 'plain-btn', onclick: () => openWeight() }, '+ Eintragen')),
    h('div', { class: 'row mb', style: { alignItems: 'flex-end', gap: '18px' } },
      h('div', null, h('div', { class: 'xs muted' }, 'Ø 7 Tage'), h('div', { class: 'big' }, wt.current ? fmtMax(wt.current, 1) : '–', h('span', { class: 'small muted' }, ' kg'))),
      h('div', null, h('div', { class: 'xs muted' }, 'zur Vorwoche'),
        h('div', { class: 'mid ' + (wt.weekly == null ? '' : wt.weekly >= wt.corridor[0] && wt.weekly <= wt.corridor[1] ? 'acc' : 'yellow') }, wt.weekly == null ? '–' : (wt.weekly > 0 ? '+' : '') + fmtMax(wt.weekly, 2) + ' %'))),
    pts.length >= 2 ? lineChart([
      { points: avgPts, color: 'var(--accent)', width: 2.6, label: 'Ø7' },
      { points: pts, color: '#8e8e93', dots: true, line: false, dotR: 2.2, dotOpacity: .7 },
    ], { unit: 'kg', dec: 1, hint: 'Linie = 7-Tage-Schnitt, Punkte = Tageswerte' }) : h('div', { class: 'small muted' }, 'Trage morgens dein Gewicht ein – ab ein paar Tagen erscheint hier der Trend.'),
    h('div', { class: 'xs muted mt-s' }, `Zielkorridor: ${fmtMax(wt.corridor[0], 2)} bis ${fmtMax(wt.corridor[1], 2)} % pro Woche`),
    wt.advice ? h('div', { class: 'hint ' + (wt.advice.dir === 0 ? 'up' : 'warn'), style: { marginTop: '10px' } }, h('span', null, wt.advice.text)) : h('div', { class: 'xs muted mt-s' }, 'Eine Kalorien-Empfehlung gibt es nach 2–3 Wochen Gewichtsdaten.'),
    wt.advice && wt.advice.dir !== 0 ? h('button', { class: 'btn sm mt-s', onclick: () => {
      const nt = { ...t, kcal: t.kcal + wt.advice.kcal, c: Math.max(0, t.c + Math.round(wt.advice.kcal / 4)) };
      saveTargets(nt); haptic('success'); toast(`Ziel jetzt ${fmt(nt.kcal)} kcal (Kohlenhydrate angepasst)`); refresh();
    } }, `Übernehmen (${wt.advice.kcal > 0 ? '+' : ''}${wt.advice.kcal} kcal)`) : null);
}

function reviewCard() {
  const dates = weekRange(st.week);
  const s = periodStats(dates);
  const nd = dates.length;
  const t = targets();
  const l = lifestyle();
  const row = (label, val, target, unit, ok) => h('div', { class: 'kv' }, h('span', null, label),
    h('span', { class: 'v ' + (val == null ? 'muted' : ok ? 'acc' : 'yellow') }, val == null ? '–' : `${val}${unit}${target != null ? ' / ' + target + unit : ''}`));
  return h('div', { class: 'card' },
    h('div', { class: 'card-h' }, h('h3', null, 'Wochenrückblick'), h('div', { style: { width: '170px' } }, seg([{ value: 0, label: 'Diese' }, { value: -1, label: 'Letzte' }], st.week, (v) => { st.week = v; refresh(); }))),
    h('div', { class: 'xs muted mb' }, `${fmtDate(dates[0], { weekday: 'short', day: 'numeric', month: 'short' })} – ${fmtDate(dates[nd - 1], { weekday: 'short', day: 'numeric', month: 'short' })}${st.week === 0 && nd < 7 ? ` · ${nd} von 7 Tagen` : ''}`),
    row('Tage erfasst', s.loggedDays, nd, '', s.loggedDays >= nd - 1),
    row('Ø Kalorien', s.kcal && fmt(s.kcal), fmt(t.kcal), '', s.kcal && Math.abs(s.kcal - t.kcal) <= t.kcal * 0.08),
    row('Ø Eiweiß', s.p && fmt(s.p), fmt(t.p), ' g', s.p >= t.p * 0.95),
    row('Ø Ballaststoffe', s.fib && fmt(s.fib), fmt(fiberTarget()), ' g', s.fib >= fiberTarget() * 0.9),
    row('Ø Wasser', s.water && fmtMax(s.water / 1000, 1), fmtMax(t.water / 1000, 1), ' l', s.water >= t.water * 0.9),
    row('Trainings', s.workouts, null, '', s.workouts >= 2 || st.week === 0),
    row('Harte Sätze', s.sets, null, '', true),
    row('Cardio-Einheiten', s.cardio, l.cardioPerWeek, '', s.cardio >= l.cardioPerWeek || (st.week === 0 && nd < 7)),
    row('Ø Schlaf', s.sleep && fmtMax(s.sleep, 1), fmtMax(l.sleepGoal, 1), ' h', s.sleep >= l.sleepGoal - 0.25),
    row('Ø Schritte', s.steps && fmt(s.steps), fmt(stepsGoal()), '', s.steps >= stepsGoal() * 0.95),
    row('Morgenlicht', s.light, nd, ' Tage', s.light >= Math.round(nd * 0.7)),
    s.suppDays != null ? row('Supplements komplett', s.suppDays, nd, ' Tage', s.suppDays >= nd - 1) : null,
    row('Koffein nach Cutoff', s.lateCaf, null, ' Tage', s.lateCaf === 0),
    s.energy ? row('Ø Energie / Stimmung / Stress', `${fmtMax(s.energy, 1)} / ${fmtMax(s.mood, 1)} / ${fmtMax(s.stress, 1)}`, null, '', true) : null);
}

function tipsCard() {
  const ts = tips();
  if (!ts.length) return h('div', { class: 'card accent' }, h('div', { class: 'row' }, h('span', { style: { fontSize: '22px' } }, '✨'), h('div', { class: 'small' }, 'Keine Auffälligkeiten – weiter so! Tipps erscheinen, sobald genug Daten da sind.')));
  return h('div', { class: 'card' }, h('h3', { class: 'h3 mb' }, 'Hinweise'),
    ts.map((t) => h('div', { class: 'row', style: { alignItems: 'flex-start', padding: '8px 0', borderBottom: '1px solid var(--line)' } }, h('span', { style: { fontSize: '18px' } }, t.e), h('div', { class: 'small', style: { color: '#d1d1d6' } }, t.t))));
}

const METRICS = {
  kcal: { label: 'Kalorien', unit: 'kcal', get: (d) => nutr(d, 'kcal'), target: () => targets().kcal, dec: 0 },
  p: { label: 'Eiweiß', unit: 'g', get: (d) => nutr(d, 'p'), target: () => targets().p, dec: 0 },
  fib: { label: 'Ballaststoffe', unit: 'g', get: (d) => nutr(d, 'fib'), target: () => fiberTarget(), dec: 0 },
  sleep: { label: 'Schlaf', unit: 'h', get: (d) => get('days', d)?.sleep?.h, target: () => lifestyle().sleepGoal, dec: 1 },
  steps: { label: 'Schritte', unit: '', get: (d) => get('days', d)?.steps, target: () => stepsGoal(), dec: 0 },
  water: { label: 'Wasser', unit: 'l', get: (d) => (waterTotal(d) || null) && waterTotal(d) / 1000, target: () => targets().water / 1000, dec: 1 },
  energy: { label: 'Energie', unit: '/5', get: (d) => get('days', d)?.mood?.energy, dec: 0 },
  bf: { label: 'Körperfett', unit: '%', get: (d) => get('days', d)?.bf, dec: 1 },
};
const loggedDates = () => new Set(all('log').map((e) => e.date));
function nutr(d, k) { return loggedDates().has(d) ? dayTotals(d)[k] : null; }

function metricCard() {
  const m = METRICS[st.metric];
  const dates = lastNDates(st.range);
  const pts = dates.map((d) => ({ x: d, y: m.get(d) })).filter((p) => p.y != null && !Number.isNaN(p.y));
  const a = avg(pts.map((p) => p.y));
  return h('div', { class: 'card' },
    h('div', { class: 'card-h' }, h('h3', null, 'Verlauf'), h('div', { style: { width: '150px' } }, chips([{ value: 30, label: '30 T' }, { value: 90, label: '90 T' }], st.range, (v) => { st.range = v; refresh(); }))),
    h('div', { class: 'mb' }, chips(Object.entries(METRICS).map(([k, v]) => ({ value: k, label: v.label })), st.metric, (v) => { st.metric = v; refresh(); })),
    lineChart([{ points: pts, color: 'var(--accent)', dots: true, fill: true }], { unit: m.unit, dec: m.dec, target: m.target?.() }),
    a != null ? h('div', { class: 'xs muted' }, `Ø ${fmtMax(a, m.dec)} ${m.unit}${m.target ? ' · Ziel ' + fmtMax(m.target(), m.dec) + ' ' + m.unit : ''}`) : null);
}

function strengthCard() {
  const ids = [...new Set(workouts().flatMap((w) => w.ex.map((e) => e.ex)))];
  if (!ids.length) return h('div', { class: 'card' }, h('h3', { class: 'h3 mb' }, 'Kraft'), empty('🏋️', 'Nach den ersten Trainings siehst du hier 1RM-Verläufe und Rekorde.'));
  const hist = Object.fromEntries(ids.map((id) => [id, exHistory(id)]));
  if (!st.ex || !hist[st.ex]) st.ex = ids.sort((a, b) => hist[b].length - hist[a].length)[0];
  const prs = ids.map((id) => { const h0 = hist[id]; const b = h0.reduce((x, y) => (y.best > x.best ? y : x)); return { id, best: b.best, date: b.date }; }).sort((a, b) => b.best - a.best);
  const sel = hist[st.ex];
  return h('div', null,
    h('div', { class: 'card' },
      h('h3', { class: 'h3 mb' }, 'Kraft (geschätztes 1RM)'),
      h('div', { class: 'mb' }, chips(ids.map((id) => ({ value: id, label: exById(id).name })), st.ex, (v) => { st.ex = v; refresh(); })),
      lineChart([{ points: sel.map((x) => ({ x: x.date, y: x.best, note: x.sets.map((s) => `${fmtMax(s.w, 2)}×${s.r}`).join(', ') })), color: 'var(--accent)', dots: true, fill: true }], { unit: 'kg', dec: 1 })),
    h('div', { class: 'card' }, h('h3', { class: 'h3 mb' }, '🏆 Rekorde'),
      prs.slice(0, 10).map((p) => h('div', { class: 'kv' }, h('span', null, exById(p.id).name), h('span', { class: 'v' }, `${fmtMax(p.best, 1)} kg `, h('span', { class: 'xs muted' }, relDay(p.date)))))));
}
export { badge, kv, icon };

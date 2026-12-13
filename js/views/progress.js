// Tab „Fortschritt“: Gewicht, Kraft, Kennzahlen, Wochenrückblick, Tipps.
import { h, icon, chips, haptic, toast, empty, li, seg } from '../ui.js';
import { all, get } from '../db.js';
import { fmt, fmtMax, todayStr, lastNDates, relDay, avg, fmtDate } from '../util.js';
import { targets, saveTargets, lifestyle, stepsGoal, fiberTarget } from '../core/settings.js';
import { dayTotals } from '../core/nutrition.js';
import { workouts, exHistory, exById, weekStreak, exRecords, setText } from '../core/training.js';
import { weightTrend, avg7, periodStats, tips, logStreak, weekRange, weightWeekCompare, weightWeeks } from '../core/insights.js';
import { stepsOf, socialMin } from '../core/activity.js';
import { reviewTable, reviewNav } from './review.js';
import { exerciseChart, EX_METRICS, exerciseDetail } from './training.js';
import { fmtRange, WD } from '../util.js';
import { waterTotal } from './lifestyle.js';
import { lineChart } from '../charts.js';
import { openWeight } from './lifestyle.js';
import { kv, badge } from './common.js';
import { render, go } from '../router.js';

const st = { metric: 'weight', ex: null, range: 90, week: 0, exMetric: 'top' };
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
        li({ icon: 'camera', title: 'Fortschrittsfotos', sub: 'Foto-Tag & Vergleich', onclick: () => go('mehr/fotos') }),
        li({ icon: 'ruler', title: 'Körpermaße', onclick: () => go('mehr/masse') }),
        li({ icon: 'blood', title: 'Blutwerte', onclick: () => go('mehr/blut') }))),
  };
}

function streakRow() {
  const items = [
    ['flame', logStreak(), 'Tage erfasst in Folge'],
    ['cal', weekStreak(), 'Wochen aktiv'],
    ['dumbbell', workouts().length, 'Trainings'],
  ];
  return h('div', { class: 'grid3 mb' }, items.map(([e, v, l]) => h('div', { class: 'card tight center', style: { marginBottom: 0 } },
    h('div', { class: 'muted', style: { height: '20px' } }, icon(e)), h('div', { class: 'mid' }, fmt(v)), h('div', { class: 'xs muted' }, l))));
}

function weightCard() {
  const c = weightWeekCompare();
  const wt = weightTrend();
  const t = targets();
  const weeks = weightWeeks(8);
  const vals = weeks.map((w) => w.avg).filter((v) => v != null);
  const lo = vals.length ? Math.min(...vals) : 0, hi = vals.length ? Math.max(...vals) : 1;
  const span = Math.max(hi - lo, 0.6);
  const today = todayStr();
  const sgn = (v, d) => (v > 0 ? '+' : v < 0 ? '−' : '±') + fmtMax(Math.abs(v), d);
  return h('div', { class: 'card' },
    h('div', { class: 'card-h' }, h('h3', null, 'Gewicht'), h('button', { class: 'plain-btn', onclick: () => openWeight() }, '+ Eintragen')),
    h('div', { class: 'row', style: { alignItems: 'flex-end', gap: '22px' } },
      h('div', null, h('div', { class: 'xs muted' }, 'Ø diese Woche'), h('div', { class: 'big', style: { lineHeight: 1.05 } }, c.cur.avg != null ? fmtMax(c.cur.avg, 1) : '–', h('span', { class: 'small muted', style: { fontWeight: 600 } }, ' kg'))),
      h('div', { style: { paddingBottom: '3px' } }, h('div', { class: 'xs muted' }, 'Ø Vorwoche'), h('div', { class: 'mid', style: { color: '#c7c7cc' } }, c.prev.avg != null ? fmtMax(c.prev.avg, 1) : '–', h('span', { class: 'small muted' }, ' kg')))),
    c.diff != null ? h('div', { class: 'row mt', style: { gap: '8px', flexWrap: 'wrap' } },
      h('span', { class: 'delta-pill ' + (c.inCorridor ? 'g' : 'y') }, icon(c.diff >= 0 ? 'arrowUp' : 'arrowDown'), `${sgn(c.diff, 1)} kg · ${sgn(c.pct, 2)} %`),
      h('span', { class: 'xs muted' }, c.inCorridor ? `im Ziel (${sgn(c.corridor[0], 2)} bis ${sgn(c.corridor[1], 2)} %)` : `Ziel ${sgn(c.corridor[0], 2)} bis ${sgn(c.corridor[1], 2)} % pro Woche`))
      : h('div', { class: 'xs muted mt-s' }, 'Für den Vergleich brauchst du Wiegungen in dieser und der letzten Woche (Mo–So).'),
    vals.length ? h('div', null,
      h('div', { class: 'xs muted', style: { margin: '18px 0 6px' } }, 'Wochen-Ø, letzte 8 Wochen'),
      h('div', { class: 'wbars', role: 'img', 'aria-label': 'Balkendiagramm Wochendurchschnitt Gewicht' }, weeks.map((w, i) => {
        const cur = i === weeks.length - 1, prev = i === weeks.length - 2;
        const hgt = w.avg == null ? 0 : 18 + ((w.avg - lo) / span) * 78;
        return h('button', { class: 'wbar' + (cur ? ' cur' : prev ? ' prev' : ''), onclick: () => { haptic(); toast(`KW ${w.kw}: ${w.avg != null ? fmtMax(w.avg, 2) + ' kg (' + w.n + '× gewogen)' : 'keine Werte'}`); } },
          h('span', { class: 'wv' }, w.avg != null ? fmtMax(w.avg, 1) : '–'),
          h('i', { style: { height: hgt + 'px', opacity: w.avg == null ? 0 : 1 } }),
          h('span', { class: 'wk' }, 'KW' + w.kw));
      }))) : null,
    h('div', { class: 'wdays-h row between' }, h('span', { class: 'small bold' }, `Diese Woche · ${fmtRange(c.cur.dates[0], c.cur.dates[6])}`), h('span', { class: 'xs muted' }, `${c.cur.n} von 7 gewogen`)),
    h('div', { class: 'wdays' }, c.cur.vals.map((v, i) => {
      const future = v.d > today, isToday = v.d === today;
      return h('button', { class: 'wday' + (future ? ' fut' : '') + (isToday && v.w == null ? ' todo' : ''), disabled: future, onclick: () => { haptic(); openWeight(v.d); } },
        h('span', { class: 'xs' }, WD[i]), h('b', null, v.w != null ? fmtMax(v.w, 1) : isToday ? '+' : '–'));
    })),
    wt.advice ? h('div', { class: 'hint ' + (wt.advice.dir === 0 ? 'up' : 'warn'), style: { marginTop: '12px' } }, icon(wt.advice.dir === 0 ? 'trend' : 'alert'), h('span', null, wt.advice.text)) : h('div', { class: 'xs muted mt' }, 'Eine Kalorien-Empfehlung gibt es nach 2–3 Wochen Gewichtsdaten.'),
    wt.advice && wt.advice.dir !== 0 ? h('button', { class: 'btn sm mt-s', onclick: () => {
      const nt = { ...t, kcal: t.kcal + wt.advice.kcal, c: Math.max(0, t.c + Math.round(wt.advice.kcal / 4)) };
      saveTargets(nt); haptic('success'); toast(`Ziel jetzt ${fmt(nt.kcal)} kcal (Kohlenhydrate angepasst)`); refresh();
    } }, `Übernehmen (${wt.advice.kcal > 0 ? '+' : ''}${wt.advice.kcal} kcal)`) : null);
}

function reviewCard() {
  return h('div', null,
    h('div', { class: 'section-t' }, 'Wochenrückblick'),
    reviewNav(st.week, (v) => { st.week = v; refresh(); }),
    h('div', { class: 'card', style: { padding: '8px 14px 4px' } }, reviewTable(st.week)),
    h('div', { class: 'xs muted mb', style: { margin: '-4px 4px 12px' } }, 'Δ grün = besser als die Vorwoche, gelb = schlechter. Wert grün = Ziel erreicht. Ernährung, Schlaf und Schritte als Ø pro Tag.'));
}

function tipsCard() {
  const ts = tips();
  if (!ts.length) return h('div', { class: 'card accent' }, h('div', { class: 'row' }, h('span', { class: 'acc' }, icon('checkCircle')), h('div', { class: 'small' }, 'Keine Auffälligkeiten – weiter so! Tipps erscheinen, sobald genug Daten da sind.')));
  return h('div', { class: 'card' }, h('h3', { class: 'h3 mb' }, 'Hinweise'),
    ts.map((t) => h('div', { class: 'row', style: { alignItems: 'flex-start', padding: '8px 0', borderBottom: '1px solid var(--line)' } }, h('span', { class: 'muted', style: { marginTop: '1px' } }, icon(t.e)), h('div', { class: 'small', style: { color: '#d1d1d6' } }, t.t))));
}

const METRICS = {
  weight: { label: 'Gewicht', unit: 'kg', get: (d) => get('days', d)?.weight, dec: 1 },
  kcal: { label: 'Kalorien', unit: 'kcal', get: (d) => nutr(d, 'kcal'), target: () => targets().kcal, dec: 0 },
  p: { label: 'Eiweiß', unit: 'g', get: (d) => nutr(d, 'p'), target: () => targets().p, dec: 0 },
  fib: { label: 'Ballaststoffe', unit: 'g', get: (d) => nutr(d, 'fib'), target: () => fiberTarget(), dec: 0 },
  sleep: { label: 'Schlaf', unit: 'h', get: (d) => get('days', d)?.sleep?.h, target: () => lifestyle().sleepGoal, dec: 1 },
  steps: { label: 'Schritte', unit: '', get: (d) => stepsOf(get('days', d)), target: () => stepsGoal(), dec: 0 },
  social: { label: 'Social Media', unit: 'Min.', get: (d) => socialMin(get('days', d)), dec: 0 },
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
    st.metric === 'weight' && pts.length >= 2
      ? lineChart([{ points: pts.map((p) => ({ x: p.x, y: avg7(p.x, pts) })), color: 'var(--accent)', width: 2.6, label: 'Ø7' }, { points: pts, color: '#8e8e93', dots: true, line: false, dotR: 2.2, dotOpacity: .7 }], { unit: 'kg', dec: 1, hint: 'Linie = 7-Tage-Schnitt, Punkte = Tageswerte' })
      : lineChart([{ points: pts, color: 'var(--accent)', dots: true, fill: true }], { unit: m.unit, dec: m.dec, target: m.target?.() }),
    a != null ? h('div', { class: 'xs muted' }, `Ø ${fmtMax(a, m.dec)} ${m.unit}${m.target ? ' · Ziel ' + fmtMax(m.target(), m.dec) + ' ' + m.unit : ''}`) : null);
}

function strengthCard() {
  const ids = [...new Set(workouts().flatMap((w) => w.ex.map((e) => e.ex)))];
  if (!ids.length) return h('div', { class: 'card' }, h('h3', { class: 'h3 mb' }, 'Kraft'), empty('dumbbell', 'Nach den ersten Trainings siehst du hier Verläufe und Rekorde.'));
  const hist = Object.fromEntries(ids.map((id) => [id, exHistory(id)]));
  const order = [...ids].sort((a, b) => hist[b].length - hist[a].length);
  if (!st.ex || !hist[st.ex]) st.ex = order[0];
  const recs = order.map((id) => ({ id, top: exRecords(id).top })).filter((r) => r.top);
  return h('div', null,
    h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('h3', null, 'Kraft je Übung'), h('button', { class: 'plain-btn', onclick: () => exerciseDetail(st.ex) }, 'Details')),
      h('div', { class: 'mb' }, chips(order.map((id) => ({ value: id, label: exById(id).name })), st.ex, (v) => { st.ex = v; refresh(); })),
      h('div', { class: 'mb' }, seg(Object.entries(EX_METRICS).map(([value, m]) => ({ value, label: value === 'e1rm' ? '1RM ≈' : m.label })), st.exMetric, (v) => { st.exMetric = v; refresh(); })),
      exerciseChart(hist[st.ex], st.exMetric)),
    h('div', { class: 'card' }, h('h3', { class: 'h3 mb row', style: { gap: '8px' } }, h('span', { class: 'acc inl-ico' }, icon('trophy')), 'Rekorde'),
      h('div', { class: 'xs muted mb' }, 'Dein schwerster echter Satz je Übung – keine Schätzung.'),
      recs.slice(0, 12).map((r) => h('button', { class: 'kv', style: { width: '100%', textAlign: 'left' }, onclick: () => exerciseDetail(r.id) }, h('span', { class: 'ellipsis', style: { maxWidth: '60%' } }, exById(r.id).name),
        h('span', { class: 'v' }, setText(r.top.set || r.top) + ' ', h('span', { class: 'xs muted' }, relDay(r.top.date)))))));
}
export { badge, kv, icon };

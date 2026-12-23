// Fortschritt (2.0.0, Apple-Stil): oben einfach – Gewicht Ø Woche + Highlights; darunter die Details.
import { h, icon, chips, haptic, toast, empty, li, seg } from '../ui.js';
import { all, get } from '../db.js';
import { fmt, fmtMax, todayStr, lastNDates, relDay, avg, fmtDate, addDays } from '../util.js';
import { targets, saveTargets, lifestyle, stepsGoal, fiberTarget } from '../core/settings.js';
import { dayTotals } from '../core/nutrition.js';
import { workouts, exHistory, exById, weekStreak, exRecords, setText } from '../core/training.js';
import { weightTrend, avg7, periodStats, tips, logStreak, weekRange, weightWeekCompare, weightWeeks } from '../core/insights.js';
import { stepsOf, socialMin } from '../core/activity.js';
import { reviewTable, reviewNav } from './review.js';
import { programChips } from './programs.js';
import { runCard } from './runs.js';
import { activeProgramId } from '../core/programs.js';
import { exerciseChart, EX_METRICS, exerciseDetail } from './training.js';
import { fmtRange, WD, isoWeek, weekDates } from '../util.js';
import { photoHighlight } from './photos.js';
import { waterTotal } from './lifestyle.js';
import { lineChart } from '../charts.js';
import { openWeight } from './lifestyle.js';
import { kv, badge } from './common.js';
import { openHabits } from './habits.js';
import { habitIndex } from '../core/habits.js';
import { render, go, errorBox } from '../router.js';

const st = { metric: 'weight', ex: null, range: 90, week: 0, exMetric: 'top', wr: 8, allRec: false, prog: null };
const refresh = () => render();

export function progressView() {
  const wd = weekDates();
  return {
    title: 'Fortschritt',
    caption: `KW ${isoWeek()} · ${fmtRange(wd[0], wd[6])}`,
    node: h('div', null,
      h('div', { class: 'mb' }, seg([{ value: 4, label: '4 W' }, { value: 8, label: '8 W' }, { value: 26, label: '6 M' }, { value: 52, label: 'Jahr' }], st.wr, (v) => { st.wr = v; refresh(); })),
      safe(weightCard),
      h('div', { class: 'h2' }, 'Highlights'),
      safe(weightSentence),
      safe(trainingWeek),
      safe(runCard),
      safe(recordsCard),
      safe(photoHighlight),
      safe(tipsCard),
      h('div', { class: 'h2' }, 'Details'),
      safe(streakRow),
      safe(habitRow),
      safe(reviewCard),
      safe(metricCard),
      safe(strengthCard),
      h('div', { class: 'section-t' }, 'Körper & Gesundheit'),
      h('div', { class: 'list' },
        li({ icon: 'camera', color: '#0A84FF', title: 'Fortschrittsfotos', sub: 'Foto-Tag & Vergleich', onclick: () => go('mehr/fotos') }),
        li({ icon: 'ruler', color: '#8E8E93', title: 'Körpermaße', onclick: () => go('mehr/masse') }),
        li({ icon: 'blood', color: '#FF375F', title: 'Blutwerte', onclick: () => go('mehr/blut') }))),
  };
}
/** Eine Karte mit Fehler legt nicht die ganze Seite lahm */
function safe(fn) { try { return fn(); } catch (e) { console.error(e); return errorBox(e, 'Diese Karte'); } }

/** Satz wie im Entwurf: „Diese Woche wiegst du im Schnitt 0,3 kg mehr als letzte Woche.“ + zwei Balken */
function weightSentence() {
  const c = weightWeekCompare();
  if (c.cur.avg == null || c.prev.avg == null) return null;
  const d = Math.round(c.diff * 10) / 10;
  const text = d === 0 ? 'Diese Woche wiegst du im Schnitt genauso viel wie letzte Woche.' : `Diese Woche wiegst du im Schnitt ${fmtMax(Math.abs(d), 1)} kg ${d > 0 ? 'mehr' : 'weniger'} als letzte Woche.`;
  const lo = Math.min(c.cur.avg, c.prev.avg) - 1.5, hi = Math.max(c.cur.avg, c.prev.avg);
  const pct = (v) => 25 + ((v - lo) / Math.max(0.1, hi - lo)) * 75;
  return h('div', { class: 'hc' },
    h('div', { class: 'hc-h', style: { color: 'var(--purple)' } }, icon('scale'), h('span', { class: 'tt' }, 'Gewicht')),
    h('p', { style: { fontSize: '17px', fontWeight: 600, margin: '8px 0 12px', lineHeight: 1.35 } }, text),
    h('div', { class: 'cmpbar' }, h('span', null, 'Diese Woche'), h('div', { class: 'bar' }, h('i', { style: { width: pct(c.cur.avg) + '%', background: 'var(--purple)' } })), h('span', { class: 'v' }, fmtMax(c.cur.avg, 1) + ' kg')),
    h('div', { class: 'cmpbar' }, h('span', { class: 'muted' }, 'Letzte Woche'), h('div', { class: 'bar' }, h('i', { style: { width: pct(c.prev.avg) + '%', background: '#636366' } })), h('span', { class: 'v muted' }, fmtMax(c.prev.avg, 1) + ' kg')),
    h('div', { class: 'xs muted mt-s' }, c.inCorridor ? 'Das passt zu deinem Ziel.' : `Ziel: ${fmtMax(c.corridor[0], 2)} bis ${fmtMax(c.corridor[1], 2)} % pro Woche (jetzt ${c.pct > 0 ? '+' : ''}${fmtMax(c.pct, 2)} %).`));
}

/** Training diese Woche gegen letzte Woche */
function trainingWeek() {
  const stat = (off) => {
    const ds = weekDates(addDays(todayStr(), off * 7));
    const ws = workouts().filter((w) => ds.includes(w.date));
    const sets = ws.flatMap((w) => w.ex.flatMap((e) => e.sets.filter((x) => x.done && !x.wu && x.r > 0)));
    return { n: ws.length, sets: sets.length, vol: Math.round(sets.reduce((a, x) => a + (x.w || 0) * x.r, 0)) };
  };
  const cur = stat(0), prev = stat(-1);
  if (!cur.n && !prev.n) return null;
  const delta = (a, b) => (b ? `${a - b > 0 ? '+' : a - b < 0 ? '−' : '±'}${fmt(Math.abs(a - b))}` : '');
  return h('button', { class: 'hc', onclick: () => go('training') },
    h('div', { class: 'hc-h', style: { color: 'var(--accent)' } }, icon('dumbbell'), h('span', { class: 'tt' }, 'Training'), h('span', { class: 'meta' }, 'diese Woche'), h('span', { class: 'chev' }, icon('chev'))),
    h('div', { class: 'grid3', style: { marginTop: '10px' } },
      [[cur.n, 'Einheiten', delta(cur.n, prev.n)], [cur.sets, 'Arbeitssätze', delta(cur.sets, prev.sets)], [cur.vol >= 10000 ? fmtMax(cur.vol / 1000, 1) + ' t' : fmt(cur.vol) + ' kg', 'Volumen', prev.vol ? `${cur.vol >= prev.vol ? '+' : '−'}${fmt(Math.abs(Math.round((cur.vol - prev.vol) / prev.vol * 100)))} %` : '']].map(([v, l, d]) =>
        h('div', null, h('div', { class: 'r', style: { fontSize: '22px', fontWeight: 700 } }, v), h('div', { class: 'xs muted' }, l), d ? h('div', { class: 'xs dim' }, `${d} zur Vorwoche`) : null))));
}

/** Rekorde und Verläufe gelten je Trainingsplan (2.3.0), Standard ist der aktive */
const prog = () => st.prog || activeProgramId();
const pickProg = () => programChips(prog(), (id) => { st.prog = id; st.ex = null; refresh(); });

/** Rekorde: schwerster echter Satz je Übung */
function recordsCard() {
  const ids = [...new Set(workouts().flatMap((w) => w.ex.map((e) => e.ex)))];
  const recs = ids.map((id) => ({ id, top: exRecords(id, null, prog()).top })).filter((r) => r.top).sort((a, b) => (a.top.date < b.top.date ? 1 : -1));
  const pick = pickProg();
  if (!recs.length && !pick) return null;
  const shown = st.allRec ? recs : recs.slice(0, 4);
  return h('div', { class: 'hc' },
    h('div', { class: 'hc-h', style: { color: 'var(--orange)' } }, icon('trophy'), h('span', { class: 'tt' }, 'Rekorde'), h('span', { class: 'meta' }, 'schwerster Satz')),
    pick ? h('div', { style: { marginTop: '10px' } }, pick) : null,
    recs.length ? null : h('div', { class: 'small muted' }, 'In diesem Plan gibt es noch keine Sätze.'),
    h('div', { style: { marginTop: '6px' } }, shown.map((r) => h('button', { class: 'kv', style: { width: '100%', textAlign: 'left', alignItems: 'center' }, onclick: () => exerciseDetail(r.id, prog()) },
      h('span', { style: { minWidth: 0, flex: 1 } }, h('span', { class: 'ellipsis', style: { display: 'block' } }, exById(r.id).name), h('span', { class: 'xs muted' }, relDay(r.top.date))),
      h('span', { class: 'v', style: { whiteSpace: 'nowrap', marginLeft: '10px' } }, setText(r.top.set || r.top))))),
    recs.length ? h('div', { class: 'xs dim mt-s' }, 'Dein schwerster echter Satz je Übung, keine Schätzung.') : null,
    recs.length > 4 ? h('button', { class: 'plain-btn', style: { fontSize: '15px' }, onclick: () => { st.allRec = !st.allRec; refresh(); } }, st.allRec ? 'Weniger' : `Alle ${recs.length} anzeigen`) : null);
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

/** Zugang zum Gewohnheiten-Kalender */
function habitRow() {
  const s = habitIndex().streak();
  return h('div', { class: 'list' }, li({ icon: 'cal', color: '#30B0AA', title: 'Gewohnheiten-Kalender', sub: `${fmt(s.cur)} ${s.cur === 1 ? 'Tag' : 'Tage'} in Folge · Rekord ${fmt(s.best)}`, onclick: openHabits }));
}

function weightCard() {
  const c = weightWeekCompare();
  const wt = weightTrend();
  const t = targets();
  const n = st.wr;
  const weeks = weightWeeks(n);
  const vals = weeks.map((w) => w.avg).filter((v) => v != null);
  const lo = vals.length ? Math.min(...vals) : 0, hi = vals.length ? Math.max(...vals) : 1;
  const span = Math.max(hi - lo, 0.6);
  const today = todayStr();
  const past = c.cur.dates.filter((d) => d <= today).length;
  const sgn = (v, d) => (v > 0 ? '+' : v < 0 ? '−' : '±') + fmtMax(Math.abs(v), d);
  const labelEvery = n <= 8 ? 1 : n <= 26 ? 4 : 8;
  return h('div', { class: 'hc' },
    h('div', { class: 'hc-h', style: { color: 'var(--purple)' } }, icon('scale'), h('span', { class: 'tt' }, 'Gewicht'), h('button', { class: 'meta', style: { color: 'var(--accent)', fontWeight: 600 }, onclick: () => openWeight() }, '+ Eintragen')),
    h('div', { class: 'lt-cap', style: { marginTop: '10px' } }, 'Ø diese Woche (Mo–So)'),
    h('div', { class: 'row', style: { alignItems: 'baseline', gap: '10px', flexWrap: 'wrap' } },
      h('div', { class: 'hc-big' }, c.cur.avg != null ? fmtMax(c.cur.avg, 1) : '–', h('span', { class: 'u' }, 'kg')),
      c.diff != null ? h('span', { class: 'delta-pill ' + (c.inCorridor ? 'g' : 'y') }, icon(c.diff >= 0 ? 'arrowUp' : 'arrowDown'), `${sgn(c.diff, 1)} kg · ${sgn(c.pct, 2)} %`) : null),
    h('div', { class: 'small muted' }, `${c.cur.n} von ${past} ${past === 1 ? 'Tag' : 'Tagen'} gewogen${c.prev.avg != null ? ` · Vorwoche ${fmtMax(c.prev.avg, 1)} kg` : ''}`),
    vals.length ? h('div', { class: 'wbars', style: { gridTemplateColumns: `repeat(${n}, 1fr)`, gap: n > 26 ? '2px' : n > 8 ? '3px' : '6px', marginTop: '16px' }, role: 'img', 'aria-label': `Wochendurchschnitt Gewicht, letzte ${n} Wochen` }, weeks.map((w, i) => {
      const cur = i === weeks.length - 1, prev = i === weeks.length - 2;
      const hgt = w.avg == null ? 0 : 18 + ((w.avg - lo) / span) * 78;
      const lab = (weeks.length - 1 - i) % labelEvery === 0;
      return h('button', { class: 'wbar' + (cur ? ' cur' : prev ? ' prev' : ''), onclick: () => { haptic(); toast(`KW ${w.kw}: ${w.avg != null ? fmtMax(w.avg, 2) + ' kg (' + w.n + '× gewogen)' : 'keine Werte'}`); } },
        n <= 8 ? h('span', { class: 'wv' }, w.avg != null ? fmtMax(w.avg, 1) : '–') : null,
        h('i', { style: { height: hgt + 'px', opacity: w.avg == null ? 0 : 1, borderRadius: n > 8 ? '3px' : null } }),
        h('span', { class: 'wk' }, lab ? 'KW' + w.kw : '\u00a0'));
    })) : h('div', { class: 'small muted mt' }, 'Noch keine Wiegungen. Tipp auf „+ Eintragen“.'),
    h('div', { class: 'wdays-h row between' }, h('span', { class: 'small bold' }, `Diese Woche · ${fmtRange(c.cur.dates[0], c.cur.dates[6])}`), h('span', { class: 'xs muted' }, 'Tag antippen')),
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
    h('div', { class: 'xs muted mb', style: { margin: '-4px 4px 12px' } }, 'Grün = besser als die Vorwoche, Gelb = schlechter.'));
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
  read: { label: 'Lesen', unit: 'Min.', get: (d) => get('days', d)?.read ?? null, dec: 0 },
  evMood: { label: 'Stimmung', unit: '/5', get: (d) => get('days', d)?.evMood ?? null, dec: 1 },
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
      ? lineChart([{ points: pts.map((p) => ({ x: p.x, y: avg7(p.x, pts) })), color: 'var(--accent)', width: 2.6, label: 'Ø7' }, { points: pts, color: '#98989F', dots: true, line: false, dotR: 2.2, dotOpacity: .7 }], { unit: 'kg', dec: 1, hint: 'Linie = 7-Tage-Schnitt, Punkte = Tageswerte' })
      : lineChart([{ points: pts, color: 'var(--accent)', dots: true, fill: true }], { unit: m.unit, dec: m.dec, target: m.target?.() }),
    a != null ? h('div', { class: 'xs muted' }, `Ø ${fmtMax(a, m.dec)} ${m.unit}${m.target ? ' · Ziel ' + fmtMax(m.target(), m.dec) + ' ' + m.unit : ''}`) : null);
}

function strengthCard() {
  const ids = [...new Set(workouts().flatMap((w) => w.ex.map((e) => e.ex)))].filter((id) => exHistory(id, null, prog()).length);
  if (!ids.length) return h('div', { class: 'card' }, h('h3', { class: 'h3 mb' }, 'Kraft'), pickProg(), empty('dumbbell', 'Nach den ersten Trainings siehst du hier Verläufe und Rekorde.'));
  const hist = Object.fromEntries(ids.map((id) => [id, exHistory(id, null, prog())]));
  const order = [...ids].sort((a, b) => hist[b].length - hist[a].length);
  if (!st.ex || !hist[st.ex]) st.ex = order[0];
  return h('div', { class: 'card' },
    h('div', { class: 'card-h' }, h('h3', null, 'Kraft je Übung'), h('button', { class: 'plain-btn', onclick: () => exerciseDetail(st.ex, prog()) }, 'Details')),
    pickProg(),
    h('div', { class: 'mb' }, chips(order.map((id) => ({ value: id, label: exById(id).name })), st.ex, (v) => { st.ex = v; refresh(); })),
    h('div', { class: 'mb' }, seg(Object.entries(EX_METRICS).map(([value, m]) => ({ value, label: value === 'e1rm' ? '1RM ≈' : m.label })), st.exMetric, (v) => { st.exMetric = v; refresh(); })),
    exerciseChart(hist[st.ex], st.exMetric));
}
export { badge, kv, icon };

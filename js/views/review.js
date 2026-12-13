// Wochenrückblick: diese Woche und Vorwoche nebeneinander mit Differenz (Mo–So).
// Erscheint im Fortschritt und sonntags als Erinnerung auf „Heute“.
import { h, icon, sheet, haptic } from '../ui.js';
import { setting, setSetting } from '../db.js';
import { fmt, fmtMax, todayStr, addDays, weekStart, isoWeek, fmtRange, weekDates } from '../util.js';
import { targets, lifestyle, stepsGoal, fiberTarget, profile, GOALS } from '../core/settings.js';
import { periodStats, weekRange, tips } from '../core/insights.js';
import { render, go } from '../router.js';

/**
 * Zeilen: get = Wert aus periodStats, dir = was besser ist:
 *  'up' mehr ist besser (bis Ziel), 'down' weniger ist besser, 'target' näher am Ziel, 'none' neutral, 'weight' je nach Ziel
 */
function rows() {
  const t = targets(), l = lifestyle();
  const nd = (s) => s.dates.length;
  const T = (v) => fmt(v) + ' T.';
  return [
    { k: 'logged', label: 'Tage erfasst', get: (s) => s.loggedDays, f: (v) => fmt(v) + ' / 7', fp: (v) => fmt(v), fd: (d) => fmt(d), dir: 'up', target: 7, eps: 0.5, always: true, ok: (v, s) => v >= nd(s) - 1 },
    { k: 'weight', label: 'Gewicht', get: (s) => s.weightAvg, f: (v) => fmtMax(v, 1) + ' kg', fp: (v) => fmtMax(v, 1), fd: (d) => fmtMax(d, 1) + ' kg', dir: 'weight', eps: 0.05 },
    { k: 'kcal', label: 'Kalorien', goal: `Ziel ${fmt(t.kcal)}`, get: (s) => s.kcal, f: (v) => fmt(v), fp: (v) => fmt(v), fd: (d) => fmt(d), dir: 'target', target: t.kcal, eps: 30, ok: (v) => Math.abs(v - t.kcal) <= t.kcal * 0.08 },
    { k: 'p', label: 'Eiweiß', goal: `Ziel ${fmt(t.p)} g`, get: (s) => s.p, f: (v) => fmt(v) + ' g', fp: (v) => fmt(v), fd: (d) => fmt(d) + ' g', dir: 'up', target: t.p, eps: 2, ok: (v) => v >= t.p * 0.95 },
    { k: 'fib', label: 'Ballaststoffe', goal: `Ziel ${fmt(fiberTarget())} g`, get: (s) => s.fib, f: (v) => fmt(v) + ' g', fp: (v) => fmt(v), fd: (d) => fmt(d) + ' g', dir: 'up', target: fiberTarget(), eps: 1, ok: (v) => v >= fiberTarget() * 0.9 },
    { k: 'water', label: 'Wasser', goal: `Ziel ${fmtMax(t.water / 1000, 1)} l`, get: (s) => s.water && s.water / 1000, f: (v) => fmtMax(v, 1) + ' l', fp: (v) => fmtMax(v, 1), fd: (d) => fmtMax(d, 1) + ' l', dir: 'up', target: t.water / 1000, eps: 0.05, ok: (v) => v >= (t.water / 1000) * 0.9 },
    { k: 'sleep', label: 'Schlaf', goal: `Ziel ${fmtMax(l.sleepGoal, 1)} h`, get: (s) => s.sleep, f: (v) => fmtMax(v, 1) + ' h', fp: (v) => fmtMax(v, 1), fd: (d) => fmtMax(d, 1) + ' h', dir: 'up', target: l.sleepGoal + 0.5, eps: 0.1, ok: (v) => v >= l.sleepGoal - 0.25 },
    { k: 'steps', label: 'Schritte', goal: `Ziel ${fmt(stepsGoal())}`, get: (s) => s.steps, f: (v) => fmt(v), fp: (v) => fmt(v), fd: (d) => fmt(d), dir: 'up', target: stepsGoal() * 1.3, eps: 150, ok: (v) => v >= stepsGoal() * 0.95 },
    { k: 'workouts', label: 'Trainings', get: (s) => s.workouts, f: (v) => fmt(v), fp: (v) => fmt(v), fd: (d) => fmt(d), dir: 'none', always: true },
    { k: 'sets', label: 'Harte Sätze', get: (s) => s.sets, f: (v) => fmt(v), fp: (v) => fmt(v), fd: (d) => fmt(d), dir: 'none', always: true },
    { k: 'cardio', label: 'Cardio', goal: `Ziel ${fmt(l.cardioPerWeek)}× pro Woche`, get: (s) => s.cardio, f: (v) => fmt(v) + '×', fp: (v) => fmt(v), fd: (d) => fmt(d), dir: 'none', always: true, ok: (v, s) => v >= l.cardioPerWeek || nd(s) < 7 },
    { k: 'light', label: 'Morgenlicht', get: (s) => s.light, f: T, fp: (v) => fmt(v), fd: (d) => fmt(d), dir: 'up', target: 7, eps: 0.5, always: true, ok: (v, s) => v >= Math.round(nd(s) * 0.7) },
    { k: 'supp', label: 'Supplements komplett', get: (s) => s.suppDays, f: T, fp: (v) => fmt(v), fd: (d) => fmt(d), dir: 'up', target: 7, eps: 0.5, always: true, ok: (v, s) => v >= nd(s) - 1 },
    { k: 'social', label: 'Social Media', get: (s) => s.social, f: (v) => fmt(v) + ' Min.', fp: (v) => fmt(v), fd: (d) => fmt(d) + ' Min.', dir: 'down', eps: 5 },
    { k: 'lateCaf', label: 'Koffein nach Cutoff', get: (s) => s.lateCaf, f: T, fp: (v) => fmt(v), fd: (d) => fmt(d), dir: 'down', eps: 0.5, always: true, ok: (v) => v === 0 },
    { k: 'energy', label: 'Energie', goal: '1–5, Tages-Check', get: (s) => s.energy, f: (v) => fmtMax(v, 1), fp: (v) => fmtMax(v, 1), fd: (d) => fmtMax(d, 1), dir: 'up', eps: 0.15 },
    { k: 'mood', label: 'Stimmung', get: (s) => s.mood, f: (v) => fmtMax(v, 1), fp: (v) => fmtMax(v, 1), fd: (d) => fmtMax(d, 1), dir: 'up', eps: 0.15 },
    { k: 'stress', label: 'Stress', get: (s) => s.stress, f: (v) => fmtMax(v, 1), fp: (v) => fmtMax(v, 1), fd: (d) => fmtMax(d, 1), dir: 'down', eps: 0.15 },
  ];
}

/** Farbe der Differenz: acc = besser, yellow = schlechter (Warnung), muted = neutral */
function deltaClass(r, a, b) {
  const d = a - b;
  if (Math.abs(d) < (r.eps ?? 0)) return 'muted';
  if (r.dir === 'none') return 'muted';
  if (r.dir === 'down') return d < 0 ? 'acc' : 'yellow';
  if (r.dir === 'up') {
    if (r.target != null && a >= r.target && b >= r.target) return 'muted';
    return d > 0 ? 'acc' : 'yellow';
  }
  if (r.dir === 'target') return Math.abs(a - r.target) <= Math.abs(b - r.target) ? 'acc' : 'yellow';
  if (r.dir === 'weight') {
    const goal = profile().goal;
    if (goal === 'cut') return d < 0 ? 'acc' : 'yellow';
    if (goal === 'keep') return Math.abs(d) <= 0.3 ? 'acc' : 'yellow';
    const pct = (d / b) * 100, [lo, hi] = (GOALS[goal] || GOALS.bulk).rate;
    return pct >= lo - 0.05 && pct <= hi + 0.15 ? 'acc' : 'yellow';
  }
  return 'muted';
}
const sign = (d, txt) => (d > 0 ? '+' : d < 0 ? '−' : '±') + txt.replace('-', '');

export function weekLabel(off) {
  const ds = weekDates(addDays(todayStr(), off * 7));
  return { kw: isoWeek(ds[0]), range: fmtRange(ds[0], ds[6]), dates: ds };
}

/** Tabelle: Woche off gegen Woche off−1 */
export function reviewTable(off = 0) {
  const a = periodStats(weekRange(off)), b = periodStats(weekRange(off - 1));
  const head = off === 0 ? ['Diese', 'Vorwoche'] : [`KW ${weekLabel(off).kw}`, `KW ${weekLabel(off - 1).kw}`];
  const body = rows().map((r) => {
    const va = r.get(a), vb = r.get(b);
    const has = (v) => v != null && !Number.isNaN(v) && (r.always || v !== 0 || r.k === 'social');
    if (!has(va) && !has(vb)) return null;
    const d = has(va) && has(vb) ? va - vb : null;
    return h('tr', null,
      h('th', { scope: 'row' }, r.label, r.goal ? h('small', null, r.goal) : null),
      h('td', { class: 'v' + (r.ok && has(va) ? (r.ok(va, a) ? ' ok' : ' low') : '') }, has(va) ? r.f(va) : '–'),
      h('td', { class: 'p' }, has(vb) ? r.fp(vb) : '–'),
      h('td', { class: 'd ' + (d == null ? 'muted' : deltaClass(r, va, vb)) }, d == null ? '–' : sign(d, r.fd(Math.abs(d)))));
  }).filter(Boolean);
  return h('table', { class: 'wt' },
    h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'Woche'), h('th', { scope: 'col', class: 'v' }, head[0]), h('th', { scope: 'col', class: 'p' }, head[1]), h('th', { scope: 'col', class: 'd' }, 'Δ'))),
    h('tbody', null, body));
}

/** Kopf mit Wochen-Navigation */
export function reviewNav(off, onChange) {
  const w = weekLabel(off);
  const n = weekRange(off).length;
  return h('div', { class: 'week-nav' },
    h('button', { class: 'wn-btn', 'aria-label': 'Woche zurück', onclick: () => { haptic(); onChange(off - 1); } }, icon('left')),
    h('div', { class: 'center' }, h('div', { class: 'bold', style: { fontSize: '15px' } }, `KW ${w.kw} · ${w.range}`),
      h('div', { class: 'xs muted' }, off === 0 ? `bis heute (${n} von 7 Tagen)` : off === -1 ? 'letzte Woche' : `vor ${-off} Wochen`)),
    h('button', { class: 'wn-btn', 'aria-label': 'Woche vor', disabled: off >= 0, style: { opacity: off >= 0 ? .25 : 1 }, onclick: () => { if (off < 0) { haptic(); onChange(off + 1); } } }, icon('right')));
}

/* ---------- Sonntags-Rückblick ---------- */
/** Welche Woche steht zur Durchsicht an? So ab 12 Uhr: diese, Mo bis 12 Uhr: letzte */
export function reviewDue(now = new Date()) {
  const wd = (now.getDay() + 6) % 7;
  let off = null;
  if (wd === 6 && now.getHours() >= 12) off = 0;
  else if (wd === 0 && now.getHours() < 12) off = -1;
  if (off == null) return null;
  const ws = weekStart(addDays(todayStr(now), off * 7));
  if (setting('reviewSeen', null) === ws) return null;
  return { off, ws };
}

export function openReview(off = reviewDue()?.off ?? 0) {
  setSetting('reviewSeen', weekStart(addDays(todayStr(), off * 7)));
  let cur = off;
  const s = sheet('Wochenrückblick', () => {
    const tp = tips().slice(0, 3);
    return h('div', null,
      reviewNav(cur, (v) => { cur = v; s.refresh(); }),
      h('div', { class: 'card', style: { padding: '8px 14px 4px' } }, reviewTable(cur)),
      tp.length && cur >= -1 ? h('div', { class: 'card' }, h('h3', { class: 'h3 mb' }, 'Für nächste Woche'),
        tp.map((t) => h('div', { class: 'row', style: { alignItems: 'flex-start', padding: '7px 0' } }, h('span', { class: 'muted', style: { marginTop: '1px' } }, icon(t.e)), h('div', { class: 'small', style: { color: '#d1d1d6' } }, t.t)))) : null,
      h('div', { class: 'xs muted mb' }, 'Δ grün = besser als die Vorwoche, gelb = schlechter. Wert grün = Ziel erreicht. Ernährung, Schlaf und Schritte als Ø pro Tag, Wochen Mo–So.'),
      h('button', { class: 'btn block', onclick: () => { s.close(); go('fortschritt'); } }, icon('chart'), 'Mehr im Fortschritt'));
  }, { onClose: () => render() });
  return s;
}

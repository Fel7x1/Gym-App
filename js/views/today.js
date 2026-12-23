// „Heute“ (2.0.0, Apple-Stil Variante B): die Zentrale ohne Tableiste.
// Karten führen in ihre Bereiche (Ernährung, Training, Fortschritt), unten schweben Suche und Plus.
import { h, icon, haptic } from '../ui.js';
import { day, all } from '../db.js';
import { fmt, fmtMax, todayStr, fmtDate } from '../util.js';
import { meals, targets, mealTarget, stepsGoal, fiberTarget, profile } from '../core/settings.js';
import { dayTotals, mealEntries, totals, dayChecks, drinkEntries, DRINK_MEAL } from '../core/nutrition.js';
import { nextPlanDay, activeWorkout, deloadActive, planMinutes, isWork } from '../core/training.js';
import { weightWeekCompare, weightWeeks } from '../core/insights.js';
import { stepsOf } from '../core/activity.js';
import { donut, badge, cardHead } from './common.js';
import { openMealDetail } from './food.js';
import { openSleep, openSteps, openWater, suppCard, caffeineSummary, openCaffeine, openDayCheck, waterTotal } from './lifestyle.js';
import { greeting, verseCard, prefs as morningPrefs } from './morning.js';
import { startWorkout, deloadCard } from './training.js';
import { reminderRow } from './reminders.js';
import { eveningCard } from './evening.js';
import { mindSuggestCard } from './mind.js';
import { openQuick } from './quick.js';
import { openSearch } from './search.js';
import { habitCard } from './habits.js';
import { dayRing } from './myday.js';
import { offStatus } from './offtime.js';
import { INFO } from '../data/info.js';
import { go, errorBox, step } from '../router.js';

export const DRINK_COLOR = '#64D2FF';

export function todayView() {
  const date = todayStr();
  // Jede Karte einzeln abgesichert: Ein Fehler in einer Karte legt nicht mehr den ganzen Bildschirm lahm.
  return h('div', null,
    safeCard('Erinnerungen', () => reminderRow(date)),
    safeCard('Ernährung', () => nutritionCard(date)),
    safeCard('Training', () => trainingCard()),
    safeCard('Fortschritt', () => progressCard()),
    safeCard('Kacheln', () => tilesRow(date)),
    safeCard('Gewohnheiten', () => habitCard()),
    safeCard('Deload', () => deloadCard()),
    safeCard('Abend-Check', () => eveningCard()),
    safeCard('Achtsamkeit', () => mindSuggestCard()),
    safeCard('Koffein', () => caffeineCard(date)),
    safeCard('Supplements', () => suppCard()),
    safeCard('Vers des Tages', () => (morningPrefs().verse ? verseCard(date) : null)),
    safeCard('Tages-Check', () => checksCard(date)),
    safeCard('Tipp', () => tipCard()));
}
function safeCard(name, fn) {
  // Hing diese Karte beim letzten Start (Endlosschleife)? Dann diesmal überspringen.
  if (window.__boot?.skip?.includes('card:' + name)) return skipped(name);
  step('card:' + name);
  try { return fn(); } catch (e) { console.error(e); return errorBox(e, name); }
}
function skipped(name) {
  return h('div', { class: 'card warn' }, h('div', { class: 'bold mb' }, `„${name}“ übersprungen`),
    h('div', { class: 'small muted' }, 'Diese Karte hat beim letzten Start die App aufgehalten. Deine Daten sind sicher. Bitte einen Screenshot an Claude schicken.'));
}

/** Kopf für „Heute“: Datum klein, Begrüßung groß, rechts das Profilbild (öffnet „Mehr“). Unten Suche + Plus. */
export function todayHeader() {
  const date = todayStr();
  let title = 'Heute', bar = null;
  const skip = window.__boot?.skip || [];
  if (!skip.includes('head:greeting')) { step('head:greeting'); try { title = greeting(); } catch (e) { console.error(e); } }
  if (!skip.includes('head:fab')) { step('head:fab'); try { bar = bottomBar(); } catch (e) { console.error(e); } }
  const name = (profile().name || '').trim();
  return {
    title,
    navTitle: 'Heute',
    caption: fmtDate(date, { weekday: 'long', day: 'numeric', month: 'long' }),
    titleRight: h('button', { class: 'avatar', 'aria-label': 'Profil, Einstellungen und mehr', onclick: () => { haptic(); go('mehr'); } }, name ? name[0].toUpperCase() : icon('user')),
    fab: bar,
  };
}
function bottomBar() {
  let ring = null; // einzeln abgesichert, damit Suche und Plus auf jeden Fall da sind
  if (!window.__boot?.skip?.includes('head:ring')) { step('head:ring'); try { ring = dayRing(); } catch (e) { console.error(e); } }
  return h('div', { class: 'bottombar' },
    h('button', { class: 'search-pill', 'aria-label': 'Suchen', onclick: () => { haptic(); openSearch(); } }, icon('search'), h('span', { class: 'ellipsis' }, 'Suchen …')),
    ring,
    h('button', { class: 'fab', 'aria-label': 'Schnell eintragen', onclick: () => { haptic(); openQuick(); } }, icon('plus')));
}

/** Ganze Karte antippbar (als div, damit Knöpfe darin erlaubt sind) */
function tapCard(cls, onclick, ...kids) {
  return h('section', { class: 'hc tap ' + cls, role: 'button', tabindex: '0', onclick: () => { haptic(); onclick(); }, onkeydown: (e) => { if (e.key === 'Enter') onclick(); } }, ...kids);
}

/* ---------- Ernährung ---------- */
function nutritionCard(date) {
  const t = targets();
  const perMeal = meals().map((m) => ({ m, t: totals(mealEntries(date, m.id)) }));
  const dr = totals(drinkEntries(date));
  if (dr.kcal > 0) perMeal.push({ m: { id: DRINK_MEAL, name: 'Getränke', color: DRINK_COLOR, drinks: true }, t: dr });
  const tot = dayTotals(date);
  const remain = t.kcal - tot.kcal;
  const pct = t.kcal ? Math.round((tot.kcal / t.kcal) * 100) : 0;
  const openMeal = (m) => (m.drinks ? go('ernaehrung') : openMealDetail(date, m.id));
  const times = all('log').filter((e) => e.date === date && e.time).map((e) => e.time).sort();
  const macro = (label, v, target) => {
    const p = target ? (v / target) * 100 : 0;
    return h('div', { class: 'mm' },
      h('div', { class: 'mm-l' }, label),
      h('div', { class: 'mm-v' }, fmt(v), h('span', null, ` / ${fmt(target)}`)),
      h('div', { class: 'mm-bar' }, h('i', { style: { width: Math.min(100, p) + '%', background: p > 115 ? 'var(--yellow)' : 'var(--accent)' } })));
  };
  const withKcal = perMeal.filter(({ t: mt }) => mt.kcal > 0);
  return tapCard('nut-card', () => go('ernaehrung'),
    cardHead('food', 'Ernährung', 'var(--orange)', times.length ? times[times.length - 1] : null),
    h('div', { class: 'nut-top' },
      donut(perMeal.map(({ m, t: mt }) => ({ value: mt.kcal, color: m.color, onclick: (e) => { e?.stopPropagation?.(); openMeal(m); } })), t.kcal, {
        size: 104, stroke: 14, gap: 1.4, track: '#2C2C2E',
        center: h('div', { class: 'rk' }, `${pct} %`),
      }),
      h('div', { class: 'nut-side' },
        h('div', { class: 'hc-big' }, fmt(tot.kcal), h('span', { class: 'u' }, 'kcal')),
        h('div', { class: 'small muted', style: { marginTop: '2px' } }, `von ${fmt(t.kcal)} kcal`),
        h('div', { class: 'nut-remain', style: { color: remain >= 0 ? 'var(--orange)' : 'var(--red)' } }, remain >= 0 ? `Noch ${fmt(remain)} kcal` : `${fmt(-remain)} kcal drüber`))),
    withKcal.length ? h('div', { class: 'nut-legend' }, withKcal.map(({ m, t: mt }) => h('button', { onclick: (e) => { e.stopPropagation(); haptic(); openMeal(m); } },
      h('span', { class: 'dot', style: { background: m.color } }),
      h('span', { class: 'ln' }, `${m.name} ${fmt(mt.kcal)}`)))) : null,
    h('div', { class: 'mm-grid' },
      macro('Eiweiß', tot.p, t.p),
      macro('Kohlenh.', tot.c, t.c),
      macro('Fett', tot.f, t.f),
      macro('Ballastst.', tot.fib, fiberTarget())));
}

/* ---------- Training ---------- */
function trainingCard() {
  const act = activeWorkout();
  const pill = (label, onclick, cls = 'primary') => h('button', { class: 'btn tc-btn ' + cls, style: { minHeight: '44px', fontSize: '16px' }, onclick: (e) => { e.stopPropagation(); haptic(); onclick(); } }, icon('play'), label);
  if (act) {
    const total = act.ex.reduce((s, e) => s + e.sets.length, 0), done = act.ex.reduce((s, e) => s + e.sets.filter((x) => x.done).length, 0);
    return tapCard('', () => go('training'),
      cardHead('dumbbell', 'Training', 'var(--accent)', 'Läuft', false),
      h('div', { class: 'row', style: { marginTop: '10px', gap: '12px' } },
        h('div', { class: 'grow' }, h('div', { class: 'hc-name' }, act.name), h('div', { class: 'small muted' }, `${done} von ${total} Sätzen · ${Math.round((Date.now() - act.start) / 60000)} Min.`)),
        pill('Weiter', () => go('training'))));
  }
  const today = todayStr();
  const doneToday = all('workouts').filter((w) => w.date === today);
  if (doneToday.length) {
    const w = doneToday[doneToday.length - 1];
    const sets = w.ex.reduce((s, e) => s + e.sets.filter(isWork).length, 0);
    return tapCard('', () => go('training'),
      cardHead('dumbbell', 'Training', 'var(--accent)', 'Erledigt'),
      h('div', { class: 'row', style: { marginTop: '10px', gap: '12px' } },
        h('span', { class: 'ico-badge', style: { color: '#000', background: 'var(--accent)', borderRadius: '50%' } }, icon('check')),
        h('div', { class: 'grow' }, h('div', { class: 'hc-name' }, w.name), h('div', { class: 'small muted' }, `${sets} Sätze${w.end ? ' · ' + Math.round((w.end - w.start) / 60000) + ' Min.' : ''} · jetzt Eiweiß und Schlaf`))));
  }
  const paused = offStatus(today); // krank oder Pause eingetragen: nichts drängt, „Wieder fit“ beendet es
  if (paused) return tapCard('', () => go('training'), cardHead('dumbbell', 'Training', 'var(--accent)', 'Pausiert'), paused);
  const next = nextPlanDay();
  const mins = planMinutes(next);
  return tapCard('', () => go('training'),
    cardHead('dumbbell', 'Training', 'var(--accent)', next ? 'Als Nächstes' : null, !next),
    h('div', { class: 'row', style: { marginTop: '10px', gap: '12px' } },
      h('div', { class: 'grow' },
        h('div', { class: 'hc-name' }, next ? next.name : 'Noch kein Plan'),
        h('div', { class: 'small muted' }, next ? `${next.items.length} Übungen${mins ? ` · ca. ${mins} Min.` : ''}${deloadActive() ? ' · Deload' : ''}` : 'Lege deine Trainingstage an')),
      next ? pill('Starten', () => startWorkout(next.id)) : h('button', { class: 'btn tc-btn', onclick: (e) => { e.stopPropagation(); go('training/plaene'); } }, 'Plan anlegen')));
}

/* ---------- Fortschritt (Gewicht Ø Woche + 8 Mini-Balken) ---------- */
function progressCard() {
  const c = weightWeekCompare();
  const weeks = weightWeeks(8);
  const vals = weeks.map((w) => w.avg).filter((v) => v != null);
  const lo = vals.length ? Math.min(...vals) : 0, hi = vals.length ? Math.max(...vals) : 1;
  const span = Math.max(hi - lo, 0.6);
  const sgn = (v) => (v > 0 ? '+' : v < 0 ? '−' : '±') + fmtMax(Math.abs(v), 1);
  return tapCard('', () => go('fortschritt'),
    cardHead('trend', 'Fortschritt', 'var(--purple)'),
    h('div', { class: 'row', style: { alignItems: 'flex-end', gap: '12px', marginTop: '8px' } },
      h('div', { class: 'grow' },
        h('div', { class: 'xs muted' }, 'Gewicht Ø diese Woche'),
        c.cur.avg != null
          ? h('div', { class: 'r', style: { fontSize: '26px', lineHeight: '30px', fontWeight: 700 } }, fmtMax(c.cur.avg, 1), h('span', { class: 'u', style: { fontSize: '15px', color: 'var(--muted)', marginLeft: '2px' } }, 'kg'),
            c.diff != null ? h('span', { style: { fontSize: '13px', fontWeight: 600, color: 'var(--muted)', marginLeft: '8px' } }, `${sgn(c.diff)} zur Vorwoche`) : null)
          : h('div', { class: 'small muted', style: { marginTop: '4px' } }, 'Diese Woche noch nicht gewogen')),
      vals.length ? h('div', { class: 'wbars sm', style: { width: '84px', height: '40px', gap: '4px' }, 'aria-hidden': 'true' }, weeks.map((w, i) => h('div', { class: 'wbar' + (i === weeks.length - 1 ? ' cur' : '') },
        h('i', { style: { height: w.avg == null ? '0' : (6 + ((w.avg - lo) / span) * 34) + 'px', borderRadius: '2.5px', background: 'var(--purple)', opacity: i === weeks.length - 1 ? 1 : .42 } })))) : null));
}

/* ---------- 3 Kacheln: Schlaf, Schritte, Wasser ---------- */
const hm = (x) => { const m = Math.round(x * 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
function tilesRow(date) {
  const d = day(date);
  const t = targets();
  const steps = stepsOf(d);
  const water = waterTotal(date);
  const tile = (ic, color, label, val, unit, aria, onclick) => h('button', { class: 'tile3', 'aria-label': aria, onclick: () => { haptic(); onclick(); } },
    h('div', { class: 'th', style: { color } }, icon(ic), h('span', null, label)),
    val != null ? h('div', { class: 'v' }, val, unit ? h('span', { class: 'u' }, unit) : null) : h('div', { class: 'v none' }, 'Eintragen'));
  return h('div', { class: 'tiles3' },
    tile('moon', 'var(--indigo)', 'Schlaf', d.sleep?.h ? hm(d.sleep.h) : null, 'h', 'Schlaf eintragen', () => openSleep(date)),
    tile('steps', 'var(--red)', 'Schritte', steps ? fmt(steps) : null, null, `Schritte eintragen, Ziel ${fmt(stepsGoal())}`, () => openSteps(date)),
    tile('drop', 'var(--cyan)', 'Wasser', water ? fmtMax(water / 1000, 1) : null, 'l', `Wasser eintragen, Ziel ${fmtMax(t.water / 1000, 1)} l`, () => openWater(date)));
}

function caffeineCard(date) {
  const c = caffeineSummary(date);
  if (!c.total) return null;
  return h('div', { class: 'card tap', onclick: () => openCaffeine(date) },
    h('div', { class: 'row' }, h('span', { class: 'ico-badge', style: { color: '#fff', background: '#FF9F0A' } }, icon('coffee')),
      h('div', { class: 'grow' }, h('div', { class: 'bold' }, `Koffein: ${fmt(c.now)} mg im Körper`),
        h('div', { class: 'small muted' }, `Heute ${fmt(c.total)} mg · beim Schlafen ≈ ${fmt(c.atBed)} mg · Cutoff ${c.cutoff}`)),
      c.atBed > 50 ? badge('Schlaf', 'y') : h('span', { class: 'chev' }, icon('chev'))));
}

function checksCard(date) {
  const ch = dayChecks(date);
  const d = day(date);
  const item = (ok, label, onclick) => h('button', { class: 'row', style: { padding: '8px 0', width: '100%' }, onclick },
    h('span', { class: 'dot ' + (ok ? 'g' : 'n') }), h('span', { class: 'grow small', style: { textAlign: 'left' } }, label), ok ? icon('check', 'acc') : h('span', { class: 'chev' }, icon('chev')));
  const cardio = d.cardio ? `${d.cardio.type || 'Cardio'}: ${d.cardio.min} Min.${d.cardio.steps ? ` · ≈ ${fmt(d.cardio.steps)} Schritte` : ''}` : 'Cardio / Laufband (optional)';
  return h('div', { class: 'card' },
    h('div', { class: 'card-h', style: d.mood ? { marginBottom: '2px' } : null }, h('h3', null, 'Tages-Check'), h('button', { class: 'plain-btn', onclick: () => openDayCheck(date) }, d.mood ? 'Ändern' : 'Befinden')),
    d.mood ? h('div', { class: 'small muted', style: { marginBottom: '6px' } }, `Energie ${d.mood.energy} · Stimmung ${d.mood.mood} · Stress ${d.mood.stress}`) : null,
    item(ch.polyphenol, 'Polyphenole (Beeren, Gemüse, Olivenöl, Kakao …)', () => go('ernaehrung')),
    item(ch.probiotic, 'Probiotisch / fermentiert (Kefir, Joghurt, Sauerkraut)', () => go('ernaehrung')),
    item(!!d.light, 'Morgenlicht', () => go('mehr/schlaf')),
    item(!!d.cardio, cardio, () => import('./lifestyle.js').then((m) => m.openCardio(date))));
}

function tipCard() {
  const idx = Math.floor(Date.now() / 86400000) % INFO.length;
  const tip = INFO[idx];
  return h('div', { class: 'card tap', onclick: () => go('mehr/wissen') },
    h('div', { class: 'row mb', style: { gap: '8px' } }, icon('spark', 'acc'), h('span', { class: 'small bold acc' }, 'Tipp des Tages'), h('span', { class: 'xs muted' }, tip.cat)),
    h('div', { class: 'bold mb' }, tip.title),
    h('p', { class: 'small', style: { color: '#c7c7cc', lineHeight: 1.5 } }, tip.text));
}
export { mealTarget };

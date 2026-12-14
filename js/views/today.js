// Tab „Heute“ (Design 1.2.0): Erinnerungen in einer Zeile, Ring + Makros in einer Karte,
// 4 kleine Kacheln, Training groß. Alle Karten sind antippbar und führen in ihren Bereich.
import { h, icon, haptic } from '../ui.js';
import { day, all } from '../db.js';
import { fmt, fmtMax, todayStr, fmtDate } from '../util.js';
import { meals, targets, mealTarget, stepsGoal, fiberTarget } from '../core/settings.js';
import { dayTotals, mealEntries, totals, dayChecks, drinkEntries, DRINK_MEAL } from '../core/nutrition.js';
import { nextPlanDay, activeWorkout, deloadActive, planMinutes, isWork } from '../core/training.js';
import { stepsOf, cardioSteps } from '../core/activity.js';
import { donut, badge } from './common.js';
import { openMealDetail } from './food.js';
import { openWeight, openSleep, openSteps, openWater, suppCard, caffeineSummary, openCaffeine, openDayCheck, waterTotal } from './lifestyle.js';
import { greeting, verseCard, prefs as morningPrefs } from './morning.js';
import { startWorkout, deloadCard } from './training.js';
import { reminderRow } from './reminders.js';
import { eveningCard } from './evening.js';
import { fab } from './quick.js';
import { INFO } from '../data/info.js';
import { go, errorBox, step } from '../router.js';

export const DRINK_COLOR = '#7dd3fc';

export function todayView() {
  const date = todayStr();
  // Jede Karte einzeln abgesichert: Ein Fehler in einer Karte legt nicht mehr den ganzen Bildschirm lahm.
  return h('div', null,
    safeCard('Erinnerungen', () => reminderRow(date)),
    safeCard('Ernährung', () => nutritionCard(date)),
    safeCard('Kacheln', () => tilesRow(date)),
    safeCard('Training', () => trainingCard()),
    safeCard('Deload', () => deloadCard()),
    safeCard('Abend-Check', () => eveningCard()),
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

/** Kopfzeile für „Heute“: Begrüßung groß, darunter „Heute“ + Datum. fab = +-Knopf */
export function todayHeader() {
  const date = todayStr();
  let title = 'Heute', fabEl = null;
  const skip = window.__boot?.skip || [];
  if (!skip.includes('head:greeting')) { step('head:greeting'); try { title = greeting(); } catch (e) { console.error(e); } }
  if (!skip.includes('head:fab')) { step('head:fab'); try { fabEl = fab(); } catch (e) { console.error(e); } }
  return { title, subtitle: h('span', null, h('b', null, 'Heute'), ' · ' + fmtDate(date, { weekday: 'long', day: 'numeric', month: 'long' })), fab: fabEl };
}

/* ---------- Ring + Makros in einer Karte ---------- */
function nutritionCard(date) {
  const t = targets();
  const perMeal = meals().map((m) => ({ m, t: totals(mealEntries(date, m.id)) }));
  const dr = totals(drinkEntries(date));
  if (dr.kcal > 0) perMeal.push({ m: { id: DRINK_MEAL, name: 'Getränke', color: DRINK_COLOR, drinks: true }, t: dr });
  const tot = dayTotals(date);
  const remain = t.kcal - tot.kcal;
  const openMeal = (m) => (m.drinks ? go('ernaehrung') : openMealDetail(date, m.id));
  const toNutrition = () => { haptic(); go('ernaehrung'); };
  const macro = (label, v, target) => {
    const pct = target ? (v / target) * 100 : 0;
    return h('div', { class: 'mm' },
      h('div', { class: 'mm-l' }, label),
      h('div', { class: 'mm-v' }, fmt(v), h('span', null, ` / ${fmt(target)} g`)),
      h('div', { class: 'mm-bar' }, h('i', { style: { width: Math.min(100, pct) + '%', background: pct > 115 ? 'var(--yellow)' : 'var(--accent)' } })));
  };
  return h('section', { class: 'card nut-card' },
    h('div', { class: 'nut-top' },
      donut(perMeal.map(({ m, t: mt }) => ({ value: mt.kcal, color: m.color, onclick: () => openMeal(m) })), t.kcal, {
        size: 150, stroke: 17, gap: 1.6,
        center: h('button', { class: 'ring-hit sm', 'aria-label': 'Zur Ernährung', onclick: toNutrition },
          h('div', { class: 'rk' }, fmt(tot.kcal)),
          h('div', { class: 'xs muted' }, `von ${fmt(t.kcal)} kcal`)),
      }),
      h('div', { class: 'nut-side' },
        h('button', { class: 'nut-remain', onclick: toNutrition },
          h('div', { class: 'small muted' }, remain >= 0 ? 'Noch übrig' : 'Drüber'),
          h('div', { class: 'rv ' + (remain < 0 ? 'red' : 'acc') }, `${fmt(Math.abs(remain))} kcal`)),
        h('div', { class: 'nut-legend' }, perMeal.map(({ m, t: mt }) => h('button', { onclick: () => { haptic(); openMeal(m); } },
          h('span', { class: 'dot', style: { background: m.color } }),
          h('span', { class: 'ln' }, m.name),
          h('span', { class: 'lv' }, mt.kcal > 0 ? fmt(mt.kcal) : m.drinks ? '' : '–')))))),
    h('button', { class: 'mm-grid', 'aria-label': 'Makros – zur Ernährung', onclick: toNutrition },
      macro('Eiweiß', tot.p, t.p),
      macro('Kohlenh.', tot.c, t.c),
      macro('Fett', tot.f, t.f),
      macro('Ballastst.', tot.fib, fiberTarget())));
}

/* ---------- 4 kleine Kacheln ---------- */
function tilesRow(date) {
  const d = day(date);
  const t = targets();
  const steps = stepsOf(d);
  const water = waterTotal(date);
  const mini = (ic, color, val, unit, label, onclick) => h('button', { class: 'mini', 'aria-label': label, onclick: () => { haptic(); onclick(); } },
    h('span', { style: { color } }, icon(ic)),
    h('b', null, val),
    h('span', { class: 'mu' }, unit));
  return h('div', { class: 'mini-grid' },
    mini('scale', 'var(--muted)', d.weight ? fmtMax(d.weight, 1) : '–', d.weight ? 'kg' : 'Gewicht', 'Gewicht eintragen', () => openWeight(date)),
    mini('moon', 'var(--muted)', d.sleep?.h ? fmtMax(d.sleep.h, 1) : '–', 'h Schlaf', 'Schlaf eintragen', () => openSleep(date)),
    mini(cardioSteps(d) ? 'run' : 'steps', 'var(--muted)', steps ? fmt(steps) : '–', steps && steps >= stepsGoal() ? 'Ziel erreicht' : `/ ${fmt(stepsGoal())}`, 'Schritte eintragen', () => openSteps(date)),
    mini('drop', 'var(--blue)', fmtMax(water / 1000, 1), `/ ${fmtMax(t.water / 1000, 1)} l`, 'Wasser eintragen', () => openWater(date)));
}

/* ---------- Training (groß) ---------- */
function trainingCard() {
  const act = activeWorkout();
  if (act) {
    const total = act.ex.reduce((s, e) => s + e.sets.length, 0), done = act.ex.reduce((s, e) => s + e.sets.filter((x) => x.done).length, 0);
    return h('section', { class: 'card accent tap train-card', onclick: () => go('training') },
      h('div', { class: 'grow' }, h('div', { class: 'small muted' }, 'Training läuft'), h('div', { class: 'tc-name' }, act.name), h('div', { class: 'small muted' }, `${done}/${total} Sätze · ${Math.round((Date.now() - act.start) / 60000)} Min.`)),
      h('span', { class: 'btn primary tc-btn' }, icon('play'), 'Weiter'));
  }
  const today = todayStr();
  const doneToday = all('workouts').filter((w) => w.date === today);
  if (doneToday.length) {
    const w = doneToday[doneToday.length - 1];
    const sets = w.ex.reduce((s, e) => s + e.sets.filter(isWork).length, 0);
    return h('section', { class: 'card tap train-card', onclick: () => go('training') },
      h('span', { class: 'ico-badge', style: { color: 'var(--accent)', background: 'var(--accent-dim)' } }, icon('check')),
      h('div', { class: 'grow' }, h('div', { class: 'bold' }, `${w.name} erledigt`), h('div', { class: 'small muted' }, `${sets} Sätze${w.end ? ' · ' + Math.round((w.end - w.start) / 60000) + ' Min.' : ''} · jetzt Eiweiß, Schlaf, Regeneration`)),
      h('span', { class: 'chev' }, icon('chev')));
  }
  const next = nextPlanDay();
  const mins = planMinutes(next);
  return h('section', { class: 'card accent tap train-card', onclick: () => go('training') },
    h('div', { class: 'grow' },
      h('div', { class: 'small muted' }, next ? 'Nächstes Training' : 'Training'),
      h('div', { class: 'tc-name' }, next ? next.name : 'Noch kein Plan'),
      next ? h('div', { class: 'small muted' }, `${next.items.length} Übungen${mins ? ` · ca. ${mins} Min.` : ''}`, deloadActive() ? ' · Deload' : '') : h('div', { class: 'small muted' }, 'Lege deine Trainingstage an')),
    next ? h('button', { class: 'btn primary tc-btn', onclick: (e) => { e.stopPropagation(); startWorkout(next.id); } }, icon('play'), 'Start')
      : h('button', { class: 'btn tc-btn', onclick: (e) => { e.stopPropagation(); go('training/plaene'); } }, 'Plan anlegen'));
}

function caffeineCard(date) {
  const c = caffeineSummary(date);
  if (!c.total) return null;
  return h('div', { class: 'card tap', onclick: () => openCaffeine(date) },
    h('div', { class: 'row' }, h('span', { class: 'ico-badge', style: { color: '#ffb547', background: '#ffb54722' } }, icon('coffee')),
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
    h('div', { class: 'card-h' }, h('h3', null, 'Tages-Check'), h('button', { class: 'plain-btn', onclick: () => openDayCheck(date) }, d.mood ? `Energie ${d.mood.energy} · Stimmung ${d.mood.mood} · Stress ${d.mood.stress}` : 'Befinden')),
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

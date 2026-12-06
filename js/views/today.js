// Tab „Heute“: Kalorienring nach Mahlzeiten, Makros, Schnelleingaben, Erinnerungen.
import { h, icon, haptic } from '../ui.js';
import { day, setting, all } from '../db.js';
import { fmt, fmtMax, todayStr, weekdayIdx, timeToMin, daysBetween, WD_LONG, fmtDate } from '../util.js';
import { meals, targets, mealTarget, stepsGoal, lifestyle, fiberTarget, profile } from '../core/settings.js';
import { dayTotals, mealEntries, totals, dayChecks, drinkEntries, DRINK_MEAL } from '../core/nutrition.js';
import { nextPlanDay, activeWorkout, deloadSuggestion, deloadActive } from '../core/training.js';
import { donut, stackedBar, badge } from './common.js';
import { openMealDetail, openFoodPicker } from './food.js';
import { openWeight, openSleep, openSteps, addWater, suppCard, caffeineSummary, openCaffeine, openDayCheck, tile, waterTotal } from './lifestyle.js';
import { greeting, verseCard, morningReminder, prefs as morningPrefs } from './morning.js';
import { photoReminder } from './photos.js';
import { startWorkout, deloadCard } from './training.js';
import { leftoverAlerts } from './shopping.js';
import { INFO } from '../data/info.js';
import { go } from '../router.js';

export const DRINK_COLOR = '#7dd3fc';

export function todayView() {
  const date = todayStr();
  const t = targets();
  const ms = meals();
  const perMeal = ms.map((m) => ({ m, t: totals(mealEntries(date, m.id)) }));
  const dr = totals(drinkEntries(date));
  if (dr.kcal > 0) perMeal.push({ m: { id: DRINK_MEAL, name: 'Getränke', color: DRINK_COLOR, drinks: true }, t: dr });
  const tot = dayTotals(date);
  const d = day(date);
  const remain = t.kcal - tot.kcal;
  const openMeal = (m) => (m.drinks ? go('ernaehrung') : openMealDetail(date, m.id));

  const ring = h('div', { class: 'card', style: { paddingBottom: '10px' } },
    donut(perMeal.map(({ m, t: mt }) => ({ value: mt.kcal, color: m.color, onclick: () => openMeal(m) })), t.kcal, {
      center: h('button', { class: 'ring-hit', 'aria-label': 'Zur Ernährung', onclick: () => { haptic(); go('ernaehrung'); } },
        h('div', { class: 'big' }, fmt(tot.kcal)),
        h('div', { class: 'small muted' }, `von ${fmt(t.kcal)} kcal`),
        h('div', { class: 'small bold mt-s ' + (remain < 0 ? 'red' : 'acc') }, remain >= 0 ? `noch ${fmt(remain)}` : `${fmt(-remain)} drüber`)),
    }),
    h('div', { class: 'legend' }, perMeal.map(({ m, t: mt }) => h('button', { onclick: () => { haptic(); openMeal(m); } },
      h('span', { class: 'dot', style: { background: m.color } }), h('span', null, m.name), h('span', { class: 'v' }, m.drinks ? fmt(mt.kcal) + ' kcal' : fmt(mt.kcal) + ' / ' + fmt(mealTarget(m).kcal))))));

  const macros = h('div', { class: 'card' },
    h('div', { class: 'card-h' }, h('h3', null, 'Makros'), h('button', { class: 'plain-btn', onclick: () => openFoodPicker({ date, meal: currentMeal(ms) }) }, '+ Essen')),
    stackedBar('Eiweiß', perMeal.map(({ m, t: mt }) => ({ value: mt.p, color: m.color })), t.p),
    stackedBar('Kohlenhydrate', perMeal.map(({ m, t: mt }) => ({ value: mt.c, color: m.color })), t.c),
    stackedBar('Fett', perMeal.map(({ m, t: mt }) => ({ value: mt.f, color: m.color })), t.f),
    stackedBar('Ballaststoffe', perMeal.map(({ m, t: mt }) => ({ value: mt.fib, color: m.color })), fiberTarget()));

  const water = waterTotal(date);
  const tiles = h('div', { class: 'grid2 mb' },
    tile('scale', 'Gewicht', d.weight ? fmtMax(d.weight, 1) : '–', d.weight ? 'kg' : 'eintragen', () => openWeight(date)),
    tile('moon', 'Schlaf', d.sleep?.h ? fmtMax(d.sleep.h, 1) : '–', d.sleep?.h ? `h · ${'★'.repeat(d.sleep.q || 0)}` : 'eintragen', () => openSleep(date)),
    tile('steps', 'Schritte', d.steps ? fmt(d.steps) : '–', `/ ${fmt(stepsGoal())}`, () => openSteps(date)),
    h('div', { class: 'tile' },
      h('div', { class: 'lbl' }, icon('drop'), 'Wasser'),
      h('div', { class: 'val' }, fmtMax(water / 1000, 2), h('small', null, `/ ${fmtMax(t.water / 1000, 1)} l`)),
      h('div', { class: 'row', style: { gap: '6px', marginTop: '2px' } },
        h('button', { class: 'btn xs', onclick: () => addWater(date, 250) }, '+250'),
        h('button', { class: 'btn xs', onclick: () => addWater(date, 500) }, '+500'),
        d.water ? h('button', { class: 'btn xs', onclick: () => addWater(date, -250) }, '−') : null)));

  return h('div', null,
    reminders(date),
    ring, macros, tiles,
    trainingCard(),
    deloadCard(),
    caffeineCard(date),
    suppCard(),
    morningPrefs().verse ? verseCard(date) : null,
    checksCard(date),
    tipCard());
}

/** Kopfzeile für „Heute“: Begrüßung groß, darunter „Heute“ + Datum */
export function todayHeader() {
  const date = todayStr();
  return { title: greeting(), subtitle: h('span', null, h('b', null, 'Heute'), ' · ' + fmtDate(date, { weekday: 'long', day: 'numeric', month: 'long' })) };
}

function currentMeal(ms) {
  const now = new Date().getHours() * 60 + new Date().getMinutes();
  let best = ms[0];
  for (const m of ms) if ((timeToMin(m.time) ?? 0) - 45 <= now) best = m;
  return best?.id;
}

function trainingCard() {
  const act = activeWorkout();
  if (act) {
    return h('div', { class: 'card accent tap', onclick: () => go('training') },
      h('div', { class: 'row' }, h('div', { class: 'ico', style: { fontSize: '26px' } }, '🏋️'),
        h('div', { class: 'grow' }, h('div', { class: 'bold' }, 'Training läuft'), h('div', { class: 'small muted' }, act.name)),
        h('span', { class: 'btn sm primary' }, 'Weiter')));
  }
  const next = nextPlanDay();
  const today = todayStr();
  const doneToday = all('workouts').some((w) => w.date === today);
  if (doneToday) return h('div', { class: 'card' }, h('div', { class: 'row' }, h('span', { style: { fontSize: '24px' } }, '✅'), h('div', null, h('div', { class: 'bold' }, 'Training erledigt'), h('div', { class: 'small muted' }, 'Gute Arbeit. Jetzt Eiweiß, Schlaf und Regeneration.'))));
  return h('div', { class: 'card' },
    h('div', { class: 'row' },
      h('div', { class: 'grow' }, h('div', { class: 'small muted' }, next ? 'Nächstes Training' : 'Training'), h('div', { class: 'mid' }, next ? next.name : 'Noch kein Plan'),
        deloadActive() ? badge('Deload-Woche', 'y') : null),
      next ? h('button', { class: 'btn primary', onclick: () => startWorkout(next.id) }, icon('play'), 'Start')
        : h('button', { class: 'btn', onclick: () => go('training/plaene') }, 'Plan anlegen')));
}

function caffeineCard(date) {
  const c = caffeineSummary(date);
  if (!c.total) return null;
  return h('div', { class: 'card tap', onclick: () => openCaffeine(date) },
    h('div', { class: 'row' }, h('div', { class: 'ico' }, icon('coffee')),
      h('div', { class: 'grow' }, h('div', { class: 'bold' }, `Koffein: ${fmt(c.now)} mg im Körper`),
        h('div', { class: 'small muted' }, `Heute ${fmt(c.total)} mg · beim Schlafen ≈ ${fmt(c.atBed)} mg · Cutoff ${c.cutoff}`)),
      c.atBed > 50 ? badge('Schlaf', 'y') : badge('ok', 'g')));
}

function checksCard(date) {
  const ch = dayChecks(date);
  const d = day(date);
  const item = (ok, label, onclick) => h('button', { class: 'row', style: { padding: '8px 0', width: '100%' }, onclick },
    h('span', { class: 'dot ' + (ok ? 'g' : 'n') }), h('span', { class: 'grow small', style: { textAlign: 'left' } }, label), ok ? icon('check', 'acc') : h('span', { class: 'chev' }, icon('chev')));
  return h('div', { class: 'card' },
    h('div', { class: 'card-h' }, h('h3', null, 'Tages-Check'), h('button', { class: 'plain-btn', onclick: () => openDayCheck(date) }, d.mood ? `⚡${d.mood.energy} 🙂${d.mood.mood} 😤${d.mood.stress}` : 'Befinden')),
    item(ch.polyphenol, 'Polyphenole (Beeren, Gemüse, Olivenöl, Kakao …)', () => openFoodPicker({ date })),
    item(ch.probiotic, 'Probiotisch / fermentiert (Kefir, Joghurt, Sauerkraut)', () => openFoodPicker({ date })),
    item(!!d.light, 'Morgenlicht', () => go('mehr/schlaf')),
    item(!!d.cardio, d.cardio ? `Cardio: ${d.cardio.min} Min.` : 'Cardio (optional)', () => import('./lifestyle.js').then((m) => m.openCardio(date))));
}

function tipCard() {
  const idx = Math.floor(Date.now() / 86400000) % INFO.length;
  const tip = INFO[idx];
  return h('div', { class: 'card tap', onclick: () => go('mehr/wissen') },
    h('div', { class: 'row mb', style: { gap: '8px' } }, icon('spark', 'acc'), h('span', { class: 'small bold acc' }, 'Tipp des Tages'), h('span', { class: 'xs muted' }, tip.cat)),
    h('div', { class: 'bold mb' }, tip.title),
    h('p', { class: 'small', style: { color: '#c7c7cc', lineHeight: 1.5 } }, tip.text));
}

function reminders(date) {
  const out = [];
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const l = lifestyle();
  const d = day(date);
  // Backup
  const last = setting('lastBackup', null);
  const hasData = all('log').length + all('workouts').length > 5;
  if (hasData && (!last || daysBetween(last.slice(0, 10), date) >= 7)) {
    out.push(rem('☁️', 'Backup fällig', last ? `Letztes Backup vor ${daysBetween(last.slice(0, 10), date)} Tagen` : 'Noch kein Backup gemacht', () => go('mehr/backup')));
  }
  // Wochentermine
  const wd = weekdayIdx(date);
  for (const a of all('appts').filter((a) => a.wd === wd && (a.done !== date))) {
    out.push(rem('📅', a.title, `Heute ${a.time ? a.time + ' Uhr' : ''} · ${WD_LONG[wd]}`, () => go('mehr/umsetzung')));
  }
  // Abendroutine
  const ev = timeToMin(l.eveningReminder);
  if (ev != null && nowMin >= ev && !d.evening) out.push(rem('🌙', 'Zeit für die Abendroutine', `Schlafenszeit ${l.bedtime} Uhr`, () => go('mehr/schlaf')));
  // Morgenlicht
  if (now.getHours() >= 6 && now.getHours() < 12 && !d.light) out.push(rem('☀️', 'Morgenlicht schon getankt?', '10–30 Minuten draußen', () => go('mehr/schlaf')));
  // Morgen-Check (Schlaf & Gewicht)
  const mr = morningReminder(date);
  if (mr) out.unshift(rem(mr.emoji, mr.title, mr.sub, mr.onclick));
  // Foto-Tag
  const pr = photoReminder(date);
  if (pr) out.unshift(rem(pr.emoji, pr.title, pr.sub, pr.onclick));
  // Reste
  for (const a of leftoverAlerts()) out.push(rem('🥡', a.title, a.sub, () => go('mehr/einkauf')));
  if (!out.length) return null;
  return h('div', null, out.slice(0, 4));
}
function rem(emoji, title, sub, onclick) {
  return h('button', { class: 'card warn tap row', style: { width: '100%', textAlign: 'left', padding: '12px 14px' }, onclick: () => { haptic(); onclick(); } },
    h('span', { style: { fontSize: '22px' } }, emoji),
    h('div', { class: 'grow' }, h('div', { class: 'bold' }, title), h('div', { class: 'small muted' }, sub)),
    h('span', { class: 'chev' }, icon('chev')));
}

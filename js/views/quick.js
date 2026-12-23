// Schnell-Eintragen: +-Knopf auf „Heute“ → 6 Aktionen, Vorlagen und zuletzt gegessene Lebensmittel (1 Tipp).
import { h, icon, sheet, haptic, toast } from '../ui.js';
import { all } from '../db.js';
import { fmt, fmtMax, todayStr, sum } from '../util.js';
import { meals, mealById, currentMealId } from '../core/settings.js';
import { recentFoods, entryNut, unitOf, isDrink, DRINK_MEAL, kcalOf } from '../core/nutrition.js';
import { planNext, activeWorkout } from '../core/training.js';
import { isRun } from '../core/programs.js';
import { openFoodPicker, openAmount, logFood, applyTemplate } from './food.js';
import { openWeight, openSleep, addWater } from './lifestyle.js';
import { startWorkout } from './training.js';
import { render, go } from '../router.js';

export function fab() {
  return h('button', { class: 'fab', 'aria-label': 'Schnell eintragen', onclick: () => { haptic(); openQuick(); } }, icon('plus'));
}

export function openQuick() {
  const date = todayStr();
  const added = new Set();
  const s = sheet('Eintragen', () => {
    const mealId = currentMealId();
    const meal = mealById(mealId);
    const act = (ic, color, label, onclick) => h('button', { class: 'q-act', onclick: () => { haptic(); onclick(); } },
      h('span', { class: 'q-ico', style: { background: color } }, icon(ic)), label);
    const nx = planNext(), next = nx && (!nx.date || nx.date === date) ? nx.day : null, run = !activeWorkout() && isRun(next); // heute laut Plan frei: zur Übersicht
    const tpls = all('templates');
    const recent = recentFoods(30).filter(({ food }) => !isDrink(food)).slice(0, 6);
    return h('div', null,
      h('div', { class: 'q-grid' },
        act('food', '#FF9F0A', 'Essen', () => { s.close(); openFoodPicker({ date, meal: mealId }); }),
        act('glass', '#64D2FF', 'Getränk', () => { s.close(); openFoodPicker({ date, meal: DRINK_MEAL }); }),
        act('drop', '#0A84FF', 'Wasser +250', () => { addWater(date, 250); toast('+250 ml Wasser'); }),
        act('scale', '#BF5AF2', 'Gewicht', () => { s.close(); openWeight(date); }),
        act('moon', '#5E5CE6', 'Schlaf', () => { s.close(); openSleep(date); }),
        act(run ? 'run' : 'dumbbell', '#30D158', activeWorkout() ? 'Training läuft' : run ? 'Lauf' : 'Training', () => { s.close(); if (activeWorkout() || !next) go('training'); else startWorkout(next.id); })),
      tpls.length ? h('div', null,
        h('div', { class: 'section-t' }, 'Vorlagen · 1 Tipp = eintragen'),
        h('div', { class: 'chips', style: { flexWrap: 'wrap' } }, tpls.map((t) => {
          const m = mealById(t.meal) ? t.meal : mealId;
          return h('button', { class: 'chip', onclick: () => { applyTemplate(t, date, m); haptic('success'); toast(`${t.name} → ${mealById(m)?.name || 'Mahlzeit'}`); s.close(); } },
            `${t.name} · ${fmt(sum(t.items, (i) => kcalOf(i.food, i.g)))} kcal`);
        }))) : null,
      recent.length ? h('div', null,
        h('div', { class: 'section-t' }, `Zuletzt gegessen · 1 Tipp = ${meal?.name || 'eintragen'}`),
        h('div', { class: 'q-list' }, recent.map(({ food, g }) => {
          const n = entryNut({ food, g });
          const key = food.id || food.name;
          const done = added.has(key);
          return h('div', { class: 'q-row' },
            h('button', { class: 'grow', style: { textAlign: 'left', minWidth: 0 }, onclick: () => openAmount(food, { g, title: food.name, addLabel: `Zu ${meal?.name || 'Mahlzeit'}`, onAdd: (gg) => { logFood(date, mealId, food, gg); added.add(key); toast(`${food.name} eingetragen`); render(); s.refresh(); } }) },
              h('div', { class: 'n ellipsis' }, `${food.name} · ${fmt(g)} ${unitOf(food)}`),
              h('div', { class: 'm' }, `${fmt(n.kcal)} kcal · ${fmtMax(n.p)} g Eiweiß`)),
            h('button', { class: 'q-add' + (done ? ' done' : ''), 'aria-label': `${food.name} eintragen`, onclick: () => {
              logFood(date, mealId, food, g); added.add(key); haptic('success'); toast(`${food.name} → ${meal?.name || 'Mahlzeit'}`); render(); s.refresh();
            } }, icon(done ? 'check' : 'plus')));
        }))) : null,
      h('div', { class: 'xs muted center mt' }, `Mahlzeit nach Uhrzeit: ${meal?.name || '–'} · Zeile antippen = Menge ändern`));
  });
  return s;
}
export { meals };

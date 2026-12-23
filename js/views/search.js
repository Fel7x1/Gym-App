// Suche (2.0.0): ein Feld für alles – Lebensmittel, Übungen, Trainingstage, Routinen und Bereiche der App.
import { h, icon, sheet, haptic, toast } from '../ui.js';
import { all } from '../db.js';
import { fmt, fmtMax, norm, todayStr } from '../util.js';
import { currentMealId, mealById } from '../core/settings.js';
import { allFoods, isDrink, unitOf, DRINK_MEAL, recipeAsFood, recentFoods, blsFoods, loadBLS } from '../core/nutrition.js';
import { allExercises, activeWorkout } from '../core/training.js';
import { MUSCLES } from '../data/exercises.js';
import { openAmount, openFoodPicker, logFood } from './food.js';
import { exerciseDetail, startWorkout } from './training.js';
import { openRoutine } from './mind.js';
import { openWeight, openSleep, openSteps, openWater, openCaffeine, openDayCheck } from './lifestyle.js';
import { openHabits } from './habits.js';
import { openOff } from './offtime.js';
import { openRun } from './runs.js';
import { dayText } from './programs.js';
import { programs, programName, progOf, isRun } from '../core/programs.js';
import { go, render } from '../router.js';

/** Bereiche der App mit Suchwörtern */
const PAGES = [
  ['Ernährung', 'essen kalorien makros mahlzeit', 'food', '#FF9F0A', () => go('ernaehrung')],
  ['Training', 'workout trainieren', 'dumbbell', '#30D158', () => go('training')],
  ['Trainingspläne', 'plan trainingstage wochenplan woche stufe push pull beine pausieren datei import', 'list', '#30D158', () => go('training/plaene')],
  ['Lauf eintragen', 'laufen joggen puls cardio', 'run', '#30D158', () => openRun()],
  ['Laufen', 'joggen tempo puls verlauf kilometer', 'run', '#30D158', () => go('training/laufen')],
  ['Übungen', 'übungsbibliothek technik', 'book', '#30D158', () => go('training/uebungen')],
  ['Fortschritt', 'gewicht verlauf rekorde wochenrückblick', 'trend', '#BF5AF2', () => go('fortschritt')],
  ['Mein Tag', 'checkliste tagesroutine morgenroutine abendroutine abhaken bett machen', 'checkCircle', '#0A84FF', () => go('mein-tag')],
  ['Gewohnheiten', 'kalender serie streak kreatin schritte schlaf eiweiß ruhetag', 'cal', '#30B0AA', () => openHabits()],
  ['Krank oder Pause', 'krankheit urlaub fieber erkältung pausentag', 'thermo', '#8E8E93', () => openOff()],
  ['Gewicht eintragen', 'waage wiegen kg', 'scale', '#BF5AF2', () => openWeight()],
  ['Schlaf eintragen', 'bett aufwachen', 'moon', '#5E5CE6', () => openSleep()],
  ['Schritte eintragen', 'gehen laufband', 'steps', '#FF453A', () => openSteps()],
  ['Wasser', 'trinken', 'drop', '#64D2FF', () => openWater()],
  ['Koffein', 'kaffee energy monster', 'coffee', '#AC8E68', () => openCaffeine()],
  ['Befinden', 'energie stimmung stress tages-check', 'smile', '#FFD60A', () => openDayCheck()],
  ['Schlaf & Alltag', 'morgenlicht cardio laufband', 'moon', '#5E5CE6', () => go('mehr/schlaf')],
  ['Supplements', 'kreatin vitamin', 'pill', '#30D158', () => go('mehr/supplements')],
  ['Meditation & Dehnen', 'mobility achtsamkeit atmen dehnen routine', 'leaf', '#00A99F', () => go('mehr/achtsamkeit')],
  ['Fortschrittsfotos', 'foto bilder vergleich', 'camera', '#0A84FF', () => go('mehr/fotos')],
  ['Körpermaße', 'umfang bauch arm', 'ruler', '#8E8E93', () => go('mehr/masse')],
  ['Blutwerte', 'labor arzt', 'blood', '#FF375F', () => go('mehr/blut')],
  ['Einkauf & Meal Prep', 'einkaufsliste vorrat', 'cart', '#FF9F0A', () => go('mehr/einkauf')],
  ['Erinnerungen', 'wecker hinweis', 'bell', '#FF453A', () => go('mehr/erinnerungen')],
  ['Profil & Ziele', 'kalorienziel name alter größe mahlzeiten', 'user', '#8E8E93', () => go('mehr/profil')],
  ['Sonstiges', 'social media instagram tiktok youtube lesen zocken stimmung', 'layers', '#8E8E93', () => go('mehr/sonstiges')],
  ['Wissen', 'tipps karten', 'info', '#AC8E68', () => go('mehr/wissen')],
  ['Checkliste & Termine', 'umsetzung todo', 'list', '#5E5CE6', () => go('mehr/umsetzung')],
  ['Backup & iCloud', 'sichern export import sync', 'cloud', '#0A84FF', () => go('mehr/backup')],
  ['Für Analyse exportieren', 'claude auswertung', 'share', '#BF5AF2', () => go('mehr/analyse')],
  ['Mehr', 'einstellungen', 'more', '#8E8E93', () => go('mehr')],
];

export function openSearch() {
  const st = { q: '' };
  const date = todayStr();
  const results = h('div');
  const input = h('input', {
    type: 'search', placeholder: 'Lebensmittel, Übung …', enterkeyhint: 'search', autocomplete: 'off',
    oninput: (e) => { st.q = e.target.value; if (st.q.trim().length > 2 && !blsFoods().length) loadBLS().then(draw).catch(() => {}); draw(); },
  });
  const s = sheet('Suchen', () => h('div', null, h('div', { class: 'search-in' }, icon('search'), input), results));
  const go2 = (fn) => () => { haptic(); s.close(); fn(); };
  const row = (ic, color, title, sub, onclick, right) => h('button', { class: 'li has-ico', onclick },
    h('div', { class: 'ico', style: { background: color, color: '#fff' } }, icon(ic)),
    h('div', { class: 'grow' }, h('div', { class: 't ellipsis' }, title), sub ? h('div', { class: 's ellipsis' }, sub) : null),
    right || h('span', { class: 'chev' }, icon('chev')));
  const sec = (t, rows) => (rows.length ? [h('div', { class: 'search-sec' }, t), h('div', { class: 'list' }, rows)] : []);
  const mealFor = (f) => (isDrink(f) ? DRINK_MEAL : currentMealId());
  const addFood = (f) => () => {
    const meal = mealFor(f);
    openAmount(f, { title: f.name, addLabel: `Zu ${meal === DRINK_MEAL ? 'Getränke' : mealById(meal)?.name || 'Mahlzeit'}`, withTime: isDrink(f) || f.per?.caf > 0,
      onAdd: (g, time) => { logFood(date, meal, f, g, time); haptic('success'); toast(`${f.name} eingetragen`); s.close(); render(); } });
  };
  const foodRow = (f, g) => row(isDrink(f) ? 'glass' : 'food', isDrink(f) ? '#64D2FF' : '#FF9F0A', f.name,
    `${fmt(f.per.kcal)} kcal · ${fmtMax(f.per.p)} g Eiweiß / 100 ${unitOf(f)}${g ? ` · zuletzt ${fmt(g)} ${unitOf(f)}` : ''}`, addFood(f), h('span', { class: 'q-add' }, icon('plus')));

  function draw() {
    const q = norm(st.q.trim());
    const words = q.split(/\s+/).filter(Boolean);
    if (!words.length) {
      const recent = recentFoods(12).slice(0, 5);
      results.replaceChildren(...[
        ...sec('Zuletzt gegessen', recent.map(({ food, g }) => foodRow(food, g))),
        ...sec('Schnell', [
          row('dumbbell', '#30D158', activeWorkout() ? 'Training fortsetzen' : 'Training', null, go2(() => go('training'))),
          row('scale', '#BF5AF2', 'Gewicht eintragen', null, go2(() => openWeight())),
          row('leaf', '#00A99F', 'Meditation & Dehnen', null, go2(() => go('mehr/achtsamkeit'))),
        ]),
      ]);
      return;
    }
    const hit = (text) => { const n = norm(text); return words.every((w) => n.includes(w)); };
    const rank = (name) => (a, b) => norm(name(a)).indexOf(words[0]) - norm(name(b)).indexOf(words[0]) || name(a).length - name(b).length;
    const pages = PAGES.filter(([t, k]) => hit(t + ' ' + k)).slice(0, 4);
    const exs = allExercises().filter((e) => hit(e.name + ' ' + (e.primary || []).map((m) => MUSCLES[m] || '').join(' '))).sort(rank((e) => e.name)).slice(0, 5);
    const own = programs(), plans = all('plans').filter((p) => own.some((x) => x.id === progOf(p)) && hit(p.name)).slice(0, 4);
    const routines = all('routines').filter((r) => hit(r.name + ' ' + (r.kind === 'meditation' ? 'meditation' : 'dehnen mobility'))).slice(0, 4);
    const foods = [...all('recipes').map(recipeAsFood), ...allFoods()].filter((f) => hit(f.name + ' ' + (f.brand || ''))).sort(rank((f) => f.name));
    const bls = foods.length < 6 ? blsFoods().filter((f) => words.every((w) => f._n.includes(w))).sort(rank((f) => f.name)).slice(0, 6 - foods.length) : [];
    const foodList = [...foods.slice(0, 6), ...bls];
    const rows = [
      ...sec('Lebensmittel', [...foodList.map((f) => foodRow(f)),
        row('search', '#8E8E93', `Mehr zu „${st.q.trim()}“ suchen`, 'Datenbank, Open Food Facts, Barcode', go2(() => openFoodPicker({ date, meal: currentMealId(), q: st.q.trim() })))]),
      ...sec('Übungen', exs.map((e) => row('dumbbell', '#30D158', e.name, (e.primary || []).map((m) => MUSCLES[m]).filter(Boolean).join(', '), go2(() => exerciseDetail(e.id))))),
      ...sec('Trainingstage', plans.map((p) => row('list', '#30D158', p.name, [own.length > 1 ? programName(progOf(p)) : null, dayText(p)].filter(Boolean).join(' · '), go2(() => go('training/plan/' + p.id)),
        activeWorkout() ? null : h('button', { class: 'btn xs primary', onclick: (e) => { e.stopPropagation(); s.close(); startWorkout(p.id); } }, isRun(p) ? 'Eintragen' : 'Start')))),
      ...sec('Meditation & Dehnen', routines.map((r) => row('leaf', '#00A99F', r.name, r.min ? `${fmt(r.min)} Min.` : null, go2(() => openRoutine(r.id))))),
      ...sec('Bereiche', pages.map(([t, , ic, c, fn]) => row(ic, c, t, null, go2(fn)))),
    ];
    results.replaceChildren(...rows);
  }
  draw();
  setTimeout(() => input.focus(), 380);
  return s;
}

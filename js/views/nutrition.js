// Tab „Ernährung“: Tagebuch nach Mahlzeiten, Mikros, Wochen-Zähler, Ballaststoff-Plan.
import { h, icon, haptic, formSheet, toast, li } from '../ui.js';
import { day, setting, setSetting, all } from '../db.js';
import { fmt, fmtMax, todayStr, num, weekDates } from '../util.js';
import { meals, targets, mealTarget, fiberTarget, fiberPlan } from '../core/settings.js';
import { dayTotals, mealEntries, entryNut, weekStats, FREQ, dayChecks, drinkEntries, drinkMl, unitOf, DRINK_MEAL, totals } from '../core/nutrition.js';
import { openFoodPicker, openMealDetail, openAmount, copyDayFromYesterday, manageFoods, manageRecipes, manageTemplates, mealTemplates, applyTemplate, copyMealYesterday } from './food.js';
import { icon as ic } from '../ui.js';
import { addDays, sum } from '../util.js';
import { kcalOf } from '../core/nutrition.js';
import { put, del } from '../db.js';
import { addWater, waterTotal, caffeineSummary, openCaffeine } from './lifestyle.js';
import { dayNav, progressRow, microList, microSummary, kv, badge } from './common.js';
import { render } from '../router.js';

let navDate = null;
const refresh = () => render();

export function nutritionView() {
  if (!navDate || navDate > todayStr()) navDate = todayStr();
  const date = navDate;
  const t = targets();
  const tot = dayTotals(date);
  const ms = meals();
  const water = waterTotal(date);
  const manualWater = day(date).water || 0;
  const mc = microSummary(tot);
  const freePct = tot.kcal ? (tot.free * 4 / tot.kcal) * 100 : 0;

  return {
    title: 'Ernährung',
    actions: [h('button', { class: 'icon-btn acc', 'aria-label': 'Hinzufügen', onclick: () => openFoodPicker({ date }) }, icon('plus'))],
    node: h('div', null,
      dayNav(date, (d) => { navDate = d; refresh(); }),
      h('div', { class: 'card' },
        h('div', { class: 'row between mb' },
          h('div', null, h('span', { class: 'big' }, fmt(tot.kcal)), h('span', { class: 'muted' }, ` / ${fmt(t.kcal)} kcal`)),
          badge(Math.round((tot.kcal / t.kcal) * 100) + ' %', tot.kcal > t.kcal * 1.08 ? 'y' : tot.kcal >= t.kcal * 0.92 ? 'g' : '')),
        progressRow('Eiweiß', tot.p, t.p, 'g', 'var(--accent)'),
        progressRow('Kohlenhydrate', tot.c, t.c, 'g', '#64b5ff'),
        progressRow('Fett', tot.f, t.f, 'g', 'var(--fat)'),
        progressRow('Ballaststoffe', tot.fib, fiberTarget(date), 'g', '#9be7c4')),
      ms.map((m) => mealSection(date, m)),
      drinksSection(date),
      h('button', { class: 'btn block mb', onclick: () => copyDayFromYesterday(date) }, icon('copy'), 'Ganzen Tag von gestern kopieren'),
      h('div', { class: 'card' },
        h('div', { class: 'card-h' }, h('h3', { class: 'row', style: { gap: '8px' } }, h('span', { class: 'inl-ico', style: { color: 'var(--blue)' } }, ic('drop')), 'Wasser'), h('span', { class: 'num' }, h('b', null, fmtMax(water / 1000, 2)), h('span', { class: 'muted' }, ` / ${fmtMax(t.water / 1000, 1)} l`))),
        h('div', { class: 'bar mb' }, h('i', { style: { width: Math.min(100, water / t.water * 100) + '%', background: '#64b5ff' } })),
        drinkMl(date) ? h('div', { class: 'xs muted mb' }, `davon ${fmtMax(drinkMl(date) / 1000, 2)} l aus Getränken, ${fmtMax(manualWater / 1000, 2)} l Wasser schnell eingetragen`) : null,
        h('div', { class: 'grid4' }, [[-250, '−250'], [250, '+250'], [330, '+330'], [500, '+500']].map(([ml, l]) => h('button', { class: 'btn sm', disabled: ml < 0 && !manualWater, onclick: () => addWater(date, ml) }, l)))),
      h('div', { class: 'card' },
        h('div', { class: 'card-h' }, h('h3', null, 'Mikronährstoffe'),
          h('div', { class: 'row', style: { gap: '6px' } }, badge('● ' + mc.g, 'g'), badge('● ' + mc.y, 'y'), badge('● ' + mc.r, 'r'))),
        h('div', { class: 'xs muted mb' }, 'Ampel gegen Tagesbedarf (D-A-CH). Abgehakte Supplements zählen mit.'),
        microList(tot)),
      h('div', { class: 'card' }, h('h3', { class: 'h3 mb' }, 'Zucker & Fette heute'),
        kv('Zucker gesamt', fmtMax(tot.sug) + ' g'),
        kv('Freier/zugesetzter Zucker', `${fmtMax(tot.free)} g (${fmtMax(freePct, 1)} % der kcal)`, freePct > 10 ? 'red' : freePct > 5 ? 'yellow' : 'acc'),
        kv('Gesättigte Fettsäuren', `${fmtMax(tot.sat)} g (${fmtMax(tot.kcal ? tot.sat * 9 / tot.kcal * 100 : 0, 1)} % der kcal)`, tot.kcal && tot.sat * 9 / tot.kcal > 0.1 ? 'yellow' : ''),
        kv('Ungesättigte Fette', fmtMax(Math.max(0, tot.f - tot.sat)) + ' g'),
        kv('Omega-3 ALA', fmtMax(tot.ala, 1) + ' g'),
        kv('Omega-3 EPA + DHA', fmtMax(tot.epa, 2) + ' g', tot.epa >= 0.25 ? 'acc' : '')),
      weekCard(date),
      fiberPlanCard(),
      h('div', { class: 'section-t' }, 'Verwalten'),
      h('div', { class: 'list' },
        li({ icon: 'note', title: 'Eigene Lebensmittel', onclick: manageFoods }),
        li({ icon: 'bowl', title: 'Rezepte', onclick: manageRecipes }),
        li({ icon: 'layers', title: 'Vorlagen (feste Mahlzeiten)', sub: `${all('templates').length} gespeichert`, onclick: manageTemplates }),
        li({ icon: 'target', title: 'Ziele & Mahlzeiten', onclick: () => (location.hash = 'mehr/profil') }))),
  };
}

function mealSection(date, m) {
  const es = mealEntries(date, m.id);
  const tg = mealTarget(m);
  const kcal = es.reduce((s, e) => s + entryNut(e).kcal, 0);
  const p = es.reduce((s, e) => s + entryNut(e).p, 0);
  return h('div', { class: 'card' },
    h('div', { class: 'card-h', style: { marginBottom: es.length ? '6px' : 0 } },
      h('button', { class: 'meal-h grow', style: { textAlign: 'left' }, onclick: () => openMealDetail(date, m.id) },
        h('span', { class: 'bar-col', style: { background: m.color } }),
        h('div', null, h('div', { class: 'bold' }, m.name), h('div', { class: 'xs muted' }, `${fmt(kcal)} / ${fmt(tg.kcal)} kcal · ${fmtMax(p)} g Eiweiß`))),
      h('button', { class: 'icon-btn acc', 'aria-label': 'Hinzufügen', onclick: () => openFoodPicker({ date, meal: m.id }) }, icon('plus'))),
    !es.length ? quickChips(date, m) : null,
    es.map((e) => {
      const n = entryNut(e);
      return h('button', { class: 'food-row', onclick: () => openAmount(e.food, {
        g: e.g, addLabel: 'Speichern', time: e.time,
        onAdd: (g, time) => { put('log', { ...e, g, time }); refresh(); },
        onDelete: () => { del('log', e.id); toast('Entfernt'); refresh(); },
      }) },
        h('div', { class: 'grow' }, h('div', { class: 'n ellipsis' }, e.food.name), h('div', { class: 'm' }, `${fmt(e.g)} ${unitOf(e.food)} · E ${fmtMax(n.p)} · K ${fmtMax(n.c)} · F ${fmtMax(n.f)}`)),
        h('div', { class: 'k' }, fmt(n.kcal)));
    }));
}

/** Leere Mahlzeit: „Wie gestern“ und passende Vorlagen mit einem Tipp */
function quickChips(date, m) {
  const y = mealEntries(addDays(date, -1), m.id);
  const tps = mealTemplates(m.id).slice(0, 3);
  if (!y.length && !tps.length) return null;
  const yk = y.reduce((a, e) => a + entryNut(e).kcal, 0);
  return h('div', { class: 'chips', style: { flexWrap: 'wrap', marginTop: '10px' } },
    y.length ? h('button', { class: 'chip', onclick: () => { haptic(); copyMealYesterday(date, m.id); } }, h('span', { class: 'inl-ico' }, ic('copy')), `Wie gestern · ${fmt(yk)} kcal`) : null,
    tps.map((t) => h('button', { class: 'chip', onclick: () => { haptic('success'); applyTemplate(t, date, m.id); toast(`${t.name} eingetragen`); } }, h('span', { class: 'inl-ico' }, ic('layers')), `${t.name} · ${fmt(sum(t.items, (i) => kcalOf(i.food, i.g)))} kcal`)));
}

function drinksSection(date) {
  const es = drinkEntries(date);
  const t = totals(es);
  const ml = es.reduce((a, e) => a + e.g, 0);
  const caf = caffeineSummary(date);
  return h('div', { class: 'card' },
    h('div', { class: 'card-h', style: { marginBottom: es.length ? '6px' : 0 } },
      h('div', { class: 'meal-h grow' },
        h('span', { class: 'bar-col', style: { background: '#7dd3fc' } }),
        h('div', null, h('div', { class: 'bold' }, 'Getränke'), h('div', { class: 'xs muted' }, `${fmtMax(ml / 1000, 2)} l · ${fmt(t.kcal)} kcal${caf.total ? ` · ${fmt(caf.total)} mg Koffein` : ''}`))),
      h('button', { class: 'icon-btn acc', 'aria-label': 'Getränk hinzufügen', onclick: () => openFoodPicker({ date, meal: DRINK_MEAL }) }, icon('plus'))),
    es.map((e) => {
      const n = entryNut(e);
      return h('button', { class: 'food-row drink-row', onclick: () => openAmount(e.food, {
        g: e.g, addLabel: 'Speichern', time: e.time,
        onAdd: (g, time) => { put('log', { ...e, g, time }); refresh(); },
        onDelete: () => { del('log', e.id); toast('Entfernt'); refresh(); },
      }) },
        h('div', { class: 'grow' }, h('div', { class: 'n ellipsis' }, e.food.name), h('div', { class: 'm' }, [e.time, `${fmt(e.g)} ${unitOf(e.food)}`, n.caf ? `${fmt(n.caf)} mg Koffein` : null].filter(Boolean).join(' · '))),
        h('div', { class: 'k' }, fmt(n.kcal)));
    }),
    caf.total ? h('button', { class: 'plain-btn mt-s', onclick: () => openCaffeine(date) }, 'Koffein-Verlauf ansehen') : null);
}

function weekCard(date) {
  const w = weekStats(date);
  const days = weekDates(date);
  const checks = days.map(dayChecks);
  const poly = checks.filter((c) => c.polyphenol).length;
  const pro = checks.filter((c) => c.probiotic).length;
  const plantGoal = setting('plantGoal', 30);
  return h('div', null,
    h('div', { class: 'section-t' }, 'Diese Woche'),
    h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('h3', null, 'Pflanzenvielfalt'), h('span', { class: 'mid' }, w.plants.length, h('span', { class: 'small muted' }, ' / ' + plantGoal))),
      h('div', { class: 'bar mb' }, h('i', { style: { width: Math.min(100, w.plants.length / plantGoal * 100) + '%', background: 'var(--accent)' } })),
      w.plants.length ? h('div', { class: 'chips', style: { flexWrap: 'wrap', gap: '6px' } }, w.plants.map((p) => h('span', { class: 'chip', style: { padding: '5px 10px', fontSize: '12.5px' } }, p)))
        : h('div', { class: 'small muted' }, 'Jede Pflanzensorte zählt einmal pro Woche: Gemüse, Obst, Vollkorn, Hülsenfrüchte, Nüsse, Samen.')),
    h('div', { class: 'card' },
      h('h3', { class: 'h3 mb' }, 'Häufigkeiten'),
      FREQ.map((f) => {
        const n = w.freq[f.tag] || 0;
        const ok = n >= f.min && (f.max == null || n <= f.max);
        return h('div', { class: 'kv' }, h('span', null, f.label),
          h('span', { class: 'v ' + (ok ? 'acc' : f.max != null && n > f.max ? 'red' : 'muted') }, `${n}${f.max != null ? ' (max ' + f.max + ')' : ' / ' + f.min}`));
      }),
      h('div', { class: 'kv' }, h('span', null, 'Fleisch + Wurst'), h('span', { class: 'v ' + (w.meatG > 300 ? 'red' : 'acc') }, `${fmt(w.meatG)} / max 300 g`)),
      h('div', { class: 'kv' }, h('span', null, 'davon verarbeitet'), h('span', { class: 'v ' + (w.processedG > 0 ? 'yellow' : 'acc') }, `${fmt(w.processedG)} g`)),
      h('div', { class: 'kv' }, h('span', null, 'Tage mit Polyphenolen'), h('span', { class: 'v' }, `${poly}/7`)),
      h('div', { class: 'kv' }, h('span', null, 'Tage mit Probiotika/Fermentiertem'), h('span', { class: 'v' }, `${pro}/7`)),
      h('div', { class: 'xs muted mt-s' }, 'Eine Portion = Lebensmittel mit dieser Eigenschaft in einer Mahlzeit.')));
}

function fiberPlanCard() {
  const fp = fiberPlan();
  const t = targets();
  return h('div', { class: 'card' },
    h('div', { class: 'card-h' }, h('h3', null, 'Ballaststoffe langsam steigern'), fp.active ? badge('aktiv', 'g') : null),
    fp.active
      ? h('div', null, h('div', { class: 'small mb' }, `Ziel diese Woche: `, h('b', null, fmt(fiberTarget()) + ' g'), ` → Endziel ${fmt(t.fib)} g (+${fp.stepG} g pro Woche)`),
        h('button', { class: 'btn sm', onclick: () => { setSetting('fiberPlan', { ...fp, active: false }); refresh(); } }, 'Plan beenden'))
      : h('div', null, h('div', { class: 'small muted mb' }, 'Zu schnelle Steigerung macht Blähungen. Der Plan erhöht dein Tagesziel jede Woche ein Stück.'),
        h('button', { class: 'btn sm', onclick: () => formSheet('Ballaststoff-Plan', [
          { key: 'startG', label: 'Aktuell ca. (g/Tag)', type: 'number', value: 20 },
          { key: 'stepG', label: 'Steigerung pro Woche (g)', type: 'number', value: 4 },
        ], (v) => { setSetting('fiberPlan', { active: true, start: todayStr(), startG: num(v.startG) || 20, stepG: num(v.stepG) || 4 }); haptic('success'); refresh(); }) }, 'Plan starten')));
}

// Einkauf (3 Stufen), Vorrat, Meal-Prep-Checkliste, Reste-Timer.
import { h, icon, haptic, formSheet, toast, seg, checkRow, confirmSheet, empty, sheet, toggleRow } from '../ui.js';
import { all, put, del, setting, setSetting } from '../db.js';
import { todayStr, addDays, daysBetween, weekStart, relDay, uid, groupBy, fmtDate, norm, fmt, fmtMax } from '../util.js';
import { isDrink } from '../core/nutrition.js';
import { DEFAULT_PREP } from '../data/info.js';
import { render } from '../router.js';

const refresh = () => render();
export const TIERS = { frisch: 'Frisch (2–3×/Woche)', woche: 'Wöchentlich', vorrat: 'Vorrat' };
export const DEPTS = ['Obst & Gemüse', 'Fleisch & Fisch', 'Kühlregal', 'Brot & Getreide', 'Konserven & Hülsenfrüchte', 'Nüsse & Samen', 'Gewürze & Öle', 'Tiefkühl', 'Getränke', 'Drogerie', 'Sonstiges'];
const SEED = [
  ['Bananen', 'frisch', 0], ['Beeren', 'frisch', 0], ['Salat', 'frisch', 0], ['Paprika', 'frisch', 0], ['Brokkoli', 'frisch', 0],
  ['Hähnchenbrust', 'frisch', 1], ['Lachs', 'woche', 1], ['Magerquark', 'frisch', 2], ['Skyr', 'frisch', 2], ['Kefir', 'frisch', 2], ['Eier', 'woche', 2],
  ['Vollkornbrot', 'woche', 3], ['Kartoffeln', 'woche', 0], ['Äpfel', 'woche', 0], ['Karotten', 'woche', 0], ['Zwiebeln', 'woche', 0], ['Beerenmix TK', 'woche', 7],
  ['Haferflocken', 'vorrat', 3], ['Reis', 'vorrat', 3], ['Vollkornnudeln', 'vorrat', 3], ['Linsen', 'vorrat', 4], ['Kichererbsen (Dose)', 'vorrat', 4],
  ['Kidneybohnen (Dose)', 'vorrat', 4], ['Thunfisch (Dose)', 'vorrat', 4], ['Leinsamen', 'vorrat', 5], ['Walnüsse', 'vorrat', 5], ['Mandeln', 'vorrat', 5],
  ['Olivenöl', 'vorrat', 6], ['Rapsöl', 'vorrat', 6], ['Sauerkraut', 'vorrat', 4], ['Jodsalz', 'vorrat', 6],
];

let tab = 'liste';

export function shoppingView() {
  return {
    title: 'Einkauf & Prep', back: 'mehr',
    node: h('div', null,
      h('div', { class: 'mb' }, seg([{ value: 'liste', label: 'Liste' }, { value: 'vorrat', label: 'Vorrat' }, { value: 'prep', label: 'Meal Prep' }, { value: 'reste', label: 'Reste' }], tab, (v) => { tab = v; refresh(); })),
      tab === 'liste' ? listTab() : tab === 'vorrat' ? pantryTab() : tab === 'prep' ? prepTab() : leftoversTab()),
  };
}

function itemForm(it) {
  const x = it || { name: '', tier: 'frisch', dept: DEPTS[0] };
  let fs;
  fs = formSheet(it ? 'Artikel bearbeiten' : 'Artikel hinzufügen', [
    { key: 'name', label: 'Artikel', value: x.name },
    { key: 'tier', label: 'Stufe', type: 'select', value: x.tier, options: Object.entries(TIERS).map(([value, label]) => ({ value, label })) },
    { key: 'dept', label: 'Abteilung', type: 'select', value: x.dept, options: DEPTS.map((d) => ({ value: d, label: d })) },
  ], (v) => {
    if (!v.name.trim()) return false;
    put('shopping', { ...x, name: v.name.trim(), tier: v.tier, dept: v.dept, checked: x.checked || false, stock: x.stock || (v.tier === 'vorrat' ? 'voll' : null) });
    refresh();
  }, {
    extra: it ? () => h('button', { class: 'btn danger block', onclick: () => { del('shopping', it.id); refresh(); fs.close(); } }, 'Löschen') : null,
  });
}

function listTab() {
  const items = all('shopping');
  const need = items.filter((i) => i.tier !== 'vorrat' || i.stock !== 'voll');
  const checked = need.filter((i) => i.checked).length;
  if (!items.length) {
    return h('div', null, empty('cart', 'Deine Einkaufsliste ist leer.'),
      h('button', { class: 'btn primary block mb', onclick: () => itemForm() }, icon('plus'), 'Artikel hinzufügen'),
      h('button', { class: 'btn block mb', onclick: openFrequent }, icon('history'), 'Aus häufigen Lebensmitteln'),
      h('button', { class: 'btn block', onclick: () => { SEED.forEach(([name, tier, d]) => put('shopping', { name, tier, dept: DEPTS[d], checked: false, stock: tier === 'vorrat' ? 'voll' : null })); refresh(); } }, 'Beispielliste laden'));
  }
  return h('div', null,
    h('div', { class: 'row mb' },
      h('button', { class: 'btn primary grow', onclick: () => itemForm() }, icon('plus'), 'Artikel'),
      h('button', { class: 'btn', disabled: !checked, onclick: () => {
        for (const i of need.filter((x) => x.checked)) put('shopping', { ...i, checked: false, stock: i.tier === 'vorrat' ? 'voll' : i.stock });
        haptic('success'); toast('Einkauf abgeschlossen'); refresh();
      } }, `Fertig (${checked})`)),
    h('button', { class: 'btn block mb', onclick: openFrequent }, icon('history'), 'Aus häufigen Lebensmitteln'),
    Object.entries(TIERS).map(([tier, label]) => {
      const list = need.filter((i) => i.tier === tier);
      if (!list.length) return null;
      const byDept = groupBy(list, (i) => i.dept);
      return h('div', null, h('div', { class: 'section-t' }, label),
        h('div', { class: 'card', style: { paddingTop: '4px', paddingBottom: '4px' } },
          DEPTS.filter((d) => byDept[d]).map((d) => h('div', null,
            h('div', { class: 'xs muted bold', style: { marginTop: '10px' } }, d),
            byDept[d].sort((a, b) => a.name.localeCompare(b.name, 'de')).map((i) => h('div', { class: 'row' },
              h('div', { class: 'grow' }, checkRow(i.name, i.checked, (on) => { put('shopping', { ...i, checked: on }); refresh(); }, [i.tier === 'vorrat' ? (i.stock === 'leer' ? 'leer' : 'knapp') : null, i.note].filter(Boolean).join(' · ') || null)),
              h('button', { class: 'icon-btn', style: { width: '34px', height: '34px', background: 'transparent' }, onclick: () => itemForm(i) }, icon('edit'))))))));
    }));
}

function pantryTab() {
  const items = all('shopping').filter((i) => i.tier === 'vorrat').sort((a, b) => a.name.localeCompare(b.name, 'de'));
  return h('div', null,
    h('p', { class: 'small muted mb' }, 'Was knapp oder leer ist, landet automatisch auf der Einkaufsliste.'),
    items.length ? h('div', { class: 'list' }, items.map((i) => h('div', { class: 'li' },
      h('div', { class: 'grow' }, h('div', { class: 't' }, i.name), h('div', { class: 's' }, i.dept)),
      h('div', { style: { width: '170px' } }, seg([{ value: 'voll', label: 'Voll' }, { value: 'knapp', label: 'Knapp' }, { value: 'leer', label: 'Leer' }], i.stock || 'voll', (v) => { put('shopping', { ...i, stock: v, checked: false }); refresh(); }))))) : empty('box', 'Noch kein Vorrat angelegt.'),
    h('button', { class: 'btn primary block', onclick: () => itemForm({ name: '', tier: 'vorrat', dept: DEPTS[4] }) }, icon('plus'), 'Vorratsartikel'));
}

function prepTab() {
  const list = setting('prepItems', DEFAULT_PREP);
  const st = setting('prepState', { week: null, done: {} });
  const wk = weekStart();
  if (st.week !== wk) { st.week = wk; st.done = {}; }
  const n = list.filter((_, i) => st.done[i]).length;
  return h('div', null,
    h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('h3', null, 'Sonntags-Prep'), h('span', { class: 'badge ' + (n === list.length ? 'g' : '') }, `${n}/${list.length}`)),
      list.map((it, i) => h('div', { class: 'row' },
        h('div', { class: 'grow' }, checkRow(it, !!st.done[i], (on) => { st.done[i] = on; setSetting('prepState', st); refresh(); })),
        h('button', { class: 'icon-btn', style: { width: '34px', height: '34px', background: 'transparent' }, onclick: () => { setSetting('prepItems', list.filter((_, j) => j !== i)); setSetting('prepState', { week: wk, done: {} }); refresh(); } }, icon('x')))),
      h('div', { class: 'xs muted mt-s' }, 'Setzt sich jeden Montag zurück.')),
    h('button', { class: 'btn block', onclick: () => formSheet('Prep-Schritt', [{ key: 't', label: 'Schritt' }], (v) => { if (v.t.trim()) setSetting('prepItems', [...list, v.t.trim()]); refresh(); }) }, icon('plus'), 'Schritt hinzufügen'));
}

function leftoversTab() {
  const items = all('leftovers').sort((a, b) => (a.until < b.until ? -1 : 1));
  const today = todayStr();
  return h('div', null,
    h('p', { class: 'small muted mb' }, 'Gekochtes hält im Kühlschrank meist 2–3 Tage.'),
    items.length ? h('div', { class: 'list' }, items.map((i) => {
      const left = daysBetween(today, i.until);
      return h('div', { class: 'li' },
        h('div', { class: 'ico', style: { color: 'var(--muted)' } }, icon('box')),
        h('div', { class: 'grow' }, h('div', { class: 't' }, i.name), h('div', { class: 's' }, `gekocht ${relDay(i.cooked)} · haltbar bis ${fmtDate(i.until)}`)),
        h('span', { class: 'badge ' + (left < 0 ? 'r' : left <= 1 ? 'y' : 'g') }, left < 0 ? 'abgelaufen' : left === 0 ? 'heute' : left === 1 ? 'morgen' : `${left} Tage`),
        h('button', { class: 'icon-btn', onclick: () => { del('leftovers', i.id); refresh(); } }, icon('check')));
    })) : empty('box', 'Keine Reste im Kühlschrank.'),
    h('button', { class: 'btn primary block', onclick: () => formSheet('Reste eintragen', [
      { key: 'name', label: 'Was?', placeholder: 'z. B. Chili con Carne' },
      { key: 'cooked', label: 'Gekocht am', type: 'date', value: today },
      { key: 'days', label: 'Haltbar (Tage)', type: 'select', value: '3', options: [{ value: '1', label: '1 Tag' }, { value: '2', label: '2 Tage' }, { value: '3', label: '3 Tage' }, { value: '4', label: '4 Tage' }] },
    ], (v) => { if (!v.name.trim()) return false; put('leftovers', { name: v.name.trim(), cooked: v.cooked || today, until: addDays(v.cooked || today, Number(v.days)) }); refresh(); }) }, icon('plus'), 'Reste eintragen'));
}

/* ---------- Einkaufsliste aus häufigen Lebensmitteln ---------- */
/** Abteilung und Stufe aus den Eigenschaften eines Lebensmittels raten */
function guessDept(f) {
  const t = f.tags || [];
  if (isDrink(f)) return { dept: 'Getränke', tier: 'woche' };
  if (t.includes('veg') || t.includes('fruit') || t.includes('berries')) return { dept: 'Obst & Gemüse', tier: 'frisch' };
  if (t.includes('poultry') || t.includes('red') || t.includes('fish') || t.includes('sausage')) return { dept: 'Fleisch & Fisch', tier: 'frisch' };
  if (t.includes('dairy') || t.includes('eggs') || t.includes('probiotic')) return { dept: 'Kühlregal', tier: 'frisch' };
  if (t.includes('legumes')) return { dept: 'Konserven & Hülsenfrüchte', tier: 'woche' };
  if (t.includes('nuts')) return { dept: 'Nüsse & Samen', tier: 'woche' };
  if (t.includes('grain')) return { dept: 'Brot & Getreide', tier: 'woche' };
  return { dept: 'Sonstiges', tier: 'woche' };
}
/** Häufigste Lebensmittel der letzten 4 Wochen mit Menge pro Woche */
export function frequentFoods(days = 28) {
  const from = addDays(todayStr(), -days + 1);
  const map = new Map();
  for (const e of all('log').filter((x) => x.date >= from)) {
    const k = norm(e.food.name);
    const cur = map.get(k) || { food: e.food, n: 0, g: 0, days: new Set() };
    cur.n++; cur.g += e.g || 0; cur.days.add(e.date);
    map.set(k, cur);
  }
  const weeks = days / 7;
  return [...map.values()].filter((x) => x.days.size >= 2).sort((a, b) => b.days.size - a.days.size || b.g - a.g)
    .map((x) => ({ ...x, perWeek: x.g / weeks, nDays: x.days.size }));
}
const fmtAmount = (g, ml) => (g >= 1000 ? `${fmtMax(g / 1000, 1)} ${ml ? 'l' : 'kg'}` : `${fmt(Math.round(g / 50) * 50 || g)} ${ml ? 'ml' : 'g'}`);
function cleanName(n) { return n.replace(/\s*\((roh|gekocht|trocken|ungekocht|natur)\)\s*/gi, ' ').trim(); }

export function openFrequent() {
  const onList = new Set(all('shopping').map((i) => norm(i.name)));
  const list = frequentFoods();
  const pick = new Set(list.slice(0, 15).filter((x) => !onList.has(norm(cleanName(x.food.name)))).map((x) => x.food.name));
  const s = sheet('Aus häufigen Lebensmitteln', () => h('div', null,
    h('p', { class: 'small muted mb' }, 'Was du in den letzten 4 Wochen an mindestens 2 Tagen gegessen hast. Die Menge ist dein Schnitt pro Woche.'),
    list.length ? h('div', { class: 'card tight' }, list.slice(0, 30).map((x) => {
      const name = cleanName(x.food.name);
      const has = onList.has(norm(name));
      return toggleRow(name, pick.has(x.food.name), (on) => { if (on) pick.add(x.food.name); else pick.delete(x.food.name); s.refresh(); },
        `${x.nDays} Tage · ≈ ${fmtAmount(x.perWeek, isDrink(x.food))} pro Woche${has ? ' · steht schon auf der Liste' : ''}`);
    })) : empty('history', 'Noch zu wenig erfasst. Nach ein paar Tagen Ernährungstagebuch erscheinen hier Vorschläge.'),
    list.length ? h('button', { class: 'btn primary block mt', disabled: !pick.size, onclick: () => {
      let n = 0;
      for (const x of list.filter((y) => pick.has(y.food.name))) {
        const name = cleanName(x.food.name);
        const ex = all('shopping').find((i) => norm(i.name) === norm(name));
        const note = `≈ ${fmtAmount(x.perWeek, isDrink(x.food))}/Woche`;
        if (ex) { put('shopping', { ...ex, checked: false, stock: ex.tier === 'vorrat' ? 'knapp' : ex.stock, note }); }
        else { const g = guessDept(x.food); put('shopping', { name, tier: g.tier, dept: g.dept, checked: false, stock: null, note }); }
        n++;
      }
      haptic('success'); toast(`${n} Artikel auf der Liste`); s.close(); refresh();
    } }, `Auf die Liste (${pick.size})`) : null));
}

export function leftoverAlerts() {
  const today = todayStr();
  return all('leftovers').filter((i) => daysBetween(today, i.until) <= 0).map((i) => ({
    title: daysBetween(today, i.until) < 0 ? `${i.name} ist abgelaufen` : `${i.name} heute essen`,
    sub: `Gekocht ${relDay(i.cooked)}`,
  }));
}
export { uid };

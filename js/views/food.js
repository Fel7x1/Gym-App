// Lebensmittel hinzufügen, Mengen, eigene Lebensmittel, Rezepte, Favoriten, Mahlzeit-Detail.
import { h, icon, sheet, toast, haptic, chips, confirmSheet, formSheet, empty, field, seg } from '../ui.js';
import { all, get, put, del, setting } from '../db.js';
import { fmt, fmtMax, num, norm, todayStr, addDays, nowTime, uid, sum } from '../util.js';
import { allFoods, findFood, snapshot, kcalOf, entryNut, totals, mealEntries, recentFoods, recipeAsFood, TAGS, NUTRIENT_LABEL, loadBLS, blsFoods, isDrink, unitOf, DRINK_MEAL } from '../core/nutrition.js';
import { cafPer100, cafGuessed, guessCaffeine } from '../core/caffeine.js';
import { meals, mealById, mealTarget, profile, latestWeight } from '../core/settings.js';
import { offSearch, offProduct } from '../off.js';
import { openScanner } from '../scanner.js';
import { donut, kv, microList, progressRow, badge } from './common.js';
import { NUTRIENT_KEYS } from '../data/foods.js';
import { render } from '../router.js';

export function refreshAll() { render(); }

/* ---------- Eintrag speichern ---------- */
export function logFood(date, meal, food, g, time) {
  put('log', { date, meal, food: snapshot(food), g: Math.round(g * 10) / 10, t: Date.now(), time: time || nowTime() });
  if (food.src === 'off' && !get('foods', food.id)) put('foods', { ...food }); // für offline merken
}

/* ---------- Lebensmittel-Auswahl ---------- */
/**
 * opts: {date, meal, onPick(food, g)} – ohne onPick wird direkt ins Tagebuch geloggt.
 */
export function openFoodPicker(opts = {}) {
  const drinkMode = opts.meal === DRINK_MEAL;
  const st = { q: opts.q || '', tab: drinkMode ? 'drinks' : 'recent', meal: opts.meal || meals()[0]?.id, online: null, loading: false, err: null };
  const date = opts.date || todayStr();
  const pick = (food, g, time) => {
    if (opts.onPick) opts.onPick(food, g);
    else { logFood(date, st.meal, food, g, time); toast(`${food.name} hinzugefügt`); refreshAll(); }
  };
  const amount = (f, g) => openAmount(f, { g, withTime: !opts.onPick && (isDrink(f) || f.per?.caf > 0), onAdd: (gg, time) => pick(f, gg, time) });
  let blsWait = false;
  const ensureBLS = () => { if (blsFoods().length || blsWait) return; blsWait = true; loadBLS().then(() => { blsWait = false; if (!s.closed && st.q) drawResults(); }).catch(() => { blsWait = false; }); };
  const searchInput = h('input', {
    type: 'search', placeholder: 'Suchen …', enterkeyhint: 'search', value: st.q,
    oninput: (e) => { st.q = e.target.value; st.online = null; st.err = null; ensureBLS(); drawResults(); },
    onkeydown: (e) => { if (e.key === 'Enter' && st.q.trim().length > 1) online(); },
  });
  const results = h('div');
  const s = sheet(opts.title || (drinkMode ? 'Getränk hinzufügen' : 'Lebensmittel hinzufügen'), () => {
    drawResults();
    return h('div', null,
      !opts.onPick ? h('div', { class: 'mb' }, chips(drinkMode ? [{ value: DRINK_MEAL, label: 'Getränke' }, ...meals().map((m) => ({ value: m.id, label: m.name }))] : [...meals().map((m) => ({ value: m.id, label: m.name })), { value: DRINK_MEAL, label: 'Getränke' }], st.meal, (v) => { st.meal = v; s.refresh(); })) : null,
      h('div', { class: 'row mb' }, searchInput,
        h('button', { class: 'icon-btn acc', style: { width: '50px', height: '50px', borderRadius: '14px' }, 'aria-label': 'Barcode scannen', onclick: scan }, icon('scan'))),
      results);
  });
  function drawResults() {
    results.replaceChildren(resultsContent());
  }
  function resultsContent() {
    const q = norm(st.q.trim());
    const words = q.split(/\s+/).filter(Boolean);
    let list;
    let bls = [];
    const wantDrink = st.meal === DRINK_MEAL;
    const rank = (a, b) => (wantDrink ? isDrink(b) - isDrink(a) : 0) || norm(a.name).indexOf(words[0]) - norm(b.name).indexOf(words[0]) || a.name.length - b.name.length;
    if (words.length) {
      const recipes = all('recipes').map(recipeAsFood);
      list = [...recipes, ...allFoods()].filter((f) => { const n = norm(f.name + ' ' + (f.brand || '')); return words.every((w) => n.includes(w)); })
        .sort(rank).slice(0, 60);
      bls = blsFoods().filter((f) => words.every((w) => f._n.includes(w))).sort(rank).slice(0, 40);
    }
    const tabs = [
      { value: 'recent', label: 'Zuletzt' }, { value: 'drinks', label: 'Getränke' }, { value: 'fav', label: 'Vorlagen' }, { value: 'recipes', label: 'Rezepte' },
      { value: 'own', label: 'Eigene' }, { value: 'all', label: 'Alle' },
    ];
    return h('div', null,
      words.length ? h('div', null,
        list.length ? h('div', null, list.map((f) => foodRow(f, () => amount(f)))) : (!bls.length ? h('div', { class: 'small muted mb' }, blsWait ? 'Lade Lebensmittel-Datenbank …' : 'Lokal nichts gefunden.') : null),
        bls.length ? h('div', { class: 'mt-s' }, h('div', { class: 'section-t' }, 'Bundeslebensmittelschlüssel (BLS)'), bls.map((f) => foodRow(f, () => amount(f)))) : null,
        h('button', { class: 'btn block mt', onclick: online, disabled: st.loading }, icon('search'), st.loading ? 'Suche läuft …' : 'Online suchen (Open Food Facts)'),
        st.err ? h('div', { class: 'small red mt-s center' }, st.err) : null,
        st.online ? h('div', { class: 'mt' }, h('div', { class: 'section-t' }, 'Open Food Facts'),
          st.online.length ? st.online.map((f) => foodRow(f, () => amount(f))) : h('div', { class: 'small muted' }, 'Keine Treffer bei Open Food Facts.')) : null)
        : h('div', null,
          h('div', { class: 'mb' }, chips(tabs, st.tab, (v) => { st.tab = v; drawResults(); })),
          tabContent()),
      h('button', { class: 'btn ghost block mt', onclick: () => editCustomFood(drinkMode || st.meal === DRINK_MEAL ? { unit: 'ml' } : null, (f) => amount(f)) }, icon('plus'), st.meal === DRINK_MEAL ? 'Eigenes Getränk anlegen' : 'Eigenes Lebensmittel anlegen'));
  }

  function tabContent() {
    if (st.tab === 'recent') {
      const r = recentFoods();
      if (!r.length) return empty('bowl', 'Noch nichts erfasst. Suche oben oder scanne einen Barcode.');
      return h('div', null, r.map(({ food, g }) => foodRow(food, () => amount(food, g), g)));
    }
    if (st.tab === 'drinks') {
      const seen = new Set();
      const recent = recentFoods(60).filter(({ food }) => isDrink(food)).map(({ food }) => food);
      const list = [...recent, ...all('foods').filter(isDrink), ...allFoods().filter(isDrink)].filter((f) => !seen.has(f.id) && seen.add(f.id));
      return h('div', null,
        h('div', { class: 'xs muted mb' }, 'Getränke werden in ml erfasst. Koffein wird automatisch gezählt, alkoholfreie Getränke zählen zum Wasser.'),
        list.map((f) => foodRow(f, () => amount(f))));
    }
    if (st.tab === 'fav') {
      const t = all('templates');
      if (!t.length) return h('div', null, empty('layers', 'Speichere eine Mahlzeit als Vorlage (in der Mahlzeit-Ansicht) oder lege eine neue an.'),
        h('button', { class: 'btn block', onclick: () => editTemplate(null, () => s.refresh()) }, icon('plus'), 'Neue Vorlage'));
      return h('div', null, t.map((tp) => h('button', { class: 'food-row', onclick: () => {
        if (opts.onPick) tp.items.forEach((i) => opts.onPick(i.food, i.g));
        else { applyTemplate(tp, date, st.meal); toast(`${tp.name} hinzugefügt`); }
        haptic('success'); s.close();
      } },
        h('div', { class: 'grow' }, h('div', { class: 'n' }, tp.name), h('div', { class: 'm ellipsis' }, tp.items.map((i) => i.food.name).join(', '))),
        h('div', { class: 'k' }, fmt(sum(tp.items, (i) => kcalOf(i.food, i.g))) + ' kcal'))));
    }
    if (st.tab === 'recipes') {
      const rs = all('recipes');
      return h('div', null,
        rs.length ? rs.map((r) => { const f = recipeAsFood(r); return foodRow(f, () => amount(f, f.portions[0].g)); }) : empty('bowl', 'Noch keine Rezepte.'),
        h('button', { class: 'btn block mt', onclick: () => editRecipe(null, () => s.refresh()) }, icon('plus'), 'Rezept anlegen'));
    }
    if (st.tab === 'own') {
      const own = all('foods').sort((a, b) => a.name.localeCompare(b.name, 'de'));
      return own.length ? h('div', null, own.map((f) => foodRow(f, () => amount(f)))) : empty('note', 'Eigene und gescannte Lebensmittel erscheinen hier.');
    }
    return h('div', null, allFoods().sort((a, b) => a.name.localeCompare(b.name, 'de')).map((f) => foodRow(f, () => amount(f))),
      h('div', { class: 'xs muted mt center' }, 'Über 7.000 weitere Lebensmittel aus dem Bundeslebensmittelschlüssel findest du über die Suche.'));
  }

  async function online() {
    const q = st.q.trim();
    if (q.length < 2) return;
    searchInput?.blur();
    st.loading = true; st.err = null; drawResults();
    try { st.online = await offSearch(q); } catch (e) { st.err = e?.message || 'Suche fehlgeschlagen.'; }
    st.loading = false;
    if (!s.closed) drawResults();
  }
  function scan() {
    openScanner(async (code) => {
      const cached = all('foods').find((f) => f.barcode === code);
      if (cached) return amount(cached);
      toast('Suche Produkt …');
      try {
        const f = await offProduct(code);
        if (!f) {
          toast('Produkt nicht gefunden – bitte selbst anlegen', 3000);
          return editCustomFood({ barcode: code }, (nf) => amount(nf));
        }
        amount(f);
      } catch (e) {
        toast(e?.message || 'Produkt konnte nicht geladen werden', 3500);
      }
    });
  }
  if (st.q) ensureBLS();
  return s;
}

function foodRow(f, onclick, g) {
  const p = f.per;
  const u = unitOf(f);
  return h('button', { class: 'food-row' + (u === 'ml' ? ' drink-row' : ''), onclick },
    h('div', { class: 'grow' },
      h('div', { class: 'n ellipsis' }, u === 'ml' ? h('span', { class: 'inl-ico drink' }, icon('glass')) : null, f.name, f.tags?.includes('processed') ? h('span', { class: 'badge y', style: { marginLeft: '6px' } }, 'verarbeitet') : null),
      h('div', { class: 'm ellipsis' }, [f.brand, `${fmt(p.kcal)} kcal`, `E ${fmtMax(p.p)}`, `K ${fmtMax(p.c)}`, `F ${fmtMax(p.f)}`, cafPer100(f) ? `Koffein ${cafGuessed(f) ? '≈' : ''}${fmt(cafPer100(f))} mg` : null].filter(Boolean).join(' · ') + ` /100 ${u}`)),
    g ? h('div', { class: 'k muted small' }, fmt(g) + ' ' + u) : h('span', { class: 'chev' }, icon('plus')));
}
export { foodRow };

/* ---------- Menge wählen ---------- */
export function openAmount(food, { g, onAdd, title, addLabel = 'Hinzufügen', onDelete, withTime = false, time } = {}) {
  const u = unitOf(food);
  const st = { g: g ?? (food.portions?.find((x) => /portion|stück|ei |filet|becher|glas|tasse|scoop|banane|apfel|dose|flasche/i.test(x.n)) || food.portions?.[0])?.g ?? (u === 'ml' ? 250 : 100), time: time || nowTime() };
  const quick = u === 'ml' ? [250, 330, 500] : [50, 100, 150, 200, 250];
  const s = sheet(title || food.name, () => {
    const n = entryNut({ food, g: st.g || 0 });
    return h('div', null,
      food.brand ? h('div', { class: 'muted small mb' }, food.brand) : null,
      h('div', { class: 'grid4 mb' },
        [['kcal', n.kcal, ''], ['Eiweiß', n.p, 'g'], ['KH', n.c, 'g'], ['Fett', n.f, 'g']].map(([l, v, u]) =>
          h('div', { class: 'card tight center', style: { marginBottom: 0 } }, h('div', { class: 'mid' }, fmtMax(v, l === 'kcal' ? 0 : 1)), h('div', { class: 'xs muted' }, l + (u ? ` (${u})` : ''))))),
      h('label', { class: 'field' }, h('span', null, u === 'ml' ? 'Menge (ml)' : 'Menge (g)'),
        h('input', { type: 'text', inputmode: 'decimal', value: st.g, oninput: (e) => { st.g = num(e.target.value) || 0; upd(); }, id: 'amt' })),
      food.portions?.length ? h('div', { class: 'chips mb' }, food.portions.map((p) => h('button', { class: 'chip', onclick: () => { haptic(); st.g = p.g; s.refresh(); } }, `${p.n} (${fmt(p.g)} ${u})`))) : null,
      h('div', { class: 'chips mb' }, quick.map((v) => h('button', { class: 'chip' + (u === 'ml' ? ' on' : ''), onclick: () => { haptic(); st.g = v; s.refresh(); } }, v + ' ' + u))),
      withTime || time ? h('label', { class: 'field' }, h('span', null, 'Uhrzeit'), h('input', { type: 'time', value: st.time, oninput: (e) => (st.time = e.target.value) })) : null,
      h('div', { class: 'small muted mb', id: 'amt-extra' }, extraLine(n)),
      h('button', { class: 'btn primary block', onclick: () => { if (!st.g) return; haptic('success'); s.close(); onAdd(st.g, st.time); } }, addLabel),
      onDelete ? h('button', { class: 'btn danger block mt', onclick: () => { s.close(); onDelete(); } }, icon('trash'), 'Entfernen') : null,
      food.src === 'bls' ? h('div', { class: 'xs dim center mt-s' }, 'Quelle: Bundeslebensmittelschlüssel 4.0 (Max Rubner-Institut), CC BY 4.0') : null,
      food.src === 'custom' || food.src === 'off' ? h('button', { class: 'btn ghost block mt-s', onclick: () => { s.close(); editCustomFood(food); } }, icon('edit'), 'Nährwerte bearbeiten') : null,
    );
  });
  function upd() {
    const n = entryNut({ food, g: st.g || 0 });
    const vals = s.el.querySelectorAll('.grid4 .mid');
    [n.kcal, n.p, n.c, n.f].forEach((v, i) => (vals[i].textContent = fmtMax(v, i ? 1 : 0)));
    s.el.querySelector('#amt-extra').textContent = extraLine(n);
  }
  setTimeout(() => { const i = s.el.querySelector('#amt'); i?.focus(); i?.select(); }, 350);
  return s;
}
function extraLine(n) {
  return `Ballaststoffe ${fmtMax(n.fib)} g · Zucker ${fmtMax(n.sug)} g · Salz ${fmtMax(n.salt, 2)} g` + (n.caf ? ` · Koffein ${fmt(n.caf)} mg` : '');
}

/* ---------- Eigenes Lebensmittel ---------- */
const FORM_NUT = [
  ['kcal', 'Kalorien (kcal)'], ['p', 'Eiweiß (g)'], ['c', 'Kohlenhydrate (g)'], ['f', 'Fett (g)'], ['fib', 'Ballaststoffe (g)'],
  ['sug', 'Zucker (g)'], ['free', 'davon zugesetzt/frei (g)'], ['sat', 'Gesättigte FS (g)'], ['salt', 'Salz (g)'],
];
const FORM_MORE = [
  ['ala', 'Omega-3 ALA (g)'], ['epa', 'EPA+DHA (g)'], ['vitD', 'Vitamin D (µg)'], ['mg', 'Magnesium (mg)'], ['zn', 'Zink (mg)'], ['fe', 'Eisen (mg)'],
  ['b12', 'B12 (µg)'], ['fol', 'Folat (µg)'], ['ca', 'Calcium (mg)'], ['k', 'Kalium (mg)'], ['iod', 'Jod (µg)'], ['vitC', 'Vitamin C (mg)'],
];
const TAG_CHOICES = ['poultry', 'red', 'fish', 'eggs', 'legumes', 'fermented', 'probiotic', 'berries', 'nuts', 'processed', 'polyphenol', 'freesugar', 'animal', 'dairy'];

export function editCustomFood(existing, after) {
  const f = existing?.per ? structuredClone(existing) : { name: '', brand: '', per: {}, tags: [], plant: '', portions: [], barcode: existing?.barcode, unit: existing?.unit, src: 'custom' };
  const st = { more: false, portionN: f.portions?.[0]?.n || '', portionG: f.portions?.[0]?.g || '' };
  const vals = { name: f.name, brand: f.brand || '', plant: f.plant || '' };
  for (const [k] of [...FORM_NUT, ...FORM_MORE]) vals[k] = f.per[k] ?? '';
  vals.caf = f.per.caf ?? '';
  const s = sheet(existing?.id ? 'Lebensmittel bearbeiten' : 'Eigenes Lebensmittel', () => h('div', null,
    field({ key: 'name', label: 'Name' }, vals),
    field({ key: 'brand', label: 'Marke (optional)' }, vals),
    h('div', { class: 'field' }, h('span', null, 'Art'), seg([{ value: 'g', label: 'Essen (g)' }, { value: 'ml', label: 'Getränk (ml)' }], f.unit === 'ml' ? 'ml' : 'g', (v) => { f.unit = v === 'ml' ? 'ml' : undefined; s.refresh(); })),
    h('div', { class: 'section-t' }, `Nährwerte pro 100 ${f.unit === 'ml' ? 'ml' : 'g'}`),
    h('div', { class: 'grid2' }, FORM_NUT.map(([k, l]) => field({ key: k, label: l, type: 'number' }, vals)),
      field({ key: 'caf', label: 'Koffein (mg)', type: 'number', placeholder: f.unit === 'ml' && guessCaffeine(vals.name, vals.brand) != null ? `auto ≈ ${guessCaffeine(vals.name, vals.brand)}` : 'leer = auto', hint: 'Zählt im Koffein-Tracker. Leer lassen = bei Getränken automatisch am Namen erkennen (Monster, Red Bull, Kaffee …).' }, vals)),
    st.more ? h('div', { class: 'grid2' }, FORM_MORE.map(([k, l]) => field({ key: k, label: l, type: 'number' }, vals)))
      : h('button', { class: 'plain-btn mb', onclick: () => { st.more = true; s.refresh(); } }, '+ Mikronährstoffe & Omega-3'),
    h('div', { class: 'section-t' }, 'Portion (optional)'),
    h('div', { class: 'grid2' },
      h('label', { class: 'field' }, h('span', null, 'Bezeichnung'), h('input', { value: st.portionN, placeholder: 'z. B. 1 Riegel', oninput: (e) => (st.portionN = e.target.value) })),
      h('label', { class: 'field' }, h('span', null, f.unit === 'ml' ? 'Milliliter' : 'Gramm'), h('input', { inputmode: 'decimal', value: st.portionG, oninput: (e) => (st.portionG = e.target.value) }))),
    h('div', { class: 'section-t' }, 'Eigenschaften'),
    h('div', { class: 'chips', style: { flexWrap: 'wrap' } }, TAG_CHOICES.map((t) => h('button', {
      class: 'chip' + (f.tags.includes(t) ? ' on' : ''), onclick: () => { haptic(); f.tags = f.tags.includes(t) ? f.tags.filter((x) => x !== t) : [...f.tags, t]; s.refresh(); },
    }, TAGS[t]))),
    h('div', { class: 'mt' }, field({ key: 'plant', label: 'Pflanze für Vielfalt-Zähler (optional, z. B. „Hafer“)' }, vals)),
    h('button', { class: 'btn primary block mt', onclick: save }, 'Speichern'),
    existing?.id && existing.src !== 'base' ? h('button', { class: 'btn danger block mt', onclick: async () => {
      if (await confirmSheet('Lebensmittel löschen? Bereits erfasste Einträge bleiben erhalten.', { ok: 'Löschen', danger: true })) { del('foods', existing.id); s.close(); refreshAll(); }
    } }, 'Löschen') : null));
  function save() {
    if (!vals.name.trim()) return toast('Bitte einen Namen eingeben');
    f.name = vals.name.trim(); f.brand = vals.brand.trim() || null; f.plant = vals.plant.trim() || null;
    for (const [k] of [...FORM_NUT, ...FORM_MORE]) { const v = num(vals[k]); if (v != null) f.per[k] = v; else delete f.per[k]; }
    for (const k of NUTRIENT_KEYS) f.per[k] ??= 0;
    // Koffein: leer = automatisch schätzen, eine Zahl (auch 0) gilt immer
    if (String(vals.caf ?? '').trim() === '') { delete f.per.caf; delete f.cafOwn; } else { f.per.caf = num(vals.caf) ?? 0; f.cafOwn = true; }
    if (!f.unit) delete f.unit;
    if (f.tags.includes('processed') && !f.tags.includes('sausage')) f.tags.push('sausage');
    f.portions = st.portionN && num(st.portionG) ? [{ n: st.portionN, g: num(st.portionG) }] : (existing?.src === 'off' ? f.portions : []);
    if (!f.src || f.src === 'base') f.src = 'custom';
    if (!f.id) f.id = 'c-' + uid();
    put('foods', f);
    haptic('success'); toast('Gespeichert');
    s.close();
    after?.(f);
    refreshAll();
  }
  return s;
}

/* ---------- Rezepte ---------- */
export function editRecipe(existing, after) {
  const r = existing ? structuredClone(existing) : { name: '', portions: 2, items: [] };
  const s = sheet(existing ? 'Rezept bearbeiten' : 'Neues Rezept', () => {
    const t = totals(r.items);
    const g = sum(r.items, (i) => i.g);
    return h('div', null,
      h('label', { class: 'field' }, h('span', null, 'Name'), h('input', { value: r.name, oninput: (e) => (r.name = e.target.value) })),
      h('label', { class: 'field' }, h('span', null, 'Portionen'), h('input', { inputmode: 'numeric', value: r.portions, oninput: (e) => (r.portions = num(e.target.value) || 1) })),
      h('div', { class: 'section-t' }, 'Zutaten'),
      r.items.length ? h('div', { class: 'card tight' }, r.items.map((it, i) => h('button', { class: 'food-row', onclick: () => openAmount(it.food, { g: it.g, addLabel: 'Übernehmen', onAdd: (gg) => { it.g = gg; s.refresh(); }, onDelete: () => { r.items.splice(i, 1); s.refresh(); } }) },
        h('div', { class: 'grow' }, h('div', { class: 'n' }, it.food.name), h('div', { class: 'm' }, fmt(it.g) + ' g')),
        h('div', { class: 'k' }, fmt(kcalOf(it.food, it.g)) + ' kcal')))) : h('div', { class: 'small muted mb' }, 'Noch keine Zutaten.'),
      h('button', { class: 'btn block', onclick: () => openFoodPicker({ title: 'Zutat hinzufügen', onPick: (food, gg) => { r.items.push({ food: snapshot(food), g: gg }); s.refresh(); } }) }, icon('plus'), 'Zutat hinzufügen'),
      r.items.length ? h('div', { class: 'small muted mt center' }, `Gesamt ${fmt(g)} g · ${fmt(t.kcal)} kcal · pro Portion ${fmt(t.kcal / (r.portions || 1))} kcal, ${fmtMax(t.p / (r.portions || 1))} g Eiweiß`) : null,
      h('button', { class: 'btn primary block mt', onclick: () => {
        if (!r.name.trim() || !r.items.length) return toast('Name und Zutaten fehlen');
        put('recipes', r); haptic('success'); s.close(); after?.(); refreshAll();
      } }, 'Rezept speichern'),
      existing ? h('button', { class: 'btn danger block mt', onclick: async () => { if (await confirmSheet('Rezept löschen?', { ok: 'Löschen', danger: true })) { del('recipes', r.id); s.close(); after?.(); refreshAll(); } } }, 'Löschen') : null);
  });
}

/* ---------- Mahlzeit-Detail ---------- */
export function openMealDetail(date, mealId) {
  const s = sheet(mealById(mealId)?.name || 'Mahlzeit', () => {
    const meal = mealById(mealId);
    const es = mealEntries(date, mealId);
    const t = totals(es);
    const tg = mealTarget(meal);
    const kP = t.p * 4, kC = t.c * 4, kF = t.f * 9;
    const isPre = /pre/i.test(meal.name) || meal.id === 'pw';
    const w = latestWeight();
    const unsat = Math.max(0, t.f - t.sat);
    const natural = Math.max(0, t.sug - t.free);
    return h('div', null,
      h('div', { class: 'row', style: { alignItems: 'center', gap: '16px' } },
        donut([{ value: kP, color: 'var(--accent)' }, { value: kC, color: '#0A84FF' }, { value: kF, color: 'var(--fat)' }], Math.max(tg.kcal, kP + kC + kF), {
          size: 140, stroke: 14, center: h('div', { class: 'center' }, h('div', { class: 'mid' }, fmt(t.kcal)), h('div', { class: 'xs muted' }, `/ ${fmt(tg.kcal)} kcal`)),
        }),
        h('div', { class: 'grow col', style: { gap: '6px' } },
          legendDot('var(--accent)', 'Eiweiß', t.p, tg.p),
          legendDot('#0A84FF', 'Kohlenhydrate', t.c, tg.c),
          legendDot('var(--fat)', 'Fett', t.f, tg.f),
          legendDot('#30D15844', 'Ballaststoffe', t.fib, tg.fib))),
      h('div', { class: 'card mt' },
        h('div', { class: 'card-h' }, h('h3', null, 'Lebensmittel'), h('button', { class: 'plain-btn', onclick: () => openFoodPicker({ date, meal: mealId }) }, '+ Hinzufügen')),
        es.length ? es.map((e) => h('button', { class: 'food-row', onclick: () => openAmount(e.food, {
          g: e.g, title: e.food.name, addLabel: 'Speichern', time: e.time,
          onAdd: (g, time) => { put('log', { ...e, g, time }); refreshAll(); s.refresh(); },
          onDelete: () => { del('log', e.id); toast('Entfernt'); refreshAll(); s.refresh(); },
        }) },
          h('div', { class: 'grow' }, h('div', { class: 'n' }, e.food.name, e.food.tags?.includes('processed') ? h('span', { class: 'badge y', style: { marginLeft: '6px' } }, 'verarbeitet') : null),
            h('div', { class: 'm' }, `${e.time ? e.time + ' · ' : ''}${fmt(e.g)} ${unitOf(e.food)} · E ${fmtMax(entryNut(e).p)} g`)),
          h('div', { class: 'k' }, fmt(entryNut(e).kcal) + ' kcal'))) : h('div', { class: 'small muted' }, 'Noch nichts eingetragen.')),
      es.length ? h('div', null,
        h('div', { class: 'card' },
          h('div', { class: 'card-h' }, h('h3', null, 'Eiweiß-Check'), badge(t.p >= 25 && t.p <= 45 ? 'im Ziel' : t.p < 25 ? 'zu wenig' : 'viel', t.p >= 25 && t.p <= 45 ? 'g' : t.p < 25 ? 'r' : 'y')),
          kv('Eiweiß (Ziel 25–45 g)', fmtMax(t.p) + ' g'),
          kv('Leucin (Ziel ≥ 2,5 g, geschätzt)', fmtMax(t.leu, 1) + ' g', t.leu >= 2.5 ? 'acc' : 'yellow'),
          w ? kv('pro kg Körpergewicht', fmtMax(t.p / w, 2) + ' g/kg') : null),
        isPre ? preWorkoutCheck(t) : null,
        h('div', { class: 'card' }, h('h3', { class: 'h3 mb' }, 'Kohlenhydrate & Zucker'),
          kv('Ballaststoffe', fmtMax(t.fib) + ' g'),
          kv('Zucker gesamt', fmtMax(t.sug) + ' g'),
          kv('davon natürlich (Obst, Milch)', fmtMax(natural) + ' g'),
          kv('davon zugesetzt / frei', fmtMax(t.free) + ' g', t.free > 10 ? 'yellow' : '')),
        h('div', { class: 'card' }, h('h3', { class: 'h3 mb' }, 'Fette'),
          kv('Gesättigt', fmtMax(t.sat) + ' g'),
          kv('Ungesättigt', fmtMax(unsat) + ' g'),
          kv('Omega-3 ALA', fmtMax(t.ala, 2) + ' g'),
          kv('Omega-3 EPA + DHA', fmtMax(t.epa, 2) + ' g', t.epa > 0.25 ? 'acc' : '')),
        h('div', { class: 'card' }, h('h3', { class: 'h3 mb' }, 'Mikronährstoffe'),
          h('div', { class: 'xs muted mb' }, '% vom Tagesbedarf, den diese Mahlzeit deckt'),
          microList(t, { compact: true }))) : null,
      h('div', { class: 'grid2 mt' },
        h('button', { class: 'btn', onclick: () => copyMealFromYesterday(date, mealId, s) }, icon('copy'), 'Wie gestern'),
        h('button', { class: 'btn', disabled: !es.length, onclick: () => saveTemplate(es, meal) }, icon('layers'), 'Als Vorlage')),
      mealTemplates(mealId).length ? h('div', { class: 'chips mt', style: { flexWrap: 'wrap' } }, mealTemplates(mealId).map((t) => h('button', { class: 'chip', onclick: () => { applyTemplate(t, date, mealId); haptic('success'); toast(`${t.name} hinzugefügt`); s.refresh(); } }, '+ ' + t.name))) : null,
      h('button', { class: 'btn primary block mt', onclick: () => openFoodPicker({ date, meal: mealId }) }, icon('plus'), 'Hinzufügen'));
  });
  return s;
}
function legendDot(color, label, v, t) {
  return h('div', { class: 'row small' }, h('span', { class: 'dot', style: { background: color } }), h('span', { class: 'grow muted' }, label),
    h('span', { class: 'num' }, h('b', null, fmtMax(v, 0)), h('span', { class: 'muted' }, ` / ${fmt(t)} g`)));
}
function preWorkoutCheck(t) {
  const items = [
    ['Kohlenhydrate ≥ 40 g', t.c >= 40, fmtMax(t.c) + ' g'],
    ['Eiweiß 20–40 g', t.p >= 20 && t.p <= 40, fmtMax(t.p) + ' g'],
    ['Fett ≤ 15 g (schneller verdaulich)', t.f <= 15, fmtMax(t.f) + ' g'],
    ['Ballaststoffe ≤ 8 g', t.fib <= 8, fmtMax(t.fib) + ' g'],
  ];
  return h('div', { class: 'card' }, h('div', { class: 'card-h' }, h('h3', null, 'Pre-Workout-Check'), badge(`${items.filter((i) => i[1]).length}/4`, items.every((i) => i[1]) ? 'g' : 'y')),
    items.map(([l, ok, v]) => h('div', { class: 'kv' }, h('span', { class: 'row', style: { gap: '8px' } }, h('span', { class: 'inl-ico ' + (ok ? 'acc' : 'yellow') }, icon(ok ? 'checkCircle' : 'alert')), l), h('span', { class: 'v' }, v))),
    h('div', { class: 'xs muted mt-s' }, 'Ideal 1–3 Stunden vor dem Training.'));
}
function copyMealFromYesterday(date, mealId, s) {
  const y = mealEntries(addDays(date, -1), mealId);
  if (!y.length) return toast('Gestern war diese Mahlzeit leer');
  y.forEach((e) => logFood(date, mealId, e.food, e.g));
  haptic('success'); toast(`${y.length} Einträge übernommen`); refreshAll(); s.refresh();
}
function saveTemplate(es, meal) {
  formSheet('Als Vorlage speichern', [{ key: 'name', label: 'Name', value: meal.name + ' Standard' }], (v) => {
    put('templates', { name: v.name || meal.name, meal: meal.id, items: es.map((e) => ({ food: e.food, g: e.g })) });
    toast('Vorlage gespeichert'); refreshAll();
  });
}

/* ---------- Vorlagen ---------- */
/** Vorlagen für eine Mahlzeit (eigene zuerst, dann die ohne feste Mahlzeit) */
export function mealTemplates(mealId) {
  const t = all('templates');
  return [...t.filter((x) => x.meal === mealId), ...t.filter((x) => !x.meal)];
}
/** Vorlage eintragen */
export function applyTemplate(tp, date, mealId) {
  tp.items.forEach((i) => logFood(date, mealId || tp.meal, i.food, i.g));
  refreshAll();
}
/** Mahlzeit von gestern übernehmen (ohne Sheet) */
export function copyMealYesterday(date, mealId) {
  const y = mealEntries(addDays(date, -1), mealId);
  if (!y.length) { toast('Gestern war diese Mahlzeit leer'); return 0; }
  y.forEach((e) => logFood(date, mealId, e.food, e.g));
  haptic('success'); toast(`${y.length} Einträge von gestern übernommen`); refreshAll();
  return y.length;
}
export function editTemplate(existing, after) {
  const t = existing ? structuredClone(existing) : { name: '', meal: meals()[0]?.id, items: [] };
  const s = sheet(existing ? 'Vorlage bearbeiten' : 'Neue Vorlage', () => {
    const tot = totals(t.items);
    return h('div', null,
      h('label', { class: 'field' }, h('span', null, 'Name'), h('input', { value: t.name, placeholder: 'z. B. Frühstück Standard', oninput: (e) => (t.name = e.target.value) })),
      h('div', { class: 'field' }, h('span', null, 'Gehört zu'), chips(meals().map((m) => ({ value: m.id, label: m.name })), t.meal, (v) => { t.meal = v; s.refresh(); })),
      h('div', { class: 'section-t' }, 'Lebensmittel'),
      t.items.length ? h('div', { class: 'card tight' }, t.items.map((it, i) => h('button', { class: 'food-row', onclick: () => openAmount(it.food, { g: it.g, addLabel: 'Übernehmen', onAdd: (gg) => { it.g = gg; s.refresh(); }, onDelete: () => { t.items.splice(i, 1); s.refresh(); } }) },
        h('div', { class: 'grow' }, h('div', { class: 'n' }, it.food.name), h('div', { class: 'm' }, `${fmt(it.g)} ${unitOf(it.food)}`)),
        h('div', { class: 'k' }, fmt(kcalOf(it.food, it.g)) + ' kcal')))) : h('div', { class: 'small muted mb' }, 'Noch keine Lebensmittel.'),
      h('button', { class: 'btn block', onclick: () => openFoodPicker({ title: 'Zur Vorlage hinzufügen', onPick: (food, gg) => { t.items.push({ food: snapshot(food), g: gg }); s.refresh(); } }) }, icon('plus'), 'Lebensmittel hinzufügen'),
      t.items.length ? h('div', { class: 'small muted mt center' }, `${fmt(tot.kcal)} kcal · ${fmtMax(tot.p)} g Eiweiß · ${fmtMax(tot.c)} g KH · ${fmtMax(tot.f)} g Fett`) : null,
      h('button', { class: 'btn primary block mt', onclick: () => {
        if (!t.name.trim() || !t.items.length) return toast('Name und Lebensmittel fehlen');
        t.name = t.name.trim();
        put('templates', t); haptic('success'); s.close(); after?.(); refreshAll();
      } }, 'Vorlage speichern'),
      existing ? h('button', { class: 'btn danger block mt', onclick: async () => { if (await confirmSheet(`„${t.name}“ löschen?`, { ok: 'Löschen', danger: true })) { del('templates', t.id); s.close(); after?.(); refreshAll(); } } }, 'Löschen') : null);
  });
  return s;
}

/** Ganzen Tag von gestern kopieren */
export function copyDayFromYesterday(date) {
  const y = all('log').filter((e) => e.date === addDays(date, -1));
  if (!y.length) return toast('Gestern ist nichts erfasst');
  y.forEach((e) => logFood(date, e.meal, e.food, e.g));
  haptic('success'); toast(`${y.length} Einträge übernommen`); refreshAll();
}

export function manageTemplates() {
  const s = sheet('Vorlagen', () => {
    const t = all('templates');
    return h('div', null,
      h('p', { class: 'small muted mb' }, 'Vorlagen sind feste Mahlzeiten, die du mit einem Tipp einträgst – auf „Heute“ über den +-Knopf oder in der Mahlzeit.'),
      t.length ? h('div', { class: 'list' }, t.map((tp) => h('button', { class: 'li', onclick: () => editTemplate(tp, () => s.refresh()) },
        h('div', { class: 'grow' }, h('div', { class: 't' }, tp.name), h('div', { class: 's ellipsis' }, `${mealById(tp.meal)?.name || 'jede Mahlzeit'} · ${fmt(sum(tp.items, (i) => kcalOf(i.food, i.g)))} kcal · ${tp.items.map((i) => i.food.name).join(', ')}`)),
        h('span', { class: 'chev' }, icon('chev')))))
        : empty('layers', 'Noch keine Vorlagen. Öffne eine Mahlzeit und tippe „Als Vorlage“ – oder lege hier eine an.'),
      h('button', { class: 'btn primary block', onclick: () => editTemplate(null, () => s.refresh()) }, icon('plus'), 'Neue Vorlage'));
  });
}
export function manageRecipes() {
  const s = sheet('Rezepte', () => h('div', null,
    all('recipes').length ? h('div', { class: 'list' }, all('recipes').map((r) => h('button', { class: 'li', onclick: () => editRecipe(r, () => s.refresh()) },
      h('div', { class: 'grow' }, h('div', { class: 't' }, r.name), h('div', { class: 's' }, `${r.items.length} Zutaten · ${r.portions} Portionen`)), h('span', { class: 'chev' }, icon('chev'))))) : empty('bowl', 'Noch keine Rezepte.'),
    h('button', { class: 'btn primary block', onclick: () => editRecipe(null, () => s.refresh()) }, icon('plus'), 'Neues Rezept')));
}
export function manageFoods() {
  const s = sheet('Eigene Lebensmittel', () => h('div', null,
    all('foods').length ? h('div', { class: 'list' }, all('foods').sort((a, b) => a.name.localeCompare(b.name, 'de')).map((f) => h('button', { class: 'li', onclick: () => editCustomFood(f, () => s.refresh()) },
      h('div', { class: 'grow' }, h('div', { class: 't' }, f.name), h('div', { class: 's' }, (f.src === 'off' ? 'Open Food Facts · ' : '') + `${fmt(f.per.kcal)} kcal/100 g`)), h('span', { class: 'chev' }, icon('chev'))))) : empty('note', 'Noch keine eigenen Lebensmittel.'),
    h('button', { class: 'btn primary block', onclick: () => editCustomFood(null, () => s.refresh()) }, icon('plus'), 'Neues Lebensmittel')));
}
export { NUTRIENT_LABEL, profile };

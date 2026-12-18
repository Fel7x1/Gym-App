// Ernährungs-Logik: Lebensmittel, Summen, Mikronährstoffe, Wochenzähler.
import { all, get, setting } from '../db.js';
import { BASE_FOODS, NUTRIENT_KEYS } from '../data/foods.js';
import { profile } from './settings.js';
import { weekDates, sum, norm } from '../util.js';
import { cafPer100 } from './caffeine.js';

const baseMap = new Map(BASE_FOODS.map((f) => [f.id, f]));

/* ---------- BLS 4.0 (Bundeslebensmittelschlüssel), wird erst bei Bedarf geladen ---------- */
let BLS = null, blsLoading = null;
// Spalten in data/bls.json: Code, Name, kcal, Eiweiß, KH, Fett, Ballaststoffe, Zucker, ges. FS, Salz
export function loadBLS() {
  if (BLS) return Promise.resolve(BLS);
  blsLoading ||= fetch('data/bls.json').then((r) => { if (!r.ok) throw new Error('BLS'); return r.json(); }).then((rows) => {
    BLS = rows.map(([code, name, kcal, p, c, f, fib, sug, sat, salt]) => ({
      id: 'bls-' + code, name, per: { kcal, p, c, f, fib, sug, sat, salt }, tags: blsTags(code, name), plant: null, portions: [], src: 'bls',
      unit: blsDrink(code, name) ? 'ml' : undefined, _n: norm(name),
    }));
    return BLS;
  }).catch((e) => { blsLoading = null; throw e; });
  return blsLoading;
}
function blsDrink(code, name) {
  if (/pulver|konzentrat|sirup/i.test(name)) return false;
  if (/^[NP]/.test(code)) return true;
  return /^(H-)?(Voll|Trink|Mager|Butter|Schaf|Ziegen|Stuten|Kakao|Erdbeer|Bananen|Schoko)?milch\b|^Kefir|^Ayran|Milchmischgetränk|Trinkjoghurt|^Molke|[Dd]rink\b/.test(name);
}
export const blsReady = () => !!BLS;
export function blsFoods() { return BLS || []; }
// BLS-Hauptgruppen grob auf die App-Eigenschaften abbilden
function blsTags(code, name) {
  const g = code[0];
  const t = [];
  if (g === 'T') t.push('fish', 'animal');
  if (g === 'M') t.push('dairy', 'animal');
  if (/Hühnerei|Wachtelei|Eigelb|Eiklar|^Ei\b|Spiegelei|Rührei/.test(name)) t.push('eggs', 'animal');
  if (g === 'H' && /Linse|Bohne|Erbse|Kichererbse|Soja|Tofu|Lupine/.test(name)) t.push('legumes');
  if (g === 'H' && /nuss|Mandel|kern|samen|Sesam|Pistazie/i.test(name)) t.push('nuts');
  if (g === 'V' && /Huhn|Hähnchen|Hühner|Pute|Ente|Gans|Geflügel|Wachtel|Truthahn/.test(name)) t.push('poultry', 'animal');
  else if (g === 'U' || g === 'V') t.push('red', 'animal');
  if (g === 'W') t.push('processed', 'sausage', 'animal');
  if (g === 'F') t.push('fruit');
  if (g === 'F' && /beere/i.test(name)) t.push('berries');
  if (g === 'G') t.push('veg');
  if (g === 'P' && !/alkoholfrei/i.test(name)) t.push('alcohol');
  return t;
}

export function allFoods() {
  return [...BASE_FOODS, ...all('foods')];
}
export function findFood(id) {
  return baseMap.get(id) || get('foods', id) || BLS?.find((f) => f.id === id);
}

/** Getränke werden in ml erfasst */
export const DRINK_MEAL = 'drinks';
export const isDrink = (food) => food?.unit === 'ml';
export const unitOf = (food) => (isDrink(food) ? 'ml' : 'g');

export const TAGS = {
  poultry: 'Geflügel', red: 'Rotes Fleisch', fish: 'Fisch', eggs: 'Eier', legumes: 'Hülsenfrüchte',
  fermented: 'Fermentiert', probiotic: 'Probiotisch', berries: 'Beeren', nuts: 'Nüsse & Samen',
  processed: 'Verarbeitetes Fleisch', sausage: 'Wurst', polyphenol: 'Polyphenolreich', freesugar: 'Freier Zucker',
  animal: 'Tierisch', dairy: 'Milchprodukt', grain: 'Getreide', veg: 'Gemüse', fruit: 'Obst',
};

/** Wochenziele für Häufigkeiten (Portionen/Woche) */
export const FREQ = [
  { tag: 'poultry', label: 'Geflügel', min: 2, max: 4 },
  { tag: 'red', label: 'Rotes Fleisch', min: 0, max: 2 },
  { tag: 'fish', label: 'Fisch', min: 2, max: null },
  { tag: 'eggs', label: 'Eier', min: 2, max: null },
  { tag: 'legumes', label: 'Hülsenfrüchte', min: 3, max: null },
  { tag: 'fermented', label: 'Fermentiert', min: 7, max: null },
  { tag: 'berries', label: 'Beeren', min: 5, max: null },
  { tag: 'nuts', label: 'Nüsse & Samen', min: 7, max: null },
];

/** Mikronährstoffe mit Tagesbedarf (D-A-CH-Referenzwerte, Erwachsene) */
export const MICROS = [
  { k: 'vitD', label: 'Vitamin D', unit: 'µg', need: { m: 20, f: 20 } },
  { k: 'mg', label: 'Magnesium', unit: 'mg', need: { m: 350, f: 300 } },
  { k: 'zn', label: 'Zink', unit: 'mg', need: { m: 14, f: 8 } },
  { k: 'fe', label: 'Eisen', unit: 'mg', need: { m: 11, f: 16 } },
  { k: 'b12', label: 'Vitamin B12', unit: 'µg', need: { m: 4, f: 4 } },
  { k: 'fol', label: 'Folat', unit: 'µg', need: { m: 300, f: 300 } },
  { k: 'ca', label: 'Calcium', unit: 'mg', need: { m: 1000, f: 1000 } },
  { k: 'k', label: 'Kalium', unit: 'mg', need: { m: 4000, f: 4000 } },
  { k: 'iod', label: 'Jod', unit: 'µg', need: { m: 200, f: 200 } },
  { k: 'vitC', label: 'Vitamin C', unit: 'mg', need: { m: 110, f: 95 } },
  { k: 'salt', label: 'Salz', unit: 'g', max: 6 },
];
export const NUTRIENT_LABEL = {
  kcal: 'Kalorien', p: 'Eiweiß', c: 'Kohlenhydrate', f: 'Fett', fib: 'Ballaststoffe', sug: 'Zucker', free: 'Freier Zucker',
  sat: 'Gesättigte Fettsäuren', ala: 'Omega-3 ALA', epa: 'Omega-3 EPA+DHA', salt: 'Salz', vitD: 'Vitamin D', mg: 'Magnesium',
  zn: 'Zink', fe: 'Eisen', b12: 'Vitamin B12', fol: 'Folat', ca: 'Calcium', k: 'Kalium', iod: 'Jod', vitC: 'Vitamin C', leu: 'Leucin',
};

export function microNeed(m) {
  return m.max ?? m.need[profile().sex === 'f' ? 'f' : 'm'];
}
export function microLight(m, v) {
  if (m.max) return v <= m.max ? 'g' : v <= m.max * 1.25 ? 'y' : 'r';
  const r = v / microNeed(m);
  return r >= 1 ? 'g' : r >= 0.66 ? 'y' : 'r';
}

/** Nährwerte eines Eintrags (food-Snapshot + Gramm) */
export function entryNut(e) {
  const f = e.food, fac = (e.g || 0) / 100, out = {};
  for (const k of NUTRIENT_KEYS) out[k] = (f.per[k] || 0) * fac;
  out.free = (f.per.free || 0) * fac;
  out.caf = cafPer100(f) * fac; // 2.0.0: fehlt der Wert, wird er über den Namen geschätzt (Monster & Co.)
  out.leu = (f.per.leu != null ? f.per.leu * fac : out.p * (f.tags?.includes('animal') ? 0.085 : 0.07));
  return out;
}
export function totals(entries) {
  const t = { leu: 0, free: 0, caf: 0 };
  for (const k of NUTRIENT_KEYS) t[k] = 0;
  for (const e of entries) {
    const n = entryNut(e);
    for (const k in n) t[k] = (t[k] || 0) + n[k];
  }
  return t;
}
export const dayEntries = (date) => all('log').filter((e) => e.date === date).sort((a, b) => (a.t || 0) - (b.t || 0));
export const mealEntries = (date, meal) => dayEntries(date).filter((e) => e.meal === meal);
export const drinkEntries = (date) => mealEntries(date, DRINK_MEAL);

/** Getrunkene Menge in ml (alle Einträge mit ml-Einheit, ohne Alkohol) – zählt zum Wasser */
export function drinkMl(date) {
  return sum(dayEntries(date).filter((e) => isDrink(e.food) && !(e.food.tags || []).includes('alcohol')), (e) => e.g);
}
/** Koffein aus erfassten Getränken: [{id, name, mg, time, log:true}] */
export function logCaffeine(date) {
  return dayEntries(date).filter((e) => cafPer100(e.food) > 0).map((e) => ({
    id: e.id, name: e.food.name + ` (${Math.round(e.g)} ${unitOf(e.food)})`, mg: Math.round(cafPer100(e.food) * e.g / 100), time: e.time || '12:00', log: true,
  }));
}

/** Supplements, die am Tag abgehakt wurden, als Nährstoffe */
export function supplementNut(date) {
  const day = get('days', date);
  const out = {};
  if (!day?.supps) return out;
  for (const s of setting('supplements', [])) {
    if (!day.supps[s.id] || !s.nutrient || !s.amount) continue;
    out[s.nutrient] = (out[s.nutrient] || 0) + s.amount * (s.units || 1);
  }
  return out;
}
export function dayTotals(date, withSupps = true) {
  const t = totals(dayEntries(date));
  if (withSupps) for (const [k, v] of Object.entries(supplementNut(date))) t[k] = (t[k] || 0) + v;
  return t;
}

/** Wochenauswertung (Mo–So) */
export function weekStats(date) {
  const dates = weekDates(date);
  const entries = all('log').filter((e) => dates.includes(e.date));
  const plants = new Map();
  const freq = {};
  const seen = new Set();
  let meatG = 0, processedG = 0;
  for (const e of entries) {
    const tags = e.food.tags || [];
    const plantsOf = e.food.plants || (e.food.plant ? [e.food.plant] : []);
    for (const p of plantsOf) if (!plants.has(p)) plants.set(p, e.date);
    for (const t of tags) {
      const key = t + '|' + e.date + '|' + e.meal; // eine Portion pro Mahlzeit
      if (!seen.has(key)) { seen.add(key); freq[t] = (freq[t] || 0) + 1; }
    }
    if (tags.includes('red') || tags.includes('poultry') || tags.includes('sausage')) meatG += e.food.meatShare != null ? e.g * e.food.meatShare : e.g;
    if (tags.includes('processed')) processedG += e.g;
  }
  return { dates, plants: [...plants.keys()], freq, meatG: Math.round(meatG), processedG: Math.round(processedG), daysLogged: new Set(entries.map((e) => e.date)).size };
}

export function dayChecks(date) {
  const es = dayEntries(date);
  const has = (t) => es.some((e) => (e.food.tags || []).includes(t));
  return { polyphenol: has('polyphenol'), probiotic: has('probiotic') || has('fermented') };
}

/** Rezept → Lebensmittel pro 100 g */
export function recipeAsFood(r) {
  const tot = totals(r.items);
  const g = sum(r.items, (i) => i.g) || 1;
  const per = {};
  for (const k of [...NUTRIENT_KEYS, 'free', 'leu']) per[k] = (tot[k] || 0) / g * 100;
  const tags = [...new Set(r.items.flatMap((i) => i.food.tags || []))];
  const plants = [...new Set(r.items.flatMap((i) => i.food.plants || (i.food.plant ? [i.food.plant] : [])))];
  const meatG = sum(r.items.filter((i) => (i.food.tags || []).some((t) => ['red', 'poultry', 'sausage'].includes(t))), (i) => i.g);
  const portion = g / (r.portions || 1);
  return {
    id: 'r-' + r.id, name: r.name, per, tags, plants, meatShare: meatG / g, src: 'recipe',
    portions: [{ n: '1 Portion', g: Math.round(portion) }, { n: 'Ganzes Rezept', g: Math.round(g) }],
  };
}

/** Food-Snapshot für Logeinträge (bleibt stabil, auch wenn das Lebensmittel später geändert wird) */
export function snapshot(f) {
  const o = { id: f.id, name: f.name, brand: f.brand || null, per: { ...f.per }, tags: f.tags || [], plant: f.plant || null, plants: f.plants || null, meatShare: f.meatShare ?? null, portions: f.portions || [] };
  if (f.unit) o.unit = f.unit;
  if (f.src) o.src = f.src;
  if (f.cafOwn) o.cafOwn = true;
  return o;
}

export function kcalOf(food, g) {
  return Math.round((food.per.kcal || 0) * g / 100);
}

/** Zuletzt benutzte Lebensmittel */
export function recentFoods(limit = 25) {
  const seen = new Set(), out = [];
  const log = all('log').sort((a, b) => (b.u || 0) - (a.u || 0));
  for (const e of log) {
    const key = e.food.id || e.food.name;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ food: e.food, g: e.g });
    if (out.length >= limit) break;
  }
  return out;
}

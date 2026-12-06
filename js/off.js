// Open Food Facts: Einziger Netzwerkzugriff der App (Barcode + Suche).
// Gesendet wird nur der Suchbegriff bzw. Barcode – keine persönlichen Daten.

const FIELDS = 'code,product_name,product_name_de,generic_name_de,brands,nutriments,serving_quantity,quantity,categories_tags,labels_tags';
const TIMEOUT = 15000;

/** Fehler mit verständlicher Meldung */
export class OffError extends Error {
  constructor(kind, msg) { super(msg); this.kind = kind; }
}
async function getJSON(url) {
  if (navigator.onLine === false) throw new OffError('offline', 'Du bist offline. Offline sind nur lokale Lebensmittel verfügbar.');
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT);
  let r;
  try {
    r = await fetch(url, { signal: ctl.signal, headers: { Accept: 'application/json' } });
  } catch (e) {
    if (e?.name === 'AbortError') throw new OffError('timeout', 'Open Food Facts antwortet gerade nicht (Zeitüberschreitung). Bitte gleich nochmal versuchen.');
    throw new OffError('network', 'Open Food Facts ist gerade nicht erreichbar. Internet ist da, aber der Server antwortet nicht – später nochmal versuchen.');
  } finally { clearTimeout(timer); }
  if (r.status === 429) throw new OffError('rate', 'Zu viele Suchen in kurzer Zeit (Open Food Facts erlaubt ca. 10 pro Minute). Kurz warten.');
  if (r.status >= 500) throw new OffError('server', `Open Food Facts hat gerade Serverprobleme (Fehler ${r.status}). Später nochmal versuchen.`);
  if (!r.ok) throw new OffError('http', `Open Food Facts meldet Fehler ${r.status}.`);
  try { return await r.json(); } catch { throw new OffError('parse', 'Open Food Facts hat eine ungültige Antwort geschickt.'); }
}

export async function offProduct(code) {
  const j = await getJSON(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${FIELDS}`);
  if (j.status !== 1 || !j.product) return null;
  return mapProduct({ ...j.product, code: j.product.code || code });
}

/**
 * Volltextsuche. Zuerst die neue Such-API (search.openfoodfacts.org, „Search-a-licious“),
 * falls die nicht klappt, die klassische Suche als Ersatz.
 */
export async function offSearch(q) {
  let first;
  try {
    const res = await searchNew(q);
    if (res.length) return res;
  } catch (e) { first = e; }
  try {
    return await searchLegacy(q);
  } catch (e) {
    throw first && first.kind !== 'network' ? first : e;
  }
}

async function searchNew(q) {
  const url = `https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}&langs=de,en&page_size=30&fields=${FIELDS}`;
  const j = await getJSON(url);
  const hits = j.hits || j.products || [];
  let out = hits.map(normHit).map(mapProduct).filter((p) => p && p.per.kcal != null);
  // Falls die Treffer keine Nährwerte enthalten: Details für die ersten Treffer nachladen
  if (!out.length && hits.length) {
    const codes = hits.map((x) => x.code).filter(Boolean).slice(0, 12);
    const det = await Promise.allSettled(codes.map((c) => offProduct(c)));
    out = det.map((d) => d.value).filter((p) => p && p.per.kcal != null);
  }
  return out;
}
async function searchLegacy(q) {
  const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=30&sort_by=unique_scans_n&cc=de&lc=de&fields=${FIELDS}`;
  const j = await getJSON(url);
  return (j.products || []).map(mapProduct).filter((p) => p && p.per.kcal != null);
}
/** Treffer der neuen Such-API haben teils Sprach-Objekte statt Text */
function normHit(x) {
  const txt = (v) => (v == null ? v : typeof v === 'string' ? v : Array.isArray(v) ? v.join(', ') : (v.de || v.main || v.en || Object.values(v)[0]));
  return { ...x, product_name: txt(x.product_name), product_name_de: txt(x.product_name_de), generic_name_de: txt(x.generic_name_de), brands: txt(x.brands), quantity: txt(x.quantity) };
}

function n(v, f = 1) {
  const x = typeof v === 'string' ? parseFloat(v) : v;
  return Number.isFinite(x) ? x * f : 0;
}

const CAT = [
  [/poultry|chicken|turkey|gefl/, 'poultry'],
  [/beef|pork|lamb|veal|red-meat|rind|schwein/, 'red'],
  [/sausage|ham|salami|prepared-meat|cold-cut|wurst|bacon/, 'processed'],
  [/fish|seafood|salmon|tuna|herring|mackerel|shrimp/, 'fish'],
  [/eggs/, 'eggs'],
  [/legume|beans|lentil|chickpea|pulses|tofu|soy/, 'legumes'],
  [/fermented|kefir|yogurt|yoghurt|sauerkraut|kimchi|skyr/, 'fermented'],
  [/kefir|yogurt|yoghurt|probiotic/, 'probiotic'],
  [/berries|blueberr|raspberr|strawberr/, 'berries'],
  [/nuts|almond|walnut|hazelnut|cashew|seeds|flax|chia/, 'nuts'],
  [/fruit-juice|juices|honey|sodas|soft-drink|sweetened-beverages|syrup/, 'freesugar'],
  [/dairies|dairy|milk|cheese|quark/, 'dairy'],
  [/cocoa|dark-chocolate|green-tea|coffee|olive-oil/, 'polyphenol'],
];

export function mapProduct(p) {
  const nu = p.nutriments || {};
  const kcal = nu['energy-kcal_100g'] ?? (nu.energy_100g != null ? nu.energy_100g / 4.184 : null);
  if (kcal == null) return null;
  const cats = (p.categories_tags || []).join(' ');
  const tags = new Set();
  for (const [re, t] of CAT) if (re.test(cats)) tags.add(t);
  if (tags.has('processed')) { tags.add('sausage'); }
  if (['poultry', 'red', 'fish', 'eggs', 'dairy', 'processed'].some((t) => tags.has(t))) tags.add('animal');
  const sug = n(nu.sugars_100g);
  const added = nu['added-sugars_100g'];
  const per = {
    kcal: n(kcal), p: n(nu.proteins_100g), c: n(nu.carbohydrates_100g), f: n(nu.fat_100g), fib: n(nu.fiber_100g),
    sug, sat: n(nu['saturated-fat_100g']),
    ala: n(nu['alpha-linolenic-acid_100g']) || (nu['omega-3-fat_100g'] && !nu['eicosapentaenoic-acid_100g'] ? n(nu['omega-3-fat_100g']) : 0),
    epa: n(nu['eicosapentaenoic-acid_100g']) + n(nu['docosahexaenoic-acid_100g']),
    salt: n(nu.salt_100g),
    vitD: n(nu['vitamin-d_100g'], 1e6), mg: n(nu.magnesium_100g, 1000), zn: n(nu.zinc_100g, 1000), fe: n(nu.iron_100g, 1000),
    b12: n(nu['vitamin-b12_100g'], 1e6), fol: n(nu['vitamin-b9_100g'] ?? nu.folates_100g, 1e6), ca: n(nu.calcium_100g, 1000),
    k: n(nu.potassium_100g, 1000), iod: n(nu.iodine_100g, 1e6), vitC: n(nu['vitamin-c_100g'], 1000),
  };
  const caf = nu.caffeine_100g ?? nu['caffeine_100ml'];
  if (caf != null && n(caf) > 0) per.caf = n(caf, 1000); // OFF speichert g → mg
  if (added != null) per.free = n(added);
  else if (tags.has('freesugar')) per.free = sug;
  const name = p.product_name_de || p.product_name || p.generic_name_de || 'Unbenannt';
  const portions = [];
  if (p.serving_quantity) portions.push({ n: '1 Portion', g: Math.round(n(p.serving_quantity)) });
  const qs = String(p.quantity || '');
  const ml = /\d\s*(ml|cl|l)\b/i.test(qs) || (p.categories_tags || []).some((c) => /en:beverages|en:drinks|en:waters|en:sodas|en:energy-drinks|en:juices/.test(c));
  let q = parseFloat(qs.replace(',', '.'));
  if (/\d\s*cl\b/i.test(qs)) q *= 10;
  else if (/\d\s*l\b/i.test(qs)) q *= 1000;
  if (q && /\bg\b|ml|cl|\bl\b/i.test(qs) && q < 3000) portions.push({ n: 'Packung', g: Math.round(q) });
  if ((p.categories_tags || []).some((c) => /alcoholic-beverages|en:beers|en:wines/.test(c))) tags.add('alcohol');
  return {
    unit: ml ? 'ml' : undefined,
    id: 'off-' + p.code, barcode: p.code, name, brand: (p.brands || '').split(',')[0].trim() || null,
    per, tags: [...tags], plant: null, portions, src: 'off',
  };
}

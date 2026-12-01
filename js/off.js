// Open Food Facts: Einziger Netzwerkzugriff der App (Barcode + Suche).
// Gesendet wird nur der Suchbegriff bzw. Barcode – keine persönlichen Daten.

const FIELDS = 'code,product_name,product_name_de,generic_name_de,brands,nutriments,serving_quantity,quantity,categories_tags,labels_tags';

export async function offProduct(code) {
  const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${FIELDS}`);
  if (!r.ok) throw new Error('Netzwerkfehler');
  const j = await r.json();
  if (j.status !== 1 || !j.product) return null;
  return mapProduct({ ...j.product, code: j.product.code || code });
}

export async function offSearch(q) {
  const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=30&sort_by=unique_scans_n&cc=de&lc=de&fields=${FIELDS}`;
  const r = await fetch(url);
  if (!r.ok) throw new Error('Netzwerkfehler');
  const j = await r.json();
  return (j.products || []).map(mapProduct).filter((p) => p && p.per.kcal != null);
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
  if (added != null) per.free = n(added);
  else if (tags.has('freesugar')) per.free = sug;
  const name = p.product_name_de || p.product_name || p.generic_name_de || 'Unbenannt';
  const portions = [];
  if (p.serving_quantity) portions.push({ n: '1 Portion', g: Math.round(n(p.serving_quantity)) });
  const q = parseFloat(String(p.quantity || '').replace(',', '.'));
  if (q && /\bg\b|ml/i.test(p.quantity || '') && q < 3000) portions.push({ n: 'Packung', g: Math.round(q) });
  return {
    id: 'off-' + p.code, barcode: p.code, name, brand: (p.brands || '').split(',')[0].trim() || null,
    per, tags: [...tags], plant: null, portions, src: 'off',
  };
}

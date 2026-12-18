// Koffein-Erkennung (2.0.0): Viele Produkte (z. B. Monster aus Open Food Facts) haben keinen Koffeinwert.
// Dann schätzt die App den Wert über den Namen. Ein selbst eingetragener Wert (auch 0) geht immer vor.
import { norm } from '../util.js';

// mg pro 100 ml, typische Werte (Dosen-Angaben der Hersteller, gerundet)
const RULES = [
  [/koffeinfrei|entkoffeiniert|decaf|ohne koffein|caffeine free|coffein ?frei/, 0],
  [/\bnocco\b/, 55],
  [/\bmonster\b.*\bultra\b|\bultra\b.*\bmonster\b/, 30],
  [/\b(monster|red ?bull|rockstar|relentless|effect|28 ?black|booster|burn|reign|celsius|energy)\b|energy ?drink|energie ?drink/, 32],
  [/\b(espresso|ristretto|lungo)\b/, 210],
  [/cold ?brew/, 50],
  [/\b(latte|cappuccino|flat white|macchiato|eiskaffee|iced coffee|caffe latte|milchkaffee)\b/, 30],
  [/\b(kaffee|coffee|filterkaffee|americano)\b/, 45],
  [/\b(fritz|kola)\b|fritz-kola/, 25],
  [/club-?mate|\bmate\b|yerba/, 20],
  [/\b(spezi|mezzo ?mix|cola-?mix)\b/, 8],
  [/\b(coca-?cola|cola|coke|pepsi|afri)\b/, 10],
  [/\b(eistee|ice ?tea|icetea)\b/, 8],
  [/\b(matcha)\b/, 30],
  [/gruner tee|gruener tee|green tea|gruntee/, 12],
  [/schwarzer tee|black tea|\bchai\b|earl grey|assam|darjeeling|english breakfast/, 20],
];

/** Geschätztes Koffein (mg/100 ml) aus dem Namen, oder null wenn nichts passt */
export function guessCaffeine(name, brand = '') {
  const n = norm(`${name || ''} ${brand || ''}`);
  for (const [re, mg] of RULES) if (re.test(n)) return mg;
  return null;
}

/** Koffein pro 100 g/ml: gespeicherter Wert, sonst Schätzung (nur bei Getränken) */
export function cafPer100(food) {
  if (!food?.per) return 0;
  const own = food.per.caf;
  const isDrink = food.unit === 'ml';
  // Bei Open-Food-Facts-Produkten fehlt der Wert oft oder steht fälschlich auf 0
  if (own != null && (food.cafOwn || !(food.src === 'off' && !own))) return Number(own) || 0;
  if (!isDrink) return 0;
  return guessCaffeine(food.name, food.brand) || 0;
}
/** Ist der Koffeinwert nur geschätzt? */
export const cafGuessed = (food) => !!food?.per && !food.cafOwn && (food.per.caf == null || (food.src === 'off' && !food.per.caf)) && food.unit === 'ml' && !!guessCaffeine(food.name, food.brand);

// Alltag: Laufband → geschätzte Schritte, Social-Media-Minuten, „Heute gezockt?“.
import { all, setting } from '../db.js';
import { profile } from './settings.js';
import { todayStr, addDays, daysBetween } from '../util.js';

/* ---------- Laufband ---------- */
/**
 * Schritte aus Minuten und km/h schätzen.
 * Gehen (< 7 km/h): Schrittlänge ≈ 41,5 % der Körpergröße, wird mit dem Tempo etwas länger.
 * Laufen (ab 7 km/h): Schrittfrequenz ca. 150–185 pro Minute.
 */
export function estimateSteps(min, kmh, heightCm = profile().height || 178) {
  if (!min || !kmh) return null;
  const km = (kmh * min) / 60;
  let steps;
  if (kmh < 7) {
    const stride = (heightCm / 100) * 0.415 * (0.8 + 0.04 * kmh); // m pro Schritt
    steps = (km * 1000) / stride;
  } else {
    const cadence = Math.min(185, 150 + (kmh - 7) * 4);
    steps = cadence * min;
  }
  return { steps: Math.round(steps / 10) * 10, km: Math.round(km * 100) / 100 };
}
export const CARDIO_TYPES = ['Laufband', 'Rad', 'Crosstrainer', 'Rudern', 'Draußen gehen/laufen', 'Sonstiges'];

/** Schritte vom Laufband, die zum Tag dazuzählen */
export function cardioSteps(d) {
  const c = d?.cardio;
  return c?.steps && c.addSteps !== false ? c.steps : 0;
}
/** Schritte gesamt (Health-App + Laufband), null wenn nichts da */
export function stepsOf(d) {
  const v = (d?.steps || 0) + cardioSteps(d);
  return v || null;
}

/* ---------- Social Media ---------- */
export const SOCIAL_APPS = [
  { k: 'ig', label: 'Instagram', color: '#FF375F' },
  { k: 'tt', label: 'TikTok', color: '#64D2FF' },
  { k: 'yt', label: 'YouTube', color: '#FF453A' },
];
/** Minuten gesamt an einem Tag (null = nicht eingetragen) */
export function socialMin(d) {
  if (!d?.social) return null;
  return SOCIAL_APPS.reduce((s, a) => s + (Number(d.social[a.k]) || 0), 0);
}
/** Lesen (Minuten) – wie Social Media, null = nicht eingetragen */
export const readMin = (d) => (d?.read == null ? null : Number(d.read) || 0);
/** Stimmung am Abend 1–5 (eigene Frage, getrennt vom Tages-Check) */
export const MOOD_WORDS = ['', 'schlecht', 'eher schlecht', 'okay', 'gut', 'sehr gut'];
export const eveningPrefs = () => ({ popup: true, from: '22:00', ...setting('eveningPrefs', {}) });

/* ---------- Zocken (Statistik nur unter Mehr → Sonstiges) ---------- */
export function gamingStats(today = todayStr()) {
  const days = all('days').filter((d) => d.gamed != null).sort((a, b) => (a.id < b.id ? -1 : 1));
  const yes = days.filter((d) => d.gamed);
  const last = yes[yes.length - 1]?.id || null;
  const since = last ? daysBetween(last, today) : null;
  // Tage ohne Zocken in Folge (nur beantwortete Tage zählen, bis gestern bzw. heute)
  let streak = 0;
  for (let d = today, i = 0; i < 400; i++, d = addDays(d, -1)) {
    const x = days.find((y) => y.id === d);
    if (!x) { if (d === today) continue; break; }
    if (x.gamed) break;
    streak++;
  }
  const count = (n) => yes.filter((d) => daysBetween(d.id, today) < n).length;
  // längste Serie ohne
  let best = 0, cur = 0, prev = null;
  for (const d of days) {
    if (prev && daysBetween(prev, d.id) !== 1) cur = 0;
    cur = d.gamed ? 0 : cur + 1;
    best = Math.max(best, cur);
    prev = d.id;
  }
  return { last, since, streak, best, d7: count(7), d30: count(30), answered: days.length };
}

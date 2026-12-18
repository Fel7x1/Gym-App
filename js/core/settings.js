// Einstellungen mit Standardwerten. Persönliche Werte gibt Felix in der App ein.
import { setting, setSetting, all } from '../db.js';
import { DEFAULT_VOLUME } from '../data/exercises.js';

export const DEFAULT_MEALS = [
  { id: 'fr', name: 'Frühstück', color: '#FF9F0A', time: '07:30', share: 22 },
  { id: 'mi', name: 'Mittag', color: '#0A84FF', time: '12:30', share: 25 },
  { id: 'pw', name: 'Pre-Workout', color: '#BF5AF2', time: '16:00', share: 15 },
  { id: 'ab', name: 'Abend', color: '#FF453A', time: '19:30', share: 25 },
  { id: 'sp', name: 'Spätmahlzeit', color: '#5E5CE6', time: '21:30', share: 13 },
];
export const MEAL_COLORS = ['#FF9F0A', '#0A84FF', '#BF5AF2', '#FF453A', '#5E5CE6', '#30D158', '#FFD60A', '#64D2FF', '#FF375F', '#AC8E68'];
// 2.0.0: alte Farben (bis 1.2.2) beim Lesen auf iOS-Systemfarben umstellen – gespeicherte Daten bleiben unverändert
const OLD_COLORS = { '#ffb547': '#FF9F0A', '#64b5ff': '#0A84FF', '#a78bfa': '#BF5AF2', '#f2777a': '#FF453A', '#ef86c8': '#5E5CE6', '#5ee6b5': '#30D158', '#ffd166': '#FFD60A', '#7dd3fc': '#64D2FF', '#c4b5fd': '#FF375F', '#fda4af': '#AC8E68' };
const newColor = (c) => OLD_COLORS[String(c || '').toLowerCase()] || c;

export const profile = () => setting('profile', { sex: 'm', age: null, height: null, weight: null, bf: null, days: 4, goal: 'bulk', activity: 'normal' });
export const targets = () => setting('targets', { kcal: 2500, p: 150, c: 300, f: 75, fib: 35, water: 3000, set: false });
export const meals = () => setting('meals', DEFAULT_MEALS).map((m) => (OLD_COLORS[String(m.color || '').toLowerCase()] ? { ...m, color: newColor(m.color) } : m));
export const mealById = (id) => meals().find((m) => m.id === id);
/** Mahlzeit passend zur Uhrzeit (45 Min. vor der geplanten Zeit beginnt die nächste) */
export function currentMealId(now = new Date()) {
  const ms = meals();
  const m = now.getHours() * 60 + now.getMinutes();
  let best = ms[0];
  for (const x of ms) {
    const [hh, mm] = String(x.time || '0:0').split(':').map(Number);
    if (hh * 60 + mm - 45 <= m) best = x;
  }
  return best?.id;
}

export function mealTarget(meal) {
  const t = targets();
  const s = (meal.share || 0) / 100;
  return {
    kcal: meal.kcal ?? Math.round(t.kcal * s),
    p: meal.p ?? Math.round(t.p * s),
    c: meal.c ?? Math.round(t.c * s),
    f: meal.f ?? Math.round(t.f * s),
    fib: Math.round(fiberTarget() * s),
  };
}

export const lifestyle = () => setting('lifestyle', {
  sleepGoal: 8, bedtime: '22:30', wake: '06:30', eveningReminder: '21:30', cutoffH: 9,
  stepsTarget: 8000, stepsStart: 6000, stepsStep: 500, stepsStartDate: null, cardioPerWeek: 2,
});
export const volumeTargets = () => ({ ...DEFAULT_VOLUME, ...setting('volumeTargets', {}) });

/** Ballaststoff-Steigerungsplan */
export const fiberPlan = () => setting('fiberPlan', { active: false, start: null, startG: 25, stepG: 4 });
export function fiberTarget(date) {
  const t = targets();
  const fp = fiberPlan();
  if (!fp.active || !fp.start) return t.fib;
  const d = date ? new Date(date) : new Date();
  const weeks = Math.max(0, Math.floor((d - new Date(fp.start)) / (7 * 86400000)));
  return Math.min(t.fib, fp.startG + weeks * fp.stepG);
}

/** Schrittziel, das langsam steigt */
export function stepsGoal() {
  const l = lifestyle();
  if (!l.stepsStartDate) return l.stepsTarget;
  const weeks = Math.max(0, Math.floor((Date.now() - new Date(l.stepsStartDate)) / (7 * 86400000)));
  return Math.min(l.stepsTarget, l.stepsStart + weeks * l.stepsStep);
}

export function latestWeight() {
  const ds = all('days').filter((d) => d.weight).sort((a, b) => (a.id < b.id ? 1 : -1));
  return ds[0]?.weight ?? profile().weight ?? null;
}

/** BMR nach Mifflin-St Jeor */
export function bmr(p = profile()) {
  const w = latestWeight() ?? p.weight;
  if (!w || !p.height || !p.age) return null;
  return Math.round(10 * w + 6.25 * p.height - 5 * p.age + (p.sex === 'f' ? -161 : 5));
}
export const ACTIVITY = {
  low: { label: 'Wenig (Büro, < 5.000 Schritte)', add: 0 },
  normal: { label: 'Normal (5.000–9.000 Schritte)', add: .1 },
  high: { label: 'Viel (> 10.000 Schritte, aktiver Job)', add: .2 },
};
export function pal(p = profile()) {
  const d = Number(p.days) || 0;
  const base = d <= 1 ? 1.3 : d <= 3 ? 1.4 : d <= 5 ? 1.5 : 1.55;
  return +(base + (ACTIVITY[p.activity]?.add ?? .1)).toFixed(2);
}
export const GOALS = {
  bulk: { label: 'Muskelaufbau (Lean Bulk)', kcal: 300, rate: [0.1, 0.25] },
  keep: { label: 'Gewicht halten', kcal: 0, rate: [-0.1, 0.1] },
  cut: { label: 'Fett verlieren', kcal: -450, rate: [-0.75, -0.4] },
};
export function suggestTargets(p = profile()) {
  const b = bmr(p);
  if (!b) return null;
  const tdee = Math.round(b * pal(p));
  const kcal = Math.round((tdee + (GOALS[p.goal]?.kcal ?? 0)) / 50) * 50;
  const w = latestWeight() ?? p.weight;
  const prot = Math.round(w * (p.goal === 'cut' ? 2.2 : 2.0) / 5) * 5;
  const fat = Math.round(w * 0.9 / 5) * 5;
  const carb = Math.max(0, Math.round((kcal - prot * 4 - fat * 9) / 4 / 5) * 5);
  return { bmr: b, tdee, kcal, p: prot, f: fat, c: carb };
}

export const saveProfile = (p) => setSetting('profile', p);
export const saveTargets = (t) => setSetting('targets', t);
export const saveMeals = (m) => setSetting('meals', m);
export const saveLifestyle = (l) => setSetting('lifestyle', l);

// Kleine Helfer für Datum, Zahlen und IDs.

export const pad = (n) => String(n).padStart(2, '0');

export function todayStr(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function parseDate(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}
export function addDays(s, n) {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return todayStr(d);
}
export function daysBetween(a, b) {
  return Math.round((parseDate(b) - parseDate(a)) / 86400000);
}
/** Montag der Woche (ISO) */
export function weekStart(s = todayStr()) {
  const d = parseDate(s);
  const wd = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - wd);
  return todayStr(d);
}
export function weekDates(s = todayStr()) {
  const ws = weekStart(s);
  return Array.from({ length: 7 }, (_, i) => addDays(ws, i));
}
export function lastNDates(n, end = todayStr()) {
  return Array.from({ length: n }, (_, i) => addDays(end, i - n + 1));
}
export const WD = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
export const WD_LONG = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
export function weekdayIdx(s = todayStr()) {
  return (parseDate(s).getDay() + 6) % 7;
}
export function fmtDate(s, opts = { weekday: 'short', day: 'numeric', month: 'short' }) {
  return parseDate(s).toLocaleDateString('de-DE', opts);
}
export function relDay(s) {
  const t = todayStr();
  if (s === t) return 'Heute';
  if (s === addDays(t, -1)) return 'Gestern';
  if (s === addDays(t, 1)) return 'Morgen';
  return fmtDate(s);
}
/** Tag, zu dem „jetzt“ gehört: Bis 4 Uhr nachts zählt noch gestern (z. B. Kreatin oder Haken nach Mitternacht) */
export function nightDate(now = new Date()) {
  return now.getHours() < 4 ? addDays(todayStr(now), -1) : todayStr(now);
}
export function nowTime() {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export function timeToMin(t) {
  if (!t) return null;
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}
export function minToTime(m) {
  m = ((Math.round(m) % 1440) + 1440) % 1440;
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}

export function fmt(n, dec = 0) {
  if (n == null || Number.isNaN(n)) return '–';
  return Number(n).toLocaleString('de-DE', { minimumFractionDigits: dec, maximumFractionDigits: dec });
}
/** Zahl mit bis zu `dec` Nachkommastellen, ohne unnötige Nullen */
export function fmtMax(n, dec = 1) {
  if (n == null || Number.isNaN(n)) return '–';
  return Number(n).toLocaleString('de-DE', { maximumFractionDigits: dec });
}
export function num(v) {
  if (v == null || v === '') return null;
  const n = parseFloat(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const sum = (arr, f = (x) => x) => arr.reduce((s, x) => s + (f(x) || 0), 0);
export const avg = (arr) => (arr.length ? sum(arr) / arr.length : null);
export const round = (v, step = 1) => Math.round(v / step) * step;
export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}
export function groupBy(arr, f) {
  const m = {};
  for (const x of arr) (m[f(x)] ||= []).push(x);
  return m;
}
export function esc(s) {
  return String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}
/** Lineare Regression: Steigung pro x-Einheit */
export function slope(points) {
  const n = points.length;
  if (n < 2) return null;
  const mx = avg(points.map((p) => p[0]));
  const my = avg(points.map((p) => p[1]));
  let a = 0, b = 0;
  for (const [x, y] of points) { a += (x - mx) * (y - my); b += (x - mx) ** 2; }
  return b ? a / b : null;
}
export function norm(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss');
}

/** Kalenderwoche nach ISO 8601 */
export function isoWeek(s = todayStr()) {
  const d = parseDate(s);
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7)); // Donnerstag dieser Woche
  const jan4 = new Date(d.getFullYear(), 0, 4, 12);
  return 1 + Math.round(((d - jan4) / 86400000 - 3 + ((jan4.getDay() + 6) % 7)) / 7);
}
/** Bis 4 Uhr morgens zählt der Abend noch zum Vortag */
export function eveningDate(now = new Date()) {
  return now.getHours() < 4 ? addDays(todayStr(now), -1) : todayStr(now);
}
/** Zeitraum kurz: „7.–13. Dez.“ */
export function fmtRange(a, b) {
  const da = parseDate(a), db = parseDate(b);
  const m = (d) => d.toLocaleDateString('de-DE', { month: 'short' });
  return da.getMonth() === db.getMonth() ? `${da.getDate()}.–${db.getDate()}. ${m(db)}` : `${da.getDate()}. ${m(da)} – ${db.getDate()}. ${m(db)}`;
}

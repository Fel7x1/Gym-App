// Morgen-Check: beim ersten Öffnen vor 11 Uhr Schlaf, Qualität, Gewicht und Bibelvers des Tages.
import { h, icon, sheet, haptic, toast, field } from '../ui.js';
import { day, updDay, setting, setSetting } from '../db.js';
import { todayStr, timeToMin, num, fmtMax, parseDate } from '../util.js';
import { lifestyle, profile } from '../core/settings.js';
import { VERSES } from '../data/verses.js';
import { render } from '../router.js';

export const prefs = () => ({ popup: true, verse: true, routine: true, ...setting('morningPrefs', {}) });
export const savePrefs = (p) => setSetting('morningPrefs', p);

/** Vers des Tages: jeden Tag ein anderer, im Jahr reihum */
export function verseOfDay(date = todayStr()) {
  const d = parseDate(date);
  const idx = Math.floor((d - new Date(2024, 0, 1, 12)) / 86400000);
  const [text, ref] = VERSES[((idx % VERSES.length) + VERSES.length) % VERSES.length];
  return { text, ref };
}

export function greeting(d = new Date()) {
  const hr = d.getHours();
  const g = hr >= 4 && hr < 11 ? 'Guten Morgen' : hr < 17 && hr >= 11 ? 'Guten Tag' : hr >= 17 && hr < 22 ? 'Guten Abend' : 'Gute Nacht';
  const name = profile().name;
  return name ? `${g}, ${name}` : g;
}

export function verseCard(date = todayStr(), { compact = false } = {}) {
  const v = verseOfDay(date);
  return h('div', { class: 'card' },
    compact ? null : h('div', { class: 'row mb', style: { gap: '8px' } }, icon('book', 'acc'), h('span', { class: 'small bold acc' }, 'Vers des Tages')),
    h('div', { class: 'verse' }, '„' + v.text + '“'),
    h('div', { class: 'verse-ref' }, v.ref + ' · Luther 1912'));
}

/** Fehlt heute noch etwas vom Morgen-Check? */
export function morningMissing(date = todayStr()) {
  const d = day(date);
  return { sleep: !d.sleep?.h, weight: !d.weight };
}

/** Beim Öffnen aufrufen: zeigt das Popup einmal pro Tag vor 11 Uhr */
export function maybeShowMorning() {
  const now = new Date();
  const date = todayStr();
  if (!prefs().popup) return false;
  if (now.getHours() < 4 || now.getHours() >= 11) return false;
  if (setting('morningShown', null) === date) return false;
  const m = morningMissing(date);
  if (!m.sleep && !m.weight) return false;
  setSetting('morningShown', date);
  openMorning();
  return true;
}

export function openMorning(date = todayStr()) {
  const d = day(date);
  const l = lifestyle();
  const vals = { bed: d.sleep?.bed || l.bedtime, wake: d.sleep?.wake || l.wake, h: d.sleep?.h ?? '', q: d.sleep?.q || 3, w: d.weight ?? '' };
  const calc = () => {
    const b = timeToMin(vals.bed), w = timeToMin(vals.wake);
    if (b == null || w == null) return null;
    return Math.round((((w - b) + 1440) % 1440) / 6) / 10;
  };
  const p = prefs();
  const s = sheet(greeting(), () => h('div', null,
    p.verse ? h('div', { class: 'morning-sec' }, verseCard(date, { compact: true })) : null,
    h('div', { class: 'section-t' }, 'Schlaf letzte Nacht'),
    h('div', { class: 'grid2' },
      field({ key: 'bed', label: 'Eingeschlafen', type: 'time', onInput: upd }, vals),
      field({ key: 'wake', label: 'Aufgewacht', type: 'time', onInput: upd }, vals)),
    h('div', { class: 'small muted mb', id: 'm-calc' }, calcText()),
    field({ key: 'h', label: 'Schlafdauer anpassen (optional, Stunden)', type: 'number' }, vals),
    field({ key: 'q', label: 'Schlafqualität (1 = schlecht, 5 = super)', type: 'scale' }, vals),
    h('div', { class: 'section-t' }, 'Gewicht'),
    field({ key: 'w', label: 'Gewicht morgens (kg)', type: 'number', hint: 'Nüchtern, nach dem Toilettengang.' }, vals),
    h('button', { class: 'btn primary block mt', onclick: save }, 'Speichern'),
    h('button', { class: 'btn ghost block mt-s', onclick: () => { s.close(); toast('Später – die Karte bleibt auf „Heute“'); } }, 'Später')));
  function calcText() { const c = calc(); return c ? `≈ ${fmtMax(c, 1)} Stunden Schlaf` : ''; }
  function upd() { const el = s.el.querySelector('#m-calc'); if (el) el.textContent = calcText(); }
  function save() {
    const w = num(vals.w);
    if (w != null && (w < 30 || w > 300)) return toast('Bitte realistisches Gewicht eingeben');
    const patch = {};
    const hrs = num(vals.h) ?? calc();
    if (hrs) patch.sleep = { h: hrs, q: vals.q, bed: vals.bed, wake: vals.wake };
    if (w != null) patch.weight = w;
    if (Object.keys(patch).length) updDay(date, patch);
    haptic('success');
    s.close();
    render();
    if (prefs().routine && date === todayStr() && new Date().getHours() < 12) setTimeout(() => offerRoutine(), 320);
  }
  return s;
}

/** Nach dem Morgen-Check: kurze (8 Min.) oder lange Morgenroutine anbieten */
export async function offerRoutine() {
  const m = await import('./mind.js');
  if (m.morningDone()) return;
  const list = m.morningRoutines();
  if (!list.length) return;
  const s = sheet('Morgenroutine?', () => h('div', null,
    h('p', { class: 'small muted mb' }, 'Ein paar Minuten für einen wachen Rücken und eine aufrechte Haltung. Die iPhone-Stimme führt dich durch.'),
    list.map((r, i) => h('button', { class: 'btn block mb ' + (i === 0 ? 'primary' : ''), onclick: () => { s.close(); m.openRoutine(r.id); } },
      icon('play'), `${r.name} · ${(Math.round(r.min * 2) / 2).toLocaleString('de-DE')} Min.`)),
    h('button', { class: 'btn ghost block', onclick: () => s.close() }, 'Heute nicht')));
}

/** Erinnerungskarte auf „Heute“, solange etwas fehlt */
export function morningReminder(date = todayStr()) {
  const m = morningMissing(date);
  if (!m.sleep && !m.weight) return null;
  if (new Date().getHours() >= 20) return null;
  const what = [m.sleep ? 'Schlaf' : null, m.weight ? 'Gewicht' : null].filter(Boolean).join(' & ');
  return { icon: 'sunrise', title: 'Morgen-Check', sub: `${what} noch eintragen`, onclick: () => openMorning(date) };
}

// Erinnerungen auf „Heute“ als eine Zeile mit Chips. Einstellbar unter Mehr → Erinnerungen.
// Hinweis: Eine Web-App auf dem iPhone kann ohne Server keine Mitteilungen schicken, wenn sie zu ist.
// Deshalb erscheinen Erinnerungen, sobald die App geöffnet wird.
import { h, icon, haptic, toast, seg, field, toggleRow } from '../ui.js';
import { all, day, updDay, setting, setSetting } from '../db.js';
import { todayStr, addDays, daysBetween, timeToMin, weekdayIdx, weekStart, WD_LONG, fmtMax, num } from '../util.js';
import { lifestyle, targets } from '../core/settings.js';
import { supplements, suppAutoDate, waterTotal, openWater } from './lifestyle.js';
import { morningMissing, openMorning } from './morning.js';
import { photoReminder } from './photos.js';
import { leftoverAlerts } from './shopping.js';
import { eveningTarget, eveningMissing, openEvening } from './evening.js';
import { reviewDue, openReview } from './review.js';
import { eveningPrefs } from '../core/activity.js';
import { eveningDone } from '../core/myday.js';
import { render, go } from '../router.js';

const refresh = () => render();
export const remPrefs = () => ({
  morning: true, creatine: true, creatineFrom: '12:00', creatineIds: null,
  drink: true, backup: true, backupDays: 7, light: true, evening: true, photo: true,
  appts: true, leftovers: true, night: true, review: true, ring: true,
  ...setting('reminders', {}),
});
const saveRem = (p) => setSetting('reminders', p);

/** Supplements für die Kreatin-Erinnerung (Standard: alles mit „Kreatin“ im Namen) */
export function creatineSupps(p = remPrefs()) {
  const list = supplements();
  if (Array.isArray(p.creatineIds)) return list.filter((s) => p.creatineIds.includes(s.id));
  return list.filter((s) => /kreatin|creatin/i.test(s.name));
}

/** Alle offenen Erinnerungen jetzt: [{icon, label, warn, onclick}] */
export function reminderList(date = todayStr(), now = new Date()) {
  const p = remPrefs();
  const out = [];
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const l = lifestyle();
  const d = day(date);
  const add = (r) => out.push(r);

  // Morgen-Check: Wiegen / Schlaf (bis 20 Uhr)
  if (p.morning && now.getHours() >= 4 && now.getHours() < 20) {
    const m = morningMissing(date);
    if (m.weight || m.sleep) add({ icon: m.weight ? 'scale' : 'moon', label: m.weight && m.sleep ? 'Wiegen & Schlaf' : m.weight ? 'Wiegen' : 'Schlaf eintragen', onclick: () => openMorning(date) });
  }
  // Kreatin (bis 4 Uhr zählt für gestern)
  if (p.creatine) {
    const target = suppAutoDate();
    const from = timeToMin(p.creatineFrom) ?? 720;
    const due = target !== todayStr() || nowMin >= from;
    const open = creatineSupps(p).filter((s) => !day(target).supps?.[s.id]);
    if (due && open.length) {
      add({ icon: 'pill', label: open.length === 1 ? open[0].name : `${open.length} Supplements`, sub: target !== todayStr() ? 'gestern' : null, onclick: () => {
        updDay(target, { supps: { ...(day(target).supps || {}), ...Object.fromEntries(open.map((s) => [s.id, true])) } });
        haptic('success'); toast(`${open.map((s) => s.name).join(', ')} abgehakt${target !== todayStr() ? ' (für gestern)' : ''}`); refresh();
      } });
    }
  }
  // Trinken: hinter dem Plan (anteilig zwischen Aufstehen und Schlafenszeit)
  if (p.drink) {
    const wake = timeToMin(l.wake) ?? 390;
    let bed = timeToMin(l.bedtime) ?? 1350; if (bed < wake) bed += 1440;
    const t = targets().water;
    const frac = Math.min(1, Math.max(0, (nowMin - wake) / (bed - wake)));
    const expected = t * frac;
    const have = waterTotal(date);
    if (nowMin >= wake + 120 && nowMin < bed && have < expected - 400) add({ icon: 'drop', label: `Trinken · ${fmtMax((expected - have) / 1000, 1)} l zurück`, onclick: () => openWater(date) });
  }
  // Abend-Check (ab 22 Uhr): Social Media & „Heute gezockt?“
  if (p.night) {
    const ev = eveningTarget(now);
    if (ev) { const m = eveningMissing(ev); if (m.social || m.gamed || m.read || m.mood) add({ icon: 'phone', label: 'Abend-Check', onclick: () => openEvening(ev) }); }
  }
  // Wochenrückblick (So ab 12 Uhr, Mo bis 12 Uhr)
  if (p.review && reviewDue(now)) add({ icon: 'chart', label: 'Wochenrückblick', onclick: () => openReview() });
  // Foto-Tag
  if (p.photo) { const pr = photoReminder(date); if (pr) add({ icon: 'camera', label: 'Foto-Tag', onclick: pr.onclick }); }
  // Wöchentliche Termine
  if (p.appts) {
    const wd = weekdayIdx(date);
    for (const a of all('appts').filter((a) => a.wd === wd && a.done !== date)) {
      const isReview = /wochenrückblick/i.test(a.title);
      if (isReview && out.some((x) => x.label === 'Wochenrückblick')) continue;
      // Rückblick schon gelesen und heute gesichert → Termin ist erledigt
      if (isReview && setting('reviewSeen', null) === weekStart(date) && setting('lastBackup', null) && todayStr(new Date(setting('lastBackup'))) === date) continue;
      add({ icon: 'cal', label: a.title + (a.time ? ` · ${a.time}` : ''), onclick: () => (isReview ? openReview(0) : go('mehr/umsetzung')) });
    }
  }
  // Abendroutine
  const ev = timeToMin(l.eveningReminder);
  if (p.evening && ev != null && nowMin >= ev && !eveningDone(date)) add({ icon: 'moon', label: 'Abendroutine', onclick: () => go('mein-tag') });
  // Morgenlicht
  if (p.light && now.getHours() >= 6 && now.getHours() < 12 && !d.light) add({ icon: 'sun', label: 'Morgenlicht', onclick: () => { updDay(date, { light: true }); haptic('success'); toast('Morgenlicht abgehakt'); refresh(); } });
  // Reste (Warnung)
  if (p.leftovers) for (const a of leftoverAlerts()) add({ icon: 'alert', label: a.title, warn: true, onclick: () => go('mehr/einkauf') });
  // Backup (Warnung)
  if (p.backup) {
    const last = setting('lastBackup', null);
    const hasData = all('log').length + all('workouts').length > 5;
    const every = p.backupDays || 7;
    if (hasData && (!last || daysBetween(last.slice(0, 10), date) >= every)) {
      add({ icon: 'cloud', label: last ? `Backup · vor ${daysBetween(last.slice(0, 10), date)} Tagen` : 'Erstes Backup', warn: true, onclick: () => go('mehr/backup') });
    }
  }
  // Warnungen zuerst
  return [...out.filter((r) => r.warn), ...out.filter((r) => !r.warn)];
}

/** Eine Zeile mit Chips (wischbar) */
export function reminderRow(date = todayStr()) {
  const list = reminderList(date);
  if (!list.length) return null;
  return h('div', { class: 'rem-row', role: 'list' }, list.map((r) => h('button', {
    class: 'rem-chip' + (r.warn ? ' warn' : ''), role: 'listitem', onclick: () => { haptic(); r.onclick(); },
  }, icon(r.icon), h('span', null, r.label), r.sub ? h('small', null, r.sub) : null)));
}

/* =================== Mehr → Erinnerungen =================== */
export function remindersView() {
  const p = remPrefs();
  const set = (patch) => { saveRem({ ...p, ...patch }); refresh(); };
  const supps = supplements();
  const cIds = creatineSupps(p).map((s) => s.id);
  const vals = { creatineFrom: p.creatineFrom };
  return {
    title: 'Erinnerungen', back: 'mehr',
    node: h('div', null,
      h('div', { class: 'card' },
        h('div', { class: 'row', style: { alignItems: 'flex-start' } }, h('span', { class: 'muted', style: { marginTop: '2px' } }, icon('info')),
          h('p', { class: 'small', style: { color: '#c7c7cc', lineHeight: 1.5 } }, 'Erinnerungen erscheinen oben auf „Heute“, sobald du die App öffnest. Echte Mitteilungen bei geschlossener App gehen bei einer Web-App auf dem iPhone nur mit einem Server – den gibt es hier bewusst nicht, damit deine Daten auf dem Gerät bleiben.'))),
      h('div', { class: 'section-t' }, 'Körper'),
      h('div', { class: 'card' },
        toggleRow('Wiegen & Schlaf (Morgen-Check)', p.morning, (on) => set({ morning: on }), 'Bis 20 Uhr, solange Gewicht oder Schlaf fehlen'),
        toggleRow('Trinken', p.drink, (on) => set({ drink: on }), 'Wenn du mehr als 0,4 l hinter deinem Tagesplan liegst'),
        toggleRow('Morgenlicht', p.light, (on) => set({ light: on }), '6–12 Uhr · Antippen hakt es ab'),
        toggleRow('Oranger Punkt am Ring', p.ring, (on) => set({ ring: on }), 'Sobald in „Mein Tag“ etwas dran ist'),
        toggleRow('Abendroutine', p.evening, (on) => set({ evening: on }), `Ab ${lifestyle().eveningReminder} Uhr (änderbar unter Schlaf & Alltag)`)),
      h('div', { class: 'section-t' }, 'Kreatin & Supplements'),
      h('div', { class: 'card' },
        toggleRow('Erinnerung', p.creatine, (on) => set({ creatine: on }), 'Antippen auf „Heute“ hakt direkt ab. Bis 4 Uhr zählt es für gestern.'),
        p.creatine ? h('div', null,
          h('label', { class: 'field mt-s' }, h('span', null, 'Ab Uhrzeit'), h('input', { type: 'time', value: vals.creatineFrom, onchange: (e) => e.target.value && set({ creatineFrom: e.target.value }) })),
          supps.length ? h('div', { class: 'field' }, h('span', null, 'Welche?'),
            h('div', { class: 'chips', style: { flexWrap: 'wrap' } }, supps.map((s) => h('button', { class: 'chip' + (cIds.includes(s.id) ? ' on' : ''), onclick: () => {
              haptic(); set({ creatineIds: cIds.includes(s.id) ? cIds.filter((x) => x !== s.id) : [...cIds, s.id] });
            } }, s.name)))) : h('div', { class: 'small muted' }, 'Lege zuerst unter Mehr → Supplements dein Kreatin an.')) : null),
      h('div', { class: 'section-t' }, 'Woche & Abend'),
      h('div', { class: 'card' },
        toggleRow('Wochenrückblick', p.review, (on) => set({ review: on }), 'Sonntags ab 12 Uhr (bis Montagmittag)'),
        toggleRow('Abend-Check', p.night, (on) => set({ night: on }), `Social Media, Lesen, Stimmung, „Heute gezockt?“ ab ${eveningPrefs().from} Uhr`),
        toggleRow('Foto-Tag', p.photo, (on) => set({ photo: on }), 'An deinem Foto-Tag (unter Fortschrittsfotos)'),
        toggleRow('Wöchentliche Termine', p.appts, (on) => set({ appts: on }), 'Aus Checkliste & Termine'),
        toggleRow('Reste im Kühlschrank', p.leftovers, (on) => set({ leftovers: on }))),
      h('div', { class: 'section-t' }, 'Backup'),
      h('div', { class: 'card' },
        toggleRow('Backup-Erinnerung', p.backup, (on) => set({ backup: on }), 'Gelb auf „Heute“, wenn das letzte Backup zu alt ist'),
        p.backup ? h('div', { class: 'mt-s' }, seg([{ value: 3, label: 'alle 3 Tage' }, { value: 7, label: 'wöchentlich' }, { value: 14, label: 'alle 2 Wochen' }], p.backupDays, (v) => set({ backupDays: v }))) : null)),
  };
}
export { field, num, addDays, WD_LONG };

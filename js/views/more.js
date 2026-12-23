// Tab „Mehr“: Profil & Ziele, Umsetzung, Wissen, Backup, Analyse-Export.
import { h, icon, sheet, toast, haptic, formSheet, field, confirmSheet, checkRow, chips, empty, li, seg, toggleRow } from '../ui.js';
import { all, put, del, setting, setSetting, exportData, importData, requestPersist, day } from '../db.js';
import { fmt, fmtMax, num, todayStr, addDays, lastNDates, WD, WD_LONG, fmtDate, uid, avg, weekDates, relDay } from '../util.js';
import { reminderList } from './reminders.js';
import { profile, saveProfile, targets, saveTargets, meals, saveMeals, mealTarget, bmr, pal, suggestTargets, GOALS, ACTIVITY, MEAL_COLORS, latestWeight, lifestyle, fiberTarget } from '../core/settings.js';
import { dayTotals, totals, mealEntries, MICROS, microNeed, weekStats, FREQ } from '../core/nutrition.js';
import { workouts, exById, isWork, weeklyVolume, deloadActive, deloadSignals, exHistory, setText, rirText } from '../core/training.js';
import { activeProgram, planState, programName, progOf, isRun } from '../core/programs.js';
import { runText, runFitness, paceText } from '../core/runs.js';
import { weekTitle } from './programs.js';
import { isPlanFile, openImport } from './planfile.js';
import { stepsOf, socialMin } from '../core/activity.js';
import { habitIndex } from '../core/habits.js';
import { offAt } from '../core/offtime.js';
import { planStats } from '../core/myday.js';
import { MUSCLES } from '../data/exercises.js';
import { weightTrend, periodStats, tips, weekRange, weightWeekCompare } from '../core/insights.js';
import { caffeineSummary, supplements, suppDoseText } from './lifestyle.js';
import { MARKERS } from './health.js';
import { INFO } from '../data/info.js';
import { render, go } from '../router.js';
import { prefs as morningPrefs, savePrefs, openMorning } from './morning.js';

const refresh = () => render();

export function moreView() {
  const sec = (items, t) => h('div', null, t ? h('div', { class: 'section-t' }, t) : null, h('div', { class: 'list' }, items.filter(Boolean)));
  const lastB = setting('lastBackup', null);
  const p = profile();
  const name = (p.name || '').trim();
  const val = (t) => h('span', { class: 'li-v' }, t);
  const mp = morningPrefs();
  const rem = (() => { try { return reminderCount(); } catch { return 0; } })();
  return {
    title: 'Mehr', modal: true,
    node: h('div', null,
      h('button', { class: 'card tap row', style: { display: 'flex', gap: '14px', padding: '12px 16px' }, onclick: () => go('mehr/profil') },
        h('span', { class: 'avatar', style: { width: '58px', height: '58px', fontSize: '24px' } }, name ? name[0].toUpperCase() : icon('user')),
        h('div', { class: 'grow' }, h('div', { style: { fontSize: '20px', fontWeight: 600 } }, name || 'Profil'), h('div', { class: 'small muted' }, 'Profil, Ziele & Körperdaten')),
        h('span', { class: 'chev' }, icon('chev'))),
      sec([
        li({ icon: 'sunrise', color: '#FF9F0A', title: 'Morgen-Check', right: val(mp.popup ? 'Ein' : 'Aus'), onclick: morningSettings }),
        li({ icon: 'bell', color: '#FF453A', title: 'Erinnerungen', right: rem ? val(String(rem)) : null, onclick: () => go('mehr/erinnerungen') }),
        li({ icon: 'pill', color: '#30D158', title: 'Supplements', onclick: () => go('mehr/supplements') }),
        li({ icon: 'moon', color: '#5E5CE6', title: 'Schlaf & Alltag', onclick: () => go('mehr/schlaf') }),
        li({ icon: 'coffee', color: '#AC8E68', title: 'Koffein', onclick: () => go('mehr/koffein') }),
        li({ icon: 'leaf', color: '#00A99F', title: 'Meditation & Dehnen', onclick: () => go('mehr/achtsamkeit') }),
      ], 'Alltag'),
      sec([
        li({ icon: 'camera', color: '#0A84FF', title: 'Fortschrittsfotos', onclick: () => go('mehr/fotos') }),
        li({ icon: 'ruler', color: '#8E8E93', title: 'Körpermaße', onclick: () => go('mehr/masse') }),
        li({ icon: 'blood', color: '#FF375F', title: 'Blutwerte', onclick: () => go('mehr/blut') }),
      ], 'Körper'),
      sec([
        li({ icon: 'dumbbell', color: '#30D158', title: 'Trainingspläne', onclick: () => go('training/plaene') }),
        li({ icon: 'book', color: '#30D158', title: 'Übungen', onclick: () => go('training/uebungen') }),
        li({ icon: 'cart', color: '#FF9F0A', title: 'Einkauf & Meal Prep', onclick: () => go('mehr/einkauf') }),
      ], 'Training & Essen'),
      sec([
        li({ icon: 'list', color: '#5E5CE6', title: 'Checkliste & Termine', right: val(`${todoProgress()} %`), onclick: () => go('mehr/umsetzung') }),
        li({ icon: 'info', color: '#AC8E68', title: 'Wissen', onclick: () => go('mehr/wissen') }),
        li({ icon: 'layers', color: '#8E8E93', title: 'Sonstiges', sub: 'Social Media, Lesen, Zocken, Stimmung', onclick: () => go('mehr/sonstiges') }),
      ], 'Wissen & Sonstiges'),
      sec([
        li({ icon: 'cloud', color: '#0A84FF', title: 'Backup & iCloud', right: val(lastB ? relDay(lastB.slice(0, 10)) : 'nie'), onclick: () => go('mehr/backup') }),
        li({ icon: 'share', color: '#BF5AF2', title: 'Für Analyse exportieren', onclick: () => go('mehr/analyse') }),
        li({ icon: 'lock', color: '#8E8E93', title: 'Datenschutz & App', right: val(window.APP_VERSION || ''), onclick: () => go('mehr/info') }),
      ], 'Daten')),
  };
}
function reminderCount() {
  return reminderList(todayStr()).length;
}

function morningSub() {
  const p = morningPrefs();
  return `Popup ${p.popup ? 'an' : 'aus'} · Vers ${p.verse ? 'an' : 'aus'}`;
}
function morningSettings() {
  const s = sheet('Morgen-Check & Bibelvers', () => {
    const p = morningPrefs();
    return h('div', null,
      h('p', { class: 'small muted mb' }, 'Beim ersten Öffnen vor 11 Uhr fragt die App nach Schlaf und Gewicht und zeigt den Vers des Tages. Überspringen geht immer – dann bleibt eine Karte auf „Heute“.'),
      toggleRow('Morgen-Popup anzeigen', p.popup, (on) => { savePrefs({ ...p, popup: on }); s.refresh(); refresh(); }),
      toggleRow('Bibelvers des Tages anzeigen', p.verse, (on) => { savePrefs({ ...p, verse: on }); s.refresh(); refresh(); }, 'Lutherbibel 1912 (gemeinfrei), offline – wird nicht vorgelesen'),
      toggleRow('Danach Morgenroutine anbieten', p.routine, (on) => { savePrefs({ ...p, routine: on }); s.refresh(); }, 'Kurz (8 Min.) oder lang (17,5 Min.), Fokus Haltung'),
      h('button', { class: 'btn block mt', onclick: () => { s.close(); openMorning(); } }, 'Morgen-Check jetzt öffnen'));
  });
}

/* =================== Profil & Ziele =================== */
export function profileView() {
  const p = profile();
  const t = targets();
  const pv = { ...p, weight: p.weight ?? '', age: p.age ?? '', height: p.height ?? '', bf: p.bf ?? '', name: p.name ?? '' };
  const tv = { kcal: t.kcal, p: t.p, c: t.c, f: t.f, fib: t.fib, water: t.water };
  const plantGoal = { v: setting('plantGoal', 30) };
  const saveP = () => {
    saveProfile({ ...p, name: pv.name.trim() || null, sex: pv.sex, age: num(pv.age), height: num(pv.height), weight: num(pv.weight), bf: num(pv.bf), days: num(pv.days) ?? p.days, activity: pv.activity, goal: pv.goal });
  };
  const sug = suggestTargets();
  const macroKcal = (num(tv.p) || 0) * 4 + (num(tv.c) || 0) * 4 + (num(tv.f) || 0) * 9;
  return {
    title: 'Profil & Ziele', back: 'mehr',
    node: h('div', null,
      h('div', { class: 'card' }, h('h3', { class: 'h3 mb' }, 'Profil'),
        field({ key: 'name', label: 'Vorname (optional)' }, pv),
        h('div', { class: 'field' }, h('span', null, 'Geschlecht (für Grundumsatz & Bedarfswerte)'), seg([{ value: 'm', label: 'Männlich' }, { value: 'f', label: 'Weiblich' }], pv.sex, (v) => { pv.sex = v; saveP(); refresh(); })),
        h('div', { class: 'grid2' },
          field({ key: 'age', label: 'Alter', type: 'number', int: true }, pv),
          field({ key: 'height', label: 'Größe (cm)', type: 'number' }, pv),
          field({ key: 'weight', label: 'Gewicht (kg)', type: 'number', hint: latestWeight() && p.weight !== latestWeight() ? `Letzter Eintrag: ${fmtMax(latestWeight(), 1)} kg` : null }, pv),
          field({ key: 'bf', label: 'Körperfett % (optional)', type: 'number' }, pv),
          field({ key: 'days', label: 'Trainingstage/Woche', type: 'number', int: true }, pv)),
        field({ key: 'activity', label: 'Alltag', type: 'select', options: Object.entries(ACTIVITY).map(([value, a]) => ({ value, label: a.label })) }, pv),
        field({ key: 'goal', label: 'Ziel', type: 'select', options: Object.entries(GOALS).map(([value, g]) => ({ value, label: g.label })) }, pv),
        h('button', { class: 'btn primary block', onclick: () => { saveP(); haptic('success'); toast('Profil gespeichert'); refresh(); } }, 'Profil speichern & berechnen')),
      h('div', { class: 'card accent' }, h('h3', { class: 'h3 mb' }, 'Berechnung'),
        sug ? h('div', null,
          kvRow('Grundumsatz (Mifflin-St Jeor)', fmt(sug.bmr) + ' kcal'),
          kvRow('Aktivitätsfaktor', fmtMax(pal(), 2).replace('.', ',')),
          kvRow('Gesamtumsatz', fmt(sug.tdee) + ' kcal'),
          kvRow('Vorschlag für dein Ziel', `${fmt(sug.kcal)} kcal`),
          kvRow('Makros', `${sug.p} g E · ${sug.c} g K · ${sug.f} g F`),
          h('div', { class: 'xs muted mt-s mb' }, 'Eiweiß ca. 2 g/kg, Fett ca. 0,9 g/kg, Rest Kohlenhydrate. Ein Startwert – der Gewichtstrend zeigt nach 2–3 Wochen, ob er passt.'),
          h('button', { class: 'btn sm', onclick: () => { saveTargets({ ...t, kcal: sug.kcal, p: sug.p, c: sug.c, f: sug.f, set: true }); haptic('success'); toast('Ziele übernommen'); refresh(); } }, 'Vorschlag übernehmen'))
          : h('div', { class: 'small muted' }, 'Alter, Größe und Gewicht eintragen, dann rechnet die App Grundumsatz und Kalorienvorschlag aus.')),
      h('div', { class: 'card' }, h('h3', { class: 'h3 mb' }, 'Tagesziele'),
        h('div', { class: 'grid2' },
          field({ key: 'kcal', label: 'Kalorien', type: 'number', int: true }, tv),
          field({ key: 'p', label: 'Eiweiß (g)', type: 'number', int: true }, tv),
          field({ key: 'c', label: 'Kohlenhydrate (g)', type: 'number', int: true }, tv),
          field({ key: 'f', label: 'Fett (g)', type: 'number', int: true }, tv),
          field({ key: 'fib', label: 'Ballaststoffe (g)', type: 'number', int: true, hint: 'Empfehlung 35–45 g' }, tv),
          field({ key: 'water', label: 'Wasser (ml)', type: 'number', int: true, hint: 'z. B. 2500–3500' }, tv)),
        h('div', { class: 'xs muted mb' }, `Makros ergeben ${fmt(macroKcal)} kcal.`),
        h('button', { class: 'btn primary block', onclick: () => {
          saveTargets({ kcal: num(tv.kcal) || t.kcal, p: num(tv.p) ?? t.p, c: num(tv.c) ?? t.c, f: num(tv.f) ?? t.f, fib: num(tv.fib) ?? t.fib, water: num(tv.water) ?? t.water, set: true });
          haptic('success'); toast('Ziele gespeichert'); refresh();
        } }, 'Ziele speichern')),
      mealsCard(),
      h('div', { class: 'card' }, h('h3', { class: 'h3 mb' }, 'Weitere Ziele'),
        field({ key: 'v', label: 'Pflanzensorten pro Woche', type: 'number', int: true }, plantGoal),
        h('button', { class: 'btn sm', onclick: () => { setSetting('plantGoal', num(plantGoal.v) || 30); toast('Gespeichert'); } }, 'Speichern'))),
  };
}
function kvRow(l, v) { return h('div', { class: 'kv' }, h('span', { class: 'muted' }, l), h('span', { class: 'v' }, v)); }

function mealsCard() {
  const ms = meals();
  const shareSum = ms.reduce((s, m) => s + (Number(m.share) || 0), 0);
  return h('div', { class: 'card' },
    h('div', { class: 'card-h' }, h('h3', null, 'Mahlzeiten'), h('span', { class: 'badge ' + (shareSum === 100 ? 'g' : 'y') }, `${shareSum} %`)),
    h('div', { class: 'xs muted mb' }, 'Anteil = Teil der Tagesziele für diese Mahlzeit. Optional eigene Makroziele pro Mahlzeit.'),
    ms.map((m, i) => {
      const tg = mealTarget(m);
      return h('div', { class: 'li', style: { padding: '10px 0' } },
        h('span', { class: 'dot', style: { background: m.color, width: '14px', height: '14px' } }),
        h('button', { class: 'grow', style: { textAlign: 'left' }, onclick: () => editMeal(m) },
          h('div', { class: 't' }, m.name), h('div', { class: 's' }, `${m.time} · ${m.share} % · ${fmt(tg.kcal)} kcal · E ${tg.p} / K ${tg.c} / F ${tg.f}`)),
        i > 0 ? h('button', { class: 'icon-btn', onclick: () => { ms.splice(i - 1, 0, ms.splice(i, 1)[0]); saveMeals(ms); refresh(); } }, icon('up')) : null);
    }),
    h('button', { class: 'btn sm mt', onclick: () => editMeal(null) }, icon('plus'), 'Mahlzeit'));
}
function editMeal(m) {
  const ms = meals();
  const x = m || { id: 'm' + uid(), name: '', time: '12:00', share: 10, color: MEAL_COLORS[ms.length % MEAL_COLORS.length] };
  let fs;
  fs = formSheet(m ? 'Mahlzeit bearbeiten' : 'Neue Mahlzeit', [
    { key: 'name', label: 'Name', value: x.name },
    { key: 'time', label: 'Uhrzeit', type: 'time', value: x.time },
    { key: 'share', label: 'Anteil am Tag (%)', type: 'number', int: true, value: x.share },
    { key: 'color', label: 'Farbe', type: 'select', value: x.color, options: MEAL_COLORS.map((c, i) => ({ value: c, label: ['Orange', 'Blau', 'Violett', 'Koralle', 'Pink', 'Mint', 'Gelb', 'Himmelblau', 'Lavendel', 'Rosa'][i] })) },
    { key: 'kcal', label: 'Eigenes kcal-Ziel (optional)', type: 'number', int: true, value: x.kcal ?? '' },
    { key: 'p', label: 'Eigenes Eiweiß-Ziel g (optional)', type: 'number', int: true, value: x.p ?? '' },
    { key: 'c', label: 'Eigenes KH-Ziel g (optional)', type: 'number', int: true, value: x.c ?? '' },
    { key: 'f', label: 'Eigenes Fett-Ziel g (optional)', type: 'number', int: true, value: x.f ?? '' },
  ], (v) => {
    if (!v.name.trim()) return false;
    const nm = { ...x, name: v.name.trim(), time: v.time, share: num(v.share) || 0, color: v.color, kcal: num(v.kcal) ?? undefined, p: num(v.p) ?? undefined, c: num(v.c) ?? undefined, f: num(v.f) ?? undefined };
    for (const k of ['kcal', 'p', 'c', 'f']) if (nm[k] === undefined) delete nm[k];
    const i = ms.findIndex((y) => y.id === nm.id);
    if (i >= 0) ms[i] = nm; else ms.push(nm);
    saveMeals(ms); refresh();
  }, {
    extra: m && ms.length > 1 ? () => h('button', { class: 'btn danger block', onclick: async () => {
      if (await confirmSheet(`„${m.name}“ entfernen? Einträge dieser Mahlzeit bleiben gespeichert, werden aber nicht mehr angezeigt.`, { ok: 'Entfernen', danger: true })) { saveMeals(ms.filter((y) => y.id !== m.id)); fs.close(); refresh(); }
    } }, 'Mahlzeit entfernen') : null,
  });
}

/* =================== Umsetzung =================== */
function todoProgress() {
  const t = all('todos');
  return t.length ? Math.round((t.filter((x) => x.done).length / t.length) * 100) : 0;
}
export function implementView() {
  const todos = all('todos').sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const appts = all('appts').sort((a, b) => a.wd - b.wd || (a.time || '').localeCompare(b.time || ''));
  const pct = todoProgress();
  const today = todayStr();
  return {
    title: 'Umsetzung', back: 'mehr',
    node: h('div', null,
      h('div', { class: 'card accent' },
        h('div', { class: 'row between mb' }, h('div', { class: 'bold' }, 'Fortschritt'), h('div', { class: 'big' }, pct + ' %')),
        h('div', { class: 'bar' }, h('i', { style: { width: pct + '%', background: 'var(--accent)' } }))),
      h('div', { class: 'card' },
        todos.length ? todos.map((t) => h('div', { class: 'row' },
          h('div', { class: 'grow' }, checkRow(t.title, !!t.done, (on) => { put('todos', { ...t, done: on }); if (on) haptic('success'); refresh(); })),
          h('button', { class: 'icon-btn', style: { width: '34px', height: '34px', background: 'transparent' }, onclick: () => { del('todos', t.id); refresh(); } }, icon('x')))) : h('div', { class: 'small muted' }, 'Keine Punkte.'),
        h('button', { class: 'btn sm mt', onclick: () => formSheet('Neuer Punkt', [{ key: 't', label: 'Was willst du umsetzen?' }], (v) => { if (v.t.trim()) put('todos', { title: v.t.trim(), done: false, order: todos.length }); refresh(); }) }, icon('plus'), 'Punkt')),
      h('div', { class: 'section-t' }, 'Wöchentliche Termine'),
      h('p', { class: 'small muted mb' }, 'Erscheinen am jeweiligen Tag als Erinnerung auf „Heute“.'),
      appts.length ? h('div', { class: 'list' }, appts.map((a) => h('div', { class: 'li' },
        h('div', { class: 'ico' }, WD[a.wd]),
        h('button', { class: 'grow', style: { textAlign: 'left' }, onclick: () => editAppt(a) }, h('div', { class: 't' }, a.title), h('div', { class: 's' }, `${WD_LONG[a.wd]}${a.time ? ', ' + a.time + ' Uhr' : ''}`)),
        a.wd === (new Date().getDay() + 6) % 7 ? h('button', { class: 'btn xs', onclick: () => { put('appts', { ...a, done: a.done === today ? null : today }); refresh(); } }, a.done === today ? 'erledigt' : 'Erledigt') : null))) : empty('cal', 'Keine Termine.'),
      h('button', { class: 'btn block', onclick: () => editAppt(null) }, icon('plus'), 'Termin')),
  };
}
function editAppt(a) {
  const x = a || { title: '', wd: 6, time: '10:00' };
  let fs;
  fs = formSheet(a ? 'Termin bearbeiten' : 'Neuer Termin', [
    { key: 'title', label: 'Titel', value: x.title, placeholder: 'z. B. Wiegen & Maße' },
    { key: 'wd', label: 'Wochentag', type: 'select', value: String(x.wd), options: WD_LONG.map((l, i) => ({ value: String(i), label: l })) },
    { key: 'time', label: 'Uhrzeit', type: 'time', value: x.time },
  ], (v) => { if (!v.title.trim()) return false; put('appts', { ...x, title: v.title.trim(), wd: Number(v.wd), time: v.time }); refresh(); },
  { extra: a ? () => h('button', { class: 'btn danger block', onclick: () => { del('appts', a.id); fs.close(); refresh(); } }, 'Löschen') : null });
}

/* =================== Wissen =================== */
let infoCat = 'Alle';
export function knowledgeView() {
  const cats = ['Alle', ...new Set(INFO.map((i) => i.cat))];
  return {
    title: 'Wissen', back: 'mehr',
    node: h('div', null,
      h('div', { class: 'mb' }, chips(cats.map((c) => ({ value: c, label: c })), infoCat, (v) => { infoCat = v; refresh(); })),
      INFO.filter((i) => infoCat === 'Alle' || i.cat === infoCat).map((i) => h('div', { class: 'card info-card' },
        h('div', { class: 'xs acc bold' }, i.cat.toUpperCase()), h('div', { class: 'bold mt-s' }, i.title), h('p', null, i.text))),
      h('p', { class: 'xs muted center mt' }, 'Kurzfassungen des aktuellen Wissensstands (u. a. DGE, ISSN, Studien zu Hypertrophie und Schlaf). Kein Ersatz für ärztlichen Rat.')),
  };
}

/* =================== Backup =================== */
let backupPhotos = false;
export function backupView() {
  const last = setting('lastBackup', null);
  const photoCount = all('photos').length;
  const photoMB = all('photos').reduce((a, p) => a + (p.size || 0), 0) / 1048576;
  const persisted = setting('persisted', null);
  return {
    title: 'Backup & Sync', back: 'mehr',
    node: h('div', null,
      h('div', { class: 'card accent' },
        h('div', { class: 'bold mb row', style: { gap: '8px' } }, icon('lock'), 'Deine Daten bleiben auf diesem Gerät'),
        h('p', { class: 'small', style: { color: '#c7c7cc' } }, 'Es gibt keinen Server. Ein Backup ist eine Datei, die du selbst in iCloud Drive speicherst. Mit derselben Datei kannst du iPhone und iPad abgleichen.'),
        h('div', { class: 'xs muted mt-s' }, `Dauerhafter Speicher: ${persisted ? 'aktiv' : 'nicht bestätigt – regelmäßige Backups sind wichtig'}`)),
      h('div', { class: 'card' },
        h('div', { class: 'card-h' }, h('h3', null, 'Backup erstellen'), last ? h('span', { class: 'xs muted' }, 'zuletzt ' + fmtDate(last.slice(0, 10))) : null),
        h('p', { class: 'small muted mb' }, 'Tippe auf „Sichern“ und wähle im Teilen-Menü „In Dateien sichern“ → iCloud Drive (z. B. Ordner „Gym“). Wie oft die App erinnert, stellst du unter Mehr → Erinnerungen ein.'),
        photoCount ? toggleRow(`Fortschrittsfotos mitsichern (${photoCount} Fotos, ca. ${fmtMax(photoMB * 1.37, 1)} MB)`, backupPhotos, (on) => { backupPhotos = on; refresh(); },
          'Macht die Datei deutlich größer. Tipp: nur ab und zu mit Fotos sichern.') : null,
        h('button', { class: 'btn primary block mt-s', onclick: doExport }, icon('share'), backupPhotos && photoCount ? 'Sichern (mit Fotos)' : 'Sichern')),
      h('div', { class: 'card' },
        h('h3', { class: 'h3 mb' }, 'Wiederherstellen / Abgleichen'),
        h('p', { class: 'small muted mb' }, '„Zusammenführen“ übernimmt neuere Einträge und behält alles andere – ideal für iPhone ↔ iPad. „Ersetzen“ stellt exakt den Stand der Datei her.'),
        h('label', { class: 'btn block', style: { position: 'relative' } }, icon('cloud'), 'Backup-Datei wählen',
          h('input', { type: 'file', accept: 'application/json,.json', style: { position: 'absolute', inset: 0, opacity: 0 }, onchange: (e) => doImport(e.target.files[0]) }))),
      h('div', { class: 'card' }, h('h3', { class: 'h3 mb' }, 'So geht der Abgleich iPhone ↔ iPad'),
        h('ol', { class: 'small', style: { paddingLeft: '18px', color: '#c7c7cc', lineHeight: 1.6, margin: 0 } },
          h('li', null, 'Auf dem iPhone: „Sichern“ → in iCloud Drive speichern.'),
          h('li', null, 'Auf dem iPad: Backup & Sync → Datei wählen → „Zusammenführen“.'),
          h('li', null, 'Umgekehrt genauso. Gelöschte Einträge werden mit übertragen.')))),
  };
}
async function doExport() {
  const withPhotos = backupPhotos && all('photos').length > 0;
  if (withPhotos) toast('Fotos werden eingepackt …', 4000);
  const data = await exportData({ photos: withPhotos });
  const name = `gym-backup-${todayStr()}${withPhotos ? '-fotos' : ''}.json`;
  const json = JSON.stringify(data);
  const file = new File([json], name, { type: 'application/json' });
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: 'Gym Backup' });
    } else {
      const a = h('a', { href: URL.createObjectURL(file), download: name });
      document.body.append(a); a.click(); a.remove();
    }
    setSetting('lastBackup', new Date().toISOString());
    haptic('success'); toast('Backup erstellt'); refresh();
  } catch (e) {
    if (e?.name !== 'AbortError') toast('Backup fehlgeschlagen: ' + e.message);
  }
}
async function doImport(file) {
  if (!file) return;
  try {
    const json = JSON.parse(await file.text());
    if (isPlanFile(json)) return void openImport(json);
    if (json.app !== 'gym-app') throw new Error('Das ist keine Gym-Backup-Datei');
    const n = Object.values(json.data || {}).reduce((s, a) => s + (a?.length || 0), 0);
    const s = sheet('Backup einspielen', () => h('div', null,
      h('p', { class: 'small muted mb' }, `Datei vom ${fmtDate(json.exported.slice(0, 10), { day: 'numeric', month: 'long', year: 'numeric' })} mit ${fmt(n)} Einträgen${json.photos?.length ? ` und ${json.photos.length} Fotos` : ''}.`),
      h('button', { class: 'btn primary block mb', onclick: async () => { await importData(json, 'merge'); s.close(); done(); } }, 'Zusammenführen (empfohlen)'),
      h('button', { class: 'btn danger block', onclick: async () => {
        if (await confirmSheet('Alle Daten auf diesem Gerät werden durch die Datei ersetzt.', { ok: 'Ersetzen', danger: true })) { await importData(json, 'replace'); s.close(); done(); }
      } }, 'Alles ersetzen')));
  } catch (e) { toast(e.message || 'Datei konnte nicht gelesen werden', 3000); }
  function done() { haptic('success'); toast('Daten übernommen'); refresh(); }
}

/* =================== Analyse-Export =================== */
let anaDays = 'w1';
const ANA = {
  w0: { label: 'Diese Woche', dates: () => weekRange(0) },
  w1: { label: 'Letzte Woche', dates: () => weekRange(-1) },
  w2: { label: '2 Wochen', dates: () => [...weekRange(-1), ...weekRange(0)] },
  w4: { label: '4 Wochen', dates: () => [...weekRange(-3), ...weekRange(-2), ...weekRange(-1), ...weekRange(0)] },
};
export function analysisView() {
  if (!ANA[anaDays]) anaDays = 'w1';
  const text = buildAnalysis(ANA[anaDays].dates());
  return {
    title: 'Für Analyse', back: 'mehr',
    node: h('div', null,
      h('p', { class: 'small muted mb' }, 'Eine lesbare Zusammenfassung deiner Daten. Kopieren und bei Claude einfügen, wenn du eine Auswertung möchtest. Es wird nichts automatisch gesendet.'),
      h('div', { class: 'mb' }, seg(Object.entries(ANA).map(([value, a]) => ({ value, label: a.label })), anaDays, (v) => { anaDays = v; refresh(); })),
      h('div', { class: 'xs muted mb' }, 'Wochen laufen immer von Montag bis Sonntag.'),
      h('div', { class: 'grid2 mb' },
        h('button', { class: 'btn primary', onclick: async () => {
          try { await navigator.clipboard.writeText(text); haptic('success'); toast('Kopiert – jetzt bei Claude einfügen'); } catch { toast('Kopieren nicht möglich – bitte „Teilen“ nutzen'); }
        } }, icon('copy'), 'Kopieren'),
        h('button', { class: 'btn', onclick: async () => { try { await navigator.share({ text, title: 'Gym Auswertung' }); } catch { /* abgebrochen */ } } }, icon('share'), 'Teilen')),
      h('textarea', { readonly: true, style: { minHeight: '420px', fontSize: '12.5px', fontFamily: 'ui-monospace, Menlo, monospace', lineHeight: 1.45 } }, text)),
  };
}

export function buildAnalysis(range = weekRange(-1)) {
  const dates = Array.isArray(range) ? range : lastNDates(range);
  const n = dates.length;
  const end = dates[n - 1];
  const p = profile(), t = targets(), l = lifestyle();
  const s = periodStats(dates);
  const L = [];
  const f1 = (v, d = 1) => (v == null ? '–' : fmtMax(v, d));
  L.push(`# Gym-App Auswertung: ${fmtDate(dates[0], { day: 'numeric', month: 'short', year: 'numeric' })} bis ${fmtDate(end, { day: 'numeric', month: 'short', year: 'numeric' })} (${n} Tage)`);
  L.push('');
  L.push('## Profil & Ziele');
  L.push(`${p.sex === 'f' ? 'weiblich' : 'männlich'}, ${p.age ?? '?'} J., ${p.height ?? '?'} cm, Gewicht aktuell ${f1(latestWeight())} kg, KFA ${p.bf ?? '?'} %, Ziel: ${GOALS[p.goal]?.label}, ${p.days} Trainingstage/Woche`);
  L.push(`Ziele: ${t.kcal} kcal, Eiweiß ${t.p} g, KH ${t.c} g, Fett ${t.f} g, Ballaststoffe ${fiberTarget()} g (Endziel ${t.fib}), Wasser ${t.water} ml; Schlafziel ${l.sleepGoal} h, Schlafenszeit ${l.bedtime}`);
  if (bmr()) L.push(`Grundumsatz ${bmr()} kcal, PAL ${pal()}`);
  L.push('');
  L.push(`## Ernährung (Ø pro erfasstem Tag, ${s.loggedDays}/${n} Tage erfasst)`);
  L.push(`kcal ${f1(s.kcal, 0)} | Eiweiß ${f1(s.p, 0)} g | KH ${f1(s.c, 0)} g | Fett ${f1(s.f, 0)} g | Ballaststoffe ${f1(s.fib, 0)} g | freier Zucker ${f1(s.free, 0)} g | ges. Fett ${f1(s.sat, 0)} g`);
  const logged = dates.filter((d) => all('log').some((e) => e.date === d));
  if (logged.length) {
    const tots = logged.map((d) => dayTotals(d));
    L.push('Mikronährstoffe Ø (% vom Bedarf): ' + MICROS.map((m) => `${m.label} ${m.max ? f1(avg(tots.map((x) => x[m.k] || 0)), 1) + ' g' : Math.round(avg(tots.map((x) => x[m.k] || 0)) / microNeed(m) * 100) + ' %'}`).join(', '));
    L.push('Omega-3 Ø: ALA ' + f1(avg(tots.map((x) => x.ala)), 1) + ' g, EPA+DHA ' + f1(avg(tots.map((x) => x.epa)), 2) + ' g');
    L.push('Pro Mahlzeit Ø (kcal / Eiweiß g): ' + meals().map((m) => {
      const v = logged.map((d) => totals(mealEntries(d, m.id)));
      return `${m.name} ${f1(avg(v.map((x) => x.kcal)), 0)} / ${f1(avg(v.map((x) => x.p)), 0)}`;
    }).join('; '));
    L.push('');
    L.push('Tage (kcal | E | K | F | Ballaststoffe):');
    for (const d of logged) { const x = dayTotals(d); L.push(`- ${d}: ${f1(x.kcal, 0)} | ${f1(x.p, 0)} | ${f1(x.c, 0)} | ${f1(x.f, 0)} | ${f1(x.fib, 0)}`); }
    const freq = {};
    for (const e of all('log').filter((e) => dates.includes(e.date))) freq[e.food.name] = (freq[e.food.name] || 0) + 1;
    L.push('Häufigste Lebensmittel: ' + Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 15).map(([k, v]) => `${k} (${v}×)`).join(', '));
  }
  const ws = weekStats(end);
  L.push(`Diese Woche: ${ws.plants.length} Pflanzensorten; ` + FREQ.map((f) => `${f.label} ${ws.freq[f.tag] || 0}`).join(', ') + `; Fleisch+Wurst ${ws.meatG} g, davon verarbeitet ${ws.processedG} g`);
  L.push('');
  L.push('## Körper');
  const wt = weightTrend();
  L.push(`Gewicht Ø7 ${f1(wt.current)} kg, Vorwoche ${f1(wt.prev)} kg, Veränderung ${wt.weekly == null ? '–' : fmtMax(wt.weekly, 2) + ' %'}/Woche, 3-Wochen-Trend ${wt.rate == null ? '–' : fmtMax(wt.rate, 2) + ' %'}/Woche (Korridor ${wt.corridor.join(' bis ')} %)`);
  const wdays = dates.map((d) => day(d)).filter((d) => d.weight);
  if (wdays.length) L.push('Tageswerte: ' + wdays.map((d) => `${d.id.slice(5)} ${f1(d.weight)}`).join(', '));
  const ms = all('measures').sort((a, b) => (a.date < b.date ? -1 : 1));
  if (ms.length) { const m = ms[ms.length - 1]; L.push(`Letzte Maße (${m.date}): ` + Object.entries(m).filter(([k]) => !['id', 'u', 'date'].includes(k)).map(([k, v]) => `${k} ${v} cm`).join(', ')); }
  L.push('');
  L.push('## Training');
  const wos = workouts().filter((w) => dates.includes(w.date));
  const ap = activeProgram(), ps = planState(ap, end);
  L.push(`Aktiver Trainingsplan: ${ap.name}${ps ? ` (${weekTitle(ps)}${ps.stage ? `, Stufe ${ps.stage.name}` : ''}${ps.pause ? ', pausiert' : ''})` : ''}`);
  L.push(`${wos.length} Einheiten${s.runs ? ` (davon ${s.runs} ${s.runs === 1 ? 'Lauf' : 'Läufe'})` : ''}, ${s.sets} harte Sätze${deloadActive() ? ', Deload aktiv' : ''}`);
  for (const w of wos) {
    const about = [progOf(w) !== ap.id ? `Plan ${programName(progOf(w))}` : null, w.wk ? `Woche ${w.wk.n}, ${w.wk.stage}` : w.deload ? 'Deload' : null].filter(Boolean).join(', ');
    if (isRun(w)) {
      const r = w.run;
      L.push(`### ${w.date} ${w.name} (Lauf, ${r.type}): ${[runText(w), r.hr ? `Ø Puls ${r.hr}` : null, r.hrMax ? `max. Puls ${r.hrMax}` : null, r.effort ? `Anstrengung ${r.effort}/10` : null, w.note].filter(Boolean).join(' · ')}`);
      continue;
    }
    L.push(`### ${w.date} ${w.name}${about ? ` (${about})` : ''}${w.end ? ' · ' + Math.round((w.end - w.start) / 60000) + ' Min.' : ''}`);
    for (const e of w.ex) {
      const sets = e.sets.filter((x) => !x.wu);
      L.push(`- ${exById(e.ex).name}${sets.some((x) => x.L) ? ' (einseitig L/R)' : ''} [Ziel ${e.target?.sets}×${e.target?.rmin}-${e.target?.rmax} @RIR ${rirText(e.target) || '–'}]: ` + sets.map((x) => `${setText(x, { short: true })}${x.rir != null ? '@' + fmtMax(x.rir, 1) : ''}${x.pr ? ' PR' : ''}`).join(', '));
    }
    if (w.check) L.push(`  Check: Energie ${w.check.energy}, Gelenke ${w.check.joints}, Muskelkater ${w.check.soreness}, Motivation ${w.check.motivation}${w.note ? ' · ' + w.note : ''}`);
  }
  const vol = weeklyVolume(end, false);
  L.push('Volumen diese Woche (Sätze, indirekt ½): ' + Object.entries(vol).map(([m, v]) => `${MUSCLES[m]} ${fmtMax(v, 1)}`).join(', '));
  const fit = runFitness();
  if (fit?.from != null) L.push(`Laufen: Tempo umgerechnet auf Puls ${fit.hr}: am Anfang ${paceText(fit.from)} /km, zuletzt ${paceText(fit.to)} /km`);
  const sig = deloadSignals();
  if (sig.length) L.push('Ermüdungssignale: ' + sig.join('; '));
  L.push('');
  const off = dates.map((d) => [d, offAt(d)]).filter(([, k]) => k);
  const hab = habitIndex();
  const str = hab.streak();
  L.push(`## Gewohnheiten (${hab.habits.map((x) => x.name).join(', ')})`);
  L.push(`Serie ${str.cur} Tage (mind. ${hab.need} von ${hab.total}), Rekord ${str.best}; im Zeitraum: ` + hab.month(dates).per.map((x) => `${x.short} ${x.ok}/${x.n}`).join(', '));
  if (off.length) L.push('Krank/Pause (zählt nicht mit): ' + off.map(([d, k]) => `${d.slice(5)} ${k}`).join(', '));
  L.push('');
  const list = planStats(dates);
  if (list.days) {
    L.push(`## Mein Tag (tägliche Checkliste, an ${list.days} von ${n} Tagen benutzt)`);
    L.push(list.rows.map((x) => `${x.name}${x.opt ? ' (optional)' : ''} ${x.ok}/${x.n}`).join(', '));
    L.push('');
  }
  L.push('## Schlaf & Alltag');
  L.push(`Ø Schlaf ${f1(s.sleep)} h (Qualität ${f1(s.sleepQ)}/5), Ø Schritte ${f1(s.steps, 0)} (inkl. geschätzter Laufband-Schritte), Ø Wasser inkl. Getränke ${f1(s.water ? s.water / 1000 : null)} l, Cardio ${s.cardio}×${s.treadmill ? ` (davon Laufband ${s.treadmill}×)` : ''}, Morgenlicht ${s.light} Tage, Koffein nach Cutoff an ${s.lateCaf} Tagen`);
  if (s.socialDays) L.push(`Social Media (Instagram, TikTok, YouTube): Ø ${f1(s.social, 0)} Min./Tag an ${s.socialDays} eingetragenen Tagen`);
  const readDays = dates.map((d) => day(d).read).filter((v) => v != null);
  if (readDays.length) L.push(`Lesen: Ø ${f1(avg(readDays), 0)} Min./Tag an ${readDays.length} eingetragenen Tagen`);
  const evm = dates.map((d) => day(d).evMood).filter((v) => v != null);
  if (evm.length) L.push(`Stimmung am Abend (1–5): Ø ${f1(avg(evm))} an ${evm.length} Tagen`);
  const wwc = weightWeekCompare();
  if (wwc.diff != null) L.push(`Gewicht Ø diese Woche (Mo–So) ${f1(wwc.cur.avg)} kg vs. Vorwoche ${f1(wwc.prev.avg)} kg (${wwc.diff > 0 ? '+' : ''}${fmtMax(wwc.diff, 2)} kg, ${fmtMax(wwc.pct, 2)} %)`);
  const mind = dates.flatMap((d) => day(d).mind || []);
  if (mind.length) L.push(`Meditation/Dehnen: ${mind.length} Einheiten, ${mind.reduce((a, x) => a + (x.min || 0), 0)} Min. (` + mind.map((x) => x.name).join(', ') + ')');
  L.push('Tage (Schlaf h/Qualität | Schritte | Koffein mg | Energie/Stimmung/Stress | Social Media Min.):');
  for (const d of dates) {
    const x = day(d);
    const c = caffeineSummary(d);
    if (!x.sleep && !x.steps && !c.total && !x.mood && !x.social) continue;
    L.push(`- ${d}: ${x.sleep ? f1(x.sleep.h) + 'h/' + (x.sleep.q || '?') : '–'} | ${stepsOf(x) ?? '–'}${x.cardio?.steps ? ` (Laufband ${x.cardio.min} Min. ${f1(x.cardio.kmh)} km/h)` : ''} | ${c.total || 0}${c.late.length ? ' (spät)' : ''} | ${x.mood ? `${x.mood.energy}/${x.mood.mood}/${x.mood.stress}` : '–'} | ${socialMin(x) ?? '–'}`);
  }
  const sp = supplements();
  if (sp.length) {
    L.push('');
    L.push('## Supplements');
    for (const x of sp) L.push(`- ${x.name}: ${suppDoseText(x)} – genommen an ${dates.filter((d) => day(d).supps?.[x.id]).length}/${n} Tagen`);
  }
  const blood = all('blood');
  if (blood.length) {
    L.push('');
    L.push('## Blutwerte (jeweils letzter Wert)');
    const latest = {};
    for (const b of blood) if (!latest[b.key] || latest[b.key].date < b.date) latest[b.key] = b;
    for (const b of Object.values(latest)) { const m = MARKERS.find((x) => x.k === b.key) || setting('customMarkers', []).find((x) => x.k === b.key) || { label: b.key, unit: '' }; L.push(`- ${m.label}: ${b.value} ${m.unit} (${b.date})`); }
  }
  const tp = tips();
  if (tp.length) { L.push(''); L.push('## Hinweise der App'); for (const x of tp) L.push('- ' + x.t); }
  L.push('');
  L.push('Bitte analysiere meine Daten und gib mir konkrete Empfehlungen zu Ernährung, Training und Regeneration.');
  return L.join('\n');
}

/* =================== Info =================== */
export function infoView() {
  const counts = ['log', 'workouts', 'days', 'foods'].map((s) => all(s).length);
  return {
    title: 'Datenschutz & App', back: 'mehr',
    node: h('div', null,
      h('div', { class: 'card prose' },
        h('div', { class: 'bold mb' }, 'Privat by Design'),
        h('p', null, 'Alle Daten liegen nur in dieser App auf deinem Gerät (IndexedDB). Es gibt kein Konto, keinen Server und keine Analyse-Tools.'),
        h('p', null, 'Einzige Ausnahme: Wenn du online nach Lebensmitteln suchst oder einen Barcode scannst, wird nur der Suchbegriff bzw. Barcode an Open Food Facts gesendet.'),
        h('p', null, 'Fortschrittsfotos werden verkleinert und nur in dieser App gespeichert – nicht in deiner Fotomediathek und nicht im Internet.'),
        h('p', null, 'Wichtig: Wenn du die App vom Home-Bildschirm löschst, sind auch die Daten weg. Deshalb wöchentlich ein Backup in iCloud Drive speichern.')),
      h('div', { class: 'card' },
        kvRow('Ernährungseinträge', fmt(counts[0])), kvRow('Trainings', fmt(counts[1])), kvRow('Tage mit Werten', fmt(counts[2])), kvRow('Eigene Lebensmittel', fmt(counts[3])),
        kvRow('Version', window.APP_VERSION || '1')),
      h('div', { class: 'card' },
        h('div', { class: 'small muted mb' }, 'Lebensmitteldaten: Open Food Facts (ODbL). Grundwerte: gerundete Richtwerte nach gängigen Nährwerttabellen.'),
        h('div', { class: 'small muted mb' }, 'Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS), Version 4.0 – Deutsche Nährstoffdatenbank. Karlsruhe. DOI: 10.25826/Data20251217-134202-0. Lizenz CC BY 4.0. Auszug (Kalorien, Makros, Ballaststoffe, Zucker, gesättigte Fettsäuren, Salz); Kalorien aus den Makros berechnet. Nicht vom MRI veröffentlicht.'),
        h('div', { class: 'small muted mb' }, 'Bibelverse: Lutherbibel 1912 (gemeinfrei).'),
        h('button', { class: 'btn block', onclick: async () => { const ok = await requestPersist(); setSetting('persisted', ok); toast(ok ? 'Dauerhafter Speicher aktiv' : 'Nicht bestätigt – Backups machen'); refresh(); } }, 'Dauerhaften Speicher anfragen'))),
  };
}
export { addDays, weekDates, exHistory, isWork };

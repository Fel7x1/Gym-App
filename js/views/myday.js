// „Mein Tag“ (2.2.0): Ring in der unteren Leiste, die ganze Liste und das Blatt für eigene Punkte.
// Stand und Uhrzeiten rechnet js/core/myday.js aus, hier wird nur gezeigt und eingetragen.
import { h, svgEl, icon, sheet, toast, haptic, confirmSheet, confetti, li } from '../ui.js';
import { all, get, day, updDay } from '../db.js';
import { fmt, fmtMax, minToTime, timeToMin, todayStr, addDays, fmtDate, weekdayIdx, uid, sum, WD, WD_LONG } from '../util.js';
import { SECTIONS, DEFAULT_PLAN, myPlan, savePlan, setTick, dayPlan, trainedDays } from '../core/myday.js';
import { meals, profile } from '../core/settings.js';
import { mealEntries, kcalOf } from '../core/nutrition.js';
import { creatineList } from '../core/habits.js';
import { activeWorkout, planNext } from '../core/training.js';
import { isRun } from '../core/programs.js';
import { OFF_KINDS, offRun, offText } from '../core/offtime.js';
import { openSteps, openWater, supplements, suppDoseText } from './lifestyle.js';
import { openMorning } from './morning.js';
import { openEvening } from './evening.js';
import { openRoutine, totalSec } from './mind.js';
import { openFoodPicker, openMealDetail } from './food.js';
import { startWorkout, workoutSummary, dayWhen } from './training.js';
import { remPrefs } from './reminders.js';
import { render, go } from '../router.js';

const PATH = 'mein-tag';
export const openMyDay = () => go(PATH);

/* =================== Ring neben dem Plus =================== */
function arc(size, stroke, frac, color, track) {
  const r = (size - stroke) / 2 - 1, c = 2 * Math.PI * r, mid = size / 2;
  const base = { cx: mid, cy: mid, r, fill: 'none', 'stroke-width': stroke };
  const svg = svgEl('svg', { viewBox: `0 0 ${size} ${size}`, width: size, height: size, 'aria-hidden': 'true' });
  svg.append(svgEl('circle', { ...base, stroke: track }));
  if (frac > 0) svg.append(svgEl('circle', { ...base, stroke: color, 'stroke-linecap': frac < 1 ? 'round' : 'butt', 'stroke-dasharray': `${Math.min(1, frac) * c} ${c}`, transform: `rotate(-90 ${mid} ${mid})` }));
  return svg;
}
/** Zählt den aktuellen Abschnitt (erst Morgen, dann Tag, dann Abend). Oranger Punkt: Etwas ist jetzt dran. */
export function dayRing() {
  const p = dayPlan(), s = p.off ? null : p.cur;
  const due = p.due && remPrefs().ring, full = !!s && s.ok === s.must;
  const label = p.off ? OFF_KINDS[p.off].label : s ? `${s.name} ${s.ok} von ${s.must}` : null;
  return h('button', { class: 'md-ring', 'aria-label': ['Mein Tag öffnen', label, due ? `${p.next.name} ist dran` : null].filter(Boolean).join(', '), onclick: () => { haptic(); openMyDay(); } },
    arc(50, 4, s ? s.ok / s.must : 0, full ? 'var(--accent)' : 'var(--blue)', '#48484A'),
    s ? h('span', { class: 'r' + (s.must > 9 ? ' long' : '') }, `${s.ok}/${s.must}`) : icon(p.off ? OFF_KINDS[p.off].icon : 'checkCircle'),
    due ? h('i', { class: 'md-due' }) : null);
}

/* =================== Verbundene Einträge: Text und Aktion =================== */
const routineMin = (id) => fmtMax(Math.round(totalSec(get('routines', id)) / 30) / 2, 1);
const hm = (hours) => { const m = Math.round(hours * 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} h`; };
const flip = (key, x, date) => updDay(date, { supps: { ...day(date).supps, ...Object.fromEntries(key.map((id) => [id, !x.ok])) } });
/**
 * icon für die Kacheln, sub(Punkt, Datum) → Text, open(Punkt, Datum) öffnet den Eintrag.
 * set(Punkt, Datum) schreibt den vorhandenen Eintrag statt eines eigenen Hakens.
 */
const LINKS = {
  morning: {
    icon: 'scale', open: (x, date) => openMorning(date),
    sub: (x, date) => { const d = day(date); return x.ok ? `${fmtMax(d.weight, 1)} kg, ${hm(d.sleep.h)} geschlafen` : d.weight ? 'Schlaf fehlt noch' : d.sleep?.h ? 'Gewicht fehlt noch' : 'automatisch mit dem Morgen-Check'; },
  },
  light: { icon: 'sun', sub: () => null, set: (x, date) => updDay(date, { light: !x.ok }) },
  drink: { icon: 'drop', sub: () => 'trägt das Wasser gleich ein' },
  meal: {
    icon: 'food', open: (x, date) => (mealEntries(date, x.arg).length ? openMealDetail(date, x.arg) : openFoodPicker({ date, meal: x.arg })),
    sub: (x, date) => { const es = mealEntries(date, x.arg); return es.length ? `${fmt(sum(es, (e) => kcalOf(e.food, e.g)))} kcal eingetragen` : x.ok ? 'von Hand abgehakt' : 'automatisch, wenn du es einträgst'; },
  },
  routine: { icon: 'stretch', open: (x) => openRoutine(x.arg), sub: (x) => `${routineMin(x.arg)} Min.${x.ok ? '' : ', startet die Routine'}` },
  evening: { icon: 'phone', open: (x, date) => openEvening(date), sub: () => 'Social Media, Lesen, Stimmung' },
  training: { icon: 'dumbbell', open: openTraining, sub: trainingText },
  creatine: { icon: 'pill', sub: () => { const [s] = creatineList(); return s.perUnit != null && s.unit ? `${fmtMax(s.perUnit * (s.units || 1), 1)} ${s.unit}` : null; }, set: (x, date) => flip(creatineList().map((s) => s.id), x, date) },
  supp: { icon: 'pill', sub: (x) => suppDoseText(supplements().find((s) => s.id === x.arg)), set: (x, date) => flip([x.arg], x, date) },
  steps: { icon: 'steps', open: (x, date) => openSteps(date), sub: (x) => `${fmt(x.now)} von ${fmt(x.target)}` },
  protein: { icon: 'meat', open: () => go('ernaehrung'), sub: (x) => `${fmt(x.now)} von ${fmt(x.target)} g` },
  water: { icon: 'drop', open: (x, date) => openWater(date), sub: (x) => `${fmtMax(x.now / 1000, 1)} von ${fmtMax(x.target / 1000, 1)} l` },
};
const subText = (x, date) => (x.link && LINKS[x.link].sub(x, date)) || x.sub || null;

function trainingText(x, date) {
  if (x.rest) return 'Ruhetag';
  const done = all('workouts').filter((w) => w.date === date);
  if (done.length) return done[done.length - 1].name;
  const act = activeWorkout();
  return act ? 'läuft gerade' : planNext(date)?.day.name || 'noch kein Plan';
}
/** Noch nicht trainiert: starten oder als Ruhetag eintragen, damit der Punkt nicht offen bleibt */
function openTraining(x, date) {
  const done = all('workouts').filter((w) => w.date === date);
  if (done.length) return workoutSummary(done[done.length - 1]);
  if (activeWorkout()) return go('training');
  const { day: next, date: on } = planNext(date) || {}, days = Number(profile().days) || 0;
  const when = on && on !== date ? `${dayWhen(on)} steht ${next.name} an.` : next ? `Als Nächstes steht ${next.name} an.` : null;
  const s = sheet('Training', () => {
    const leave = (fn) => () => { s.close(); fn(); };
    return h('div', null,
      h('p', { class: 'muted', style: { margin: '0 0 16px', lineHeight: 1.45 } }, [x.rest === 'plan' ? `Heute ist laut Plan frei. ${when || ''}` : x.rest ? 'Heute steht auf Ruhetag.' : when, days ? `Diese Woche: ${trainedDays(date)} von ${days} Trainings.` : null].filter(Boolean).join(' ')),
      h('div', { class: 'col' },
        h('button', { class: 'btn block' + (x.rest ? '' : ' primary'), onclick: leave(() => (next ? startWorkout(next.id) : go('training'))) }, next ? [icon(isRun(next) ? 'run' : 'play'), isRun(next) ? `${next.name} eintragen` : `${next.name} starten`] : 'Zum Training'),
        day(date).myDay?.[x.id] === 'rest'
          ? h('button', { class: 'btn block', onclick: leave(() => { setTick(date, x.id, null); render(); }) }, 'Doch kein Ruhetag')
          : x.rest ? null : h('button', { class: 'btn block', onclick: leave(() => change(() => setTick(date, x.id, 'rest'))) }, 'Heute ist Ruhetag')));
  });
}

/* =================== Abhaken =================== */
let fresh = null; // gerade abgehakter Punkt, für die kurze Animation

/** Änderung ausführen und sagen, wenn damit ein Abschnitt oder der ganze Tag geschafft ist */
function change(fn) {
  const before = dayPlan();
  fn();
  const p = dayPlan();
  render();
  fresh = null;
  const done = p.secs.find((s, i) => s.must && s.ok === s.must && before.secs[i].ok < before.secs[i].must);
  haptic(done ? 'success' : 'light');
  if (!done) return;
  if (p.ok === p.must) confetti();
  toast(p.ok === p.must ? 'Alles für heute geschafft' : `${done.name} geschafft`);
}
/** Haken setzen oder entfernen. Was sich aus einem Eintrag ergibt, öffnet stattdessen den Eintrag. */
function tick(x, date) {
  const link = LINKS[x.link];
  if (x.fixed || (x.ok && !x.mark && !link?.set)) return openEntry(x, date);
  if (!x.ok) fresh = x.id;
  change(() => {
    if (link?.set) return link.set(x, date);
    if (x.link === 'drink') updDay(date, { water: Math.max(0, (day(date).water || 0) + (x.ok ? -x.arg : x.arg)) });
    setTick(date, x.id, !x.ok);
  });
}
function openEntry(x, date) {
  haptic();
  if (x.link === 'drink') openWater(date);
  else if (x.link === 'routine' && x.ok) toast('Heute schon gemacht');
  else LINKS[x.link].open(x, date);
}
/** Antippen der Zeile: Eintrag öffnen, wenn es einen gibt, sonst abhaken */
const act = (x, date) => (x.link && LINKS[x.link].open && !(x.link === 'routine' && x.ok) ? openEntry(x, date) : tick(x, date));

/* =================== Seite =================== */
let edit = false;
let open = null; // aufgeklappte Abschnitte, gilt bis man die Seite verlässt
window.addEventListener('hashchange', () => { if (location.hash !== '#' + PATH) { edit = false; open = null; } });

export function myDayView() {
  const p = dayPlan();
  // Vorbei ist zugeklappt, damit der aktuelle Abschnitt oben steht
  open ||= Object.fromEntries(p.secs.map((s, i) => [s.k, i >= p.secs.indexOf(p.cur)]));
  const full = p.must > 0 && p.ok === p.must;
  return {
    title: 'Mein Tag', back: 'heute',
    subtitle: p.date === todayStr() ? null : `Bis 4 Uhr zählt noch ${fmtDate(p.date, { weekday: 'long' })}`,
    titleRight: p.must && !p.off && !edit ? h('span', { class: 'md-sum r' + (full ? ' full' : '') }, `${p.ok} von ${p.must}`) : null,
    actions: [
      h('button', { class: 'btn' + (edit ? ' primary' : ''), onclick: () => { haptic(); edit = !edit; render(false); } }, edit ? 'Fertig' : 'Bearbeiten'),
      h('button', { class: 'icon-btn', 'aria-label': 'Eigenen Punkt anlegen', onclick: () => { haptic(); openItem(null, (p.cur || SECTIONS[0]).k); } }, icon('plus')),
    ],
    node: h('div', { class: 'md' }, edit ? editList(p) : [p.off ? offNote(p) : null, dayBar(p), p.secs.map((s) => sectionCard(p, s))]),
  };
}

function offNote(p) {
  const k = OFF_KINDS[p.off];
  return h('div', { class: 'md-off' }, icon(k.icon), h('div', null, h('b', null, `${k.label}, ${offText(offRun(p.date))}`), h('span', null, 'Heute musst du nichts. Hak ab, was dir guttut.')));
}

/** Der ganze Tag auf einen Blick: ein Strich je Muss-Punkt, ein kleiner Punkt je Kann */
function dayBar(p) {
  return h('div', { class: 'md-bar', 'aria-hidden': 'true' }, p.secs.filter((s) => s.items.length).map((s) => h('div', { class: (s === p.cur ? 'cur ' : '') + (s.k === 'd' ? 'loose' : ''), style: { flexGrow: String(Math.max(2.5, s.must + (s.items.length - s.must) * .4) * (s.k === 'd' ? 1.4 : 1)) } },
    h('div', null, s.items.map((x) => h('i', { class: (x.ok ? 'ok' : '') + (x.opt ? ' opt' : '') }))), h('span', null, s.name))));
}

function sectionCard(p, s) {
  const hint = { m: `ab ${minToTime(p.wake)}`, d: 'Reihenfolge egal', e: `bis ${minToTime(p.bed)}` }[s.k];
  const body = h('div', { class: 'md-body', id: 'md-' + s.k }, h('div', null,
    !s.items.length ? h('p', { class: 'md-none' }, 'Heute steht hier nichts an.')
      : s.k === 'd' ? h('div', { class: 'md-grid' }, s.items.map((x) => cell(p, x)))
        : h('div', { class: 'md-seq' }, s.items.map((x) => row(p, x)), s.k === 'e' ? sleepRow(p) : null)));
  const head = h('button', { class: 'md-head', 'aria-controls': 'md-' + s.k, onclick: () => { haptic(); open[s.k] = !open[s.k]; draw(); } },
    icon(s.icon), h('b', null, s.name), h('span', { class: 'grow' }, hint), s.must ? h('span', { class: 'r n' + (s.ok === s.must ? ' full' : '') }, `${s.ok} von ${s.must}`) : null, h('span', { class: 'fold-i' }, icon('chevDown')));
  const card = h('section', { class: 'md-sec' }, head, body);
  function draw() {
    card.classList.toggle('open', open[s.k]);
    head.setAttribute('aria-expanded', String(open[s.k]));
    body.inert = !open[s.k];
  }
  draw();
  return card;
}

/** Zeile mit Uhrzeit. Der Kreis hakt ab, der Rest öffnet den Eintrag (oder hakt auch ab, wenn es keinen gibt). */
function row(p, x) {
  const sub = subText(x, p.date);
  return h('div', { class: 'md-row' + (x.ok ? ' ok' : '') + (x.opt ? ' opt' : '') + (x === p.next ? ' next' : '') + (x.id === fresh ? ' fresh' : ''), onclick: () => act(x, p.date) },
    h('span', { class: 'md-time r' }, minToTime(x.time)),
    h('button', { class: 'md-c', 'aria-label': `${x.name} abhaken`, 'aria-pressed': String(x.ok), onclick: (e) => { e.stopPropagation(); tick(x, p.date); } }, h('i', null, icon('check'))),
    h('button', { class: 'md-t' }, h('span', { class: 'ellipsis' }, x.name), sub ? h('small', { class: 'ellipsis' }, sub) : null),
    x.opt ? h('span', { class: 'md-opt' }, 'Kann') : null);
}
function sleepRow(p) {
  return h('div', { class: 'md-row sleep' },
    h('span', { class: 'md-time r' }, minToTime(p.bed)), h('span', { class: 'md-c' }, icon('moon')),
    h('span', { class: 'md-t' }, `Schlafen, ${fmtMax(((p.planned - p.bed + 2880) % 1440) / 60, 1)} h bis ${minToTime(p.planned)}`));
}
/** Kachel im Tag, mit Ring für den Fortschritt */
function cell(p, x) {
  const sub = [x.opt ? 'Kann' : null, subText(x, p.date)].filter(Boolean).join(', ');
  return h('button', { class: 'md-cell' + (x.ok ? ' ok' : '') + (x.id === fresh ? ' fresh' : ''), 'aria-label': `${x.name}${sub ? ', ' + sub : ''}${x.ok ? ', geschafft' : ''}`, onclick: () => act(x, p.date) },
    h('span', { class: 'md-dot' }, x.ok ? icon('check') : [arc(36, 3, x.target ? x.now / x.target : 0, 'var(--blue)', '#48484A'), icon(LINKS[x.link]?.icon || x.icon || 'check')]),
    h('span', { class: 'grow' }, h('span', { class: 'ellipsis' }, x.name), sub ? h('small', { class: 'ellipsis' }, sub) : null));
}

/* =================== Bearbeiten =================== */
const daysText = (x) => (!x.days ? null : x.days.join() === '0,1,2,3,4' ? 'Mo bis Fr' : x.days.join() === '5,6' ? 'am Wochenende' : x.days.map((i) => WD[i]).join(', '));

function editList(p) {
  const plan = myPlan();
  const time = (x) => (x.sec === 'm' ? p.wake + (x.at || 0) : p.bed - (x.at || 0));
  const missing = DEFAULT_PLAN.filter((x) => !plan.some((y) => y.id === x.id));
  const remove = async (x) => { if (await confirmSheet(`„${x.name}“ aus der Liste entfernen?`, { ok: 'Entfernen', danger: true })) removeItem(x); };
  const up = (x, prev) => { // in der ganzen Liste vor den vorigen Punkt desselben Abschnitts setzen
    const list = plan.filter((y) => y !== x);
    list.splice(list.indexOf(prev), 0, x);
    savePlan(list); haptic(); render();
  };
  return [
    SECTIONS.map((s) => {
      const items = plan.filter((x) => x.sec === s.k);
      if (s.k !== 'd') items.sort((a, b) => time(a) - time(b));
      return h('div', null,
        h('div', { class: 'section-t' }, s.k === 'm' && p.wake !== p.planned ? `Morgen, heute ab ${minToTime(p.wake)}` : s.name),
        h('div', { class: 'list md-edit' }, items.map((x, i) => h('div', { class: 'li' },
          h('button', { class: 'md-del', 'aria-label': `${x.name} entfernen`, onclick: () => { haptic(); remove(x); } }, icon('minus')),
          h('button', { class: 'grow', onclick: () => { haptic(); openItem(x); } },
            h('div', { class: 't' }, x.name),
            h('div', { class: 's' }, x.link === 'creatine' && !creatineList().length ? 'erscheint, sobald Kreatin bei den Supplements steht' : [s.k === 'd' ? null : minToTime(time(x)), x.opt ? 'Kann' : null, daysText(x)].filter(Boolean).join(' · ') || 'jeden Tag')),
          s.k === 'd' && i ? h('button', { class: 'icon-btn', 'aria-label': `${x.name} nach oben`, onclick: () => up(x, items[i - 1]) }, icon('up')) : null,
          h('span', { class: 'chev' }, icon('chev')))),
        h('button', { class: 'li md-add', onclick: () => { haptic(); openItem(null, s.k); } }, icon('plus'), 'Punkt hinzufügen')));
    }),
    h('div', { class: 'list', style: { marginTop: '22px' } },
      li({ title: 'Zeiten ändern', sub: `Aufstehen ${minToTime(p.planned)}, Schlafen ${minToTime(p.bed)}`, onclick: () => go('mehr/schlaf') }),
      missing.length ? h('button', { class: 'li md-add', onclick: () => { savePlan([...plan, ...missing]); haptic('success'); toast(missing.length === 1 ? `„${missing[0].name}“ ist wieder da` : 'Vorschläge sind wieder da'); render(); } }, icon('refresh'), 'Entfernte Vorschläge zurückholen') : null),
  ];
}
function removeItem(x) {
  savePlan(myPlan().filter((y) => y.id !== x.id));
  toast('Entfernt');
  render();
}

/* =================== Blatt: neuer Punkt oder ändern =================== */
/** Ideen zum Antippen, solange sie nicht schon in der Liste stehen */
const IDEAS = {
  m: [{ name: 'Zähne putzen', at: 55 }, { name: 'Tagesplan machen', sub: 'die 3 wichtigsten Aufgaben', at: 60 }, { name: 'Vers des Tages lesen', at: 20 }, { name: 'Erste 30 Min. ohne Handy', at: 30, opt: true }, { name: 'Trainingstasche packen', at: 65 }],
  d: [{ name: 'Obst und Gemüse', sub: '3 Portionen' }, { name: '10 Min. aufräumen' }, { name: 'Pause ohne Handy', sub: '15 Min.' }, { name: 'Etwas lernen', sub: '20 Min.' }, { name: 'Bei jemandem melden', sub: 'Familie oder Freunde', opt: true }],
  e: [{ name: 'Küche aufräumen', at: 120 }, { name: 'Zähne putzen', at: 50 }, { name: 'Drei gute Dinge', sub: 'wofür du heute dankbar bist', at: 35 }, { name: 'Wecker stellen', at: 55 }, { name: 'Body-Scan zum Einschlafen', at: 10, opt: true, link: 'routine', arg: 'tpl-body-scan-zum-einschlafen' }],
};
const MAX_AT = 600;

function openItem(old, sec = 'm') {
  const p = dayPlan();
  const st = { sec, name: '', sub: '', at: { m: 15, e: 60 }[sec] ?? 0, opt: false, link: null, arg: null, ...old, days: old?.days || [0, 1, 2, 3, 4, 5, 6] };
  const save = h('button', { class: 'btn primary pill block md-save', onclick: store }, old ? 'Speichern' : 'Hinzufügen');
  const name = h('input', { value: st.name, placeholder: 'z. B. Zimmer lüften', maxlength: '60', oninput: (e) => { st.name = e.target.value; save.disabled = !st.name.trim(); } });
  const sub = h('input', { value: st.sub || '', placeholder: 'Notiz (optional)', 'aria-label': 'Notiz', maxlength: '80', oninput: (e) => { st.sub = e.target.value; } });
  const fill = (v) => { // Idee oder Verknüpfung übernehmen
    Object.assign(st, v);
    name.value = st.name; sub.value = st.sub || ''; save.disabled = !st.name.trim();
    s.refresh();
  };
  save.disabled = !st.name.trim();
  if (!linkName(st)) st.link = st.arg = null; // verbundener Eintrag inzwischen gelöscht

  const s = sheet(old ? 'Punkt ändern' : 'Neuer Punkt', () => {
    const set = (patch) => { Object.assign(st, patch); s.refresh(); };
    const seg = (cls, label, opts, val, on) => h('div', { class: 'seg ' + cls, role: 'group', 'aria-label': label }, opts.map(([v, l]) => h('button', { class: v === val ? 'on' : '', 'aria-pressed': String(v === val), onclick: () => { haptic(); on(v); } }, l)));
    const ideas = old ? [] : IDEAS[st.sec].filter((x) => !myPlan().some((y) => y.sec === st.sec && y.name === x.name) && (x.link !== 'routine' || get('routines', x.arg)));
    return h('div', { class: 'md-form' },
      h('label', { class: 'field' }, h('span', null, 'Was willst du abhaken?'), name), sub,
      seg('big', 'Tageszeit', SECTIONS.map((x) => [x.k, x.name]), st.sec, (v) => set({ sec: v, at: st.at || { m: 15, e: 60 }[v] || 0 })),
      ideas.length ? h('div', { class: 'chips' }, ideas.map((x) => h('button', { class: 'chip', onclick: () => { haptic(); fill({ sub: '', opt: false, link: null, arg: null, ...x }); } }, x.name))) : null,
      h('div', { class: 'off-card' },
        timeRow(p, st),
        h('div', { class: 'off-row' }, h('div', { class: 'lab' }, 'Wichtigkeit', h('small', null, st.opt ? 'zählt als Bonus' : 'gehört zum Tagesziel')),
          seg('', 'Wichtigkeit', [[false, 'Muss'], [true, 'Kann']], !!st.opt, (opt) => set({ opt }))),
        h('div', { class: 'off-row md-days' }, h('div', { class: 'lab' }, 'An diesen Tagen'),
          h('div', { role: 'group', 'aria-label': 'Wochentage' }, WD.map((w, i) => { const on = st.days.includes(i); return h('button', { class: on ? 'on' : '', 'aria-label': WD_LONG[i], 'aria-pressed': String(on), onclick: () => {
            haptic();
            if (on && st.days.length === 1) return toast('Mindestens ein Tag muss bleiben');
            set({ days: on ? st.days.filter((x) => x !== i) : [...st.days, i].sort() });
          } }, w); }))),
        h('button', { class: 'off-row md-link', onclick: () => { haptic(); pickLink(st, (v) => fill({ ...v, name: st.name.trim() ? st.name : v.link ? v.name : '' })); } },
          h('div', { class: 'lab' }, 'Mit Eintrag verbinden', h('small', null, st.link === 'drink' ? 'Der Haken trägt das Wasser ein' : 'Dann hakt er sich selbst ab')),
          h('span', { class: 'ellipsis' }, linkName(st) || 'Nein'), h('span', { class: 'chev' }, icon('chev')))),
      save,
      old ? h('button', { class: 'btn ghost block', style: { color: 'var(--red)' }, onclick: () => { s.close(); removeItem(old); } }, 'Punkt entfernen') : null);
  });

  function store() {
    const x = { ...old, id: old?.id || uid(), sec: st.sec, name: st.name.trim() };
    const put = (k, v) => { if (v == null || v === '' || v === false) delete x[k]; else x[k] = v; };
    put('sub', (st.sub || '').trim());
    put('at', st.sec === 'd' ? null : st.at);
    put('opt', st.opt);
    put('days', st.days.length === 7 ? null : st.days);
    put('link', st.link);
    put('arg', st.link ? st.arg : null);
    if (!old) x.since = p.date;
    const list = myPlan(), i = list.findIndex((y) => y.id === x.id);
    if (i >= 0) list[i] = x; else list.push(x);
    savePlan(list);
    if (open) open[x.sec] = true;
    haptic('success'); s.close(); render();
    const wd = weekdayIdx(p.date), next = [1, 2, 3, 4, 5, 6].find((n) => st.days.includes((wd + n) % 7));
    toast(old ? 'Gespeichert' : st.days.includes(wd) ? `„${x.name}“ hinzugefügt` : `Hinzugefügt. Steht ${next === 1 ? 'morgen' : `am ${fmtDate(addDays(p.date, next), { weekday: 'long' })}`} in der Liste.`);
  }
  return s;
}

/** Uhrzeit in 5-Minuten-Schritten oder über das Rad des iPhones. Gemerkt wird der Abstand zum Aufstehen oder Schlafen. */
function timeRow(p, st) {
  if (st.sec === 'd') return h('div', { class: 'off-row' }, h('div', { class: 'lab' }, 'Ohne Uhrzeit', h('small', null, 'irgendwann am Tag')));
  const morning = st.sec === 'm', base = morning ? p.wake : p.bed;
  const sub = h('small'), clock = h('b', { class: 'r', 'aria-hidden': 'true' });
  // Das Uhrzeitfeld liegt unsichtbar über der Anzeige: Antippen öffnet das Rad, der Text sieht überall gleich aus
  const input = h('input', { type: 'time', 'aria-label': 'Uhrzeit', onchange: () => {
    const t = timeToMin(input.value);
    if (t == null) return draw();
    st.at = ((morning ? t - base : base - t) + 2880) % 1440;
    if (st.at > MAX_AT) { st.at = 0; toast(morning ? 'Morgens geht es ab dem Aufstehen los' : 'Abends geht es bis zur Schlafenszeit'); }
    draw();
  } });
  function draw() {
    sub.textContent = morning ? (st.at ? `Aufstehen + ${st.at} Min.` : 'beim Aufstehen') : (st.at ? `Schlafen − ${st.at} Min.` : 'zur Schlafenszeit');
    input.value = clock.textContent = minToTime(morning ? base + st.at : base - st.at);
  }
  const step = (n) => { haptic(); st.at = Math.min(MAX_AT, Math.max(0, st.at + (morning ? n : -n))); draw(); };
  draw();
  return h('div', { class: 'off-row' }, h('div', { class: 'lab' }, 'Uhrzeit', sub),
    h('button', { class: 'st-btn', 'aria-label': '5 Minuten früher', onclick: () => step(-5) }, icon('minus')),
    h('div', { class: 'md-clock' }, clock, input),
    h('button', { class: 'st-btn', 'aria-label': '5 Minuten später', onclick: () => step(5) }, icon('plus')));
}

/* ---------- Mit Eintrag verbinden ---------- */
const linkGroups = () => [
  ['Morgen und Abend', [{ link: 'morning', name: 'Wiegen und Schlaf' }, { link: 'light', name: 'Morgenlicht' }, { link: 'evening', name: 'Abend-Check' }]],
  ['Tagesziele', [{ link: 'training', name: 'Training' }, { link: 'steps', name: 'Schritte' }, { link: 'protein', name: 'Eiweiß' }, { link: 'water', name: 'Wasser' }]],
  ['Essen und Trinken', [...meals().map((m) => ({ link: 'meal', arg: m.id, name: m.name })), { link: 'drink', arg: 500, name: '500 ml Wasser' }]],
  ['Supplements', supplements().map((x) => ({ link: 'supp', arg: x.id, name: x.name }))],
  ['Meditation und Dehnen', all('routines').map((r) => ({ link: 'routine', arg: r.id, name: r.name })).sort((a, b) => a.name.localeCompare(b.name, 'de'))],
];
function linkName(st) {
  if (!st.link) return null;
  if (st.link === 'creatine') return 'Kreatin';
  return linkGroups().flatMap(([, list]) => list).find((x) => x.link === st.link && (x.arg ?? null) === (st.arg ?? null))?.name || null;
}
function pickLink(st, onPick) {
  const s = sheet('Mit Eintrag verbinden', () => {
    const item = (x) => h('button', { class: 'li', onclick: () => { haptic(); s.close(); onPick(x); } }, h('span', { class: 'grow t' }, x.name),
      (x.link || null) === (st.link || null) && (x.arg ?? null) === (st.arg ?? null) ? icon('check', 'acc') : null);
    return h('div', null,
      h('p', { class: 'small muted mb' }, 'Der Punkt hakt sich ab, sobald der Eintrag da ist oder das Ziel erreicht wurde.'),
      h('div', { class: 'list' }, item({ link: null, arg: null, name: 'Nicht verbinden' })),
      linkGroups().filter(([, list]) => list.length).map(([title, list]) => h('div', null, h('div', { class: 'section-t' }, title), h('div', { class: 'list' }, list.map(item)))));
  });
}

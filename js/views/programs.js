// Trainingspläne (2.3.0): Planliste, Planseite, Karten für Training und „Heute“, Plan wechseln, pausieren und mehr Sätze freigeben.
import { h, icon, sheet, toast, haptic, confirmSheet, formSheet, chips, li, popMenu, iosSwitch } from '../ui.js';
import { get, put } from '../db.js';
import { fmt, fmtMax, todayStr, addDays, daysBetween, fmtDate, relDay, weekStart, WD } from '../util.js';
import { programs, programById, programName, activeProgramId, activeProgram, nextProgram, activate, scheduleProgram, createProgram, saveProgram, removeProgram,
  planDays, planState, planWeeks, planEnd, stageById, stageSets, dayItems, runMinutes, isRun, progOf, pausePlan, resumePlan, addDay, SKIP_DAYS } from '../core/programs.js';
import { exById, rirText, planMinutes, weekSessions, workouts, activeWorkout } from '../core/training.js';
import { releaseCheck, release, postpone, MIN_SLEEP } from '../core/release.js';
import { OFF_KINDS, endOff } from '../core/offtime.js';
import { MUSCLES } from '../data/exercises.js';
import { startWorkout, workoutSummary } from './training.js';
import { openImport } from './planfile.js';
import { startWeeks } from './planedit.js';
import { badge } from './common.js';
import { render, go, back } from '../router.js';

export const longDate = (d) => fmtDate(d, { weekday: 'short', day: 'numeric', month: 'long' });
const dayMonth = (d) => fmtDate(d, { day: 'numeric', month: 'long' });
const plural = (n, one, many) => `${fmt(n)} ${n === 1 ? one : many}`;
const pagePath = (id) => 'training/programm/' + id;
/** „Woche 3 von 12“, „Vorwoche“ … */
export const weekTitle = (ps) => ({ before: `Startet am ${dayMonth(ps.start)}`, pre: 'Vorwoche', run: `Woche ${ps.n} von ${ps.total}`, done: `${ps.total} Wochen geschafft` }[ps.state]);
const weekSub = (ps, days) => (ps.week ? [ps.stage.name, `${stageSets(days, ps.stage)} Sätze`].join(' · ') : null);

/** Belastung über die Wochen: ein Balken je Woche, Höhe nach Arbeitssätzen */
export function wave(ps, days = planDays(ps.p.id)) {
  const { cyc } = ps.p, sets = cyc.weeks.map((w) => stageSets(days, stageById(cyc, w.st)));
  const lo = Math.min(...sets), hi = Math.max(...sets), cur = ps.state === 'done' ? ps.total + 1 : ps.n;
  return h('div', { class: 'pg-wave', role: 'img', 'aria-label': `Arbeitssätze pro Woche: ${sets.join(', ')}` }, sets.map((v, i) => {
    const s = stageById(cyc, cyc.weeks[i].st);
    return h('i', { class: (i + 1 < cur ? 'past' : i + 1 === cur ? 'cur' : '') + (s.light || s.test ? ' light' : ''), style: { height: `${hi > lo ? 40 + ((v - lo) / (hi - lo)) * 60 : 70}%` } });
  }));
}

/* =================== Karten auf „Training“ und „Heute“ =================== */
/** Stand des Plans im Training. Ohne Wochenplanung nur der Name, und auch der nur, wenn es mehrere Pläne gibt. */
export function planCard() {
  const p = activeProgram(), ps = planState(p), nx = nextProgram();
  const next = nx ? h('button', { class: 'next-line', style: { padding: '0 4px 12px' }, onclick: () => { haptic(); go(pagePath(nx.id)); } }, h('span', null, `Ab ${longDate(nx.on)}: `, h('b', null, programName(nx.id))), icon('chev')) : null;
  if (!ps) {
    if (programs().length < 2) return next;
    return h('div', null, h('button', { class: 'next-line', style: { padding: '0 4px 12px' }, onclick: () => { haptic(); go(pagePath(p.id)); } }, h('span', null, 'Plan: ', h('b', null, p.name)), icon('chev')), next);
  }
  const days = planDays(p.id);
  return h('div', null,
    h('section', { class: 'hc tap', role: 'button', tabindex: '0', onclick: () => { haptic(); go(pagePath(p.id)); }, onkeydown: (e) => { if (e.key === 'Enter' && e.target === e.currentTarget) go(pagePath(p.id)); } },
      h('div', { class: 'hc-h', style: { color: 'var(--accent)' } }, icon('cal'), h('span', { class: 'tt' }, p.name), ps.state === 'done' || (ps.pause && !ps.pause.to) ? null : h('span', { class: 'meta' }, `bis ${fmtDate(ps.end, { day: 'numeric', month: 'short' })}`), h('span', { class: 'chev' }, icon('chev'))),
      h('div', { class: 'pg-now' }, h('div', { class: 'grow' }, h('div', { class: 'hc-name' }, weekTitle(ps)), weekSub(ps, days) ? h('div', { class: 'small muted' }, weekSub(ps, days)) : null), wave(ps, days)),
      ps.pause ? pauseRow(ps) : ps.week?.note ? h('div', { class: 'pg-note' }, icon('note'), h('span', null, ps.week.note)) : null,
      ps.state === 'done' ? h('button', { class: 'btn primary block mt', onclick: (e) => { e.stopPropagation(); planDone(p); } }, 'Wie geht es weiter?') : null),
    next);
}
/** Zeile, solange der Plan pausiert, mit Knopf zum Fortsetzen */
function pauseRow(ps) {
  const off = ps.pause.kind;
  return h('div', { class: 'pg-pause' }, icon('pauseLine'),
    h('div', { class: 'grow' }, h('b', null, 'Plan pausiert'), h('small', null, [off ? `wegen ${OFF_KINDS[off].label}` : `seit ${relDay(ps.pause.from).replace(/^[HG]/, (c) => c.toLowerCase())}`, ps.pause.to ? `bis ${fmtDate(ps.pause.to, { weekday: 'short', day: 'numeric', month: 'short' })}` : null].filter(Boolean).join(', '))),
    h('button', { class: 'btn sm', onclick: (e) => { e.stopPropagation(); haptic('success'); if (off) endOff(); else resumePlan(ps.p); toast(`Weiter mit ${weekTitle(planState(programById(ps.p.id)))}`); render(); } }, 'Fortsetzen'));
}
/** Zeile für eine Pause, die erst noch kommt */
function plannedPause(p) {
  const x = (p.cyc.pauses || []).find((y) => y.from > todayStr());
  return x ? h('div', { class: 'pg-pause' }, icon('pauseLine'),
    h('div', { class: 'grow' }, h('b', null, 'Pause geplant'), h('small', null, `${x.to ? '' : 'ab '}${fmtDate(x.from)}${x.to && x.to !== x.from ? ` bis ${fmtDate(x.to)}` : ''}`)),
    h('button', { class: 'btn sm', onclick: () => { haptic(); resumePlan(p); toast('Geplante Pause entfernt'); render(); } }, 'Entfernen')) : null;
}
/** Auf „Heute“: Inhalt der Trainingskarte, solange nur der Plan pausiert */
export function planPauseStatus() {
  const ps = planState();
  return ps?.pause && !ps.pause.kind ? pauseRow(ps) : null;
}

/** Untertitel einer Einheit: „6 Übungen · ca. 65 Min.“ oder „Locker · 20 Min.“ */
export function dayText(day) {
  if (isRun(day)) return [day.run.type, runMinutes(day) ? `${runMinutes(day)} Min.` : null, day.run.km ? `${fmtMax(day.run.km, 1)} km` : null].filter(Boolean).join(' · ');
  const n = dayItems(day).length, m = planMinutes(day);
  return n ? `${plural(n, 'Übung', 'Übungen')}${m ? ` · ca. ${m} Min.` : ''}` : 'Noch keine Übungen';
}
/** „4 × 8–12 · RIR 1–2“ */
export const itemText = (it) => [`${it.sets} × ${it.rmin}–${it.rmax}`, it.rir != null ? `RIR ${rirText(it)}` : null].filter(Boolean).join(' · ');

/** Einheiten dieser Woche mit Wochentag. Leer bei Plänen ohne feste Tage. */
export function weekCard() {
  const list = weekSessions(), today = todayStr();
  if (!list.length) return null;
  const done = list.filter((s) => s.done).length;
  return h('div', null,
    h('div', { class: 'section-t' }, `Diese Woche · ${done} von ${list.length}`),
    h('div', { class: 'list' }, list.map(({ day, date, done: w }) => h('button', { class: 'li', onclick: () => { haptic(); if (w) workoutSummary(w); else dayPreview(day); } },
      h('span', { class: 'pg-wd' + (date === today ? ' cur' : '') }, WD[day.wd]),
      h('div', { class: 'grow' }, h('div', { class: 't' + (w ? ' muted' : '') }, day.name), h('div', { class: 's' }, w ? `erledigt${w.date !== date ? ' am ' + fmtDate(w.date, { weekday: 'long' }) : ''}` : date < today ? `${dayText(day)} · offen` : dayText(day))),
      w ? h('span', { class: 'pg-ok' }, icon('check')) : h('span', { class: 'chev' }, icon('chev'))))));
}
/** Was steht in der Einheit? Mit den Werten dieser Woche, erst danach startet das Training. */
export function dayPreview(day) {
  const s = sheet(day.name, () => {
    const items = dayItems(day), ps = planState(programById(progOf(day)));
    return h('div', null,
      h('p', { class: 'small muted mb' }, [ps?.week ? `${weekTitle(ps)}, ${ps.stage.name}` : null, dayText(day)].filter(Boolean).join(' · ')),
      day.note ? h('p', { class: 'small mb', style: { color: '#D1D1D6', lineHeight: 1.45 } }, day.note) : null,
      items.length ? h('div', { class: 'card', style: { padding: '4px 16px' } }, items.map((it) => h('div', { class: 'kv' }, h('span', { class: 'ellipsis' }, exById(it.ex).name), h('span', { class: 'v', style: { whiteSpace: 'nowrap' } }, itemText(it))))) : null,
      h('button', { class: 'btn primary block', onclick: () => { s.close(); startWorkout(day.id); } }, icon(isRun(day) ? 'run' : 'play'), isRun(day) ? 'Lauf eintragen' : activeWorkout() ? 'Laufendes Training öffnen' : 'Training starten'),
      h('button', { class: 'btn ghost block mt-s', onclick: () => { s.close(); go('training/plan/' + day.id); } }, 'Bearbeiten'));
  });
  return s;
}

/* =================== Mehr Sätze freigeben =================== */
/** Vorschlag, wenn diese Woche eine Stufe beginnt, die erst nach Freigabe gilt. compact: nur eine Zeile, wenn Felix schon „Noch nicht“ gesagt hat */
export function gateCard({ home = false } = {}) {
  const ps = planState();
  if (!ps?.gate || ps.state !== 'run' || ps.pause) return null;
  const later = ps.p.cyc.later?.[ps.gate.id], asked = later && weekStart(later) === weekStart(todayStr());
  if (asked) return home ? null : h('button', { class: 'next-line', style: { padding: '0 4px 12px' }, onclick: () => { haptic(); openGate(); } }, h('span', null, `Stufe „${ps.gate.name}“ wartet auf `, h('b', null, 'deine Freigabe')), icon('chev'));
  const c = releaseCheck(ps), add = c.groups.reduce((a, g) => a + g.add, 0);
  return h('div', { class: 'card accent' },
    h('div', { class: 'row mb' }, h('span', { class: 'ico-badge', style: { color: '#000', background: 'var(--accent)' } }, icon('trend')),
      h('div', { class: 'grow' }, h('div', { class: 'bold' }, `Bereit für „${ps.gate.name}“?`), h('div', { class: 'small muted' }, `${add ? `${plural(add, 'Satz', 'Sätze')} mehr pro Woche. ` : ''}Bis du freigibst, bleibt „${ps.stage.name}“.`))),
    h('div', { class: 'grid2' },
      h('button', { class: 'btn primary sm', onclick: () => { haptic(); openGate(); } }, 'Prüfen'),
      h('button', { class: 'btn sm', onclick: () => { haptic(); postpone(ps.p.id, ps.gate.id); render(); } }, 'Noch nicht')));
}
export function openGate() {
  const ps = planState(), c = releaseCheck(ps);
  const on = new Map(c.groups.map((g) => [g.muscle, g.ok]));
  const line = (ok, title, sub) => h('div', { class: 'pg-check ' + (ok == null ? 'na' : ok ? 'ok' : 'bad') }, icon(ok == null ? 'info' : ok ? 'checkCircle' : 'alert'), h('div', null, h('b', null, title), h('small', null, sub)));
  const s = sheet(`Stufe „${c.to.name}“`, () => {
    const picked = c.groups.filter((g) => on.get(g.muscle));
    return h('div', null,
      line(c.sleep.ok, 'Schlaf', c.sleep.n ? `Ø ${fmtMax(c.sleep.avg, 1)} h in den letzten 7 Tagen, mindestens ${MIN_SLEEP} h` : `Keine Werte in den letzten 7 Tagen. Du brauchst im Schnitt ${MIN_SLEEP} h.`),
      line(c.joints.ok, 'Gelenke', c.joints.n ? `Schlechtester Wert nach dem Training: ${c.joints.worst} von 5, mindestens 4` : 'Noch kein Check nach dem Training. Schmerzen höchstens 3 von 10.'),
      c.groups.length ? h('div', null,
        h('div', { class: 'section-t' }, 'Mehr Sätze pro Woche'),
        h('div', { class: 'off-card', style: { marginTop: 0 } }, c.groups.map((g) => h('div', { class: 'off-row' },
          h('div', { class: 'lab' }, `${MUSCLES[g.muscle] || 'Weitere'} +${g.add}`, h('small', { class: g.ok ? '' : 'yellow' }, g.ok ? `Leistung gehalten bei ${g.good} von ${g.n} ${g.n === 1 ? 'Übung' : 'Übungen'}` : g.good + g.unknown >= Math.ceil(g.n * 0.8) ? 'Noch zu wenige Trainings zum Vergleichen' : `Leistung gefallen bei ${g.n - g.good - g.unknown} von ${g.n}`)),
          iosSwitch(`${MUSCLES[g.muscle] || 'Weitere'} steigern`, on.get(g.muscle), (v) => { on.set(g.muscle, v); s.refresh(); }))))) : null,
      h('p', { class: 'small muted', style: { margin: '0 4px 16px', lineHeight: 1.45 } }, c.sleep.ok === false || c.joints.ok === false ? 'Schlaf oder Gelenke sprechen gerade dagegen. Besser noch eine Woche warten.' : picked.length < c.groups.length ? 'Ausgeschaltete Muskeln bleiben auf der bisherigen Stufe.' : `Ab sofort gelten die Sätze und das RIR von „${c.to.name}“.`),
      h('button', { class: 'btn primary pill block off-cta', disabled: c.groups.length > 0 && !picked.length, onclick: () => {
        release(ps.p.id, c.to.id, c.groups.filter((g) => !on.get(g.muscle)).flatMap((g) => g.items));
        haptic('success'); s.close(); toast(`„${c.to.name}“ freigegeben`); render();
      } }, 'Freigeben'),
      h('button', { class: 'btn ghost block', onclick: () => { postpone(ps.p.id, c.to.id); s.close(); render(); } }, 'Noch nicht'));
  });
  return s;
}

/* =================== Planliste =================== */
export function plansView() {
  const act = activeProgramId(), nx = nextProgram();
  const list = [...programs()].sort((a, b) => (b.id === act) - (a.id === act));
  return {
    title: 'Trainingspläne', back: 'training',
    node: h('div', null,
      h('p', { class: 'small muted mb' }, 'Ein Plan ist aktiv. Jeder Plan hat eigene Gewichte, Verläufe und Rekorde.'),
      h('div', { class: 'list' }, list.map((p) => {
        const ps = planState(p), days = planDays(p.id);
        return h('button', { class: 'li', onclick: () => { haptic(); go(pagePath(p.id)); } },
          h('div', { class: 'grow' }, h('div', { class: 't' }, p.name), h('div', { class: 's' }, [plural(days.length, 'Einheit', 'Einheiten'), ps ? weekTitle(ps) : null].filter(Boolean).join(' · '))),
          p.id === act ? badge('Aktiv', 'g') : nx?.id === p.id ? badge(`ab ${fmtDate(nx.on, { day: 'numeric', month: 'short' })}`) : null,
          h('span', { class: 'chev' }, icon('chev')));
      })),
      h('button', { class: 'btn primary block mb', onclick: () => newProgram() }, icon('plus'), 'Neuer Plan'),
      h('button', { class: 'btn block', onclick: () => openImport() }, icon('cloud'), 'Plan aus Datei öffnen')),
  };
}
function newProgram() {
  const st = { copy: null };
  const name = h('input', { placeholder: 'z. B. 12 Wochen Aufbau', maxlength: '60' });
  const list = programs().filter((p) => planDays(p.id).length);
  const s = sheet('Neuer Plan', () => h('div', null,
    h('label', { class: 'field' }, h('span', null, 'Name'), name),
    list.length ? h('div', { class: 'field' }, h('span', null, 'Anfangen mit'),
      chips([{ value: null, label: 'Leer' }, ...list.map((p) => ({ value: p.id, label: `Kopie von ${p.name}` }))], st.copy, (v) => { st.copy = v; s.refresh(); }),
      h('div', { class: 'xs dim' }, st.copy ? 'Übungen, Sätze und Pausen werden übernommen. Gewichte und Rekorde starten neu.' : 'Du legst die Trainingstage selbst an.')) : null,
    h('button', { class: 'btn primary block mt', onclick: () => {
      if (!name.value.trim()) return toast('Bitte einen Namen eingeben');
      const p = createProgram({ name: name.value.trim(), copy: st.copy });
      haptic('success'); s.close(); setTimeout(() => go(pagePath(p.id)), 250);
    } }, 'Plan anlegen')));
  setTimeout(() => name.focus(), 350);
}

/* =================== Planseite =================== */
export function programView(route) {
  const p = programById(route.sub.split('/')[1]);
  if (!p || p.gone) return { title: 'Nicht gefunden', back: 'training/plaene', node: h('div', { class: 'empty' }, 'Diesen Plan gibt es nicht mehr.') };
  const days = planDays(p.id), ps = planState(p), act = activeProgramId() === p.id;
  return {
    title: p.name, back: 'training/plaene',
    actions: [h('button', { class: 'icon-btn', 'aria-label': 'Mehr zum Plan', 'aria-haspopup': 'menu', onclick: (e) => { haptic(); programMenu(e.currentTarget, p, act); } }, icon('more'))],
    node: h('div', null, activeCard(p, ps, act), weeksCard(p, ps, days), daysCard(p, ps, days), noteCard(p)),
  };
}
function programMenu(anchor, p, act) {
  popMenu(anchor, [
    { icon: 'edit', label: 'Umbenennen', onclick: () => formSheet('Plan umbenennen', [{ key: 'name', label: 'Name', value: p.name }], (v) => { if (!v.name.trim()) return false; saveProgram({ ...p, name: v.name.trim() }); render(); }) },
    { icon: 'note', label: 'Hinweise', onclick: () => editNote(p) },
    { icon: 'copy', label: 'Kopieren', onclick: () => { const c = createProgram({ name: `${p.name} (Kopie)`, copy: p.id }); toast('Kopie angelegt, Gewichte starten neu'); go(pagePath(c.id)); } },
    null,
    { icon: 'trash', label: 'Löschen', onclick: async () => {
      if (act) return toast('Das ist dein aktiver Plan. Wechsle erst zu einem anderen.', 3500);
      if (!await confirmSheet(`„${p.name}“ mit allen Trainingstagen löschen? Gespeicherte Trainings bleiben erhalten.`, { ok: 'Löschen', danger: true })) return;
      if (nextProgram()?.id === p.id) scheduleProgram(null);
      removeProgram(p.id); toast('Plan gelöscht'); back();
    } },
  ]);
}
function editNote(p) {
  formSheet('Hinweise zum Plan', [{ key: 'note', label: 'Zum Beispiel Aufwärmen oder Tempo', type: 'textarea', value: p.note || '' }], (v) => { saveProgram({ ...p, note: v.note.trim() }); render(); });
}
function noteCard(p) {
  if (!p.note) return null;
  return h('div', null, h('div', { class: 'section-t' }, 'Hinweise'), h('button', { class: 'card tap pg-text', onclick: () => editNote(p) }, p.note));
}

/** Aktiv, geplant oder nicht aktiv */
function activeCard(p, ps, act) {
  const nx = nextProgram();
  if (act) return nx ? h('div', { class: 'card tight small' }, 'Aktiv bis zum Wechsel am ', h('b', null, longDate(nx.on)), ` zu „${programName(nx.id)}“.`) : null;
  if (nx?.id === p.id) {
    return h('div', { class: 'card accent' },
      h('div', { class: 'bold' }, `Wird am ${longDate(nx.on)} aktiv`),
      h('p', { class: 'small muted', style: { margin: '4px 0 12px' } }, `Bis dahin gilt „${activeProgram().name}“. Die App wechselt von selbst.`),
      h('div', { class: 'grid2' }, h('button', { class: 'btn sm', onclick: () => { haptic(); setActive(p); } }, 'Jetzt wechseln'), h('button', { class: 'btn sm', onclick: () => { haptic(); scheduleProgram(null); render(); } }, 'Nicht wechseln')));
  }
  return h('button', { class: 'btn primary block mb', onclick: () => { haptic(); chooseActive(p, ps); } }, icon('check'), 'Diesen Plan aktiv machen');
}
function setActive(p) {
  activate(p.id); haptic('success'); toast(`„${p.name}“ ist jetzt aktiv`); render();
}
/** Liegt der Start in der Zukunft, kann der Wechsel von selbst passieren */
export function chooseActive(p, ps = planState(p)) {
  const today = todayStr();
  if (!ps || ps.start <= today) return setActive(p);
  const s = sheet('Wann wechseln?', () => h('div', null,
    h('p', { class: 'muted', style: { margin: '0 0 16px', lineHeight: 1.45 } }, `„${p.name}“ startet am ${longDate(ps.start)}. Bis dahin kannst du mit „${activeProgram().name}“ weitertrainieren.`),
    h('div', { class: 'col' },
      h('button', { class: 'btn primary block', onclick: () => { scheduleProgram(p.id, ps.start); haptic('success'); s.close(); toast(`Wechselt am ${longDate(ps.start)}`); render(); } }, `Am ${dayMonth(ps.start)} wechseln`),
      h('button', { class: 'btn block', onclick: () => { s.close(); setActive(p); } }, 'Jetzt schon wechseln'))));
}

function weeksCard(p, ps, days) {
  if (!ps) {
    return h('div', { class: 'card' },
      h('div', { class: 'bold' }, 'Wochen planen'),
      h('p', { class: 'small muted', style: { margin: '4px 0 12px', lineHeight: 1.45 } }, 'Für Pläne mit steigender und fallender Belastung: Sätze und RIR ändern sich dann jede Woche von selbst.'),
      h('button', { class: 'btn sm', onclick: () => { haptic(); startWeeks(p); } }, 'Einrichten'));
  }
  return h('div', null,
    h('div', { class: 'section-t' }, 'Wochen'),
    h('div', { class: 'hc' },
      h('div', { class: 'pg-now', style: { marginTop: 0 } }, h('div', { class: 'grow' }, h('div', { class: 'hc-name' }, weekTitle(ps)), weekSub(ps, days) ? h('div', { class: 'small muted' }, weekSub(ps, days)) : null), wave(ps, days)),
      ps.pause ? pauseRow(ps) : ps.week?.note ? h('div', { class: 'pg-note' }, icon('note'), h('span', null, ps.week.note)) : null,
      ps.pause ? null : plannedPause(p),
      h('div', { class: 'small muted', style: { marginTop: '12px' } }, spanText(ps)),
      h('div', { class: 'grid2 mt' },
        h('button', { class: 'btn sm', onclick: () => { haptic(); go('training/wochen/' + p.id); } }, 'Wochen ansehen'),
        ps.state === 'done' ? h('button', { class: 'btn sm primary', onclick: () => { haptic(); planDone(p); } }, 'Wie weiter?') : ps.pause ? null : h('button', { class: 'btn sm', onclick: () => { haptic(); openPause(p); } }, 'Pausieren'))));
}
/** „Woche 1 ab Mo., 4. Januar, Ende So., 28. März“ */
export function spanText(ps) {
  const pre = ps.start < ps.monday && ps.state !== 'done' ? `Start ${longDate(ps.start)}, erst eine Vorwoche. ` : '';
  return `${pre}Woche 1 ab ${longDate(ps.monday)}, Ende ${ps.pause && ps.pause.to == null ? 'verschiebt sich, solange die Pause läuft' : longDate(ps.end)}.`;
}

function daysCard(p, ps, days) {
  const move = (i) => { const l = [...days]; [l[i - 1], l[i]] = [l[i], l[i - 1]]; saveOrder(l); };
  const byWeekday = days.some((d) => d.wd != null);
  const list = byWeekday ? [...days].sort((a, b) => (a.wd ?? 9) - (b.wd ?? 9) || (a.order ?? 0) - (b.order ?? 0)) : days;
  return h('div', null,
    h('div', { class: 'section-t' }, 'Trainingstage'),
    list.length ? h('div', { class: 'list' }, list.map((d, i) => h('div', { class: 'li' },
      byWeekday ? h('span', { class: 'pg-wd' }, d.wd != null ? WD[d.wd] : '–') : null,
      h('button', { class: 'grow', style: { textAlign: 'left' }, onclick: () => { haptic(); go('training/plan/' + d.id); } },
        h('div', { class: 't' }, d.name), h('div', { class: 's' }, isRun(d) ? dayText(d) : `${plural((d.items || []).length, 'Übung', 'Übungen')} · ${plural(dayItems(d, ps).reduce((a, x) => a + (x.sets || 0), 0), 'Satz', 'Sätze')}`)),
      !byWeekday && i > 0 ? h('button', { class: 'icon-btn', 'aria-label': `${d.name} nach oben`, onclick: () => { haptic(); move(i); } }, icon('up')) : null,
      h('span', { class: 'chev' }, icon('chev')))))
      : h('div', { class: 'card small muted' }, 'Noch keine Trainingstage. Lege deine Einheiten an, zum Beispiel „Push A“ oder einen Lauf.'),
    h('div', { class: 'grid2 mb' },
      h('button', { class: 'btn', onclick: () => formSheet('Neuer Trainingstag', [{ key: 'name', label: 'Name', placeholder: 'z. B. Push A' }], (v) => {
        if (!v.name.trim()) return false;
        const d = addDay(p.id, { name: v.name.trim(), items: [] });
        setTimeout(() => go('training/plan/' + d.id), 250);
      }) }, icon('plus'), 'Training'),
      h('button', { class: 'btn', onclick: () => { haptic(); const d = addDay(p.id, { name: 'Lauf', kind: 'run', run: { type: 'Locker', min: 30 }, items: [] }); go('training/plan/' + d.id); } }, icon('run'), 'Lauf')),
    byWeekday ? null : days.length > 1 ? h('p', { class: 'xs muted', style: { margin: '0 4px 12px' } }, 'Die Reihenfolge bestimmt, was als Nächstes vorgeschlagen wird. Feste Wochentage stellst du im Trainingstag ein.') : null);
}
function saveOrder(list) {
  list.forEach((d, i) => { if (d.order !== i) put('plans', { ...get('plans', d.id), order: i }); });
  render();
}

/* =================== Pausieren, neu starten =================== */
const MAX_PAUSE = 60;
function openPause(p) {
  const today = todayStr(), st = { from: today, len: 7, open: true };
  const s = sheet('Plan pausieren', () => {
    const set = (patch) => { Object.assign(st, patch); s.refresh(); };
    const to = st.open ? null : addDays(st.from, st.len - 1);
    const ends = planEnd(planWeeks({ ...p, cyc: { ...p.cyc, pauses: [...(p.cyc.pauses || []), { from: st.from, to: to ?? today }] } }));
    const old = planEnd(planWeeks(p)), shift = Math.round(daysBetween(old, ends) / 7);
    const round = (ic, label, off, on) => h('button', { class: 'st-btn', 'aria-label': label, disabled: off, onclick: () => { haptic(); on(); } }, icon(ic));
    return h('div', { class: 'off-sheet' },
      h('div', { class: 'off-card', style: { marginTop: 0 } },
        h('div', { class: 'off-row' }, h('span', { class: 'lab' }, 'Ab'), h('input', { type: 'date', 'aria-label': 'Beginn', value: st.from, min: today, onchange: (e) => { if (e.target.value >= today) set({ from: e.target.value }); } })),
        h('div', { class: 'off-row' + (st.open ? ' dimmed' : '') }, h('div', { class: 'lab' }, 'Dauer', to ? h('small', null, `bis ${longDate(to)}`) : null),
          round('minus', 'Einen Tag weniger', st.open || st.len <= 1, () => set({ len: st.len - 1 })), h('b', { class: 'off-n' }, st.open ? '–' : plural(st.len, 'Tag', 'Tage')), round('plus', 'Einen Tag mehr', st.open || st.len >= MAX_PAUSE, () => set({ len: st.len + 1 }))),
        h('div', { class: 'off-row' }, h('div', { class: 'lab' }, 'Ende offen', h('small', null, 'Gilt, bis du „Fortsetzen“ tippst')), iosSwitch('Ende offen', st.open, (open) => set({ open })))),
      h('div', { class: 'off-lines' },
        h('div', { class: 'off-line' }, icon('check'), h('span', null, st.open ? 'Das Ende verschiebt sich um die Pause' : shift ? `Neues Ende: ${longDate(ends)}` : 'So kurz verschiebt sich nichts, die Woche zählt trotzdem')),
        h('div', { class: 'off-line' }, icon('check'), h('span', null, `Wochen beginnen immer montags. Ab ${SKIP_DAYS} Pausentagen wird die Woche wiederholt.`))),
      h('button', { class: 'btn primary pill block off-cta', onclick: () => { pausePlan(p, st.from, to); haptic('success'); s.close(); toast(st.from === today ? 'Plan pausiert' : 'Pause geplant'); render(); } }, 'Pausieren'));
  });
}
function planDone(p) {
  const s = sheet('Plan geschafft', () => h('div', null,
    h('p', { class: 'muted', style: { margin: '0 0 16px', lineHeight: 1.45 } }, 'Ohne neuen Start trainierst du mit den Grundwerten des Plans weiter. Deine Gewichte und Rekorde bleiben in jedem Fall.'),
    h('div', { class: 'col' },
      h('button', { class: 'btn primary block', onclick: () => { s.close(); startWeeks(p); } }, icon('refresh'), 'Plan neu starten'),
      h('button', { class: 'btn block', onclick: () => { s.close(); go('training/plaene'); } }, 'Anderen Plan wählen'),
      h('button', { class: 'btn ghost block', onclick: () => s.close() }, 'So weitermachen'))));
}

/** Auswahl des Plans für Verlauf und Rekorde. Nur sichtbar, wenn es zu mehreren Plänen Trainings gibt. */
export function programChips(value, onChange) {
  const ids = [...new Set([activeProgramId(), ...workouts().filter((w) => w.ex.length).map(progOf)])];
  return ids.length < 2 ? null : h('div', { class: 'mb' }, chips(ids.map((id) => ({ value: id, label: programName(id) })), value, onChange));
}


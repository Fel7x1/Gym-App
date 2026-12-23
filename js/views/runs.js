// Laufen (2.3.0): Lauf eintragen, Zusammenfassung und die Seite „Laufen“ mit Verlauf und Verbesserung.
import { h, icon, sheet, toast, haptic, confirmSheet, chips, li, empty } from '../ui.js';
import { put, del, get } from '../db.js';
import { fmt, fmtMax, num, uid, todayStr, relDay, fmtDate, fmtRange, parseDate, daysBetween, WD } from '../util.js';
import { RUN_TYPES, EASY, runs, pace, paceText, durText, runText, runWeeks, runFitness, runBests, previousRun } from '../core/runs.js';
import { planDays, isRun, runMinutes, activeProgramId, progOf, programName, planState, programById } from '../core/programs.js';
import { workouts, weekSessions, nextPlanDay } from '../core/training.js';
import { lineChart } from '../charts.js';
import { stretchSuggestion, openRoutine } from './mind.js';
import { cardHead } from './common.js';
import { render, go } from '../router.js';

const NAMES = { Locker: 'Lockerer Lauf', Lang: 'Langer Lauf', Tempo: 'Tempolauf', Intervalle: 'Intervalle' };
const EFFORT = ['', 'sehr leicht', 'sehr leicht', 'locker, du kannst in ganzen Sätzen reden', 'locker, du kannst in ganzen Sätzen reden', 'mittel', 'zügig, nur noch kurze Sätze', 'hart', 'hart', 'sehr hart', 'alles gegeben'];
const secs = (s) => { const t = Math.round(Math.abs(s)); return t < 60 ? `${t} Sekunden` : `${paceText(t)} Minuten`; };

/** Welcher geplante Lauf ist gemeint? Der offene in der Woche, der dem Datum am nächsten liegt, ohne feste Tage der nächste in der Reihenfolge. */
function dueRun(date) {
  const list = weekSessions(date).filter((s) => isRun(s.day) && !s.done).sort((a, b) => Math.abs(daysBetween(a.date, date)) - Math.abs(daysBetween(b.date, date)));
  if (list.length) return list[0].day;
  const next = nextPlanDay();
  return next?.wd == null && isRun(next) ? next : null;
}

/** Blatt „Lauf eintragen“. day: Lauf aus dem Plan, run: gespeicherter Lauf, der geändert wird */
export function openRun({ day = null, run = null } = {}) {
  const today = todayStr();
  if (!run && !day) day = dueRun(today);
  const r = run?.run, plan = planDays().filter(isRun);
  const minutes = r ? Math.floor(r.sec / 60) : day ? runMinutes(day) : null;
  const st = {
    date: run?.date || today, dayId: run ? run.dayId || null : day?.id || null, type: r?.type || day?.run.type || 'Locker', effort: r?.effort || null,
    km: r?.km != null ? fmtMax(r.km, 2) : '', min: minutes ?? '', sec: r ? r.sec % 60 || '' : '', hr: r?.hr ?? '', hrMax: r?.hrMax ?? '', note: run?.note || '',
  };
  const total = () => (num(st.min) || 0) * 60 + (num(st.sec) || 0);
  const live = h('div', { class: 'rn-pace' });
  const draw = () => { const km = num(st.km), t = total(); live.replaceChildren(km > 0 && t > 0 ? h('span', null, 'Tempo ', h('b', null, paceText(t / km)), ' pro km') : 'Mit Strecke und Zeit rechnet die App dein Tempo aus.'); };
  const input = (key, label, opt = {}) => h('input', { inputmode: 'numeric', value: st[key], 'aria-label': label, oninput: (e) => { st[key] = e.target.value; draw(); }, ...opt });
  // Felder einmal anlegen, damit beim Antippen von Art oder Anstrengung nichts Eingetipptes verloren geht
  const els = {
    km: input('km', 'Strecke in Kilometern', { inputmode: 'decimal', placeholder: day?.run.km ? fmtMax(day.run.km, 1) : '–' }),
    min: input('min', 'Minuten', { placeholder: '0' }), sec: input('sec', 'Sekunden', { placeholder: '00', maxlength: '2' }),
    hr: input('hr', 'Durchschnittlicher Puls', { placeholder: '–' }), hrMax: input('hrMax', 'Höchster Puls', { placeholder: '–' }),
    note: h('textarea', { placeholder: 'z. B. Strecke, Wetter, Beine schwer', oninput: (e) => { st.note = e.target.value; } }, st.note),
  };
  draw();
  const s = sheet(run ? 'Lauf ändern' : 'Lauf eintragen', () => h('div', null,
    day?.note && !run ? h('p', { class: 'small', style: { color: '#D1D1D6', margin: '0 0 14px', lineHeight: 1.45 } }, day.note) : null,
    h('div', { class: 'field' }, h('span', null, 'Art'), chips(RUN_TYPES.map((t) => ({ value: t, label: t })), st.type, (v) => { st.type = v; s.refresh(); })),
    h('div', { class: 'grid2' },
      h('label', { class: 'field' }, h('span', null, 'Strecke (km)'), els.km),
      h('div', { class: 'field' }, h('span', null, 'Zeit (Min. : Sek.)'), h('div', { class: 'rn-time' }, els.min, ':', els.sec))),
    live,
    h('div', { class: 'grid2' }, h('label', { class: 'field' }, h('span', null, 'Ø Puls (optional)'), els.hr), h('label', { class: 'field' }, h('span', null, 'Max. Puls'), els.hrMax)),
    h('div', { class: 'field' }, h('span', null, 'Anstrengung (1 bis 10)'),
      h('div', { class: 'rn-effort', role: 'group', 'aria-label': 'Anstrengung' }, Array.from({ length: 10 }, (_, i) => i + 1).map((n) => h('button', { class: st.effort === n ? 'on' : '', 'aria-pressed': String(st.effort === n), onclick: () => { haptic(); st.effort = st.effort === n ? null : n; s.refresh(); } }, n))),
      h('div', { class: 'xs dim' }, st.effort ? `${st.effort} = ${EFFORT[st.effort]}` : EASY.includes(st.type) ? 'Lockere Läufe sollten sich nach 3 bis 4 anfühlen.' : '1 = sehr leicht, 10 = alles gegeben')),
    h('label', { class: 'field' }, h('span', null, 'Datum'), h('input', { type: 'date', value: st.date, max: today, onchange: (e) => { if (e.target.value) st.date = e.target.value > today ? today : e.target.value; if (!run && plan.length) st.dayId = dueRun(st.date)?.id || null; s.refresh(); } })),
    plan.length ? h('div', { class: 'field' }, h('span', null, 'Einheit im Plan'), chips([...plan.map((d) => ({ value: d.id, label: plan.length > 1 && d.wd != null ? `${d.name} (${WD[d.wd]})` : d.name })), { value: null, label: 'Extra-Lauf' }], st.dayId, (v) => { st.dayId = v; s.refresh(); })) : null,
    h('label', { class: 'field' }, h('span', null, 'Notiz (optional)'), els.note),
    h('button', { class: 'btn primary block', onclick: save }, 'Speichern')));

  function save() {
    const km = num(st.km), sec = Math.round(total()), hr = Math.round(num(st.hr) || 0), hrMax = Math.round(num(st.hrMax) || 0);
    if (sec < 60) return toast('Bitte die Zeit eintragen');
    if ((num(st.sec) || 0) >= 60) return toast('Sekunden gehen nur bis 59');
    if (km != null && !(km > 0 && km <= 200)) return toast('Bitte die Strecke prüfen');
    if (km && (sec / km < 140 || sec / km > 1800)) return toast(`Tempo ${paceText(sec / km)} pro km kann nicht stimmen. Prüfe Strecke und Zeit.`, 3500);
    if ((hr && (hr < 50 || hr > 230)) || (hrMax && (hrMax < 50 || hrMax > 230))) return toast('Bitte den Puls prüfen');
    if (hr && hrMax && hrMax < hr) return toast('Der höchste Puls ist kleiner als der Durchschnitt');
    const d = st.dayId ? get('plans', st.dayId) : null;
    // Beginn und Ende: heute rückwärts ab jetzt, sonst mittags. Beim Ändern bleibt der Beginn stehen.
    const start = run && run.date === st.date ? run.start : st.date === today ? Date.now() - sec * 1000 : parseDate(st.date).getTime();
    const w = {
      ...run, id: run?.id || uid(), date: st.date, start, end: start + sec * 1000, kind: 'run', ex: [], note: st.note.trim(),
      name: d?.name || (run && !st.dayId === !run.dayId && run.run.type === st.type ? run.name : NAMES[st.type]), prog: d ? progOf(d) : run?.prog || activeProgramId(), dayId: st.dayId,
      run: { type: st.type, sec, ...(km ? { km } : {}), ...(hr ? { hr } : {}), ...(hrMax ? { hrMax } : {}), ...(st.effort ? { effort: st.effort } : {}) },
    };
    if (!run) { const ps = planState(programById(w.prog)); if (ps?.week) w.wk = { n: ps.n, total: ps.total, stage: ps.stage.name }; }
    put('workouts', w);
    haptic('success'); s.close(); render();
    if (run) toast('Lauf geändert'); else setTimeout(() => runDetail(w, { fresh: true }), 260);
  }
  return s;
}

/** Zum letzten Lauf derselben Art: was hat sich getan? */
function compareText(w) {
  const prev = previousRun(w);
  if (!prev) return null;
  const a = pace(w), b = pace(prev), when = `beim letzten Mal (${fmtDate(prev.date, { day: 'numeric', month: 'long' })})`;
  if (a && b && w.run.hr && prev.run.hr && Math.abs(w.run.hr - prev.run.hr) <= 20) {
    const d = (a * w.run.hr) / prev.run.hr - b;
    if (Math.abs(d) < 3) return { ok: true, text: `Bei gleichem Puls so schnell wie ${when}.` };
    return { ok: d < 0, text: `Bei gleichem Puls ${secs(d)} pro km ${d < 0 ? 'schneller' : 'langsamer'} als ${when}.` };
  }
  if (a && b) return Math.abs(a - b) < 1 ? { ok: true, text: `Gleiches Tempo wie ${when}.` } : { ok: a < b, text: `${secs(a - b)} pro km ${a < b ? 'schneller' : 'langsamer'} als ${when}.` };
  const d = w.run.sec - prev.run.sec;
  return Math.abs(d) < 30 ? null : { ok: d > 0, text: `${secs(d)} ${d > 0 ? 'länger' : 'kürzer'} als ${when}.` };
}
/** Neue Bestwerte durch diesen Lauf (ab dem zweiten) */
function newBests(w) {
  const old = runs().filter((x) => x.id !== w.id && (x.date < w.date || (x.date === w.date && x.start < w.start))), b = runBests(old);
  if (!old.length) return [];
  return [b.km && w.run.km > b.km.run.km ? 'Weiteste Strecke' : null, w.run.sec > b.sec.run.sec ? 'Längste Zeit' : null, b.pace && w.run.km >= 2 && pace(w) < pace(b.pace) ? 'Schnellstes Tempo' : null].filter(Boolean);
}

export function runDetail(w, { fresh = false } = {}) {
  const r = w.run, p = pace(w), cmp = compareText(w), best = newBests(w), date = fmtDate(w.date, { weekday: 'long', day: 'numeric', month: 'long' });
  const tile = (label, val, unit, sub) => h('div', { class: 'tile' }, h('div', { class: 'lbl' }, label), h('div', { class: 'val' }, val, unit ? h('small', null, unit) : null), sub ? h('div', { class: 'xs muted' }, sub) : null);
  const stretch = fresh ? (() => { try { return stretchSuggestion(w); } catch { return null; } })() : null;
  const hard = EASY.includes(r.type) && r.effort > 5;
  const s = sheet(fresh ? 'Zusammenfassung' : w.name, () => h('div', null,
    fresh ? h('div', { class: 'sum-hero' }, h('div', { class: 'done-ico' }, icon('checkCircle')), h('h2', null, `${w.name} geschafft`), h('div', { class: 'small muted' }, date))
      : h('div', { class: 'small muted mb' }, [date, r.type, w.prog !== activeProgramId() ? programName(progOf(w)) : null].filter(Boolean).join(' · ')),
    h('div', { class: 'sum-grid' },
      tile('Strecke', r.km ? fmtMax(r.km, 2) : '–', r.km ? 'km' : null), tile('Zeit', durText(r.sec), r.sec >= 3600 ? 'Std.' : 'Min.'),
      tile('Tempo', p ? paceText(p) : '–', p ? '/km' : null), tile('Ø Puls', r.hr || '–', null, r.hrMax ? `höchster ${r.hrMax}` : null)),
    best.length ? h('div', { class: 'hint up' }, icon('trophy'), h('span', null, `${best.join(', ')} bisher`)) : null,
    cmp ? h('div', { class: 'hint' + (cmp.ok ? ' up' : '') }, icon(cmp.ok ? 'trend' : 'info'), h('span', null, cmp.text)) : null,
    hard ? h('div', { class: 'hint warn' }, icon('info'), h('span', null, `Anstrengung ${r.effort} ist viel für einen lockeren Lauf. Lauf beim nächsten Mal etwas langsamer.`)) : r.effort ? h('div', { class: 'small muted', style: { margin: '10px 4px' } }, `Anstrengung ${r.effort} von 10, ${EFFORT[r.effort]}`) : null,
    w.note ? h('div', { class: 'card small', style: { whiteSpace: 'pre-wrap' } }, w.note) : null,
    stretch ? h('div', { class: 'card', style: { background: 'rgba(0,169,159,.16)' } },
      h('div', { class: 'row' }, h('span', { class: 'ico-badge', style: { background: 'var(--teal)', color: '#fff' } }, icon('leaf')),
        h('div', { class: 'grow' }, h('div', { class: 'bold' }, stretch.name), h('div', { class: 'small muted' }, `Passend zum Laufen · ca. ${fmt(stretch.min)} Min., mit Stimme`))),
      h('button', { class: 'btn primary block mt', style: { background: 'var(--teal)', color: '#fff' }, onclick: () => { s.close(); openRoutine(stretch.id); } }, icon('play'), 'Jetzt dehnen')) : null,
    fresh ? h('button', { class: 'btn primary block mt', onclick: () => s.close() }, 'Fertig')
      : h('div', { class: 'grid2 mt' },
        h('button', { class: 'btn', onclick: () => { s.close(); openRun({ run: w }); } }, icon('edit'), 'Ändern'),
        h('button', { class: 'btn danger', onclick: async () => { if (await confirmSheet('Diesen Lauf löschen?', { ok: 'Löschen', danger: true })) { del('workouts', w.id); s.close(); render(); } } }, icon('trash'), 'Löschen'))));
  return s;
}

/* =================== Seite „Laufen“ =================== */
/** Satz zur Verbesserung oder was dafür noch fehlt */
function fitnessText(f) {
  if (f?.from == null) return null;
  const d = f.to - f.from;
  return Math.abs(d) < 3 ? `Bei Puls ${f.hr} läufst du so schnell wie am Anfang.` : `Bei Puls ${f.hr} läufst du ${secs(d)} pro km ${d < 0 ? 'schneller' : 'langsamer'} als am Anfang.`;
}
function weekBars(weeks) {
  const useKm = weeks.some((w) => w.km > 0), val = (w) => (useKm ? w.km : w.min), hi = Math.max(1, ...weeks.map(val));
  return h('div', { class: 'wbars rn-bars', style: { gridTemplateColumns: `repeat(${weeks.length}, 1fr)`, marginTop: '16px' }, role: 'img', 'aria-label': `${useKm ? 'Kilometer' : 'Minuten'} pro Woche: ${weeks.map((w) => fmtMax(val(w), 1)).join(', ')}` },
    weeks.map((w, i) => h('button', { class: 'wbar' + (i === weeks.length - 1 ? ' cur' : ''), onclick: () => { haptic(); toast(`${fmtRange(w.dates[0], w.dates[6])}: ${w.n ? `${w.n} ${w.n === 1 ? 'Lauf' : 'Läufe'}, ${w.km ? fmtMax(w.km, 1) + ' km, ' : ''}${fmt(w.min)} Min.` : 'kein Lauf'}`); } },
      h('span', { class: 'wv' }, val(w) ? fmtMax(val(w), useKm ? 1 : 0) : '–'), h('i', { style: { height: `${val(w) ? 10 + (val(w) / hi) * 86 : 0}px` } }), h('span', { class: 'wk' }, 'KW' + w.kw))));
}
export function runsView() {
  const list = runs(), weeks = runWeeks(8), cur = weeks.at(-1), f = runFitness(list), text = fitnessText(f), b = runBests(list);
  const bestRow = (label, w, val) => (w ? h('button', { class: 'kv', style: { width: '100%', textAlign: 'left' }, onclick: () => { haptic(); runDetail(w); } }, h('span', null, label, h('span', { class: 'xs muted', style: { display: 'block' } }, relDay(w.date))), h('span', { class: 'v' }, val)) : null);
  return {
    title: 'Laufen', back: 'training',
    node: h('div', null,
      h('button', { class: 'btn primary block mb', onclick: () => { haptic(); openRun(); } }, icon('plus'), 'Lauf eintragen'),
      !list.length ? empty('run', 'Noch kein Lauf eingetragen.') : h('div', null,
        h('div', { class: 'hc' },
          cardHead('run', 'Diese Woche', 'var(--accent)', null, false),
          h('div', { class: 'grid3', style: { marginTop: '10px' } }, [[fmtMax(cur.km, 1), 'Kilometer'], [fmt(cur.min), 'Minuten'], [fmt(cur.n), cur.n === 1 ? 'Lauf' : 'Läufe']].map(([v, l]) => h('div', null, h('div', { class: 'r', style: { fontSize: '22px', fontWeight: 700 } }, v), h('div', { class: 'xs muted' }, l)))),
          weekBars(weeks)),
        h('div', { class: 'hc' },
          cardHead('trend', 'Verbesserung', 'var(--accent)', null, false),
          text ? h('div', null, h('p', { style: { fontSize: '17px', fontWeight: 600, margin: '8px 0 12px', lineHeight: 1.35 } }, text),
            lineChart([{ points: byDay(f.points), color: 'var(--accent)', dots: true }], { flip: true, format: paceText, hint: `Tempo pro km, umgerechnet auf Puls ${f.hr}. Höher ist schneller.` }))
            : h('p', { class: 'small muted', style: { margin: '8px 0 0', lineHeight: 1.45 } }, `Ab 4 Läufen mit Strecke und Puls siehst du hier, ob du bei gleichem Puls schneller wirst. Bisher ${f?.points.length || 0}.`)),
        h('div', { class: 'section-t' }, 'Bestwerte'),
        h('div', { class: 'card', style: { padding: '4px 16px' } }, bestRow('Weiteste Strecke', b.km, b.km && `${fmtMax(b.km.run.km, 2)} km`), bestRow('Längste Zeit', b.sec, b.sec && durText(b.sec.run.sec)), bestRow('Schnellstes Tempo (ab 2 km)', b.pace, b.pace && `${paceText(pace(b.pace))} /km`)),
        h('div', { class: 'section-t' }, 'Läufe'),
        h('div', { class: 'list' }, [...list].reverse().slice(0, 40).map((w) => runRow(w))))),
  };
}
/** Zwei Läufe an einem Tag: der bessere zählt fürs Diagramm */
function byDay(points) {
  const m = new Map();
  for (const { w, y } of points) if (!m.has(w.date) || y < m.get(w.date).y) m.set(w.date, { x: w.date, y, note: runText(w) });
  return [...m.values()];
}
/** Lauf als Listenzeile (Verlauf) */
export const runRow = (w) => li({ icon: 'run', title: w.name, sub: `${relDay(w.date)} · ${runText(w)}`, right: w.run.hr ? h('span', { class: 'small muted num' }, `Puls ${w.run.hr}`) : null, onclick: () => runDetail(w) });

/** Karte „Laufen“ für Training und Fortschritt. Nur, wenn schon gelaufen wurde. */
export function runCard() {
  if (!workouts().some(isRun)) return null;
  const [prev, cur] = runWeeks(2), text = fitnessText(runFitness());
  return h('button', { class: 'hc', onclick: () => { haptic(); go('training/laufen'); } },
    cardHead('run', 'Laufen', 'var(--accent)', 'diese Woche'),
    h('div', { class: 'grid3', style: { marginTop: '10px' } }, [[`${fmtMax(cur.km, 1)} km`, 'Strecke', prev.km ? `letzte Woche ${fmtMax(prev.km, 1)}` : null], [`${fmt(cur.min)} Min.`, 'Zeit', prev.min ? `letzte Woche ${fmt(prev.min)}` : null], [fmt(cur.n), cur.n === 1 ? 'Lauf' : 'Läufe', prev.n ? `letzte Woche ${fmt(prev.n)}` : null]].map(([v, l, d]) =>
      h('div', null, h('div', { class: 'r', style: { fontSize: '22px', fontWeight: 700 } }, v), h('div', { class: 'xs muted' }, l), d ? h('div', { class: 'xs dim' }, d) : null))),
    text ? h('div', { class: 'small', style: { marginTop: '10px', color: '#D1D1D6' } }, text) : null);
}

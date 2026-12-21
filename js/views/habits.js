// Gewohnheiten-Kalender (2.1.0): Serie, Monatsansicht, Tagesblatt und Monatsbilanz.
// Alles kommt aus den normalen Einträgen, hier muss nichts zusätzlich abgehakt werden.
import { h, svgEl, icon, sheet, toast, haptic, li } from '../ui.js';
import { day, updDay } from '../db.js';
import { todayStr, parseDate, fmtDate, fmt, fmtMax, weekdayIdx, lastNDates, WD } from '../util.js';
import { habitIndex, creatineList, HABITS } from '../core/habits.js';
import { OFF_KINDS, offPeriods, offRun, offText, setOff, clearOff, endOff } from '../core/offtime.js';
import { lifestyle, targets, profile, stepsGoal } from '../core/settings.js';
import { openSteps, openSleep } from './lifestyle.js';
import { openNutritionOn } from './nutrition.js';
import { workoutSummary } from './training.js';
import { cardHead } from './common.js';
import { render, go } from '../router.js';

const monthOf = (date) => date.slice(0, 7);
const shiftMonth = (m, n) => { const d = parseDate(m + '-01'); d.setMonth(d.getMonth() + n); return monthOf(todayStr(d)); };
const monthDates = (m) => { const [y, mo] = m.split('-').map(Number); return Array.from({ length: new Date(y, mo, 0).getDate() }, (_, i) => `${m}-${String(i + 1).padStart(2, '0')}`); };
const nDays = (n) => `${fmt(n)} ${n === 1 ? 'Tag' : 'Tage'}`;

let month = null; // angezeigter Monat, null = aktueller

/** Von „Heute“ oder aus der Suche öffnen: immer mit dem aktuellen Monat */
export function openHabits() { month = null; go('gewohnheiten'); }

/** Kleiner Ring, auf Wunsch mit Text in der Mitte */
function ring(size, stroke, frac, color, center) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const svg = svgEl('svg', { viewBox: `0 0 ${size} ${size}`, width: size, height: size, 'aria-hidden': 'true' });
  const base = { cx: size / 2, cy: size / 2, r, fill: 'none', 'stroke-width': stroke };
  svg.append(svgEl('circle', { ...base, stroke: 'rgba(118,118,128,.32)' }));
  if (frac > 0) svg.append(svgEl('circle', { ...base, stroke: color, 'stroke-linecap': frac > .9 && frac < 1 ? 'butt' : 'round', 'stroke-dasharray': `${Math.min(1, frac) * c} ${c}`, transform: `rotate(-90 ${size / 2} ${size / 2})` }));
  return h('span', { class: 'hb-ring', style: { width: size + 'px', height: size + 'px' } }, svg, center ? h('span', { class: 'r' }, center) : null);
}
const offIcon = (kind) => icon(OFF_KINDS[kind].icon);

/* =================== Seite =================== */
export function habitsView() {
  const ix = habitIndex();
  const cur = monthOf(ix.today);
  if (!month) month = cur;
  return {
    title: 'Gewohnheiten', back: 'heute',
    actions: [h('button', { class: 'icon-btn', 'aria-label': 'So wird gezählt', onclick: () => openRules(ix) }, icon('info'))],
    node: h('div', { class: 'hb' }, streakCard(ix), monthCard(ix, cur), balanceCard(ix, cur)),
  };
}

function streakCard(ix) {
  const s = ix.streak(), t = ix.day(ix.today);
  return h('section', { class: 'hc hb-streak' },
    h('span', { class: 'hb-flame' }, icon('flame')),
    h('div', { class: 'grow' },
      h('div', { class: 'hb-n' }, fmt(s.cur), h('span', null, ` ${s.cur === 1 ? 'Tag' : 'Tage'} in Folge`)),
      h('div', { class: 'small muted' }, `mind. ${ix.need} von ${ix.total} · Rekord ${fmt(s.best)}`)),
    h('button', { class: 'hb-today', 'aria-label': t.off ? `Heute ${OFF_KINDS[t.off].label}` : `Heute ${t.ok} von ${ix.total}`, onclick: () => { haptic(); openHabitDay(ix.today); } },
      t.off ? h('span', { class: 'hb-offring' }, offIcon(t.off)) : ring(52, 6, t.ok / ix.total, 'var(--accent)', `${t.ok}/${ix.total}`)));
}

function monthCard(ix, cur) {
  // Zurück bis zum ersten Eintrag, nach vorn nur, wenn ein eingetragener Zeitraum in den nächsten Monat reicht
  const ends = offPeriods().map((p) => p.to || p.from);
  const min = ix.first ? monthOf(ix.first) : cur, max = ends.reduce((m, d) => (monthOf(d) > m ? monthOf(d) : m), cur);
  if (month < min) month = min;
  if (month > max) month = max;
  const dates = monthDates(month);
  const nav = (n, label, off) => h('button', { class: 'glass', 'aria-label': label, disabled: off, onclick: () => { haptic(); month = shiftMonth(month, n); render(); } }, icon(n < 0 ? 'left' : 'right'));
  const legend = (cls, label) => h('span', null, h('i', { class: 'hb-dot ' + cls }), label);
  return h('section', { class: 'hc' },
    h('div', { class: 'hb-m' }, h('h2', { 'aria-live': 'polite' }, fmtDate(dates[0], { month: 'long', year: 'numeric' })), nav(-1, 'Voriger Monat', month <= min), nav(1, 'Nächster Monat', month >= max)),
    h('div', { class: 'hb-grid hb-wd', 'aria-hidden': 'true' }, WD.map((w) => h('span', null, w))),
    h('div', { class: 'hb-grid' }, dates.map((d, i) => cell(ix, d, i === 0 ? weekdayIdx(d) + 1 : null))),
    h('div', { class: 'hb-legend' }, legend('full', `alle ${ix.total}`), legend('good', ix.need === ix.total - 1 ? String(ix.need) : `${ix.need}–${ix.total - 1}`), legend('low', `0–${ix.need - 1}`), legend('off', 'krank / Pause')),
    ix.first ? null : h('p', { class: 'small muted', style: { margin: '10px 0 0' } }, 'Sobald du etwas einträgst, füllt sich der Kalender.'));
}

function cell(ix, date, col) {
  const x = ix.day(date), num = Number(date.slice(8)), future = date > ix.today;
  // Heute behält den weißen Ring und färbt sich erst, wenn genug geschafft ist
  const st = x.isToday && x.state === 'low' ? 'open' : x.state;
  const label = `${fmtDate(date, { day: 'numeric', month: 'long' })}: ${x.off ? OFF_KINDS[x.off].label : x.rows.length ? `${x.ok} von ${ix.total}` : 'keine Daten'}${x.isToday ? ', heute' : ''}`;
  return h('button', {
    class: `hb-c ${st}${x.isToday ? ' today' : ''}${future ? ' future' : ''}`, 'aria-label': label, disabled: st === 'none',
    style: col ? { gridColumnStart: String(col) } : null, onclick: () => { haptic(); openHabitDay(date); },
  }, num, x.off ? offIcon(x.off) : null);
}

function balanceCard(ix, cur) {
  const m = ix.month(monthDates(month));
  const name = fmtDate(month + '-01', { month: 'long' });
  const offN = monthDates(month).filter((d) => d <= ix.today && ix.day(d).off).length;
  return h('section', { class: 'hc' },
    h('h2', { class: 'hb-h' }, month === cur ? `${name} bisher` : name),
    m.n ? h('div', { class: 'hb-rings', style: { gridTemplateColumns: `repeat(${ix.total}, minmax(0, 1fr))` } }, m.per.map((x) => h('div', { 'aria-label': `${x.name}: ${x.ok} von ${x.n} Tagen` },
      ring(44, 5, x.ok / x.n, x.color), h('span', { class: 'n' }, x.short), h('span', { class: 'd r' }, `${x.ok}/${x.n}`)))) : null,
    h('p', { class: 'small muted', style: { margin: m.n ? '14px 0 0' : '6px 0 0' } },
      !m.n ? 'Noch kein abgeschlossener Tag in diesem Monat.'
        : m.missed.length ? `Am häufigsten gefehlt: ${m.missed.map((x) => `${x.short} ${x.miss}×`).join(', ')}` : 'Bisher hat nichts gefehlt.'),
    offN ? h('p', { class: 'small muted', style: { margin: '4px 0 0' } }, `${nDays(offN)} krank oder Pause ${offN === 1 ? 'zählt' : 'zählen'} nicht mit.`) : null);
}

/* =================== Tagesblatt =================== */
export function openHabitDay(date) {
  let choose = false;
  const title = (date === todayStr() ? 'Heute, ' + fmtDate(date, { day: 'numeric', month: 'long' }) : fmtDate(date, { weekday: 'long', day: 'numeric', month: 'long' }));
  const redraw = () => s.refresh();
  const s = sheet(title, (api) => {
    const ix = habitIndex(), x = ix.day(date);
    return x.off ? offDay(date, x.off, api) : dayBody(ix, x, api);
  }, { onClose: () => document.removeEventListener('app:render', redraw) });
  // Wird aus dem Blatt heraus etwas nachgetragen, zeigt es danach gleich den neuen Stand
  document.addEventListener('app:render', redraw);
  return s;

  function dayBody(ix, x, api) {
    const all = x.ok === ix.total;
    return h('div', null,
      h('div', { class: 'hb-sum', style: { color: all ? 'var(--accent)' : x.ok >= ix.need ? '#7EE29B' : '#AEAEB2' } },
        all ? `Alle ${ix.total} geschafft` : `${x.ok} von ${ix.total}${x.isToday ? ' · Tag läuft noch' : ' geschafft'}`),
      h('div', { class: 'hb-bar', 'aria-hidden': 'true' }, x.rows.map((r) => h('i', { class: r.st }))),
      h('div', { class: 'hb-rows' }, x.rows.map((r) => row(r, x, api))),
      choose
        ? h('div', { class: 'grid2 mt' }, Object.entries(OFF_KINDS).map(([kind, k]) => h('button', { class: 'btn', onclick: () => {
          setOff({ kind, from: date, to: date });
          haptic('success'); toast(kind === 'krank' ? 'Als krank eingetragen' : 'Als Pause eingetragen'); render();
        } }, icon(k.icon), k.label)))
        : h('button', { class: 'hb-quiet', onclick: () => { haptic(); choose = true; api.refresh(); } }, 'Krank oder Pause eintragen'));
  }
  function offDay(d, kind, api) {
    const run = offRun(d);
    return h('div', null,
      h('div', { class: 'hb-sum hb-offsum' }, offIcon(kind), [OFF_KINDS[kind].label, run.len === 1 ? null : offText(run)].filter(Boolean).join(' · ')),
      h('p', { class: 'muted', style: { margin: '10px 0 18px', lineHeight: 1.45 } }, 'Der Tag zählt nicht mit. Deine Serie läuft danach weiter und die Monatsbilanz lässt ihn aus.'),
      h('button', { class: 'btn block', onclick: () => {
        if (run.to == null && d === todayStr()) endOff(); else clearOff(d); // bei „Ende offen“ ginge es sonst morgen weiter
        choose = false;
        haptic(); toast('Markierung entfernt');
        if (!habitIndex().day(d).rows.length) api.close(); // geplanter Tag in der Zukunft: sonst nichts zu zeigen
        render();
      } }, 'Markierung entfernen'));
  }
}

function row(r, x, api) {
  const act = rowAction(r, x, api);
  const status = { ok: ['check', 'geschafft'], miss: ['x', 'gefehlt'], open: ['clock', 'noch offen'] }[r.st];
  return h(act ? 'button' : 'div', { class: 'hb-row', onclick: act ? () => { haptic(); act(); } : null },
    h('span', { class: 'hb-st ' + r.st, role: 'img', 'aria-label': status[1] }, icon(status[0])),
    h('span', { class: 'grow' }, h('span', { class: 't' }, r.name), h('span', { class: 's' }, r.detail)),
    r.gap ? h('span', { class: 'hb-gap r' + (r.st === 'miss' ? ' miss' : '') }, r.gap) : null,
    act ? h('span', { class: 'chev' }, icon('chev')) : null);
}
/** Antippen einer Zeile: Wert ansehen oder nachtragen */
function rowAction(r, x, api) {
  const date = x.date;
  const leave = (fn) => () => { api.close(); fn(); };
  if (r.k === 'steps') return () => openSteps(date);
  if (r.k === 'sleep') return () => openSleep(date);
  if (r.k === 'protein') return leave(() => openNutritionOn(date));
  if (r.k === 'creatine') return () => {
    const list = creatineList(), taken = day(date).supps || {}, on = r.st !== 'ok';
    updDay(date, { supps: { ...taken, ...Object.fromEntries((on ? list.slice(0, 1) : list).map((s) => [s.id, on])) } });
    toast(on ? 'Kreatin abgehakt' : 'Häkchen entfernt'); render();
  };
  if (r.workouts) return () => workoutSummary(r.workouts[r.workouts.length - 1]);
  return x.isToday ? leave(() => go('training')) : null;
}

/* =================== So wird gezählt =================== */
function openRules(ix) {
  const l = lifestyle(), days = Number(profile().days) || 0, rest = Math.max(0, 7 - days);
  const color = (k) => HABITS.find((x) => x.k === k).color;
  const s = sheet('So wird gezählt', () => {
    const to = (path) => () => { haptic(); s.close(); go(path); };
    return h('div', null,
      h('p', { class: 'muted', style: { margin: '0 0 14px', lineHeight: 1.45 } }, `Der Kalender liest deine normalen Einträge. Ein Tag zählt für die Serie, wenn mindestens ${ix.need} von ${ix.total} geschafft sind.`),
      h('div', { class: 'list' },
        li({ icon: 'pill', color: color('creatine'), title: 'Kreatin', sub: creatineList().length ? 'Häkchen bei den Supplements' : 'Lege Kreatin als Supplement an, dann zählt es mit', onclick: to('mehr/supplements') }),
        li({ icon: 'steps', color: color('steps'), title: `Schritte: ${fmt(stepsGoal())}`, sub: 'Dein Schrittziel', onclick: to('mehr/schlaf') }),
        li({ icon: 'moon', color: color('sleep'), title: `Schlaf: ${fmtMax(l.sleepGoal, 1)} Stunden`, sub: 'Dein Schlafziel', onclick: to('mehr/schlaf') }),
        li({ icon: 'food', color: color('protein'), title: `Eiweiß: ${fmt(targets().p)} g`, sub: 'Dein Eiweißziel', onclick: to('mehr/profil') }),
        li({ icon: 'dumbbell', color: color('training'), title: `Training: ${days} ${days === 1 ? 'Tag' : 'Tage'} pro Woche`, sub: rest ? `${rest} ${rest === 1 ? 'Ruhetag ist' : 'Ruhetage sind'} pro Woche frei, erst weitere Tage ohne Training fehlen` : 'Jeder Tag ohne Training fehlt', onclick: to('mehr/profil') })),
      h('p', { class: 'xs muted', style: { margin: '0 4px', lineHeight: 1.45 } }, 'Heute unterbricht die Serie nie, der Tag läuft ja noch. Änderst du ein Ziel, gilt es ab diesem Tag, ältere Tage bleiben, wie sie waren. Tippe im Kalender auf einen Tag, um etwas nachzutragen.'));
  });
}

/* =================== Karte auf „Heute“ =================== */
export function habitCard() {
  const ix = habitIndex(), s = ix.streak(), t = ix.day(ix.today);
  if (!ix.first) return null; // ganz neue App: erst zeigen, wenn es etwas zu zählen gibt
  return h('section', { class: 'hc tap', role: 'button', tabindex: '0', onclick: () => { haptic(); openHabits(); }, onkeydown: (e) => { if (e.key === 'Enter') openHabits(); } },
    cardHead('cal', 'Gewohnheiten', 'var(--mint)', t.off ? null : `Heute ${t.ok} von ${ix.total}`),
    h('div', { class: 'row', style: { marginTop: '10px', gap: '14px' } },
      h('div', { class: 'grow' }, h('div', { class: 'hc-name r' }, nDays(s.cur)), h('div', { class: 'small muted' }, 'in Folge')),
      h('div', { class: 'hb-week', 'aria-hidden': 'true' }, lastNDates(7, ix.today).map((d) => {
        const x = ix.day(d);
        return h('span', null, WD[weekdayIdx(d)], h('i', { class: `hb-dot ${x.isToday && x.state === 'low' ? 'open' : x.state}${x.isToday ? ' today' : ''}` }, x.off ? offIcon(x.off) : null));
      }))));
}

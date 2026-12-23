// Krank oder Pause (2.1.0): Blatt zum Eintragen und die Anzeige, solange etwas eingetragen ist.
// Bewusst versteckt: nur über „…“ im Training und unten im Tagesblatt des Gewohnheiten-Kalenders.
import { h, icon, sheet, toast, haptic, iosSwitch } from '../ui.js';
import { todayStr, addDays, daysBetween, fmtDate } from '../util.js';
import { OFF_KINDS, offRun, offText, plannedOff, withOff, withoutOff, setOff, clearOff, endOff } from '../core/offtime.js';
import { habitIndex } from '../core/habits.js';
import { nextPlanDay } from '../core/training.js';
import { activeProgram, planState, SKIP_DAYS } from '../core/programs.js';
import { render } from '../router.js';

const shortDate = (d) => fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short' });
const nDays = (n) => `${n} ${n === 1 ? 'Tag' : 'Tage'}`;
const MAX_DAYS = 30;

/** „Wieder fit“ / „Weiter geht’s“: Ab heute zählt alles wieder */
function finish() {
  endOff();
  haptic('success');
  const next = nextPlanDay();
  toast(next ? `Willkommen zurück. ${next.name} steht an.` : 'Willkommen zurück.');
  render();
}
const backButton = (kind) => h('button', { class: 'btn tc-btn', style: { minHeight: '44px', fontSize: '16px' }, onclick: (e) => { e.stopPropagation(); finish(); } }, OFF_KINDS[kind].back);

/** Inhalt der Trainingskarte, solange krank/Pause gilt. Sonst null. */
export function offStatus(date = todayStr()) {
  const run = offRun(date);
  if (!run) return null;
  const next = nextPlanDay();
  const k = OFF_KINDS[run.kind];
  return h('div', { class: 'row', style: { marginTop: '10px', gap: '12px' } },
    h('div', { class: 'grow' },
      h('div', { class: 'hc-name off-name' }, icon(k.icon), k.label),
      h('div', { class: 'small muted' }, [offText(run), next ? `${next.name} wartet` : null].filter(Boolean).join(' · '))),
    backButton(run.kind));
}
/** Karte oben im Training. Antippen öffnet das Blatt zum Ändern. */
export function offCard() {
  const body = offStatus();
  if (body) return h('section', { class: 'hc tap', role: 'button', tabindex: '0', style: { paddingTop: '6px' }, onclick: () => { haptic(); openOff(); }, onkeydown: (e) => { if (e.key === 'Enter' && e.target === e.currentTarget) openOff(); } }, body);
  const p = plannedOff();
  if (!p) return null;
  return h('button', { class: 'next-line', style: { paddingTop: 0, paddingBottom: '12px' }, onclick: () => { haptic(); openOff(p); } },
    h('span', null, `${OFF_KINDS[p.kind].label} geplant `, h('b', null, p.from === addDays(todayStr(), 1) ? 'ab morgen' : `ab ${shortDate(p.from)}`)), icon('chev'));
}

/** Was passiert mit den Wochen des Plans? */
function planLine(st, before, after) {
  if (!st.plan) return `Der Trainingsplan läuft weiter und endet am ${shortDate(before.end)}`;
  if (st.open) return 'Dein Trainingsplan pausiert mit, das Ende verschiebt sich um die Pause';
  if (after.end === before.end) return `Weniger als ${SKIP_DAYS} Tage in einer Woche: Der Trainingsplan verschiebt sich nicht`;
  return `Dein Trainingsplan endet dann am ${shortDate(after.end)} statt am ${shortDate(before.end)}`;
}

/** Blatt „Krank oder Pause“. old: Zeitraum, der geändert wird (Standard: der laufende, sonst ein neuer) */
export function openOff(old = offRun(todayStr())) {
  const today = todayStr();
  const st = old ? { kind: old.kind, from: old.from, len: old.to ? daysBetween(old.from, old.to) + 1 : Math.max(3, daysBetween(old.from, today) + 1), open: old.to == null, pick: false }
    : { kind: 'krank', from: today, len: 3, open: false, pick: false };
  // Wochenplanung: Die Wochen des Plans können mitpausieren (Standard: ja). Ändern lässt sich das nur für den Plan, der gerade aktiv ist.
  const plan = activeProgram(), cyc = !!plan.cyc?.weeks?.length;
  st.plan = old ? (old.plan || null) : cyc ? plan.id : null;
  const quick = [[addDays(today, -1), 'Gestern'], [today, 'Heute'], [addDays(today, 1), 'Morgen']];
  const period = () => ({ kind: st.kind, from: st.from, to: st.open ? null : addDays(st.from, st.len - 1), ...(st.plan ? { plan: st.plan } : {}) });
  const planEnds = (off) => planState(plan, today, off ? { off } : {});

  const s = sheet('Krank oder Pause', () => {
    const k = OFF_KINDS[st.kind];
    const set = (patch) => { Object.assign(st, patch); s.refresh(); };
    const seg = (cls, opts, val, on) => h('div', { class: 'seg ' + cls }, opts.map(([v, l, ic]) => h('button', { class: v === val ? 'on' : '', 'aria-pressed': v === val ? 'true' : 'false', onclick: () => { haptic(); on(v); } }, ic ? icon(ic) : null, l)));
    const round = (ic, label, off, on) => h('button', { class: 'st-btn', 'aria-label': label, disabled: off, onclick: () => { haptic(); on(); } }, icon(ic));
    const isQuick = quick.some(([v]) => v === st.from);
    const next = nextPlanDay();
    const periods = withOff(period(), old), cur = habitIndex({ periods }).streak().cur;
    const before = cyc ? planEnds(old ? withoutOff(old) : undefined) : null, after = cyc ? planEnds(periods) : null, running = before && before.state !== 'done';
    const line = (text) => h('div', { class: 'off-line' }, icon('check'), h('span', null, text));
    return h('div', { class: 'off-sheet' },
      seg('big', Object.entries(OFF_KINDS).map(([v, x]) => [v, x.label, x.icon]), st.kind, (kind) => set({ kind })),
      h('div', { class: 'off-card' },
        h('div', { class: 'off-row' }, h('span', { class: 'lab' }, 'Ab'),
          st.pick || !isQuick
            ? h('input', { type: 'date', value: st.from, 'aria-label': 'Beginn', max: addDays(today, 365), onchange: (e) => { if (e.target.value) set({ from: e.target.value, pick: true }); } })
            : seg('', quick, st.from, (from) => set({ from }))),
        st.pick || !isQuick
          ? h('button', { class: 'off-more', onclick: () => { haptic(); set({ from: isQuick ? st.from : today, pick: false }); } }, 'Gestern, heute oder morgen')
          : h('button', { class: 'off-more', onclick: () => { haptic(); set({ pick: true }); } }, 'Anderes Datum'),
        h('div', { class: 'off-row' + (st.open ? ' dimmed' : '') },
          h('div', { class: 'lab' }, 'Dauer', st.open ? null : h('small', null, `bis ${shortDate(period().to)}`)),
          round('minus', 'Einen Tag weniger', st.open || st.len <= 1, () => set({ len: st.len - 1 })),
          h('b', { class: 'off-n' }, st.open ? '–' : nDays(st.len)),
          round('plus', 'Einen Tag mehr', st.open || st.len >= MAX_DAYS, () => set({ len: st.len + 1 }))),
        h('div', { class: 'off-row' },
          h('div', { class: 'lab' }, 'Ende offen', h('small', null, `Gilt, bis du „${k.back}“ tippst`)),
          iosSwitch('Ende offen', st.open, (open) => set({ open }))),
        running ? h('div', { class: 'off-row' },
          h('div', { class: 'lab' }, 'Trainingsplan mitpausieren', h('small', null, 'Die Woche wartet, bis du zurück bist')),
          iosSwitch('Trainingsplan mitpausieren', st.plan === plan.id, (on) => set({ plan: on ? plan.id : null }))) : null),
      h('div', { class: 'off-lines' },
        line(cur ? `Deine Serie bleibt bei ${cur} ${cur === 1 ? 'Tag' : 'Tagen'} stehen` : 'Die Tage unterbrechen deine Serie nicht'),
        next ? line(`${next.name} wartet als nächstes Training`) : null,
        running ? line(planLine(st, before, after)) : null,
        line('Die Tage zählen nicht in der Monatsbilanz')),
      h('button', { class: 'btn primary pill block off-cta', onclick: () => {
        setOff(period(), old);
        haptic('success'); s.close(); render();
        toast(old ? 'Geändert' : `${k.label} eingetragen${st.kind === 'krank' ? '. Gute Besserung!' : ''}`);
      } }, old ? 'Änderung speichern' : `${k.label} eintragen`),
      old ? h('button', { class: 'btn ghost block', style: { color: 'var(--red)' }, onclick: () => { clearOff(old.from, old.to); s.close(); render(); toast('Eintrag gelöscht'); } }, 'Eintrag löschen') : null);
  });
  return s;
}

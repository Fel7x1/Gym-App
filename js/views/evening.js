// Abend-Check ab 22 Uhr: Social-Media-Minuten (Instagram, TikTok, YouTube), Lesen (Minuten), Stimmung (1–5) und „Heute gezockt?“.
// Statistik zum Zocken gibt es NUR unter Mehr → Sonstiges, nicht auf „Heute“.
import { h, icon, sheet, haptic, toast, seg, empty, toggleRow } from '../ui.js';
import { day, updDay, setting, setSetting } from '../db.js';
import { fmt, fmtMax, num, todayStr, addDays, timeToMin, weekDates, lastNDates, relDay, fmtDate, avg } from '../util.js';
import { SOCIAL_APPS, socialMin, eveningPrefs, gamingStats, readMin, MOOD_WORDS } from '../core/activity.js';
import { svgEl } from '../ui.js';
import { render } from '../router.js';

const refresh = () => render();
const saveEvPrefs = (p) => setSetting('eveningPrefs', p);

/** Für welchen Tag gilt der Abend-Check gerade? (bis 4 Uhr = gestern) – null außerhalb der Zeit */
export function eveningTarget(now = new Date()) {
  const from = timeToMin(eveningPrefs().from) ?? 1320;
  const m = now.getHours() * 60 + now.getMinutes();
  if (m >= from) return todayStr(now);
  if (now.getHours() < 4) return addDays(todayStr(now), -1);
  return null;
}
export function eveningMissing(date) {
  const d = day(date);
  return { social: d.social == null, gamed: d.gamed == null, read: d.read == null, mood: d.evMood == null };
}
const anyMissing = (m) => m.social || m.gamed || m.read || m.mood;

/** Beim Öffnen: einmal pro Abend das Popup zeigen, wenn noch etwas fehlt */
export function maybeShowEvening() {
  const p = eveningPrefs();
  if (!p.popup) return false;
  const date = eveningTarget();
  if (!date) return false;
  if (setting('eveningShown', null) === date) return false;
  const m = eveningMissing(date);
  if (!anyMissing(m)) return false;
  setSetting('eveningShown', date);
  openEvening(date);
  return true;
}

export function openEvening(date = eveningTarget() || todayStr()) {
  const d = day(date);
  const vals = Object.fromEntries(SOCIAL_APPS.map((a) => [a.k, d.social?.[a.k] ?? '']));
  let gamed = d.gamed ?? null;
  let mood = d.evMood ?? null;
  const read = { v: d.read ?? '' };
  const s = sheet(date === todayStr() ? 'Abend-Check' : `Abend-Check (${relDay(date)})`, () => h('div', null,
    h('div', { class: 'section-t', style: { marginTop: '4px' } }, date === todayStr() ? 'Social Media heute (Minuten)' : 'Social Media (Minuten)'),
    h('div', { class: 'xs muted mb' }, 'Steht in den iPhone-Einstellungen unter Bildschirmzeit → Alle Aktivitäten anzeigen.'),
    SOCIAL_APPS.map((a) => h('label', { class: 'ev-app' },
      h('span', { class: 'dot', style: { background: a.color } }),
      h('span', { class: 'grow' }, a.label),
      h('input', { type: 'text', inputmode: 'numeric', value: vals[a.k], placeholder: '0',
        onfocus: (e) => e.target.select(), oninput: (e) => { vals[a.k] = e.target.value; const el = s.el.querySelector('#ev-sum'); if (el) el.textContent = sumText(); } }),
      h('span', { class: 'muted small' }, 'Min.'))),
    h('div', { class: 'small muted mb', id: 'ev-sum' }, sumText()),
    h('div', { class: 'section-t' }, date === todayStr() ? 'Heute gelesen (Minuten)' : 'Gelesen (Minuten)'),
    h('label', { class: 'ev-app' },
      h('span', { class: 'dot', style: { background: 'var(--orange)' } }),
      h('span', { class: 'grow' }, 'Lesen'),
      h('input', { type: 'text', inputmode: 'numeric', value: read.v, placeholder: '0', onfocus: (e) => e.target.select(), oninput: (e) => { read.v = e.target.value; } }),
      h('span', { class: 'muted small' }, 'Min.')),
    h('div', { class: 'section-t' }, date === todayStr() ? 'Wie war deine Stimmung heute?' : 'Wie war deine Stimmung?'),
    h('div', { class: 'scale' }, [1, 2, 3, 4, 5].map((n) => h('button', { class: mood === n ? 'on' : '', 'aria-label': `${n} – ${MOOD_WORDS[n]}`, onclick: () => { mood = n; haptic(); s.refresh(); } }, n))),
    h('div', { class: 'xs muted mt-s' }, mood ? `${mood} = ${MOOD_WORDS[mood]}` : '1 = schlecht, 5 = sehr gut'),
    h('div', { class: 'section-t' }, date === todayStr() ? 'Heute gezockt?' : 'Gezockt?'),
    seg([{ value: false, label: 'Nein' }, { value: true, label: 'Ja' }], gamed, (v) => { gamed = v; s.refresh(); }),
    h('button', { class: 'btn primary block mt', onclick: save }, 'Speichern'),
    h('button', { class: 'btn ghost block mt-s', onclick: () => { s.close(); toast('Später – bis 4 Uhr auf „Heute“'); } }, 'Später')));
  function sumText() { const t = SOCIAL_APPS.reduce((a, x) => a + (num(vals[x.k]) || 0), 0); return `Zusammen ${fmt(t)} Min.`; }
  function save() {
    const patch = {};
    const any = SOCIAL_APPS.some((a) => String(vals[a.k]).trim() !== '');
    if (any) patch.social = Object.fromEntries(SOCIAL_APPS.map((a) => [a.k, num(vals[a.k]) || 0]));
    if (gamed != null) patch.gamed = gamed;
    if (String(read.v).trim() !== '') patch.read = num(read.v) || 0;
    if (mood != null) patch.evMood = mood;
    if (Object.keys(patch).length) updDay(date, patch);
    haptic('success'); s.close(); refresh();
  }
  return s;
}

/** Karte auf „Heute“ ab 22 Uhr: Social Media, Lesen, Stimmung, „Heute gezockt?“ (keine Zock-Statistik) */
export function eveningCard() {
  const date = eveningTarget();
  if (!date) return null;
  const d = day(date);
  const sm = socialMin(d);
  const rd = readMin(d);
  const row = (ic, color, title, sub, right, onclick) => h('button', { class: 'row', style: { width: '100%', padding: '8px 0', textAlign: 'left' }, onclick },
    h('span', { class: 'ico-badge', style: { color: '#fff', background: color } }, icon(ic)),
    h('div', { class: 'grow' }, h('div', null, title), sub ? h('div', { class: 'xs muted ellipsis' }, sub) : null),
    h('span', { class: 'r bold' }, right));
  return h('div', { class: 'hc' },
    h('div', { class: 'hc-h', style: { color: 'var(--indigo)' } }, icon('moon'), h('span', { class: 'tt' }, 'Abend-Check'), h('button', { class: 'meta', style: { color: 'var(--accent)' }, onclick: () => openEvening(date) }, anyMissing(eveningMissing(date)) ? 'Eintragen' : 'Ändern')),
    h('div', { style: { marginTop: '6px' } },
      row('phone', '#FF375F', 'Social Media', sm == null ? 'Minuten aus der Bildschirmzeit' : SOCIAL_APPS.map((a) => `${a.label} ${fmt(d.social[a.k] || 0)}`).join(' · '), sm == null ? '–' : `${fmt(sm)} Min.`, () => openEvening(date)),
      row('readBook', '#FF9F0A', 'Lesen', null, rd == null ? '–' : `${fmt(rd)} Min.`, () => openEvening(date)),
      row('smile', '#FFD60A', 'Stimmung', d.evMood ? MOOD_WORDS[d.evMood] : null, d.evMood ? `${d.evMood}/5` : '–', () => openEvening(date)),
      h('div', { class: 'row', style: { gap: '12px', padding: '8px 0 0' } },
        h('span', { class: 'ico-badge', style: { color: '#fff', background: '#8E8E93' } }, icon('gamepad')),
        h('div', { class: 'grow' }, 'Heute gezockt?'),
        h('div', { style: { width: '140px' } }, seg([{ value: false, label: 'Nein' }, { value: true, label: 'Ja' }], d.gamed ?? null, (v) => { updDay(date, { gamed: v }); refresh(); })))));
}

/* =================== Mehr → Sonstiges =================== */
export function otherView() {
  return {
    title: 'Sonstiges', back: 'mehr',
    node: h('div', null, socialSection(), readSection(), moodSection(), gamingSection(), settingsSection()),
  };
}

function socialSection() {
  const days = lastNDates(14);
  const items = days.map((d) => ({ d, v: day(d).social || null }));
  const week = (off) => {
    const ds = weekDates(addDays(todayStr(), off * 7)).filter((x) => x <= todayStr());
    return avg(ds.map((x) => socialMin(day(x))).filter((v) => v != null));
  };
  const cur = week(0), prev = week(-1);
  const today = socialMin(day(eveningTarget() || todayStr()));
  const diff = cur != null && prev != null ? cur - prev : null;
  return h('div', null,
    h('div', { class: 'section-t' }, 'Social Media'),
    h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('h3', null, 'Minuten pro Tag'), h('button', { class: 'plain-btn', onclick: () => openEvening(eveningTarget() || todayStr()) }, '+ Eintragen')),
      h('div', { class: 'grid3 mb' },
        stat(today == null ? '–' : fmt(today), 'heute'),
        stat(cur == null ? '–' : fmt(cur), 'Ø diese Woche'),
        stat(diff == null ? '–' : (diff > 0 ? '+' : diff < 0 ? '−' : '±') + fmt(Math.abs(diff)), 'zur Vorwoche', diff == null ? '' : diff > 10 ? 'yellow' : diff < 0 ? 'acc' : '')),
      stackedBars(items),
      h('div', { class: 'row wrap mt-s', style: { gap: '14px' } }, SOCIAL_APPS.map((a) => h('span', { class: 'row xs muted', style: { gap: '6px' } }, h('span', { class: 'dot', style: { background: a.color } }), a.label))),
      h('div', { class: 'xs muted mt-s' }, 'Ein Diagramm für alle Apps: Jeder Balken ist ein Tag, die Farben zeigen den Anteil je App.')));
}
/** Lesen – genau wie Social Media: heute, Ø Woche, zur Vorwoche, 14 Tage als Balken */
function readSection() {
  const days = lastNDates(14);
  const week = (off) => {
    const ds = weekDates(addDays(todayStr(), off * 7)).filter((x) => x <= todayStr());
    return avg(ds.map((x) => readMin(day(x))).filter((v) => v != null));
  };
  const cur = week(0), prev = week(-1);
  const today = readMin(day(eveningTarget() || todayStr()));
  const diff = cur != null && prev != null ? cur - prev : null;
  return h('div', null,
    h('div', { class: 'section-t' }, 'Lesen'),
    h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('h3', null, 'Minuten pro Tag'), h('button', { class: 'plain-btn', onclick: () => openEvening(eveningTarget() || todayStr()) }, '+ Eintragen')),
      h('div', { class: 'grid3 mb' },
        stat(today == null ? '–' : fmt(today), 'heute'),
        stat(cur == null ? '–' : fmt(cur), 'Ø diese Woche'),
        stat(diff == null ? '–' : (diff > 0 ? '+' : diff < 0 ? '−' : '±') + fmt(Math.abs(diff)), 'zur Vorwoche', diff == null ? '' : diff > 0 ? 'acc' : diff < -10 ? 'yellow' : '')),
      simpleBars(days.map((d) => ({ d, v: readMin(day(d)) })), '#FF9F0A', (v) => `${fmt(v)} Min.`, 30)));
}
/** Stimmung am Abend (1–5): Ø Woche und 14 Tage */
function moodSection() {
  const days = lastNDates(14);
  const week = (off) => {
    const ds = weekDates(addDays(todayStr(), off * 7)).filter((x) => x <= todayStr());
    return avg(ds.map((x) => day(x).evMood).filter((v) => v != null));
  };
  const cur = week(0), prev = week(-1);
  const today = day(eveningTarget() || todayStr()).evMood ?? null;
  return h('div', null,
    h('div', { class: 'section-t' }, 'Stimmung am Abend'),
    h('div', { class: 'card' },
      h('div', { class: 'grid3 mb' },
        stat(today == null ? '–' : `${today}/5`, 'heute'),
        stat(cur == null ? '–' : fmtMax(cur, 1), 'Ø diese Woche'),
        stat(prev == null ? '–' : fmtMax(prev, 1), 'Ø Vorwoche')),
      simpleBars(days.map((d) => ({ d, v: day(d).evMood ?? null })), '#FFD60A', (v) => `${v}/5 · ${MOOD_WORDS[v]}`, 5, 5),
      h('div', { class: 'xs muted mt-s' }, '1 = schlecht, 5 = sehr gut. Getrennt vom Befinden in „Schlaf & Alltag“.')));
}
/** Einfaches Balkendiagramm für eine Reihe (14 Tage) */
function simpleBars(items, color, tipText, minMax = 10, fixedMax = null) {
  const W = 340, H = 130, pb = 18, pt = 8;
  const max = fixedMax || Math.max(minMax, ...items.map((i) => i.v || 0)) * 1.1;
  const bw = (W / items.length) * 0.62;
  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': 'Verlauf der letzten 14 Tage' });
  const tip = h('div', { class: 'chart-tip' }, 'Antippen für Werte');
  if (!items.some((i) => i.v != null)) return h('div', { class: 'small muted', style: { padding: '6px 2px 2px' } }, 'Noch keine Werte in den letzten 14 Tagen. Ab 22 Uhr fragt dich der Abend-Check.');
  const Y = (v) => (H - pb) - (v / max) * (H - pt - pb);
  items.forEach((it, i) => {
    const x = (i + 0.5) * (W / items.length) - bw / 2;
    const g = svgEl('g', { style: 'cursor:pointer' });
    if (it.v == null) g.append(svgEl('rect', { x, y: H - pb - 2, width: bw, height: 2, rx: 1, fill: 'rgba(255,255,255,.12)' }));
    else g.append(svgEl('rect', { x, y: Y(it.v), width: bw, height: Math.max(2, (H - pb) - Y(it.v)), rx: 3, fill: color }));
    g.append(svgEl('rect', { x: x - 3, y: pt, width: bw + 6, height: H - pt - pb, fill: 'transparent' }));
    g.addEventListener('pointerdown', () => tip.replaceChildren(fmtDate(it.d) + ': ', h('b', null, it.v == null ? 'nicht eingetragen' : tipText(it.v))));
    svg.append(g);
    const t = svgEl('text', { x: x + bw / 2, y: H - 5, 'text-anchor': 'middle' });
    t.textContent = it.d.slice(8);
    svg.append(t);
  });
  return h('div', null, svg, tip);
}
function stat(v, l, cls = '') {
  return h('div', { class: 'card tight center', style: { marginBottom: 0, background: 'var(--card2)' } }, h('div', { class: 'mid ' + cls }, v), h('div', { class: 'xs muted' }, l));
}
/** Ein gemeinsames, gestapeltes Balkendiagramm (14 Tage) */
function stackedBars(items) {
  const W = 340, H = 150, pb = 18, pt = 8;
  const tot = (s) => (s ? SOCIAL_APPS.reduce((a, x) => a + (Number(s[x.k]) || 0), 0) : 0);
  const max = Math.max(30, ...items.map((i) => tot(i.v))) * 1.1;
  const bw = (W / items.length) * 0.62;
  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': 'Social-Media-Minuten der letzten 14 Tage' });
  const tip = h('div', { class: 'chart-tip' }, 'Antippen für Werte');
  if (!items.some((i) => i.v != null)) return h('div', { class: 'small muted', style: { padding: '6px 2px 2px' } }, 'Noch keine Werte in den letzten 14 Tagen. Ab 22 Uhr fragt dich der Abend-Check.');
  const Y = (v) => (H - pb) - (v / max) * (H - pt - pb);
  items.forEach((it, i) => {
    const x = (i + 0.5) * (W / items.length) - bw / 2;
    let base = 0;
    const g = svgEl('g', { style: 'cursor:pointer' });
    if (!it.v) g.append(svgEl('rect', { x, y: H - pb - 2, width: bw, height: 2, rx: 1, fill: 'rgba(255,255,255,.12)' }));
    for (const a of SOCIAL_APPS) {
      const v = Number(it.v?.[a.k]) || 0;
      if (!v) continue;
      const y1 = Y(base + v), y0 = Y(base);
      g.append(svgEl('rect', { x, y: y1, width: bw, height: Math.max(1.5, y0 - y1 - 1), rx: 3, fill: a.color }));
      base += v;
    }
    g.append(svgEl('rect', { x: x - 3, y: pt, width: bw + 6, height: H - pt - pb, fill: 'transparent' }));
    g.addEventListener('pointerdown', () => tip.replaceChildren(fmtDate(it.d) + ': ', h('b', null, it.v ? fmt(tot(it.v)) + ' Min.' : 'nicht eingetragen'),
      it.v ? ' · ' + SOCIAL_APPS.map((a) => `${a.label} ${fmt(it.v[a.k] || 0)}`).join(', ') : ''));
    svg.append(g);
    const t = svgEl('text', { x: x + bw / 2, y: H - 5, 'text-anchor': 'middle' });
    t.textContent = it.d.slice(8);
    svg.append(t);
  });
  return h('div', null, svg, tip);
}

function gamingSection() {
  const g = gamingStats();
  return h('div', null,
    h('div', { class: 'section-t' }, 'Zocken'),
    g.answered ? h('div', { class: 'card' },
      h('div', { class: 'grid2 mb' },
        stat(g.last ? (g.since === 0 ? 'heute' : g.since === 1 ? 'gestern' : `vor ${g.since} T.`) : 'noch nie', 'zuletzt gezockt'),
        stat(fmt(g.streak), g.streak === 1 ? 'Tag ohne (in Folge)' : 'Tage ohne (in Folge)')),
      h('div', { class: 'kv' }, h('span', null, 'Gezockt letzte 7 Tage'), h('span', { class: 'v' }, `${g.d7} Tage`)),
      h('div', { class: 'kv' }, h('span', null, 'Gezockt letzte 30 Tage'), h('span', { class: 'v' }, `${g.d30} Tage`)),
      h('div', { class: 'kv' }, h('span', null, 'Längste Serie ohne'), h('span', { class: 'v' }, `${g.best} Tage`)),
      g.last ? h('div', { class: 'xs muted mt-s' }, `Zuletzt am ${fmtDate(g.last, { weekday: 'long', day: 'numeric', month: 'long' })}.`) : null)
      : h('div', { class: 'card' }, empty('gamepad', 'Noch keine Antworten. Ab 22 Uhr fragt die App „Heute gezockt?“.')));
}

function settingsSection() {
  const p = eveningPrefs();
  return h('div', null,
    h('div', { class: 'section-t' }, 'Abend-Check'),
    h('div', { class: 'card' },
      toggleRow('Abend-Popup anzeigen', p.popup, (on) => { saveEvPrefs({ ...p, popup: on }); refresh(); }, `Einmal pro Abend ab ${p.from} Uhr, wenn noch etwas fehlt. Bis 4 Uhr zählt es für den Vortag.`),
      h('label', { class: 'field mt-s' }, h('span', null, 'Ab Uhrzeit'),
        h('input', { type: 'time', value: p.from, onchange: (e) => { if (e.target.value) { saveEvPrefs({ ...p, from: e.target.value }); refresh(); } } }))));
}
export { fmtMax };

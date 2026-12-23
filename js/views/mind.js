// Meditation, Mobility, Dehnen und Morgenroutine (2.0.0): fertige Vorlagen mit eigenen Texten,
// vorgelesen von der iPhone-Stimme (Web Speech, offline). Alles bleibt bearbeitbar und löschbar.
import { h, icon, sheet, toast, haptic, confirmSheet, seg, empty, li, beep, unlockAudio, confetti, toggleRow, chips } from '../ui.js';
import { all, get, put, del, day, updDay, setting, setSetting } from '../db.js';
import { todayStr, weekDates, num, fmt, uid } from '../util.js';
import { exById } from '../core/training.js';
import { TEMPLATES, BLOCKS, TEMPLATE_VERSION } from '../data/routines.js';
import { render } from '../router.js';

export const KINDS = {
  morning: { label: 'Morgenroutine', icon: 'sunrise', color: '#FF9F0A' },
  meditation: { label: 'Meditation', icon: 'leaf', color: '#00A99F' },
  mobility: { label: 'Mobility vor dem Training', short: 'Mobility', icon: 'run', color: '#0A84FF' },
  stretch: { label: 'Dehnen', icon: 'stretch', color: '#BF5AF2' },
};
const kindOf = (r) => KINDS[r.kind] || KINDS.stretch;
const routines = () => all('routines').sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || totalSec(a) - totalSec(b) || a.name.localeCompare(b.name, 'de'));
export const mindPrefs = () => ({ voice: true, rate: 0.9, tone: true, half: true, ...setting('mindPrefs', {}) });
const savePrefs = (p) => setSetting('mindPrefs', p);

/* ---------- Vorlagen einmalig anlegen (gelöschte kommen nicht wieder) ---------- */
export function installTemplates() {
  const done = setting('routineTpls', null);
  const have = new Set(done?.ids || []);
  if (done?.v >= TEMPLATE_VERSION && TEMPLATES.every((t) => have.has(t.id))) return;
  TEMPLATES.forEach((t, i) => {
    if (have.has(t.id) || get('routines', t.id)) { have.add(t.id); return; }
    put('routines', { ...structuredClone(t), order: 100 + i, tpl: true });
    have.add(t.id);
  });
  setSetting('routineTpls', { v: TEMPLATE_VERSION, ids: [...have] });
}

/* ---------- Ablauf in einzelne Abschnitte zerlegen (je Seite, Blöcke) ---------- */
function expand(r) {
  const out = [];
  for (const st of r.steps || []) {
    if (st.rep && Array.isArray(st.steps)) {
      for (let k = 0; k < st.rep; k++) for (const x of st.steps) out.push({ title: x.t || null, text: x.text || '', speak: x.text || '', sec: Number(x.sec) || 0, block: `${k + 1} von ${st.rep}` });
    } else if (st.side) {
      out.push({ title: st.t || null, text: st.text || '', speak: st.text || '', sec: Number(st.sec) || 0, side: 1, half: true });
      out.push({ title: 'Seite wechseln', text: 'Seite wechseln', speak: 'Seite wechseln.', sec: 5, sw: true });
      out.push({ title: st.t || null, text: st.text || '', speak: 'Andere Seite.', sec: Number(st.sec) || 0, side: 2, half: true });
    } else {
      out.push({ title: st.t || null, text: st.text || '', speak: st.silent ? '' : (st.text || ''), sec: Number(st.sec) || 0, half: true, silent: !!st.silent });
    }
  }
  return out;
}
export const totalSec = (r) => expand(r).reduce((s, x) => s + x.sec, 0);
const mmss = (sec) => `${Math.floor(sec / 60)}:${String(Math.max(0, Math.round(sec % 60))).padStart(2, '0')}`;
const minText = (r) => { const m = totalSec(r) / 60; return (Math.round(m * 2) / 2).toLocaleString('de-DE') + ' Min.'; };

/* ---------- Übersicht ---------- */
export function mindView() {
  const list = routines();
  const week = weekDates();
  const sessions = week.flatMap((d) => day(d).mind || []);
  const minutes = sessions.reduce((s, x) => s + (x.min || 0), 0);
  return {
    title: 'Meditation & Dehnen', back: 'mehr',
    actions: [h('button', { class: 'icon-btn', 'aria-label': 'Stimme und Ton', onclick: openSettings }, icon('sliders'))],
    node: h('div', null,
      h('div', { class: 'grid2 mb' },
        h('div', { class: 'tile' }, h('div', { class: 'lbl' }, 'Einheiten (Mo–So)'), h('div', { class: 'val' }, fmt(sessions.length))),
        h('div', { class: 'tile' }, h('div', { class: 'lbl' }, 'Minuten (Mo–So)'), h('div', { class: 'val' }, fmt(minutes)))),
      Object.entries(KINDS).map(([k, v]) => {
        const rs = list.filter((r) => (KINDS[r.kind] ? r.kind : 'stretch') === k);
        return h('div', null,
          h('div', { class: 'section-t' }, v.label),
          rs.length ? h('div', { class: 'list' }, rs.map((r) => h('div', { class: 'li has-ico' },
            h('div', { class: 'ico', style: { background: v.color } }, icon(v.icon)),
            h('button', { class: 'grow', style: { textAlign: 'left' }, onclick: () => routineSheet(r) },
              h('div', { class: 't' }, r.name), h('div', { class: 's' }, [minText(r), r.when].filter(Boolean).join(' · '))),
            h('button', { class: 'icon-btn', style: { width: '40px', height: '40px', background: v.color, color: '#fff' }, 'aria-label': `${r.name} starten`, onclick: () => play(r) }, icon('play'))))) : h('div', { class: 'small muted mb', style: { padding: '0 16px' } }, `Noch keine ${v.short || v.label}-Abläufe.`),
          h('button', { class: 'plain-btn', style: { padding: '2px 16px 6px' }, onclick: () => editRoutine({ kind: k }) }, `+ Eigene ${v.short || v.label}`));
      }),
      h('p', { class: 'xs muted center mt' }, 'Die iPhone-Stimme liest jeden Schritt vor. Der Bildschirm bleibt an, solange der Ablauf läuft – beim Sperren hört die Stimme auf.')),
  };
}

function openSettings() {
  const s = sheet('Stimme & Ton', () => {
    const p = mindPrefs();
    const set = (patch) => { savePrefs({ ...p, ...patch }); s.refresh(); };
    return h('div', null,
      h('div', { class: 'card tight' },
        toggleRow('Vorlesen', p.voice, (on) => set({ voice: on }), 'iPhone-Stimme liest jeden Schritt vor'),
        toggleRow('Halbzeit ansagen', p.half, (on) => set({ half: on }), 'Bei Dehnungen ab 40 s: „Noch zwanzig Sekunden.“'),
        toggleRow('Ton beim Schrittwechsel', p.tone, (on) => set({ tone: on }))),
      h('div', { class: 'field' }, h('span', null, 'Vorlesetempo'),
        seg([{ value: 0.75, label: 'Langsam' }, { value: 0.9, label: 'Ruhig' }, { value: 1, label: 'Normal' }], p.rate, (v) => set({ rate: v }))),
      h('button', { class: 'btn block', onclick: () => { unlockSpeech(); say('So klinge ich beim Vorlesen. Atme ruhig ein und lang aus.', p.rate); } }, icon('speaker'), 'Stimme testen'),
      h('p', { class: 'xs muted mt' }, voiceInfo()));
  });
}
function voiceInfo() {
  if (!('speechSynthesis' in window)) return 'Dieses Gerät kann nicht vorlesen – die Texte erscheinen dann nur auf dem Bildschirm.';
  const v = pickVoice();
  return v ? `Stimme: ${v.name}${v.localService ? ' (auf dem Gerät, offline)' : ''}` : 'Deutsche Stimme wird beim ersten Vorlesen gesucht.';
}

/** Details eines Ablaufs: Schritte ansehen, starten, bearbeiten */
function routineSheet(r) {
  const k = kindOf(r);
  const s = sheet(r.name, () => h('div', null,
    h('div', { class: 'row mb', style: { gap: '8px' } }, h('span', { class: 'mind-kind', style: { background: k.color + '33', color: k.color } }, k.short || k.label), h('span', { class: 'small muted' }, [minText(r), r.when].filter(Boolean).join(' · '))),
    h('button', { class: 'btn primary block mb', onclick: () => { s.close(); play(r); } }, icon('play'), 'Starten'),
    h('div', { class: 'card rt-steps' }, (r.steps || []).map((st) => st.rep
      ? h('div', { class: 'rt-step' }, h('span', { class: 'sec' }, `×${st.rep}`), h('div', { class: 'tx' }, h('b', null, `Block ${st.rep}×`), h('div', { class: 'rt-sub' }, st.steps.map((x) => h('div', { class: 'xs' }, `${mmss(x.sec)}  ${x.text}`)))))
      : h('div', { class: 'rt-step' }, h('span', { class: 'sec' }, mmss(st.sec)), h('div', { class: 'tx' }, st.t ? h('b', null, st.t + (st.side ? ' · je Seite' : '')) : (st.side ? h('b', null, 'je Seite') : null), st.t || st.side ? h('br') : null, st.silent ? 'Stille' : st.text)))),
    h('div', { class: 'grid2' },
      h('button', { class: 'btn', onclick: () => { s.close(); editRoutine(r); } }, icon('edit'), 'Bearbeiten'),
      h('button', { class: 'btn', onclick: () => { const c = structuredClone(r); delete c.id; delete c.tpl; c.name = r.name + ' (Kopie)'; put('routines', c); s.close(); render(); toast('Kopie angelegt'); } }, icon('copy'), 'Kopieren'))));
}

/* ---------- Bearbeiten ---------- */
function editRoutine(existing) {
  const r = existing.id ? structuredClone(existing) : { name: '', kind: existing.kind || 'meditation', steps: [{ text: '', sec: 60 }] };
  const secInput = (o) => h('input', { inputmode: 'numeric', value: o.sec, style: { maxWidth: '80px', minHeight: '40px', padding: '8px 10px' }, oninput: (e) => (o.sec = num(e.target.value) || 0) });
  const tools = (i) => h('div', { class: 'row', style: { gap: '4px' } },
    i > 0 ? h('button', { class: 'icon-btn', 'aria-label': 'Nach oben', onclick: () => { r.steps.splice(i - 1, 0, r.steps.splice(i, 1)[0]); s.refresh(); } }, icon('up')) : null,
    h('button', { class: 'icon-btn', 'aria-label': 'Kopieren', onclick: () => { r.steps.splice(i + 1, 0, structuredClone(r.steps[i])); s.refresh(); } }, icon('copy')),
    r.steps.length > 1 ? h('button', { class: 'icon-btn', 'aria-label': 'Löschen', onclick: () => { r.steps.splice(i, 1); s.refresh(); } }, icon('trash')) : null);
  const s = sheet(existing.id ? 'Ablauf bearbeiten' : 'Neuer Ablauf', () => h('div', null,
    h('label', { class: 'field' }, h('span', null, 'Name'), h('input', { value: r.name, placeholder: 'z. B. Hüfte & Rücken abends', oninput: (e) => (r.name = e.target.value) })),
    h('div', { class: 'field' }, h('span', null, 'Art'), chips(Object.entries(KINDS).map(([value, v]) => ({ value, label: v.short || v.label })), KINDS[r.kind] ? r.kind : 'stretch', (v) => { r.kind = v; s.refresh(); })),
    h('div', { class: 'section-t' }, `Schritte · gesamt ${mmss(totalSec(r))} Min.`),
    r.steps.map((st, i) => st.rep ? h('div', { class: 'step-edit blk' },
      h('div', { class: 'row between mb' }, h('span', { class: 'small bold' }, `Block · wiederholen`),
        tools(i)),
      h('div', { class: 'row mb', style: { gap: '8px' } }, h('span', { class: 'small muted' }, 'Wie oft'),
        h('input', { inputmode: 'numeric', value: st.rep, style: { maxWidth: '80px', minHeight: '40px', padding: '8px 10px' }, oninput: (e) => (st.rep = Math.max(1, num(e.target.value) || 1)) })),
      st.steps.map((x, j) => h('div', { class: 'row mt-s', style: { gap: '8px' } },
        h('input', { value: x.text, placeholder: 'z. B. Ein.', oninput: (e) => (x.text = e.target.value) }), secInput(x), h('span', { class: 'xs muted' }, 's'),
        st.steps.length > 1 ? h('button', { class: 'icon-btn', 'aria-label': 'Entfernen', onclick: () => { st.steps.splice(j, 1); s.refresh(); } }, icon('x')) : null)),
      h('button', { class: 'plain-btn', onclick: () => { st.steps.push({ text: '', sec: 4 }); s.refresh(); } }, '+ Teil'))
      : h('div', { class: 'step-edit' },
        h('div', { class: 'row between mb' }, h('span', { class: 'small bold' }, st.t || `Schritt ${i + 1}`), tools(i)),
        h('textarea', { placeholder: 'Was soll die Stimme sagen? z. B. „Tief in den Bauch einatmen …“', oninput: (e) => (st.text = e.target.value) }, st.text),
        h('div', { class: 'row mt-s', style: { gap: '8px', flexWrap: 'wrap' } }, h('span', { class: 'small muted' }, 'Dauer (s)'), secInput(st),
          h('button', { class: 'chip' + (st.side ? ' on' : ''), onclick: () => { st.side = !st.side; if (!st.side) delete st.side; s.refresh(); } }, 'je Seite')))),
    h('div', { class: 'grid3' },
      h('button', { class: 'btn sm', onclick: () => { r.steps.push({ text: '', sec: r.steps.at(-1)?.sec || 60 }); s.refresh(); } }, '+ Schritt'),
      h('button', { class: 'btn sm', onclick: () => { r.steps.push({ rep: 6, steps: [{ text: 'Ein.', sec: 4 }, { text: 'Aus.', sec: 6 }] }); s.refresh(); } }, '+ Atemblock'),
      h('button', { class: 'btn sm', onclick: () => pickBlock((b) => { r.steps.push(structuredClone(b)); s.refresh(); }) }, '+ Baustein')),
    h('button', { class: 'btn primary block mt', onclick: () => {
      if (!r.name.trim()) return toast('Bitte einen Namen eingeben');
      r.steps = r.steps.filter((x) => (x.rep ? x.steps.some((y) => y.text.trim() || y.sec) : x.text.trim() || x.sec));
      if (!r.steps.length) return toast('Mindestens ein Schritt');
      r.name = r.name.trim();
      put('routines', r); haptic('success'); s.close(); render();
    } }, 'Speichern'),
    existing.id ? h('button', { class: 'btn danger block mt', onclick: async () => {
      if (await confirmSheet(`„${r.name}“ löschen?${r.tpl ? ' Die Vorlage kommt nicht von selbst wieder.' : ''}`, { ok: 'Löschen', danger: true })) { del('routines', r.id); s.close(); render(); }
    } }, 'Löschen') : null));
}
function pickBlock(onPick) {
  const s = sheet('Baustein wählen', () => h('div', null,
    h('p', { class: 'small muted mb' }, 'Fertige Dehnungen je Muskel und Bewegungen aus der Mobility – mit Sprechtext.'),
    h('div', { class: 'list' }, BLOCKS.map((b) => li({ title: b.t, sub: `${mmss(b.sec)}${b.side ? ' je Seite' : ''} · ${b.text.slice(0, 60)}…`, onclick: () => { s.close(); onPick(b); } })))));
}

/* ---------- Sprache ---------- */
let voices = [];
function pickVoice() {
  if (!('speechSynthesis' in window)) return null;
  if (!voices.length) voices = speechSynthesis.getVoices();
  const de = voices.filter((v) => /^de(-|_|$)/i.test(v.lang));
  return de.find((v) => v.localService && /de-DE/i.test(v.lang)) || de.find((v) => v.localService) || de[0] || null;
}
if ('speechSynthesis' in window) speechSynthesis.addEventListener?.('voiceschanged', () => { voices = speechSynthesis.getVoices(); });
/** iOS gibt die Stimme erst nach einem Tipp frei: leeres Wort im Tipp sprechen */
function unlockSpeech() {
  try { if ('speechSynthesis' in window) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } } catch { /* */ }
}
function say(text, rate = mindPrefs().rate) {
  if (!text || !('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'de-DE';
    const v = pickVoice(); if (v) u.voice = v;
    u.rate = rate; u.pitch = 1;
    speechSynthesis.speak(u);
  } catch { /* nicht schlimm */ }
}
const hush = () => { try { speechSynthesis?.cancel(); } catch { /* */ } };
const halfWords = { 20: 'zwanzig', 22: 'zweiundzwanzig', 25: 'fünfundzwanzig', 30: 'dreißig', 45: 'fünfundvierzig' };

/* ---------- Player (Vollbild) ---------- */
export function openRoutine(id) { const r = get('routines', id); if (r) play(r); else toast('Diesen Ablauf gibt es nicht mehr'); }

export function play(r) {
  unlockAudio(); unlockSpeech();
  const segs = expand(r);
  if (!segs.length) return toast('Dieser Ablauf hat keine Schritte');
  const p = mindPrefs();
  const quiet = !!r.quiet;
  const tot = segs.reduce((a, x) => a + x.sec, 0);
  const st = { i: 0, left: segs[0].sec, end: null, paused: false, started: Date.now(), done: false, halfSaid: false };
  let wake = null;
  const lock = () => { try { navigator.wakeLock?.request('screen').then((w) => (wake = w)).catch(() => {}); } catch { /* */ } };
  lock();
  const onVis = () => { if (!document.hidden && !st.done) lock(); };
  document.addEventListener('visibilitychange', onVis);
  const k = kindOf(r);
  const C = 2 * Math.PI * 82;
  const arc = svgArc();
  const el = { cap: h('div', { class: 'mp-cap', style: { color: k.color } }), title: h('div', { class: 'mp-title' }), text: h('div', { class: 'mp-text' }), clock: h('div', { class: 'mid' }), bar: h('i'), foot: h('div', { class: 'mp-foot' }), playBtn: h('button', { class: 'play', 'aria-label': 'Pause', onclick: toggle }) };
  const root = h('div', { class: 'mplayer' + (quiet ? ' night' : ''), role: 'dialog', 'aria-label': r.name },
    h('div', { class: 'mp-head' },
      h('button', { class: 'glass', 'aria-label': 'Beenden', onclick: () => close() }, icon('x')),
      h('div', { class: 'c' }, r.name),
      h('button', { class: 'glass', 'aria-label': 'Stimme an/aus', onclick: () => { p.voice = !p.voice; savePrefs({ ...mindPrefs(), voice: p.voice }); if (!p.voice) hush(); drawHead(); } }, icon(p.voice ? 'speaker' : 'mute'))),
    h('div', { class: 'mp-main' }, el.cap, el.title, h('div', { class: 'mp-ring' }, arc.svg, el.clock), el.text),
    h('div', { class: 'mp-prog' }, el.bar),
    h('div', { class: 'mp-ctrl' },
      h('button', { class: 'glass', 'aria-label': 'Zurück', onclick: () => jump(-1) }, icon('left')),
      el.playBtn,
      h('button', { class: 'glass', 'aria-label': 'Weiter', onclick: () => jump(1) }, icon('right'))),
    el.foot);
  document.body.append(root);
  document.body.style.overflow = 'hidden';
  function drawHead() { root.querySelector('.mp-head .glass:last-child').replaceChildren(icon(p.voice ? 'speaker' : 'mute')); }
  function svgArc() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg'); svg.setAttribute('viewBox', '0 0 180 180');
    const tr = document.createElementNS(ns, 'circle'); Object.entries({ cx: 90, cy: 90, r: 82, fill: 'none', stroke: '#1C1C1E', 'stroke-width': 10 }).forEach(([a, b]) => tr.setAttribute(a, b));
    const a = document.createElementNS(ns, 'circle'); Object.entries({ class: 'arc', cx: 90, cy: 90, r: 82, fill: 'none', stroke: k.color, 'stroke-width': 10, 'stroke-linecap': 'round', 'stroke-dasharray': C, 'stroke-dashoffset': 0 }).forEach(([x, y]) => a.setAttribute(x, y));
    svg.append(tr, a);
    return { svg, a };
  }
  function startSeg(speak = true) {
    const sg = segs[st.i];
    st.left = sg.sec; st.end = Date.now() + sg.sec * 1000; st.halfSaid = false;
    const capParts = [sg.sw ? 'Seitenwechsel' : sg.side ? `Seite ${sg.side} von 2` : sg.block ? `Atmen · ${sg.block}` : `${k.short || k.label}`];
    el.cap.textContent = capParts.join(' · ');
    el.title.textContent = sg.title || (sg.block ? sg.text : '');
    el.text.textContent = sg.block || sg.sw ? '' : sg.silent ? 'Stille. Du musst nichts mehr tun.' : sg.text;
    el.title.hidden = !el.title.textContent;
    if (speak && p.voice && sg.speak && !st.paused) say(sg.speak, p.rate);
    draw();
  }
  function draw() {
    const sg = segs[st.i];
    el.clock.textContent = mmss(Math.ceil(st.left));
    arc.a.setAttribute('stroke-dashoffset', String(C * (1 - (sg.sec ? st.left / sg.sec : 0))));
    const doneSec = segs.slice(0, st.i).reduce((a, x) => a + x.sec, 0) + (sg.sec - st.left);
    el.bar.style.width = (tot ? (doneSec / tot) * 100 : 0) + '%';
    el.bar.style.background = k.color;
    el.foot.textContent = `${mmss(doneSec)} von ${mmss(tot)}`;
    el.playBtn.replaceChildren(icon(st.paused ? 'play' : 'pause'));
    el.playBtn.setAttribute('aria-label', st.paused ? 'Weiter' : 'Pause');
  }
  const tick = setInterval(() => {
    if (st.paused || st.done) return;
    st.left = Math.max(0, (st.end - Date.now()) / 1000);
    const sg = segs[st.i];
    // Halbzeit-Ansage bei Dehnungen/Mobility ab 40 s
    if (p.half && sg.half && !st.halfSaid && sg.sec >= 40 && r.kind !== 'meditation' && !quiet && st.left <= sg.sec / 2) {
      st.halfSaid = true;
      const rest = Math.round(sg.sec / 2);
      if (p.voice && !window.speechSynthesis?.speaking) say(`Noch ${halfWords[rest] || rest} Sekunden.`, p.rate);
    }
    if (st.left <= 0) next(true); else draw();
  }, 250);
  function next(auto) {
    if (auto && !quiet) { if (p.tone && st.i < segs.length - 1) beep(1); haptic('light'); }
    if (st.i >= segs.length - 1) { finish(false); return; }
    st.i++; startSeg(true);
  }
  function jump(d) {
    haptic();
    const ni = Math.min(segs.length - 1, Math.max(0, st.i + d));
    if (ni === st.i && d > 0) { finish(false); return; }
    st.i = ni; startSeg(true);
  }
  function toggle() {
    haptic();
    st.paused = !st.paused;
    if (st.paused) hush(); else st.end = Date.now() + st.left * 1000;
    draw();
  }
  function finish(aborted) {
    if (st.done) return;
    st.done = true;
    clearInterval(tick);
    const min = Math.round((Date.now() - st.started) / 60000);
    if (!aborted || min >= 1) {
      const date = todayStr();
      updDay(date, { mind: [...(day(date).mind || []), { id: uid(), rid: r.id, name: r.name, kind: r.kind, min: Math.max(1, min), full: !aborted, at: Date.now() }] });
    }
    if (aborted) return;
    if (!quiet) { beep(3); if (p.voice && !segs.at(-1).speak.includes('Gut gemacht')) say('Geschafft. Gut gemacht.', p.rate); confetti(); }
    el.cap.textContent = quiet ? '' : 'Geschafft';
    el.title.hidden = false;
    el.title.textContent = quiet ? 'Gute Nacht.' : 'Gut gemacht!';
    el.text.textContent = quiet ? '' : `${minText(r)} ${k.short || k.label} erledigt.`;
    el.clock.replaceChildren(icon('check'));
    el.clock.querySelector('svg').style.cssText = 'width:56px;height:56px;color:' + k.color;
    arc.a.setAttribute('stroke-dashoffset', '0');
    el.bar.style.width = '100%';
    root.querySelector('.mp-ctrl').replaceChildren(h('button', { class: 'btn primary', style: { minWidth: '200px', background: quiet ? '#3A3A3C' : k.color, color: '#fff' }, onclick: () => close() }, 'Fertig'));
  }
  function close() {
    if (!st.done) finish(true);
    clearInterval(tick); hush();
    try { wake?.release(); } catch { /* */ }
    document.removeEventListener('visibilitychange', onVis);
    document.body.style.overflow = '';
    root.remove();
    render();
  }
  startSeg(true);
  return { close };
}

/* ---------- Vorschläge ---------- */
const PUSH = ['chest', 'frontdelt', 'sidedelt', 'triceps'], PULL = ['lats', 'upperback', 'reardelt', 'biceps', 'forearms'], LEGS = ['quads', 'hams', 'glutes', 'adductors', 'calves'];
/** Passende Dehn-Kombi zu einem Training (Push, Pull, Beine oder Lauf) */
export function stretchSuggestion(w) {
  if (!w) return null;
  let type = w.kind === 'run' ? 'legs' : /push/i.test(w.name) ? 'push' : /pull|zug|rücken/i.test(w.name) ? 'pull' : /bein|leg/i.test(w.name) ? 'legs' : null;
  if (!type) {
    const score = { push: 0, pull: 0, legs: 0 };
    for (const e of w.ex || []) for (const m of exById(e.ex).primary || []) {
      if (PUSH.includes(m)) score.push += e.sets.length; else if (PULL.includes(m)) score.pull += e.sets.length; else if (LEGS.includes(m)) score.legs += e.sets.length;
    }
    const best = Object.entries(score).sort((a, b) => b[1] - a[1])[0];
    type = best[1] ? best[0] : null;
  }
  const list = all('routines');
  const r = (type && list.find((x) => x.after === type)) || null;
  return r ? { id: r.id, name: r.name, min: Math.round(totalSec(r) / 60) } : null;
}
/** Karte auf „Heute“: nach dem Training die passende Dehn-Kombi anbieten (bis sie erledigt ist) */
export function mindSuggestCard() {
  const date = todayStr();
  const ws = all('workouts').filter((w) => w.date === date && w.end).sort((a, b) => a.end - b.end);
  const w = ws.at(-1);
  if (!w) return null;
  if (setting('mindSkip', null) === date) return null;
  const sug = stretchSuggestion(w);
  if (!sug) return null;
  const doneAfter = (day(date).mind || []).some((x) => x.at > w.end && (x.kind === 'stretch' || x.kind === 'mobility'));
  if (doneAfter) return null;
  return h('div', { class: 'hc' },
    h('div', { class: 'hc-h', style: { color: 'var(--teal)' } }, icon('leaf'), h('span', { class: 'tt' }, 'Dehnen'), h('button', { class: 'meta', style: { color: 'var(--muted)' }, onclick: () => { setSetting('mindSkip', date); render(); } }, 'Heute nicht')),
    h('div', { class: 'row', style: { marginTop: '10px', gap: '12px' } },
      h('div', { class: 'grow' }, h('div', { class: 'hc-name' }, sug.name), h('div', { class: 'small muted' }, `ca. ${sug.min} Min. · passend zu ${w.name}`)),
      h('button', { class: 'btn tc-btn', style: { minHeight: '44px', background: 'var(--teal)', color: '#fff', fontSize: '16px' }, onclick: () => openRoutine(sug.id) }, icon('play'), 'Starten')));
}
/** Morgenroutine heute schon gemacht? */
export const morningDone = (date = todayStr()) => (day(date).mind || []).some((x) => x.kind === 'morning');
export function morningRoutines() {
  const list = all('routines').filter((r) => r.kind === 'morning').sort((a, b) => totalSec(a) - totalSec(b));
  return list.map((r) => ({ id: r.id, name: r.name, min: totalSec(r) / 60 }));
}
export { get, empty, li };

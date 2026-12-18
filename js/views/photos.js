// Fortschrittsfotos: fester Foto-Tag pro Woche, lokal gespeichert (komprimiert), Vergleich.
import { h, icon, sheet, toast, haptic, confirmSheet, chips, seg, empty, badgeIcon } from '../ui.js';
import { all, get, put, del, setting, setSetting, putBlob, getBlob, delBlob, day } from '../db.js';
import { todayStr, weekdayIdx, WD_LONG, fmtDate, fmtMax, addDays, daysBetween } from '../util.js';
import { avg7 } from '../core/insights.js';
import { render, go } from '../router.js';

export const POSES = [{ id: 'front', label: 'Vorne' }, { id: 'side', label: 'Seite' }, { id: 'back', label: 'Hinten' }];
const MAX_SIDE = 1440, QUALITY = 0.82, THUMB = 320;

export const photoPrefs = () => ({ day: null, ...setting('photoPrefs', {}) }); // day: 0 = Montag … 6 = Sonntag
const savePrefs = (p) => setSetting('photoPrefs', p);

const photos = () => all('photos').sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
const photoDates = () => [...new Set(photos().map((p) => p.date))];
const photoFor = (date, pose) => get('photos', `${date}-${pose}`);

/** Erinnerung am Foto-Tag, solange heute noch kein Foto da ist */
export function photoReminder(date = todayStr()) {
  const p = photoPrefs();
  if (p.day == null || weekdayIdx(date) !== p.day) return null;
  if (photos().some((x) => x.date === date)) return null;
  return { icon: 'camera', title: 'Foto-Tag', sub: 'Fortschrittsfotos: gleiches Licht, gleiche Pose, morgens', onclick: () => openCapture(date) };
}

/* ---------- Bild verkleinern ---------- */
function loadImage(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => res({ img, url });
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Bild konnte nicht gelesen werden')); };
    img.src = url;
  });
}
function draw(img, max) {
  const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * scale); c.height = Math.round(img.naturalHeight * scale);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c;
}
async function compress(file) {
  const { img, url } = await loadImage(file);
  try {
    const big = draw(img, MAX_SIDE);
    const blob = await new Promise((res) => big.toBlob(res, 'image/jpeg', QUALITY));
    const thumb = draw(img, THUMB).toDataURL('image/jpeg', 0.7);
    return { blob, thumb, w: big.width, h: big.height };
  } finally { URL.revokeObjectURL(url); }
}

async function savePhoto(date, pose, file) {
  const { blob, thumb, w, h: hh } = await compress(file);
  const id = `${date}-${pose}`;
  await putBlob(id, blob);
  put('photos', { id, date, pose, thumb, w, h: hh, size: blob.size });
}
async function deletePhoto(p) {
  del('photos', p.id);
  delBlob(p.id);
}

const urlCache = new Map();
async function fullURL(id) {
  if (urlCache.has(id)) return urlCache.get(id);
  const b = await getBlob(id);
  if (!b) return null;
  const u = URL.createObjectURL(b);
  urlCache.set(id, u);
  return u;
}
/** <img>, das erst das Vorschaubild und dann das große Bild zeigt */
function bigImg(p, cls) {
  const el = h('img', { src: p.thumb, alt: '', class: cls || null });
  fullURL(p.id).then((u) => { if (u) el.src = u; });
  return el;
}

/* ---------- Aufnehmen ---------- */
export function openCapture(date = todayStr()) {
  const st = { busy: null };
  const s = sheet('Fortschrittsfotos', () => h('div', null,
    h('div', { class: 'small muted mb' }, `${fmtDate(date, { weekday: 'long', day: 'numeric', month: 'long' })} · Tipp: morgens, gleiches Licht, gleicher Abstand, entspannt.`),
    h('div', { class: 'photo-grid mb' }, POSES.map((pose) => {
      const p = photoFor(date, pose.id);
      return h('label', { style: { display: 'block', position: 'relative' } },
        h('button', { style: { width: '100%', pointerEvents: 'none' } },
          p ? h('img', { src: p.thumb, alt: pose.label }) : h('div', { class: 'center', style: { paddingTop: '45%', color: 'var(--muted)' } }, st.busy === pose.id ? '…' : '+'),
          h('span', { class: 'lab' }, pose.label)),
        h('input', { type: 'file', accept: 'image/*', style: { position: 'absolute', inset: 0, opacity: 0, width: '100%' }, onchange: async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          st.busy = pose.id; s.refresh();
          try { await savePhoto(date, pose.id, f); urlCache.delete(`${date}-${pose.id}`); haptic('success'); }
          catch (err) { toast(err.message || 'Foto konnte nicht gespeichert werden', 3000); }
          st.busy = null; if (!s.closed) s.refresh(); render();
        } }));
    })),
    h('div', { class: 'xs muted mb' }, 'Antippen: Kamera oder Fotomediathek wählen. Fotos werden verkleinert (ca. 0,3 MB) und bleiben nur auf diesem Gerät.'),
    h('button', { class: 'btn primary block', onclick: () => s.close() }, 'Fertig')));
  return s;
}

function openPhoto(p) {
  const s = sheet(`${POSES.find((x) => x.id === p.pose)?.label} · ${fmtDate(p.date)}`, () => h('div', null,
    h('div', { class: 'slider-cmp', style: { aspectRatio: `${p.w} / ${p.h}` } }, bigImg(p)),
    weightLine(p.date),
    h('button', { class: 'btn danger block mt', onclick: async () => {
      if (await confirmSheet('Foto löschen?', { ok: 'Löschen', danger: true })) { await deletePhoto(p); s.close(); render(); }
    } }, icon('trash'), 'Löschen')));
}
function weightLine(date) {
  const w = avg7(date);
  return h('div', { class: 'small muted center mt-s' }, w ? `Gewicht Ø 7 Tage: ${fmtMax(w, 1)} kg` : 'Kein Gewicht in dieser Woche');
}

/* ---------- Vergleich ---------- */
const cmp = { a: null, b: null, pose: 'front', mode: 'side' };
const shortDate = (d) => fmtDate(d, { day: 'numeric', month: 'short', year: '2-digit' });
const kgText = (d) => { const w = avg7(d); return w ? `${fmtMax(w, 1)} kg` : '– kg'; };

/** Zwei Fotos nebeneinander mit Datum + Ø-Gewicht darunter */
function sideBySide(pa, pb, da, db) {
  return h('div', null,
    h('div', { class: 'cmp' }, [[pa, 'Vorher'], [pb, 'Nachher']].map(([p, tag]) => h('div', { class: 'ph' }, p ? bigImg(p) : 'kein Foto', h('span', { class: 'tag' }, tag)))),
    h('div', { class: 'cmp-lab' }, [da, db].map((d) => h('div', null, h('b', null, shortDate(d)), kgText(d)))));
}

function compareCard() {
  const dates = photoDates();
  if (dates.length < 2) return h('div', { class: 'card' }, h('h3', { class: 'h3 mb' }, 'Vergleich'), h('div', { class: 'small muted' }, 'Ab zwei Foto-Tagen kannst du hier vorher/nachher vergleichen.'));
  if (!dates.includes(cmp.a)) cmp.a = dates[dates.length - 1];
  if (!dates.includes(cmp.b)) cmp.b = dates[0];
  const pa = photoFor(cmp.a, cmp.pose), pb = photoFor(cmp.b, cmp.pose);
  const dateSel = (key) => h('select', { onchange: (e) => { cmp[key] = e.target.value; render(); } },
    dates.map((d) => h('option', { value: d, selected: d === cmp[key] }, shortDate(d))));
  const wa = avg7(cmp.a), wb = avg7(cmp.b);
  const days = Math.abs(daysBetween(cmp.a, cmp.b));
  return h('div', { class: 'card' },
    h('div', { class: 'card-h' }, h('h3', null, 'Vergleich'), h('div', { style: { width: '190px' } }, seg([{ value: 'side', label: 'Nebeneinander' }, { value: 'slider', label: 'Schieber' }], cmp.mode, (v) => { cmp.mode = v; render(); }))),
    h('div', { class: 'mb' }, seg(POSES.map((p) => ({ value: p.id, label: p.label })), cmp.pose, (v) => { cmp.pose = v; render(); })),
    h('div', { class: 'grid2 mb' }, h('label', { class: 'field', style: { marginBottom: 0 } }, h('span', null, 'Vorher'), dateSel('a')), h('label', { class: 'field', style: { marginBottom: 0 } }, h('span', null, 'Nachher'), dateSel('b'))),
    cmp.mode === 'side' || !pa || !pb ? sideBySide(pa, pb, cmp.a, cmp.b) : slider(pa, pb),
    h('div', { class: 'small muted center mt-s' },
      `${days} ${days === 1 ? 'Tag' : 'Tage'} dazwischen`,
      wa && wb ? ` · ${wb - wa >= 0 ? '+' : '−'}${fmtMax(Math.abs(wb - wa), 1)} kg` : ''),
    cmp.mode === 'slider' && pa && pb ? h('div', { class: 'xs dim center' }, 'Mit dem Finger über das Bild ziehen.') : null);
}

/** Für Fortschritt: erstes und neuestes Foto (Vorne) nebeneinander */
export function photoHighlight() {
  const dates = photoDates();
  if (!dates.length) return null;
  const head = h('div', { class: 'hc-h', style: { color: 'var(--blue)' } }, icon('camera'), h('span', { class: 'tt' }, 'Fotos'), h('span', { class: 'meta' }, dates.length === 1 ? '1 Foto-Tag' : `${dates.length} Foto-Tage`), h('span', { class: 'chev' }, icon('chev')));
  if (dates.length < 2) return h('button', { class: 'hc', onclick: () => go('mehr/fotos') }, head, h('div', { class: 'small muted mt-s' }, 'Ab dem zweiten Foto-Tag siehst du hier vorher und nachher nebeneinander.'));
  const first = dates[dates.length - 1], last = dates[0];
  const pose = (d) => POSES.map((p) => photoFor(d, p.id)).find(Boolean);
  const pf = photoFor(first, 'front') && photoFor(last, 'front') ? 'front' : null;
  const pa = pf ? photoFor(first, pf) : pose(first), pb = pf ? photoFor(last, pf) : pose(last);
  return h('button', { class: 'hc', style: { width: '100%', textAlign: 'left' }, onclick: () => { cmp.a = first; cmp.b = last; cmp.pose = pa?.pose || 'front'; cmp.mode = 'side'; go('mehr/fotos'); } },
    head,
    h('div', { style: { marginTop: '10px' } }, sideBySide(pa, pb, first, last)));
}
function slider(pa, pb) {
  const top = bigImg(pa, 'top');
  const handle = h('div', { class: 'handle' });
  const box = h('div', { class: 'slider-cmp' }, bigImg(pb), top, handle,
    h('span', { class: 'tag', style: { left: '8px' } }, fmtDate(pa.date, { day: 'numeric', month: 'short' })),
    h('span', { class: 'tag', style: { right: '8px' } }, fmtDate(pb.date, { day: 'numeric', month: 'short' })));
  const set = (x) => {
    const r = box.getBoundingClientRect();
    const pct = Math.max(0, Math.min(100, ((x - r.left) / r.width) * 100));
    top.style.clipPath = `inset(0 ${100 - pct}% 0 0)`;
    handle.style.left = pct + '%';
  };
  box.addEventListener('pointerdown', (e) => { box.setPointerCapture(e.pointerId); set(e.clientX); });
  box.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') set(e.clientX); });
  return box;
}

/* ---------- Seite ---------- */
export function photosView() {
  const p = photoPrefs();
  const list = photos();
  const dates = photoDates();
  const size = list.reduce((s, x) => s + (x.size || 0), 0);
  const today = todayStr();
  const nextDay = p.day == null ? null : addDays(today, (p.day - weekdayIdx(today) + 7) % 7);
  return {
    title: 'Fortschrittsfotos', back: 'fortschritt',
    node: h('div', null,
      h('div', { class: 'card accent' },
        h('div', { class: 'row' }, badgeIcon('camera', '#30D158'),
          h('div', { class: 'grow' },
            h('div', { class: 'bold' }, p.day == null ? 'Foto-Tag festlegen' : `Foto-Tag: ${WD_LONG[p.day]}`),
            h('div', { class: 'small muted' }, p.day == null ? 'Einmal pro Woche, am selben Tag – die App erinnert dich.' : nextDay === today ? 'Heute ist Foto-Tag.' : `Nächster: ${fmtDate(nextDay)}`))),
        h('div', { class: 'chips mt', style: { flexWrap: 'wrap' } }, [...WD_LONG.map((l, i) => ({ value: i, label: l.slice(0, 2) })), { value: null, label: 'Aus' }].map((o) =>
          h('button', { class: 'chip' + (o.value === p.day ? ' on' : ''), onclick: () => { haptic(); savePrefs({ ...p, day: o.value }); render(); } }, o.label)))),
      h('button', { class: 'btn primary block mb', onclick: () => openCapture(today) }, icon('plus'), 'Fotos für heute'),
      compareCard(),
      h('div', { class: 'section-t' }, 'Alle Fotos'),
      dates.length ? dates.map((d) => h('div', { class: 'card' },
        h('div', { class: 'card-h' }, h('h3', null, fmtDate(d, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })),
          h('button', { class: 'plain-btn', onclick: () => openCapture(d) }, 'Bearbeiten')),
        h('div', { class: 'photo-grid' }, POSES.map((pose) => {
          const ph = photoFor(d, pose.id);
          return ph ? h('button', { onclick: () => openPhoto(ph) }, h('img', { src: ph.thumb, alt: pose.label }), h('span', { class: 'lab' }, pose.label)) : h('div');
        })))) : empty('camera', 'Noch keine Fotos.'),
      h('div', { class: 'xs muted center mt' }, `${list.length} Fotos · ca. ${fmtMax(size / 1048576, 1)} MB auf diesem Gerät. Fotos sind nur im Backup, wenn du es dort einschaltest.`)),
  };
}
export { go, day };

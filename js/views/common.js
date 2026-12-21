// Gemeinsame Ansichts-Bausteine: Ringe, Nährwert-Tabellen, Tagesnavigation.
import { h, svgEl, icon, haptic, bar } from '../ui.js';
import { fmt, fmtMax, relDay, addDays, todayStr } from '../util.js';
import { MICROS, microNeed, microLight } from '../core/nutrition.js';

/**
 * Ring aus Segmenten. parts: [{value, color, onclick}], total = 100 % des Rings.
 */
export function donut(parts, total, { size = 236, stroke = 20, gap = 1.2, track = 'rgba(255,255,255,.07)', center } = {}) {
  const r = (size - stroke) / 2 - 2, c = 2 * Math.PI * r, cx = size / 2;
  const svg = svgEl('svg', { viewBox: `0 0 ${size} ${size}` });
  svg.append(svgEl('circle', { cx, cy: cx, r, fill: 'none', stroke: track, 'stroke-width': stroke }));
  const sumV = parts.reduce((s, p) => s + Math.max(0, p.value), 0);
  const scale = total > 0 ? (sumV > total ? 1 / sumV : 1 / total) : 0;
  let off = 0;
  const nonZero = parts.filter((p) => p.value > 0).length;
  for (const p of parts) {
    if (!(p.value > 0)) continue;
    const frac = p.value * scale;
    const len = Math.max(0, frac * c - (nonZero > 1 ? gap * 2 : 0));
    const arc = svgEl('circle', {
      cx, cy: cx, r, fill: 'none', stroke: p.color, 'stroke-width': stroke, 'stroke-linecap': nonZero > 1 ? 'butt' : 'round',
      'stroke-dasharray': `0 ${c}`, 'stroke-dashoffset': -off * c - (nonZero > 1 ? gap : 0), class: 'seg-arc',
    });
    requestAnimationFrame(() => requestAnimationFrame(() => arc.setAttribute('stroke-dasharray', `${len} ${c}`)));
    if (p.onclick) {
      arc.addEventListener('click', (e) => { e.stopPropagation(); haptic(); p.onclick(e); });
      // größere Trefferfläche
      const hit = svgEl('circle', { cx, cy: cx, r, fill: 'none', stroke: 'transparent', 'stroke-width': stroke + 22, 'stroke-dasharray': `${frac * c} ${c}`, 'stroke-dashoffset': -off * c, style: 'cursor:pointer' });
      hit.addEventListener('click', (e) => { e.stopPropagation(); haptic(); p.onclick(e); });
      svg.append(hit);
    }
    svg.append(arc);
    off += frac;
  }
  if (sumV > total && total > 0) {
    // Überschuss-Markierung
    svg.append(svgEl('circle', { cx, cy: cx, r: r + stroke / 2 + 4, fill: 'none', stroke: 'var(--red)', 'stroke-width': 2, opacity: .7 }));
  }
  return h('div', { class: 'ring-wrap', style: { width: size + 'px', height: size + 'px' } }, svg, h('div', { class: 'ring-center' }, center || null));
}

/** Gestapelter Balken nach Mahlzeiten */
export function stackedBar(label, parts, target, unit = 'g') {
  const total = parts.reduce((s, p) => s + p.value, 0);
  const max = Math.max(target || 0, total) || 1;
  const pct = target ? Math.round((total / target) * 100) : null;
  return h('div', { class: 'macro-row' },
    h('div', { class: 'row between' },
      h('span', { class: 'bold' }, label),
      h('span', { class: 'num' }, h('b', null, fmt(total)), h('span', { class: 'muted' }, ` / ${fmt(target)} ${unit}`), pct != null ? h('span', { class: pct >= 90 && pct <= 115 ? 'acc' : 'muted', style: { marginLeft: '6px', fontSize: '12px' } }, pct + ' %') : null)),
    h('div', { class: 'bar' }, parts.filter((p) => p.value > 0).map((p) => h('i', { style: { width: (p.value / max) * 100 + '%', background: p.color } }))));
}

export function progressRow(label, val, target, unit = 'g', color = 'var(--accent)', dec = 0) {
  const pct = target ? (val / target) * 100 : 0;
  return h('div', { class: 'macro-row' },
    h('div', { class: 'row between' }, h('span', null, label),
      h('span', { class: 'num' }, h('b', null, fmtMax(val, dec)), h('span', { class: 'muted' }, target ? ` / ${fmtMax(target, dec)} ${unit}` : ' ' + unit))),
    bar(pct, pct > 115 ? 'var(--yellow)' : color, 'thin'));
}

export function kv(label, value, cls = '') {
  return h('div', { class: 'kv' }, h('span', { class: 'muted' }, label), h('span', { class: 'v ' + cls }, value));
}

/** Mikronährstoff-Ampel */
export function microList(t, { compact = false, scale = 1 } = {}) {
  return h('div', null, MICROS.map((m) => {
    const v = t[m.k] || 0;
    const need = microNeed(m) * scale;
    const light = m.max ? microLight({ ...m, max: need }, v) : microLight({ ...m, need: { m: need, f: need } }, v);
    const pct = Math.round((v / need) * 100);
    return h('div', { class: 'row', style: { padding: compact ? '5px 0' : '8px 0', borderBottom: '1px solid var(--line)' } },
      h('span', { class: 'dot ' + light }),
      h('span', { class: 'grow small' }, m.label),
      h('span', { class: 'small num muted' }, `${fmtMax(v, v < 10 ? 1 : 0)} ${m.unit}`),
      h('span', { class: 'small num bold', style: { width: '48px', textAlign: 'right' } }, m.max ? `≤${fmtMax(need, 1)}` : pct + ' %'));
  }));
}

export function microSummary(t) {
  const counts = { g: 0, y: 0, r: 0 };
  for (const m of MICROS) counts[microLight(m, t[m.k] || 0)]++;
  return counts;
}

/** Tagesnavigation ‹ Heute › */
export function dayNav(date, onChange) {
  const isToday = date === todayStr();
  return h('div', { class: 'row between mb' },
    h('button', { class: 'icon-btn', 'aria-label': 'Vorheriger Tag', onclick: () => { haptic(); onChange(addDays(date, -1)); } }, icon('left')),
    h('button', { class: 'bold', style: { fontSize: '17px' }, onclick: () => { haptic(); onChange(todayStr()); } }, relDay(date)),
    h('button', { class: 'icon-btn', 'aria-label': 'Nächster Tag', disabled: isToday, style: { opacity: isToday ? .3 : 1 }, onclick: () => { if (!isToday) { haptic(); onChange(addDays(date, 1)); } } }, icon('right')));
}

export function badge(text, kind = '') {
  return h('span', { class: 'badge ' + kind }, text);
}

/** Kopfzeile einer Karte wie in Health: farbiges Icon + Bereich, rechts Info + Pfeil */
export function cardHead(ic, label, color, meta, chev = true) {
  return h('div', { class: 'hc-h', style: { color } }, icon(ic), h('span', { class: 'tt' }, label),
    meta ? h('span', { class: 'meta' }, meta) : null,
    chev ? h('span', { class: 'chev' }, icon('chev')) : null);
}

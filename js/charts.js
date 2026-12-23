// Leichte SVG-Diagramme (Linie & Balken), antippbar.
import { h, svgEl } from './ui.js';
import { parseDate, fmtDate, fmtMax } from './util.js';

/**
 * series: [{points:[{x:'YYYY-MM-DD', y}], color, label, dots, width, dashed}]
 * opts: {height, unit, dec, band:[lo,hi], target, format: Wert → Text (statt Zahl mit unit), flip: kleiner ist oben}
 */
export function lineChart(series, opts = {}) {
  const W = 340, H = opts.height || 170, pl = 34, pr = 10, pt = 12, pb = 22;
  const pts = series.flatMap((s) => s.points);
  const tip = h('div', { class: 'chart-tip' }, opts.hint ?? 'Antippen für Werte');
  if (pts.length < 2) return h('div', null, h('div', { class: 'empty small' }, 'Noch zu wenige Daten für ein Diagramm.'));
  const xs = pts.map((p) => parseDate(p.x).getTime());
  const x0 = Math.min(...xs), x1 = Math.max(...xs) || x0 + 1;
  let ys = pts.map((p) => p.y);
  if (opts.band) ys = ys.concat(opts.band);
  if (opts.target != null) ys.push(opts.target);
  let y0 = Math.min(...ys), y1 = Math.max(...ys);
  if (opts.zero) y0 = 0;
  const padY = (y1 - y0) * 0.12 || Math.abs(y1) * 0.05 || 1;
  y0 = opts.zero ? 0 : y0 - padY; y1 += padY;
  const X = (t) => pl + ((t - x0) / (x1 - x0 || 1)) * (W - pl - pr);
  const Y = (v) => pt + (opts.flip ? (v - y0) / (y1 - y0) : 1 - (v - y0) / (y1 - y0)) * (H - pt - pb);
  const text = (v) => (opts.format ? opts.format(v) : fmtMax(v, opts.dec ?? 1) + (opts.unit ? ' ' + opts.unit : ''));
  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart' });
  // Gitter
  for (let i = 0; i <= 3; i++) {
    const v = y0 + (y1 - y0) * (i / 3);
    svg.append(svgEl('line', { x1: pl, x2: W - pr, y1: Y(v), y2: Y(v), stroke: 'rgba(255,255,255,.06)' }));
    const t = svgEl('text', { x: pl - 6, y: Y(v) + 3, 'text-anchor': 'end' });
    t.textContent = opts.format ? opts.format(v) : fmtMax(v, Math.abs(y1 - y0) < 10 ? 1 : 0);
    svg.append(t);
  }
  [x0, x1].forEach((t, i) => {
    const tx = svgEl('text', { x: i ? W - pr : pl, y: H - 6, 'text-anchor': i ? 'end' : 'start' });
    tx.textContent = fmtDate(new Date(t).toISOString().slice(0, 10), { day: 'numeric', month: 'short' });
    svg.append(tx);
  });
  if (opts.band) svg.append(svgEl('rect', { x: pl, width: W - pl - pr, y: Y(opts.band[1]), height: Math.max(1, Y(opts.band[0]) - Y(opts.band[1])), fill: 'rgba(48,209,88,.08)' }));
  if (opts.target != null) svg.append(svgEl('line', { x1: pl, x2: W - pr, y1: Y(opts.target), y2: Y(opts.target), stroke: 'rgba(48,209,88,.5)', 'stroke-dasharray': '4 4' }));
  for (const s of series) {
    const sp = s.points.map((p) => [X(parseDate(p.x).getTime()), Y(p.y)]);
    if (sp.length > 1 && s.line !== false) {
      const d = sp.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
      if (s.fill) svg.append(svgEl('path', { d: d + ` L${sp[sp.length - 1][0]} ${H - pb} L${sp[0][0]} ${H - pb} Z`, fill: s.color, opacity: .1 }));
      svg.append(svgEl('path', { d, fill: 'none', stroke: s.color, 'stroke-width': s.width || 2.2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'stroke-dasharray': s.dashed ? '5 4' : null, opacity: s.opacity ?? 1 }));
    }
    if (s.dots) for (const p of sp) svg.append(svgEl('circle', { cx: p[0], cy: p[1], r: s.dotR || 2.6, fill: s.color, opacity: s.dotOpacity ?? 1 }));
  }
  const cursor = svgEl('line', { y1: pt, y2: H - pb, stroke: 'rgba(255,255,255,.35)', 'stroke-width': 1, visibility: 'hidden' });
  const marker = svgEl('circle', { r: 5, fill: series[0].color, stroke: '#000', 'stroke-width': 2, visibility: 'hidden' });
  svg.append(cursor, marker);
  const main = series[0].points;
  function pick(ev) {
    const rect = svg.getBoundingClientRect();
    const cx = ((ev.touches?.[0]?.clientX ?? ev.clientX) - rect.left) / rect.width * W;
    let best = null, bd = Infinity;
    for (const p of main) { const d = Math.abs(X(parseDate(p.x).getTime()) - cx); if (d < bd) { bd = d; best = p; } }
    if (!best) return;
    const px = X(parseDate(best.x).getTime());
    cursor.setAttribute('x1', px); cursor.setAttribute('x2', px); cursor.setAttribute('visibility', 'visible');
    marker.setAttribute('cx', px); marker.setAttribute('cy', Y(best.y)); marker.setAttribute('visibility', 'visible');
    const extra = series.slice(1).map((s) => { const q = s.points.find((p) => p.x === best.x); return q ? ` · ${s.label || ''} ${fmtMax(q.y, opts.dec ?? 1)}` : ''; }).join('');
    tip.replaceChildren(fmtDate(best.x) + ': ', h('b', null, text(best.y)), extra, best.note ? ' · ' + best.note : '');
  }
  svg.addEventListener('pointerdown', pick);
  svg.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') pick(e); });
  return h('div', null, svg, tip);
}

/** Balken: items [{label, value, color, sub}] */
export function barChart(items, opts = {}) {
  const W = 340, H = opts.height || 140, pb = 18, pt = 8;
  const max = Math.max(opts.target || 0, ...items.map((i) => i.value || 0)) * 1.1 || 1;
  const bw = (W / items.length) * 0.62;
  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart' });
  const tip = h('div', { class: 'chart-tip' }, 'Antippen für Werte');
  const Y = (v) => pt + (1 - v / max) * (H - pt - pb);
  if (opts.target) svg.append(svgEl('line', { x1: 0, x2: W, y1: Y(opts.target), y2: Y(opts.target), stroke: 'rgba(48,209,88,.55)', 'stroke-dasharray': '4 4' }));
  items.forEach((it, i) => {
    const x = (i + 0.5) * (W / items.length) - bw / 2;
    const hgt = Math.max(0, (H - pt - pb) - (Y(it.value || 0) - pt));
    const r = svgEl('rect', { x, y: Y(it.value || 0), width: bw, height: Math.max(hgt, it.value ? 2 : 0), rx: Math.min(6, bw / 2), fill: it.color || 'var(--accent)', opacity: it.dim ? .35 : 1 });
    r.addEventListener('pointerdown', () => tip.replaceChildren(it.label + ': ', h('b', null, fmtMax(it.value, opts.dec ?? 0) + (opts.unit ? ' ' + opts.unit : '')), it.sub ? ' · ' + it.sub : ''));
    svg.append(r);
    const t = svgEl('text', { x: x + bw / 2, y: H - 5, 'text-anchor': 'middle' });
    t.textContent = it.short ?? it.label;
    svg.append(t);
  });
  return h('div', null, svg, tip);
}

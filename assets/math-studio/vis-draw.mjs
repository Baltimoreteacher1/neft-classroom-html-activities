// Pure SVG/HTML builders for the Learning Lab hands-on tools (vis-tools.mjs). No DOM here, so node tests can draw every
// tool on disk. Geometry helpers are exported so pointer positions map back to values the same way they were drawn.
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const round = (n) => Math.round(n * 1e6) / 1e6;
export const fmt = (n) => (typeof n === 'number' ? String(round(n)).replace('-', '−') : String(n ?? ''));
export const LETTERS = 'ABCDEFGHIJKL';
const t = (x, y, s, cls = 'vt-t', anchor = 'middle') => `<text class="${cls}" x="${round(x)}" y="${round(y)}" text-anchor="${anchor}">${esc(s)}</text>`;
export const snap = (v, min, max, step) => round(Math.min(max, Math.max(min, min + Math.round((v - min) / step) * step)));

// Drawings are sized to the column they sit in (w = its width in px), so labels stay readable instead of shrinking.
export const lineGeo = (width = 640) => {
  const w = Math.round(Math.min(640, Math.max(280, width || 640)));
  return { w, h: 138, x0: 24, x1: w - 24, y: 80 };
};
export const lineX = (s, v, g = lineGeo()) => g.x0 + ((v - s.min) / (s.max - s.min)) * (g.x1 - g.x0);
export const lineValue = (s, px, g = lineGeo()) => snap(s.min + ((px - g.x0) / (g.x1 - g.x0)) * (s.max - s.min), s.min, s.max, s.step);

function axisLine(s, LINE) {
  const count = Math.round((s.max - s.min) / s.step);
  const fits = Math.max(3, Math.floor((LINE.x1 - LINE.x0) / 34));
  let every = s.labelEvery || s.step * Math.max(1, Math.ceil(count / fits));
  while ((s.max - s.min) / every > fits) every *= 2;
  let body = `<line class="vt-axis" x1="${LINE.x0 - 14}" y1="${LINE.y}" x2="${LINE.x1 + 14}" y2="${LINE.y}"/>`;
  for (let i = 0; i <= count; i++) {
    const v = round(s.min + i * s.step), x = lineX(s, v, LINE);
    const major = Math.abs(v / every - Math.round(v / every)) < 1e-6;
    body += `<line class="vt-tick${v === 0 ? ' vt-zero' : ''}" x1="${round(x)}" y1="${LINE.y - (major ? 9 : 5)}" x2="${round(x)}" y2="${LINE.y + (major ? 9 : 5)}"/>`;
    if (major) body += t(x, LINE.y + 30, fmt(v), v === 0 ? 'vt-t vt-num vt-zero' : 'vt-t vt-num');
  }
  return body;
}

/** Marks above the line; labels that would collide move up a row. */
function marks(s, list, LINE) {
  const rows = [];
  const labels = [];
  const dots = [...list].sort((a, b) => a.v - b.v).map((m) => {
    const x = lineX(s, m.v, LINE), width = String(m.label ?? '').length * 7.2 + 14;
    let row = 0;
    while (rows[row] !== undefined && x - width / 2 < rows[row]) row++;
    rows[row] = x + width / 2;
    const ly = LINE.y - 22 - row * 20;
    const lx = Math.min(LINE.w - width / 2, Math.max(width / 2, x));
    if (m.label) labels.push(`<g class="vt-mark ${m.cls || ''}">${t(lx, ly, m.label, 'vt-t vt-label')}</g>`);
    return `<g class="vt-mark ${m.cls || ''}"><line x1="${round(x)}" y1="${ly + 5}" x2="${round(x)}" y2="${LINE.y}"/><circle cx="${round(x)}" cy="${LINE.y}" r="8"/></g>`;
  }).join('');
  // Every label sits above every leader line, so no line strikes through another point's name.
  return dots + labels.join('');
}

export function numberLineSvg(s, list, aria, width) {
  const g = lineGeo(width);
  return `<svg class="vt-svg" viewBox="0 0 ${g.w} ${g.h}" role="img" aria-label="${esc(aria)}">${axisLine(s, g)}${marks(s, list, g)}</svg>`;
}

export function inequalitySvg(s, { value, closed, dir }, aria, width) {
  const LINE = lineGeo(width);
  let body = axisLine(s, LINE);
  if (value !== null && value !== undefined) {
    const x = lineX(s, value, LINE);
    if (dir) {
      const end = dir === 'right' ? LINE.x1 + 14 : LINE.x0 - 14, head = dir === 'right' ? -12 : 12;
      body += `<line class="vt-ray" x1="${round(x)}" y1="${LINE.y}" x2="${end}" y2="${LINE.y}"/><path class="vt-rayhead" d="M${end - head / 2},${LINE.y} l${head},-10 v20 z"/>`;
    }
    body += `<circle class="vt-end${closed ? ' is-closed' : ''}${closed === null ? ' is-unset' : ''}" cx="${round(x)}" cy="${LINE.y}" r="10"/>${t(x, LINE.y - 22, fmt(value), 'vt-t vt-label')}`;
  }
  return `<svg class="vt-svg" viewBox="0 0 ${LINE.w} ${LINE.h}" role="img" aria-label="${esc(aria)}">${body}</svg>`;
}

/** Plane geometry: square cells when both axes count the same things, otherwise a 3:2 card. */
export function planeGeo(s, width = 560) {
  const nx = Math.round((s.xMax - s.xMin) / s.xStep), ny = Math.round((s.yMax - s.yMin) / s.yStep);
  const left = 58, top = 20;
  const room = Math.max(220, Math.min(460, (width || 560) - left - 30));
  const cell = Math.min(48, room / Math.max(nx, ny));
  const cw = Math.min(room / nx, Math.max(cell, Math.min(60, 320 / nx))), ch = Math.max(Math.min(cell, 360 / ny), 14);
  const X = (v) => left + ((v - s.xMin) / s.xStep) * cw;
  const Y = (v) => top + ((s.yMax - v) / s.yStep) * ch;
  return {
    nx, ny, left, top, cw, ch, X, Y, w: left + nx * cw + 40, h: top + ny * ch + 56,
    value: (px, py) => ({ x: snap(s.xMin + ((px - left) / cw) * s.xStep, s.xMin, s.xMax, s.xStep), y: snap(s.yMax - ((py - top) / ch) * s.yStep, s.yMin, s.yMax, s.yStep) }),
  };
}

export function planeSvg(s, list, aria, width) {
  const g = planeGeo(s, width);
  const { nx, ny, X, Y, left, top, cw, ch } = g;
  const zx = s.xMin <= 0 && s.xMax >= 0 ? X(0) : X(s.xMin), zy = s.yMin <= 0 && s.yMax >= 0 ? Y(0) : Y(s.yMin);
  const xe = Math.max(1, Math.ceil(26 / cw)), ye = Math.max(1, Math.ceil(18 / ch));
  let body = '';
  for (let i = 0; i <= nx; i++) body += `<line class="vt-grid" x1="${X(s.xMin + i * s.xStep)}" y1="${top}" x2="${X(s.xMin + i * s.xStep)}" y2="${top + ny * ch}"/>`;
  for (let j = 0; j <= ny; j++) body += `<line class="vt-grid" x1="${left}" y1="${Y(s.yMin + j * s.yStep)}" x2="${left + nx * cw}" y2="${Y(s.yMin + j * s.yStep)}"/>`;
  body += `<line class="vt-axis" x1="${left}" y1="${zy}" x2="${left + nx * cw}" y2="${zy}"/><line class="vt-axis" x1="${zx}" y1="${top}" x2="${zx}" y2="${top + ny * ch}"/>`;
  for (let i = 0; i <= nx; i += xe) { const v = round(s.xMin + i * s.xStep); if (v !== 0 || zy !== Y(0)) body += t(X(v), zy + 16, fmt(v), 'vt-t vt-tickn'); }
  for (let j = 0; j <= ny; j += ye) { const v = round(s.yMin + j * s.yStep); if (v !== 0 || zx !== X(0)) body += t(zx - 6, Y(v) + 4, fmt(v), 'vt-t vt-tickn', 'end'); }
  if (s.xMin <= 0 && s.xMax >= 0 && s.yMin <= 0 && s.yMax >= 0) body += t(zx - 6, zy + 16, '0', 'vt-t vt-tickn', 'end');
  if (s.xLabel) body += t(left + (nx * cw) / 2, g.h - 8, s.xLabel, 'vt-t vt-axisname');
  if (s.yLabel) body += `<text class="vt-t vt-axisname" transform="translate(15 ${top + (ny * ch) / 2}) rotate(-90)" text-anchor="middle">${esc(s.yLabel)}</text>`;
  const chain = list.filter((p) => !p.loose);
  if (s.connect === 'polygon' && chain.length > 2) body += `<polygon class="vt-shape" points="${chain.map((p) => `${X(p.x)},${Y(p.y)}`).join(' ')}"/>`;
  else if (s.connect && s.connect !== 'none' && chain.length > 1) body += `<polyline class="vt-path" points="${(s.connect === 'line' ? [...chain].sort((a, b) => a.x - b.x) : chain).map((p) => `${X(p.x)},${Y(p.y)}`).join(' ')}"/>`;
  // Each name takes the first corner of its point that is free of other names and points. Up and to the left comes
  // first on a rising line (clear of it) and left of the y-axis (clear of the mirror point).
  const byX = [...chain].sort((a, b) => a.x - b.x);
  const rising = s.connect && !['none', 'polygon'].includes(s.connect) && byX.length > 1 && byX.at(-1).y > byX[0].y;
  // A name hovering over some other dot reads as that dot's name, so dots claim the space just above and below too.
  const taken = list.map((p) => [X(p.x) - 8, Y(p.y) - 20, X(p.x) + 8, Y(p.y) + 20]);
  const overlap = (a, own) => taken.reduce((sum, b, i) => (i === own ? sum : sum + Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]))), 0);
  let dots = '', names = '';
  list.forEach((p, i) => {
    const px = X(p.x), py = Y(p.y), w = String(p.label ?? '').length * 7.4;
    const flip = px > left + nx * cw - w - 14 || ((rising || p.x < 0) && px - w - 10 > left);
    dots += `<g class="vt-mark ${p.cls || ''}"><circle cx="${px}" cy="${py}" r="7"/></g>`;
    if (!p.label) return;
    const side = (toLeft, dy) => ({ x: px + (toLeft ? -10 : 10), y: py + dy, anchor: toLeft ? 'end' : 'start', x0: toLeft ? px - 10 - w : px + 10 });
    const mid = (dy) => ({ x: px, y: py + dy, anchor: 'middle', x0: px - w / 2 });
    const spots = [side(flip, -10), side(!flip, -10), side(flip, 21), side(!flip, 21), mid(-13), mid(24)]
      .map((c) => ({ ...c, box: [c.x0, c.y - 12, c.x0 + w, c.y + 3] }))
      .filter((c) => c.box[0] >= 0 && c.box[2] <= g.w && c.box[1] >= 0 && c.box[3] <= g.h);
    const best = spots.map((c) => ({ ...c, cost: overlap(c.box, i) })).sort((a, b) => a.cost - b.cost)[0] || { ...side(flip, -10), box: [px, py, px, py] };
    taken.push(best.box);
    names += `<g class="vt-mark ${p.cls || ''}">${t(best.x, best.y, p.label, 'vt-t vt-label', best.anchor)}</g>`;
  });
  body += dots + names;
  return `<svg class="vt-svg vt-svg--plane" viewBox="0 0 ${round(g.w)} ${round(g.h)}" role="img" aria-label="${esc(aria)}">${body}</svg>`;
}

/** One shaded row (tape / fraction bar) or a 10 × 10 grid; each part is tappable. */
export function shadeSvg(parts, count, grid, aria) {
  let body = '';
  if (grid) {
    for (let i = 0; i < 100; i++) body += `<rect class="vt-part${i < count ? ' is-on' : ''}" data-part="${i + 1}" x="${2 + (i % 10) * 24}" y="${2 + Math.floor(i / 10) * 24}" width="24" height="24"/>`;
    return `<svg class="vt-svg vt-svg--grid" viewBox="0 0 244 244" role="img" aria-label="${esc(aria)}">${body}</svg>`;
  }
  const w = 600 / parts;
  for (let i = 0; i < parts; i++) body += `<rect class="vt-part${i < count ? ' is-on' : ''}" data-part="${i + 1}" x="${round(2 + i * w)}" y="2" width="${round(w)}" height="48"/>`;
  return `<svg class="vt-svg" viewBox="0 0 604 52" role="img" aria-label="${esc(aria)}">${body}</svg>`;
}

/** Histogram (bars touch) or dot plot (stacked dots) from the student's counts. */
export function barsSvg(s, counts, aria, width = 600) {
  const n = s.labels.length, left = 56, top = 16, ph = 180, max = s.max;
  const w = Math.min(96, (Math.max(280, Math.min(600, width || 600)) - left - 20) / n);
  const W = left + w * n + 20, H = top + ph + 56, unit = ph / max;
  let body = '';
  const every = max > 12 ? Math.ceil(max / 8) : 1;
  for (let c = 0; c <= max; c += every) {
    body += `<line class="vt-grid" x1="${left}" y1="${top + ph - c * unit}" x2="${left + w * n}" y2="${top + ph - c * unit}"/>`;
    body += t(left - 8, top + ph - c * unit + 4, c, 'vt-t vt-tickn', 'end');
  }
  counts.forEach((c, i) => {
    const x = left + i * w;
    if (s.dots) for (let k = 0; k < c; k++) body += `<circle class="vt-dot" cx="${x + w / 2}" cy="${round(top + ph - (k + 0.5) * unit)}" r="${round(Math.min(9, unit / 2 - 1, w / 2 - 3))}"/>`;
    else if (c) body += `<rect class="vt-bar" x="${x}" y="${round(top + ph - c * unit)}" width="${w}" height="${round(c * unit)}"/>`;
    body += t(x + w / 2, top + ph + 18, s.labels[i], 'vt-t vt-tickn');
  });
  body += `<line class="vt-axis" x1="${left}" y1="${top + ph}" x2="${left + w * n}" y2="${top + ph}"/><line class="vt-axis" x1="${left}" y1="${top}" x2="${left}" y2="${top + ph}"/>`;
  if (s.xLabel) body += t(left + (w * n) / 2, H - 8, s.xLabel, 'vt-t vt-axisname');
  if (s.yLabel) body += `<text class="vt-t vt-axisname" transform="translate(14 ${top + ph / 2}) rotate(-90)" text-anchor="middle">${esc(s.yLabel)}</text>`;
  return `<svg class="vt-svg vt-svg--bars" viewBox="0 0 ${round(W)} ${H}" role="img" aria-label="${esc(aria)}">${body}</svg>`;
}

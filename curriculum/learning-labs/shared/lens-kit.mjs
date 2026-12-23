// Small HTML/SVG helpers shared by the lens modules.
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const svg = (body, label, h = 190, w = 600) => `<svg role="img" aria-label="${esc(label)}" class="lens-svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="background:#FFFFFF${w < 600 ? `;max-width:${Math.round(w * 1.4)}px` : ''}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
export const rect = (x, y, w, h, cls = 'shape', extra = '') => `<rect x="${x}" y="${y}" width="${Math.max(0, w)}" height="${Math.max(0, h)}" class="${cls}" rx="3" ${extra}/>`;
export const line = (x1, y1, x2, y2, cls = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}"/>`;
export const text = (x, y, t, anchor = 'middle', cls = '') => `<text x="${x}" y="${y}" text-anchor="${anchor}" class="${cls}">${esc(t)}</text>`;
export const rows = (list) => `<ul class="lens-list">${list.map((l) => `<li>${l}</li>`).join('')}</ul>`;
/** A table with a caption. The first cell of each row is its header; a cell may be { v, cls }. */
export const table = (caption, heads, body) => `<table class="lens-table lens-words"><caption>${esc(caption)}</caption><thead><tr>${heads.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${body
  .map(([head, ...cells]) => `<tr><th scope="row">${esc(head)}</th>${cells.map((c) => (typeof c === 'object' ? `<td class="${c.cls}">${esc(c.v)}</td>` : `<td>${esc(c)}</td>`)).join('')}</tr>`).join('')}</tbody></table>`;

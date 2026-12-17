// Rate Works — the math pictures: logbook tables and first-quadrant graphs.
// Pure string builders (SVG/HTML), so they render the same with or without
// WebGL and can be tested in Node. The math pictures are never drawn in 3D:
// they stay flat, labelled and exact.

import { MACHINE_BY_ID } from "./content.js";

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** A "nice" step so a y-axis has 5–10 labelled gridlines. */
export function niceStep(max) {
  const raw = max / 8;
  const pow = 10 ** Math.floor(Math.log10(raw));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * pow >= raw) return m * pow;
  return 10 * pow;
}

/**
 * @param {string} machineId
 * @param {Array<[number, number, string?]>} rows  [x, y, tag] tag "run" marks a student's own run
 */
export function tableHTML(machineId, rows, { caption } = {}) {
  const m = MACHINE_BY_ID[machineId];
  const hasRun = rows.some((r) => r[2] === "run");
  const body = rows
    .slice()
    .sort((a, b) => a[0] - b[0])
    .map(
      ([x, y, tag]) =>
        `<tr${tag === "run" ? ' class="rw-run"' : ""}><td>${x}</td><td>${y}</td>${
          !hasRun ? "" : tag === "run" ? '<td class="rw-tag">your run</td>' : "<td></td>"
        }</tr>`,
    )
    .join("");
  return `<table class="rw-table">
  <caption>${esc(caption || `${m.name} logbook`)}</caption>
  <thead><tr><th scope="col">${esc(m.x.short)} (${esc(m.x.letter)})<br><span>independent</span></th><th scope="col">${esc(m.y.short)} (${esc(m.y.letter)})<br><span>dependent</span></th>${hasRun ? '<th scope="col">note</th>' : ""}</tr></thead>
  <tbody>${body}</tbody>
</table>`;
}

/**
 * First-quadrant graph with labelled axes. Points are drawn as given.
 * opts.target draws a dashed horizontal line for an order size (fill orders only).
 */
export function graphSVG(machineId, rows, opts = {}) {
  const m = MACHINE_BY_ID[machineId];
  const W = 340;
  const H = 260;
  const L = 52;
  const R = 14;
  const T = 14;
  const B = 44;
  const xs = rows.map((r) => r[0]);
  const ys = rows.map((r) => r[1]);
  const xMax = Math.max(opts.xMax || 12, ...xs);
  const yTop = Math.max(...ys, opts.target || 0, opts.yMax || 0, 1);
  const yStep = niceStep(yTop);
  const yMax = Math.ceil(yTop / yStep) * yStep;
  const px = (x) => L + (x / xMax) * (W - L - R);
  const py = (y) => H - B - (y / yMax) * (H - T - B);
  const xStep = xMax > 16 ? 2 : 1;
  const parts = [];
  // grid
  for (let x = 0; x <= xMax; x += xStep) {
    parts.push(`<line class="g" x1="${px(x)}" y1="${py(0)}" x2="${px(x)}" y2="${py(yMax)}"/>`);
    parts.push(`<text class="tx" x="${px(x)}" y="${py(0) + 16}" text-anchor="middle">${x}</text>`);
  }
  for (let y = 0; y <= yMax + 1e-9; y += yStep) {
    parts.push(`<line class="g" x1="${px(0)}" y1="${py(y)}" x2="${px(xMax)}" y2="${py(y)}"/>`);
    parts.push(`<text class="ty" x="${px(0) - 6}" y="${py(y) + 4}" text-anchor="end">${+y.toFixed(2)}</text>`);
  }
  // axes
  parts.push(`<line class="ax" x1="${px(0)}" y1="${py(0)}" x2="${px(xMax)}" y2="${py(0)}"/>`);
  parts.push(`<line class="ax" x1="${px(0)}" y1="${py(0)}" x2="${px(0)}" y2="${py(yMax)}"/>`);
  parts.push(
    `<text class="al" x="${(px(0) + px(xMax)) / 2}" y="${H - 6}" text-anchor="middle">${esc(m.x.short)} (${esc(m.x.letter)})</text>`,
  );
  parts.push(
    `<text class="al" transform="translate(13 ${(py(0) + py(yMax)) / 2}) rotate(-90)" text-anchor="middle">${esc(m.y.short)} (${esc(m.y.letter)})</text>`,
  );
  if (opts.target) {
    parts.push(
      `<line class="tgt" x1="${px(0)}" y1="${py(opts.target)}" x2="${px(xMax)}" y2="${py(opts.target)}"/>`,
      `<text class="tl" x="${px(xMax) - 4}" y="${py(opts.target) - 6}" text-anchor="end">order: ${opts.target} ${esc(m.y.short)}</text>`,
    );
  }
  for (const [x, y, tag] of rows) {
    const cls = tag === "run" ? "pt run" : "pt";
    const lx = px(x) + (px(x) > W - 90 ? -8 : 8);
    const anchor = px(x) > W - 90 ? "end" : "start";
    parts.push(`<circle class="${cls}" cx="${px(x)}" cy="${py(y)}" r="5.5"/>`);
    parts.push(`<text class="pl" x="${lx}" y="${py(y) - 8}" text-anchor="${anchor}">(${x}, ${y})</text>`);
  }
  const desc = `Graph of ${m.y.short} against ${m.x.short}. Points: ${rows.map(([x, y]) => `(${x}, ${y})`).join(", ")}.${
    opts.target ? ` A dashed line marks the order of ${opts.target} ${m.y.short}.` : ""
  }`;
  return `<svg class="rw-graph" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(desc)}"><title>${esc(desc)}</title>${parts.join("")}</svg>`;
}

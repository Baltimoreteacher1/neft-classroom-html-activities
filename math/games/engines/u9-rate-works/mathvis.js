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
  // Point labels: try spots around each point and keep the first one that
  // touches no point, no earlier label, the order line's label or the frame.
  const R_PT = 7;
  const pts = rows.map(([x, y]) => [px(x), py(y)]);
  const taken = [];
  if (opts.target) {
    const tw = (`order: ${opts.target} ${m.y.short}`.length * 6.3) | 0;
    taken.push([px(xMax) - 4 - tw, py(opts.target) - 18, px(xMax) - 4, py(opts.target) - 2]);
  }
  const hits = (b) =>
    b[0] < L + 2 ||
    b[2] > W - 2 ||
    b[1] < 2 ||
    b[3] > py(0) - 2 ||
    pts.some(([cx, cy]) => cx + R_PT > b[0] && cx - R_PT < b[2] && cy + R_PT > b[1] && cy - R_PT < b[3]) ||
    taken.some((t) => t[0] < b[2] && t[2] > b[0] && t[1] < b[3] && t[3] > b[1]);
  const labels = [];
  rows.forEach(([x, y], i) => {
    const [cx, cy] = pts[i];
    const text = `(${x}, ${y})`;
    const w = text.length * 6.3;
    const h = 12;
    const spots = [
      [cx + 8, cy - 8, "start"],
      [cx - 8, cy - 8, "end"],
      [cx + 9, cy + 4, "start"],
      [cx - 9, cy + 4, "end"],
      [cx + 8, cy + 18, "start"],
      [cx - 8, cy + 18, "end"],
      [cx - w / 2, cy - 11, "start"],
      [cx - w / 2, cy + 21, "start"],
    ];
    let pick = spots[0];
    for (const s of spots) {
      const x0 = s[2] === "end" ? s[0] - w : s[0];
      const box = [x0, s[1] - h + 2, x0 + w, s[1] + 2];
      if (!hits(box)) {
        pick = s;
        taken.push(box);
        break;
      }
    }
    labels.push(`<text class="pl" x="${pick[0].toFixed(1)}" y="${pick[1].toFixed(1)}" text-anchor="${pick[2]}">${text}</text>`);
  });
  rows.forEach(([, , tag], i) => {
    parts.push(`<circle class="${tag === "run" ? "pt run" : "pt"}" cx="${pts[i][0]}" cy="${pts[i][1]}" r="5.5"/>`);
  });
  parts.push(...labels);
  const desc = `Graph of ${m.y.short} against ${m.x.short}. Points: ${rows.map(([x, y]) => `(${x}, ${y})`).join(", ")}.${
    opts.target ? ` A dashed line marks the order of ${opts.target} ${m.y.short}.` : ""
  }`;
  return `<svg class="rw-graph" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(desc)}"><title>${esc(desc)}</title>${parts.join("")}</svg>`;
}

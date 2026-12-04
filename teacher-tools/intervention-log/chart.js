// Intervention Log: progress-monitoring chart as inline SVG, with a text summary and a data table so the chart
// never carries information on its own. Styling lives in intervention-log.css (classes ch-*).
import { esc, fmt, fmtDate } from "./model.js";

const M = { l: 46, r: 14, t: 12, b: 30 };

function niceTicks(min, max, count = 5) {
  const raw = (max - min) / (count - 1);
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) || raw;
  const out = [];
  for (let v = Math.floor(min / step) * step; v <= max + step * 0.01; v += step) {
    out.push(Math.round(v * 1e6) / 1e6);
  }
  return out;
}

function extent(rec, an) {
  const times = an.pts.map((p) => p.t);
  const vals = an.pts.map((p) => p.score);
  if (an.win) {
    times.push(an.win.t0, an.win.t1);
    vals.push(an.win.b, an.win.g);
  }
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  const pad = (hi - lo || 1) * 0.12;
  return { t0: Math.min(...times), t1: Math.max(...times), v0: lo - pad, v1: hi + pad };
}

/** The SVG string. `id` makes the title/desc ids unique when several charts share a page. */
export function chartSvg(rec, an, { width = 640, height = 260, id = "c" } = {}) {
  if (!an.pts.length && !an.win) return "";
  const e = extent(rec, an);
  const spanT = e.t1 - e.t0 || 1;
  const ticks = niceTicks(e.v0, e.v1);
  const vMin = Math.min(e.v0, ticks[0]);
  const vMax = Math.max(e.v1, ticks[ticks.length - 1]);
  const x = (t) => M.l + ((t - e.t0) / spanT) * (width - M.l - M.r);
  const y = (v) => M.t + (1 - (v - vMin) / (vMax - vMin)) * (height - M.t - M.b);
  const pt = (t, v) => `${x(t).toFixed(1)} ${y(v).toFixed(1)}`;
  const out = [];
  for (const v of ticks) {
    out.push(
      `<line class="ch-grid" x1="${M.l}" x2="${width - M.r}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/>`,
      `<text class="ch-tick" x="${M.l - 6}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${fmt(v)}</text>`,
    );
  }
  for (let i = 0; i < 5; i++) {
    const t = e.t0 + (spanT * i) / 4;
    const anchor = i === 0 ? "start" : i === 4 ? "end" : "middle";
    out.push(
      `<text class="ch-tick" x="${x(t).toFixed(1)}" y="${height - 8}" text-anchor="${anchor}">${esc(fmtDate(t))}</text>`,
    );
  }
  if (an.win) {
    out.push(`<path class="ch-aim" d="M${pt(an.win.t0, an.win.b)} L${pt(an.win.t1, an.win.g)}"/>`);
  }
  if (an.trend) {
    const first = an.pts[0].t;
    const last = an.pts[an.pts.length - 1].t;
    out.push(
      `<path class="ch-trend" d="M${pt(first, an.trend.at(first))} L${pt(last, an.trend.at(last))}"/>`,
    );
  }
  if (an.pts.length) {
    out.push(
      `<path class="ch-data" d="${an.pts.map((p, i) => `${i ? "L" : "M"}${pt(p.t, p.score)}`).join(" ")}"/>`,
    );
  }
  for (const p of an.pts) {
    const cx = x(p.t).toFixed(1);
    const cy = y(p.score).toFixed(1);
    const tip = `<title>${esc(p.date)}: ${fmt(p.score)}${p.aim != null ? `, aim line ${fmt(p.aim)}` : ""}</title>`;
    out.push(
      p.below
        ? `<rect class="ch-sq" x="${(cx - 4.5).toFixed(1)}" y="${(cy - 4.5).toFixed(1)}" width="9" height="9">${tip}</rect>`
        : `<circle class="ch-dot" cx="${cx}" cy="${cy}" r="4.5">${tip}</circle>`,
    );
  }
  const label = `Progress chart for ${rec.student || "student"}${rec.area ? `, ${rec.area}` : ""}`;
  return `<svg class="ch" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="${id}-t ${id}-d"><title id="${id}-t">${esc(label)}</title><desc id="${id}-d">${esc(`${an.summary} ${an.decision.label}. ${an.decision.detail}`)}</desc>${out.join("")}</svg>`;
}

export const legendHtml = () =>
  `<ul class="ch-legend" aria-hidden="true"><li><svg width="30" height="12"><path class="ch-data" d="M2 6 L28 6"/></svg>Scores (square = below aim line)</li><li><svg width="30" height="12"><path class="ch-aim" d="M2 6 L28 6"/></svg>Aim line</li><li><svg width="30" height="12"><path class="ch-trend" d="M2 6 L28 6"/></svg>Trend line</li></ul>`;

/** Date / score / aim / difference table. `deletable` adds a Delete button per row. */
export function dataTableHtml(rec, an, { deletable = false, limit = 0 } = {}) {
  const pts = limit ? an.pts.slice(-limit) : an.pts;
  if (!pts.length) return "";
  const rows = pts
    .map((p) => {
      const diff = p.aim == null ? "" : fmt(p.score - p.aim);
      const sign = p.aim != null && p.score - p.aim > 0 ? "+" : "";
      const del = deletable
        ? `<td class="tt-noprint"><button type="button" class="tt-btn is-quiet is-danger" data-act="delpoint" data-id="${esc(rec.id)}" data-date="${esc(p.date)}" data-score="${esc(p.score)}" aria-label="Delete the score of ${fmt(p.score)} on ${esc(p.date)}">Delete</button></td>`
        : "";
      return `<tr><td>${esc(p.date)}</td><td>${fmt(p.score)}</td><td>${p.aim == null ? "" : fmt(p.aim)}</td><td>${sign}${diff}${p.below ? " (below)" : ""}</td>${del}</tr>`;
    })
    .join("");
  const head = deletable
    ? '<th scope="col" class="tt-noprint"><span class="tt-sr">Actions</span></th>'
    : "";
  return `<table class="tt-table iv-table"><caption class="tt-sr">Scores for ${esc(rec.student)}, ${esc(rec.area)}</caption><thead><tr><th scope="col">Date</th><th scope="col">Score</th><th scope="col">Aim line</th><th scope="col">Difference</th>${head}</tr></thead><tbody>${rows}</tbody></table>`;
}

/** Text summary, chart, legend and a collapsed table. Used on cards. */
export function chartBlockHtml(rec, an, id) {
  const svg = chartSvg(rec, an, { id });
  return `<figure class="iv-figure"><figcaption class="iv-summary">${esc(an.summary)}</figcaption>${svg ? `${svg}${legendHtml()}` : ""}${an.pts.length ? `<details class="iv-details"><summary>Show scores as a table</summary>${dataTableHtml(rec, an, { deletable: true })}</details>` : ""}</figure>`;
}

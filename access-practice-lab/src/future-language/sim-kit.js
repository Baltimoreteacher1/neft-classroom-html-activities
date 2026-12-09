// Future Language Lab — shared helpers for the Language-Powered Simulation drawings (sim-models-a/b.js).
//
// Each model is two pure functions: geometry(vars, out, triggered) -> { [part]: { attr: value, text } } and
// template(g) -> SVG string. The template prints every part once with the geometry's attributes, so a fresh render
// and an in-place patch (updateSimulationSVG applies the same geometry with setAttribute/textContent) can never
// disagree: the structure is fixed, only attributes and text move.

export const FONT = "Atkinson Hyperlegible, Inter, system-ui, sans-serif";

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
export const r1 = (v) => Math.round(v * 10) / 10;

/** Linear colour mix between two #rrggbb values, t in 0..1. */
export function mix(a, b, t) {
  const p = (h) => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  const k = clamp(num(t), 0, 1);
  return `#${x
    .map((c, i) =>
      Math.round(c + (y[i] - c) * k)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const esc = (v) => String(v ?? "").replace(/[&<>"]/g, (c) => ESC[c]);

/** ` data-sim-part="id" attr="value" ...` for a part (the `text` key is printed by t()). */
export function a(g, id) {
  const spec = g[id] || {};
  const attrs = Object.entries(spec)
    .filter(([k]) => k !== "text")
    .map(([k, v]) => ` ${k}="${esc(v)}"`)
    .join("");
  return ` data-sim-part="${id}"${attrs}`;
}

/** Escaped text content of a part. */
export const t = (g, id) => esc(g[id]?.text ?? "");

/** Point on a semicircle dial: v 0..1 from left (0) over the top to right (1). */
export function dialPoint(cx, cy, r, v) {
  const ang = Math.PI * clamp(v, 0, 1);
  return [r1(cx - r * Math.cos(ang)), r1(cy - r * Math.sin(ang))];
}

/** Arc path along a dial between two 0..1 positions. */
export function dialArc(cx, cy, r, v0, v1) {
  const [x0, y0] = dialPoint(cx, cy, r, v0);
  const [x1, y1] = dialPoint(cx, cy, r, v1);
  return `M${x0} ${y0} A${r} ${r} 0 0 1 ${x1} ${y1}`;
}

/** Opacity style helper: shows a part (1) or keeps it in the structure but hidden (0). */
export const show = (on, extra = "") => ({
  style: `opacity:${on ? 1 : 0}${extra ? `;${extra}` : ""}`,
});

/** The SVG frame every simulation shares (decorative: the stage wrapper carries the accessible name). */
export const simFrame = (modelId, body, h = 360) =>
  `<svg viewBox="0 0 680 ${h}" width="680" height="${h}" class="fl-stage-svg fl-sim-svg" data-fl-sim-model="${modelId}" aria-hidden="true" focusable="false">${body}<g class="fl-ghost-layer" data-sim-ghost-layer></g></svg>`;

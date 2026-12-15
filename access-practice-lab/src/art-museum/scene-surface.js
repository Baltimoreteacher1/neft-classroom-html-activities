// The drawing surface two activities share: Describe-to-Draw (a robot draws the shapes it understood) and the curator
// challenge (a visitor makes a raised-line drawing from a description). Returns SVG strings; no DOM.
import { GAME_COLORS } from "./frames.js";

const attr = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** One labeled drawing surface. `label` "" marks it as decoration beside text that already says the same thing. */
export const surfaceSVG = ({ w, h, label = "", body, paper = "#fcfdff", cls = "am-scene" }) =>
  `<svg class="${cls}" viewBox="0 0 ${w} ${h}" ${label ? `role="img" aria-label="${attr(label)}"` : 'aria-hidden="true" focusable="false"'}><rect width="${w}" height="${h}" fill="${paper}"/>${body}</svg>`;

const SHAPE_PATH = {
  circle: (s) => `<circle cx="0" cy="0" r="${s * 0.42}"/>`,
  square: (s) => `<rect x="${-s * 0.4}" y="${-s * 0.4}" width="${s * 0.8}" height="${s * 0.8}"/>`,
  triangle: (s) => `<polygon points="0,${-s * 0.45} ${s * 0.43},${s * 0.38} ${-s * 0.43},${s * 0.38}"/>`,
  star: (s) => `<polygon points="${[...Array(10)].map((_, i) => { const r = (i % 2 ? 0.2 : 0.46) * s; const a = (Math.PI / 5) * i - Math.PI / 2; return `${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`; }).join(" ")}"/>`,
};

/** Describe-to-Draw: one scene as a grid. Objects with a null cell are left out (the learner never said where). */
export function gridSceneSVG(g, objects, label) {
  const cell = 90;
  const w = g.cols * cell;
  const h = g.rows * cell;
  const shapes = objects.filter((o) => o.r !== null && o.c !== null && GAME_COLORS[o.color] && SHAPE_PATH[o.shape]).map((o) => {
    const s = (o.size === "small" ? 0.55 : 1) * cell * 0.86;
    return `<g transform="translate(${o.c * cell + cell / 2},${o.r * cell + cell / 2})" fill="${GAME_COLORS[o.color]}" stroke="#212121" stroke-width="2">${SHAPE_PATH[o.shape](s)}</g>`;
  });
  const lines = [...Array(g.cols + 1)].map((_, i) => `<line x1="${i * cell}" y1="0" x2="${i * cell}" y2="${h}"/>`).concat([...Array(g.rows + 1)].map((_, i) => `<line x1="0" y1="${i * cell}" x2="${w}" y2="${i * cell}"/>`));
  return surfaceSVG({ w, h, label, body: `<g stroke="#d8cdbb" stroke-width="1.5">${lines.join("")}</g>${shapes.join("")}` });
}

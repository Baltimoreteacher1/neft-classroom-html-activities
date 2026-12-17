// SVG drawing for the Intonation Mirror: the guide line, up to three tries in fading colours, and stress dots.
// Pure string builders (no DOM) so they can be tested and re-rendered in place.
import { esc } from "../util.js";

export const VIEW = Object.freeze({ w: 600, h: 220, padX: 14, padY: 18, range: 7 });

const xOf = (x) => VIEW.padX + x * (VIEW.w - 2 * VIEW.padX);
const yOf = (st) => {
  const c = Math.max(-VIEW.range, Math.min(VIEW.range, st));
  return VIEW.h / 2 - (c / VIEW.range) * (VIEW.h / 2 - VIEW.padY);
};
const f1 = (n) => Math.round(n * 10) / 10;

/** Points [y…] evenly spread over [0, 1] → a smooth Catmull-Rom path through them (as cubic Béziers). */
export function smoothPath(values) {
  if (!values?.length) return "";
  const pts = values.map((y, i) => [
    xOf(values.length === 1 ? 0.5 : i / (values.length - 1)),
    yOf(y),
  ]);
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${f1(c1[0])} ${f1(c1[1])} ${f1(c2[0])} ${f1(c2[1])} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  return d;
}

/** Value of a sampled contour at x in [0, 1] (linear). */
export function valueAt(values, x) {
  if (!values?.length) return 0;
  const p = Math.max(0, Math.min(1, x)) * (values.length - 1);
  const i = Math.floor(p);
  const j = Math.min(values.length - 1, i + 1);
  return values[i] + (values[j] - values[i]) * (p - i);
}

// Newest try first: strongest colour and a solid line; older tries fade and use dashes, so colour is never the only cue.
export const ATTEMPT_STYLE = [
  { opacity: 1, dash: "" },
  { opacity: 0.55, dash: "10 6" },
  { opacity: 0.32, dash: "3 6" },
];

/**
 * The full chart. `attempts` is oldest → newest ([{ pts, dots }]). `labelledBy` names the element that describes it.
 * `drawNew` animates the newest line (the stylesheet turns the animation off under reduced motion).
 */
export function chartSVG({
  guide,
  guideDots = [],
  attempts = [],
  labelledBy = "",
  drawNew = false,
  compact = false,
}) {
  const grid = [-4, 0, 4]
    .map(
      (v) =>
        `<line class="im-grid${v === 0 ? " is-mid" : ""}" x1="${VIEW.padX}" x2="${VIEW.w - VIEW.padX}" y1="${f1(yOf(v))}" y2="${f1(yOf(v))}"/>`,
    )
    .join("");
  const guideD = smoothPath(guide);
  const guideMarks = guideDots
    .map(
      (d) =>
        `<circle class="im-gdot${d.size > 1 ? " is-main" : ""}" cx="${f1(xOf(d.x))}" cy="${f1(yOf(valueAt(guide, d.x)))}" r="${d.size > 1 ? 9 : 6}"/>`,
    )
    .join("");
  const newest = attempts.length - 1;
  const lines = attempts
    .map((a, i) => {
      const age = newest - i;
      const s = ATTEMPT_STYLE[age] || ATTEMPT_STYLE.at(-1);
      const cls = `im-try im-try-${age}${drawNew && age === 0 ? " is-new" : ""}`;
      return `<path class="${cls}" d="${smoothPath(a.pts)}" pathLength="1" style="opacity:${s.opacity}"${s.dash ? ` stroke-dasharray="${s.dash}"` : ""}/>`;
    })
    .join("");
  const last = attempts[newest];
  const tryDots = last?.dots?.length
    ? last.dots
        .map(
          (d) =>
            `<circle class="im-udot" cx="${f1(xOf(d.x))}" cy="${f1(yOf(valueAt(last.pts, d.x)))}" r="${f1(4 + 6 * d.size)}"/>`,
        )
        .join("")
    : "";
  const label = labelledBy ? ` aria-labelledby="${esc(labelledBy)}"` : ' aria-hidden="true"';
  return `<svg class="im-svg${compact ? " is-compact" : ""}" viewBox="0 0 ${VIEW.w} ${VIEW.h}" role="img"${label} focusable="false">
<g aria-hidden="true">${grid}
<path class="im-guide-halo" d="${guideD}"/>
<path class="im-guide" d="${guideD}"/>
${guideMarks}${lines}${tryDots}</g></svg>`;
}

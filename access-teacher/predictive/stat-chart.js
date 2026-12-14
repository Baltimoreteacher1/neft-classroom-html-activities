// Small honest charts for the Statistical lab, drawn as inline SVG (no library, no network). Every chart has a text
// alternative through the caller's data table; meaning never rests on colour alone (shapes, dashes and labels carry it).
import { s } from "./dom.js";

const W = 420;
const M = { l: 46, r: 14, t: 12, b: 34 };
const fmtTick = (v) => (Math.abs(v) >= 100 ? v.toFixed(0) : Number(v.toFixed(2)).toString());

/** Round tick values spanning [lo, hi]. */
export function niceTicks(lo, hi, count = 5) {
  if (!(hi > lo)) return [lo];
  const raw = (hi - lo) / Math.max(1, count - 1);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((x) => x >= raw);
  const out = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-9; v += step)
    out.push(Number(v.toFixed(10)));
  return out;
}

const scaleOf = (lo, hi, a, b) => (v) => a + ((v - lo) / (hi - lo || 1)) * (b - a);
const pad = (lo, hi) => {
  const p = (hi - lo || Math.abs(hi) || 1) * 0.08;
  return [lo - p, hi + p];
};
/** Spread equal-ish values vertically so dots do not hide each other (deterministic). */
const stack = (values, x, tol) => {
  const placed = [];
  return values.map((v) => {
    const near = placed.filter((q) => Math.abs(x(q.v) - x(v)) < tol).length;
    placed.push({ v });
    return near;
  });
};
const svg = (label, height, kids) =>
  s(
    "svg",
    {
      viewBox: `0 0 ${W} ${height}`,
      role: "img",
      "aria-label": label,
      class: "pi-stat-svg",
      focusable: "false",
    },
    kids,
  );
const text = (x, y, t, extra = {}) => s("text", { x, y, class: "pi-stat-t", ...extra }, t);
const xAxis = (ticks, x, y, label) => [
  s("line", { x1: M.l, x2: W - M.r, y1: y, y2: y, class: "pi-stat-axis" }),
  ...ticks.flatMap((t) => [
    s("line", { x1: x(t), x2: x(t), y1: y, y2: y + 4, class: "pi-stat-axis" }),
    text(x(t), y + 16, fmtTick(t), { "text-anchor": "middle" }),
  ]),
  text((M.l + W - M.r) / 2, y + 30, label, {
    "text-anchor": "middle",
    class: "pi-stat-t pi-stat-label",
  }),
];
const diamond = (cx, cy, r = 6) =>
  s("path", {
    d: `M${cx} ${cy - r}L${cx + r} ${cy}L${cx} ${cy + r}L${cx - r} ${cy}Z`,
    class: "pi-stat-center",
  });

/** Dots for each student's change with a zero line and the estimate and its 95% CI. */
function diffChart({ points, unit, center }) {
  const vals = points.map((p) => p.v);
  const lo0 = Math.min(0, ...vals, center?.ci?.[0] ?? 0);
  const hi0 = Math.max(0, ...vals, center?.ci?.[1] ?? 0);
  const [lo, hi] = pad(lo0, hi0);
  const x = scaleOf(lo, hi, M.l, W - M.r);
  const rows = stack(vals, x, 9);
  const top = 110;
  const kids = [
    s("line", { x1: x(0), x2: x(0), y1: M.t, y2: top, class: "pi-stat-zero" }),
    text(x(0) + 4, M.t + 10, "no change"),
  ];
  points.forEach((p, i) =>
    kids.push(
      s(
        "circle",
        { cx: x(p.v), cy: top - 14 - rows[i] * 9, r: 4, class: "pi-stat-dot" },
        s("title", {}, `${p.label}: ${p.v.toFixed(1)}`),
      ),
    ),
  );
  if (center) {
    const y = top + 18;
    if (center.ci)
      kids.push(
        s("line", { x1: x(center.ci[0]), x2: x(center.ci[1]), y1: y, y2: y, class: "pi-stat-ci" }),
        s("line", {
          x1: x(center.ci[0]),
          x2: x(center.ci[0]),
          y1: y - 5,
          y2: y + 5,
          class: "pi-stat-ci",
        }),
        s("line", {
          x1: x(center.ci[1]),
          x2: x(center.ci[1]),
          y1: y - 5,
          y2: y + 5,
          class: "pi-stat-ci",
        }),
      );
    kids.push(
      diamond(x(center.value), y),
      text(M.l, y + 20, "Diamond = estimate; bar = 95% CI", { class: "pi-stat-t pi-stat-label" }),
    );
  }
  return svg(
    `Dot plot of ${points.length} student changes in ${unit}. Zero means no change.`,
    190,
    [...kids, ...xAxis(niceTicks(lo, hi), x, top, `Change (${unit})`)].map((k) => k),
  );
}

/** One strip of dots per group with the group mean as a diamond. */
function groupsChart({ groups, unit }) {
  const all = groups.flatMap((g) => g.points.map((p) => p.v));
  const [lo, hi] = pad(Math.min(...all), Math.max(...all));
  const x = scaleOf(lo, hi, M.l + 40, W - M.r);
  const rowH = 52;
  const kids = [];
  groups.forEach((g, gi) => {
    const y = M.t + 16 + gi * rowH;
    const rows = stack(
      g.points.map((p) => p.v),
      x,
      9,
    );
    kids.push(
      text(2, y + 4, g.label.length > 9 ? `${g.label.slice(0, 8)}…` : g.label, {
        class: "pi-stat-t pi-stat-label",
      }),
      s("line", { x1: M.l + 40, x2: W - M.r, y1: y + 10, y2: y + 10, class: "pi-stat-grid" }),
    );
    g.points.forEach((p, i) =>
      kids.push(
        s(
          "circle",
          { cx: x(p.v), cy: y - rows[i] * 8, r: 4, class: "pi-stat-dot" },
          s("title", {}, `${p.label}: ${p.v.toFixed(1)}`),
        ),
      ),
    );
    const m = g.points.reduce((a, p) => a + p.v, 0) / g.points.length;
    kids.push(diamond(x(m), y + 10, 5));
  });
  const base = M.t + 16 + groups.length * rowH;
  return svg(
    `Dot plot comparing ${groups.map((g) => `${g.label} (n = ${g.points.length})`).join(" and ")} in ${unit}. Diamonds mark each group's mean.`,
    base + 52,
    [
      ...kids,
      ...xAxis(niceTicks(lo, hi), x, base, unit),
      text(M.l + 40, base + 44, "Diamond = group mean", { class: "pi-stat-t pi-stat-label" }),
    ],
  );
}

/** Scatter with fitted line, 95% CI band for the mean (shaded) and 95% prediction interval (dashed). */
function scatterChart({ points, names }, fit) {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const [xl, xh] = pad(Math.min(...xs), Math.max(...xs));
  const bandLo = fit ? fit.curve.map((c) => c.prediction[0]) : [];
  const bandHi = fit ? fit.curve.map((c) => c.prediction[1]) : [];
  const [yl, yh] = pad(Math.min(...ys, ...bandLo), Math.max(...ys, ...bandHi));
  const x = scaleOf(xl, xh, M.l, W - M.r);
  const top = 190;
  const y = scaleOf(yl, yh, top, M.t);
  const kids = [];
  if (fit) {
    const up = fit.curve.map((c) => `${x(c.x)},${y(c.mean[1])}`);
    const down = fit.curve.map((c) => `${x(c.x)},${y(c.mean[0])}`).reverse();
    kids.push(s("polygon", { points: [...up, ...down].join(" "), class: "pi-stat-band" }));
    for (const k of [0, 1])
      kids.push(
        s("polyline", {
          points: fit.curve.map((c) => `${x(c.x)},${y(c.prediction[k])}`).join(" "),
          class: "pi-stat-pred",
        }),
      );
    kids.push(
      s("polyline", {
        points: fit.curve.map((c) => `${x(c.x)},${y(c.fit)}`).join(" "),
        class: "pi-stat-fit",
      }),
    );
  }
  points.forEach((p) =>
    kids.push(
      s(
        "circle",
        { cx: x(p.x), cy: y(p.y), r: 4, class: "pi-stat-dot" },
        s("title", {}, `${p.label}: ${names[0]} ${p.x.toFixed(1)}, ${names[1]} ${p.y.toFixed(1)}`),
      ),
    ),
  );
  const yTicks = niceTicks(yl, yh, 4);
  const yAxis = [
    s("line", { x1: M.l, x2: M.l, y1: M.t, y2: top, class: "pi-stat-axis" }),
    ...yTicks.map((t) => text(M.l - 6, y(t) + 4, fmtTick(t), { "text-anchor": "end" })),
  ];
  return svg(
    `Scatter plot of ${names[1]} against ${names[0]} for ${points.length} students${fit ? " with a fitted line and uncertainty bands" : ""}.`,
    232,
    [
      ...kids,
      ...yAxis,
      ...xAxis(niceTicks(xl, xh), x, top, names[0]),
      text(2, 10, names[1], { class: "pi-stat-t pi-stat-label" }),
    ],
  );
}

const wilson = (k, n) => {
  const z = 1.959964;
  const p = k / n;
  const d = 1 + (z * z) / n;
  const c = (p + (z * z) / (2 * n)) / d;
  const h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return [Math.max(0, c - h), Math.min(1, c + h)];
};

/** Share at or above a level per group, with a Wilson 95% interval whisker. */
function ratesChart({ groups }) {
  const x = scaleOf(0, 1, M.l + 40, W - M.r);
  const kids = [];
  groups.forEach((g, i) => {
    const y = M.t + 18 + i * 44;
    const [lo, hi] = wilson(g.yes, g.n);
    kids.push(
      text(2, y + 4, g.label.length > 9 ? `${g.label.slice(0, 8)}…` : g.label, {
        class: "pi-stat-t pi-stat-label",
      }),
      s("rect", { x: x(0), y: y - 8, width: x(1) - x(0), height: 16, class: "pi-stat-track" }),
      s("rect", {
        x: x(0),
        y: y - 8,
        width: x(g.yes / g.n) - x(0),
        height: 16,
        class: "pi-stat-fill",
      }),
      s("line", { x1: x(lo), x2: x(hi), y1: y + 15, y2: y + 15, class: "pi-stat-ci" }),
      text(x(1) - 2, y + 4, `${g.yes} of ${g.n}`, {
        "text-anchor": "end",
        class: "pi-stat-t pi-stat-on",
      }),
    );
  });
  const base = M.t + 18 + groups.length * 44;
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  return svg(
    `Share at or above the level: ${groups.map((g) => `${g.label} ${g.yes} of ${g.n}`).join("; ")}. Whiskers show 95% Wilson intervals.`,
    base + 42,
    [...kids, ...xAxis(ticks, x, base - 6, "Share of students (whisker = 95% interval)")].map(
      (k) => k,
    ),
  );
}

/** Build the SVG for a result's chart spec (and fit for scatter). Returns null when there is nothing to draw. */
export function drawChart(result) {
  const c = result.chart;
  if (!c) return null;
  if (c.type === "diff") return c.points.length ? diffChart(c) : null;
  if (c.type === "groups") return c.groups.every((g) => g.points.length) ? groupsChart(c) : null;
  if (c.type === "scatter") return c.points.length ? scatterChart(c, result.fit) : null;
  if (c.type === "rates") return ratesChart(c);
  return null;
}

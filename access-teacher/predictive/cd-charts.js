// SVG charts for the Class data destination: bars, histogram, line and scatter. No library. Every chart is a
// <figure class="cd-chart"> holding an svg with role="img" and an aria-label that states the finding, the
// optional caption, and a "Show the data" disclosure with the same numbers as a table. Values are always printed
// on the chart, so meaning never depends on colour alone. All text goes in as text nodes (dom.js).
import { describeCorrelation, finite, linearRegression, pearson, round } from "./cd-core.js";
import { h, s, table } from "./dom.js";

const W = 560;
const PALETTE = ["#0b6a62", "#9a4a26", "#2e4a94", "#8a3a5c"];
const MARKS = ["circle", "square", "diamond", "triangle"];
const CHAR = 7; // average glyph width at the 13px chart font
let seq = 0;

const clip = (str, n) => (str.length > n ? `${str.slice(0, Math.max(1, n - 1))}…` : str);
const fixed = (n) => String(Number(n.toFixed(2)));

/** Round tick values spanning [lo, hi]. */
export function niceTicks(lo, hi, count = 5) {
  const top = hi > lo ? hi : lo + 1;
  const raw = (top - lo) / count;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const f = raw / pow;
  const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * pow;
  const start = Math.floor(lo / step + 1e-9) * step;
  const end = Math.ceil(top / step - 1e-9) * step;
  const ticks = [];
  for (let v = start; v <= end + step / 2; v += step) ticks.push(Number(v.toFixed(10)));
  return ticks;
}

function frame(width, height, title, summary, caption) {
  const label = [title, summary, caption].filter(Boolean).join(". ").replace(/\.\./g, ".");
  return s(
    "svg",
    {
      viewBox: `0 0 ${width} ${height}`,
      role: "img",
      class: "cd-svg",
      "aria-label": label,
      preserveAspectRatio: "xMidYMid meet",
    },
    s("title", {}, title),
    s("desc", {}, summary),
  );
}

function figure({ title, svg, headers, rows, caption, legend = null }) {
  return h(
    "figure",
    { class: "cd-chart" },
    svg,
    legend,
    caption ? h("figcaption", { class: "cd-chart-cap" }, caption) : null,
    h(
      "details",
      { class: "cd-data" },
      h("summary", {}, "Show the data"),
      table(`Data for ${title}`, headers, rows),
    ),
  );
}

const text = (x, y, str, cls, anchor = "middle", extra = {}) =>
  s("text", { x, y, class: cls, "text-anchor": anchor, ...extra }, str);

function mark(kind, cx, cy, r, color) {
  const attrs = { class: "cd-mark", style: `fill:${color}` };
  if (kind === "square")
    return s("rect", { x: cx - r, y: cy - r, width: 2 * r, height: 2 * r, ...attrs });
  if (kind === "diamond")
    return s("polygon", {
      points: `${cx},${cy - r - 1} ${cx + r + 1},${cy} ${cx},${cy + r + 1} ${cx - r - 1},${cy}`,
      ...attrs,
    });
  if (kind === "triangle")
    return s("polygon", {
      points: `${cx},${cy - r - 1} ${cx + r + 1},${cy + r} ${cx - r - 1},${cy + r}`,
      ...attrs,
    });
  return s("circle", { cx, cy, r, ...attrs });
}

/** Category labels along the bottom; rotated when the columns are too narrow for horizontal text. */
function bottomLabels(svg, labels, xOf, step, y) {
  const fit = Math.floor((step - 4) / CHAR);
  const tilt = fit < 9;
  labels.forEach((label, i) => {
    const x = xOf(i);
    svg.append(
      tilt
        ? text(x, y + 6, clip(label, 18), "cd-axis", "end", {
            transform: `rotate(-35 ${x} ${y + 6})`,
          })
        : text(x, y + 14, clip(label, fit), "cd-axis"),
    );
  });
  return tilt;
}

/**
 * Bars for one measure. `values` align with `labels`; `max` fixes the scale (for example 100), else it fits the
 * data. horizontal=true lays long labels (standard names) down the left side.
 */
export function barsChart({
  title,
  labels,
  values,
  max = null,
  color = "var(--teal)",
  horizontal = false,
  format = String,
  caption = "",
  labelHeader = "Group",
  valueHeader = "Value",
  summary = null,
}) {
  const items = labels
    .map((label, i) => ({ label: String(label), value: values[i] }))
    .filter((d) => finite(d.value));
  const dataMax = Math.max(...items.map((d) => d.value), 0);
  const dataMin = Math.min(...items.map((d) => d.value), 0);
  const ticks = niceTicks(dataMin, max ?? (dataMax > 0 ? dataMax : dataMin < 0 ? 0 : 1));
  const axisMin = ticks[0];
  const axisMax = max ?? ticks.at(-1);
  const span = axisMax - axisMin || 1;
  const frac = (v) => (Math.max(axisMin, Math.min(axisMax, v)) - axisMin) / span;
  const hi = items.reduce((a, d) => (d.value > a.value ? d : a), items[0] || { value: -Infinity });
  const lo = items.reduce((a, d) => (d.value < a.value ? d : a), items[0] || { value: Infinity });
  const finding =
    summary ??
    (items.length
      ? `${items.length} bar${items.length === 1 ? "" : "s"}. Highest: ${hi.label}, ${format(hi.value)}. Lowest: ${lo.label}, ${format(lo.value)}.`
      : "No data.");
  const rows = items.map((d) => [d.label, format(d.value)]);
  const fill = `fill:${color}`;

  if (horizontal) {
    const labelW = Math.min(
      210,
      Math.max(60, ...items.map((d) => clip(d.label, 32).length * CHAR + 14)),
    );
    const M = { l: labelW, r: 52, t: 8, b: 30 };
    const rowH = 30;
    const height = M.t + items.length * rowH + M.b;
    const plotW = W - M.l - M.r;
    const xOf = (v) => M.l + frac(v) * plotW;
    const svg = frame(W, height, title, finding, caption);
    for (const t of ticks.filter((v) => v >= axisMin && v <= axisMax)) {
      svg.append(
        s("line", {
          x1: xOf(t),
          x2: xOf(t),
          y1: M.t,
          y2: height - M.b,
          class: t === 0 && axisMin < 0 ? "cd-grid cd-zero" : "cd-grid",
        }),
      );
      svg.append(text(xOf(t), height - M.b + 18, format(t), "cd-axis"));
    }
    items.forEach((d, i) => {
      const y = M.t + i * rowH;
      const x0 = Math.min(xOf(0), xOf(d.value));
      const w = Math.abs(xOf(d.value) - xOf(0));
      svg.append(
        s(
          "g",
          {},
          s("title", {}, `${d.label}: ${format(d.value)}`),
          text(M.l - 8, y + rowH / 2 + 4, clip(d.label, 32), "cd-axis cd-cat", "end"),
          s("rect", {
            x: x0,
            y: y + 4,
            width: w,
            height: rowH - 8,
            rx: 3,
            class: "cd-bar",
            style: fill,
          }),
          text(
            Math.max(xOf(d.value), xOf(0)) + 6,
            y + rowH / 2 + 4,
            format(d.value),
            "cd-val",
            "start",
          ),
        ),
      );
    });
    return figure({ title, svg, headers: [labelHeader, valueHeader], rows, caption });
  }

  const n = Math.max(items.length, 1);
  const M = { l: 44, r: 12, t: 24, b: 34 };
  const plotW = W - M.l - M.r;
  const step = plotW / n;
  const xOf = (i) => M.l + step * (i + 0.5);
  const needsTilt = Math.floor((step - 4) / CHAR) < 9;
  if (needsTilt) M.b = 78;
  const height = 280 + (needsTilt ? 44 : 0);
  const plotH = height - M.t - M.b;
  const yOf = (v) => M.t + plotH - frac(v) * plotH;
  const svg = frame(W, height, title, finding, caption);
  for (const t of ticks.filter((v) => v >= axisMin && v <= axisMax)) {
    svg.append(s("line", { x1: M.l, x2: W - M.r, y1: yOf(t), y2: yOf(t), class: "cd-grid" }));
    svg.append(text(M.l - 6, yOf(t) + 4, format(t), "cd-axis", "end"));
  }
  const bw = Math.min(step * 0.7, 72);
  items.forEach((d, i) => {
    svg.append(
      s(
        "g",
        {},
        s("title", {}, `${d.label}: ${format(d.value)}`),
        s("rect", {
          x: xOf(i) - bw / 2,
          y: Math.min(yOf(d.value), yOf(0)),
          width: bw,
          height: Math.abs(yOf(d.value) - yOf(0)),
          rx: 3,
          class: "cd-bar",
          style: fill,
        }),
        text(xOf(i), (d.value >= 0 ? yOf(d.value) : yOf(0)) - 6, format(d.value), "cd-val"),
      ),
    );
  });
  bottomLabels(
    svg,
    items.map((d) => d.label),
    xOf,
    step,
    M.t + plotH,
  );
  return figure({ title, svg, headers: [labelHeader, valueHeader], rows, caption });
}

export const DEFAULT_BINS = [
  { label: "0–49", min: 0, max: 49 },
  { label: "50–59", min: 50, max: 59 },
  { label: "60–69", min: 60, max: 69 },
  { label: "70–79", min: 70, max: 79 },
  { label: "80–89", min: 80, max: 89 },
  { label: "90–100", min: 90, max: 100 },
];

/** Count values into bins. A value between two bins joins the lower one; outside the range joins the nearest end. */
export function binCounts(values, bins = DEFAULT_BINS) {
  const counts = bins.map(() => 0);
  for (const v of values.filter(finite)) {
    let at = bins.findIndex((b) => v >= b.min && v <= b.max);
    if (at === -1) at = v < bins[0].min ? 0 : bins.findLastIndex((b) => v > b.max);
    counts[Math.max(0, at)] += 1;
  }
  return counts;
}

/** Score histogram: how many records fall in each score range. */
export function histogramChart({ title, values, bins = DEFAULT_BINS, caption = "" }) {
  const counts = binCounts(values, bins);
  const total = counts.reduce((a, b) => a + b, 0);
  const peak = counts.indexOf(Math.max(...counts));
  return barsChart({
    title,
    labels: bins.map((b) => b.label),
    values: counts,
    caption,
    labelHeader: "Score range",
    valueHeader: "Records",
    summary: total
      ? `${total} records in ${bins.length} score ranges. Most records, ${counts[peak]}, are in ${bins[peak].label}.`
      : "No records.",
  });
}

function seriesSummary(series, labels) {
  return series
    .map((sr) => {
      const idx = sr.values.map((v, i) => (finite(v) ? i : -1)).filter((i) => i >= 0);
      if (!idx.length) return `${sr.name}: no values.`;
      const a = idx[0];
      const b = idx.at(-1);
      return a === b
        ? `${sr.name}: ${fixed(sr.values[a])} at ${labels[a]}.`
        : `${sr.name}: ${fixed(sr.values[a])} at ${labels[a]}, ${fixed(sr.values[b])} at ${labels[b]}.`;
    })
    .join(" ");
}

function legend(series, colors) {
  return h(
    "ul",
    { class: "cd-legend", "aria-label": "Key" },
    series.map((sr, i) =>
      h(
        "li",
        {},
        s(
          "svg",
          {
            viewBox: "0 0 36 14",
            width: "36",
            height: "14",
            "aria-hidden": "true",
            focusable: "false",
          },
          s("line", {
            x1: 1,
            x2: 35,
            y1: 7,
            y2: 7,
            class: "cd-line",
            style: `stroke:${colors[i]}`,
            "stroke-dasharray": sr.dashed ? "7 5" : null,
          }),
          mark(MARKS[i % MARKS.length], 18, 7, 4, colors[i]),
        ),
        h("span", {}, sr.dashed ? `${sr.name} (dashed)` : sr.name),
      ),
    ),
  );
}

/** One or more lines over labelled steps. A null value leaves a gap. Series differ by marker shape and dashes as well as colour. */
export function lineChart({ title, labels, series, min = 0, max = 100, caption = "" }) {
  const all = series.flatMap((sr) => sr.values.filter(finite));
  const lo = Math.min(min, ...all);
  const hi = Math.max(max, ...all);
  const ticks = niceTicks(lo, hi);
  const axisMin = ticks[0];
  const axisMax = ticks.at(-1);
  const M = { l: 44, r: 16, t: 24, b: 34 };
  const n = Math.max(labels.length, 1);
  const step = (W - M.l - M.r) / n;
  const tilt = Math.floor((step - 4) / CHAR) < 9;
  if (tilt) M.b = 78;
  const height = 280 + (tilt ? 44 : 0);
  const plotH = height - M.t - M.b;
  const xOf = (i) => M.l + step * (i + 0.5);
  const yOf = (v) => M.t + plotH - ((v - axisMin) / (axisMax - axisMin || 1)) * plotH;
  const colors = series.map((sr, i) => sr.color || PALETTE[i % PALETTE.length]);
  const svg = frame(W, height, title, seriesSummary(series, labels), caption);
  for (const t of ticks) {
    svg.append(s("line", { x1: M.l, x2: W - M.r, y1: yOf(t), y2: yOf(t), class: "cd-grid" }));
    svg.append(text(M.l - 6, yOf(t) + 4, fixed(t), "cd-axis", "end"));
  }
  bottomLabels(svg, labels, xOf, step, M.t + plotH);
  const labelPoints = labels.length <= 10;
  series.forEach((sr, si) => {
    let segment = [];
    const flush = () => {
      if (segment.length > 1)
        svg.append(
          s("path", {
            d: segment
              .map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`)
              .join(" "),
            class: "cd-line",
            style: `stroke:${colors[si]}`,
            "stroke-dasharray": sr.dashed ? "7 5" : null,
          }),
        );
      segment = [];
    };
    sr.values.forEach((v, i) => {
      if (!finite(v)) return flush();
      segment.push([xOf(i), yOf(v)]);
      if (!finite(sr.values[i + 1])) flush();
    });
    sr.values.forEach((v, i) => {
      if (!finite(v)) return;
      svg.append(
        s(
          "g",
          {},
          s("title", {}, `${sr.name}, ${labels[i]}: ${fixed(v)}`),
          mark(MARKS[si % MARKS.length], xOf(i), yOf(v), 5, colors[si]),
          labelPoints ? text(xOf(i), yOf(v) + (si % 2 ? 20 : -10), fixed(v), "cd-val") : null,
        ),
      );
    });
  });
  return figure({
    title,
    svg,
    headers: ["Label", ...series.map((sr) => sr.name)],
    rows: labels.map((label, i) => [
      label,
      ...series.map((sr) => (finite(sr.values[i]) ? fixed(sr.values[i]) : "—")),
    ]),
    caption,
    legend: series.length > 1 ? legend(series, colors) : null,
  });
}

/** Points with a dashed straight-line trend. Each point carries its label in a tooltip and in the data table. */
export function scatterChart({ title, points, xLabel, yLabel, caption = "" }) {
  const pts = points.filter((p) => finite(p.x) && finite(p.y));
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const xTicks = niceTicks(
    Math.min(...xs, 0) === 0 &&
      Math.min(...xs) >= 0 &&
      Math.min(...xs) < (Math.max(...xs) || 1) * 0.5
      ? 0
      : Math.min(...xs),
    Math.max(...xs, 1),
  );
  const inPercent = pts.length && Math.min(...ys) >= 0 && Math.max(...ys) <= 100;
  const yTicks = inPercent ? niceTicks(0, 100) : niceTicks(Math.min(...ys, 0), Math.max(...ys, 1));
  const xMin = xTicks[0];
  const xMax = xTicks.at(-1);
  const yMin = yTicks[0];
  const yMax = yTicks.at(-1);
  const M = { l: 56, r: 16, t: 16, b: 52 };
  const height = 300;
  const plotW = W - M.l - M.r;
  const plotH = height - M.t - M.b;
  const xOf = (v) => M.l + ((v - xMin) / (xMax - xMin || 1)) * plotW;
  const yOf = (v) => M.t + plotH - ((v - yMin) / (yMax - yMin || 1)) * plotH;
  const r = pts.length >= 3 ? pearson(xs, ys).r : NaN;
  const summary = pts.length
    ? `${pts.length} points. ${finite(r) ? `${xLabel} and ${yLabel} show a ${describeCorrelation(r)} relationship (r = ${round(r, 2)}).` : "Too few points to describe a relationship."}`
    : "No points.";
  const svg = frame(W, height, title, summary, caption);
  const clipId = `cd-clip-${++seq}`;
  for (const t of yTicks) {
    svg.append(s("line", { x1: M.l, x2: W - M.r, y1: yOf(t), y2: yOf(t), class: "cd-grid" }));
    svg.append(text(M.l - 6, yOf(t) + 4, fixed(t), "cd-axis", "end"));
  }
  for (const t of xTicks) {
    svg.append(s("line", { x1: xOf(t), x2: xOf(t), y1: M.t, y2: M.t + plotH, class: "cd-grid" }));
    svg.append(text(xOf(t), M.t + plotH + 16, fixed(t), "cd-axis"));
  }
  svg.append(text(M.l + plotW / 2, height - 8, xLabel, "cd-axis cd-axis-title"));
  svg.append(
    text(14, M.t + plotH / 2, yLabel, "cd-axis cd-axis-title", "middle", {
      transform: `rotate(-90 14 ${M.t + plotH / 2})`,
    }),
  );
  const reg = linearRegression(pts);
  if (reg && pts.length >= 3) {
    svg.append(
      s("clipPath", { id: clipId }, s("rect", { x: M.l, y: M.t, width: plotW, height: plotH })),
    );
    svg.append(
      s("line", {
        x1: xOf(xMin),
        y1: yOf(reg.predict(xMin)),
        x2: xOf(xMax),
        y2: yOf(reg.predict(xMax)),
        class: "cd-trend",
        "clip-path": `url(#${clipId})`,
      }),
    );
  }
  pts.forEach((p, i) =>
    svg.append(
      s(
        "g",
        {},
        s(
          "title",
          {},
          `${p.label || `Point ${i + 1}`}: ${xLabel} ${fixed(p.x)}, ${yLabel} ${fixed(p.y)}`,
        ),
        s("circle", { cx: xOf(p.x), cy: yOf(p.y), r: 5.5, class: "cd-dot" }),
      ),
    ),
  );
  return figure({
    title,
    svg,
    headers: ["Label", xLabel, yLabel],
    rows: pts.map((p, i) => [p.label || `Point ${i + 1}`, fixed(p.x), fixed(p.y)]),
    caption,
  });
}

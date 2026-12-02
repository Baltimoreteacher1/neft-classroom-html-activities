// Chart kit, part 3: the visuals that answer a specific teacher question. Distribution plot (how spread out is
// the class), small multiples (how is each student trending, era by era), fan chart (where a VALIDATED forecast
// may land), goal progress (how far to a target). Every figure carries a plain-language reading and a table
// alternative; missing values are drawn as gaps, never zeros; lines never cross the scale reset. Small groups
// (fewer than 10) are suppressed, not drawn. Pure SVG through dom.js; no chart library is loaded for these.
import { h, s, table } from "./dom.js";
import { median, quantile } from "./lab-stats.js";
import { SCALE_RESET_YEAR } from "./rules.js";
import { DOMAIN_COLORS } from "./charts2.js";
import { evidenceKey } from "./domain-style.js";

export const MIN_GROUP = 10;
const LV_MIN = 1;
const LV_MAX = 6;
const fmt = (v) => (v == null ? "—" : v.toFixed(1));

/** A figure with a question as its title, the chart, a plain reading and a table alternative. */
export function figure({ question, chart, reading, alt, note = null }) {
  return h(
    "figure",
    { class: "pi-figure" },
    h("figcaption", { class: "pi-figure-q" }, question),
    chart,
    evidenceKey({ compact: true }),
    h("p", { class: "pi-figure-reading" }, reading),
    note ? h("p", { class: "fine" }, note) : null,
    alt ? h("details", { class: "pi-more" }, h("summary", {}, "Show this as a table"), alt) : null,
  );
}

function svg(w, hgt, title, desc) {
  return s(
    "svg",
    {
      viewBox: `0 0 ${w} ${hgt}`,
      role: "img",
      class: "pi-chart",
      "aria-label": `${title}. ${desc}`,
      preserveAspectRatio: "xMidYMid meet",
    },
    s("title", {}, title),
    s("desc", {}, desc),
  );
}

/**
 * Distribution of reported levels per domain: every student is a dot, the box is the middle half, the bar is
 * the median. groups: [{ key, values:[number|null] }]. A group with fewer than MIN_GROUP reported values is
 * listed as suppressed and not drawn. Missing values are excluded and counted.
 */
export function distributionFigure({
  question = "How spread out is the class in each domain?",
  groups,
  min = MIN_GROUP,
}) {
  const W = 640;
  const rowH = 54;
  const M = { l: 96, r: 16, t: 20, b: 34 };
  const H = M.t + rowH * groups.length + M.b;
  const x = (v) => M.l + ((v - LV_MIN) / (LV_MAX - LV_MIN)) * (W - M.l - M.r);
  const rows = groups.map((g) => {
    const vals = g.values.filter((v) => v != null && Number.isFinite(v));
    const missing = g.values.length - vals.length;
    if (vals.length < min) return { ...g, n: vals.length, missing, suppressed: true };
    return {
      ...g,
      n: vals.length,
      missing,
      suppressed: false,
      q1: quantile(vals, 0.25),
      med: median(vals),
      q3: quantile(vals, 0.75),
      lo: Math.min(...vals),
      hi: Math.max(...vals),
      vals,
    };
  });
  const drawn = rows.filter((r) => !r.suppressed);
  const desc = rows
    .map((r) =>
      r.suppressed
        ? `${r.key}: fewer than ${min} results, not shown.`
        : `${r.key}: median ${fmt(r.med)}, middle half ${fmt(r.q1)} to ${fmt(r.q3)}, n ${r.n}.`,
    )
    .join(" ");
  const el = svg(W, H, question, desc);
  for (let v = LV_MIN; v <= LV_MAX; v++) {
    el.append(s("line", { x1: x(v), x2: x(v), y1: M.t - 6, y2: H - M.b, class: "pi-grid" }));
    el.append(
      s("text", { x: x(v), y: H - M.b + 18, class: "pi-axis", "text-anchor": "middle" }, String(v)),
    );
  }
  el.append(
    s(
      "text",
      { x: (M.l + W - M.r) / 2, y: H - 4, class: "pi-axis", "text-anchor": "middle" },
      "Reported proficiency level (each dot is one student)",
    ),
  );
  rows.forEach((r, i) => {
    const y = M.t + rowH * i + rowH / 2;
    el.append(
      s(
        "text",
        { x: M.l - 10, y: y + 4, class: "pi-axis pi-axis-strong", "text-anchor": "end" },
        r.key,
      ),
    );
    if (r.suppressed) {
      el.append(
        s(
          "text",
          { x: M.l + 8, y: y + 4, class: "pi-axis" },
          `Not shown: fewer than ${min} results (${r.n})`,
        ),
      );
      return;
    }
    const color = DOMAIN_COLORS[r.key] || "#1e293b";
    el.append(
      s("rect", {
        x: x(r.q1),
        y: y - 12,
        width: Math.max(2, x(r.q3) - x(r.q1)),
        height: 24,
        rx: 4,
        fill: "none",
        stroke: color,
        "stroke-width": 2,
      }),
    );
    el.append(
      s("line", {
        x1: x(r.med),
        x2: x(r.med),
        y1: y - 16,
        y2: y + 16,
        stroke: color,
        "stroke-width": 4,
      }),
    );
    // Deterministic jitter so overlapping students stay visible without randomness.
    r.vals.forEach((v, k) =>
      el.append(
        s("circle", {
          cx: x(v),
          cy: y + ((k * 7) % 11) - 5,
          r: 3,
          fill: color,
          "fill-opacity": 0.5,
        }),
      ),
    );
  });
  const alt = table(
    "Distribution by domain",
    ["Domain", "Students with a level", "Missing", "Lowest", "Middle half", "Median", "Highest"],
    rows.map((r) =>
      r.suppressed
        ? [r.key, String(r.n), String(r.missing), "—", `Not shown (fewer than ${min})`, "—", "—"]
        : [
            r.key,
            String(r.n),
            String(r.missing),
            fmt(r.lo),
            `${fmt(r.q1)} to ${fmt(r.q3)}`,
            fmt(r.med),
            fmt(r.hi),
          ],
    ),
  );
  const widest = drawn.length ? [...drawn].sort((a, b) => b.q3 - b.q1 - (a.q3 - a.q1))[0] : null;
  return figure({
    question,
    chart: el,
    reading: drawn.length
      ? `${widest.key} has the widest spread in the middle half of the class (${fmt(widest.q1)} to ${fmt(widest.q3)}), so one whole-class lesson there fits fewer students. This describes the group; it does not say what any one student needs.`
      : `No domain has ${min} or more reported levels yet, so nothing is drawn.`,
    alt,
    note: "Levels are grade-specific. This view is only meaningful for students tested at the same grade on the same report version.",
  });
}

/**
 * One small trend per student. series: [{ id, name, points:[{ year, value|null }] }]. The line breaks at the
 * scale reset and wherever a value is missing; the reset is marked in every panel that crosses it.
 */
export function smallMultiplesFigure({
  question = "How is each student's Overall level changing?",
  series,
  color = "#17324d",
}) {
  const years = [...new Set(series.flatMap((r) => r.points.map((p) => p.year)))].sort();
  const cell = (r) => {
    const W = 150;
    const H = 70;
    const el = svg(
      W,
      H,
      `${r.name}`,
      r.points.map((p) => `${p.year} ${p.value == null ? "none" : p.value.toFixed(1)}`).join(", "),
    );
    const x = (yr) => 12 + (years.indexOf(yr) / Math.max(1, years.length - 1)) * (W - 24);
    const y = (v) => H - 10 - ((v - LV_MIN) / (LV_MAX - LV_MIN)) * (H - 20);
    const resetAt = years.indexOf(SCALE_RESET_YEAR);
    if (resetAt > 0)
      el.append(
        s("line", {
          x1: (x(years[resetAt - 1]) + x(years[resetAt])) / 2,
          x2: (x(years[resetAt - 1]) + x(years[resetAt])) / 2,
          y1: 4,
          y2: H - 4,
          class: "pi-reset",
        }),
      );
    let d = "";
    let prev = null;
    for (const p of r.points) {
      if (p.value == null) {
        prev = null;
        continue;
      }
      const crosses = prev && prev.year < SCALE_RESET_YEAR && p.year >= SCALE_RESET_YEAR;
      d += `${prev && !crosses ? "L" : "M"}${x(p.year)},${y(p.value)} `;
      prev = p;
    }
    el.append(
      s("path", {
        d,
        fill: "none",
        stroke: color,
        "stroke-width": 2.5,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      }),
    );
    for (const p of r.points)
      if (p.value != null)
        el.append(s("circle", { cx: x(p.year), cy: y(p.value), r: 3, fill: color }));
    return el;
  };
  const grid = h(
    "div",
    { class: "pi-multiples" },
    series.map((r) => h("div", { class: "pi-multiple" }, h("strong", {}, r.name), cell(r))),
  );
  const alt = table(
    "Overall level by year",
    ["Student", ...years],
    series.map((r) => [
      r.name,
      ...years.map((yr) => fmt(r.points.find((p) => p.year === yr)?.value ?? null)),
    ]),
  );
  return figure({
    question,
    chart: grid,
    reading: `One panel per student on the same 1 to 6 scale. A gap in a line means a missing result. A vertical rule marks the ${SCALE_RESET_YEAR} scale reset; lines are not drawn across it because scores on either side are not on one scale.`,
    alt,
  });
}

const Z = { 50: 0.6745, 80: 1.2816, 95: 1.96 };
/**
 * Fan chart for ONE validated forecast: observed levels, then 50, 80 and 95 percent prediction bands for the
 * target year. Only call this with a forecast whose status is validated; it needs mean and sd.
 */
export function fanFigure({
  question = "Where might this student's Overall level land next year?",
  history,
  forecast,
}) {
  const W = 560;
  const H = 280;
  const M = { l: 44, r: 24, t: 20, b: 40 };
  const years = [...history.map((p) => p.year), forecast.year];
  const x = (yr) => M.l + ((years.indexOf(yr) + 0.5) / years.length) * (W - M.l - M.r);
  const y = (v) =>
    H -
    M.b -
    ((Math.min(LV_MAX, Math.max(LV_MIN, v)) - LV_MIN) / (LV_MAX - LV_MIN)) * (H - M.t - M.b);
  const bands = [95, 80, 50].map((p) => ({
    p,
    lo: forecast.mean - Z[p] * forecast.sd,
    hi: forecast.mean + Z[p] * forecast.sd,
  }));
  const desc = `Reported levels ${history.map((p) => `${p.year} ${fmt(p.value)}`).join(", ")}. Forecast for ${forecast.year}: ${fmt(forecast.mean)}, 80 percent prediction interval ${fmt(Math.max(LV_MIN, bands[1].lo))} to ${fmt(Math.min(LV_MAX, bands[1].hi))}.`;
  const el = svg(W, H, question, desc);
  for (let v = LV_MIN; v <= LV_MAX; v++) {
    el.append(s("line", { x1: M.l, x2: W - M.r, y1: y(v), y2: y(v), class: "pi-grid" }));
    el.append(
      s("text", { x: M.l - 8, y: y(v) + 4, class: "pi-axis", "text-anchor": "end" }, String(v)),
    );
  }
  years.forEach((yr) =>
    el.append(
      s("text", { x: x(yr), y: H - M.b + 18, class: "pi-axis", "text-anchor": "middle" }, yr),
    ),
  );
  const last = history.filter((p) => p.value != null).at(-1);
  const bw = 34;
  bands.forEach((b, i) =>
    el.append(
      s("rect", {
        x: x(forecast.year) - bw / 2,
        y: y(b.hi),
        width: bw,
        height: Math.max(2, y(b.lo) - y(b.hi)),
        rx: 4,
        class: "pi-fan-band",
        "fill-opacity": [0.14, 0.24, 0.4][i],
      }),
    ),
  );
  el.append(
    s("text", { x: x(forecast.year) + bw / 2 + 6, y: y(bands[2].hi) - 22, "text-anchor": "end", class: "pi-lbl pi-lbl-range" }, "Forecast range:"),
    s("text", { x: x(forecast.year) + bw / 2 + 6, y: y(bands[2].hi) - 7, "text-anchor": "end", class: "pi-lbl pi-lbl-range pi-lbl-note" }, "range, not a promise"),
  );
  if (last)
    el.append(
      s("path", {
        d: `M${x(last.year)},${y(last.value)} L${x(forecast.year)},${y(forecast.mean)}`,
        class: "pi-forecast-line",
      }),
    );
  let d = "";
  for (const p of history) if (p.value != null) d += `${d ? "L" : "M"}${x(p.year)},${y(p.value)} `;
  el.append(s("path", { d, class: "pi-observed-line" }));
  for (const p of history)
    if (p.value != null)
      el.append(
        s("circle", { cx: x(p.year), cy: y(p.value), r: 4.5, class: "pi-pt-dot is-observed" }, s("title", {}, `Observed ${p.year}: ${fmt(p.value)}`)),
      );
  el.append(
    s(
      "circle",
      { cx: x(forecast.year), cy: y(forecast.mean), r: 6, class: "pi-pt-dot is-model" },
      s("title", {}, `Model estimate ${forecast.year}: ${fmt(forecast.mean)}`),
    ),
  );
  const alt = table(
    "Forecast bands",
    ["Band", "Low", "High"],
    [...bands]
      .reverse()
      .map((b) => [`${b.p} percent`, fmt(Math.max(LV_MIN, b.lo)), fmt(Math.min(LV_MAX, b.hi))]),
  );
  return figure({
    question,
    chart: el,
    reading: `The solid line with filled dots is observed, reported levels. The dashed line ending in an open ring is the validated model's estimate for ${forecast.year}, with hatched bands for how likely it is to land there: the darkest band is the middle 50 percent, the lightest 95 percent. This is a range for planning, not a promise, and it is never used to decide services or placement.`,
    alt,
    note: "Prediction bands include normal year-to-year variation. They are wider than a score's measurement-error band.",
  });
}

/** Goal progress: where a student started, where they are, where the target sits. All three must be levels. */
export function goalProgressFigure({
  question = "How far along is this goal?",
  start,
  now,
  target,
  label = "Overall",
}) {
  const W = 520;
  const H = 70;
  const x = (v) => 20 + ((v - LV_MIN) / (LV_MAX - LV_MIN)) * (W - 40);
  const el = svg(
    W,
    H,
    question,
    `${label}: started at ${fmt(start)}, now ${fmt(now)}, target ${fmt(target)}.`,
  );
  el.append(
    s("line", {
      x1: x(LV_MIN),
      x2: x(LV_MAX),
      y1: 34,
      y2: 34,
      stroke: "#c9bfa8",
      "stroke-width": 6,
      "stroke-linecap": "round",
    }),
  );
  if (start != null && now != null)
    el.append(
      s("line", {
        x1: x(start),
        x2: x(now),
        y1: 34,
        y2: 34,
        stroke: "#17324d",
        "stroke-width": 6,
        "stroke-linecap": "round",
      }),
    );
  if (start != null)
    el.append(
      s("circle", {
        cx: x(start),
        cy: 34,
        r: 6,
        fill: "#fff",
        stroke: "#17324d",
        "stroke-width": 2.5,
      }),
    );
  if (now != null) el.append(s("circle", { cx: x(now), cy: 34, r: 7, fill: "#17324d" }));
  if (target != null)
    el.append(
      s("path", { d: `M${x(target)},22 L${x(target)},46`, stroke: "#9a4a0b", "stroke-width": 3 }),
    );
  [
    ["Start", start],
    ["Now", now],
    ["Target", target],
  ].forEach(
    ([t, v], i) =>
      v != null &&
      el.append(
        s(
          "text",
          { x: x(v), y: i === 2 ? 62 : 14, class: "pi-axis", "text-anchor": "middle" },
          `${t} ${fmt(v)}`,
        ),
      ),
  );
  const left = target != null && now != null ? target - now : null;
  return figure({
    question,
    chart: el,
    reading:
      left == null
        ? "A start, a current level and a target are needed to show progress."
        : left <= 0
          ? `${label} has reached the target of ${fmt(target)}.`
          : `${label} is ${left.toFixed(1)} levels below the target of ${fmt(target)}. Levels are not equal steps, so this is distance on the report, not an amount of learning.`,
    alt: table("Goal progress", ["Start", "Now", "Target"], [[fmt(start), fmt(now), fmt(target)]]),
  });
}

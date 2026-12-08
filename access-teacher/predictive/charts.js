// Accessible SVG charts. Each chart has role="img", a title and a written summary, and the views always
// pair it with a data table. Forecast marks and uncertainty bands are drawn ONLY when the caller passes
// validated numbers.
import { SCALE_RESET_YEAR } from "../../access-practice-lab/src/lang/dna.js";
import { h, s } from "./dom.js";
import { DOMAIN_FILL, DOMAIN_INK, DOMAIN_SYMBOL, domainIcon, evidenceKey } from "./domain-style.js";

export const PREDICTIVE_ECHARTS_COLORS = DOMAIN_FILL;

export function buildPredictiveToolsUrl({ domain = "", focus = "", grade = "" } = {}) {
  const params = new URLSearchParams({ source: "predictive" });
  if (domain) params.set("domain", String(domain).trim());
  if (focus) params.set("focus", String(focus).trim());
  if (grade !== "" && grade != null) params.set("grade", String(grade).trim());
  return `/access-practice-lab/tools?${params.toString()}`;
}

const W = 640;
const H = 300;
const M = { l: 44, r: 16, t: 16, b: 46 };
const yOf = (lv) => M.t + ((6 - lv) / 5) * (H - M.t - M.b);

function frame(title, summary, { focusable = false } = {}) {
  return s(
    "svg",
    {
      viewBox: `0 0 ${W} ${H}`,
      // Charts with keyboard-focusable points are a labelled group, because an image role makes its children
      // presentational and would hide the points from assistive technology.
      role: focusable ? "group" : "img",
      class: "pi-chart",
      "aria-label": `${title}. ${summary}`,
      preserveAspectRatio: "xMidYMid meet",
    },
    s("title", {}, title),
    s("desc", {}, summary),
  );
}

function levelAxis(svg, right = M.r) {
  for (let lv = 1; lv <= 6; lv++) {
    svg.append(s("line", { x1: M.l, x2: W - right, y1: yOf(lv), y2: yOf(lv), class: "pi-grid" }));
    svg.append(
      s("text", { x: M.l - 8, y: yOf(lv) + 4, class: "pi-axis", "text-anchor": "end" }, `${lv}.0`),
    );
  }
}

let hatchSeq = 0;
/** A focusable data point with a text tooltip that shows on hover and keyboard focus. */
function point({ x, y, label, kind, r = 5.5 }) {
  const tw = Math.round(label.length * 6.6 + 16);
  const tx = Math.min(W - tw - 4, Math.max(4, x - tw / 2));
  const below = y < 46;
  const ty = below ? y + 12 : y - 38;
  return s(
    "g",
    { class: `pi-pt is-${kind}`, tabindex: "0", role: "img", "aria-label": label },
    s("title", {}, label),
    s("circle", { cx: x, cy: y, r: 14, class: "pi-pt-hit" }),
    s("circle", { cx: x, cy: y, r, class: `pi-pt-dot is-${kind}` }),
    s(
      "g",
      { class: "pi-tip-svg", "aria-hidden": "true" },
      s("rect", { x: tx, y: ty, width: tw, height: 26, rx: 5, class: "pi-tip-bg" }),
      s("text", { x: tx + tw / 2, y: ty + 17, "text-anchor": "middle", class: "pi-tip-text" }, label),
    ),
  );
}

/** True when point `p` must start a new line: first point, across the scale reset, or a cut-score version change. */
export const startsNewLine = (prev, p) =>
  !prev ||
  (prev.year < SCALE_RESET_YEAR) !== (p.year < SCALE_RESET_YEAR) ||
  Boolean(prev.lv && p.lv && prev.lv !== p.lv);

/**
 * Longitudinal chart for one series. `years` are the x categories (oldest first). `points` [{year, level}];
 * `forecast` { year, expected, lo, hi } only when validated; `target` a level; `markers` [{year, count}].
 * Evidence grammar: OBSERVED is a solid navy line with filled points; the MODEL ESTIMATE is a dashed teal line
 * ending in an open ring; the FORECAST range is a hatched amber band labelled "range, not a promise". Labels sit
 * on the marks; nothing relies on colour alone. A band is drawn only for a validated forecast.
 */
export function growthChart({
  title,
  years,
  points,
  forecast = null,
  target = null,
  markers = [],
}) {
  const right = forecast ? 136 : 92;
  const n = Math.max(years.length, 1);
  const step = (W - M.l - right) / n;
  const xOf = (y) => M.l + step * (years.indexOf(y) + 0.5);
  const summary = [
    points.length
      ? `Observed reported levels: ${points.map((p) => `${p.year} ${p.level.toFixed(1)}`).join(", ")}.`
      : "No reported levels.",
    forecast
      ? `Model estimate for ${forecast.year}: ${forecast.expected.toFixed(1)}. Forecast range, 80% interval: ${forecast.lo.toFixed(1)} to ${forecast.hi.toFixed(1)}. A range, not a promise.`
      : "No forecast is drawn.",
    target != null ? `Teacher target ${target.toFixed(1)}.` : "",
    markers.length ? `Practice evidence: ${markers.map((m) => `${m.year} ${m.count}`).join(", ")}.` : "",
  ]
    .filter(Boolean)
    .join(" ");
  const svg = frame(title, summary, { focusable: true });
  levelAxis(svg, right);
  years.forEach((y) =>
    svg.append(
      s("text", { x: xOf(y), y: H - M.b + 18, class: "pi-axis", "text-anchor": "middle" }, y),
    ),
  );
  const ri = years.indexOf(SCALE_RESET_YEAR);
  if (ri > 0) {
    const x = M.l + step * ri;
    svg.append(s("line", { x1: x, x2: x, y1: M.t, y2: H - M.b, class: "pi-reset" }));
    svg.append(
      s("text", { x: x + 4, y: M.t + 12, class: "pi-axis pi-reset-label" }, "Scale reset"),
    );
  }
  if (target != null) {
    svg.append(
      s("line", { x1: M.l, x2: W - right, y1: yOf(target), y2: yOf(target), class: "pi-target" }),
    );
    svg.append(
      s(
        "text",
        { x: W - right - 4, y: yOf(target) - 6, class: "pi-axis pi-halo", "text-anchor": "end" },
        `Target ${target.toFixed(1)}`,
      ),
    );
  }
  if (points.length) {
    const first = points[0];
    svg.append(
      s("line", {
        x1: M.l,
        x2: W - right,
        y1: yOf(first.level),
        y2: yOf(first.level),
        class: "pi-baseline",
      }),
    );
  }
  if (forecast) {
    const id = `pi-hatch-${++hatchSeq}`;
    const x = xOf(forecast.year);
    const top = yOf(forecast.hi);
    const bottom = yOf(forecast.lo);
    svg.append(
      s(
        "defs",
        {},
        s(
          "pattern",
          { id, width: 7, height: 7, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" },
          s("rect", { width: 7, height: 7, class: "pi-hatch-bg" }),
          s("line", { x1: 0, y1: 0, x2: 0, y2: 7, class: "pi-hatch-line" }),
        ),
      ),
    );
    svg.append(
      s("rect", {
        x: x - 18,
        width: 36,
        y: top,
        height: Math.max(2, bottom - top),
        class: "pi-band",
        style: `fill:url(#${id})`,
      }),
    );
    const last = points.at(-1);
    if (last)
      svg.append(
        s("line", {
          x1: xOf(last.year),
          y1: yOf(last.level),
          x2: x,
          y2: yOf(forecast.expected),
          class: "pi-forecast-line",
        }),
      );
    const gx = x + 26;
    const yE = yOf(forecast.expected);
    const yR = Math.min(H - M.b - 6, bottom + 18);
    svg.append(
      s("text", { x: gx, y: yE - 2, class: "pi-lbl pi-lbl-model" }, "Model estimate"),
      s("text", { x: gx, y: yE + 13, class: "pi-lbl pi-lbl-model pi-lbl-val" }, forecast.expected.toFixed(1)),
      s("text", { x: gx, y: yR, class: "pi-lbl pi-lbl-range" }, `80% range ${forecast.lo.toFixed(1)}–${forecast.hi.toFixed(1)}`),
      s("text", { x: gx, y: yR + 14, class: "pi-lbl pi-lbl-range pi-lbl-note" }, "range, not a promise"),
    );
    svg.append(
      point({
        x,
        y: yE,
        kind: "model",
        r: 6.5,
        label: `Model estimate ${forecast.year}: ${forecast.expected.toFixed(1)} (80% range ${forecast.lo.toFixed(1)} to ${forecast.hi.toFixed(1)}; range, not a promise)`,
      }),
    );
  }
  // A new subpath starts at the scale reset and wherever the cut-score version changes: never one line across eras.
  const path = points
    .map((p, i) => {
      return `${startsNewLine(points[i - 1], p) ? "M" : "L"}${xOf(p.year)},${yOf(p.level)}`;
    })
    .join(" ");
  if (points.length > 1) svg.append(s("path", { d: path, class: "pi-observed-line" }));
  points.forEach((p) =>
    svg.append(
      point({
        x: xOf(p.year),
        y: yOf(p.level),
        kind: "observed",
        label: `Observed ${p.year}: ${p.level.toFixed(1)}`,
      }),
    ),
  );
  const lastObs = points.at(-1);
  if (lastObs) {
    const ly = yOf(lastObs.level);
    svg.append(
      s(
        "text",
        { x: xOf(lastObs.year), y: ly < 34 ? ly + 22 : ly - 12, "text-anchor": "middle", class: "pi-lbl pi-lbl-obs" },
        `Observed ${lastObs.level.toFixed(1)}`,
      ),
    );
  }
  for (const m of markers) {
    if (!years.includes(m.year)) continue;
    const x = xOf(m.year);
    svg.append(
      s(
        "rect",
        {
          x: x - 6,
          y: H - M.b - 14,
          width: 12,
          height: 12,
          class: "pi-marker",
          transform: `rotate(45 ${x} ${H - M.b - 8})`,
        },
        s("title", {}, `${m.count} practice items in ${m.year}`),
      ),
    );
    svg.append(
      s("text", { x, y: H - 8, class: "pi-axis", "text-anchor": "middle" }, `${m.count} practice`),
    );
  }
  return svg;
}

/**
 * Forecast dumbbell: for each series that HAS a validated forecast, the last observed level (filled navy dot), the
 * model estimate (open teal ring on a dashed line) and the 80% forecast range (hatched amber band). `rows`
 * [{ key, label, last, expected, lo, hi }]. Callers pass only validated numbers; a series without them is omitted.
 */
export function forecastDumbbell({ title, rows }) {
  const PW = 640;
  const rowH = 58;
  const PH = 46 + rows.length * rowH;
  const L = 150;
  const R = 24;
  const xOf = (v) => L + ((v - 1) / 5) * (PW - L - R);
  const id = `pi-hatch-${++hatchSeq}`;
  const summary = rows
    .map((r) => `${r.label}: observed ${r.last == null ? "none" : r.last.toFixed(1)}, model estimate ${r.expected.toFixed(1)}, forecast range ${r.lo.toFixed(1)} to ${r.hi.toFixed(1)}`)
    .join("; ");
  const svg = s(
    "svg",
    { viewBox: `0 0 ${PW} ${PH}`, role: "group", class: "pi-chart pi-dumbbell", "aria-label": `${title}. ${summary}. A range, not a promise.`, preserveAspectRatio: "xMidYMid meet" },
    s("title", {}, title),
    s("desc", {}, summary),
    s(
      "defs",
      {},
      s(
        "pattern",
        { id, width: 7, height: 7, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" },
        s("rect", { width: 7, height: 7, class: "pi-hatch-bg" }),
        s("line", { x1: 0, y1: 0, x2: 0, y2: 7, class: "pi-hatch-line" }),
      ),
    ),
  );
  for (let v = 1; v <= 6; v++) {
    svg.append(s("line", { x1: xOf(v), x2: xOf(v), y1: 6, y2: PH - 22, class: "pi-grid" }));
    svg.append(s("text", { x: xOf(v), y: PH - 6, class: "pi-axis", "text-anchor": "middle" }, `${v}.0`));
  }
  svg.append(s("text", { x: PW - R, y: 14, "text-anchor": "end", class: "pi-lbl pi-lbl-range pi-lbl-note" }, "Hatched band: range, not a promise"));
  rows.forEach((r, i) => {
    const y = 56 + i * rowH;
    const ink = DOMAIN_INK[r.key] || DOMAIN_INK.Overall;
    const icon = domainIcon(r.key, 20);
    if (icon) svg.append(s("g", { transform: `translate(8 ${y - 10})`, style: `color:${ink}` }, icon));
    svg.append(s("text", { x: 34, y: y + 5, class: "pi-axis pi-axis-strong pi-prof-label", style: `fill:${ink}` }, r.label));
    svg.append(s("rect", { x: xOf(r.lo), y: y - 9, width: Math.max(6, xOf(r.hi) - xOf(r.lo)), height: 18, rx: 3, class: "pi-band", style: `fill:url(#${id})` }));
    if (r.last != null)
      svg.append(s("line", { x1: xOf(r.last), y1: y, x2: xOf(r.expected), y2: y, class: "pi-forecast-line" }));
    const flip = xOf(r.lo) + 230 > PW - R;
    svg.append(
      s(
        "text",
        { x: flip ? Math.min(xOf(r.hi), PW - R) : xOf(r.lo), y: y - 16, "text-anchor": flip ? "end" : "start", class: "pi-lbl pi-lbl-range" },
        `Model estimate ${r.expected.toFixed(1)} · range ${r.lo.toFixed(1)}–${r.hi.toFixed(1)}`,
      ),
    );
    if (r.last != null)
      svg.append(point({ x: xOf(r.last), y, kind: "observed", label: `${r.label} observed: ${r.last.toFixed(1)}` }));
    svg.append(
      point({ x: xOf(r.expected), y, kind: "model", r: 6.5, label: `${r.label} model estimate: ${r.expected.toFixed(1)} (80% range ${r.lo.toFixed(1)} to ${r.hi.toFixed(1)}; range, not a promise)` }),
    );
  });
  return svg;
}

/** Horizontal bars: [{ label, value, note }], value domain [0, max]. */
export function barChart({ title, bars, max = null, format = (v) => String(v) }) {
  const top = max ?? Math.max(1, ...bars.map((b) => b.value));
  const rowH = 34;
  const h = M.t + bars.length * rowH + 10;
  const left = 170;
  const svg = s(
    "svg",
    {
      viewBox: `0 0 ${W} ${h}`,
      role: "img",
      class: "pi-chart",
      "aria-label": `${title}. ${bars.map((b) => `${b.label}: ${format(b.value)}`).join("; ")}.`,
    },
    s("title", {}, title),
  );
  bars.forEach((b, i) => {
    const y = M.t + i * rowH;
    const w = Math.max(0, ((W - left - 70) * b.value) / top);
    svg.append(
      s("text", { x: left - 8, y: y + 19, class: "pi-axis", "text-anchor": "end" }, b.label),
    );
    svg.append(
      s("rect", {
        x: left,
        y: y + 4,
        width: w,
        height: 22,
        rx: 4,
        class: b.kind === "scenario" ? "pi-bar-alt" : "pi-bar",
      }),
    );
    svg.append(s("text", { x: left + w + 6, y: y + 19, class: "pi-axis" }, format(b.value)));
  });
  return svg;
}

/** Calibration: predicted vs observed proportions per bin, with the diagonal. rows [{predicted, observed, n}] */
export function calibrationChart({ title, rows }) {
  const size = 300;
  const p = 40;
  const sc = (v) => p + v * (size - 2 * p);
  const svg = s(
    "svg",
    {
      viewBox: `0 0 ${size} ${size}`,
      role: "img",
      class: "pi-chart pi-chart-sq",
      "aria-label": `${title}. ${rows.map((r) => `predicted ${Math.round(r.predicted * 100)}%, observed ${Math.round(r.observed * 100)}% (n ${r.n})`).join("; ")}.`,
    },
    s("title", {}, title),
  );
  svg.append(
    s("line", { x1: sc(0), y1: size - sc(0), x2: sc(1), y2: size - sc(1), class: "pi-grid" }),
  );
  svg.append(
    s(
      "text",
      { x: size / 2, y: size - 8, class: "pi-axis", "text-anchor": "middle" },
      "Predicted probability",
    ),
  );
  svg.append(
    s(
      "text",
      {
        x: 12,
        y: size / 2,
        class: "pi-axis",
        "text-anchor": "middle",
        transform: `rotate(-90 12 ${size / 2})`,
      },
      "Observed share",
    ),
  );
  for (const r of rows)
    svg.append(
      s("circle", {
        cx: sc(r.predicted),
        cy: size - sc(r.observed),
        r: Math.min(10, 3 + Math.sqrt(r.n) / 4),
        class: "pi-cal-dot",
      }),
    );
  return svg;
}

/**
 * Horizontal profile chart for one record. `rows` [{ label, value, status }]; `measure` "level" (1-6 axis)
 * or "scale" (axis from the values). Values are printed on each bar, so nothing relies on colour.
 */
export function profileChart({ title, rows, measure = "level", colors = {} }) {
  const shown = rows.filter((r) => r.value != null);
  const lo = measure === "level" ? 1 : Math.floor((Math.min(...shown.map((r) => r.value), 600) - 40) / 50) * 50;
  const hi = measure === "level" ? 6 : Math.ceil((Math.max(...shown.map((r) => r.value), 100) + 20) / 50) * 50;
  const PW = 640;
  const rowH = 46;
  const PH = 30 + rows.length * rowH;
  const L = 148;
  const R = 70;
  const xOf = (v) => L + ((v - lo) / (hi - lo || 1)) * (PW - L - R);
  const colorOf = (r) => colors[r.key] || DOMAIN_FILL[r.key] || DOMAIN_FILL.Overall;
  const summary = rows
    .map((r) => `${r.label} ${r.value == null ? (r.status === "not-assessed" ? "not assessed" : "missing") : measure === "level" ? r.value.toFixed(1) : r.value}`)
    .join(", ");
  const svg = s(
    "svg",
    { viewBox: `0 0 ${PW} ${PH}`, role: "img", class: "pi-chart pi-profile", "aria-label": `${title}. ${summary}.`, preserveAspectRatio: "xMidYMid meet" },
    s("title", {}, title),
    s("desc", {}, summary),
  );
  const ticks = measure === "level" ? [1, 2, 3, 4, 5, 6] : Array.from({ length: (hi - lo) / 50 + 1 }, (_, i) => lo + i * 50);
  for (const t of ticks) {
    svg.append(s("line", { x1: xOf(t), x2: xOf(t), y1: 8, y2: PH - 18, class: "pi-grid" }));
    svg.append(s("text", { x: xOf(t), y: PH - 4, class: "pi-axis", "text-anchor": "middle" }, measure === "level" ? `${t}.0` : String(t)));
  }
  rows.forEach((r, i) => {
    const y = 12 + i * rowH;
    const ink = DOMAIN_INK[r.key] || DOMAIN_INK.Overall;
    const icon = domainIcon(r.key, 20);
    svg.append(s("rect", { x: L, y: y + 6, width: xOf(hi) - L, height: 26, rx: 6, class: "pi-prof-track" }));
    if (icon) svg.append(s("g", { transform: `translate(8 ${y + 9})`, style: `color:${ink}` }, icon));
    svg.append(s("text", { x: 34, y: y + 24, class: "pi-axis pi-axis-strong pi-prof-label", style: `fill:${ink}` }, r.label));
    if (r.value == null) {
      svg.append(s("text", { x: L + 10, y: y + 24, class: "pi-axis" }, r.status === "not-assessed" ? "Not assessed" : "Missing"));
      return;
    }
    const w = Math.max(4, xOf(r.value) - L);
    const calc = r.status === "calculated";
    svg.append(
      s("rect", {
        x: L,
        y: y + 6,
        width: w,
        height: 26,
        rx: 6,
        class: calc ? "pi-prof-bar is-calculated" : "pi-prof-bar",
        style: `--bar:${colorOf(r)}`,
      }),
    );
    if (r.sem != null && measure === "scale")
      svg.append(s("line", { x1: xOf(r.value - 1.96 * r.sem), x2: xOf(r.value + 1.96 * r.sem), y1: y + 19, y2: y + 19, class: "pi-err" }));
    svg.append(s("text", { x: L + w + 8, y: y + 25, class: "pi-axis pi-axis-strong pi-prof-val" }, measure === "level" ? r.value.toFixed(1) : `${r.value}${calc ? " (calc.)" : ""}`));
  });
  return svg;
}

/**
 * Interactive, accessible Apache ECharts 6.1.0 panel for domain performance or growth trajectories.
 * Lazy-loads /assets/vendor/echarts-6.1.0/echarts.common.min.js through oss-engines.js, pairs the
 * chart with a synchronized accessible HTML <table> + <figcaption> toggle, respects
 * prefers-reduced-motion, and links directly to /access-practice-lab/tools with domain/focus context.
 */
export function echartsDomainPanel({
  title,
  summary,
  mode = "bar",
  categories = [],
  series = [],
  table = { columns: [], rows: [] },
  focusDomain = "",
  focusLabel = "",
  grade = "",
  height = 270,
}) {
  const host = h(
    "div",
    { class: "pi-echarts-host", "data-echarts-host": "" },
    h("p", { class: "fine" }, "Loading interactive chart…"),
  );
  const toolsHref = buildPredictiveToolsUrl({
    domain: focusDomain,
    focus: focusLabel || (focusDomain ? `${focusDomain} support` : ""),
    grade,
  });
  const section = h(
    "section",
    { class: "pi-card pi-echarts-panel", "data-echarts-panel": "", "aria-label": title },
    host,
    evidenceKey({ compact: true }),
    h(
      "div",
      { class: "pi-echarts-foot no-print" },
      h(
        "p",
        { class: "fine" },
        focusDomain
          ? `Reported scores only (never fabricated or pooled across scale resets). Suggested focus from reported data: ${focusDomain}.`
          : "Reported scores only (never fabricated or pooled across scale resets).",
      ),
      h(
        "a",
        {
          class: "btn small pi-echarts-action",
          href: toolsHref,
          "data-predictive-create-resource": focusDomain || "all",
        },
        "Create differentiated resource for this need",
      ),
    ),
  );

  const reducedMotion =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Direct end labels must not sit on top of each other: nudge lines that end within ~16px of one another.
  const endLabelShift = {};
  if (mode === "line") {
    const PX_PER_LEVEL = 38;
    const ends = series
      .map((item) => ({ name: item.name, v: [...item.data].reverse().find((x) => x != null) }))
      .filter((e) => e.v != null)
      .sort((a, b) => b.v - a.v);
    let prevY = null;
    for (const e of ends) {
      let y = -e.v * PX_PER_LEVEL;
      if (prevY != null && y - prevY < 16) y = prevY + 16;
      endLabelShift[e.name] = y - -e.v * PX_PER_LEVEL;
      prevY = y;
    }
  }

  const option =
    mode === "line"
      ? {
          color: [
            PREDICTIVE_ECHARTS_COLORS.Listening,
            PREDICTIVE_ECHARTS_COLORS.Speaking,
            PREDICTIVE_ECHARTS_COLORS.Reading,
            PREDICTIVE_ECHARTS_COLORS.Writing,
          ],
          animation: !reducedMotion,
          tooltip: { trigger: "axis" },
          legend: { bottom: 0, textStyle: { color: "#24323F" } },
          grid: { left: 44, right: 84, top: 20, bottom: 72 },
          xAxis: { type: "category", data: categories, axisLabel: { color: "#24323F" } },
          yAxis: {
            type: "value",
            min: 1,
            max: 6,
            interval: 1,
            axisLabel: { color: "#24323F", formatter: (v) => `${Number(v).toFixed(1)}` },
          },
          series: series.map((item) => ({
            name: item.name,
            type: "line",
            labelLayout: { moveOverlap: "shiftY" },
            connectNulls: false,
            symbol: DOMAIN_SYMBOL[item.name] || "circle",
            symbolSize: 9,
            endLabel: {
              show: true,
              formatter: "{a}",
              offset: [6, endLabelShift[item.name] || 0],
              color: DOMAIN_INK[item.name] || "#17324D",
              fontWeight: 700,
            },
            lineStyle: { width: 2.5, color: PREDICTIVE_ECHARTS_COLORS[item.name] || "#17324D" },
            itemStyle: { color: PREDICTIVE_ECHARTS_COLORS[item.name] || "#17324D" },
            data: item.data,
          })),
        }
      : {
          color: [
            PREDICTIVE_ECHARTS_COLORS.Listening,
            PREDICTIVE_ECHARTS_COLORS.Speaking,
            PREDICTIVE_ECHARTS_COLORS.Reading,
            PREDICTIVE_ECHARTS_COLORS.Writing,
          ],
          animation: !reducedMotion,
          tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
          grid: { left: 48, right: 20, top: 24, bottom: 32 },
          xAxis: { type: "category", data: categories, axisLabel: { color: "#24323F" } },
          yAxis: {
            type: "value",
            min: 1,
            max: 6,
            interval: 1,
            axisLabel: { color: "#24323F", formatter: (v) => `${Number(v).toFixed(1)}` },
          },
          series: [
            {
              name: "Reported level",
              type: "bar",
              barMaxWidth: 52,
              label: { show: true, position: "top", color: "#17324D", formatter: "{c}" },
              data: series.map((item) => ({
                value: item.value,
                itemStyle: {
                  color: PREDICTIVE_ECHARTS_COLORS[item.name] || "#17324D",
                  borderRadius: [6, 6, 0, 0],
                },
              })),
            },
          ],
        };

  if (typeof document !== "undefined") {
    import("../../access-practice-lab/src/platform/oss-engines.js")
      .then(({ mountAccessibleChart }) =>
        mountAccessibleChart(host, {
          title,
          summary,
          option,
          table,
          height,
          toggleLabel: "Show data table",
          hideLabel: "Hide data table",
        }),
      )
      .catch(() => {
        host.textContent = summary;
      });
  }

  return section;
}

// Inline SVG charts for the class snapshot, built with DOM APIs (no style attributes, CSP-safe). Every category has a
// fill pattern as well as a color, the legend repeats the pattern next to its text, and each chart carries a title and
// a description; the page adds a data table for each chart.
import { t } from "../ui.js";

const NS = "http://www.w3.org/2000/svg";
const NAVY = "#17324D";
const TEAL = "#1FA6A2";
const AMBER = "#F2C15B";
const PAPER = "#F7F4EC";
const GREY = "#6B7785";
const WHITE = "#FFFFFF";

/** Level categories in stack order with their fill and pattern mark. */
export const LEVEL_KEYS = ["1", "2", "3", "4", "5", "6", "none"];
const PAT = {
  1: { base: NAVY, mark: null },
  2: { base: NAVY, mark: "stripe", ink: WHITE },
  3: { base: TEAL, mark: null },
  4: { base: TEAL, mark: "dots", ink: NAVY },
  5: { base: AMBER, mark: null },
  6: { base: AMBER, mark: "stripe", ink: NAVY },
  none: { base: PAPER, mark: "cross", ink: GREY },
};

function node(tag, attrs = {}, text) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  if (text != null) n.textContent = text;
  return n;
}

/** <defs> with one pattern per level, ids `${prefix}-<key>`. */
function defs(prefix) {
  const d = node("defs");
  for (const k of LEVEL_KEYS) {
    const p = PAT[k];
    const pat = node("pattern", {
      id: `${prefix}-${k}`,
      patternUnits: "userSpaceOnUse",
      width: 8,
      height: 8,
    });
    pat.append(node("rect", { width: 8, height: 8, fill: p.base }));
    if (p.mark === "stripe")
      pat.append(
        node("path", {
          d: "M-2,2 l4,-4 M0,8 l8,-8 M6,10 l4,-4",
          stroke: p.ink,
          "stroke-width": 1.6,
        }),
      );
    if (p.mark === "dots") pat.append(node("circle", { cx: 4, cy: 4, r: 1.6, fill: p.ink }));
    if (p.mark === "cross")
      pat.append(node("path", { d: "M0,0 L8,8 M8,0 L0,8", stroke: p.ink, "stroke-width": 0.8 }));
    d.append(pat);
  }
  return d;
}

/** Chart width in user units = the space it gets on screen (so 15px text stays 15px), between 300 and 640. */
const fit = (w) => Math.round(Math.min(640, Math.max(300, w || 640)));

const levelName = (k) => (k === "none" ? t("ss.cls.ch.none") : t("ss.cls.ch.level", { n: k }));

/** Legend: pattern swatch + text for each level. */
export function levelLegend(prefix) {
  const ul = document.createElement("ul");
  ul.className = "ss-legend";
  const svg = node("svg", {
    width: 0,
    height: 0,
    "aria-hidden": "true",
    focusable: "false",
    class: "ss-cls-defs",
  });
  svg.append(defs(`${prefix}-lg`));
  ul.append(svg);
  for (const k of LEVEL_KEYS) {
    const li = document.createElement("li");
    const sw = node("svg", {
      width: 16,
      height: 16,
      viewBox: "0 0 16 16",
      "aria-hidden": "true",
      focusable: "false",
    });
    sw.append(
      node("rect", {
        x: 0.5,
        y: 0.5,
        width: 15,
        height: 15,
        fill: `url(#${prefix}-lg-${k})`,
        stroke: NAVY,
        "stroke-width": 1,
      }),
    );
    li.append(sw, document.createTextNode(` ${levelName(k)}`));
    ul.append(li);
  }
  return ul;
}

/**
 * 100% stacked bars, one per row: rows = [{label, counts: {1..6, none}}]. Returns the <svg>.
 * titleText/descText name the chart for assistive technology.
 */
export function stackedChart(rows, prefix, titleText, descText, width = 640) {
  const W = fit(width);
  const LBL = W < 480 ? 84 : 112;
  const BAR = W - LBL - 96;
  const RH = 40;
  const H = rows.length * RH + 28;
  const svg = node("svg", {
    viewBox: `0 0 ${W} ${H}`,
    class: "ss-chart",
    role: "img",
    "aria-labelledby": `${prefix}-t ${prefix}-d`,
  });
  svg.append(
    node("title", { id: `${prefix}-t` }, titleText),
    node("desc", { id: `${prefix}-d` }, descText),
    defs(prefix),
  );
  rows.forEach((r, i) => {
    const y = i * RH + 6;
    const total = LEVEL_KEYS.reduce((s, k) => s + (r.counts[k] || 0), 0);
    svg.append(node("text", { x: 0, y: y + 19, "dominant-baseline": "middle" }, r.label));
    let x = LBL;
    for (const k of LEVEL_KEYS) {
      const n = r.counts[k] || 0;
      if (!n || !total) continue;
      const w = (n / total) * BAR;
      const rect = node("rect", {
        x,
        y,
        width: Math.max(w, 1),
        height: 26,
        fill: `url(#${prefix}-${k})`,
        stroke: WHITE,
        "stroke-width": 1,
      });
      rect.append(
        node("title", {}, `${r.label}: ${levelName(k)}, ${n} (${Math.round((n / total) * 100)}%)`),
      );
      svg.append(rect);
      x += w;
    }
    if (!total)
      svg.append(
        node("rect", {
          x: LBL,
          y,
          width: BAR,
          height: 26,
          fill: PAPER,
          stroke: GREY,
          "stroke-width": 1,
        }),
      );
    svg.append(
      node(
        "text",
        { x: LBL + BAR + 8, y: y + 19, "dominant-baseline": "middle" },
        t("ss.cls.ch.n", { n: total }),
      ),
    );
  });
  // 0 / 50 / 100% guides under the bars
  const gy = rows.length * RH + 20;
  for (const p of [0, 50, 100])
    svg.append(
      node(
        "text",
        {
          x: LBL + (BAR * p) / 100,
          y: gy,
          "text-anchor": p === 0 ? "start" : p === 100 ? "end" : "middle",
        },
        `${p}%`,
      ),
    );
  return svg;
}

/** Horizontal bars of counts: list = [[label, n]]. */
export function barChart(list, prefix, titleText, descText, width = 640) {
  const W = fit(width);
  const LBL = W < 480 ? 120 : 160;
  const BAR = W - LBL - 48;
  const RH = 34;
  const H = Math.max(1, list.length) * RH + 8;
  const max = Math.max(1, ...list.map((x) => x[1]));
  const svg = node("svg", {
    viewBox: `0 0 ${W} ${H}`,
    class: "ss-chart",
    role: "img",
    "aria-labelledby": `${prefix}-t ${prefix}-d`,
  });
  svg.append(
    node("title", { id: `${prefix}-t` }, titleText),
    node("desc", { id: `${prefix}-d` }, descText),
  );
  list.forEach(([label, n], i) => {
    const y = i * RH + 4;
    svg.append(
      node(
        "text",
        { x: 0, y: y + 13, "dominant-baseline": "middle" },
        label.length > 18 ? `${label.slice(0, 17)}…` : label,
      ),
    );
    const bar = node("rect", {
      x: LBL,
      y,
      width: Math.max(2, (n / max) * BAR),
      height: 22,
      fill: NAVY,
    });
    bar.append(node("title", {}, `${label}: ${n}`));
    svg.append(
      bar,
      node(
        "text",
        { x: LBL + Math.max(2, (n / max) * BAR) + 6, y: y + 13, "dominant-baseline": "middle" },
        String(n),
      ),
    );
  });
  return svg;
}

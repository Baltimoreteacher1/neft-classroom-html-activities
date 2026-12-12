// Visual & data-graphics layer for the MSTAR Predictions & Planning Lab.
//
// Design rules:
//   1. Every figure draws strictly from verified numbers in blueprints.js, registry.js, demands.js and evidence.js.
//   2. Every figure carries a text alternative: <figcaption>, aria-label, and explicit written numbers.
//   3. Colour is never the sole signal: domains and statuses combine colour, shape/border, icon/initial and words.
//   4. Strictly EduWonderLab / Language Atlas palette — zero purple, harsh neon or off-palette hues.
import { h, s } from "../dom.js";

export const VIZ = Object.freeze({
  harbor: "#0b2339",
  navy: "#17324d",
  teal: "#1fa6a2",
  tealDark: "#14726f",
  amber: "#f2c15b",
  amberDark: "#8a5a00",
  coral: "#f2765a",
  copper: "#9a4a26",
  cream: "#f7f4ec",
  line: "#d6dde3",
  muted: "#e4e9ee",
  ink: "#24323f",
});

const CLAIM_FILLS = [VIZ.navy, VIZ.teal, VIZ.coral, VIZ.amber];
const DOMAINS = ["Listening", "Speaking", "Reading", "Writing"];
const INITIAL = { Listening: "L", Speaking: "S", Reading: "R", Writing: "W" };
const DOMAIN_COLOR = {
  Listening: "#075568",
  Reading: "#1d4e89",
  Speaking: "#b45309",
  Writing: "#9a4a26",
};
const pct = (n, max) => Math.max(0, Math.min(1, n / max)) * 100;

const figure = ({ label, caption, note, className = "", kids }) =>
  h(
    "figure",
    { class: `msx-figure${className ? ` ${className}` : ""}` },
    ...kids.filter(Boolean),
    caption
      ? h(
          "figcaption",
          { class: "msx-caption" },
          h("span", { class: "msx-caption-strong" }, caption),
          note ? ` ${note}` : null,
        )
      : null,
    label ? h("p", { class: "visually-hidden" }, label) : null,
  );

/** Monospace standard / blueprint code pill (e.g., 6.AT.A-D, 6.R.3, RI.1-RI.3, W.1-W.2). */
export const codePill = (code, tone = "") =>
  h("code", { class: `msx-code${tone ? ` is-${tone}` : ""}` }, code);

export const codeList = (codes = [], tone = "") =>
  codes.length
    ? h(
        "span",
        { class: "msx-code-list" },
        codes.map((c) => codePill(c, tone)),
      )
    : null;

/** A single editorial KPI tile: large tabular metric + plain-language explanation. */
export function statTile({ label, value, detail, badge = null, tone = "" }) {
  return h(
    "div",
    { class: `msx-tile${tone ? ` is-${tone}` : ""}` },
    h(
      "div",
      { class: "msx-tile-top" },
      h("p", { class: "msx-tile-label" }, label),
      badge ? h("span", { class: "msx-tile-badge" }, badge) : null,
    ),
    h("p", { class: "msx-tile-value" }, value),
    detail ? h("p", { class: "msx-tile-detail" }, detail) : null,
  );
}

export const statRow = (items) => h("div", { class: "msx-tiles" }, items.filter(Boolean).map(statTile));

/**
 * Phase-in timeline: one cell per school year around the MCAP -> MSTAR transition, with active-year beacon.
 */
export function phaseTimeline({ rows, note, current }) {
  if (!rows?.length) return null;
  const marks = { MCAP: "MCAP", MSTAR: "MSTAR", none: "No state test" };
  return figure({
    caption: "Maryland assessment transition timeline",
    note,
    kids: [
      h(
        "ol",
        { class: "msx-phase", "aria-label": "Assessment by school year" },
        rows.map((r) =>
          h(
            "li",
            { class: `msx-phase-cell is-${(r.family || "none").toLowerCase()}${r.current ? " is-current" : ""}` },
            h(
              "div",
              { class: "msx-phase-head" },
              h("span", { class: "msx-phase-year" }, r.year),
              h("span", { class: "msx-phase-family" }, marks[r.family] || "No test"),
            ),
            h("p", { class: "msx-phase-short" }, r.short),
            r.current
              ? h("p", { class: "msx-phase-now" }, h("span", { "aria-hidden": "true" }, "◆ "), "Selected school year")
              : null,
          ),
        ),
      ),
      current ? h("p", { class: "msx-hint" }, `Showing ${current}.`) : null,
    ],
  });
}

/**
 * Multi-Stage Adaptive Architecture & Constructed-Response Point Concentration diagram.
 * Visualizes MSDE's published multi-stage adaptive routing and exact machine-scored vs human-scored point split.
 */
export function adaptiveArchitecture({ form }) {
  if (!form?.known) return null;
  const isMstar = form.family === "MSTAR";
  const crPts = form.crPoints ?? 0;
  const machinePts = Math.max(0, form.points - crPts);
  const crShare = form.points ? Math.round((crPts / form.points) * 100) : 0;
  const machineShare = 100 - crShare;
  const stageTitle = isMstar
    ? "Multi-stage adaptive delivery & point leverage"
    : "Operational test sections & constructed-response leverage";
  return figure({
    caption: stageTitle,
    note: isMstar
      ? `MSTAR adapts between stages rather than item by item (${form.minutes ? `${form.minutes} min total` : "untimed overview"}, ${form.items} items). ${crPts} of ${form.points} points (${crShare}%) come from human-scored written/drawn responses.`
      : `${crPts} of ${form.points} points (${crShare}%) come from human-scored constructed-response items.`,
    kids: [
      h(
        "div",
        { class: "msx-arch-grid" },
        isMstar
          ? h(
              "svg",
              {
                viewBox: "0 0 540 128",
                class: "msx-svg msx-arch-svg",
                role: "img",
                "aria-label":
                  "MSTAR multi-stage adaptive routing: Stage 1 routing block leads to Stage 2 targeted adaptive block and Stage 3 precision block.",
              },
              s("rect", { x: 8, y: 26, width: 150, height: 76, rx: 10, fill: VIZ.navy }),
              s("text", { x: 22, y: 49, class: "msx-svg-kicker-light" }, "STAGE 1"),
              s("text", { x: 22, y: 69, class: "msx-svg-in" }, "Routing Block"),
              s("text", { x: 22, y: 88, class: "msx-svg-in-muted" }, form.subject === "math" ? "40 min · mixed items" : "Anchor passages"),
              // branching arrows Stage 1 -> Stage 2
              s("path", { d: "M158 52 C176 52, 178 34, 196 34", fill: "none", stroke: VIZ.tealDark, "stroke-width": 2.5 }),
              s("path", { d: "M158 76 C176 76, 178 94, 196 94", fill: "none", stroke: VIZ.teal, "stroke-width": 2.5 }),
              s("rect", { x: 196, y: 12, width: 152, height: 46, rx: 8, fill: "#e3f3f2", stroke: VIZ.tealDark, "stroke-width": 1.5 }),
              s("text", { x: 208, y: 31, class: "msx-svg-kicker-teal" }, "STAGE 2 · UPPER PATH"),
              s("text", { x: 208, y: 48, class: "msx-svg-label-strong" }, "Targeted Stage Block"),
              s("rect", { x: 196, y: 70, width: 152, height: 46, rx: 8, fill: "#eef6f5", stroke: VIZ.teal, "stroke-width": 1.5 }),
              s("text", { x: 208, y: 89, class: "msx-svg-kicker-teal" }, "STAGE 2 · CORE PATH"),
              s("text", { x: 208, y: 106, class: "msx-svg-label-strong" }, "Targeted Stage Block"),
              // arrows Stage 2 -> Stage 3
              s("path", { d: "M348 35 C364 35, 366 52, 382 52", fill: "none", stroke: VIZ.tealDark, "stroke-width": 2.5 }),
              s("path", { d: "M348 93 C364 93, 366 76, 382 76", fill: "none", stroke: VIZ.teal, "stroke-width": 2.5 }),
              s("rect", { x: 382, y: 26, width: 150, height: 76, rx: 10, fill: VIZ.tealDark }),
              s("text", { x: 396, y: 49, class: "msx-svg-kicker-light" }, "STAGE 3"),
              s("text", { x: 396, y: 69, class: "msx-svg-in" }, "Precision Block"),
              s(
                "text",
                { x: 396, y: 88, class: "msx-svg-in-muted" },
                form.subject === "math" ? "40 min · CR + Drawing" : "Extended response",
              ),
            )
          : null,
        h(
          "div",
          { class: "msx-leverage-box" },
          h("p", { class: "msx-leverage-kicker" }, "Where expressive language carries the points"),
          h(
            "div",
            {
              class: "msx-strip is-tall",
              role: "img",
              "aria-label": `Machine-scored items: ${machinePts} points (${machineShare}%). Constructed response: ${crPts} points (${crShare}%).`,
            },
            h(
              "span",
              { class: "msx-strip-part", style: `flex:${Math.max(1, machineShare)};background:${VIZ.navy}` },
              h("span", { class: "msx-strip-text" }, `Machine-scored · ${machinePts} pts (${machineShare}%)`),
            ),
            crPts > 0
              ? h(
                  "span",
                  { class: "msx-strip-part", style: `flex:${Math.max(1, crShare)};background:${VIZ.coral}` },
                  h("span", { class: "msx-strip-text" }, `Constructed response · ${crPts} pts (${crShare}%)`),
                )
              : null,
          ),
          h(
            "p",
            { class: "msx-leverage-note" },
            form.subject === "math"
              ? `${crPts} of ${form.points} points (${crShare}%) come from Reasoning and Modeling constructed responses—where every item includes the embedded Drawing Box and credits diagrams alongside vocabulary.`
              : `7 of 41 points (17%) come from the holistic Writing response (4 pts Written Expression + 3 pts Written Conventions) across ${form.writingStandards || "W.1-W.3"}.`,
          ),
        ),
      ),
    ],
  });
}

/**
 * Blueprint claim weights: a 100% stacked bar with share and points inside each segment, plus structured claim cards.
 */
export function claimBar({ claims, points, minutes, items, title = "Reporting category blueprint" }) {
  if (!claims?.length) return null;
  const w = 720;
  const barY = 28;
  const barH = 48;
  let x = 0;
  const label = claims.map((c) => `${c.label} ${c.share}% (${c.points} points)`).join(", ");
  return figure({
    caption: `${title}: ${label}`,
    note: `${points} points overall${minutes ? ` · ${minutes} minutes` : ""}${items ? ` · ${items}` : ""}.`,
    kids: [
      h(
        "svg",
        { viewBox: `0 0 ${w} ${barH + 44}`, class: "msx-svg is-wide", role: "img", "aria-label": `${title}. ${label}.` },
        [0, 25, 50, 75, 100].map((t) =>
          s(
            "g",
            {},
            s("line", {
              x1: Math.min(w - 1, Math.max(1, (t / 100) * w)),
              y1: barY - 6,
              x2: Math.min(w - 1, Math.max(1, (t / 100) * w)),
              y2: barY + barH + 8,
              class: "msx-svg-tick",
            }),
            s(
              "text",
              {
                x: t === 0 ? 2 : t === 100 ? w - 2 : (t / 100) * w,
                y: barY + barH + 22,
                class: "msx-svg-axis",
                "text-anchor": t === 0 ? "start" : t === 100 ? "end" : "middle",
              },
              `${t}%`,
            ),
          ),
        ),
        claims.map((c, i) => {
          const width = (c.share / 100) * w;
          const seg = s(
            "g",
            {},
            s("rect", {
              x: x + 1,
              y: barY,
              width: Math.max(2, width - 3),
              height: barH,
              rx: 8,
              fill: CLAIM_FILLS[i % CLAIM_FILLS.length],
            }),
            width > 96
              ? s("text", { x: x + 14, y: barY + 21, class: "msx-svg-in" }, c.label)
              : s("text", { x: x + width / 2, y: barY - 10, class: "msx-svg-label-strong", "text-anchor": "middle" }, `${c.label} ${c.share}%`),
            width > 96
              ? s("text", { x: x + 14, y: barY + 39, class: "msx-svg-in-small" }, `${c.share}% · ${c.points} pts`)
              : null,
          );
          x += width;
          return seg;
        }),
      ),
      h(
        "ul",
        { class: "msx-claim-cards" },
        claims.map((c, i) =>
          h(
            "li",
            { class: "msx-claim-card", style: `border-top-color:${CLAIM_FILLS[i % CLAIM_FILLS.length]}` },
            h(
              "div",
              { class: "msx-claim-head" },
              h(
                "span",
                { class: "msx-claim-title" },
                h("span", { class: "msx-swatch", style: `background:${CLAIM_FILLS[i % CLAIM_FILLS.length]}`, "aria-hidden": "true" }),
                h("strong", {}, c.label),
              ),
              h("code", { class: "msx-code" }, `${c.share}% · ${c.points} pts`),
            ),
            h("p", { class: "msx-hint" }, c.blurb),
          ),
        ),
      ),
    ],
  });
}

/** Item formats as structured specification cards. */
export function formatChips(formats) {
  if (!formats?.length) return null;
  return figure({
    caption: "Operational item formats",
    kids: [
      h(
        "ul",
        { class: "msx-chips" },
        formats.map((f) =>
          h(
            "li",
            { class: "msx-chip" },
            h("strong", {}, f.label),
            h("span", { class: "msx-chip-range" }, f.range),
            h("span", { class: "msx-hint" }, f.note),
          ),
        ),
      ),
    ],
  });
}

const parseRangePair = (r) => {
  if (typeof r.lo === "number" && typeof r.hi === "number") return [Math.min(r.lo, r.hi), Math.max(r.lo, r.hi)];
  const parts = String(r.range || "")
    .replace(/[^0-9.-]/g, " ")
    .trim()
    .split(/\s+/)
    .map(Number)
    .filter(Number.isFinite);
  if (parts.length >= 2) return [Math.min(parts[0], parts[1]), Math.max(parts[0], parts[1])];
  if (parts.length === 1) return [Math.max(0, parts[0] - 1), parts[0] + 1];
  return [0, 0];
};

/**
 * Standards cluster & sub-claim range bars: renders BOTH an accessible SVG range-band plot AND a mobile-proof
 * specification list with Maryland standard code pills and cluster descriptions.
 */
export function rangeBars({ rows, max = 32, title = "Sub-claim weight ranges" }) {
  if (!rows?.length) return null;
  const nums = rows.map(parseRangePair);
  const scale = Math.max(max, ...nums.flat(), 10) * 1.12;
  const rowH = 34;
  const labelW = 264;
  const w = 720;
  const trackW = w - labelW - 64;
  const height = rows.length * rowH + 26;
  return figure({
    caption: title,
    note: "Shaded bands show MSDE's published minimum-to-maximum share of the operational test form.",
    kids: [
      h(
        "svg",
        {
          viewBox: `0 0 ${w} ${height}`,
          class: "msx-svg is-wide",
          role: "img",
          "aria-label": `${title}: ${rows.map((r) => `${r.code ? `${r.code} ` : ""}${r.label} ${r.range}`).join(", ")}`,
        },
        [0, 10, 20, 30, 40]
          .filter((t) => t <= scale)
          .map((t) =>
            s(
              "g",
              {},
              s("line", {
                x1: labelW + (t / scale) * trackW,
                y1: 4,
                x2: labelW + (t / scale) * trackW,
                y2: height - 18,
                class: "msx-svg-tick",
              }),
              s(
                "text",
                { x: labelW + (t / scale) * trackW, y: height - 4, class: "msx-svg-axis", "text-anchor": "middle" },
                `${t}%`,
              ),
            ),
          ),
        rows.map((r, i) => {
          const [lo, hi] = nums[i];
          const y = i * rowH + 6;
          const fullLabel = `${r.text ? `${r.text}: ` : ""}${r.label}`;
          const shortLabel = fullLabel.length > 35 ? `${fullLabel.slice(0, 34)}…` : fullLabel;
          const bandX = labelW + (lo / scale) * trackW;
          const bandW = Math.max(6, ((hi - lo) / scale) * trackW);
          const fill = r.text === "Literary" ? VIZ.navy : r.text === "Foundational" ? VIZ.coral : i % 2 === 0 ? VIZ.tealDark : VIZ.navy;
          return s(
            "g",
            {},
            s("text", { x: 0, y: y + 19, class: "msx-svg-label-strong" }, shortLabel),
            s("rect", { x: labelW, y: y + 9, width: trackW, height: 14, rx: 7, class: "msx-svg-track" }),
            s("rect", { x: bandX, y: y + 9, width: bandW, height: 14, rx: 7, fill }),
            s("circle", { cx: bandX + bandW / 2, cy: y + 16, r: 3, fill: "#fff" }),
            s("text", { x: w - 4, y: y + 19, class: "msx-svg-value", "text-anchor": "end" }, r.range),
          );
        }),
      ),
      h(
        "ul",
        { class: "msx-spec-rows" },
        rows.map((r) =>
          h(
            "li",
            { class: "msx-spec-row" },
            h(
              "div",
              { class: "msx-spec-head" },
              r.code ? codePill(r.code, r.text === "Literary" ? "navy" : "teal") : null,
              h("strong", {}, `${r.text ? `${r.text} · ` : ""}${r.label}`),
              h("span", { class: "msx-spec-range" }, r.range),
            ),
            r.detail ? h("p", { class: "msx-hint" }, r.detail) : null,
          ),
        ),
      ),
    ],
  });
}

/** Content clusters as range bars + Maryland standard cluster cards. */
export function clusterBars({ clusters, title = "Maryland content clusters" }) {
  if (!clusters?.length) return null;
  return rangeBars({ rows: clusters, max: 38, title });
}

/** Reasoning (g.R.1-4) and Modeling (g.M.1-6) standard cards for MSTAR Mathematics. */
export function mathStandardsGrid({ grade }) {
  const g = Number(grade);
  if (!(g >= 3 && g <= 8)) return null;
  const rCodes = [
    [`${g}.R.1`, "Visual, symbolic or contextual representations to explain ideas"],
    [`${g}.R.2`, "Identify & critique errors in reasoning or assumptions + valid repair"],
    [`${g}.R.3`, "Coherent chains of reasoning with properties, examples or counterexamples"],
    [`${g}.R.4`, "Extend patterns into general rules and justify validity"],
  ];
  const mCodes = [
    [`${g}.M.1`, "Formulate a mathematical question about a context"],
    [`${g}.M.2`, "Determine needed information and explicit assumptions"],
    [`${g}.M.3`, "Define variables, model relationships and identify constraints"],
    [`${g}.M.4`, "Compute, make predictions and answer the context question"],
    [`${g}.M.5`, "Interpret model results in terms of the original situation"],
    [`${g}.M.6`, "Critique model validity and revise assumptions"],
  ];
  return h(
    "div",
    { class: "msx-std-columns" },
    h(
      "div",
      { class: "msx-std-box" },
      h("h4", {}, `Reasoning standards (${g}.R.1–${g}.R.4)`),
      h(
        "ul",
        { class: "msx-std-list" },
        rCodes.map(([c, text]) => h("li", {}, codePill(c, "teal"), h("span", {}, text))),
      ),
    ),
    h(
      "div",
      { class: "msx-std-box" },
      h("h4", {}, `Modeling standards (${g}.M.1–${g}.M.6)`),
      h(
        "ul",
        { class: "msx-std-list" },
        mCodes.map(([c, text]) => h("li", {}, codePill(c, "coral"), h("span", {}, text))),
      ),
    ),
  );
}

/** Holistic scoring rubric visual card (Math 3/4-pt CR, ELA 7-pt Expression + Conventions, Social Studies EBAS). */
export function rubricCard(rubric) {
  if (!rubric) return null;
  return h(
    "div",
    { class: "msx-subpanel" },
    h("p", { class: "msx-glance-kicker" }, "Official MSDE holistic scoring rubric"),
    h("h4", {}, rubric.title),
    h("p", { class: "msx-hint" }, rubric.totalNote),
    h(
      "ul",
      { class: "msx-rubric-grid" },
      rubric.traits.map((t) =>
        h(
          "li",
          { class: "msx-rubric-item" },
          h(
            "div",
            { class: "msx-rubric-head" },
            h("strong", {}, t.name),
            codePill(t.points, "coral"),
          ),
          h("p", { class: "msx-hint" }, t.rule),
        ),
      ),
    ),
    h("p", { class: "msx-note" }, h("strong", {}, "Multilingual learner takeaway: "), rubric.esolTakeaway),
  );
}

/** Embedded tools & calculator policy card from MSDE Tools Policy v3 (2026-2028). */
export function toolsCard(policy) {
  if (!policy) return null;
  return h(
    "div",
    { class: "msx-subpanel is-teal" },
    h("p", { class: "msx-glance-kicker" }, "MSDE Assessment Tools Policy v3 (2026–2028)"),
    h(
      "div",
      { class: "msx-tools-grid" },
      h(
        "div",
        { class: "msx-tool-item" },
        h("strong", {}, "Embedded calculator"),
        h("p", {}, policy.calculator),
        h("p", { class: "msx-hint" }, policy.sections),
      ),
      h(
        "div",
        { class: "msx-tool-item" },
        h("strong", {}, "Constructed-Response Drawing Box"),
        h("p", {}, policy.drawingBox),
        h("ul", { class: "msx-tight msx-hint" }, policy.tools.map((t) => h("li", {}, t))),
      ),
    ),
    h("p", { class: "msx-note" }, h("strong", {}, "Instructional routine: "), policy.esolLeverage),
  );
}

/** MCAP -> MSTAR structural comparison strip. */
export function shiftStrip(shifts = []) {
  if (!shifts.length) return null;
  return h(
    "div",
    { class: "msx-shift-grid" },
    shifts.map((sItem) =>
      h(
        "div",
        { class: "msx-shift-card" },
        h("p", { class: "msx-tile-label" }, sItem.label),
        h("p", { class: "msx-shift-before" }, h("span", {}, "Legacy MCAP: "), sItem.before),
        h("p", { class: "msx-shift-after" }, h("strong", {}, "MSTAR: "), sItem.after),
      ),
    ),
  );
}

/**
 * Multi-lane WIDA profile ribbon (1.0 to 6.0): each domain sits on its own horizontal lane so close scores never
 * collide, with proficiency band columns and distinct domain markers.
 */
export function levelRibbon({ levels, caption = "WIDA domain profile across proficiency bands (1.0 to 6.0)" }) {
  if (!levels) return null;
  const w = 720;
  const x0 = 104;
  const x1 = w - 44;
  const topY = 26;
  const laneH = 26;
  const bandH = laneH * 4 + 8;
  const at = (v) => x0 + ((Math.max(1, Math.min(6, Number(v))) - 1) / 5) * (x1 - x0);
  const bands = [
    { from: 1, to: 2, label: "1 · Entering" },
    { from: 2, to: 3, label: "2 · Emerging" },
    { from: 3, to: 4, label: "3 · Developing" },
    { from: 4, to: 5, label: "4 · Expanding" },
    { from: 5, to: 6, label: "5–6 · Bridging" },
  ];
  const drawn = DOMAINS.filter((d) => levels[d] != null);
  const words = drawn.map((d) => `${d} ${Number(levels[d]).toFixed(1)}`).join(", ");
  return figure({
    caption: words ? `${caption}: ${words}` : `${caption}: no domain levels on file`,
    kids: [
      h(
        "svg",
        {
          viewBox: `0 0 ${w} ${topY + bandH + 26}`,
          class: "msx-svg is-wide",
          role: "img",
          "aria-label": words ? `${caption}. ${words}.` : `${caption}. No domain levels on file.`,
        },
        bands.map((b, bi) =>
          s(
            "g",
            {},
            s("rect", {
              x: at(b.from),
              y: topY,
              width: at(b.to) - at(b.from) - 2,
              height: bandH,
              rx: 5,
              fill: bi % 2 === 0 ? "#eef3f7" : "#f7f9fb",
            }),
            s(
              "text",
              { x: (at(b.from) + at(b.to)) / 2, y: 16, class: "msx-svg-axis", "text-anchor": "middle" },
              b.label,
            ),
          ),
        ),
        [1, 2, 3, 4, 5, 6].map((t) =>
          s(
            "g",
            {},
            s("line", { x1: at(t), y1: topY, x2: at(t), y2: topY + bandH + 4, class: "msx-svg-tick" }),
            s("text", { x: at(t), y: topY + bandH + 18, class: "msx-svg-value", "text-anchor": "middle" }, `${t}.0`),
          ),
        ),
        DOMAINS.map((d, idx) => {
          const cy = topY + 16 + idx * laneH;
          const val = levels[d];
          const color = DOMAIN_COLOR[d] || VIZ.navy;
          return s(
            "g",
            {},
            s("text", { x: 4, y: cy + 4, class: "msx-svg-label-strong" }, d),
            s("line", { x1: x0, y1: cy, x2: x1, y2: cy, stroke: "#d6dde3", "stroke-width": 1.5 }),
            val == null
              ? s("text", { x: x0 + 10, y: cy + 4, class: "msx-svg-axis" }, "Not reported")
              : s(
                  "g",
                  {},
                  s("line", { x1: x0, y1: cy, x2: at(val), y2: cy, stroke: color, "stroke-width": 4, "stroke-linecap": "round" }),
                  s("circle", { cx: at(val), cy, r: 10, fill: color, stroke: "#fff", "stroke-width": 2 }),
                  s("text", { x: at(val), y: cy + 3.8, class: "msx-svg-in-small", "text-anchor": "middle" }, INITIAL[d]),
                  s(
                    "text",
                    { x: w - 4, y: cy + 4, class: "msx-svg-value", "text-anchor": "end" },
                    Number(val).toFixed(1),
                  ),
                ),
          );
        }),
      ),
    ],
  });
}

/** 0-3 domain load pips for L/S/R/W so teachers see receptive vs expressive language weight immediately. */
export function loadPips(loads = {}) {
  return h(
    "span",
    {
      class: "msx-pips",
      "aria-label": DOMAINS.map((d) => `${d} load ${loads[d] ?? 0} of 3`).join(", "),
    },
    DOMAINS.map((d) => {
      const n = Number(loads[d] ?? 0);
      return h(
        "span",
        { class: `msx-pip-group${n === 3 ? " is-heavy" : ""}`, title: `${d}: ${n}/3` },
        h("strong", {}, INITIAL[d]),
        [1, 2, 3].map((k) => h("i", { class: `msx-pip${k <= n ? " is-on" : ""}`, "aria-hidden": "true" })),
      );
    }),
  );
}

/**
 * Bullet-graph language-demand matrix: student's WIDA domain fill vs the demand's planning threshold tick.
 */
export function demandMatrix({ rows, levels, caption = "WIDA profile vs MSTAR language demand thresholds" }) {
  if (!rows?.length) return null;
  const list = Array.isArray(levels) ? levels : rows.map(() => levels);
  const rowH = 54;
  const labelW = 212;
  const cellW = 122;
  const trackW = 98;
  const w = labelW + cellW * 4 + 12;
  const height = rows.length * rowH + 36;
  const summary = rows
    .map((r) => `${r.label}: ${DOMAINS.map((d) => `${d} needs ${Number(r.needs?.[d] ?? 0).toFixed(1)}`).join(", ")}`)
    .join(". ");
  return figure({
    caption,
    note: "Teal bar = domain meets threshold; amber bar = domain sits below threshold (dark navy gate mark). Gray track with no gate mark = domain is incidental to this demand.",
    kids: [
      h(
        "svg",
        { viewBox: `0 0 ${w} ${height}`, class: "msx-svg is-wide", role: "img", "aria-label": `${caption}. ${summary}.` },
        DOMAINS.map((d, i) =>
          s("text", { x: labelW + i * cellW + trackW / 2, y: 18, class: "msx-svg-label-strong", "text-anchor": "middle" }, d),
        ),
        rows.map((r, ri) => {
          const y = ri * rowH + 28;
          const lv = list[ri];
          return s(
            "g",
            {},
            s(
              "text",
              { x: 0, y: y + 20, class: "msx-svg-label-strong" },
              r.label.length > 29 ? `${r.label.slice(0, 28)}…` : r.label,
            ),
            r.code ? s("text", { x: 0, y: y + 36, class: "msx-svg-code" }, r.code) : null,
            DOMAINS.map((d, ci) => {
              const need = r.needs?.[d] ?? null;
              const value = lv?.levels ? lv.levels[d] : lv?.[d];
              const cx = labelW + ci * cellW;
              const fill = value == null ? 0 : pct(value, 6);
              const tick = need == null ? null : pct(need, 6);
              const short = value != null && need != null && value < need;
              return s(
                "g",
                {},
                s("rect", { x: cx, y: y + 8, width: trackW, height: 14, rx: 7, class: "msx-svg-track" }),
                value == null
                  ? null
                  : s("rect", {
                      x: cx,
                      y: y + 8,
                      width: Math.max(3, (fill / 100) * trackW),
                      height: 14,
                      rx: 7,
                      fill: need == null ? "#9eb1c0" : short ? VIZ.amber : VIZ.teal,
                    }),
                tick == null
                  ? null
                  : s("line", {
                      x1: cx + (tick / 100) * trackW,
                      y1: y + 2,
                      x2: cx + (tick / 100) * trackW,
                      y2: y + 28,
                      stroke: VIZ.navy,
                      "stroke-width": 3,
                    }),
                s(
                  "text",
                  { x: cx + trackW / 2, y: y + 40, class: "msx-svg-value", "text-anchor": "middle" },
                  value == null
                    ? "no level"
                    : need == null
                      ? `${Number(value).toFixed(1)} (incidental)`
                      : `${Number(value).toFixed(1)} vs ${Number(need).toFixed(1)}`,
                ),
              );
            }),
          );
        }),
      ),
    ],
  });
}

/** Side-by-side paired visual vs written diagnostic task cards for one demand. */
export function pairedDiagnosticCard({ demandRow, standardInfo, subject }) {
  const d = demandRow.demand;
  const statusLabel =
    demandRow.status === "may-limit"
      ? "Priority: language may limit"
      : demandRow.status === "not-limiting"
        ? "Within current WIDA profile"
        : "Missing WIDA domain";
  return h(
    "article",
    { class: `msx-diag-card is-${demandRow.status}` },
    h(
      "div",
      { class: "msx-diag-head" },
      h(
        "div",
        {},
        h(
          "div",
          { class: "msx-diag-badges" },
          codePill(d.blueprint.toUpperCase(), d.blueprint === "content" ? "navy" : "coral"),
          ...(standardInfo?.codes || []).map((c) => codePill(c, "teal")),
          codePill(`WIDA ${d.klu.join("/")}`, ""),
        ),
        h("h4", {}, `${d.label} — ${d.diagnostic.title}`),
        h("p", { class: "msx-hint" }, demandRow.basis),
      ),
      h(
        "div",
        { class: "msx-diag-meta" },
        h("span", { class: `msx-status-pill is-${demandRow.status}` }, statusLabel),
        loadPips(d.loads),
      ),
    ),
    h(
      "div",
      { class: "msx-diag-pair" },
      h(
        "div",
        { class: "msx-diag-pane is-visual" },
        h(
          "p",
          { class: "msx-diag-kicker" },
          subject === "math" ? "Task A · Visual / MSTAR Drawing Box version" : "Task A · Visual / organizer version",
        ),
        h("p", {}, d.diagnostic.visual.prompt),
        h("p", { class: "msx-field-label" }, "Observable look-fors"),
        h("ul", { class: "msx-tight" }, d.diagnostic.visual.lookFors.map((x) => h("li", {}, x))),
      ),
      h(
        "div",
        { class: "msx-diag-pane is-written" },
        h("p", { class: "msx-diag-kicker" }, "Task B · Written constructed-response version"),
        h("p", {}, d.diagnostic.written.prompt),
        h("p", { class: "msx-field-label" }, "Observable look-fors"),
        h("ul", { class: "msx-tight" }, d.diagnostic.written.lookFors.map((x) => h("li", {}, x))),
      ),
    ),
    h("p", { class: "msx-diag-key" }, h("strong", {}, "What comparing A and B separates: "), d.diagnostic.separates),
    h(
      "div",
      { class: "msx-diag-foot" },
      h("p", { class: "msx-hint" }, h("strong", {}, "Frames: "), d.frames.join(" · ")),
      h("p", { class: "msx-hint" }, h("strong", {}, "Scaffolds: "), `${d.scaffolds.join("; ")}. `, h("strong", {}, "Fade when: "), d.fadeWhen),
    ),
  );
}

/** Whole-class WIDA proficiency band stacked bar. */
export function classBandChart({ groups = [], missing = 0, total = 0 }) {
  const palette = {
    Entering: VIZ.coral,
    Emerging: VIZ.amber,
    Developing: VIZ.teal,
    Expanding: VIZ.tealDark,
    "Bridging or Reaching": VIZ.navy,
    Bridging: VIZ.navy,
  };
  return h(
    "div",
    { class: "msx-stack-tight" },
    groups.map((g) => {
      const entries = Object.entries(g.bands).filter(([, n]) => n > 0);
      const sum = entries.reduce((sAcc, [, n]) => sAcc + n, 0) || 1;
      return h(
        "div",
        { class: "msx-band-group" },
        h("p", { class: "msx-field-label" }, `${g.academicYear} · ${g.levelVersion} (${sum} student${sum === 1 ? "" : "s"})`),
        h(
          "div",
          {
            class: "msx-strip is-tall",
            role: "img",
            "aria-label": entries.map(([b, n]) => `${b}: ${n}`).join(", "),
          },
          entries.map(([band, n]) =>
            h(
              "span",
              {
                class: "msx-strip-part",
                style: `flex:${n};background:${palette[band] || VIZ.navy}`,
              },
              h("span", { class: "msx-strip-text" }, `${band.replace(" or Reaching", "+")} (${n})`),
            ),
          ),
        ),
      );
    }),
    missing
      ? h("p", { class: "msx-hint" }, `${missing} of ${total} students currently have no WIDA result on file.`)
      : null,
  );
}

/** Whole-class MSTAR demand bottleneck chart: ranks subject demands by count of students below threshold. */
export function classBottleneckChart({ rows = [], total = 0 }) {
  if (!rows.length || !total) return null;
  return figure({
    caption: "Class-wide MSTAR language bottlenecks",
    note: `Number of students (out of ${total}) whose WIDA profile sits below each demand's planning threshold.`,
    kids: [
      h(
        "ul",
        { class: "msx-bottlenecks" },
        rows.map((r) => {
          const share = Math.round((r.count / total) * 100);
          return h(
            "li",
            { class: "msx-bottleneck-row" },
            h(
              "div",
              { class: "msx-bottleneck-head" },
              h(
                "span",
                {},
                h("strong", {}, r.label),
                " ",
                codePill(r.blueprint.toUpperCase(), r.blueprint === "content" ? "navy" : "coral"),
                r.code ? " " : null,
                r.code ? codePill(r.code, "teal") : null,
              ),
              h("strong", { class: "msx-bottleneck-count" }, `${r.count} of ${total} (${share}%)`),
            ),
            h(
              "div",
              { class: "msx-bar-track" },
              h("span", {
                class: "msx-bar-fill",
                style: `width:${share}%;background:${share >= 50 ? VIZ.coral : VIZ.tealDark}`,
              }),
            ),
          );
        }),
      ),
    ],
  });
}

/** Visual 4/6/8-week instructional plan roadmap with milestone phases and review checkpoints. */
export function weeklyRoadmap({ weeklyActions = [], reviewDates = [], weeks = 6 }) {
  if (!weeklyActions.length) return null;
  const byWeek = new Map();
  for (const line of weeklyActions) {
    const m = /^Week\s+(\d+):\s*(.*)$/i.exec(line);
    const wk = m ? Number(m[1]) : 0;
    if (!byWeek.has(wk)) byWeek.set(wk, []);
    byWeek.get(wk).push(m ? m[2] : line);
  }
  const reviews = new Map(reviewDates.map((r) => [Number(r.week), r]));
  const phaseLabel = (w) =>
    w === 1
      ? "Visual model"
      : w === 2
        ? "Frame & oral rehearsal"
        : w === 3
          ? "Paired written check"
          : w === 4
            ? "First scaffold fade"
            : w <= 6
              ? "Context transfer"
              : "Independent CR transfer";
  const weekNums = [...byWeek.keys()].filter((k) => k > 0).sort((a, b) => a - b);
  if (!weekNums.length) return null;
  return figure({
    caption: `${weeks}-week scaffold-to-independence roadmap`,
    note: "Each week reduces language support while holding grade-level Maryland content steady.",
    kids: [
      h(
        "ol",
        { class: "msx-roadmap" },
        weekNums.map((wk) => {
          const rev = reviews.get(wk);
          return h(
            "li",
            { class: `msx-roadmap-step${rev ? " has-review" : ""}` },
            h(
              "div",
              { class: "msx-roadmap-top" },
              h("span", { class: "msx-roadmap-wk" }, `Week ${wk}`),
              h("span", { class: "msx-roadmap-phase" }, phaseLabel(wk)),
            ),
            h("p", { class: "msx-roadmap-body" }, byWeek.get(wk)[0]),
            rev
              ? h("p", { class: "msx-roadmap-review" }, `◆ Review (${rev.date}): ${rev.what}`)
              : null,
          );
        }),
      ),
    ],
  });
}

/** Live What-If Scenario demand comparator: shows which MSTAR demands cross threshold under hypothetical WIDA levels. */
export function scenarioComparison({ readiness, hypotheticalLevels = {} }) {
  if (!readiness?.demands?.length) return null;
  const merged = { ...(readiness.wida?.levels || {}), ...hypotheticalLevels };
  return figure({
    caption: "Conditional demand shift preview",
    note: "Compares current WIDA domain levels with your what-if sliders against each MSTAR demand threshold.",
    kids: [
      h(
        "ul",
        { class: "msx-scenario-rows" },
        readiness.demands.map((row) => {
          const d = row.demand;
          const doms = d.needs.domains;
          const nowVals = doms.map((k) => readiness.wida?.levels?.[k]).filter((v) => v != null);
          const nextVals = doms.map((k) => merged[k]).filter((v) => v != null);
          const nowLow = nowVals.length ? Math.min(...nowVals) : null;
          const nextLow = nextVals.length ? Math.min(...nextVals) : null;
          const need = d.needs.level;
          const beforeOk = nowLow != null && nowLow >= need;
          const afterOk = nextLow != null && nextLow >= need;
          const changed = beforeOk !== afterOk;
          return h(
            "li",
            { class: `msx-scenario-row${changed ? " is-changed" : ""}` },
            h(
              "div",
              { class: "msx-scenario-head" },
              h("strong", {}, d.label),
              h(
                "span",
                { class: "msx-hint" },
                `Threshold ${need.toFixed(1)} in ${doms.join(" & ")} · Now ${nowLow == null ? "—" : nowLow.toFixed(1)} → What-if ${nextLow == null ? "—" : nextLow.toFixed(1)}`,
              ),
              h(
                "span",
                { class: `msx-status-pill is-${afterOk ? "not-limiting" : "may-limit"}` },
                changed
                  ? afterOk
                    ? "Crosses into profile"
                    : "Drops below threshold"
                  : afterOk
                    ? "Within profile"
                    : "Still may limit",
              ),
            ),
            h(
              "div",
              { class: "msx-bar-track" },
              nextLow != null
                ? h("span", {
                    class: "msx-bar-fill",
                    style: `width:${pct(nextLow, 6)}%;background:${afterOk ? VIZ.teal : VIZ.amber}`,
                  })
                : null,
              h("span", {
                class: "msx-bar-gate",
                style: `left:${pct(need, 6)}%`,
                title: `Threshold ${need.toFixed(1)}`,
              }),
            ),
          );
        }),
      ),
    ],
  });
}

/** 3-tier psychometric capability ladder visual for the Methods view. */
export function capabilityLadderVisual({ ladder = [] }) {
  if (!ladder.length) return null;
  return h(
    "div",
    { class: "msx-ladder-cards" },
    ladder.map((l) => {
      const open = l.status === "available";
      return h(
        "article",
        { class: `msx-ladder-card${open ? " is-open" : " is-gated"}` },
        h(
          "div",
          { class: "msx-ladder-top" },
          h("span", { class: "msx-ladder-tier" }, `Level ${l.level}`),
          h("span", { class: `msx-status-pill ${open ? "is-not-limiting" : "is-unknown"}` }, open ? "Active today" : "Gate closed"),
        ),
        h("h4", {}, l.label),
        h("p", {}, l.produces),
        h("p", { class: "msx-hint" }, h("strong", {}, "Activation rule: "), l.gate),
      );
    }),
  );
}

/** Evidence completeness as a ring, with the fraction written in the middle and under it. */
export function evidenceRing({ have, total, label, caption = "Evidence on file" }) {
  if (total == null) return null;
  const share = total ? Math.min(1, have / total) : 0;
  const r = 34;
  const c = 2 * Math.PI * r;
  return figure({
    caption: `${caption}: ${have} of ${total} evidence points${label ? ` — ${label}` : ""}`,
    className: "is-compact",
    kids: [
      h(
        "svg",
        { viewBox: "0 0 96 96", class: "msx-ring", role: "img", "aria-label": `${caption}: ${have} of ${total} evidence points.` },
        s("circle", { cx: 48, cy: 48, r, fill: "none", stroke: VIZ.muted, "stroke-width": 10 }),
        s("circle", {
          cx: 48,
          cy: 48,
          r,
          fill: "none",
          stroke: share >= 1 ? VIZ.teal : share >= 0.6 ? VIZ.tealDark : VIZ.amber,
          "stroke-width": 10,
          "stroke-linecap": "round",
          "stroke-dasharray": `${c * share} ${c}`,
          transform: "rotate(-90 48 48)",
        }),
        s("text", { x: 48, y: 44, class: "msx-ring-value", "text-anchor": "middle" }, `${have}`),
        s("text", { x: 48, y: 60, class: "msx-ring-label", "text-anchor": "middle" }, `of ${total}`),
      ),
    ],
  });
}

/** A slim horizontal strip of claim shares, used on the subject cards where space is small. */
export function claimStrip({ claims, ariaLabel }) {
  if (!claims?.length) return null;
  return h(
    "div",
    { class: "msx-strip", role: "img", "aria-label": ariaLabel || claims.map((c) => `${c.label} ${c.share}%`).join(", ") },
    claims.map((c, i) =>
      h(
        "span",
        { class: "msx-strip-part", style: `flex:${c.share};background:${CLAIM_FILLS[i % CLAIM_FILLS.length]}` },
        c.share >= 16 ? h("span", { class: "msx-strip-text" }, `${c.label} ${c.share}%`) : null,
      ),
    ),
  );
}

/** The five WIDA bands as a legend, so a level can always be read as a word as well as a number. */
export const bandLegend = () =>
  h(
    "ul",
    { class: "msx-band-legend" },
    [
      ["Entering", "1.0–1.9"],
      ["Emerging", "2.0–2.9"],
      ["Developing", "3.0–3.9"],
      ["Expanding", "4.0–4.9"],
      ["Bridging / Reaching", "5.0–6.0"],
    ].map(([name, range]) => h("li", {}, h("strong", {}, name), h("span", { class: "msx-hint" }, ` ${range}`))),
  );

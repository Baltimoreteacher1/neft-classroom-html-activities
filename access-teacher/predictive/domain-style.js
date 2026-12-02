// Atlas presentation helpers for the Data Studio: the four-domain identity (colour + icon + word, never colour
// alone) and the evidence-type key (observed / model estimate / forecast / recommendation, each with its own
// visual grammar). Presentation only: no calculation, model or gating lives here.
import { h, s } from "./dom.js";

/** Domain colours, one source for SVG, canvas (ECharts) and CSS: the Atlas `--*-fill` tokens, 4.5:1 on white. */
export const DOMAIN_FILL = Object.freeze({
  Listening: "#0d7a80",
  Reading: "#2b5f9e",
  Speaking: "#c0452a",
  Writing: "#a5670a",
  Overall: "#17324d",
});
/** Text-safe ink on paper, and the soft tint field. */
export const DOMAIN_INK = Object.freeze({
  Listening: "#0a5f66",
  Reading: "#1f4a7d",
  Speaking: "#a63a1d",
  Writing: "#7a5200",
  Overall: "#17324d",
});
/** Distinct marker shapes so a line is identifiable without its colour. */
export const DOMAIN_SYMBOL = Object.freeze({
  Listening: "circle",
  Reading: "rect",
  Speaking: "triangle",
  Writing: "diamond",
});
export const DOMAIN_CLASS = Object.freeze({
  Listening: "d-listening",
  Reading: "d-reading",
  Speaking: "d-speaking",
  Writing: "d-writing",
});

// 24x24 stroke icons: sound arcs, open page, speech bubble, pencil.
const ICON_PATHS = {
  Listening: ["M4 9v6", "M8 6v12", "M12 3v18", "M16 7v10", "M20 10v4"],
  Reading: ["M12 6c-2-1.4-5-2-8-2v14c3 0 6 .6 8 2 2-1.4 5-2 8-2V4c-3 0-6 .6-8 2z", "M12 6v14"],
  Speaking: ["M4 5h16v11H11l-5 4v-4H4z"],
  Writing: ["M4 20l1-4L16 5l3 3L8 19z", "M14 7l3 3", "M4 20h4"],
};

/** A domain icon as inline SVG. Decorative: the adjacent word carries the meaning. */
export function domainIcon(domain, size = 18) {
  const paths = ICON_PATHS[domain];
  if (!paths) return null;
  return s(
    "svg",
    {
      viewBox: "0 0 24 24",
      width: size,
      height: size,
      class: "pi-dicon",
      "aria-hidden": "true",
      focusable: "false",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    },
    paths.map((d) => s("path", { d })),
  );
}

/** Domain chip: icon + word on a soft tint. Used wherever a domain is named as a label. */
export const domainTag = (domain, text = domain) =>
  h(
    "span",
    { class: `pi-dtag ${DOMAIN_CLASS[domain] || ""}`, "data-domain-tag": domain },
    domainIcon(domain, 16),
    text,
  );

/** Diagonal hatch for the forecast swatch, as plain lines clipped to its 28x15 box (a pattern in a closed key would not paint). */
function hatchLines() {
  const [x0, x1, yb, yt] = [8, 36, 16.5, 1.5];
  const out = [];
  for (let a = x0 - 15 + 5; a < x1; a += 5) {
    const sx = Math.max(a, x0);
    const ex = Math.min(a + (yb - yt), x1);
    out.push(s("path", { d: `M${sx} ${yb - (sx - a)}L${ex} ${yb - (ex - a)}`, class: "pi-sw-hatch" }));
  }
  return out;
}

const sw = (...kids) =>
  s(
    "svg",
    {
      viewBox: "0 0 44 18",
      width: 44,
      height: 18,
      class: "pi-key-sw",
      "aria-hidden": "true",
      focusable: "false",
    },
    kids,
  );

/** The four evidence types and the grammar each one is drawn with. Order is fixed so it reads the same everywhere. */
export const EVIDENCE_TYPES = [
  {
    id: "observed",
    label: "Observed",
    how: "Solid navy line, filled points: what a score report says.",
    swatch: () =>
      sw(
        s("line", { x1: 2, y1: 9, x2: 42, y2: 9, class: "pi-sw-observed" }),
        s("circle", { cx: 22, cy: 9, r: 4.5, class: "pi-sw-observed-dot" }),
      ),
  },
  {
    id: "model",
    label: "Model estimate",
    how: "Dashed teal line, open ring: a validated model's expected value.",
    swatch: () =>
      sw(
        s("line", { x1: 2, y1: 9, x2: 42, y2: 9, class: "pi-sw-model" }),
        s("circle", { cx: 22, cy: 9, r: 4.5, class: "pi-sw-model-dot" }),
      ),
  },
  {
    id: "forecast",
    label: "Forecast range",
    how: "Hatched amber band: where the model says a result may land. A range, not a promise.",
    swatch: () =>
      sw(
        s("rect", { x: 8, y: 1.5, width: 28, height: 15, rx: 2, class: "pi-sw-forecast" }),
        hatchLines(),
      ),
  },
  {
    id: "recommendation",
    label: "Recommendation",
    how: "Outlined arrow tag: a suggested next step to accept, edit or set aside. Not data.",
    swatch: () =>
      sw(
        s("rect", { x: 4, y: 2, width: 36, height: 14, rx: 3, class: "pi-sw-rec" }),
        s("path", { d: "M14 9h14m-4-4 4 4-4 4", class: "pi-sw-rec-arrow" }),
      ),
  },
];

/**
 * Evidence-type key. `compact` drops the explanations (used under each chart). `collapsible` is the workspace-level
 * key: the four swatches and names are always visible in the summary row, and the disclosure adds how each is drawn.
 */
export function evidenceKey({ compact = false, collapsible = false } = {}) {
  const list = (withHow) =>
    h(
      "ul",
      { class: "pi-evkey-list" },
      EVIDENCE_TYPES.map((t) =>
        h(
          "li",
          { class: `pi-evkey-item is-${t.id}`, "data-evidence": t.id },
          t.swatch(),
          h("span", { class: "pi-evkey-text" }, h("strong", {}, t.label), withHow ? h("span", {}, t.how) : null),
        ),
      ),
    );
  if (!collapsible)
    return h(
      "div",
      { class: `pi-evkey${compact ? " is-compact" : ""}`, role: "group", "aria-label": "Evidence key: how each kind of evidence is drawn" },
      compact ? h("span", { class: "pi-evkey-title" }, "Evidence key") : null,
      list(!compact),
    );
  return h(
    "details",
    { class: "pi-evkey-wrap no-print", "aria-label": "Evidence key" },
    h(
      "summary",
      {},
      h("span", { class: "pi-evkey-title" }, "Evidence key"),
      h("span", { class: "pi-evkey is-compact is-inline" }, list(false)),
      h("span", { class: "pi-evkey-more" }, "How each is drawn"),
    ),
    h("div", { class: "pi-evkey", role: "group", "aria-label": "How each kind of evidence is drawn" }, list(true)),
  );
}

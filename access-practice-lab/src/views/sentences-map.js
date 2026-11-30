// Sentence Lab connector map: a small picture of how a joining word links two clauses (because, so, but, although,
// if...then, unless, after, for example), with the logic relation labelled and a text equivalent under it. The arrow
// draws itself once; prefers-reduced-motion (sentences-lab.css) turns that off. Used by /sentences/connectors and as
// the "Show me" hint of the repair and compare tasks. The examples are fixed, so a hint never shows an item's answer.
import { html, icon } from "../util.js";

const bi = (en, es) => ({ en, es });
/** x = the clause the joining word introduces, y = the other clause. arrow: x>y, y>x, both (contrast) or plus. */
export const MAP = {
  because: {
    rel: bi("reason → result", "razón → resultado"),
    x: bi("reason", "razón"),
    y: bi("result", "resultado"),
    arrow: "x>y",
    ex: ["The bus was late", "the road was icy"],
    s: "The bus was late because the road was icy.",
    order: "yx",
    text: bi(
      "Because introduces the reason. The other clause is the result that the reason explains.",
      "Because introduce la razón. La otra cláusula es el resultado que la razón explica.",
    ),
  },
  so: {
    rel: bi("cause → result", "causa → resultado"),
    x: bi("result", "resultado"),
    y: bi("cause", "causa"),
    arrow: "y>x",
    ex: ["The road was icy", "the bus was late"],
    s: "The road was icy, so the bus was late.",
    order: "yx",
    text: bi(
      "So introduces the result. The clause before it is the cause.",
      "So introduce el resultado. La cláusula de antes es la causa.",
    ),
  },
  but: {
    rel: bi("contrast", "contraste"),
    x: bi("contrasting idea", "idea que contrasta"),
    y: bi("first idea", "primera idea"),
    arrow: "both",
    ex: ["The test was long", "it was not hard"],
    s: "The test was long, but it was not hard.",
    order: "yx",
    text: bi(
      "But joins two ideas that pull in different directions. Both clauses are complete.",
      "But une dos ideas que van en direcciones distintas. Las dos cláusulas están completas.",
    ),
  },
  although: {
    rel: bi("unexpected contrast", "contraste inesperado"),
    x: bi("fact you might expect to stop it", "hecho que podría impedirlo"),
    y: bi("what happens anyway", "lo que pasa de todos modos"),
    arrow: "both",
    ex: ["it was raining", "the game went on"],
    s: "Although it was raining, the game went on.",
    order: "xy",
    text: bi(
      "Although introduces a fact that makes the main idea surprising. The main idea happens anyway.",
      "Although introduce un hecho que hace sorprendente la idea principal. La idea principal pasa de todos modos.",
    ),
  },
  if: {
    rel: bi("condition → result", "condición → resultado"),
    x: bi("condition", "condición"),
    y: bi("result", "resultado"),
    arrow: "x>y",
    ex: ["you heat ice", "it melts"],
    s: "If you heat ice, then it melts.",
    order: "xy",
    text: bi(
      "If introduces a condition. When the condition is true, then the result follows.",
      "If introduce una condición. Cuando la condición es verdad, entonces sigue el resultado.",
    ),
  },
  unless: {
    rel: bi("condition that must not happen → result", "condición que no debe pasar → resultado"),
    x: bi("condition", "condición"),
    y: bi("result", "resultado"),
    arrow: "x>y",
    ex: ["The seeds will not grow", "they get water"],
    s: "The seeds will not grow unless they get water.",
    order: "yx",
    text: bi(
      "Unless means if not. The result happens only when the unless part does not stop it.",
      "Unless significa si no. El resultado pasa solo cuando la parte con unless no lo impide.",
    ),
  },
  after: {
    rel: bi("first event → next event", "primer suceso → siguiente suceso"),
    x: bi("happens first", "pasa primero"),
    y: bi("happens next", "pasa después"),
    arrow: "x>y",
    ex: ["the bell rang", "we lined up"],
    s: "After the bell rang, we lined up.",
    order: "xy",
    text: bi(
      "After introduces the event that happens first. The other clause happens next.",
      "After introduce el suceso que pasa primero. La otra cláusula pasa después.",
    ),
  },
  "for example": {
    rel: bi("idea → example", "idea → ejemplo"),
    x: bi("example", "ejemplo"),
    y: bi("main idea", "idea principal"),
    arrow: "y>x",
    ex: ["Some animals hibernate", "bears sleep all winter"],
    s: "Some animals hibernate; for example, bears sleep all winter.",
    order: "yx",
    text: bi(
      "For example introduces a case that shows the idea before it. It follows a period or a semicolon.",
      "For example introduce un caso que muestra la idea de antes. Va después de un punto o de un punto y coma.",
    ),
  },
};
export const MAP_WORDS = Object.keys(MAP);
/** Which maps help with an item relation (see craft-sentence-repair.js connectorFits). */
export const MAPS_FOR = {
  cause: ["because", "so"],
  contrast: ["but", "although"],
  cond: ["if"],
  negcond: ["unless"],
  time: ["after"],
  example: ["for example"],
  add: ["but", "so"],
};

function arrowSVG(kind, id) {
  const line = (d) =>
    html`<path class="cs-map-flow" d="${d}" pathLength="100" marker-end="url(#${id})" />`;
  return html`<svg
    class="cs-map-arrow"
    viewBox="0 0 120 48"
    width="120"
    height="48"
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <marker
        id="${id}"
        viewBox="0 0 10 10"
        refX="8"
        refY="5"
        markerWidth="7"
        markerHeight="7"
        orient="auto-start-reverse"
      >
        <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
      </marker>
    </defs>
    ${
      kind === "plus"
        ? html`<path d="M60 10 V38 M46 24 H74" stroke="currentColor" stroke-width="4" />`
        : kind === "both"
          ? html`${line("M54 16 H8")}${line("M66 32 H112")}`
          : kind === "x>y"
            ? line("M8 24 H110")
            : line("M112 24 H10")
    }
  </svg>`;
}

const box = (I, label, text, cls) =>
  html`<div class="cs-map-box ${cls}">
    <span class="cs-map-label">${I.TO(label)}</span><span lang="en">${text}</span>
  </div>`;

/** The map for one joining word. The boxes follow the sentence order; the arrow shows the logic. */
export function connectorMapHTML(I, word) {
  const m = MAP[word];
  if (!m) return "";
  const [first, second] = m.ex;
  const xFirst = m.order === "xy";
  const xText = xFirst ? first : second;
  const yText = xFirst ? second : first;
  // The arrow is drawn left to right in sentence order, so flip it when the x clause comes second.
  const arrow =
    m.arrow === "both" || m.arrow === "plus"
      ? m.arrow
      : (m.arrow === "x>y") === xFirst
        ? "x>y"
        : "y>x";
  return html`<figure
    class="cs-map"
    aria-label="${I.S(`Connector map: ${word}`, `Mapa de conectores: ${word}`)}"
  >
    <div class="cs-map-row">
      ${xFirst ? box(I, m.x, xText, "is-x") : box(I, m.y, yText, "is-y")}
      <div class="cs-map-link">
        <strong class="cs-map-word" lang="en">${word === "if" ? "if … then" : word}</strong>
        ${arrowSVG(arrow, `cs-map-tip-${word.replace(/\W+/g, "-")}`)}
        <small>${I.TO(m.rel)}</small>
      </div>
      ${xFirst ? box(I, m.y, yText, "is-y") : box(I, m.x, xText, "is-x")}
    </div>
    <p class="cs-map-ex" lang="en">${icon("writing")} ${m.s}</p>
    <figcaption>${I.TO(m.text)}</figcaption>
  </figure>`;
}

/** Buttons to switch the map (keyboard: Tab, then Enter or Space). */
export const mapPickerHTML = (I, words, current) =>
  html`<div
    class="cs-map-pick"
    role="group"
    aria-label="${I.S("Joining words", "Palabras que unen")}"
  >
    ${words.map(
      (w) =>
        html`<button
          type="button"
          class="cat-chip"
          data-rv-map="${w}"
          aria-pressed="${w === current}"
          lang="en"
        >
          ${w === "if" ? "if … then" : w}
        </button>`,
    )}
  </div>`;

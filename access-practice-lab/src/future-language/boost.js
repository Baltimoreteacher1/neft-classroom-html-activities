// Future Language Lab: two optional, one-tap helpers around a mission answer.
//
//   Sure-meter   Before testing, the student taps how sure they feel (Not sure / Kind of / Sure). After the test the
//                lab compares that feeling with the result and says so kindly. It teaches self-checking and never
//                changes a score.
//   Stretch it   After a test, one-tap connector chips (because, so, first...) add the word to the end of the answer
//                and put the cursor there, so the student finishes the idea. Vocabulary not yet used is named, never
//                filled in for them.
//
// Pure functions first (Node tests import them), then markup builders. Persisted draft key: `confidence`.

import { html, icon } from "../util.js";
import { CONNECTORS, tileRole } from "./power-tools.js";

export const CONFIDENCE = Object.freeze([
  { id: 1, en: "Not sure yet", es: "Aún no estoy seguro", face: "🤔" },
  { id: 2, en: "Kind of sure", es: "Más o menos seguro", face: "🙂" },
  { id: 3, en: "Very sure", es: "Muy seguro", face: "😄" },
]);

/** What the result says about the answer on the same 0..3 scale (0 = nothing written yet). */
export function resultLevel(evalRes) {
  if (!evalRes || evalRes.status === "empty") return 0;
  if (evalRes.status === "strong") return 3;
  if (evalRes.status === "needs-content-repair") return 1;
  return 2;
}

/** "match" when the feeling and the result agree, "over" when more sure than the result, "under" when less sure. */
export function calibrate(confidence, evalRes) {
  const c = Number(confidence);
  if (![1, 2, 3].includes(c) || !evalRes || evalRes.status === "empty") return null;
  const diff = c - resultLevel(evalRes);
  return diff === 0 ? "match" : diff > 0 ? "over" : "under";
}

const CALIBRATION_TEXT = {
  match: [
    "Your feeling matched the result. You can tell how well your answer works.",
    "Tu sensación coincidió con el resultado. Sabes qué tan bien funciona tu respuesta.",
  ],
  over: [
    "The result was lower than you expected. That is useful: read the feedback, then change one thing.",
    "El resultado fue menor de lo que esperabas. Eso es útil: lee los comentarios y cambia una cosa.",
  ],
  under: [
    "The result was better than you expected. Your answer is stronger than you thought.",
    "El resultado fue mejor de lo que esperabas. Tu respuesta es más fuerte de lo que pensabas.",
  ],
};

const STRETCH_BY_USE = {
  Inform: ["for example", "also", "and"],
  Explain: ["because", "so", "for example"],
  Argue: ["because", "for example", "but"],
  Narrate: ["first", "then", "finally"],
};
const GLOSS = {
  because: "porque",
  so: "entonces",
  "for example": "por ejemplo",
  also: "también",
  and: "y",
  but: "pero",
  first: "primero",
  then: "luego",
  finally: "por fin",
};

const words = (text) =>
  String(text || "")
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .split(/[^a-z0-9']+/)
    .filter(Boolean);

/** True when the text already holds a linking word, so the stretch chips are not needed. */
export function hasConnector(text) {
  const spaced = ` ${words(text).join(" ")} `;
  return CONNECTORS.some((c) => spaced.includes(` ${c} `));
}

/** Connector chips to offer for this answer: none for an empty answer or one that already links ideas. */
export function stretchOptions(mission, text) {
  const trimmed = String(text || "").trim();
  if (!trimmed || words(trimmed).length < 3 || hasConnector(trimmed)) return [];
  return (STRETCH_BY_USE[mission.keyLanguageUse] || STRETCH_BY_USE.Explain).filter(
    (c) => tileRole(c) === "connector" || c === "for example",
  );
}

/** Vocabulary words from the mission that the answer has not used yet (at most `limit`). */
export function unusedVocab(mission, text, limit = 2) {
  const spaced = ` ${words(text).join(" ")} `;
  return (mission.vocabulary || [])
    .filter(
      (v) =>
        ![v.word, ...(v.aliases || [])].some((w) =>
          spaced.includes(` ${String(w).toLowerCase()} `),
        ),
    )
    .slice(0, limit);
}

/** The answer with the connector added at the end: a closing period becomes a comma-free space so the idea continues. */
export function appendConnector(text, connector) {
  const base = String(text || "")
    .trim()
    .replace(/[.!?]+$/, "");
  return base ? `${base} ${connector} ` : "";
}

export function gloss(connector) {
  return GLOSS[connector] || "";
}

export function confidenceHTML(I, value) {
  return html`<div
    class="fl-sure"
    role="group"
    aria-label="${I.S("How sure are you about your answer?", "¿Qué tan seguro estás de tu respuesta?")}"
  >
    <span class="fl-sure-label">${I.T("How sure are you?", "¿Qué tan seguro estás?")}</span>
    ${CONFIDENCE.map(
      (c) =>
        html`<button
          type="button"
          class="fl-sure-btn${value === c.id ? " is-on" : ""}"
          data-fl-sure="${c.id}"
          aria-pressed="${value === c.id ? "true" : "false"}"
        >
          <span aria-hidden="true">${c.face}</span> ${I.T(c.en, c.es)}
        </button>`,
    )}
  </div>`;
}

export function calibrationHTML(I, confidence, evalRes) {
  const kind = calibrate(confidence, evalRes);
  if (!kind) return "";
  return html`<p class="fl-calibration fl-calibration--${kind}" role="status">
    ${icon("growth")} ${I.T(...CALIBRATION_TEXT[kind])}
  </p>`;
}

export function stretchHTML(I, mission, text) {
  const options = stretchOptions(mission, text);
  if (!options.length) return "";
  const missing = unusedVocab(mission, text);
  return html`<div class="fl-stretch">
    <p class="fl-stretch-title">
      <strong>${I.T("Stretch it: make your idea longer", "Alarga tu idea")}</strong>
    </p>
    <p class="fl-stretch-help">
      ${I.T("Tap a word. It joins the end of your answer. Then finish the idea.", "Toca una palabra. Se une al final de tu respuesta. Luego termina la idea.")}
    </p>
    <div
      class="fl-stretch-chips"
      role="group"
      aria-label="${I.S("Words that connect ideas", "Palabras que conectan ideas")}"
    >
      ${options.map((c) => html`<button type="button" class="fl-tile fl-tile--connector" data-fl-stretch="${c}"><span lang="en">${c}</span>${I.mode === "en" ? "" : html` <small lang="es">${gloss(c)}</small>`}</button>`)}
    </div>
    ${
      missing.length
        ? html`<p class="fl-stretch-vocab">
            ${I.T("Can you use", "¿Puedes usar")}
            ${missing.map((v, i) => html`${i ? " / " : ""}<strong lang="en">${v.word}</strong>`)}?
          </p>`
        : ""
    }
  </div>`;
}

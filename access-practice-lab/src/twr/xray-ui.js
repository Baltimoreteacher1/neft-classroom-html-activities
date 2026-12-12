// TWR Sentence X-Ray, drawn: a sentence as colored, labeled parts (xray.js decides the parts). Used by the Learn step
// (the model, behind an "X-ray it" button so learners predict first), by practice feedback (the sentence the learner
// just built), by the writing mirror and Sentence Card (the learner's own words), and by the hub's X-ray Lab.
// Every label is real text beside its part, so the X-ray reads the same with a screen reader, in print and in
// forced colors. Color is never the only signal.
import { html, icon } from "../util.js";
import { mirrorParts } from "./write-tools.js";
import { ROLES, xray } from "./xray.js";
import { XRAY_MARKS } from "./xray-marks.js";

/** The X-ray of a set's model sentence: authored marks when the set has them, else the notice and the rules. */
export const modelXray = (slug, set) =>
  xray(slug, set.learn.model, set.learn.notice, XRAY_MARKS[set.id] || null);

const tag = (I, role) => I.S(ROLES[role][0], ROLES[role][1]);

/** One text run, with the set's checklist words marked when `write` is given (the writing mirror). */
const run = (text, write) =>
  write
    ? mirrorParts(write, text).map((p) =>
        p.hit ? html`<mark class="twr-hit">${p.text}</mark>` : p.text,
      )
    : text;

/** The parts as inline markup. `write` marks checklist words inside them (the mirror). */
export function partsHTML(I, x, write = null) {
  return x.parts.map((p) => {
    if (p.sentence)
      return html`<span class="xr-sent xr-${p.role}"
        ><span class="xr-sent-tag">${p.text.trim().replace(/:$/, "") || tag(I, p.role)}</span
        ><span class="visually-hidden">: </span></span
      > `;
    if (!p.role || !p.text.trim()) return run(p.text, write);
    // Keep the spaces outside the colored part so the underline hugs the words.
    const lead = p.text.match(/^\s*/)[0];
    const tail = p.text.match(/\s*$/)[0];
    const core = p.text.trim();
    return html`${lead}<span class="xr xr-${p.role}"
        ><span class="xr-tag">${tag(I, p.role)}</span><span class="visually-hidden">: </span
        ><span class="xr-text">${run(core, write)}</span></span
      >${tail}`;
  });
}

/** A key to the colors in this X-ray, in the order the parts appear. */
export function legendHTML(I, x, label) {
  return html`<ul
    class="twr-xray-legend"
    aria-label="${label || I.S("Parts of this sentence", "Partes de esta oración")}"
  >
    ${x.roles.map((r) => html`<li class="xr-key-item xr-${r}"><span class="xr-swatch" aria-hidden="true"></span>${tag(I, r)}</li>`)}
  </ul>`;
}

/** The Learn step's model sentence with its X-ray switch. `on` comes from the player (kept across re-renders). */
export function modelHTML(I, slug, set, on, hear) {
  const x = modelXray(slug, set);
  const L = set.learn;
  if (!x)
    return html`<p lang="en">${L.model}</p>
      ${hear}`;
  // Off, the model reads as plain text, so learners predict the parts before the X-ray shows them.
  return html`<p lang="en" class="twr-xray-line ${on ? "is-on" : ""}">
    ${on ? partsHTML(I, x) : L.model}
  </p>
    ${hear}
    <div class="twr-xray-bar">
      <button
        type="button"
        class="btn small twr-xray-btn"
        data-prep-act="xray"
        aria-pressed="${on ? "true" : "false"}"
      >
        ${icon("sparkle")}
        ${on ? I.T("Hide the X-ray", "Ocultar la radiografía") : I.T("X-ray the sentence", "Radiografía de la oración")}
      </button>
      <span class="twr-xray-cue"
        >${on ? I.T("Each color is one part of the move.", "Cada color es una parte de la estrategia.") : I.T("Predict the parts first, then X-ray it.", "Primero predice las partes y luego haz la radiografía.")}</span
      >
    </div>
    ${on ? legendHTML(I, x) : ""}`;
}

/** A sentence the learner built or wrote, X-rayed, with its legend. Empty when the rules find no parts. */
export function builtXrayHTML(I, slug, text, title) {
  const x = xray(slug, text);
  if (!x) return "";
  return html`<figure class="twr-xray-built">
    <figcaption>${icon("sparkle")} ${title}</figcaption>
    <p lang="en" class="twr-xray-line is-on">${partsHTML(I, x)}</p>
    ${legendHTML(I, x)}
  </figure>`;
}

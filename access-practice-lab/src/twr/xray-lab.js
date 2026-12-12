// TWR hub: the Sentence X-Ray Lab. A learner types any sentence (or taps an example) and sees its parts: joining
// words and the reason, surprise, result or time they bring, appositives, and opening signal words. Free play with
// the same X-ray the sets use (xray.js "auto"). Nothing is graded, saved or sent: the box lives in the page only.
import { html, icon, toHtml } from "../util.js";
import { xray } from "./xray.js";
import { legendHTML, partsHTML } from "./xray-ui.js";

/** Original example sentences per grade band, one for each kind of part the lab can show. */
export const LAB_TRIES = {
  "2-3": [
    "Owls hunt at night because they can see well in the dark.",
    "The bridge was strong, but the storm was stronger.",
    "Mount Everest, the tallest mountain on Earth, is in Asia.",
    "First, we mix the paint. Next, we paint the sky.",
  ],
  "3-5": [
    "Owls hunt at night because they can see well in the dark.",
    "The bridge was strong, but the storm was stronger.",
    "Mount Everest, the tallest mountain on Earth, is in Asia.",
    "However, the seeds did not sprout because the soil was too dry.",
  ],
  "6-8": [
    "Although the river looked calm, a strong current pulled at the boat.",
    "The city built a seawall, so the harbor stayed dry during the storm.",
    "Ada Lovelace, an English mathematician, wrote about a machine that could follow steps.",
    "As a result, the colonists refused to buy British tea.",
  ],
};
export const labBands = Object.keys(LAB_TRIES);

/** What the X-ray shows for one sentence, or a coaching line when it finds no parts yet. */
export function labOutHTML(I, text) {
  const t = String(text || "").trim();
  if (!t)
    return html`<p class="twr-lab-empty">
      ${I.T("Your X-ray appears here.", "Tu radiografía aparece aquí.")}
    </p>`;
  const x = xray("auto", t);
  if (!x)
    return html`<p class="twr-lab-empty">
      ${icon("bulb")}
      ${I.T("No parts to show yet. Add a joining word such as because, but, so or when, a signal word such as First or However, or a describing phrase between two commas.", "Todavía no hay partes. Agrega una palabra de unión como because, but, so o when, una palabra señal como First o However, o una frase descriptiva entre dos comas.")}
    </p>`;
  return html`<p class="twr-xray-line is-on twr-lab-line" lang="en">${partsHTML(I, x)}</p>
    ${legendHTML(I, x)}`;
}

export function labHTML(I, band) {
  const tries = LAB_TRIES[band];
  if (!tries) return "";
  return html`<section class="twr-lab" aria-labelledby="twrLabH">
    <div class="twr-lab-head">
      <p class="twr-eyebrow">
        ${icon("sparkle")} ${I.T("Try it with any sentence", "Pruébalo con cualquier oración")}
      </p>
      <h2 id="twrLabH">${I.T("Sentence X-Ray Lab", "Laboratorio de radiografía de oraciones")}</h2>
      <p>
        ${I.T("Type a sentence from your reading or your own writing. The X-ray shows how it is built.", "Escribe una oración de tu lectura o de tu escritura. La radiografía muestra cómo está construida.")}
      </p>
    </div>
    <label class="twr-lab-label" for="twrLabIn">${I.T("Your sentence", "Tu oración")}</label>
    <textarea
      id="twrLabIn"
      class="prep-textarea twr-lab-in"
      rows="2"
      lang="en"
      data-twr-lab
      maxlength="400"
      placeholder="${I.S("Type or paste a sentence…", "Escribe o pega una oración…")}"
    ></textarea>
    <div
      class="twr-lab-tries"
      role="group"
      aria-label="${I.S("Example sentences", "Oraciones de ejemplo")}"
    >
      <span class="twr-bank-label">${I.T("Or try one:", "O prueba una:")}</span>
      ${tries.map((t, i) => html`<button type="button" class="twr-chip" data-twr-lab-try="${i}" lang="en">${t.split(" ").slice(0, 4).join(" ")}…</button>`)}
    </div>
    <div class="twr-lab-out" data-twr-lab-out>${labOutHTML(I, "")}</div>
  </section>`;
}

/** Hub events: typing in the lab, or tapping an example. Returns true when the event was the lab's. */
export function onLabInput(e, I) {
  if (!e.target.matches?.("[data-twr-lab]")) return false;
  const out = document.querySelector("[data-twr-lab-out]");
  if (out) out.innerHTML = toHtml(labOutHTML(I, e.target.value));
  return true;
}

export function onLabClick(e, I, band) {
  const btn = e.target.closest?.("[data-twr-lab-try]");
  if (!btn) return false;
  const text = LAB_TRIES[band]?.[Number(btn.dataset.twrLabTry)];
  const box = document.getElementById("twrLabIn");
  if (!text || !box) return true;
  box.value = text;
  onLabInput({ target: box }, I);
  box.focus();
  return true;
}

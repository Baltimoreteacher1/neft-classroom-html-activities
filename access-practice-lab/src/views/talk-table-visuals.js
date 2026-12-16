// Talk Table visuals and learning tools (markup only; rules live in src/lang/talk-tools.js).
// Scene: a family table with a speech bubble and a small picture for the kind of talk. Decorative, so hidden from
// screen readers. Talk path, sentence builder and week strip are real controls with text names in both languages.
import {
  TALK_PATH,
  WEEKDAYS,
  spokenSentence,
  starterParts,
  weekStrip,
} from "../lang/talk-tools.js";
import { html, icon, raw } from "../util.js";

// One small picture per Key Language Use, drawn in currentColor so it follows the card tone.
const MOTIF = {
  Narrate:
    '<g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><circle cx="150" cy="46" r="9"/><circle cx="176" cy="46" r="9"/><circle cx="202" cy="46" r="9"/><path d="M159 46h8M185 46h8"/></g><g fill="currentColor" font-size="10" font-weight="800" text-anchor="middle"><text x="150" y="50">1</text><text x="176" y="50">2</text><text x="202" y="50">3</text></g>',
  Inform:
    '<g fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"><path d="M150 36h24v32h-24zM174 36h24v32h-24z"/><path d="M158 46h10M158 54h10M182 46h10M182 54h10" stroke-linecap="round"/></g>',
  Explain:
    '<g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M174 34a16 16 0 0 1 9 29v7h-18v-7a16 16 0 0 1 9-29z"/><path d="M168 78h12M195 50h14M202 43l7 7-7 7"/></g>',
  Argue:
    '<g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M176 34v44M158 78h36M156 46h40"/><path d="M156 46l-9 16h18zM196 46l-9 16h18z"/></g>',
};

/** The scene above the card. `kind` is a Key Language Use name. */
export function sceneHTML(kind) {
  return html`<svg class="tt-scene" viewBox="0 0 240 120" aria-hidden="true" focusable="false">
    <ellipse cx="120" cy="104" rx="104" ry="10" fill="currentColor" opacity=".14" />
    <rect x="34" y="82" width="172" height="12" rx="6" fill="currentColor" opacity=".35" />
    <rect x="52" y="94" width="8" height="18" rx="3" fill="currentColor" opacity=".35" />
    <rect x="180" y="94" width="8" height="18" rx="3" fill="currentColor" opacity=".35" />
    <circle cx="62" cy="62" r="16" fill="currentColor" opacity=".9" />
    <path d="M40 84a22 22 0 0 1 44 0z" fill="currentColor" opacity=".9" />
    <circle cx="124" cy="68" r="12" fill="currentColor" opacity=".55" />
    <path d="M107 84a17 17 0 0 1 34 0z" fill="currentColor" opacity=".55" />
    <path
      d="M38 14h72a8 8 0 0 1 8 8v22a8 8 0 0 1-8 8H78l-12 10v-10H38a8 8 0 0 1-8-8V22a8 8 0 0 1 8-8z"
      fill="var(--surface)"
      stroke="currentColor"
      stroke-width="3"
    />
    <circle cx="52" cy="33" r="3.5" fill="currentColor" />
    <circle cx="70" cy="33" r="3.5" fill="currentColor" />
    <circle cx="88" cy="33" r="3.5" fill="currentColor" />
    <g>${raw(MOTIF[kind] ?? MOTIF.Inform)}</g>
  </svg>`;
}

/** Four plain steps; each can be ticked off as the family goes. `done` is a Set of step ids. */
export function pathHTML(I, done) {
  return html`<ol
    class="tt-path"
    aria-label="${I.S("Four steps for this card", "Cuatro pasos para esta tarjeta")}"
  >
    ${TALK_PATH.map((s, i) => {
      const on = done.has(s.id);
      return html`<li class="tt-step${on ? " is-done" : ""}">
        <button type="button" data-tt-step="${s.id}" aria-pressed="${on ? "true" : "false"}">
          <span class="tt-step-n" aria-hidden="true">${on ? icon("check") : i + 1}</span>
          <span class="tt-step-txt">${I.T(s.en, s.es)}</span>
        </button>
      </li>`;
    })}
  </ol>`;
}

/** Sentence builder: tap a useful word to fill the next blank, tap a filled blank to clear it, then hear it. */
export function builderHTML(I, card, fill) {
  const parts = starterParts(card.starter[0]);
  const sentence = spokenSentence(card.starter[0], fill);
  return html`<div class="tt-builder">
    <p class="cb-label">${I.T("Build your answer", "Arma tu respuesta")}</p>
    <p class="tt-build-line" lang="en">
      ${parts.map(
        (p, i) =>
          html`${p}${
            i < fill.length
              ? html`<button
                  type="button"
                  class="tt-slot${fill[i] ? " is-filled" : ""}"
                  data-tt-slot="${i}"
                  aria-label="${fill[i] ? I.S(`${fill[i]}. Tap to remove.`, `${fill[i]}. Toca para quitar.`) : I.S(`Blank ${i + 1}. Tap a word below.`, `Espacio ${i + 1}. Toca una palabra abajo.`)}"
                >
                  ${fill[i] || "     "}
                </button>`
              : ""
          }`,
      )}
    </p>
    <ul
      class="tt-chips"
      aria-label="${I.S("Tap a word to fill a blank", "Toca una palabra para llenar un espacio")}"
    >
      ${card.words.map((w) => {
        const used = fill.includes(w.en);
        return html`<li>
          <button
            type="button"
            class="tt-chip"
            data-tt-word="${w.en}"
            aria-pressed="${used ? "true" : "false"}"
            ${used ? "disabled" : ""}
          >
            <span lang="en">${w.en}</span> <span class="fine" lang="es">${w.es}</span>
          </button>
          <button
            type="button"
            class="tt-hear"
            data-say="${w.en}"
            aria-label="${I.S(`Hear ${w.en}`, `Escuchar ${w.en}`)}"
          >
            ${icon("volume")}
          </button>
        </li>`;
      })}
    </ul>
    <div class="row-actions">
      ${
        sentence
          ? html`<button type="button" class="btn small btn-primary" data-say="${sentence}">
              ${icon("volume")} ${I.T("Hear my sentence", "Escuchar mi oración")}
            </button>`
          : html`<p class="fine" role="status">
              ${I.T("Fill every blank. Or say your own words out loud.", "Llena todos los espacios. O di tus propias palabras en voz alta.")}
            </p>`
      }
      ${fill.some(Boolean) ? html`<button type="button" class="btn small ghost" data-tt-clear>${I.T("Start over", "Empezar de nuevo")}</button>` : ""}
    </div>
  </div>`;
}

/** The last seven days as dots. Not a streak: a missed day is just an empty dot. */
export function weekHTML(I, talked, today) {
  return html`<ol
    class="tt-week"
    aria-label="${I.S("Days you talked this week", "Días que conversaron esta semana")}"
  >
    ${weekStrip(talked, today).map(
      (d) =>
        html`<li class="tt-day${d.talked ? " is-on" : ""}${d.today ? " is-today" : ""}">
          <span class="tt-dot" aria-hidden="true">${d.talked ? icon("check") : ""}</span>
          <span class="fine">${I.T(WEEKDAYS.en[d.weekday], WEEKDAYS.es[d.weekday])}</span>
          <span class="sr-only"
            >${d.talked ? I.S("talked", "conversaron") : I.S("no talk", "sin conversación")}${d.today ? I.S(", today", ", hoy") : ""}</span
          >
        </li>`,
    )}
  </ol>`;
}

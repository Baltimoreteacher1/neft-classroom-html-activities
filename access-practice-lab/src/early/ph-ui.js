// Shared parts of the phonics activities (Sound Builder, Word-Builder, Sound Swap): letter blocks, sound boxes,
// the picture frame and the illustrated garden. Markup only; each activity keeps its own game logic.
// Colour carries one phonics convention: vowels are warm, consonants are cool, letter teams (sh, ch, th...) are gold.
import { html, icon, raw } from "../util.js";

const VOWEL = /^[aeiou]+$/;

/** "vowel" (a, e, ai, oa, ee...), "team" (consonant teams: sh, ch, th, ck, wh, ng...) or "cons". */
export const kindOf = (g) => (VOWEL.test(g) ? "vowel" : g.length > 1 ? "team" : "cons");

/** One letter block. `attrs` is raw markup such as `data-ph-tile="w0"`; the visible text is only the sound's spelling. */
export function blockHTML(g, { attrs = "", cls = "", tag = "button", disabled = false } = {}) {
  const kind = kindOf(g);
  const type = tag === "button" ? ' type="button"' : "";
  return raw(
    `<${tag}${type} class="ph-block is-${kind} ${cls}" ${attrs}${disabled ? " disabled" : ""}>${g}</${tag}>`,
  );
}

/** The legend under a tray: what the three block colours mean. */
export const legendHTML = (I) =>
  html`<ul class="ph-legend" aria-label="${I.S("Block colors", "Colores de las fichas")}">
    <li class="is-vowel">${I.T("Vowel sounds", "Vocales")}</li>
    <li class="is-cons">${I.T("Consonant sounds", "Consonantes")}</li>
    <li class="is-team">${I.T("Letter teams", "Grupos de letras")}</li>
  </ul>`;

/** The round speaker button used wherever a child hears a word or a sound. */
export const speakerHTML = (label, attrs = "", cls = "") =>
  html`<button type="button" class="ph-speaker ${cls}" ${raw(attrs)} aria-label="${label}">
    ${icon("volume")}
  </button>`;

/**
 * The picture frame. Pictures are emoji; the frame sizes them so no glyph is clipped, and a word with no picture
 * gets its letters, so a card is never empty.
 */
export const pictureHTML = (pic, word, { reveal = false } = {}) =>
  html`<div class="ph-pic ${reveal ? "is-reveal" : ""}" aria-hidden="true">
    <span class="ph-pic-art">${pic || word}</span>
  </div>`;

const PLANT = {
  0: `<ellipse cx="32" cy="50" rx="9" ry="3.2" fill="#8a5a36"/><ellipse cx="32" cy="48.6" rx="2.6" ry="1.8" fill="#d9b26a"/>`,
  1: `<path d="M32 50V34" stroke="#167a55" stroke-width="3" stroke-linecap="round"/><path d="M32 40c-9 0-12-6-12-10 8 0 12 3 12 10z" fill="#2ba56f"/><path d="M32 36c8 0 12-5 12-9-8 0-12 3-12 9z" fill="#1d9a6c"/>`,
  2: `<path d="M32 50V26" stroke="#167a55" stroke-width="3" stroke-linecap="round"/><path d="M32 42c-9 0-12-5-12-9 8 0 12 3 12 9z" fill="#2ba56f"/><path d="M32 38c8 0 12-5 12-9-8 0-12 3-12 9z" fill="#1d9a6c"/><g fill="#f2765a"><circle cx="32" cy="14" r="5.4"/><circle cx="40" cy="20" r="5.4"/><circle cx="24" cy="20" r="5.4"/><circle cx="36" cy="27" r="5.4" opacity="0"/></g><circle cx="32" cy="21" r="5.6" fill="#f2c15b"/>`,
};

/** One potted plant at stage 0 (seed), 1 (sprout) or 2 (bloom). */
export const plantSVG = (stage) =>
  raw(
    `<svg class="ph-plant" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><path d="M18 50h28l-3 12H21z" fill="#c9824e"/><rect x="16" y="47" width="32" height="5" rx="2.5" fill="#b86f3d"/>${PLANT[stage]}</svg>`,
  );

/**
 * The garden: one pot per word. `items` is [{ key, label, done, latest }]. A grown pot blooms and names its word.
 * The label is read by screen readers; the picture is decoration.
 */
export function gardenHTML(items, I, { title } = {}) {
  const done = items.filter((x) => x.done).length;
  return html`<section class="ph-garden" aria-label="${title || I.S("Garden", "Huerto")}">
    <p class="ph-garden-count">
      <strong>${done}</strong>
      ${I.T(`of ${items.length} plants grown`, `de ${items.length} plantas crecidas`)}
    </p>
    <ol class="ph-garden-row">
      ${items.map(
        (x) =>
          html`<li class="${x.done ? "is-grown" : ""} ${x.latest ? "is-latest" : ""}">
            ${plantSVG(x.done ? 2 : 0)}
            <span class="ph-garden-name" aria-hidden="true">${x.done ? x.label : ""}</span>
            <span class="visually-hidden"
              >${x.done ? I.S(`${x.label}: grown`, `${x.label}: creció`) : I.S("not yet", "todavía no")}</span
            >
          </li>`,
      )}
    </ol>
  </section>`;
}

/** A row of choices (levels, gardens, modes) drawn as a segmented control. */
export const segmentsHTML = (items, active, { attr, label }) =>
  html`<div class="ph-segments" role="group" aria-label="${label}">
    ${items.map(
      (text, idx) =>
        html`<button
          type="button"
          class="ph-seg"
          ${raw(`${attr}="${idx}"`)}
          aria-pressed="${idx === active}"
        >
          ${text}
        </button>`,
    )}
  </div>`;

/** Progress dots under the stage, one per word. With `attr` each dot is a button that opens that word. */
export const stepsHTML = (total, at, doneFlags, I, attr = "") =>
  html`<ol class="ph-steps" aria-label="${I.S(`Words: ${doneFlags.filter(Boolean).length} of ${total} built`, `Palabras: ${doneFlags.filter(Boolean).length} de ${total} formadas`)}">
    ${Array.from({ length: total }, (_, i) => {
      const state = `${doneFlags[i] ? "is-done" : ""} ${i === at ? "is-here" : ""}`;
      const label = I.S(`Word ${i + 1}${doneFlags[i] ? ", built" : ""}`, `Palabra ${i + 1}${doneFlags[i] ? ", formada" : ""}`);
      return html`<li>
        ${attr
          ? html`<button type="button" class="ph-step ${state}" ${raw(`${attr}="${i}"`)} aria-label="${label}" aria-current="${i === at ? "step" : "false"}">${i + 1}</button>`
          : html`<span class="ph-step ${state}" role="img" aria-label="${label}">${i + 1}</span>`}
      </li>`;
    })}
  </ol>`;

const PAD = `<svg class="ph-pad-svg" viewBox="0 0 64 40" aria-hidden="true" focusable="false"><ellipse cx="32" cy="26" rx="26" ry="11" fill="#2ba56f"/><path d="M32 26l9-9" stroke="#e7f2ef" stroke-width="3" stroke-linecap="round"/><ellipse cx="32" cy="24" rx="20" ry="7" fill="#35b97b" opacity=".7"/></svg>`;

/** The pond: one lily pad per rhyme; a pad with a frog on it means that rhyme is matched. */
export const padsHTML = (total, doneCount, I) =>
  html`<section class="ph-garden ph-pond" aria-label="${I.S(`Pond: ${doneCount} of ${total} lily pads`, `Estanque: ${doneCount} de ${total} nenúfares`)}">
    <ol class="ph-garden-row">
      ${Array.from({ length: total }, (_, i) => {
        const done = i < doneCount;
        return html`<li class="${done ? "is-grown" : ""}">
          <span class="ph-pad" aria-hidden="true">${raw(PAD)}${done ? html`<span class="ph-pad-frog">🐸</span>` : ""}</span>
          <span class="visually-hidden">${done ? I.S("Frog hopped", "La rana saltó") : I.S("Waiting", "Esperando")}</span>
        </li>`;
      })}
    </ol>
  </section>`;

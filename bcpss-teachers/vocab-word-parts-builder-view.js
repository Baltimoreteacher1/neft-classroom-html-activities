// Word Parts Builder UI: a tap-to-order build task over a term's real parts, plus a cross-unit
// hunt list. Reuses vocab-studio.js's existing card markup conventions (raw HTML strings, data-*
// delegated actions) rather than introducing a second rendering style.
import registry from "../shared/flags/registry.js";
import { huntMatches, parseParts, wordPartsAllowed } from "../shared/bcpss/word-parts-builder.mjs";

export const WORD_PARTS_BUILDER_FLAG_KEY = "bcpss_word_parts_builder";

export function wordPartsBuilderEnabled(overrideDefault) {
  if (typeof overrideDefault === "boolean") return overrideDefault;
  return registry.flags.find((f) => f.key === WORD_PARTS_BUILDER_FLAG_KEY)?.default === true;
}

const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

/** Returns "" when the feature should not render: flag off, provenance not reviewed, or no
 * parsable parts data for this term. otherTermsToPartsString is {term: partsString} drawn from
 * OTHER reviewed units' vocabulary only - the caller is responsible for that pre-filter. */
export function wordPartsBuilderPanel(
  term,
  partsString,
  otherTermsToPartsString,
  provenanceState,
  flagOverride,
) {
  if (!wordPartsBuilderEnabled(flagOverride)) return "";
  if (!wordPartsAllowed(provenanceState)) return "";
  const real = parseParts(partsString);
  if (!real.length) return "";
  const hits = huntMatches(term, partsString, otherTermsToPartsString || {});
  const pieceButtons = real
    .map(
      (p, i) =>
        `<button type="button" class="vs-wp-piece" data-wp-piece="${i}" data-wp-morph="${esc(p.morph)}">${esc(p.morph)}${p.gloss ? ` <small>(${esc(p.gloss)})</small>` : ""}</button>`,
    )
    .join("");
  const huntList = hits.length
    ? `<ul class="vs-wp-hunt">${hits.map((h) => `<li>${esc(h.term)} <small>(shares ${h.shared.map(esc).join(", ")})</small></li>`).join("")}</ul>`
    : `<p class="vs-wp-hunt-empty">No other reviewed unit shares a part with this word yet.</p>`;
  return `
    <div class="vs-wp-builder" data-wp-term="${esc(term)}" data-wp-answer="${esc(real.map((p) => p.morph).join("|"))}">
      <p class="vs-wp-prompt">Tap the parts in order to build <strong>${esc(term)}</strong>:</p>
      <div class="vs-wp-pieces" data-wp-pieces>${pieceButtons}</div>
      <p class="vs-wp-built" data-wp-built role="status" aria-live="polite"></p>
      <details class="vs-wp-hunt-wrap">
        <summary>Hunt: where else does this part show up?</summary>
        ${huntList}
      </details>
    </div>`;
}

/** Delegated handler: call once per container with vs-wp-builder panels. Tapping a piece in
 * order builds the word; a correct full build shows the real term, a wrong tap resets silently
 * (no penalty language - this is a build task, not a quiz). */
export function bindWordPartsBuilder(container) {
  container.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-wp-piece]");
    if (!btn) return;
    const panel = btn.closest(".vs-wp-builder");
    const answer = panel.dataset.wpAnswer.split("|");
    const built = panel.querySelector("[data-wp-built]");
    const state = (panel._wpState ||= []);
    if (answer[state.length] === btn.dataset.wpMorph) {
      state.push(btn.dataset.wpMorph);
      btn.disabled = true;
      built.textContent = state.join("");
      if (state.length === answer.length) built.textContent = `${panel.dataset.wpTerm} ✓`;
    } else {
      state.length = 0;
      for (const b of panel.querySelectorAll("[data-wp-piece]")) b.disabled = false;
      built.textContent = "Try again, starting from the first part.";
    }
  });
}

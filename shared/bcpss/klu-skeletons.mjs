// KLU Skeletons (Part 2 Feature 10): one sentence-frame organizer per Key Language Use (Narrate,
// Inform, Explain, Argue), built from a unit's own syntax_pattern. A single unit's connections row
// teaches exactly ONE KLU (confirmed live: g6-math-u1 -> wida_klu "Argue"), so only that KLU gets a
// real organizer here; the other three show plainly that this unit doesn't teach them rather than
// inventing a frame for a KLU the unit never names.

export const KLU_SKELETONS_FLAG_KEY = "bcpss_klu_skeletons";
export const KLUS = Object.freeze(["Narrate", "Inform", "Explain", "Argue"]);

import registry from "../flags/registry.js";

export function kluSkeletonsEnabled(overrideDefault) {
  if (typeof overrideDefault === "boolean") return overrideDefault;
  return registry.flags.find((f) => f.key === KLU_SKELETONS_FLAG_KEY)?.default === true;
}

/** Split a unit's own syntax_pattern into slots by its "+" structure (its real authored shape) -
 * e.g. "Method/Choice + Justification ('works because'...) + Verification" -> 3 slots the student
 * fills in, in that unit's own words, never a generic placeholder sentence. */
export function slotsFromSyntaxPattern(pattern) {
  if (!pattern || typeof pattern !== "string") return [];
  return pattern
    .split("+")
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Build the 4-KLU set for a unit. Only the unit's own wida_klu gets real slots (from its own
 * syntax_pattern); every other KLU is marked `taught:false` and carries no invented content.
 */
export function buildKluSkeletons(connections) {
  const klu = connections?.wida_klu;
  const slots = slotsFromSyntaxPattern(connections?.syntax_pattern);
  return KLUS.map((name) => {
    const taught = name === klu && slots.length > 0;
    return {
      klu: name,
      taught,
      slots: taught ? slots : [],
      syntaxPattern: taught ? connections.syntax_pattern : null,
    };
  });
}

export function skeletonPrintableHtml(organizer, unitTitle) {
  const rows = organizer.taught
    ? organizer.slots
        .map(
          (slot, i) =>
            `<li><span class="klu-slot-label">${escapeHtml(slot)}</span><span class="klu-slot-line">________________________________</span></li>`,
        )
        .join("\n")
    : "";
  const body = organizer.taught
    ? `<ol class="klu-slots">${rows}</ol>`
    : `<p class="klu-empty">This unit does not teach the "${escapeHtml(organizer.klu)}" Key Language Use.</p>`;
  return `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(organizer.klu)} organizer</title>
<style>body{font:16px/1.6 system-ui,sans-serif;margin:2em;color:#111;max-width:34em}h1{font-size:20px}.klu-slots{padding-left:1.2em}.klu-slot-label{display:block;font-weight:600;margin-top:0.8em}.klu-slot-line{display:block;color:#666}.klu-empty{color:#555}</style>
</head><body>
<h1>${escapeHtml(organizer.klu)} - ${escapeHtml(unitTitle || "")}</h1>
${body}
</body></html>`;
}

function escapeHtml(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
}

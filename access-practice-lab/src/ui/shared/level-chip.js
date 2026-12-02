// Level chip: names the TARGET support level a reading or speaking text was written for ("Level 3 support").
// It is a label on authored material, never a score and never a student attribute: do not render it next to a
// student's name or result, and never call it a WIDA score or placement.
import { esc, html, raw, toHtml } from "../../util.js";

const KINDS = Object.freeze(["support", "reading", "speaking"]);

/** renderLevelChipHTML({ I, level: 1-6, kind: "support"|"reading"|"speaking" }) -> markup string. Throws on a bad level. */
export function renderLevelChipHTML({ I, level, kind = "support" } = {}) {
  if (!Number.isInteger(level) || level < 1 || level > 6)
    throw new RangeError(`level must be an integer from 1 to 6, got ${String(level)}`);
  if (!KINDS.includes(kind)) throw new RangeError(`kind must be one of ${KINDS.join(", ")}`);
  const label = {
    support: I.T(`Level ${level} support`, `Apoyo de nivel ${level}`),
    reading: I.T(`Level ${level} reading support`, `Apoyo de lectura de nivel ${level}`),
    speaking: I.T(`Level ${level} speaking support`, `Apoyo de habla de nivel ${level}`),
  }[kind];
  const note = I.S("A target for this text, not a score.", "Una meta para este texto, no una puntuación.");
  return toHtml(
    html`<span class="lp-level-chip" data-kind="${kind}" data-level="${level}" title="${note}">${label}<span class="lp-sr-only">. ${raw(esc(note))}</span></span>`,
  );
}

/** The chip is a label. wire only exists so every shared piece has the same shape. */
export function wireLevelChip(_root, _handlers = {}) {
  return { destroy() {} };
}

// Unit Check and Reason Radar (Part 2 Feature 7) — a deterministic writing coach, no model, no network.
// Three rule-based checks layered on top of wl-coach.js's existing per-sentence analysis:
//   1. a bare number with nothing after it in the sentence (no unit, no noun — "The answer is 62.")
//   2. a sentence that states a number-bearing claim with no reason signal (because/but/so/a clue-word start)
//   3. the paragraph never uses any of the unit's required vocabulary
// Feedback for (1) and (2) is always the unit's own common_language_misconception/teacher_redirect text —
// never invented — per the parent spec ("Feedback comes from the unit's own common_language_misconception
// and teacher_redirect"). When a unit has no redirect text, those two checks are skipped rather than
// falling back to generic wording, since the spec names this as the feedback source, not a suggestion.
//
// Heuristic honesty: "no unit or noun" cannot be decided by real NLP here. BARE_NUMBER deliberately covers
// only the clear, common case the spec's own example is — a number immediately followed by sentence-ending
// punctuation with nothing else — not every number lacking a measurement word. This will under-flag (a
// number followed by an ordinary word that still isn't a unit passes), never over-flag silently; that
// asymmetry is intentional for a false-positive budget, and is why Joel's labeled set (not yet available
// to this build) is what the parent spec's 10% false-positive target must be measured against, not this
// module's own synthetic tests.

import { BBS, SUB_START, splitSentences, vocabUsed } from "./wl-coach.js";
import registry from "../../shared/flags/registry.js";

export const unitCheckEnabled = (override) =>
  typeof override === "boolean"
    ? override
    : registry.flags.find((f) => f.key === "bcpss_unit_check_reason_radar")?.default === true;

const BARE_NUMBER = /\b\d+(?:[.,]\d+)?\s*["'”’)\]]*[.!?]/;
const HAS_NUMBER = /\b\d+(?:[.,]\d+)?\b/;

/** A sentence whose number has nothing after it before the sentence ends. */
export function hasBareNumber(sentence) {
  return BARE_NUMBER.test(sentence);
}

/** A number-bearing sentence with no because/but/so and no clue-word start — a claim with no reason. */
export function claimWithoutReason(sentence) {
  return HAS_NUMBER.test(sentence) && !BBS.test(sentence) && !SUB_START.test(`${sentence.trim()},`);
}

/**
 * ctx: { misconceptionPattern, teacherRedirect, requiredVocab: string[] }.
 * → nudge[] in the same { k, n?, msg } shape wl-coach.js's own nudgesFor() returns, so the UI renders
 * them identically. Returns [] when there is nothing to flag, never a false "all clear" message.
 */
export function unitCheckNudges(text, ctx = {}) {
  const redirect = String(ctx.teacherRedirect || "").trim();
  const requiredVocab = ctx.requiredVocab || [];
  const sentences = splitSentences(text);
  const out = [];

  if (redirect) {
    const bareIdx = sentences.findIndex(hasBareNumber);
    if (bareIdx >= 0) out.push({ k: "unit-check-bare", n: bareIdx + 1, msg: redirect });
    else {
      const claimIdx = sentences.findIndex(claimWithoutReason);
      if (claimIdx >= 0) out.push({ k: "unit-check-reason", n: claimIdx + 1, msg: redirect });
    }
  }

  if (requiredVocab.length && sentences.length && !vocabUsed(text, requiredVocab).length) {
    out.push({
      k: "unit-check-vocab",
      msg: `Use one of this unit's words to say exactly what you mean: ${requiredVocab.join(", ")}.`,
    });
  }

  return out;
}

// Stronger and Clearer, visibly (Part 1 Feature 5): makes the unit's MLR 1 protocol
// ("Stronger and Clearer Each Time") visible inside the Draft -> Revise flow the Writing Lab
// already has. The two drafts, the diff, and the move-counting analysis all already exist
// (snap.first, diffWords, analyzeParagraph in wl-coach.js/wl-coach-ui.js) - this module adds
// only what was missing: categorizing the delta into the three things MLR 1 names (reason
// words, math/unit vocabulary words, new complete sentences) and surfacing the unit's own
// partner_talk_protocol as the feedback step between drafts, instead of inventing generic text.
import { analyzeParagraph, splitSentences } from "./wl-coach.js";

// Same two signals as wl-core.js's capitalStart/endMark (the Fragment step's own rule), copied
// rather than imported: wl-core.js registers a `window` listener at module load and this module
// must stay DOM-free to run in node tests, same as wl-coach.js itself.
const capitalStart = (s) => /^\s*["']?[A-Z0-9]/.test(s);
const endMark = (s) => /[.!?]["']?\s*$/.test(s);

/** A sentence counts as "complete" by the same two signals the Fragment step already teaches:
 * starts with a capital, ends with a mark. Not a full grammar check - a visible, honest proxy. */
export function completeSentenceCount(text) {
  return splitSentences(text).filter((s) => capitalStart(s) && endMark(s)).length;
}

/**
 * The MLR 1 delta between a first draft and the current one, in the three categories the
 * protocol names. `ctx` is passed straight through to analyzeParagraph (level, vocab,
 * transitions) so counts use the same rules the rest of the Writing Lab already applies.
 */
export function mlr1Delta(draft1, draft2, ctx = {}) {
  const before = analyzeParagraph(draft1 || "", ctx);
  const after = analyzeParagraph(draft2 || "", ctx);
  const reasonWords = { before: before.moves.bbs || 0, after: after.moves.bbs || 0 };
  const mathWords = { before: before.stats.vocab.length, after: after.stats.vocab.length };
  const completeSentences = {
    before: completeSentenceCount(draft1 || ""),
    after: completeSentenceCount(draft2 || ""),
  };
  return {
    reasonWords: { ...reasonWords, delta: reasonWords.after - reasonWords.before },
    mathWords: { ...mathWords, delta: mathWords.after - mathWords.before },
    completeSentences: {
      ...completeSentences,
      delta: completeSentences.after - completeSentences.before,
    },
  };
}

/** Real per-unit partner-feedback stems from connections[0].partner_talk_protocol, or null when
 * a unit has none - never a generic invented prompt standing in for missing data. */
export function partnerProtocolFor(connections) {
  const protocol = (Array.isArray(connections) ? connections[0] : connections)
    ?.partner_talk_protocol;
  if (!protocol?.role_a_prompt && !protocol?.role_b_prompt) return null;
  return {
    name: protocol.protocol_name || "Partner feedback",
    roleA: { title: protocol.role_a_title || "Partner A", prompt: protocol.role_a_prompt || "" },
    roleB: { title: protocol.role_b_title || "Partner B", prompt: protocol.role_b_prompt || "" },
    talkMoves: Array.isArray(protocol.talk_moves) ? protocol.talk_moves : [],
  };
}

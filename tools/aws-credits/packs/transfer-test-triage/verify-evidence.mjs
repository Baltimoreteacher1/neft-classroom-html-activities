/**
 * Evidence discipline for the triage: a quote counts only if those words really appear in the text the
 * model was given. A disposition that rests on no verifiable quote is downgraded to insufficient_evidence.
 * Pure functions, no I/O.
 */
import { DISPOSITIONS, RATING_KEYS } from "./build-input.mjs";

export const normalizeForQuote = (s) =>
  String(s ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** True when the quote (4+ normalized characters) is a substring of the source after normalization. */
export function quoteAppears(quote, sourceNorm) {
  const q = normalizeForQuote(quote);
  return q.length >= 4 && sourceNorm.includes(q);
}

const asArray = (v) => (Array.isArray(v) ? v : []);

/**
 * @returns {{ disposition, transferTest, ratings, notes, verifiedEvidence, verifiedFeatures, downgraded, perLesson, valid }}
 */
export function assessReply(reply, sourceText, lessonIds) {
  const src = normalizeForQuote(sourceText);
  if (!reply || typeof reply !== "object")
    return {
      valid: false,
      disposition: "insufficient_evidence",
      transferTest: "inconclusive",
      ratings: Object.fromEntries(RATING_KEYS.map((k) => [k, "insufficient_evidence"])),
      notes: "no usable model reply",
      verifiedEvidence: [],
      verifiedFeatures: [],
      perLesson: [],
      downgraded: false,
    };
  const evidence = asArray(reply.evidence).filter((e) => e && quoteAppears(e.quote, src));
  const features = asArray(reply.lesson_specific_features).filter(
    (f) => f && quoteAppears(f.quote, src) && (!f.lesson_id || lessonIds.includes(f.lesson_id)),
  );
  let disposition = DISPOSITIONS.includes(reply.disposition)
    ? reply.disposition
    : "insufficient_evidence";
  const proposed = disposition;
  const notes = [];
  if (disposition === "lesson_specific_supported" && features.length === 0) {
    disposition = "insufficient_evidence";
    notes.push("proposed lesson_specific_supported without a verifiable lesson-specific quote");
  } else if (disposition !== "insufficient_evidence" && evidence.length + features.length === 0) {
    disposition = "insufficient_evidence";
    notes.push(`proposed ${proposed} without a verifiable quote`);
  }
  const ratings = {};
  for (const k of RATING_KEYS) {
    const v = reply.ratings?.[k];
    ratings[k] = ["supported", "concern", "insufficient_evidence"].includes(v)
      ? v
      : "insufficient_evidence";
    // A rating of "supported" with no verifiable evidence anywhere is not supported.
    if (ratings[k] === "supported" && evidence.length + features.length === 0)
      ratings[k] = "insufficient_evidence";
  }
  const transferTest =
    disposition === "insufficient_evidence" && reply.transfer_test !== "transferable"
      ? "inconclusive"
      : ["transferable", "lesson_dependent", "inconclusive"].includes(reply.transfer_test)
        ? reply.transfer_test
        : "inconclusive";
  const perLesson = asArray(reply.per_lesson)
    .filter((p) => p && lessonIds.includes(p.lesson_id))
    .map((p) => ({
      lessonId: p.lesson_id,
      fits: ["yes", "partly", "no"].includes(p.fits) ? p.fits : "unclear",
      reason: String(p.reason ?? "").slice(0, 200),
    }));
  return {
    valid: true,
    disposition,
    transferTest,
    ratings,
    notes: notes.join("; "),
    verifiedEvidence: evidence.map((e) => ({
      claim: String(e.claim ?? "").slice(0, 200),
      quote: String(e.quote).slice(0, 200),
    })),
    verifiedFeatures: features.map((f) => ({
      lessonId: f.lesson_id || "",
      feature: String(f.feature ?? "").slice(0, 200),
      quote: String(f.quote).slice(0, 200),
    })),
    perLesson,
    downgraded: disposition !== proposed,
    correction: String(reply.needed_correction ?? "").slice(0, 300),
    droppedQuotes:
      asArray(reply.evidence).length -
      evidence.length +
      asArray(reply.lesson_specific_features).length -
      features.length,
  };
}

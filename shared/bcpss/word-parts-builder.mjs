// Word Parts Builder (Part 2 Feature 10): students build a word from its parts, then break a
// given word back into parts, then hunt for the same morpheme in other units' vocabulary.
// Source of truth is bcpss-teachers/vocab-word-parts.js's PARTS table (hand-authored, explicitly
// marked "not yet reviewed by a person" in its own header) — this module never invents a
// breakdown for a term the table does not have, and the feature only SHOWS a breakdown when the
// unit's own provenance state is "reviewed" (same rule vocab-studio.js's printIsAllowed uses for
// printing unreviewed vocabulary) — there is no per-term review record, by design, so the unit's
// state is the only honest gate available.
import { WORD_PARTS, wordPartsFor } from "../../bcpss-teachers/vocab-word-parts.js";

/** Same rule as vocab-studio.js's printIsAllowed: only "reviewed" unlocks unreviewed-adjacent content. */
export function wordPartsAllowed(provenanceState) {
  return provenanceState === "reviewed";
}

/** Parse "de- (apart) + compose (put together)" into [{morph, gloss}, ...]. Returns [] if the
 * string doesn't parse (never guesses a split for prose it doesn't recognize). */
export function parseParts(partsString) {
  if (typeof partsString !== "string" || !partsString.includes("+")) return [];
  const pieces = partsString.split("+").map((p) => p.trim());
  const out = [];
  for (const piece of pieces) {
    // A piece is either "word (gloss)" or a bare recognizable word with no gloss (e.g. "angle").
    const glossed = piece.match(/^(\S+)\s*\(([^)]+)\)$/);
    if (glossed) {
      out.push({ morph: glossed[1], gloss: glossed[2].trim() });
      continue;
    }
    if (/^\S+$/.test(piece)) {
      out.push({ morph: piece, gloss: "" });
      continue;
    }
    return []; // one malformed piece invalidates the whole parse — no partial guesses
  }
  return out.length >= 2 ? out : [];
}

/** True when the student's ordered list of morphs matches the real breakdown exactly (order
 * matters: "de-" then "compose" is not the same claim as "compose" then "de-"). */
export function scoreBuild(partsString, studentMorphs) {
  const real = parseParts(partsString);
  if (!real.length) return { ok: false, reason: "no_parts_data" };
  const target = real.map((p) => p.morph);
  const student = Array.isArray(studentMorphs) ? studentMorphs.map(String) : [];
  const ok = target.length === student.length && target.every((m, i) => m === student[i]);
  return { ok, target, parts: real };
}

/** Given a term's own parts string and a map of {term: partsString} drawn from OTHER units'
 * reviewed vocabulary only, find terms sharing at least one morph. Never includes the term
 * itself, never includes a term whose unit is not reviewed (callers filter that in before
 * calling — this function trusts its input, which is why it takes a pre-filtered map). */
export function huntMatches(term, partsString, otherTermsToPartsString) {
  const mine = new Set(parseParts(partsString).map((p) => p.morph));
  if (!mine.size) return [];
  const hits = [];
  for (const [otherTerm, otherPartsString] of Object.entries(otherTermsToPartsString || {})) {
    if (otherTerm === term) continue;
    const otherMorphs = parseParts(otherPartsString).map((p) => p.morph);
    const shared = otherMorphs.filter((m) => mine.has(m));
    if (shared.length) hits.push({ term: otherTerm, shared });
  }
  return hits;
}

export { WORD_PARTS, wordPartsFor };

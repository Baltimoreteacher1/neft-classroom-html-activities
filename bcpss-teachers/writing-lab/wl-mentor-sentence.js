// Mentor Sentence Lab (Part 2 Feature 8) — pure logic, no DOM, no network.
// Built directly from the unit's own connections.mentor_sentence_unpacking (mentor_sentence, gist,
// chunks[]: { text, role, color_token, student_question }) — never an invented sentence. Two checks:
//   1. color-coding: did the student tap the right category (color_token) for each chunk?
//   2. parallel build: does a new sentence about new content follow the same shape (a reason signal,
//      roughly as many clause breaks, and isn't just the mentor sentence with a word or two changed)?

import registry from "../../shared/flags/registry.js";

export const mentorSentenceLabEnabled = (override) =>
  typeof override === "boolean"
    ? override
    : registry.flags.find((f) => f.key === "bcpss_mentor_sentence_lab")?.default === true;

const REASON_SIGNALS = ["because", "since", "so", "as", "given that", "due to"];

/** The distinct color_token categories a unit's mentor sentence actually uses, in chunk order. */
export function categoriesOf(chunks = []) {
  return [...new Set(chunks.map((c) => c.color_token))];
}

/**
 * assignments: array parallel to chunks, each the student's tapped color_token guess (or null/undefined
 * if not yet tapped). → { correct, total, firstWrongIndex } — firstWrongIndex is -1 when all correct.
 */
export function scoreColorCoding(chunks = [], assignments = []) {
  let correct = 0;
  let firstWrongIndex = -1;
  chunks.forEach((c, i) => {
    if (assignments[i] === c.color_token) correct++;
    else if (firstWrongIndex === -1 && assignments[i] != null) firstWrongIndex = i;
  });
  return { correct, total: chunks.length, firstWrongIndex };
}

/** Share of word/sentence overlap between the student's sentence and the mentor sentence (0..1). */
function wordOverlap(a, b) {
  const norm = (t) =>
    String(t || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2);
  const A = norm(a);
  const B = new Set(norm(b));
  if (!A.length || !B.size) return 0;
  return A.filter((w) => B.has(w)).length / Math.min(A.length, B.size);
}

/**
 * Structural check for a student's parallel sentence against the real mentor sentence's shape.
 * mentor: the unit's mentor_sentence_unpacking object (mentor_sentence + chunks).
 * → { ok: boolean, issue: "too-similar" | "no-reason-signal" | "too-few-parts" | null }
 */
export function checkParallelSentence(studentSentence, mentor) {
  const text = String(studentSentence || "").trim();
  const mentorText = mentor?.mentor_sentence || "";
  if (!text) return { ok: false, issue: "empty" };
  if (wordOverlap(text, mentorText) > 0.6) return { ok: false, issue: "too-similar" };
  const hasReason = REASON_SIGNALS.some((w) => new RegExp(`\\b${w}\\b`, "i").test(text));
  if (!hasReason) return { ok: false, issue: "no-reason-signal" };
  const expectedParts = Math.max(2, (mentor?.chunks?.length || 4) - 1);
  const parts = text.split(/[,.;]/).filter((p) => p.trim().split(/\s+/).filter(Boolean).length > 1);
  if (parts.length < Math.min(2, expectedParts)) return { ok: false, issue: "too-few-parts" };
  return { ok: true, issue: null };
}

// Math Literacy Studio — Layer 1: the reasoning checker.
//
// Takes a Problem (from situation.js / mls/families.js) and a STUDENT'S OWN
// free-text explanation, and returns a math verdict and a language read-out
// as two SEPARATE dials, computed independently, neither one moving the
// other — the same principle access-practice-lab/src/mls/model.js's
// mini-assessment rubric already states in words ("Mathematics and language
// are looked at separately: do not lower a mathematics judgment because of
// English grammar"). This module is what makes that principle executable
// against a real written response instead of only pre-authored content.
//
// mathClass is RULE-BASED (Tier B): it extracts the final number-like token
// from the response and compares it to the Problem's own answer and its own
// author-tagged distractors (mls/families/*.js's `distr()` misconceptions —
// see situation.js's trapsFor()). It never invents a misconception; a wrong
// answer that matches no known distractor is reported as "incorrect" with no
// misconception tag, not guessed at. It cannot and does not claim to validate
// a reasoning chain, only the final stated value — `evidence` always says
// exactly what was compared, so a teacher can see the limit of the check.
//
// languageNotes is lang/analyze.js's existing analyzeResponse(), reused
// verbatim: this module adds no language analysis of its own.
import { analyzeResponse } from "../lang/analyze.js";

function normalizeText(s) {
  return String(s || "")
    .trim()
    .replace(/\s+/g, " ");
}

function numericValue(s) {
  const t = String(s || "")
    .replace(/,/g, "")
    .replace(/%$/, "")
    .trim();
  const frac = t.match(/^(-?\d+)\s*\/\s*(\d+)$/);
  if (frac) return Number(frac[1]) / Number(frac[2]);
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

/** The last number-like token in free text — where a student usually states a final answer. */
function extractFinalAnswer(text) {
  const matches = [...String(text || "").matchAll(/-?\d+(?:\.\d+)?(?:\/\d+)?%?/g)];
  return matches.length ? matches[matches.length - 1][0] : null;
}

function valuesMatch(a, b) {
  if (a == null || b == null) return false;
  if (normalizeText(a) === normalizeText(b)) return true;
  const na = numericValue(a);
  const nb = numericValue(b);
  return na != null && nb != null && Math.abs(na - nb) < 1e-9;
}

/**
 * @returns {{mathClass: "correct"|"incorrect"|"unclear", confidence: "high"|"low",
 *   misconception: string|null, evidence: string[], languageNotes: object, source: "rule-based"}}
 */
export function classify(problem, studentText, opts = {}) {
  const extracted = extractFinalAnswer(studentText);
  const answerText = String(problem.answer?.text ?? problem.answer?.value ?? "");
  const evidence = [];

  let mathClass = "unclear";
  let confidence = "low";
  let misconception = null;

  if (extracted == null) {
    evidence.push("No numeric answer was found in the response, so the math could not be checked.");
  } else if (valuesMatch(extracted, answerText)) {
    mathClass = "correct";
    confidence = "high";
    evidence.push(
      `The response's final value "${extracted}" matches the expected answer "${answerText}".`,
    );
  } else {
    mathClass = "incorrect";
    const hit = (problem.distractors || []).find((d) => valuesMatch(extracted, d.text));
    if (hit) {
      confidence = "high";
      misconception = hit.misconception;
      evidence.push(
        `The response's final value "${extracted}" matches a known wrong strategy tagged "${hit.misconception}".`,
      );
    } else {
      evidence.push(
        `The response's final value "${extracted}" does not match the expected answer "${answerText}" and isn't one of this problem's known wrong-answer patterns.`,
      );
    }
  }

  const languageNotes = analyzeResponse(studentText, opts.language || {});

  return { mathClass, confidence, misconception, evidence, languageNotes, source: "rule-based" };
}

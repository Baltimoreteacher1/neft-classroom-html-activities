/**
 * Compare three blind samples with the authored key. Pure functions, no I/O.
 *
 * Findings, highest priority first:
 *   KEY_DISAGREE_UNANIMOUS  every valid sample picked the same answer, and it is not the key
 *   KEY_DISAGREE_MAJORITY   two samples picked one answer that is not the key
 *   KEY_NEVER_CHOSEN        samples split among other answers and never chose the key
 *   NO_CORRECT_CHOICE       samples say no listed choice is correct
 *   MULTIPLE_CORRECT        samples say more than one listed choice is correct (key included)
 *   AMBIGUOUS_SPLIT         samples disagree with each other (stem may be unclear)
 *   NEEDS_CONTEXT           the question refers to a figure or passage the model was not given
 *   AGREE                   all valid samples match the key (not reported unless asked)
 * A finding is a pointer for a person, never a verdict that the key is wrong.
 */
import { parseAnswerValue } from "../../../../scripts/lib/rational.mjs";
import { extractJson } from "../lib/json-reply.mjs";

export const SCORES = {
  KEY_DISAGREE_UNANIMOUS: 100,
  KEY_DISAGREE_MAJORITY: 80,
  KEY_NEVER_CHOSEN: 75,
  NO_CORRECT_CHOICE: 70,
  MULTIPLE_CORRECT: 60,
  AMBIGUOUS_SPLIT: 50,
  NEEDS_CONTEXT: 20,
  AGREE: 0,
};

const normText = (s) =>
  String(s ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s$,]/g, "");

/** True when two answer strings state the same value (exact rational compare, then text). */
export function sameAnswer(a, b) {
  if (a === null || a === undefined || b === null || b === undefined) return false;
  const x = parseAnswerValue(String(a));
  const y = parseAnswerValue(String(b));
  if (x && y) return x.eq(y);
  return normText(a) === normText(b);
}

/** One sample result -> { valid, answerable, answer, multi, ambiguity, confidence, note } in ORIGINAL choice numbering. */
export function readSample(result, meta, item) {
  if (result.error || !result.text) return { valid: false, note: result.error || "empty" };
  const j = extractJson(result.text);
  if (!j || typeof j !== "object") return { valid: false, note: "unparseable reply" };
  const back = (i) =>
    Number.isInteger(i) && meta.perm && meta.perm[i] !== undefined ? meta.perm[i] : null;
  const answerable = j.answerable !== false;
  let answer = null;
  let multi = [];
  if (item.kind === "choice") {
    answer = back(j.answer_index);
    multi = (Array.isArray(j.correct_indices) ? j.correct_indices : [])
      .map(back)
      .filter((v) => v !== null);
  } else
    answer =
      typeof j.answer_text === "string" || typeof j.answer_text === "number"
        ? String(j.answer_text)
        : null;
  return {
    valid: true,
    answerable,
    answer,
    multi,
    ambiguity: typeof j.ambiguity === "string" ? j.ambiguity : "none",
    confidence: Number(j.confidence) || 0,
    note: typeof j.work === "string" ? j.work.slice(0, 200) : "",
    answerText: typeof j.answer_text === "string" ? j.answer_text : "",
  };
}

function matchesKey(s, item) {
  if (item.kind === "choice") return s.answer === item.keyIndex;
  return sameAnswer(s.answerText || s.answer, item.keyText);
}

export function judgeItem(item, samples) {
  const valid = samples.filter((s) => s.valid);
  const answered = valid.filter((s) => s.answerable && s.answer !== null);
  const needsCtx = valid.filter(
    (s) => !s.answerable || /missing figure/i.test(s.ambiguity || ""),
  ).length;
  const base = {
    itemId: item.itemId,
    validSamples: valid.length,
    votes: {},
    majority: null,
    agree: 0,
  };
  if (valid.length === 0) return { ...base, finding: "NO_VALID_SAMPLES", score: 0 };
  if (needsCtx >= 2 || answered.length === 0)
    return { ...base, finding: "NEEDS_CONTEXT", score: SCORES.NEEDS_CONTEXT };

  const agree = answered.filter((s) => matchesKey(s, item)).length;
  const label = (s) =>
    item.kind === "choice" ? String(s.answer) : normText(s.answerText || s.answer);
  const votes = {};
  for (const s of answered) votes[label(s)] = (votes[label(s)] || 0) + 1;
  const ranked = Object.entries(votes).sort((a, b) => b[1] - a[1]);
  const top = ranked[0];
  const conf = answered.reduce((t, s) => t + s.confidence, 0) / answered.length;
  const out = {
    ...base,
    votes,
    agree,
    majority: top?.[0] ?? null,
    avgConfidence: Math.round(conf * 10) / 10,
  };

  const noCorrect = valid.filter((s) => /no correct/i.test(s.ambiguity || "")).length;
  const multiKey = valid.filter(
    (s) => item.kind === "choice" && s.multi.length > 1 && s.multi.includes(item.keyIndex),
  ).length;
  let finding = "AGREE";
  if (agree === 0 && answered.length >= 2 && ranked.length === 1)
    finding = "KEY_DISAGREE_UNANIMOUS";
  else if (noCorrect >= 2) finding = "NO_CORRECT_CHOICE";
  else if (agree < 2 && top[1] >= 2 && !matchesKeyLabel(top[0], item))
    finding = "KEY_DISAGREE_MAJORITY";
  else if (agree === 0 && answered.length >= 2) finding = "KEY_NEVER_CHOSEN";
  else if (multiKey >= 2 || (multiKey >= 1 && agree < answered.length))
    finding = "MULTIPLE_CORRECT";
  else if (agree < answered.length) finding = "AMBIGUOUS_SPLIT";
  else if (noCorrect >= 1) finding = "NO_CORRECT_CHOICE";
  // A confident disagreement ranks above a hesitant one.
  const bump = finding.startsWith("KEY_") ? Math.round((conf - 3) * 2) : 0;
  return { ...out, finding, score: Math.max(0, SCORES[finding] + bump) };
}

function matchesKeyLabel(label, item) {
  return item.kind === "choice" ? Number(label) === item.keyIndex : sameAnswer(label, item.keyText);
}

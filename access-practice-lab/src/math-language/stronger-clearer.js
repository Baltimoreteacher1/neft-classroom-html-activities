// F2: Stronger-and-Clearer loop.
//
// Compares a student's revised math explanation against their first draft. Math and language are
// checked and reported SEPARATELY (same rule classify.js enforces): a revision can get clearer
// without the math changing, and this module never implies a clearer explanation is a more
// correct one. `mathRegressed` exists specifically so the UI can flag the one dangerous case: a
// revision that reads better but broke a previously-correct answer.
import { compareDrafts } from "../lang/analyze.js";
import { classify } from "./classify.js";

export function strongerAndClearer(problem, before, after, opts = {}) {
  const mathBefore = classify(problem, before, opts);
  const mathAfter = classify(problem, after, opts);
  const languageDelta = compareDrafts(before, after, opts.language || {});
  return {
    mathBefore: { mathClass: mathBefore.mathClass, misconception: mathBefore.misconception },
    mathAfter: { mathClass: mathAfter.mathClass, misconception: mathAfter.misconception },
    mathChanged: mathBefore.mathClass !== mathAfter.mathClass,
    mathRegressed: mathBefore.mathClass === "correct" && mathAfter.mathClass !== "correct",
    languageDelta,
  };
}

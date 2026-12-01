// F1: Trap Hunter.
//
// Presents a Problem's own authored distractors (mls/kit.js's choicesOf(), the same shuffle
// problemBlocks() already uses for multiple-choice) as NAMED traps instead of silent wrong
// answers. A miss is never just marked wrong -- it is named with the tag the family's own
// generator wrote, and routed (via diagnose.js) into the skill's authored Error Detective case
// when one is mapped. Untimed and never reveals the correct answer on a miss (same rule
// mls/model.js's writing-task note states: "a wrong answer gets a hint, never the answer").
import { choicesOf } from "../mls/kit.js";
import { routeFromMisconception } from "./diagnose.js";

/** The problem as a trap-labeled choice set, ready to render. */
export function trapChoices(problem, seed = 1) {
  return choicesOf(problem, seed).map(({ text, correct, misconception }) => ({
    text,
    correct,
    misconception: misconception ?? null,
  }));
}

/**
 * The student picked `chosenText` from trapChoices(problem, seed). Names the trap on a miss and,
 * when the skill has an authored mapping, routes into the matching Error Detective case.
 */
export async function huntResult(skill, problem, chosenText, seed = 1) {
  const choices = trapChoices(problem, seed);
  const picked = choices.find((c) => c.text === chosenText);
  if (!picked)
    return { found: false, reason: "chosenText does not match any choice for this problem." };
  if (picked.correct) {
    return {
      found: true,
      caught: false,
      trap: null,
      route: { routed: false, reason: "No trap -- this was the correct answer." },
    };
  }
  const route = await routeFromMisconception(skill, {
    mathClass: "incorrect",
    misconception: picked.misconception,
  });
  return { found: true, caught: true, trap: picked.misconception, route };
}

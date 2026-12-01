// Close Call Words (Part 2 Feature 12): near-meaning word-choice tasks (flat/plane, side/face/
// edge). The spec explicitly allows hand-authoring this content (unlike vocabulary/standards,
// which must never be invented) - but nothing ships until a human marks a set `reviewed: true`
// by hand. NO function in this file, or anywhere else, may set `reviewed` to true: that is a
// human sign-off recorded by editing this file directly, the same way a person approves a PR.
// Every set starts unreviewed on purpose.
import registry from "../flags/registry.js";

export const CLOSE_CALL_WORDS_FLAG_KEY = "bcpss_close_call_words";

export function closeCallWordsEnabled(overrideDefault) {
  if (typeof overrideDefault === "boolean") return overrideDefault;
  return registry.flags.find((f) => f.key === CLOSE_CALL_WORDS_FLAG_KEY)?.default === true;
}

/** Author new sets here. `reviewed` starts false always - flip it to true only after a human has
 * actually read the set and approved it (the equivalent of a Review Queue decision for a content
 * type that doesn't have its own queue entry yet). */
export const CLOSE_CALL_SETS = Object.freeze([
  {
    id: "flat-plane",
    subject: "Math",
    pair: ["flat", "plane"],
    prompt: "Which word is the more precise math term for an endless flat surface?",
    morePrecise: "plane",
    frame: "I chose ___ because ___.",
    why: "A plane is the math term for a flat surface that goes on forever in every direction; 'flat' is the everyday word for the same idea but isn't precise enough for geometry.",
    reviewed: false,
  },
  {
    id: "side-face-edge",
    subject: "Math",
    pair: ["side", "face", "edge"],
    prompt: "A box has six flat surfaces, each with 4 straight segments where two surfaces meet. Which word names a flat surface, and which names where two surfaces meet?",
    morePrecise: "face",
    frame: "I chose ___ for the flat surface because ___.",
    why: "'Face' names a flat surface of a 3-D shape; 'edge' names the line where two faces meet; 'side' is the everyday word people use for both, which is exactly the confusion this task targets.",
    reviewed: false,
  },
]);

/** Only a reviewed set renders, ever - even with the feature flag on. */
export function visibleCloseCallSets(sets = CLOSE_CALL_SETS) {
  return sets.filter((s) => s.reviewed === true);
}

/** True only when the student picked the one word marked more precise. */
export function scoreChoice(set, chosenWord) {
  return typeof set?.morePrecise === "string" && chosenWord === set.morePrecise;
}

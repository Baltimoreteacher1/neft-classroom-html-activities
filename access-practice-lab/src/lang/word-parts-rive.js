// Word Parts → Rive view model (rive/word-parts/contract.json). Pure: the Word Builder game decides everything
// (which parts sit in which slot, whether the combination is a real word); this only translates its existing round
// state into the names the .riv reads. Rive never evaluates a combination and never prints a word.

/** The artboard draws at most three slots (start, base, end). */
export const MAX_SLOTS = 3;

const filledAt = (round) => (Array.isArray(round?.slots) ? round.slots.map(Boolean) : []);

/**
 * True only when the game itself has said the word is real: a finished build round (judgeBuild "target"), a build
 * check that found another real word (judgeBuild "real", shown as an "info" message), or a predict round whose
 * answer has been revealed. Filling the slots alone never lights it, so the plate cannot give the answer away.
 */
export function wordIsReal(round) {
  if (!round) return false;
  const filled = filledAt(round);
  if (!filled.length || !filled.every(Boolean)) return false;
  if (round.mode === "predict") return Boolean(round.mc?.done);
  return round.done === true || round.msg?.kind === "info";
}

/** The view-model values for one round: slots in use, which are filled (0 or 1), and whether the word is real. */
export function partValues(round) {
  const filled = filledAt(round);
  const total = Math.min(MAX_SLOTS, filled.length);
  const at = (i) => (i < total && filled[i] ? 1 : 0);
  return {
    slotsTotal: total,
    slot1Filled: at(0),
    slot2Filled: at(1),
    slot3Filled: at(2),
    wordReal: wordIsReal(round),
  };
}

/** How many slots hold a part (for the accessible name only). */
export const filledCount = (round) => filledAt(round).filter(Boolean).length;

/** What to remember about a round before an action, to compare with after it. Holds no word and no answer. */
export function snapshot(round) {
  return { i: round?.i, filled: filledCount(round), msg: round?.msg ?? null };
}

/**
 * Triggers for one action on the same round: a kind "not a word we use" message that is new gives `notAWord`
 * (nothing is lost; the game keeps the parts), a part added gives `place`, the slots emptied gives `reset`.
 * Taking one part out of several, or moving to another round, fires nothing.
 */
export function outcomeTriggers(before, after) {
  if (!before || !after || before.i !== after.i) return [];
  if (after.msg !== before.msg && after.msg?.kind === "retry") return ["notAWord"];
  if (after.filled > before.filled) return ["place"];
  if (before.filled > 0 && after.filled === 0) return ["reset"];
  return [];
}

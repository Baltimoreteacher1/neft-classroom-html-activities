// Feedback for a wrong choice, and the record of how an answer was reached. Shared by every choice activity.
// An item may carry `feedback`: one entry per option, in the authored option order, null for the right answer.
// When an item has none, the caller shows its honest general nudge: a misconception is never guessed at run time.

/** The line written for this option, or "" when nobody has written one. */
export function feedbackFor(item, optionIndex) {
  const line = item?.feedback?.[optionIndex];
  return typeof line === "string" ? line.trim() : "";
}

/** Wrong options of an item that still need an author (used by the review ledger). */
export const missingFeedback = (item) =>
  (item?.options || []).filter((_, k) => k !== item.answer && !feedbackFor(item, k)).length;

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "3 of 5 right on the first try" plus, separately, retries and help. Help is never counted as a mistake. */
export function triesText({ first, total, retries = 0, hints = 0 }) {
  const rest = [
    retries ? plural(retries, "more try", "more tries") : "",
    hints ? plural(hints, "hint") : "",
  ].filter(Boolean);
  return `${first} of ${total} right on the first try${rest.length ? `. You also used ${rest.join(" and ")}` : ""}`;
}

/** Keep the first attempt forever; later plays only update `latest`. */
export const mergeTries = (saved, now) =>
  now ? { first: saved?.first || now, latest: now } : saved || undefined;

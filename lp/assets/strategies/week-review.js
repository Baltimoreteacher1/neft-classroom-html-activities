// What a teacher says happened, and the one next move it suggests. A count and a reason, never a score or a level.
export const OUTCOMES = ["first", "support", "stuck", "skipped"];
/** "extend" | "practice" | "reteach" | "look" | "" . Fewer than three students is a reason to look, not to decide. */
export function nextMove(review) {
  if (!review || !OUTCOMES.includes(review.outcome) || review.outcome === "skipped") return "";
  const n = Number(review.n);
  if (n > 0 && n < 3) return "look";
  return { first: "extend", support: "practice", stuck: "reteach" }[review.outcome];
}

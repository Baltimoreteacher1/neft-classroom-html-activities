// F4: Home-language bridge cards (Spanish first).
//
// A bridge card packages a skill's vocabulary into a compact home-language reference. It adds NO
// new Spanish text of its own: it reuses only the `cognateEs` field a skill's vocab already
// carries (content/mls/skills/g*.json), the same field mls/model.js's lesson-guide and
// vocab-cards builders already render to students today ("In Spanish: ${v.cognateEs}"). That
// existing content is treated as already-shipping and trusted; this module's own job is the part
// that is new -- a review GATE, so that if a future pass adds bridge content beyond the existing
// cognates, an unreviewed entry can never reach a student.
//
// REVIEWED is the single source of truth for what a native/bilingual speaker has signed off on.
// Nothing outside this file flips a skill to reviewed; it starts (and, absent a real review, stays)
// empty on purpose.
export const REVIEWED = new Set([
  // "g6.ratios", -- add a skill id here only after a bilingual speaker has reviewed its bridge
  // card content; see docs note in the Phase 4 report for the review process.
]);

/**
 * One bridge card per vocabulary term. `term`/`cognateEs` reuse the skill's own authored content.
 * `reviewed` reports whether REVIEWED names this skill; `renderable` is the actual gate a caller
 * must check -- a card is renderable only when BOTH the skill is reviewed AND the term actually
 * has a cognate to show, since an unreviewed or empty card must never render to a student.
 */
export function bridgeCardsFor(skill) {
  const reviewed = REVIEWED.has(skill.id);
  return (skill.vocab || []).map((v) => ({
    term: v.term,
    cognateEs: v.cognateEs || null,
    reviewed,
    renderable: reviewed && !!v.cognateEs,
  }));
}

/** Only the cards actually safe to show a student -- the one list a view should ever render from. */
export function renderableBridgeCards(skill) {
  return bridgeCardsFor(skill).filter((c) => c.renderable);
}

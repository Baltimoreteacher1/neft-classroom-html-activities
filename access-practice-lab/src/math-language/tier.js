// Tier system: what the math-language engine can honestly claim about itself.
//
// Tier A requires two-human validation against REAL student explanations, with thresholds set
// BEFORE results are seen. No skill or feature here has that -- this build used a synthetic
// corpus (seeded, generator-produced text), per an explicit decision to ship now rather than wait
// on data collection and a human-rater study this session cannot run. A synthetic corpus can
// never earn Tier A; that is a rule, not a gap to close later with more synthetic data.
//
// Tier B is rule-based and NOT human-validated: deterministic, explainable, testable against its
// own stated contract (see tools/math-language-engine.test.mjs), but never claimed accurate
// against how real students actually write.
//
// Tier C is disabled: nothing in this build ships at Tier C.
//
// UI copy must never claim a higher tier than a feature actually has. This module is the single
// source of truth both the student UI and the teacher X-ray should read, so the claim can't drift.
export const TIERS = {
  A: "Two-human validated against real student explanations, thresholds set before results seen.",
  B: "Rule-based and tested against its own contract; not validated against real student writing.",
  C: "Disabled.",
};

/** Every feature in this build is Tier B, synthetic-corpus, honestly. */
export const FEATURE_TIER = {
  layer0_situation: "B",
  layer1_classify: "B",
  f1_trap_hunter: "B",
  f2_stronger_clearer: "B",
  f3_say_it: "B",
  f4_bridge_cards: "B", // gated separately by bridge-cards.js's own REVIEWED set
  f5_diagnose_route: "B",
  t1_x_ray: "B",
};

export function tierNote(featureKey) {
  const tier = FEATURE_TIER[featureKey];
  if (!tier) throw new Error(`unknown feature key: ${featureKey}`);
  return `Tier ${tier}: ${TIERS[tier]}`;
}

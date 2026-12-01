// Per-skill spec for g6.ratios: maps this family's generator-level distractor tags
// (mls/families/g56.js's `distr()` calls in the ratio section) to this skill's authored
// misconceptions (content/mls/skills/g6.json). These are two independently authored
// vocabularies -- one written for problem generation, one written for teacher-facing error
// analysis -- and do not share ids, so each mapping below is a human judgment call, not a
// derivation. `source` names exactly what was compared to make that call.
export const skillId = "g6.ratios";

export const trapToMisconception = {
  "adds-the-same-number-to-both-quantities": {
    misconceptionId: "add-not-multiply",
    source:
      "Generator tag text ('adds the same number to both quantities') matches the skill's authored belief verbatim ('add the same number to both amounts').",
  },
  "reverses-the-order-of-the-quantities": {
    misconceptionId: "order-ignored",
    source:
      "Generator tag ('reverses the order of the quantities') matches the skill's authored belief ('the order of the quantities ... does not matter').",
  },
  "compares-a-part-with-the-total": {
    misconceptionId: "part-whole-confusion",
    source:
      "Generator tag matches the skill's authored belief ('a ratio of 2 to 3 means 2 out of 3 parts are blue').",
  },
  // Every other tag this family's ratio section uses (adds-the-two-quantities,
  // gives-the-scale-factor, multiplies-the-two-numbers, multiplies-by-one-less-than-the-factor,
  // averages-instead-of-scaling, compares-only-the-first-numbers,
  // compares-the-totals-instead-of-the-ratios, thinks-ratios-cannot-be-compared,
  // adds-numbers-from-different-rows, adds-the-same-number-as-the-other-column,
  // copies-the-other-number-in-the-row, reads-the-number-from-the-other-line) is a real,
  // authored distractor but has no authored skill-level misconception entry to route to --
  // left unmapped on purpose. diagnose.js reports "no authored mapping" for these rather than
  // guessing a route to a Spec it cannot cite.
};

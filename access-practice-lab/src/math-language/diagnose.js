// F5: Diagnose-then-route.
//
// Given a classify() result that names a specific misconception, routes to that SAME skill's
// own authored Error Detective case (access-practice-lab/src/mls/model.js's `B["error-analysis"]`
// reads `skill.misconceptions[].errorCase` directly) -- never a generic or invented case. The
// mapping from a generator's distractor tag to a skill's authored misconception id lives in
// specs/<skillId>.js, one file per skill, each entry citing the two texts that justify it
// (specs/g6.ratios.js is the first). A skill with no spec file, or a trap with no entry in it,
// routes to nothing rather than guessing -- `routed: false` always carries a plain-English reason
// a teacher could read.
const SPEC_CACHE = new Map();

async function specFor(skillId) {
  if (SPEC_CACHE.has(skillId)) return SPEC_CACHE.get(skillId);
  let spec = null;
  try {
    spec = await import(`./specs/${skillId}.js`);
  } catch {
    spec = null;
  }
  SPEC_CACHE.set(skillId, spec);
  return spec;
}

/**
 * @param {object} skill - the merged skill record (has `.id` and `.misconceptions`)
 * @param {{mathClass:string, misconception:string|null}} classifyResult
 */
export async function routeFromMisconception(skill, classifyResult) {
  if (classifyResult.mathClass !== "incorrect" || !classifyResult.misconception) {
    return {
      routed: false,
      reason: "No misconception was diagnosed for this response, so there is nothing to route to.",
    };
  }
  const spec = await specFor(skill.id);
  const entry = spec?.trapToMisconception?.[classifyResult.misconception];
  if (!entry) {
    return {
      routed: false,
      reason: `The trap "${classifyResult.misconception}" has no authored mapping for ${skill.id} yet.`,
    };
  }
  const misconception = (skill.misconceptions || []).find((m) => m.id === entry.misconceptionId);
  if (!misconception?.errorCase) {
    return {
      routed: false,
      reason: `The mapped misconception "${entry.misconceptionId}" has no authored Error Detective case.`,
    };
  }
  return {
    routed: true,
    to: "error-analysis",
    skillId: skill.id,
    misconceptionId: misconception.id,
    belief: misconception.belief,
    errorCase: misconception.errorCase,
    teachingMove: misconception.fix,
    source: entry.source,
  };
}

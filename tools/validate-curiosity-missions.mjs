#!/usr/bin/env node
// Validate all K-8 Curiosity Practice Loop missions (schema, skill graph, WIDA catalog IDs,
// domain coverage, no proficiency/score/disability wording, unique IDs/transfers).
import { CURIOSITY_MISSIONS } from "../access-practice-lab/src/curiosity/missions.js";
import { validateCuriosityMissions } from "../access-practice-lab/src/curiosity/schema.js";
import { validateSkillGraph } from "../access-practice-lab/src/lang/skill-graph.js";

const graph = validateSkillGraph();
if (!graph.ok) {
  console.error("FAIL skill graph:", graph.errors.join("; "));
  process.exit(1);
}

const result = validateCuriosityMissions(CURIOSITY_MISSIONS);
if (!result.ok) {
  console.error(`FAIL curiosity missions (${result.errors.length} error(s)):`);
  for (const e of result.errors.slice(0, 30)) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(
  `PASS validate-curiosity-missions: ${result.count} missions valid across domains [${result.domains.join(", ")}] byGrade=${JSON.stringify(result.byGrade)}`,
);

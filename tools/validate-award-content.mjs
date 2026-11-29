#!/usr/bin/env node
import { validateContentPipeline } from "../shared/award/content-pipeline.js";

const res = validateContentPipeline();
if (!res.ok) {
  console.error("validate-award-content: FAIL");
  for (const e of res.errors) console.error("  -", e);
  process.exit(1);
}
console.log(
  `validate-award-content: PASS (${res.counts.skills} skills, ${res.counts.talkScenes} scenes, ${res.counts.languageLabs} labs, ${res.counts.puentePatterns} Puente patterns, ${res.counts.minimalPairs} minimal pairs, ${res.counts.vocabCards} vocab cards, ${res.counts.practiceItemsK5} K-5 + ${res.counts.practiceItems68} 6-8 practice items)`,
);

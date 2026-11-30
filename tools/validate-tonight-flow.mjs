#!/usr/bin/env node
// Tonight flow gate: the one-card-at-a-time flow on the family homework page ships dark, as one hashed runtime loaded by
// a stub in the shared core bundle, with EN/ES parity and the family register, no network, no inline handler, tokens
// only, reduced-motion and print rules, and the engine rules the page depends on. The page behaviour is
// `npm run verify:tonight-browser` (Chromium, opt-in). Detectors are proved on broken fixtures in
// tools/validate-tonight-flow.test.mjs.
import { checkAll, loadInputs } from "./lib/tonight-flow.mjs";

const inputs = await loadInputs();
const errors = checkAll(inputs);
if (errors.length) {
  console.error(`FAIL validate-tonight-flow: ${errors.length} issue(s)`);
  for (const e of errors.slice(0, 80)) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(
  `PASS validate-tonight-flow: flag ${inputs.flag.key} dark, ${Object.keys(inputs.strings).length} EN/ES strings (needs_review), runtime ${inputs.tonightUrl.split("/").pop()}, ${inputs.pages.length} pages load it only from the core stub`,
);

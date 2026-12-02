#!/usr/bin/env node
// validate:pfa-v2 — content gates added by family-practice-v2 (docs/family-practice-v2/).
//
//  G1 GLOSSARY   one English term maps to one Spanish term inside a lesson. Reads
//                data/pfa-glossary/{_shared,<lesson>}.json; scans data/practice, data/family and the
//                output of every generator a lesson uses (40 seeds each).
//  L1 QUOTED     a "select all" stem that names a category in quotes is a sort task in disguise.
//                Ratchet: data/pfa-lint-budget.json `quotedCategoryStems` may only go down.
//  L2 FOOD       a run of 4+ consecutive problems whose stem is a food/recipe context. Ratchet too.
// Every detector is proven on a seeded defect first; a sweep that checks nothing FAILS.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { glossaryViolations, loadGlossary } from "../../scripts/pfa/glossary.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const json = (p) => JSON.parse(readFileSync(join(ROOT, p), "utf8"));
const { generate } = await import(
  pathToFileURL(join(ROOT, "functions/_lib/pfa/generators.js")).href
);
const failures = [];
const fail = (g, m) => failures.push(`[${g}] ${m}`);
const counters = {};
const bump = (k, n = 1) => (counters[k] = (counters[k] || 0) + n);

// ---------- pure detectors -----------------------------------------------------------------------
export const quotedCategoryStem = (p) =>
  p.type === "select" && /["“”][^"“”]{2,}["“”]/.test(p.prompt?.en || "");
const FOOD =
  /\b(recipes?|cups?|juice|pizza|trail mix|lemonade|smoothies?|cookies?|bak(e|ing)|flour|sugar|milk|cream|fruit|salad|soup|pancakes?|punch|snack|sandwich(es)?|scoops?|yogurt|rice)\b/i;
export function foodRuns(prompts, min = 4) {
  let run = 0;
  let runs = 0;
  for (const t of prompts) {
    run = FOOD.test(t || "") ? run + 1 : 0;
    if (run === min) runs++;
  }
  return runs;
}

function control(name, ok) {
  if (!ok) {
    console.error(`FAIL validate:pfa-v2 — detector "${name}" did not catch its seeded defect`);
    process.exit(1);
  }
}
const T = [
  {
    en: "sparkling water",
    es: "agua con gas",
    enRe: /\bsparkling waters?\b/i,
    replace: [{ from: "agua mineral", re: /(?<![\p{L}])agua mineral(?![\p{L}])/giu }],
  },
];
control(
  "glossary: two Spanish terms for one English term",
  glossaryViolations({ en: "2 cups of sparkling water", es: "2 tazas de agua mineral" }, T)
    .length === 1,
);
control(
  "glossary: zipped step arrays",
  glossaryViolations({ en: ["Add sparkling water."], es: ["Agrega agua mineral."] }, T).length ===
    1,
);
control(
  "glossary: canonical term passes",
  glossaryViolations({ en: "2 cups of sparkling water", es: "2 tazas de agua con gas" }, T)
    .length === 0,
);
control(
  "glossary: unrelated English is not flagged",
  glossaryViolations({ en: "2 cups of milk", es: "2 tazas de agua mineral" }, T).length === 0,
);
control(
  "quoted category stem",
  quotedCategoryStem({
    type: "select",
    prompt: { en: 'Select ALL that belong in "Part-to-Part".' },
  }) && !quotedCategoryStem({ type: "select", prompt: { en: "Select all the even numbers." } }),
);
control(
  "food run",
  foodRuns(["a recipe", "a cup", "milk", "juice"]) === 1 &&
    foodRuns(["a recipe", "a cup", "a bus", "juice"]) === 0,
);

// ---------- sweep ------------------------------------------------------------------------------
const lessons = readdirSync(join(ROOT, "data/practice"))
  .filter((f) => /^\d/.test(f))
  .map((f) => f.replace(".json", ""));
let quoted = 0;
let foodRunTotal = 0;
const specs = new Map();
for (const id of lessons) {
  const terms = loadGlossary(ROOT, id);
  const practice = json(`data/practice/${id}.json`);
  const family = existsSync(join(ROOT, `data/family/${id}.json`))
    ? json(`data/family/${id}.json`)
    : {};
  for (const src of [practice, family])
    for (const v of glossaryViolations(src, terms))
      fail(
        "G1",
        `${id}: EN "${v.term}" must be "${v.want}", found /${v.from}/ in: ${v.es.slice(0, 90)}`,
      );
  bump("lessons glossary-checked");
  if (practice.similar) specs.set(practice.similar, [...(specs.get(practice.similar) || []), id]);
  for (const p of practice.problems) if (quotedCategoryStem(p)) quoted++;
  foodRunTotal += foodRuns(practice.problems.map((p) => p.prompt?.en));
}
for (const [spec, ids] of specs) {
  const terms = ids.flatMap((id) => loadGlossary(ROOT, id));
  for (let s = 1; s <= 40; s++) {
    for (const v of glossaryViolations(generate(spec, s * 7919), terms))
      fail(
        "G1",
        `generator ${spec} seed ${s * 7919}: EN "${v.term}" must be "${v.want}": ${v.es.slice(0, 80)}`,
      );
    bump("generator outputs glossary-checked");
  }
}
if (!lessons.length || !specs.size) fail("G1", "sweep checked nothing");

const budget = json("data/pfa-lint-budget.json");
const check = (key, got) => {
  if (got > budget[key]) fail("L", `${key}: ${got} exceeds the ratchet ceiling ${budget[key]}`);
  if (got < budget[key])
    console.log(
      `note: ${key} is ${got}, below the ceiling ${budget[key]}; lower data/pfa-lint-budget.json`,
    );
};
check("quotedCategoryStems", quoted);
check("foodRuns", foodRunTotal);
counters["quoted-category stems"] = quoted;
counters["food runs"] = foodRunTotal;

if (failures.length) {
  console.error(`FAIL validate:pfa-v2 — ${failures.length} problem(s)`);
  for (const f of failures.slice(0, 40)) console.error(`  ${f}`);
  process.exit(1);
}
console.log(
  `PASS validate:pfa-v2 — ${Object.entries(counters)
    .map(([k, v]) => `${v} ${k}`)
    .join(", ")}; 6 seeded defects caught.`,
);

#!/usr/bin/env node
// Strategy Studio content validator. Fails (exit 1) on any missing or malformed field.
//   node tools/lp/strategies/validate.mjs                       the whole catalog, modules, letters, forms (build gate)
//   node tools/lp/strategies/validate.mjs --files a.json,b.json  only these activity files (per-activity rules)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadStrategyData } from "./load.mjs";
import {
  taxonomyIndex,
  validateActivity,
  validateCatalog,
  validateForms,
  validateHomeActivities,
  validateLetters,
  validateModules,
  validateSupports,
} from "./schema.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const args = process.argv.slice(2);
const filesArg = args.includes("--files") ? args[args.indexOf("--files") + 1] : null;

let errs = [];
if (filesArg) {
  const tax = JSON.parse(
    fs.readFileSync(path.join(ROOT, "tools/lp/data/strategies/taxonomy.json"), "utf8"),
  );
  const idx = taxonomyIndex(tax);
  for (const f of filesArg.split(",").filter(Boolean)) {
    const abs = path.resolve(ROOT, f);
    let a;
    try {
      a = JSON.parse(fs.readFileSync(abs, "utf8"));
    } catch (e) {
      errs.push(`${f}: not valid JSON (${e.message})`);
      continue;
    }
    if (path.basename(abs, ".json") !== a.slug) errs.push(`${f}: file name must be <slug>.json`);
    errs.push(...validateActivity(a, idx));
  }
  const n = filesArg.split(",").filter(Boolean).length;
  if (errs.length) {
    for (const e of errs) console.error(`  ${e}`);
    console.error(`FAIL ${errs.length} problem(s) in ${n} file(s)`);
    process.exit(1);
  }
  console.log(`PASS ${n} activity file(s)`);
  process.exit(0);
}

const d = loadStrategyData(ROOT);
// --part modules|supports|family: one author's files only. Modules check activity slugs against the planned list.
const part = args.includes("--part") ? args[args.indexOf("--part") + 1] : null;
if (part) {
  const planned = new Set([
    ...JSON.parse(
      fs.readFileSync(
        path.join(ROOT, "docs/language-page/strategy-studio/assignments.json"),
        "utf8",
      ),
    ).items.map((i) => i.slug),
    ...d.activities.map((a) => a.slug),
  ]);
  const run = {
    modules: () => validateModules(d.modules, d.taxonomy, planned, d.pathways),
    supports: () => validateSupports(d.supports, d.taxonomy),
    family: () => [
      ...validateLetters(d.letters),
      ...validateForms(d.forms),
      ...validateHomeActivities(d.homeActivities, d.taxonomy),
    ],
  }[part];
  if (!run) throw new Error(`--part must be modules, supports or family`);
  errs = run();
  for (const e of errs.slice(0, 200)) console.error(`  ${e}`);
  console.log(errs.length ? `FAIL ${part}: ${errs.length} problem(s)` : `PASS ${part}`);
  process.exit(errs.length ? 1 : 0);
}
errs = [
  ...validateCatalog(d.activities, d.taxonomy, {
    missionIds: new Set(d.missions.map((m) => m.id)),
  }),
  ...validateModules(d.modules, d.taxonomy, new Set(d.activities.map((a) => a.slug)), d.pathways),
  ...validateSupports(d.supports, d.taxonomy),
  ...validateHomeActivities(d.homeActivities, d.taxonomy),
  ...validateLetters(d.letters),
  ...validateForms(d.forms),
];
if (errs.length) {
  for (const e of errs.slice(0, 200)) console.error(`  ${e}`);
  console.error(`FAIL strategy content: ${errs.length} problem(s)`);
  process.exit(1);
}
console.log(
  `PASS strategy content: ${d.activities.length} activities, ${d.modules.length} modules, ${d.letters.templates.length} letters, ${d.forms.length} forms`,
);

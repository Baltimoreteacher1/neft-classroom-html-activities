#!/usr/bin/env node
// Phase 1 deliverable: evidence/skills.tsv, one row per skill, tier per layer/feature.
// Generated from real data (inventory.json + each family's own `structure` presence + the
// specs/ and REVIEWED registries) -- never hand-typed, so it can't drift from the code.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const lab = (p) => pathToFileURL(path.join(ROOT, "access-practice-lab/src", p)).href;
const C = path.join(ROOT, "access-practice-lab/content/mls");
const inv = JSON.parse(fs.readFileSync(path.join(C, "inventory.json"), "utf8"));

const { generate } = await import(lab("mls/families.js"));
const { mergeSkill } = await import(lab("mls/merge.js"));
const { REVIEWED } = await import(lab("math-language/bridge-cards.js"));

const content = new Map();
for (let g = 0; g <= 8; g++) {
  for (const s of JSON.parse(fs.readFileSync(path.join(C, `skills/g${g}.json`), "utf8")).skills)
    content.set(s.id, s);
}
const skills = inv.skills.map((s) => mergeSkill(s, content.get(s.id)));

const specsDir = path.join(ROOT, "access-practice-lab/src/math-language/specs");
const mappedSkillIds = new Set(
  fs
    .readdirSync(specsDir)
    .filter((f) => f.endsWith(".js"))
    .map((f) => f.replace(/\.js$/, "")),
);

const rows = [["skillId", "grade", "familyId", "layer0Source", "f4Reviewed", "f5Mapped"]];
for (const s of skills) {
  let layer0Source = "unknown";
  try {
    const p = generate(s.familyId, s.params || {}, { seed: 1, level: 1 });
    layer0Source = p.structure ? "native" : "adapter";
  } catch (e) {
    layer0Source = `generate-error: ${e.message}`;
  }
  rows.push([
    s.id,
    String(s.grade),
    s.familyId,
    layer0Source,
    REVIEWED.has(s.id) ? "yes" : "no",
    mappedSkillIds.has(s.id) ? "yes" : "no",
  ]);
}

const out = rows.map((r) => r.join("\t")).join("\n");
fs.writeFileSync(path.join(ROOT, "evidence/skills.tsv"), `${out}\n`);
console.log(`wrote evidence/skills.tsv: ${rows.length - 1} skills`);
const native = rows.slice(1).filter((r) => r[3] === "native").length;
const mapped = rows.slice(1).filter((r) => r[5] === "yes").length;
console.log(
  `native Layer 0: ${native}/${rows.length - 1}; F5 mapped: ${mapped}/${rows.length - 1}; F4 reviewed: 0/${rows.length - 1}`,
);

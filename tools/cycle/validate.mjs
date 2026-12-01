#!/usr/bin/env node
// Learning Cycle content gate: schema, alignment, teacher records, research registry and the synthetic learner
// profiles. Fails on any error. Flags (human review still pending) are printed and never fail the build.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import Ajv2020 from "ajv/dist/2020.js";
import { LESSON_IDS } from "../../access-practice-lab/src/cycle/model.js";
import { alignmentCheck, teacherCheck } from "./alignment.mjs";
import { runProfiles } from "./profiles.mjs";

export const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const CONTENT = join(ROOT, "access-practice-lab/content/cycle");
const DOCS = join(ROOT, "docs/language-page/learning-cycle");
const json = (file) => JSON.parse(readFileSync(file, "utf8"));

export const loadLesson = (id) => json(join(CONTENT, `${id}.json`));
export const loadTeacher = (id) => json(join(CONTENT, "teacher", `${id}.json`));

export async function context(lesson) {
  const { BCPSS_UNITS } = await import(join(ROOT, "data/bcpss-curriculum-seed.mjs"));
  const standards = json(join(ROOT, "data/ccss-standards.json"));
  const evidence = lesson.curriculum.evidence.find((f) => /lessons\/[^/]+\/config\.json$/.test(f));
  return {
    seedUnitIds: new Set(BCPSS_UNITS.map((u) => u.id)),
    mathStandards: standards.standards || standards,
    lessonConfig: evidence && existsSync(join(ROOT, evidence)) ? json(join(ROOT, evidence)) : null,
    fileExists: (f) => existsSync(join(ROOT, f)),
    basis: json(join(DOCS, "research-basis.json")),
  };
}

export function registryCheck() {
  const errors = [];
  const registry = json(join(DOCS, "sources.json"));
  const ids = new Set();
  for (const s of registry.sources) {
    if (ids.has(s.id)) errors.push(`sources.json: duplicate id ${s.id}`);
    ids.add(s.id);
    for (const key of ["title", "org", "url", "type", "usageRights", "limitations", "verification"])
      if (!String(s[key] ?? "").trim()) errors.push(`sources.json ${s.id}: missing ${key}`);
    if (!/^https:\/\//.test(s.url || "")) errors.push(`sources.json ${s.id}: url must be https`);
    if (!["page-read", "abstract-or-metadata-only", "not-reached"].includes(s.verification))
      errors.push(`sources.json ${s.id}: unknown verification state`);
  }
  for (const [key, list] of Object.entries(json(join(DOCS, "research-basis.json"))))
    if (Array.isArray(list))
      for (const id of list)
        if (!ids.has(id)) errors.push(`research-basis.json ${key}: ${id} is not in sources.json`);
  return errors;
}

export async function validateAll() {
  const errors = [...registryCheck()];
  const flags = [];
  const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
  const schema = ajv.compile(json(join(CONTENT, "lesson.schema.json")));
  for (const id of LESSON_IDS) {
    const lesson = loadLesson(id);
    if (!schema(lesson))
      for (const e of schema.errors.slice(0, 20))
        errors.push(
          `${id}: schema ${e.instancePath || "/"} ${e.message} ${JSON.stringify(e.params)}`,
        );
    else {
      const result = alignmentCheck(lesson, await context(lesson));
      errors.push(...result.errors);
      flags.push(...result.flags);
      errors.push(...teacherCheck(loadTeacher(id), lesson));
    }
  }
  const index = json(join(CONTENT, "demo-journey.json"));
  if (!/made up/i.test(index.label) || index.steps.some((s) => !s.short?.en))
    errors.push("demo-journey.json must say the learner is made up");
  if (!errors.length) errors.push(...runProfiles().failures);
  return { errors, flags };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { errors, flags } = await validateAll();
  for (const f of flags) console.log(`review pending · ${f}`);
  for (const e of errors) console.error(`FAIL ${e}`);
  console.log(
    errors.length
      ? `learning-cycle: ${errors.length} error(s)`
      : `learning-cycle: ${LESSON_IDS.length} lessons pass schema, alignment, teacher records, sources and profiles; ${flags.length} review item(s) pending.`,
  );
  process.exit(errors.length ? 1 : 0);
}

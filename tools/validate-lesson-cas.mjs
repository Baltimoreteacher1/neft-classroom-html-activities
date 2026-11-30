#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { lessonPath, loadLessonConfig, REPO_ROOT } from "./lib/curriculum-source.mjs";
import { registerFindings } from "./lib/family-spanish.mjs";
import { checkLessonGates } from "./lib/lesson-cas.mjs";

const id = process.argv[2] || "6-6";
const notesPath = join(REPO_ROOT, "data", "family-homework-notes", `${id}.json`);
const htmlPath = lessonPath(id, "homework.html");
const notes = JSON.parse(readFileSync(notesPath, "utf8"));
const html = readFileSync(htmlPath, "utf8");
const config = loadLessonConfig(id);
const errors = checkLessonGates({
  notes,
  html,
  config,
  lessonDir: lessonPath(id),
  repoRoot: REPO_ROOT,
  registerFindings,
});
if (errors.length) {
  console.error(`FAIL validate-lesson-cas ${id}: ${errors.length} issue(s)`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}
console.log(
  `PASS validate-lesson-cas ${id}: CAS, world, duplicate, bilingual, register, reading-level, link, and alt-text gates`,
);

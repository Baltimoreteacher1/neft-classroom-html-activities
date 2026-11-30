#!/usr/bin/env node
// Misconception Radar gate: every multiple-choice distractor of a radar lesson names a registered misconception,
// has EN and ES feedback, and every named pattern can be practised with three CAS-verified problems.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { choiceFeedbackSpanish } from "../scripts/lib/homework-problems.mjs";
import { lessonPath, loadLessonConfig, REPO_ROOT } from "./lib/curriculum-source.mjs";
import { checkLessonRadar, checkRegistry, loadRegistry, loadSidecar } from "./lib/radar.mjs";

const lessons = process.argv.slice(2).length ? process.argv.slice(2) : ["6-6"];
const taxonomy = JSON.parse(
  readFileSync(join(REPO_ROOT, "data/misconception-taxonomy.json"), "utf8"),
).taxonomy;
const registry = loadRegistry();
const errors = checkRegistry(registry, taxonomy);
for (const id of lessons) {
  const notes = JSON.parse(
    readFileSync(join(REPO_ROOT, "data", "family-homework-notes", `${id}.json`), "utf8"),
  );
  errors.push(
    ...checkLessonRadar({
      lessonId: id,
      notes,
      config: loadLessonConfig(id),
      sidecar: loadSidecar(id),
      registry,
      html: readFileSync(lessonPath(id, "homework.html"), "utf8"),
      spanishMap: choiceFeedbackSpanish,
    }),
  );
}
if (errors.length) {
  console.error(`FAIL validate-radar: ${errors.length} issue(s)`);
  for (const e of errors.slice(0, 80)) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(
  `PASS validate-radar ${lessons.join(", ")}: ${Object.keys(registry).length} named patterns, tags, EN/ES feedback, CAS mini-practice`,
);

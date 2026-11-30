#!/usr/bin/env node
// Wired into `npm run validate`: deterministic source, math, language, and story checks for the 6-6 pilot.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validateFamilyContentSource } from "../scripts/lib/family-content-validation.mjs";
import { lessonPath } from "./lib/curriculum-source.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE_PATH = join(ROOT, "data/family-practice-source/6-6.json");
const CONFIG_PATH = lessonPath("6-6", "config.json");
const FIXTURE_DIR = join(ROOT, "tools/fixtures/family-content-compiler");
const clone = (value) => JSON.parse(JSON.stringify(value));
const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));

function setPath(target, path, value) {
  const keys = path.split(".");
  const key = keys.pop();
  const parent = keys.reduce((node, part) => node[part], target);
  parent[key] = value;
}

export function verifyBrokenFixtures(source, fixtureDir = FIXTURE_DIR) {
  const files = readdirSync(fixtureDir)
    .filter((file) => file.endsWith(".json"))
    .sort();
  assert.ok(files.length >= 9, "every compiler gate needs a deliberately broken fixture");
  const covered = new Set();
  for (const file of files) {
    const fixture = readJson(join(fixtureDir, file));
    const broken = clone(source);
    for (const mutation of fixture.set || []) setPath(broken, mutation.path, mutation.value);
    const issues = validateFamilyContentSource(broken, {
      expectedStandard: readJson(CONFIG_PATH).standard,
    });
    assert.ok(
      issues.some((issue) => issue.code === fixture.expectedCode),
      `${fixture.id}: expected ${fixture.expectedCode}; got ${issues.map((issue) => issue.code).join(", ") || "no issues"}`,
    );
    covered.add(fixture.expectedCode);
  }
  for (const code of [
    "WORKED_STEP_MATH",
    "ANSWER_MATH",
    "LANGUAGE_PARITY",
    "ES_REGISTER_FAMILY",
    "ES_REGISTER_STUDENT",
    "REGISTER_TAG",
    "ES_REVIEW_STATUS",
    "LESSON_STANDARD",
    "DUPLICATE_PROMPT",
    "STORY_WORLD_MIXED",
  ])
    assert.ok(covered.has(code), `missing broken fixture for ${code}`);
  return files.length;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const source = readJson(SOURCE_PATH);
  const lessonConfig = readJson(CONFIG_PATH);
  const fixtureCount = verifyBrokenFixtures(source);
  console.log(`Self-test: ${fixtureCount} deliberately broken fixtures rejected.`);

  if (!process.argv.includes("--self-test-only")) {
    const issues = validateFamilyContentSource(source, { expectedStandard: lessonConfig.standard });
    if (issues.length) {
      for (const issue of issues) console.error(`${issue.code} ${issue.path}: ${issue.message}`);
      process.exitCode = 1;
    } else {
      console.log(`PASS validate-family-content-compiler: ${source.lessonId} ${source.standard}`);
    }
  }
}

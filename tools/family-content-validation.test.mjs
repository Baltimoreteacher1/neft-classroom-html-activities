import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { validateFamilyContentSource } from "../scripts/lib/family-content-validation.mjs";
import { loadLessonConfig } from "./lib/curriculum-source.mjs";
import { verifyBrokenFixtures } from "./validate-family-content-compiler.mjs";

const ROOT = process.cwd();
const source = JSON.parse(readFileSync(join(ROOT, "data/family-practice-source/6-6.json"), "utf8"));
const config = loadLessonConfig("6-6");

test("6-6 source passes exact math, language parity, register, prompt, and story gates", () => {
  assert.deepEqual(validateFamilyContentSource(source, { expectedStandard: config.standard }), []);
});

test("every deliberate compiler defect fixture is rejected by its named gate", () => {
  assert.equal(verifyBrokenFixtures(source), 10);
});

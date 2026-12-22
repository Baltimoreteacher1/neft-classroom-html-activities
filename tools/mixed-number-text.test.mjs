#!/usr/bin/env node
/**
 * mixed-number-text.test.mjs — a mixed number never loses its space.
 *
 * Build data writes two and a half as "2{1/2}". The plain-text converter dropped
 * the braces and nothing else, so ten small-group and catch-up lessons, and the
 * practice sheets and worksheets made from them, printed "21/2 in long".
 *
 * A scan for "21/2" cannot find this, because 21/2 is also a real improper
 * fraction ("7 × 3/2 = 21/2"). So each lesson's worked example is compared with
 * its own build data, which still says which numbers are mixed.
 */
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { strip } from "./lib/small-group-build.mjs";

const LESSONS = join(resolve(dirname(fileURLToPath(import.meta.url)), ".."), "lessons");
const MIXED = /(\d)\{(\d+\/\d+)\}/g;
/** Known, and waiting for Joel: Unit 10 is not edited without his say-so. */
const HELD = new Set(["10-6-group1"]);

assert.equal(strip("2{1/2} ÷ {1/4} = 10"), "2 1/2 ÷ 1/4 = 10");
assert.equal(strip("−1{3/4}"), "−1 3/4");
assert.equal(strip("7 × {3/2} = {21/2}"), "7 × 3/2 = 21/2", "an improper fraction is left alone");

function strings(node, out = []) {
  if (typeof node === "string") out.push(node);
  else if (node && typeof node === "object") for (const v of Object.values(node)) strings(v, out);
  return out;
}

let checked = 0;
const bad = [];
const held = new Set();
for (const id of readdirSync(LESSONS)) {
  const file = join(LESSONS, id, "config.json");
  if (!existsSync(file)) continue;
  const { build, conceptIntro } = JSON.parse(readFileSync(file, "utf8")).launch || {};
  const authored = strings(build).filter((s) => s.search(MIXED) >= 0);
  if (!authored.length || !conceptIntro) continue;
  checked++;
  const shown = strings(conceptIntro);
  for (const s of authored) {
    const collapsed = strip(s.replace(MIXED, "$1$2"));
    const hit = shown.find((line) => line.includes(collapsed));
    if (!hit) continue;
    if (HELD.has(id)) held.add(id);
    else bad.push(`${id}: ${hit}`);
  }
}

assert.ok(checked >= 10, `only ${checked} lessons had mixed numbers to check`);
assert.deepEqual(bad, [], "a worked example shows a mixed number without its space");
assert.deepEqual(held, HELD, "a held lesson is fixed now, so remove it from HELD");
console.log(`✓ mixed numbers keep their space in ${checked} lessons`);

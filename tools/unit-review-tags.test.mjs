#!/usr/bin/env node
// Unit review lesson tags: every tag names a current lesson, and the three copies
// (unit page, review hub, generator pack) agree with each other.
import assert from "node:assert/strict";
import vm from "node:vm";
import { loadUnit, make, readRoot, UNITS } from "./lib/review-page-loader.mjs";

const manifest = JSON.parse(readRoot("data/curriculum-manifest.json"));
const lessonsOf = (u) => new Set(manifest.lessons.filter((l) => l.unit === u).map((l) => l.id));
const hub = readRoot("curriculum/review-expeditions/index.html");

function hubUnit(u) {
  const a = hub.indexOf(`/* Unit ${u} —`);
  const b = hub.indexOf(`<script>rxCapture("u${u}");</script>`);
  assert.ok(a > 0 && b > a, `hub has a Unit ${u} block`);
  return hub.slice(a, b);
}

// `lesson: '6-7'` inside RX.SKILLS, keyed by skill id.
function skillLessons(source) {
  const start = source.indexOf("RX.SKILLS = {\n");
  const block = source.slice(start, source.indexOf("\n  };", start));
  const out = {};
  for (const m of block.matchAll(/^\s*'?([\w-]+)'?: \{.*?lesson: '([^']+)'/gm)) out[m[1]] = m[2];
  return out;
}

for (const u of UNITS) {
  const real = lessonsOf(u);
  const page = loadUnit(u);
  const { RX } = page;
  const isTag = (t) => real.has(t) || t === `Unit ${u}` || t === "Challenge";

  for (const [id, skill] of Object.entries(RX.SKILLS))
    assert.ok(isTag(skill.lesson), `u${u} skill ${id} has unknown lesson ${skill.lesson}`);
  for (const zone of RX.ZONES)
    for (const part of zone.lesson.split(" / "))
      assert.ok(isTag(part), `u${u} zone ${zone.id} has unknown lesson ${part}`);
  for (const word of RX.VOCAB || [])
    for (const t of word.lessons || [])
      assert.ok(isTag(t), `u${u} word ${word.term} has unknown lesson ${t}`);

  const pageSkills = Object.fromEntries(Object.entries(RX.SKILLS).map(([k, v]) => [k, v.lesson]));
  assert.deepEqual(skillLessons(hubUnit(u)), pageSkills, `u${u} hub skill tags match the page`);

  const before = new Map(RX.G.keys().map((k) => [k, make(page, k, 11).lesson]));
  for (const [key, lesson] of before) assert.ok(isTag(lesson), `u${u} ${key}: ${lesson}`);
  // The pack redefines the same generators; their tags must not differ.
  vm.runInContext(readRoot(`curriculum/review-expeditions/packs/u${u}.js`), page);
  for (const [key, lesson] of before)
    assert.equal(make(page, key, 11).lesson, lesson, `u${u} pack tag for ${key}`);
}

// Outliers moved: Lesson 2-6 is now multi-digit division.
const u2 = loadUnit(2).RX;
assert.equal(u2.SKILLS.outliers.lesson, "2-10");
assert.equal(u2.SKILLS["compare-dist"].lesson, "2-10");

console.log("unit-review-tags: all tags name current lessons; page, hub and packs agree");

// A word taught more than once in a unit carries one tier. Built lessons start their own words at tier 3, so a word that a
// hand-written lesson or the unit's cards already teach must keep that tier instead.
// Run: node --test tools/bcpss-lesson-tiers.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { loadLessons } from "../functions/_lib/bcpss/lessons.js";
import { loadStudio } from "../functions/_lib/bcpss/studio.js";

const tiersOf = async (unitId, term) => {
  const studio = await loadStudio(unitId);
  const lessons = (await loadLessons(unitId)).lessons;
  return new Set([
    ...studio.vocab.filter((v) => v.term.toLowerCase() === term).map((v) => v.tier),
    ...lessons.flatMap((l) =>
      l.vocab.filter((v) => v.term.toLowerCase() === term).map((v) => v.tier),
    ),
  ]);
};

test("a word a hand-written lesson teaches keeps its tier in the built lessons of the same unit", async () => {
  for (const [unitId, term] of [
    ["g3-ela-u1", "contrast"],
    ["g8-sci-u1", "constant"],
  ]) {
    const tiers = await tiersOf(unitId, term);
    assert.equal(tiers.size, 1, `${unitId} "${term}" has tiers ${[...tiers].join(", ")}`);
  }
});

test("a built lesson's new word with no earlier teaching still starts at tier 3", async () => {
  const lessons = (await loadLessons("gk-ela-u1")).lessons;
  const own = lessons.flatMap((l) => l.vocab.filter((v) => v.card));
  assert.ok(own.length > 0);
  assert.ok(own.some((v) => v.tier === 3));
});

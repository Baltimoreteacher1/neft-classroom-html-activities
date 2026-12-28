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

test("a lesson's own word takes its tier from the shared term bank; a word the bank lacks starts at tier 3", async () => {
  const { TERMS } = await import("../db/seeds/bcpss/v2/terms.mjs");
  const { resolveWord, bankTierOf } = await import("../functions/_lib/bcpss/lesson-generator.js");
  const own = (term) =>
    resolveWord("gk-ela-u1", { vocab: [] }, [term, "noun", "d", "e", "es", "none", "", "c"]);
  for (const tier of [1, 2, 3]) {
    const banked = TERMS.find((t) => t.tier === tier && /^[a-z]+$/.test(t.term));
    if (!banked) continue;
    assert.equal(own(banked.term).tier, tier, `"${banked.term}" keeps bank tier ${tier}`);
    assert.equal(own(banked.term.toUpperCase()).tier, tier, "the lookup ignores case");
  }
  assert.ok(
    TERMS.some((t) => t.tier !== 3),
    "the bank carries tiers other than 3, so this test can tell the bank from the default",
  );
  assert.equal(bankTierOf("zzqx not a real term"), undefined);
  assert.equal(own("zzqx").tier, 3);
});

test("an authored per-unit tier wins over the bank, and applies only in its own unit", async () => {
  const { LESSON_WORD_TIERS } = await import("../db/seeds/bcpss/v2/lesson-word-tiers.mjs");
  const { resolveWord, bankTierOf } = await import("../functions/_lib/bcpss/lesson-generator.js");
  const own = (unit, term) =>
    resolveWord(unit, { vocab: [] }, [term, "noun", "d", "e", "es", "none", "", "c"]).tier;
  const [unit, byTier] = Object.entries(LESSON_WORD_TIERS)[0];
  for (const [tier, words] of Object.entries(byTier))
    for (const word of words) assert.equal(own(unit, word), Number(tier), `${unit} "${word}"`);
  // The same word in a unit with no entry falls back to the bank, then tier 3.
  const word = Object.values(byTier).flat()[0];
  assert.equal(own("no-such-unit", word), bankTierOf(word) ?? 3);
});

test("every authored tier is 1, 2 or 3 and differs from what the bank or the default would give", async () => {
  const { LESSON_WORD_TIERS } = await import("../db/seeds/bcpss/v2/lesson-word-tiers.mjs");
  const { bankTierOf } = await import("../functions/_lib/bcpss/lesson-generator.js");
  for (const [unit, byTier] of Object.entries(LESSON_WORD_TIERS))
    for (const [tier, words] of Object.entries(byTier)) {
      assert.ok([1, 2, 3].includes(Number(tier)), `${unit} tier ${tier}`);
      for (const w of words)
        assert.notEqual(bankTierOf(w) ?? 3, Number(tier), `${unit} "${w}" repeats its fallback`);
    }
});

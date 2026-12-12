// BCPSS unit TWR sets (access-practice-lab/content/twr/units/<unitId>.json): fresh against their Writing Lab seeds,
// playable (the player's own setProblems), and about the unit's lessons — every question that names a lesson names
// one of that unit's lessons, every lesson is practised, and the wrong answers never also fit.
// Run: node --test tools/twr-unit-sets.test.mjs   Regenerate: node tools/build-twr-unit-sets.mjs
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { setProblems, writeComplete } from "../access-practice-lab/src/twr/model.js";
import { STRATEGIES } from "../access-practice-lab/src/twr/registry.js";
import { buildAll, OUT_DIR, splitSub, UNIT_STRATEGIES, unitSetId } from "./build-twr-unit-sets.mjs";

const files = readdirSync(OUT_DIR)
  .filter((f) => f.endsWith(".json"))
  .sort();
const packs = files.map((f) => JSON.parse(readFileSync(`${OUT_DIR}/${f}`, "utf8")));

test("unit sets are fresh: rerun node tools/build-twr-unit-sets.mjs after a Writing Lab seed changes", async () => {
  const built = await buildAll();
  assert.deepEqual(
    files,
    Object.keys(built)
      .sort()
      .map((id) => `${id}.json`),
  );
  for (const p of packs)
    assert.deepEqual(p, JSON.parse(JSON.stringify(built[p.unit.id])), p.unit.id);
});

test("every BCPSS unit has six playable sets, in learning order, with unique ids", () => {
  assert.equal(packs.length, 162);
  const seen = new Set();
  for (const p of packs) {
    assert.deepEqual(
      p.sets.map((s) => s.slug),
      UNIT_STRATEGIES,
      p.unit.id,
    );
    for (const s of p.sets) {
      assert.ok(STRATEGIES[s.slug], s.id);
      assert.equal(s.id, unitSetId(p.unit.id, s.slug));
      assert.ok(!seen.has(s.id), `duplicate ${s.id}`);
      seen.add(s.id);
      assert.deepEqual(setProblems(s), [], s.id);
      if (!s.write.say)
        assert.ok(writeComplete(s.write, s.write.model), `${s.id}: model meets its checklist`);
    }
  }
});

test("sets are about the unit's own lessons, and every lesson is practised", () => {
  for (const p of packs) {
    const titles = new Set(p.lessons.map((l) => l.title));
    assert.ok(titles.size >= 3, `${p.unit.id}: lessons`);
    for (const s of p.sets) {
      for (const it of s.items)
        if (it.lesson !== undefined) assert.ok(titles.has(it.lesson), `${s.id}: ${it.lesson}`);
      if (s.write.lesson !== undefined)
        assert.ok(titles.has(s.write.lesson), `${s.id}: write lesson`);
      for (const l of s.lessons) assert.ok(titles.has(l), `${s.id}: ${l}`);
    }
    for (const l of p.lessons) {
      assert.ok(l.sets.length > 0, `${p.unit.id}: "${l.title}" has no set`);
      for (const slug of l.sets)
        assert.ok(
          p.sets.find((s) => s.slug === slug).lessons.includes(l.title),
          `${p.unit.id}: ${l.title} -> ${slug}`,
        );
    }
  }
});

test("answer keys: options never repeat, the right answer is unique, no decoy can also fit", () => {
  const CONTRAST_CAPABLE = new Set(["while", "as", "whenever"]);
  for (const p of packs)
    for (const s of p.sets)
      for (const it of s.items) {
        const texts = it.options
          ? it.options.map((o) => o.text.toLowerCase())
          : it.parts
              .filter((x) => typeof x === "object")
              .flatMap((b) => b.options.map((o) => o.toLowerCase()));
        assert.equal(new Set(texts).size, texts.length, `${s.id}: ${it.prompt}`);
        if (it.kind === "blanks") {
          const blank = it.parts[0];
          const conj = blank.answer.toLowerCase();
          const decoys = blank.options
            .filter((o) => o !== blank.answer)
            .map((o) => o.toLowerCase());
          if (CONTRAST_CAPABLE.has(conj))
            assert.ok(!decoys.includes("although"), `${s.id}: ${conj} vs although`);
          if (conj === "since") assert.ok(!decoys.includes("because"), `${s.id}: since vs because`);
        }
      }
});

test("BBS items: each ending fits only its own joining word; the stem is the authored kernel", () => {
  for (const p of packs) {
    const bbs = p.sets.find((s) => s.slug === "because-but-so");
    for (const it of bbs.items) {
      assert.match(it.text, / because$|, but$|, so$/, bbs.id);
      assert.equal(it.options.length, 3);
    }
  }
});

test("clue-word splits keep the authored sentence whole", () => {
  const s = {
    conjunction: "before",
    model: "Before she adds the exact numbers, Zoe rounds each number.",
  };
  assert.deepEqual(splitSub(s), {
    lead: "Before she adds the exact numbers",
    rest: "Zoe rounds each number.",
  });
  assert.equal(splitSub({ conjunction: "if", model: "Because it rains, we stay in." }), null);
  for (const p of packs) {
    const c = p.sets.find((x) => x.slug === "conjunctions");
    for (const it of c.items.filter((x) => x.kind === "blanks"))
      assert.equal(`${it.parts[0].answer}${it.parts[1]}`, it.model, c.id);
  }
});

import assert from "node:assert/strict";
import test from "node:test";

import { evaluateResponse } from "../access-practice-lab/src/future-language/action-engine.js";
import { ALL_MISSIONS } from "../access-practice-lab/src/future-language/catalog.js";
import {
  blankCount,
  dropWord,
  echoMatch,
  echoSentences,
  fillFrame,
  frameParts,
  scanRounds,
  tileWords,
  timelineFrames,
} from "../access-practice-lab/src/future-language/power-tools.js";

test("frames split into blanks and fill into a clean sentence", () => {
  const f = "Put the plant in the ___ so it can ___. Make a ___ for friends.";
  assert.equal(blankCount(f), 3);
  assert.deepEqual(frameParts(f).length, 4);
  assert.equal(
    fillFrame(f, ["sun", "grow", "path"]),
    "Put the plant in the sun so it can grow. Make a path for friends.",
  );
  // Empty blanks drop out without leaving double spaces or a space before punctuation.
  assert.equal(fillFrame(f, ["sun"]), "Put the plant in the sun so it can. Make a for friends.");
  assert.equal(fillFrame("No blanks here.", []), "No blanks here.");
});

test("a tapped word fills an empty blank or adds to it", () => {
  assert.equal(dropWord("", "sun"), "sun");
  assert.equal(dropWord("  ", "sun"), "sun");
  assert.equal(dropWord("the warm", "sun"), "the warm sun");
});

test("every mission offers Word Tiles: a frame with blanks and its own words as tiles", () => {
  for (const m of ALL_MISSIONS) {
    if (m.system === "director") continue;
    assert.ok(blankCount(m.scaffolds.tier1.en) >= 1, `${m.id} tier-1 frame has no blank`);
    const tiles = tileWords(m);
    assert.ok(tiles.length >= 2, `${m.id} has fewer than 2 word tiles`);
    assert.equal(
      new Set(tiles.map((t) => t.toLowerCase())).size,
      tiles.length,
      `${m.id} repeats a tile`,
    );
  }
});

test("K mission: filling the blanks with its tiles produces words the engine credits", () => {
  const m = ALL_MISSIONS.find(
    (x) => x.gradeBand === "K" && x.scaffolds.tier1.en.startsWith("Put the plant"),
  );
  assert.ok(m, "K garden mission present");
  const sentence = fillFrame(m.scaffolds.tier1.en, ["sun", "grow", "path"]);
  const res = evaluateResponse(sentence, m, { attempt: 1 });
  assert.ok(res.contentScore > 0, "built sentence earns content credit");
});

test("echo match marks each target word once, order-free and punctuation-blind", () => {
  const r = echoMatch("Put the plant in the sun.", "the sun put plant");
  assert.equal(r.total, 6);
  assert.equal(r.hits, 4, "the second 'the' and 'in' did not come through");
  assert.deepEqual(
    r.words.map((w) => w.hit),
    [true, true, true, false, false, true],
  );
  assert.equal(echoMatch("Hello there", "").hits, 0);
  assert.equal(echoMatch("Dr. Lin's sensor", "doctor lin's sensor").hits, 2);
});

test("every mission has 1-4 echo sentences: complete, no blanks or ellipses", () => {
  for (const m of ALL_MISSIONS) {
    const list = echoSentences(m);
    assert.ok(list.length >= 1 && list.length <= 4, `${m.id} has ${list.length} echo sentences`);
    for (const s of list) {
      assert.ok(!s.includes("___") && !s.includes("..."), `${m.id}: ${s}`);
      assert.ok(
        !/["“”‘’']\s|\s["“”‘’']/.test(s),
        `${m.id}: echo sentence is a quoted fragment: ${s}`,
      );
      assert.ok(s.split(/\s+/).length >= 3, `${m.id} echo sentence too short: ${s}`);
    }
  }
});

test("a cue quoting two fragments is not offered as an echo sentence", () => {
  const m = {
    rubric: {
      languageFeatures: [{ modelCue: { en: "Use 'because' or 'so that' to give a reason." } }],
    },
    vocabulary: [{ word: "sun", example: { en: "Put the seed in the sun." } }],
  };
  assert.deepEqual(echoSentences(m), ["Put the seed in the sun."]);
});

test("Word Scan: one round per word, the answer is always a choice and moves position", () => {
  for (const m of ALL_MISSIONS) {
    const rounds = scanRounds(m);
    if ((m.vocabulary || []).length < 2) {
      assert.equal(rounds.length, 0);
      continue;
    }
    assert.equal(rounds.length, m.vocabulary.length, m.id);
    for (const r of rounds) {
      assert.ok(r.choices.includes(r.word), `${m.id}: ${r.word} missing from its choices`);
      assert.equal(new Set(r.choices).size, r.choices.length);
      assert.ok(r.def.en && r.def.es, `${m.id}: ${r.word} needs both definitions`);
    }
    if (rounds.length >= 3) {
      const positions = new Set(rounds.map((r) => r.choices.indexOf(r.word)));
      assert.ok(positions.size >= 2, `${m.id}: answer sits at one position every round`);
    }
  }
});

test("Time Machine keeps only real, changed steps in order", () => {
  assert.deepEqual(timelineFrames({}, ""), []);
  assert.deepEqual(
    timelineFrames({ initialDraft: "a b", revisedDraft: "a b" }, "c d").map((f) => f.id),
    ["first", "transfer"],
  );
  assert.deepEqual(
    timelineFrames({ initialDraft: "a", revisedDraft: "a b" }, "c").map((f) => f.id),
    ["first", "revised", "transfer"],
  );
});

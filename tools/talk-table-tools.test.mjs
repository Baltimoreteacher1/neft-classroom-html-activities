// Talk Table learning tools: sentence builder, talk path and week strip rules.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  addWord,
  blankCount,
  cleanFill,
  clearBlank,
  spokenSentence,
  starterParts,
  TALK_PATH,
  weekStrip,
} from "../access-practice-lab/src/lang/talk-tools.js";

const words = [{ en: "energy" }, { en: "tired" }, { en: "rest" }];
const starter = "We need sleep because ___. As a result, ___.";

test("starter blanks are counted and split", () => {
  assert.equal(blankCount(starter), 2);
  assert.deepEqual(starterParts("First ___, then ___."), ["First ", ", then ", "."]);
  assert.equal(blankCount("No blanks here."), 0);
});

test("words fill blanks in order, once each, and clear one at a time", () => {
  let fill = cleanFill([], starter, words);
  assert.deepEqual(fill, ["", ""]);
  assert.equal(spokenSentence(starter, fill), null);
  fill = addWord(fill, "energy");
  fill = addWord(fill, "energy");
  assert.deepEqual(fill, ["energy", ""]);
  fill = addWord(fill, "rest");
  assert.equal(spokenSentence(starter, fill), "We need sleep because energy. As a result, rest.");
  assert.deepEqual(addWord(fill, "tired"), fill, "a full sentence is left alone");
  assert.deepEqual(clearBlank(fill, 0), ["", "rest"]);
});

test("cleanFill drops words that are not on the card", () => {
  assert.deepEqual(cleanFill(["energy", "pizza"], starter, words), ["energy", ""]);
  assert.deepEqual(cleanFill("junk", starter, words), ["", ""]);
});

test("talk path has four ordered steps with both languages", () => {
  assert.equal(TALK_PATH.length, 4);
  for (const s of TALK_PATH) assert.ok(s.en && s.es && s.icon);
});

test("week strip covers seven days ending today", () => {
  const strip = weekStrip({ a: "2026-12-14", b: "2026-12-10", c: "2026-12-01" }, "2026-12-14");
  assert.deepEqual(
    strip.map((d) => d.iso),
    [
      "2026-12-08",
      "2026-12-09",
      "2026-12-10",
      "2026-12-11",
      "2026-12-12",
      "2026-12-13",
      "2026-12-14",
    ],
  );
  assert.deepEqual(
    strip.map((d) => d.talked),
    [false, false, true, false, false, false, true],
  );
  assert.equal(strip.filter((d) => d.today).length, 1);
});

test("every real card has blanks the builder can fill with its own words", () => {
  const data = JSON.parse(readFileSync("access-practice-lab/content/talk-table.json", "utf8"));
  let cards = 0;
  for (const band of Object.values(data.bands))
    for (const deck of Object.values(band))
      for (const c of deck) {
        cards++;
        const n = blankCount(c.starter[0]);
        assert.ok(n >= 1, `${c.id} has no blank in its starter`);
        assert.ok(c.words.length >= n, `${c.id} has fewer words than blanks`);
        let fill = cleanFill([], c.starter[0], c.words);
        for (const w of c.words) fill = addWord(fill, w.en);
        assert.ok(spokenSentence(c.starter[0], fill), `${c.id} cannot be completed`);
      }
  assert.ok(cards > 40);
});

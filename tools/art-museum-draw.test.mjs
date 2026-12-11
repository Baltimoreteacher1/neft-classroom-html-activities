// Draw-your-version upgrades: word bank, mirror, rainbow, art-word meter, stored words.
import assert from "node:assert/strict";
import test from "node:test";
import { BANDS_CONTENT } from "../access-practice-lab/src/art-museum/content.js";
import {
  addPlacedWord,
  CANVAS_W,
  clampPoint,
  cleanPlacedWords,
  meterLine,
  mirrorPoint,
  nextStickerSpot,
  rainbowColor,
  STAMPS,
  wordBank,
  wordMeter,
} from "../access-practice-lab/src/art-museum/draw-model.js";
import { cleanLab } from "../access-practice-lab/src/art-museum/model.js";

test("wordBank dedupes and keeps pictures and Spanish", () => {
  const b = wordBank([
    { en: "Sun", es: "sol", pic: "☀️" },
    { en: "sun", es: "x" },
    { en: "", es: "y" },
    null,
  ]);
  assert.deepEqual(b, [{ en: "Sun", es: "sol", pic: "☀️" }]);
});

test("every artwork has a word bank", () => {
  for (const band of Object.values(BANDS_CONTENT))
    for (const room of band.rooms)
      for (const a of room.artworks) assert.ok(wordBank(a.vocab).length >= 3, a.id);
});

test("mirror, clamp and rainbow", () => {
  assert.deepEqual(mirrorPoint({ x: 100, y: 7 }), { x: CANVAS_W - 100, y: 7 });
  assert.deepEqual(clampPoint(-5, 9999), { x: 0, y: 600 });
  assert.notEqual(rainbowColor(0), rainbowColor(1));
  assert.equal(rainbowColor(30), rainbowColor(0));
  for (let i = 0; i < 20; i++) {
    const s = nextStickerSpot(i);
    assert.ok(s.x >= 0 && s.x <= 800 && s.y >= 0 && s.y <= 600);
  }
  assert.ok(STAMPS.length >= 4);
});

test("placed words are clean and capped", () => {
  assert.deepEqual(addPlacedWord(["sun"], "Sun"), ["sun"]);
  assert.deepEqual(addPlacedWord([], " Barn "), ["barn"]);
  assert.deepEqual(cleanPlacedWords(["Sun", "sun", 4, "", "x".repeat(40)]), [
    "sun",
    "x".repeat(24),
  ]);
  let l = [];
  for (let i = 0; i < 30; i++) l = addPlacedWord(l, `w${i}`);
  assert.equal(l.length, 12);
});

test("meter counts written and placed words", () => {
  const bank = wordBank([{ en: "barn" }, { en: "cow" }, { en: "sun" }]);
  const m = wordMeter(bank, "I see the barn.", ["sun"], "k-farm");
  assert.deepEqual(m.used, ["barn", "sun"]);
  assert.deepEqual(m.missing, ["cow"]);
  assert.match(meterLine(m, "en"), /2 of 3/);
  const all = wordMeter(bank, "barn cow", ["sun"], "k-farm");
  assert.match(meterLine(all, "en"), /used them all/);
  assert.match(meterLine(all, "es"), /Usaste todas/);
});

test("cleanLab keeps drawn words", () => {
  const lab = cleanLab("K", {
    drawn: { "k-farm": { text: "hi", wrote: true, words: ["barn", 3] } },
  });
  assert.deepEqual(lab.drawn["k-farm"].words, ["barn"]);
  assert.deepEqual(cleanLab("K", { drawn: { "k-farm": { text: "x" } } }).drawn["k-farm"].words, []);
});

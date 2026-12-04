// Phonics studio: Sound Swap chains change exactly one sound per step, every offered block set contains the right
// answer once, every sound can be spoken, and Word-Builder words are well formed. No timer and no luck in any of it.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { kindOf } from "../access-practice-lab/src/early/ph-ui.js";
import { SOUNDS } from "../access-practice-lab/src/early/phonics.js";
import {
  PHONICS_LEVELS,
  tilePoolFor,
} from "../access-practice-lab/src/early/phonics-progression.js";
import {
  changedIndex,
  SWAP_CHAINS,
  swapChoices,
} from "../access-practice-lab/src/early/swap-content.js";

test("block colour: vowels, consonants, letter teams", () => {
  for (const g of ["a", "e", "i", "o", "u", "ai", "oa", "ee"]) assert.equal(kindOf(g), "vowel", g);
  for (const g of ["b", "m", "t", "x"]) assert.equal(kindOf(g), "cons", g);
  for (const g of ["sh", "ch", "th", "ck", "wh", "ng"]) assert.equal(kindOf(g), "team", g);
});

test("Sound Swap: every step changes exactly one sound and the unit list spells the word", () => {
  assert.ok(SWAP_CHAINS.length >= 6);
  for (const chain of SWAP_CHAINS) {
    assert.ok(chain.words.length >= 3, `${chain.id} has at least two swaps`);
    assert.ok(
      chain.bands.length > 0 && chain.title[1] && chain.focus[1],
      `${chain.id} bilingual labels`,
    );
    for (const w of chain.words) {
      assert.equal(w.units.join(""), w.word, `${w.word} units spell the word`);
      assert.ok(w.pic, `${w.word} has a picture`);
    }
    const spelled = chain.words.map((w) => w.word);
    assert.equal(new Set(spelled).size, spelled.length, `${chain.id} never repeats a word`);
    for (let i = 0; i < chain.words.length - 1; i++) {
      const at = changedIndex(chain.words[i], chain.words[i + 1]);
      assert.ok(at >= 0, `${chain.words[i].word} -> ${chain.words[i + 1].word} changes one sound`);
    }
  }
});

test("Sound Swap: the offered blocks hold the right one once, never the old sound, and are the same kind", () => {
  for (const chain of SWAP_CHAINS)
    for (let i = 0; i < chain.words.length - 1; i++) {
      const from = chain.words[i];
      const to = chain.words[i + 1];
      const at = changedIndex(from, to);
      const choices = swapChoices(from, at, to);
      const gs = choices.map((c) => c.g);
      assert.equal(gs.filter((g) => g === to.units[at]).length, 1, `${to.word}: right block once`);
      assert.ok(!gs.includes(from.units[at]), `${to.word}: the old sound is not offered`);
      assert.equal(new Set(gs).size, gs.length, `${to.word}: no repeated block`);
      assert.ok(gs.length >= 2, `${to.word}: a real choice`);
      for (const g of gs)
        assert.equal(kindOf(g), kindOf(to.units[at]), `${to.word}: ${g} is the same kind`);
      assert.deepEqual(swapChoices(from, at, to), choices, "choices are deterministic");
    }
});

test("every sound a child taps can be spoken without reading a letter name", () => {
  for (const chain of SWAP_CHAINS)
    for (const w of chain.words)
      for (const u of w.units) assert.ok(SOUNDS[u], `${w.word}: sound ${u}`);
  for (const lvl of PHONICS_LEVELS)
    for (const w of lvl.words)
      for (const g of w.graphemes) assert.ok(SOUNDS[g], `${w.word}: sound ${g}`);
});

test("Word-Builder: words spell from their graphemes, pools hold every grapheme and never spell the word in order", () => {
  for (const lvl of PHONICS_LEVELS) {
    assert.ok(lvl.words.length >= 10, `${lvl.id} has at least ten words`);
    for (const item of lvl.words) {
      assert.equal(item.graphemes.join(""), item.word, `${item.word} graphemes spell it`);
      assert.ok(item.pic && item.es, `${item.word} has a picture and a Spanish gloss`);
      const pool = tilePoolFor(item);
      for (const g of item.graphemes)
        assert.ok(
          pool.some((t) => t.g === g),
          `${item.word}: pool has ${g}`,
        );
      assert.ok(pool.length > item.graphemes.length, `${item.word}: has distractors`);
      const firstN = pool.slice(0, item.graphemes.length).map((t) => t.g);
      assert.notDeepEqual(firstN, item.graphemes, `${item.word}: tray does not spell the word`);
    }
  }
});

test("phonics studio source has no timer, countdown or luck", () => {
  for (const f of ["ph-ui.js", "swap.js", "swap-content.js", "phonics-progression.js"]) {
    const src = readFileSync(
      new URL(`../access-practice-lab/src/early/${f}`, import.meta.url),
      "utf8",
    );
    assert.ok(
      !/setTimeout|setInterval|Math\.random|countdown|seconds left/i.test(src),
      `${f}: no timer or luck`,
    );
  }
});

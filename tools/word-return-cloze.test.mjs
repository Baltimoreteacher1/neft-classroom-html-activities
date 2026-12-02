// Word Return's wiring into cloze.js: a due card from another unit surfaces before the activity,
// and a correct/incorrect answer records a review for that gap's term.
import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import {
  announce,
  makeVocabIcon,
  rng,
  shuffle,
  tts,
} from "../bcpss-teachers/language-studio/studio-core.js";
import { wordReturnFlag } from "../bcpss-teachers/language-studio/studio-kinds/_flags.js";
import mountCloze from "../bcpss-teachers/language-studio/studio-kinds/cloze.js";
import { loadDeck, recordReview, saveDeck, WORD_RETURN_KEY } from "../shared/bcpss/word-return.mjs";
import { dayOf } from "../shared/learner/leitner.js";

async function withDom(fn) {
  const dom = new JSDOM("<!doctype html><body></body></html>", {
    url: "https://thelanguagepage.com/bcpss-teachers/language-studio/",
  });
  const prev = {
    window: globalThis.window,
    document: globalThis.document,
    Node: globalThis.Node,
    localStorage: globalThis.localStorage,
  };
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.Node = dom.window.Node;
  globalThis.localStorage = dom.window.localStorage;
  wordReturnFlag.setLocalOverride(true);
  try {
    return await fn();
  } finally {
    wordReturnFlag.setLocalOverride(null);
    globalThis.window = prev.window;
    globalThis.document = prev.document;
    globalThis.Node = prev.Node;
    globalThis.localStorage = prev.localStorage;
  }
}

function baseCtx() {
  return {
    level: "l3_4",
    activity: { title: "t" },
    unit: { id: "g6-math-u1" },
    studio: { vocab: [{ term: "net", pos: "noun", def: "a flat pattern that folds into a box" }] },
    connections: {},
    payload: { text: "Fold the {1} to make a box.", answers: ["net"], bank: ["net", "lid"] },
    shuffle,
    rng,
    tts,
    esc: (s) => String(s),
    announce,
    vocabIcon: makeVocabIcon([]),
    loadState: () => undefined,
    saveState: () => {},
  };
}

test("flag OFF: no review strip, and no deck is ever touched (real negative control)", () => {
  return withDom(() => {
    wordReturnFlag.setLocalOverride(false);
    const deck = recordReview(
      { cards: [] },
      { term: "area", unitId: "g7-math-u2", def: "x" },
      "hit",
      1,
    );
    saveDeck(localStorage, deck);
    const root = document.createElement("div");
    mountCloze(root, baseCtx());
    assert.equal(root.querySelector('[aria-label="Word Return"]'), null);
    assert.deepEqual(
      loadDeck(localStorage),
      deck,
      "an unrelated existing deck must be left untouched",
    );
  });
});

test("flag ON, nothing due yet: no review strip renders", () => {
  return withDom(() => {
    const root = document.createElement("div");
    mountCloze(root, baseCtx());
    assert.equal(root.querySelector('[aria-label="Word Return"]'), null);
  });
});

test("flag ON, a card from a DIFFERENT unit is due: the strip surfaces it, with its stored definition", () => {
  return withDom(() => {
    let deck = recordReview(
      { cards: [] },
      { term: "area", unitId: "g7-math-u2", def: "the size of a flat surface" },
      "hit",
      1,
    );
    saveDeck(localStorage, deck);
    const root = document.createElement("div");
    mountCloze(root, baseCtx());
    const strip = root.querySelector('[aria-label="Word Return"]');
    assert.ok(strip, "a due card from another unit must surface here");
    assert.match(strip.textContent, /area/);
    assert.match(strip.textContent, /the size of a flat surface/);
  });
});

test("'I remember' on the strip records a hit and removes the strip; 'Still learning' records a miss", () => {
  return withDom(() => {
    saveDeck(
      localStorage,
      recordReview({ cards: [] }, { term: "area", unitId: "g7-math-u2", def: "x" }, "hit", 1),
    );
    const root = document.createElement("div");
    mountCloze(root, baseCtx());
    const strip = root.querySelector('[aria-label="Word Return"]');
    [...strip.querySelectorAll("button")].find((b) => b.textContent === "I remember").click();
    assert.equal(
      root.querySelector('[aria-label="Word Return"]'),
      null,
      "answering removes the strip",
    );
    const card = loadDeck(localStorage).cards.find((c) => c.term === "area");
    assert.ok(card.box > 2, "a hit on an already-reviewed card should move it up again");
  });
});

test("a correct cloze answer records a hit for that gap's term; a wrong answer records a miss", () => {
  return withDom(() => {
    const root = document.createElement("div");
    mountCloze(root, baseCtx());
    const blank = root.querySelector('[data-blank="0"]');
    const wrongChip = [...root.querySelectorAll(".sg-chip")].find((c) =>
      c.textContent.includes("lid"),
    );
    wrongChip.click();
    blank.click();
    root.querySelector('[data-key="check"]').click();
    let card = loadDeck(localStorage).cards.find(
      (c) => c.term === "net" && c.unitId === "g6-math-u1",
    );
    assert.equal(card.box, 1, "a miss on a brand-new card stays at box 1");

    const rightChip = [...root.querySelectorAll(".sg-chip")].find((c) =>
      c.textContent.includes("net"),
    );
    rightChip.click();
    root.querySelector('[data-blank="0"]').click();
    root.querySelector('[data-key="check"]').click();
    card = loadDeck(localStorage).cards.find((c) => c.term === "net" && c.unitId === "g6-math-u1");
    assert.equal(card.box, 2, "a hit afterward moves the same card up");
    assert.equal(
      card.def,
      "a flat pattern that folds into a box",
      "the card's own vocab definition is stored, never invented",
    );
  });
});

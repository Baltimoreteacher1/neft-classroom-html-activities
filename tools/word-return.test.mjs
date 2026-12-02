import assert from "node:assert/strict";
import { test } from "node:test";
import { wordReturnFlag } from "../bcpss-teachers/language-studio/studio-kinds/_flags.js";
import {
  dueCard,
  loadDeck,
  recordReview,
  saveDeck,
  WORD_RETURN_KEY,
} from "../shared/bcpss/word-return.mjs";

function fakeStore() {
  const data = new Map();
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
  };
}

test("loadDeck: empty/missing/corrupt storage all return an empty deck, never throw", () => {
  assert.deepEqual(loadDeck(fakeStore()), { cards: [] });
  const bad = fakeStore();
  bad.setItem(WORD_RETURN_KEY, "{not json");
  assert.deepEqual(loadDeck(bad), { cards: [] });
  assert.deepEqual(loadDeck(null), { cards: [] });
});

test("recordReview: first review of a term creates a box-1 card with its definition stored once", () => {
  const deck = recordReview(
    { cards: [] },
    { term: "net", unitId: "g6-math-u1", def: "a flat pattern" },
    "hit",
    10,
  );
  assert.equal(deck.cards.length, 1);
  assert.equal(deck.cards[0].box, 2, "a hit on a brand-new box-1 card moves it to box 2");
  assert.equal(deck.cards[0].def, "a flat pattern");
});

test("recordReview: a miss on an existing card returns it to box 1, regardless of prior box", () => {
  let deck = { cards: [] };
  deck = recordReview(deck, { term: "net", unitId: "g6-math-u1", def: "x" }, "easy", 1);
  deck = recordReview(deck, { term: "net", unitId: "g6-math-u1" }, "easy", 1);
  assert.ok(deck.cards[0].box > 1);
  deck = recordReview(deck, { term: "net", unitId: "g6-math-u1" }, "miss", 1);
  assert.equal(deck.cards[0].box, 1);
});

test("recordReview: the same term in two different units is two separate cards (cross-unit, not merged)", () => {
  let deck = { cards: [] };
  deck = recordReview(deck, { term: "area", unitId: "g6-math-u1", def: "..." }, "hit", 1);
  deck = recordReview(deck, { term: "area", unitId: "g7-math-u3", def: "..." }, "hit", 1);
  assert.equal(deck.cards.length, 2);
});

test("dueCard: nothing due yet returns null, never invents a card", () => {
  const deck = recordReview(
    { cards: [] },
    { term: "net", unitId: "g6-math-u1", def: "x" },
    "hit",
    10,
  );
  assert.equal(dueCard(deck, 10), null); // box 2 is due at day 11, not day 10
});

test("dueCard: a card due today surfaces across grades, carrying its stored definition", () => {
  const deck = recordReview(
    { cards: [] },
    { term: "net", unitId: "g6-math-u1", def: "a flat pattern" },
    "hit",
    1,
  );
  const found = dueCard(deck, 3); // box 2's interval is 2 days: due day 3
  assert.ok(found);
  assert.equal(found.term, "net");
  assert.equal(found.def, "a flat pattern");
});

test("roundtrip through saveDeck/loadDeck preserves cards exactly", () => {
  const store = fakeStore();
  const deck = recordReview(
    { cards: [] },
    { term: "net", unitId: "g6-math-u1", def: "x" },
    "hit",
    1,
  );
  saveDeck(store, deck);
  assert.deepEqual(loadDeck(store), deck);
});

test("flag: word_return ships dark (default false), override wins when passed", () => {
  assert.equal(wordReturnFlag.isEnabled(), false);
  assert.equal(wordReturnFlag.isEnabled({ word_return: true }), true);
});

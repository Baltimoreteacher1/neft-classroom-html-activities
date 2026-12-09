// Word Parts Rive mapping (access-practice-lab/src/lang/word-parts-rive.js): the view model follows Word Builder's
// own round state and checks; a non-word never lights the plate and never removes a part.
// Run: node --test tools/word-parts-rive.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import {
  outcomeTriggers,
  partValues,
  snapshot,
  wordIsReal,
} from "../access-practice-lab/src/lang/word-parts-rive.js";
import { keyOf } from "../access-practice-lab/src/vocab-academy/games/morph-records.js";
import {
  buildBuilder,
  judgeBuild,
  toggleChip,
} from "../access-practice-lab/src/vocab-academy/games/word-builder.js";

const part = (form, type, meaning = "") => ({ k: `${type}:${form}`, form, type, meaning });
const rec = (word, gloss, ...parts) => ({ word, wordId: word, gloss, parts });
const RECS = [
  rec("unhappy", "not happy", part("un", "prefix", "not"), part("happy", "base")),
  rec("rebuild", "build again", part("re", "prefix", "again"), part("build", "base")),
  rec("helpful", "giving help", part("help", "base"), part("ful", "suffix", "full of")),
  rec("unkind", "not kind", part("un", "prefix", "not"), part("kind", "base")),
];
const rng = { shuffle: (a) => [...a] };
const POOL = { band: "upper-elem", all: [], id: "t" };
const valid = new Map(RECS.map((r) => [keyOf(r.parts), r]));
const rounds = () => buildBuilder(POOL, RECS, rng, { count: 3 });
const buildRound = () => rounds().find((r) => r.mode === "build");

test("an untouched build round maps to empty slots and no real word", () => {
  const r = buildRound();
  assert.deepEqual(partValues(r), {
    slotsTotal: 2,
    slot1Filled: 0,
    slot2Filled: 0,
    slot3Filled: 0,
    wordReal: false,
  });
});

test("placing parts fills slots one at a time; the plate stays dark until the game checks", () => {
  const r = buildRound();
  const before = snapshot(r);
  toggleChip(r, r.rec.parts[0].k);
  assert.deepEqual(outcomeTriggers(before, snapshot(r)), ["place"]);
  assert.equal(partValues(r).slot1Filled, 1);
  assert.equal(partValues(r).slot2Filled, 0);
  toggleChip(r, r.rec.parts[1].k);
  assert.equal(judgeBuild(r, valid).kind, "target");
  assert.equal(partValues(r).wordReal, false, "full slots alone never light the plate");
});

test("a real word lights the plate only after the game's own check", () => {
  const r = buildRound();
  for (const p of r.rec.parts) toggleChip(r, p.k);
  r.done = true; // what the Check click sets for judgeBuild kind "target"
  assert.equal(wordIsReal(r), true);
  assert.equal(partValues(r).wordReal, true);
});

test("a different real word (judgeBuild 'real', shown as an info message) also lights it", () => {
  const r = buildRound();
  r.slots = RECS[3].parts.map((p) => p.k); // un + kind: real, but not this round's target
  assert.equal(judgeBuild(r, valid).kind, "real");
  r.msg = { kind: "info", text: "unkind is a real word" };
  assert.equal(partValues(r).wordReal, true);
});

test("negative: a non-word never sets wordReal, fires notAWord, and loses nothing", () => {
  const r = buildRound();
  r.slots = ["base:happy", "prefix:un"]; // reversed: not in the data
  assert.equal(judgeBuild(r, valid).kind, "none");
  const before = snapshot(r);
  r.msg = { kind: "retry", text: "not a word people use" }; // what the Check click sets
  assert.deepEqual(outcomeTriggers(before, snapshot(r)), ["notAWord"]);
  const v = partValues(r);
  assert.equal(v.wordReal, false);
  assert.equal(v.slot1Filled + v.slot2Filled, 2, "both parts stay in their slots");
});

test("changing a slot clears the message, so the plate goes dark again", () => {
  const r = buildRound();
  r.slots = RECS[3].parts.map((p) => p.k);
  r.msg = { kind: "info", text: "real" };
  assert.equal(partValues(r).wordReal, true);
  r.msg = null; // the click handler does this on any slot change
  toggleChip(r, r.slots[0]);
  assert.equal(partValues(r).wordReal, false);
});

test("Clear (all slots empty) fires reset; taking out one of two parts fires nothing", () => {
  const r = buildRound();
  for (const p of r.rec.parts) toggleChip(r, p.k);
  let before = snapshot(r);
  toggleChip(r, r.rec.parts[0].k);
  assert.deepEqual(outcomeTriggers(before, snapshot(r)), []);
  before = snapshot(r);
  r.slots = r.slots.map(() => "");
  assert.deepEqual(outcomeTriggers(before, snapshot(r)), ["reset"]);
  assert.equal(partValues(r).slotsTotal, 2);
});

test("a predict round shows all slots filled but lights the plate only when revealed", () => {
  const r = rounds().find((x) => x.mode === "predict");
  assert.ok(r, "round 2 is a predict round");
  assert.equal(partValues(r).slot1Filled + partValues(r).slot2Filled, 2);
  assert.equal(partValues(r).wordReal, false);
  r.mc.done = true;
  assert.equal(partValues(r).wordReal, true);
});

test("slots are capped at three and a different round fires nothing", () => {
  const r = { i: 0, slots: ["a", "b", "c", "d"], mode: "build", msg: null };
  assert.equal(partValues(r).slotsTotal, 3);
  assert.deepEqual(
    outcomeTriggers(snapshot({ ...r, i: 0 }), snapshot({ ...r, i: 1, msg: { kind: "retry" } })),
    [],
  );
  assert.deepEqual(partValues(null), {
    slotsTotal: 0,
    slot1Filled: 0,
    slot2Filled: 0,
    slot3Filled: 0,
    wordReal: false,
  });
});

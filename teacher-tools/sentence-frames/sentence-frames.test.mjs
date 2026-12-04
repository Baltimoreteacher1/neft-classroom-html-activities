import assert from "node:assert/strict";
import { BANDS, FUNCTIONS } from "./frames-data.js";
import {
  BLANK,
  fillFrame,
  normalizeSet,
  parseWords,
  suggestedBank,
  suggestedFrames,
  toText,
  upsertSet,
} from "./frames-logic.js";

// Every function has frames and words for every band.
assert.equal(FUNCTIONS.length, 8);
for (const f of FUNCTIONS) {
  for (const b of BANDS) {
    const cell = f.bands[b.id];
    assert.ok(cell?.frames.length >= 4, `${f.id} ${b.id} frames`);
    assert.ok(cell.words.length >= 5, `${f.id} ${b.id} words`);
    for (const t of cell.frames) assert.match(t, /____|\{/, `${f.id} ${b.id} "${t}" has a blank or slot`);
  }
}

// Slots never follow a/an/this/each/one, and a slot that opens a frame never precedes a singular verb.
const SLOT = /\{(topic|w1|w2)\}/g;
const BAD_BEFORE = /\b(a|an|this|that|each|every|one|another)\s*$/i;
const BAD_AFTER = /^\s+(is|was|has|does|goes|makes|looks|shows|feels|tastes|grows)\b/i;
for (const f of FUNCTIONS) {
  for (const b of BANDS) {
    for (const t of f.bands[b.id].frames) {
      for (const m of t.matchAll(SLOT)) {
        assert.ok(!BAD_BEFORE.test(t.slice(0, m.index)), `article before slot: ${t}`);
        const asSubject = t.slice(0, m.index).trim() === "";
        assert.ok(
          !(asSubject && BAD_AFTER.test(t.slice(m.index + m[0].length))),
          `singular verb after a subject slot: ${t}`,
        );
      }
    }
  }
}

// Band progression: frames get longer from 1-2 to 5-6 on average.
const avgLen = (b) => {
  const all = FUNCTIONS.flatMap((f) => f.bands[b].frames);
  return all.reduce((n, t) => n + t.length, 0) / all.length;
};
assert.ok(avgLen("1-2") < avgLen("3-4") && avgLen("3-4") < avgLen("5-6"));

// Words and filling.
assert.deepEqual(parseWords("ice, Water; melts\nice, "), ["ice", "Water", "melts"]);
assert.equal(parseWords(Array.from({ length: 40 }, (_, i) => `w${i}`).join(",")).length, 24);
assert.equal(fillFrame("One difference between {w1} and {w2} is ____.", { words: ["ice", "water"] }), "One difference between ice and water is ____.");
assert.equal(fillFrame("About {topic} and {w1}.", {}), `About ${BLANK} and ${BLANK}.`);
assert.equal(fillFrame("{w1} and {w2} are alike.", { words: ["ice", "water"] }), "Ice and water are alike.");

const frames = suggestedFrames({ fn: "compare", band: "3-4", topic: "States of matter", words: ["ice", "water"] });
assert.ok(frames.some((f) => f.startsWith("Ice and water are alike")), "starts with a capital");
assert.ok(frames.every((f) => !f.includes("{")));

const bank = suggestedBank({ fn: "compare", band: "3-4", words: ["ice", "Both"] });
assert.equal(bank[0], "ice");
assert.equal(bank.filter((w) => w.toLowerCase() === "both").length, 1, "bank is deduped, case-insensitive");

// Text export.
const text = toText({ title: "Compare", frames: ["A ____.", "  "], bank: ["x", "y"] });
assert.equal(text, "Compare\n\n- A ____.\n\nWord bank: x, y");

// Saved sets: bad input is normalized, never throws.
const s = normalizeSet({ fn: "nope", band: "9", frames: ["a", "", 5], bank: "oops", words: ["a", "a"] });
assert.equal(s.fn, "describe");
assert.equal(s.band, "3-4");
assert.deepEqual(s.frames, ["a", "5"]);
assert.deepEqual(s.bank, []);
assert.deepEqual(s.words, ["a"]);
assert.ok(s.id && s.name);

let sets = [];
for (let i = 0; i < 40; i++) sets = upsertSet(sets, normalizeSet({ id: `s${i}` })).sets;
assert.equal(sets.length, 40);
assert.equal(upsertSet(sets, normalizeSet({ id: "extra" })).full, true);
assert.equal(upsertSet(sets, normalizeSet({ id: "s3", name: "renamed" })).sets[0].name, "renamed");
console.log("sentence-frames tests passed");

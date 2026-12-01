import assert from "node:assert/strict";
import { test } from "node:test";
import {
  closeCallWordsEnabled,
  CLOSE_CALL_SETS,
  scoreChoice,
  visibleCloseCallSets,
} from "../shared/bcpss/close-call-words.mjs";

test("flag: bcpss_close_call_words ships dark (default false), override wins when passed", () => {
  assert.equal(closeCallWordsEnabled(), false);
  assert.equal(closeCallWordsEnabled(true), true);
  assert.equal(closeCallWordsEnabled(false), false);
});

test("every authored set starts unreviewed (the human sign-off precondition, not just the flag)", () => {
  assert.ok(CLOSE_CALL_SETS.length > 0);
  for (const set of CLOSE_CALL_SETS) assert.equal(set.reviewed, false);
});

test("visibleCloseCallSets: nothing shows until a human marks a set reviewed (negative control)", () => {
  assert.deepEqual(visibleCloseCallSets(CLOSE_CALL_SETS), []);
});

test("visibleCloseCallSets: a human-reviewed set (simulated by a reviewed copy) does show", () => {
  const reviewedCopy = CLOSE_CALL_SETS.map((s) => ({ ...s, reviewed: true }));
  assert.equal(visibleCloseCallSets(reviewedCopy).length, CLOSE_CALL_SETS.length);
});

test("scoreChoice: only the one word marked more precise scores correct", () => {
  const set = CLOSE_CALL_SETS.find((s) => s.id === "flat-plane");
  assert.equal(scoreChoice(set, "plane"), true);
  assert.equal(scoreChoice(set, "flat"), false);
});

test("scoreChoice negative control: a malformed set never silently scores correct", () => {
  assert.equal(scoreChoice({}, "plane"), false);
  assert.equal(scoreChoice(null, "plane"), false);
});

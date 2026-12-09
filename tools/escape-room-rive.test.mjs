// Escape Room gate-machine mapping (access-practice-lab/src/games/escape-room-rive.js): the machine follows the
// game's own round; a wrong key jams it and never advances anything; a solved key unlocks; a new round resets.
// Run: node --test tools/escape-room-rive.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { judge, newRound } from "../access-practice-lab/src/games/engine.js";
import escapeRoom from "../access-practice-lab/src/games/escape-room.js";
import {
  gateProgress,
  gateStatus,
  gateValues,
  gateWords,
} from "../access-practice-lab/src/games/escape-room-rive.js";

const env = {
  def: { id: "escape-room" },
  band: "3-5",
  I: { T: (en) => en },
  report() {},
  use() {},
};
const check = (rs, ok) => judge(rs, ok, env, { id: "t", skill: "t" });

test("an untouched round is locked (the gears turn, waiting for a key)", () => {
  assert.equal(gateStatus(newRound()), "locked");
  assert.equal(gateStatus(undefined), "locked");
});

test("a wrong key jams the machine and does not advance the game", () => {
  const rs = newRound();
  check(rs, false);
  assert.equal(rs.status, "retry");
  assert.equal(gateStatus(rs), "jammed");
  const p = escapeRoom.progress({ rounds: [{ rs }], i: 0 });
  assert.deepEqual(p, { done: 0, total: 1 });
  assert.equal(gateValues(rs, p).progress, 0);
});

test("a hint alone does not jam the machine", () => {
  const rs = newRound();
  rs.h = 1;
  assert.equal(gateStatus(rs), "locked");
});

test("a right key after a wrong one unlocks (recoverable)", () => {
  const rs = newRound();
  check(rs, false);
  check(rs, true);
  assert.equal(gateStatus(rs), "unlocked");
});

test("a right key first time unlocks", () => {
  const rs = newRound();
  check(rs, true);
  assert.equal(gateStatus(rs), "unlocked");
});

test("two wrong keys reveal the answer: the door stays jammed, never unlocked", () => {
  const rs = newRound();
  check(rs, false);
  check(rs, false);
  assert.equal(rs.status, "revealed");
  assert.equal(gateStatus(rs), "jammed");
});

test("a new round resets to locked", () => {
  const a = newRound();
  check(a, false);
  assert.equal(gateStatus(newRound()), "locked");
});

test("progress is chambers finished / total, clamped", () => {
  assert.equal(gateProgress({ done: 1, total: 4 }), 0.25);
  assert.equal(gateProgress({ done: 9, total: 4 }), 1);
  assert.equal(gateProgress({ done: 0, total: 0 }), 0);
  assert.equal(gateProgress(undefined), 0);
});

test("fallback words follow the same states, EN and ES", () => {
  const rs = newRound();
  assert.match(gateWords(rs)[0], /engaged/);
  check(rs, false);
  assert.match(gateWords(rs)[0], /Jammed/);
  assert.match(gateWords(rs)[1], /Atascada/);
  check(rs, true);
  assert.match(gateWords(rs)[0], /unlocked/);
});

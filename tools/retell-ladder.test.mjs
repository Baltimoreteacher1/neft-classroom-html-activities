import assert from "node:assert/strict";
import { test } from "node:test";
import {
  allRungsForUnit,
  recordRung,
  retellLadderEnabled,
  RUNGS,
  rungFor,
} from "../shared/bcpss/retell-ladder.mjs";

function fakeStore() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, v),
  };
}

test("flag: bcpss_retell_ladder ships dark (default false), override wins when passed", () => {
  assert.equal(retellLadderEnabled(), false);
  assert.equal(retellLadderEnabled(true), true);
  assert.equal(retellLadderEnabled(false), false);
});

test("recordRung + rungFor: round-trips the real rung name, not a guessed one", () => {
  const store = fakeStore();
  recordRung("g6-math-u1", "listen-1", 0, store);
  assert.equal(rungFor("g6-math-u1", "listen-1", store), "retell");
  recordRung("g6-math-u1", "listen-1", 2, store);
  assert.equal(rungFor("g6-math-u1", "listen-1", store), "add_reason");
});

test("recordRung never lowers a previously-reached rung (a later shorter attempt doesn't erase progress)", () => {
  const store = fakeStore();
  recordRung("g6-math-u1", "listen-1", 2, store);
  recordRung("g6-math-u1", "listen-1", 0, store);
  assert.equal(rungFor("g6-math-u1", "listen-1", store), "add_reason");
});

test("recordRung negative control: missing unitId/itemId records nothing, never throws", () => {
  const store = fakeStore();
  assert.equal(recordRung(null, "x", 1, store), null);
  assert.equal(recordRung("u1", null, 1, store), null);
  assert.equal(rungFor("u1", "x", store), null);
});

test("recordRung clamps an out-of-range rung index instead of storing a bogus value", () => {
  const store = fakeStore();
  recordRung("u1", "i1", 99, store);
  assert.equal(rungFor("u1", "i1", store), RUNGS[RUNGS.length - 1]);
  recordRung("u2", "i1", -5, store);
  assert.equal(rungFor("u2", "i1", store), RUNGS[0]);
});

test("rungFor negative control: corrupt or missing storage returns null, never throws", () => {
  const badStore = { getItem: () => "{not json", setItem: () => {} };
  assert.equal(rungFor("u1", "i1", badStore), null);
  assert.equal(rungFor("u1", "i1", fakeStore()), null);
});

test("allRungsForUnit: the documented shape a future Language Snapshot would read", () => {
  const store = fakeStore();
  recordRung("g6-math-u1", "listen-1", 1, store);
  recordRung("g6-math-u1", "listen-2", 2, store);
  recordRung("g7-math-u1", "listen-1", 2, store); // a different unit — must not leak in
  const rows = allRungsForUnit("g6-math-u1", store);
  assert.equal(rows.length, 2);
  assert.ok(rows.every((r) => typeof r.reachedAt === "number"));
  assert.deepEqual(
    rows.map((r) => r.itemId).sort(),
    ["listen-1", "listen-2"],
  );
});

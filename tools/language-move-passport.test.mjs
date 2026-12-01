import assert from "node:assert/strict";
import { test } from "node:test";
import {
  hasStamp,
  recordStamp,
  stampCount,
  stampId,
  transfersFor,
} from "../shared/bcpss/language-move-passport.mjs";

test("transfersFor: returns the unit's real transfer array", () => {
  const detail = { cross_subject_transfers: [{ unit_id: "g6-ss-u4", move_name: "Justify" }] };
  assert.deepEqual(transfersFor(detail), detail.cross_subject_transfers);
});

test("transfersFor negative control: a unit with none returns [], never invented", () => {
  assert.deepEqual(transfersFor({}), []);
  assert.deepEqual(transfersFor({ cross_subject_transfers: null }), []);
  assert.deepEqual(transfersFor(null), []);
});

test("stampId: stable and distinct per unit+transfer pair", () => {
  const t = { unit_id: "g6-ss-u4", move_name: "Justify a Solution or Strategy" };
  const id1 = stampId("g6-math-u1", t);
  const id2 = stampId("g6-math-u1", t);
  assert.equal(id1, id2);
  assert.notEqual(id1, stampId("g6-math-u2", t));
});

test("recordStamp: adds a new stamp once; hasStamp/stampCount reflect it", () => {
  let passport = {};
  assert.equal(hasStamp(passport, "x"), false);
  passport = recordStamp(passport, "x", { move: "Justify" });
  assert.equal(hasStamp(passport, "x"), true);
  assert.equal(stampCount(passport), 1);
});

test("recordStamp negative control: collecting the same stamp twice never duplicates or overwrites its timestamp", () => {
  let passport = recordStamp({}, "x");
  const firstTime = passport.stamps.x.t;
  passport = recordStamp(passport, "x", { move: "different" });
  assert.equal(passport.stamps.x.t, firstTime);
  assert.equal(stampCount(passport), 1);
});

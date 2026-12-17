import assert from "node:assert/strict";
import { test } from "node:test";
import {
  HERO_ROLES,
  heroHarborValues,
  heroMotionAllowed,
  heroRoleFor,
} from "../access-practice-lab/src/hero-harbor-state.js";
import { AUDIENCE_DOORS } from "../access-practice-lab/src/views/home-audience.js";

test("the first five audience doors map to the contract's numbers, in order", () => {
  assert.deepEqual(
    AUDIENCE_DOORS.slice(0, 5).map((d) => heroRoleFor(d.id)),
    [1, 2, 3, 4, 5],
  );
  assert.equal(Object.keys(HERO_ROLES).length, 5);
});

test("doors added after the contract's five (Bridge City) draw no hero role", () => {
  for (const d of AUDIENCE_DOORS.slice(5)) assert.equal(heroRoleFor(d.id), 0, d.id);
});

test("non-role doors and junk map to 0", () => {
  for (const id of ["search", "bcpss", "tour", "", undefined, null, 3, "toString", "__proto__"])
    assert.equal(heroRoleFor(id), 0, String(id));
});

test("beam is on only while a role is hovered", () => {
  assert.deepEqual(heroHarborValues(0), { hoverRole: 0, beam: false });
  assert.deepEqual(heroHarborValues(4), { hoverRole: 4, beam: true });
  assert.deepEqual(heroHarborValues(5), { hoverRole: 5, beam: true });
});

test("out-of-range or non-integer roles fall back to none", () => {
  for (const r of [-1, 6, 2.5, Number.NaN, "3", null, undefined])
    assert.deepEqual(heroHarborValues(r), { hoverRole: 0, beam: false }, String(r));
});

test("Comfort calm motion and low data keep the static hero", () => {
  assert.equal(heroMotionAllowed(), true);
  assert.equal(heroMotionAllowed({ calmMotion: true }), false);
  assert.equal(heroMotionAllowed({ lowData: true }), false);
});

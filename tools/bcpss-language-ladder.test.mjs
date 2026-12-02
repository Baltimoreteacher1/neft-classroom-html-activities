// Language Ladder + Words That Travel: derived views over all 162 BCPSS units. Every unit must resolve,
// ladders must be ordered and consistent with their neighbours, and the word history must agree with the term bank.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  BCPSS_UNITS,
  LANGUAGE_BLUEPRINTS,
  UNIT_CONNECTIONS,
} from "../data/bcpss-curriculum-seed.mjs";
import { TERMS } from "../db/seeds/bcpss/v2/terms.mjs";
import { buildLadder, GRADE_ORDER } from "../shared/bcpss/language-ladder.mjs";
import { buildWordJourneys } from "../shared/bcpss/word-journeys.mjs";

const LADDER = {
  units: BCPSS_UNITS,
  connections: UNIT_CONNECTIONS,
  blueprints: LANGUAGE_BLUEPRINTS,
};
const JOURNEYS = { terms: TERMS, units: BCPSS_UNITS };
const gi = (g) => GRADE_ORDER.indexOf(g);

test("every unit has a ladder that contains itself exactly once, in grade order", () => {
  assert.equal(BCPSS_UNITS.length, 162);
  for (const u of BCPSS_UNITS) {
    const l = buildLadder(LADDER, u.id);
    assert.ok(l, `${u.id}: no ladder`);
    assert.equal(l.rungs.filter((r) => r.here).length, 1, `${u.id}: here`);
    assert.ok(l.rungs.find((r) => r.here).unit_id === u.id);
    for (let i = 1; i < l.rungs.length; i++)
      assert.ok(gi(l.rungs[i - 1].grade) <= gi(l.rungs[i].grade), `${u.id}: order`);
    const conn = UNIT_CONNECTIONS.find((c) => c.unit_id === u.id);
    for (const r of l.rungs)
      assert.equal(
        UNIT_CONNECTIONS.find((c) => c.unit_id === r.unit_id).blueprint_id,
        conn.blueprint_id,
        `${u.id}: rung ${r.unit_id} teaches another move`,
      );
  }
});

test("step down is always a lower grade, step up a higher one, and same subject wins when available", () => {
  for (const u of BCPSS_UNITS) {
    const l = buildLadder(LADDER, u.id);
    if (l.down) {
      assert.ok(gi(l.down.grade) < gi(String(u.grade)), `${u.id}: down not lower`);
      const sameLower = l.rungs.filter(
        (r) => r.subject === u.subject && gi(r.grade) < gi(String(u.grade)),
      );
      assert.equal(l.down.same_subject, sameLower.length > 0, `${u.id}: down subject preference`);
      if (sameLower.length) assert.equal(l.down.subject, u.subject);
    }
    if (l.up) assert.ok(gi(l.up.grade) > gi(String(u.grade)), `${u.id}: up not higher`);
    if (!l.down)
      assert.ok(
        l.rungs.every((r) => gi(r.grade) >= gi(String(u.grade))),
        `${u.id}: missed a down`,
      );
    if (!l.up)
      assert.ok(
        l.rungs.every((r) => gi(r.grade) <= gi(String(u.grade))),
        `${u.id}: missed an up`,
      );
  }
});

test("a ladder carries three WIDA tiers of frames and an unknown unit gives null", () => {
  const l = buildLadder(LADDER, "g6-sci-u2");
  assert.equal(l.move.id, "explain-cause-effect");
  for (const k of ["l1_2", "l3_4", "l5_6"]) assert.ok(l.tiers[k].frames.length >= 2, k);
  assert.equal(buildLadder(LADDER, "nope-u9"), null);
});

test("word journeys: every unit resolves, earlier/later respect grade, and status matches history", () => {
  let withWords = 0;
  for (const u of BCPSS_UNITS) {
    const j = buildWordJourneys(JOURNEYS, u.id);
    assert.ok(j, u.id);
    assert.equal(j.counts.total, j.words.length);
    assert.equal(j.counts.met + j.counts.new, j.counts.total);
    if (j.words.length) withWords++;
    for (const w of j.words) {
      assert.ok(
        w.earlier.every((a) => gi(a.grade) < gi(String(u.grade))),
        `${u.id}/${w.term}: earlier`,
      );
      assert.ok(
        w.later.every((a) => gi(a.grade) > gi(String(u.grade))),
        `${u.id}/${w.term}: later`,
      );
      assert.ok(w.earlier.every((a) => a.unit_id !== u.id));
      assert.equal(w.status, w.earlier.length ? "met" : "new");
      assert.equal(w.first_grade, w.earlier[0]?.grade_label ?? null);
    }
  }
  assert.equal(withWords, 162, "every unit has words in the term bank");
});

test("word journeys agree with the term bank for a known word", () => {
  const j = buildWordJourneys(JOURNEYS, "g6-ela-u1");
  const cause = j.words.find((w) => w.term === "cause");
  const bank = TERMS.find((t) => t.id === "cause");
  const outside = bank.units.filter((id) => id !== "g6-ela-u1");
  assert.equal(cause.earlier.length + cause.same_grade.length + cause.later.length, outside.length);
  assert.equal(buildWordJourneys(JOURNEYS, "nope-u9"), null);
});

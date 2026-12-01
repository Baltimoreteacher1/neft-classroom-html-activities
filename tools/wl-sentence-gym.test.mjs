import assert from "node:assert/strict";
import { test } from "node:test";
import {
  checkAddReason,
  checkAddUnit,
  checkCombine,
  startingRung,
} from "../bcpss-teachers/writing-lab/wl-sentence-gym.js";

const CONNECTORS = ["because", "so", "since", "if … then", "therefore", "although"];

test("startingRung: Starter and Core begin at combine, Stretch skips ahead to add-reason", () => {
  assert.equal(startingRung("l1_2"), 0);
  assert.equal(startingRung("l3_4"), 0);
  assert.equal(startingRung("l5_6"), 1);
});

test("checkCombine: a real join with a unit connector, keeping both sentences' content", () => {
  const r = checkCombine(
    "Jaylen decomposed the net.",
    "Every face is a rectangle.",
    "Jaylen decomposed the net because every face is a rectangle.",
    CONNECTORS,
  );
  assert.equal(r.ok, true);
  assert.equal(r.connectorUsed, "because");
});

test("checkCombine negative control: no connector from this unit's list is rejected", () => {
  const r = checkCombine(
    "Jaylen decomposed the net.",
    "Every face is a rectangle.",
    "Jaylen decomposed the net and every face is a rectangle.",
    CONNECTORS,
  );
  assert.equal(r.ok, false);
  assert.equal(r.issue, "no-connector");
});

test("checkCombine negative control: a connector with neither original sentence's content is rejected", () => {
  const r = checkCombine(
    "Jaylen decomposed the net.",
    "Every face is a rectangle.",
    "The paint was blue because the sky is also blue.",
    CONNECTORS,
  );
  assert.equal(r.ok, false);
  assert.equal(r.issue, "lost-content");
});

test("checkAddReason: keeps the prior sentence and adds a real reason word", () => {
  const r = checkAddReason(
    "Jaylen decomposed the net because every face is a rectangle.",
    "Jaylen decomposed the net because every face is a rectangle, since that makes each area easy to find.",
  );
  assert.equal(r.ok, true);
});

test("checkAddReason negative control: no reason word added is rejected", () => {
  const r = checkAddReason(
    "Jaylen decomposed the net because every face is a rectangle.",
    "Jaylen decomposed the net because every face is a rectangle and painted it blue.",
  );
  assert.equal(r.ok, false);
  assert.equal(r.issue, "no-reason-word");
});

test("checkAddUnit: attaches a number and a real measurement unit, keeping prior content", () => {
  const r = checkAddUnit(
    "Jaylen decomposed the net because every face is a rectangle.",
    "Jaylen decomposed the net because every face is a rectangle, and the surface area is 108 square centimeters.",
  );
  assert.equal(r.ok, true);
});

test("checkAddUnit negative control: a bare number with no unit word is rejected", () => {
  const r = checkAddUnit(
    "Jaylen decomposed the net because every face is a rectangle.",
    "Jaylen decomposed the net because every face is a rectangle, and the answer is 108.",
  );
  assert.equal(r.ok, false);
  assert.equal(r.issue, "no-unit-word");
});

test("checkAddUnit negative control: a unit word with no number at all is rejected", () => {
  const r = checkAddUnit("The box is a prism.", "The box is a prism measured in centimeters.");
  assert.equal(r.ok, false);
  assert.equal(r.issue, "no-number");
});

test("negative control: empty input at any rung is rejected, never scored as passing", () => {
  assert.equal(checkCombine("a", "b", "", CONNECTORS).ok, false);
  assert.equal(checkAddReason("a", "").ok, false);
  assert.equal(checkAddUnit("a", "   ").ok, false);
});

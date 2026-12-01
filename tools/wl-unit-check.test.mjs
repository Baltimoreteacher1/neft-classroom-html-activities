import assert from "node:assert/strict";
import { test } from "node:test";
import {
  claimWithoutReason,
  hasBareNumber,
  unitCheckEnabled,
  unitCheckNudges,
} from "../bcpss-teachers/writing-lab/wl-unit-check.js";

test("unitCheckEnabled: registry default off (ships dark), override wins when passed (test-only)", () => {
  assert.equal(unitCheckEnabled(), false);
  assert.equal(unitCheckEnabled(true), true);
  assert.equal(unitCheckEnabled(false), false);
});

const REDIRECT =
  "Ask 'Sixty-two what, and how do you know?' until they answer with a unit and a because-clause.";
const VOCAB = ["decompose", "net", "face"];

test("hasBareNumber: a number with nothing after it in the sentence", () => {
  assert.equal(hasBareNumber("The answer is 62."), true);
  assert.equal(hasBareNumber("I got 108!"), true);
});

test("hasBareNumber negative control: a number followed by a real word is not bare", () => {
  assert.equal(hasBareNumber("The answer is 62 square centimeters."), false);
  assert.equal(hasBareNumber("I decomposed the net into 6 rectangles."), false);
});

test("claimWithoutReason: a number-bearing sentence with no because/but/so/clue-word", () => {
  assert.equal(claimWithoutReason("The surface area is 108 square centimeters."), true);
});

test("claimWithoutReason negative control: because/so/clue-word start all count as a reason", () => {
  assert.equal(
    claimWithoutReason("The surface area is 108 because every face is a rectangle."),
    false,
  );
  assert.equal(claimWithoutReason("So the surface area is 108 square centimeters."), false);
  assert.equal(
    claimWithoutReason("Since every face is a rectangle, the surface area is 108."),
    false,
  );
  assert.equal(
    claimWithoutReason("The net has six faces."),
    false,
    "no number at all: not this check's job",
  );
});

test("unitCheckNudges: bare number wins over claim-without-reason (one issue at a time)", () => {
  const nudges = unitCheckNudges("The answer is 62.", {
    teacherRedirect: REDIRECT,
    requiredVocab: VOCAB,
  });
  const bare = nudges.find((n) => n.k === "unit-check-bare");
  assert.ok(bare, "bare-number nudge present");
  assert.equal(
    bare.msg,
    REDIRECT,
    "feedback is the unit's own redirect text, not invented wording",
  );
  assert.equal(
    nudges.some((n) => n.k === "unit-check-reason"),
    false,
  );
});

test("unitCheckNudges: claim-without-reason fires only when no bare number is present", () => {
  const nudges = unitCheckNudges("The surface area is 108 square centimeters.", {
    teacherRedirect: REDIRECT,
    requiredVocab: VOCAB,
  });
  const reason = nudges.find((n) => n.k === "unit-check-reason");
  assert.ok(reason);
  assert.equal(reason.msg, REDIRECT);
});

test("unitCheckNudges negative control: a clean sentence with reason and vocab gets nothing", () => {
  const nudges = unitCheckNudges(
    "I decomposed the net into six rectangles because every face of a rectangular prism is a rectangle.",
    { teacherRedirect: REDIRECT, requiredVocab: VOCAB },
  );
  assert.deepEqual(nudges, []);
});

test("unitCheckNudges: missing required vocab flags, listing the real unit words (never invented)", () => {
  const nudges = unitCheckNudges("I found the total because I added every part.", {
    teacherRedirect: REDIRECT,
    requiredVocab: VOCAB,
  });
  const vocab = nudges.find((n) => n.k === "unit-check-vocab");
  assert.ok(vocab);
  for (const v of VOCAB) assert.ok(vocab.msg.includes(v));
});

test("unitCheckNudges negative control: no teacherRedirect text means the two redirect-based checks never fire, even on a bare number", () => {
  const nudges = unitCheckNudges("The answer is 62.", {
    teacherRedirect: "",
    requiredVocab: VOCAB,
  });
  assert.equal(
    nudges.some((n) => n.k.startsWith("unit-check-bare") || n.k === "unit-check-reason"),
    false,
  );
});

test("unitCheckNudges negative control: empty paragraph produces no nudges, not a false pass claim", () => {
  assert.deepEqual(unitCheckNudges("", { teacherRedirect: REDIRECT, requiredVocab: VOCAB }), []);
});

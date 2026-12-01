// Vocabulary review checklist (Review Queue, Feature 1 extension) and the Printable Set exclusion
// default. Pure functions only — the actual approval write is the existing, already-tested
// /api/review/decide path (tools/review-logic.test.mjs); nothing here re-proves that invariant.
import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import {
  canApproveVocab,
  VOCAB_CHECKS,
  vocabChecklistComment,
  vocabChecklistPanel,
  vocabReviewChecklistEnabled,
} from "../bcpss-teachers/studio/views/review/vocab-checklist.js";
import { printIsAllowed } from "../bcpss-teachers/vocab-studio.js";
import registry from "../shared/flags/registry.js";

const dom = new JSDOM("<!doctype html><html><body></body></html>");
globalThis.document = dom.window.document;

const ALL_CHECKED = Object.fromEntries(VOCAB_CHECKS.map(([key]) => [key, true]));
const UNIT_STUDIO_DETAIL = { block: { id: "g6-math-u1:studio", kind: "unit_studio" } };

test("canApproveVocab requires every one of the four checks (negative control)", () => {
  assert.equal(canApproveVocab(ALL_CHECKED), true);
  assert.equal(canApproveVocab({}), false);
  for (const [missing] of VOCAB_CHECKS) {
    const almost = { ...ALL_CHECKED, [missing]: false };
    assert.equal(canApproveVocab(almost), false, `must refuse with "${missing}" unchecked`);
  }
  // A truthy-but-not-true value (e.g. a stray string) must not pass as checked.
  assert.equal(canApproveVocab({ ...ALL_CHECKED, picture: "yes" }), false);
});

test("vocabChecklistComment records all four attestations by name, not a free-text stand-in", () => {
  const comment = vocabChecklistComment(ALL_CHECKED);
  for (const [, label] of VOCAB_CHECKS)
    assert.ok(comment.includes(label), `comment should name "${label}"`);
});

test("printIsAllowed excludes unreviewed vocabulary by default (negative control)", () => {
  assert.equal(printIsAllowed("draft", undefined), false);
  assert.equal(printIsAllowed("draft", false), false);
  assert.equal(printIsAllowed("in_review", undefined), false);
  // Only an explicit true opts in; any other truthy-ish junk must not.
  assert.equal(printIsAllowed("draft", "true"), false);
  assert.equal(printIsAllowed("draft", 1), false);
  assert.equal(printIsAllowed("draft", true), true);
  assert.equal(printIsAllowed("reviewed", false), true);
  assert.equal(printIsAllowed("reviewed", undefined), true);
});

test("vocabReviewChecklistEnabled: registry default off (ships dark), override wins when passed (test-only)", () => {
  assert.equal(vocabReviewChecklistEnabled(), false);
  assert.equal(vocabReviewChecklistEnabled(true), true);
  assert.equal(vocabReviewChecklistEnabled(false), false);
});

test("flag off: the checklist panel renders nothing, even for a unit_studio block (negative control)", () => {
  const empty = vocabChecklistPanel(UNIT_STUDIO_DETAIL, () => {}, false);
  assert.equal(empty.children.length, 0);
  assert.equal(empty.textContent, "");

  const on = vocabChecklistPanel(UNIT_STUDIO_DETAIL, () => {}, true);
  assert.ok(on.textContent.includes("Vocabulary review checklist"));
  assert.equal(on.querySelectorAll('input[type="checkbox"]').length, VOCAB_CHECKS.length);
});

test("flag off: a lesson block still renders nothing regardless of the flag (kind check comes first)", () => {
  const lessonDetail = { block: { id: "g6-math-u1-l01", kind: "lesson" } };
  assert.equal(vocabChecklistPanel(lessonDetail, () => {}, true).children.length, 0);
});

test("the Printable Set exclusion is NOT gated by bcpss_vocab_review_checklist — it stays on regardless", () => {
  const flag = registry.flags.find((f) => f.key === "bcpss_vocab_review_checklist");
  const wasDefault = flag.default;
  flag.default = false; // simulate the checklist feature being off
  try {
    // printIsAllowed takes no flag input at all; behavior must be identical either way.
    assert.equal(printIsAllowed("draft", undefined), false);
    assert.equal(printIsAllowed("draft", true), true);
    assert.equal(printIsAllowed("reviewed", undefined), true);
  } finally {
    flag.default = wasDefault;
  }
});

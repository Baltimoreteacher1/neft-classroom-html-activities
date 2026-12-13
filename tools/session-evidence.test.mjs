// Session evidence (access-practice-lab/src/session-evidence.js).
//
//   node --test tools/session-evidence.test.mjs
//
// The session end page (/session-done/<id>) says what the learner did and how much help they used, read only
// from the lab's own saved records. These tests pin the two things that must never drift: which condition a
// saved result is counted under, and that a supported task is never described as a worse result.
import assert from "node:assert/strict";
import test from "node:test";
import {
  CONDITION_ORDER,
  conditionLabel,
  conditionOf,
  describeResult,
  nextStepReason,
  sessionRows,
  sessionSummary,
} from "../access-practice-lab/src/session-evidence.js";

const solved = (extra = {}) => ({
  ok: true,
  score: 1,
  total: 1,
  tries: 1,
  date: "2026-12-13T10:00:00.000Z",
  ...extra,
});

test("conditionOf: a right answer, first try, no help is independent", () => {
  assert.equal(conditionOf(solved()), "independent");
  assert.equal(conditionOf(solved({ supportUsed: false, evidence: "independent" })), "independent");
});

test("conditionOf: help opened, or more than one try, is supported — and still finished", () => {
  assert.equal(conditionOf(solved({ supportUsed: true })), "supported");
  assert.equal(conditionOf(solved({ evidence: "supported" })), "supported");
  assert.equal(conditionOf(solved({ tries: 3 })), "supported");
});

test("conditionOf: a miss, a draft, a junk record and nothing at all are attempted", () => {
  assert.equal(conditionOf(solved({ ok: false })), "attempted");
  assert.equal(conditionOf(solved({ evidence: "draft" })), "attempted");
  assert.equal(conditionOf(solved({ evidence: "attempted" })), "attempted");
  assert.equal(conditionOf(solved({ practiced: false })), "attempted");
  assert.equal(conditionOf(null), "attempted");
  assert.equal(conditionOf(undefined), "attempted");
  assert.equal(conditionOf("nope"), "attempted");
  assert.equal(conditionOf(42), "attempted");
});

test("conditionOf: a saved written response counts as finished even without an ok flag", () => {
  const writing = {
    words: 38,
    meaningful: true,
    evidence: "writing",
    mode: "supported",
    supportUsed: true,
  };
  assert.equal(conditionOf(writing), "supported");
  assert.equal(conditionOf({ ...writing, supportUsed: false, mode: "independent" }), "independent");
  assert.equal(conditionOf({ ...writing, words: 0, meaningful: false }), "attempted");
});

test("describeResult: names facts from the record and never a judgement", () => {
  assert.equal(describeResult(solved()).en, "Answered right.");
  assert.match(describeResult(solved({ score: 7, total: 9 })).en, /7 of 9 right/);
  assert.equal(describeResult(solved({ tries: 2 })).en, "Answered right on try 2.");
  assert.match(
    describeResult({ words: 12, meaningful: true, evidence: "writing" }).en,
    /Wrote 12 words/,
  );
  assert.match(
    describeResult({ words: 1, meaningful: true, evidence: "writing" }).en,
    /Wrote 1 word\b/,
  );
  assert.match(
    describeResult({ words: 12, meaningful: true, evidence: "revised" }).en,
    /then revised it/,
  );
  assert.match(describeResult(solved({ ok: false })).en, /Not finished yet/);
});

test("describeResult: every line has a Spanish sibling that is not the English copied over", () => {
  const cases = [
    solved(),
    solved({ score: 7, total: 9 }),
    solved({ supportUsed: true, tries: 2 }),
    solved({ ok: false }),
    { words: 12, meaningful: true, evidence: "revised" },
  ];
  for (const c of cases) {
    const d = describeResult(c);
    assert.ok(d.es.length > 0, `missing Spanish for ${JSON.stringify(c)}`);
    assert.notEqual(d.es, d.en, `Spanish is English copied over for ${JSON.stringify(c)}`);
  }
});

test("describeResult: no proficiency claim in any line", () => {
  const banned = /wida|proficien|placement|level \d|score of/i;
  const cases = [solved(), solved({ ok: false }), { words: 9, meaningful: true }];
  for (const c of cases) {
    const d = describeResult(c);
    assert.doesNotMatch(d.en, banned);
    assert.doesNotMatch(d.es, banned);
  }
});

test("conditionLabel: one label per condition, both languages", () => {
  for (const condition of CONDITION_ORDER) {
    const label = conditionLabel(condition);
    assert.ok(label.en && label.es, `missing label for ${condition}`);
    assert.notEqual(label.en, label.es);
  }
  assert.equal(conditionLabel("junk").en, conditionLabel("attempted").en);
});

test("sessionRows: one row per activity, junk ids dropped, title falls back to the id", () => {
  const rows = sessionRows([
    { id: "a1", title: "Bridge the gap", domain: "Reading", result: solved() },
    { id: "a2", title: "", domain: "Writing", result: { words: 20, meaningful: true } },
    { id: "", title: "no id", result: solved() },
    null,
  ]);
  assert.equal(rows.length, 2);
  assert.deepEqual(
    rows.map((r) => [r.id, r.title, r.condition]),
    [
      ["a1", "Bridge the gap", "independent"],
      ["a2", "a2", "independent"],
    ],
  );
  assert.ok(rows[0].evidence.en && rows[0].evidence.es);
});

test("sessionSummary: counts each condition and ignores unknown ones", () => {
  const s = sessionSummary([
    { condition: "independent" },
    { condition: "independent" },
    { condition: "supported" },
    { condition: "attempted" },
    { condition: "junk" },
    null,
  ]);
  assert.deepEqual(s, { total: 4, independent: 2, supported: 1, attempted: 1 });
  assert.deepEqual(sessionSummary([]), { total: 0, independent: 0, supported: 0, attempted: 0 });
  assert.deepEqual(sessionSummary(null), { total: 0, independent: 0, supported: 0, attempted: 0 });
});

test("nextStepReason: an unfinished activity comes before support, and both before independence", () => {
  assert.match(
    nextStepReason({ attempted: 1, supported: 1, independent: 1 }).en,
    /needs another look/,
  );
  assert.match(nextStepReason({ supported: 2, independent: 1 }).en, /with help open/);
  assert.match(nextStepReason({ independent: 3 }).en, /without extra help/);
  for (const s of [{ attempted: 1 }, { supported: 1 }, { independent: 1 }, {}]) {
    const r = nextStepReason(s);
    assert.ok(r.en && r.es, `missing reason for ${JSON.stringify(s)}`);
    assert.notEqual(r.en, r.es);
    assert.doesNotMatch(r.en, /wida|proficien|placement/i);
  }
});

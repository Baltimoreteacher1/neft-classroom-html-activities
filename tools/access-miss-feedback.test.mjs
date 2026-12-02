import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { AssessmentSession } from "../access-practice-lab/src/acc/engine/session.js";
import {
  missNotes,
  NUDGE_AFTER,
  nudgeFor,
  nudgeLine,
  repeatedTag,
  tagMisses,
  wrongPicks,
} from "../access-practice-lab/src/acc/feedback/miss-feedback.js";

const mc = (id, answer, tags = {}) => ({
  id,
  type: "multiple-choice",
  answer,
  options: ["a", "b", "c", "d"].map((o) => ({ id: o, text: `Option ${o} of ${id}` })),
  distractors: { a: "Note a.", b: "Note b.", c: "Note c.", d: "Note d." },
  meta: {
    misconceptions: {
      a: "mixes up the speakers",
      b: "adds a detail that was not said",
      c: "adds a detail that was not said",
      d: "reverses the order",
      ...tags,
    },
  },
  support: { clue: "clue", frame: "frame", model: "model" },
});
const ms = { ...mc("ms1", ["a", "b"]), type: "multiple-select" };

test("a wrong pick gets its own note beside its own words", () => {
  const notes = missNotes(mc("q1", "a"), "c");
  assert.equal(notes.length, 1);
  assert.deepEqual([notes[0].id, notes[0].text, notes[0].note], ["c", "Option c of q1", "Note c."]);
});

test("a multiple-select miss gets a note for each wrong option and none for the right ones", () => {
  assert.deepEqual(
    missNotes(ms, ["a", "c", "d"]).map((n) => n.id),
    ["c", "d"],
  );
  assert.deepEqual(missNotes(ms, ["a", "b"]), []);
});

test("items with only generic hints give no choice notes", () => {
  for (const type of ["dropdown", "matching", "ordering", "drag-drop", "constructed-response"]) {
    assert.deepEqual(wrongPicks({ type, answer: "a", distractors: { a: "x" } }, "a"), [], type);
  }
});

test("a missing note is skipped and the tag is still read", () => {
  const item = { ...mc("q2", "a"), distractors: {} };
  assert.deepEqual(missNotes(item, "b"), []);
  assert.equal(wrongPicks(item, "b")[0].tag, "adds a detail that was not said");
});

test("repeats are counted from checked attempts in the session, across items", () => {
  const items = [mc("q1", "a"), mc("q2", "a")];
  const attempts = {
    q1: [{ response: "b", status: "incorrect" }],
    q2: [{ response: "c", status: "incorrect" }],
  };
  assert.equal(tagMisses(items, attempts, "adds a detail that was not said"), 2);
  assert.equal(tagMisses(items, attempts, "reverses the order"), 0);
  assert.equal(tagMisses(items, attempts, ""), 0);
});

test("one miss is not a repeat; the second miss of the same kind is", () => {
  const items = [mc("q1", "a"), mc("q2", "a")];
  const one = { q1: [{ response: "b", status: "incorrect" }] };
  assert.equal(repeatedTag(items, one, items[0], "b"), "");
  const two = { ...one, q2: [{ response: "c", status: "incorrect" }] };
  assert.equal(repeatedTag(items, two, items[1], "c"), "adds a detail that was not said");
  assert.equal(NUDGE_AFTER, 2);
});

test("a right answer is never counted, and different kinds of miss do not add up", () => {
  const items = [mc("q1", "a"), mc("q2", "a")];
  const attempts = {
    q1: [{ response: "a", status: "correct" }],
    q2: [{ response: "d", status: "incorrect" }],
  };
  assert.equal(repeatedTag(items, attempts, items[1], "d"), "");
});

test("the same wrong choice twice on one item is a repeat", () => {
  const items = [mc("q1", "a")];
  const attempts = {
    q1: [
      { response: "d", status: "incorrect" },
      { response: "d", status: "incorrect" },
    ],
  };
  assert.equal(repeatedTag(items, attempts, items[0], "d"), "reverses the order");
});

test("a real session feeds the counter through check()", () => {
  const set = { id: "s", items: [mc("q1", "a"), mc("q2", "a")] };
  const s = new AssessmentSession(set, { mode: "formative" });
  s.start();
  s.setResponse("q1", "b");
  s.check("q1");
  s.setResponse("q2", "c");
  s.check("q2");
  assert.equal(
    repeatedTag(s.items, s.attempts, set.items[1], "c"),
    "adds a detail that was not said",
  );
});

test("the nudge points at the next unopened support and never names the tag", () => {
  const item = mc("q1", "a");
  const tag = "adds a detail that was not said";
  const n0 = nudgeFor(tag, item, 0);
  assert.equal(n0.tier, 1);
  assert.equal(nudgeFor(tag, item, 1).tier, 2);
  assert.equal(nudgeFor(tag, item, 3).tier, null, "all supports already opened");
  assert.equal(nudgeFor(tag, { support: {} }, 0).tier, null, "no support authored");
  assert.equal(nudgeFor("", item, 0), null);
  assert.ok(!n0.line.includes(tag));
});

test("nudge lines never state an answer and read plainly", () => {
  for (const tag of [
    "adds a detail that was not said",
    "reverses the order",
    "mixes up the speakers",
    "mistakes a reason for the claim",
    "confuses benefits with costs",
    "uses the wrong operation",
    "adds instead of multiplies",
  ]) {
    const line = nudgeLine(tag);
    assert.ok(line.length < 140, line);
    assert.ok(!/answer is|correct (answer|choice|option) is/i.test(line), line);
  }
  assert.notEqual(
    nudgeLine("adds instead of multiplies"),
    nudgeLine("adds a detail that was not said"),
    "a math slip is not 'added detail'",
  );
});

test("every choice item in the real bank yields a note and a tag for each wrong option", () => {
  const dir = new URL("../access-practice-lab/content/bank/", import.meta.url);
  let items = 0;
  let wrong = 0;
  for (const f of readdirSync(dir).filter((x) => /^b\d+-.*\.json$/.test(x))) {
    for (const item of JSON.parse(readFileSync(new URL(f, dir), "utf8")).items || []) {
      if (!["multiple-choice", "listening-response", "multiple-select"].includes(item.type))
        continue;
      items += 1;
      const answer = [].concat(item.answer);
      for (const o of item.options.filter((x) => !answer.includes(x.id))) {
        wrong += 1;
        const [p] = wrongPicks(item, item.type === "multiple-select" ? [o.id] : o.id);
        assert.ok(p.note && p.tag && p.text, `${item.id}.${o.id}`);
      }
    }
  }
  assert.ok(items >= 80, `swept ${items} choice items`);
  assert.ok(wrong >= 200, `swept ${wrong} wrong options`);
});

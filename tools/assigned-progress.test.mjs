// Progress medallion for assigned work (access-practice-lab/src/class/assigned-progress.js).
//   node --test tools/assigned-progress.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import {
  assignedLabel,
  assignedProgress,
  assignmentCompleted,
  classKey,
} from "../access-practice-lab/src/class/assigned-progress.js";
import { makeI18n } from "../access-practice-lab/src/i18n.js";

const NOW = Date.parse("2026-12-02T15:00:00Z");
const A = (id, extra = {}) => ({ id, title: id, path: `/Reading/A/${id}`, due: null, ...extra });
const LIST = [A("a"), A("b"), A("c"), A("d")];
const view = (done, list = LIST) => assignedProgress(list, done, NOW);

test("nothing assigned: no view, so the hub draws nothing new", () => {
  assert.equal(view([], []), null);
  assert.equal(view(["a"], []), null);
  assert.equal(assignedProgress("junk", [], NOW), null);
  assert.equal(view([], [A("x", { path: "" })]), null, "work with no link is not countable");
});

test("0 of N, k of N and all done map to progress and level", () => {
  assert.deepEqual([view([]).done, view([]).progress, view([]).level], [0, 0, 0]);
  const two = view(["a", "c"]);
  assert.deepEqual([two.done, two.total, two.progress, two.level], [2, 4, 0.5, 2]);
  assert.equal(view(["a"]).level, 1);
  const all = view(["a", "b", "c", "d"]);
  assert.deepEqual([all.progress, all.level], [1, 3]);
});

test("done ids outside the released list never count; drafts and future work stay out", () => {
  const list = [A("a"), A("late", { availableFrom: "2099-01-01" }), A("dr", { draft: true })];
  const v = assignedProgress(list, ["a", "late", "dr", "ghost"], NOW);
  assert.deepEqual([v.done, v.total, v.progress], [1, 1, 1]);
});

test("overdue work changes nothing: due dates are never part of the view", () => {
  const past = LIST.map((a) => ({ ...a, due: "2020-01-01" }));
  const v = view(["a"], past);
  assert.deepEqual(
    { ...v },
    { ...view(["a"], LIST) },
    "same numbers with or without a past due date",
  );
  assert.equal("overdue" in v, false);
});

test("stamp: only when a listed, unfinished assignment is finished since the last look", () => {
  const before = view(["a"]);
  assert.equal(assignmentCompleted(undefined, before), false, "first look never stamps");
  assert.equal(assignmentCompleted(before, view(["a"])), false, "nothing changed");
  assert.equal(assignmentCompleted(before, view(["a", "b"])), true, "b finished");
  assert.equal(
    assignmentCompleted(view(["a", "b"]), view(["a"])),
    false,
    "work un-done never stamps",
  );
  const grown = assignedProgress([...LIST, A("e")], ["a", "e"], NOW);
  assert.equal(
    assignmentCompleted(before, grown),
    false,
    "an assignment that arrives already done is not a new completion",
  );
});

test("words reuse the strip strings in English, Spanish and both", () => {
  const v = view(["a", "b"]);
  assert.equal(assignedLabel(makeI18n("en", "en").S, v), "From your teacher: 2 of 4 done");
  assert.equal(assignedLabel(makeI18n("es", "es").S, v), "De tu maestro o maestra: 2 de 4 hechas");
  assert.match(assignedLabel(makeI18n("bi", "en").S, v), / \/ .*2 de 4 hechas/);
});

test("class key is stable, short and does not contain the code", () => {
  assert.equal(classKey("ABC234"), classKey("ABC234"));
  assert.notEqual(classKey("ABC234"), classKey("ABC235"));
  assert.ok(!classKey("ABC234").includes("ABC"));
});

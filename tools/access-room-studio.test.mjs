// Skill-room rules: the pure path and ring-memory rules in access-practice-lab/src/room/studio.js.
import assert from "node:assert/strict";
import test from "node:test";

const S = await import("../access-practice-lab/src/room/studio.js");

const acts = [
  { id: "a", title: "Alpha", time: "8 min" },
  { id: "b", title: "Beta", time: "5 min" },
  { id: "c", title: "Gamma", time: "3 min" },
  { id: "d", title: "Alpha", time: "2 min" },
];
const doneOf = (...ids) => {
  const set = new Set(ids);
  return (id) => set.has(id);
};

test("minutes parse from time labels; unknown sorts last", () => {
  assert.equal(S.minutesOf("5 min"), 5);
  assert.equal(S.minutesOf("6-8 min"), 6);
  assert.equal(S.minutesOf(undefined), Number.POSITIVE_INFINITY);
});

test("warm-up is the shortest open activity, never the main one or a same-title twin", () => {
  const w = S.pickWarmUp(acts, doneOf(), "a");
  assert.equal(w.activity.id, "c");
  assert.equal(w.review, false);
  assert.equal(S.pickWarmUp(acts, doneOf("c"), "a").activity.id, "b");
  const review = S.pickWarmUp(acts, doneOf("a", "b", "c", "d"), "a");
  assert.equal(review.review, true);
  assert.notEqual(review.activity.title, "Alpha");
  assert.equal(S.pickWarmUp([acts[0]], doneOf(), "a"), null);
});

test("path today has at most three steps in order, using real activities and the stretch link", () => {
  const withLab = S.pathToday({ list: acts, isDone: doneOf(), main: acts[0], stretch: "/lab" });
  assert.deepEqual(
    withLab.map((s) => s.kind),
    ["warm", "main", "stretch"],
  );
  assert.equal(withLab[2].href, "/lab");
  const noLab = S.pathToday({ list: acts, isDone: doneOf(), main: acts[0] });
  assert.equal(noLab.length, 3);
  assert.ok(!["a", "c"].includes(noLab[2].activity.id), "stretch is a different activity");
  const allDone = S.pathToday({ list: acts, isDone: doneOf("a", "b", "c", "d"), main: acts[0] });
  assert.ok(
    allDone.length <= 3 && allDone.every((s) => s.kind !== "stretch" || s.href || s.activity),
  );
  assert.equal(allDone.find((s) => s.kind === "main").done, true);
  assert.deepEqual(S.pathToday({ list: [], isDone: doneOf(), main: null }), []);
});

test("the ring celebrates only a rise seen during this visit", () => {
  const memory = new Map();
  assert.equal(S.ringAdvance(memory, "k", 2), 0, "first sight never celebrates");
  assert.equal(S.ringAdvance(memory, "k", 2), 0);
  assert.equal(S.ringAdvance(memory, "k", 4), 2);
  assert.equal(S.ringAdvance(memory, "k", 1), 0, "cleared progress is not a celebration");
  assert.equal(S.ringAdvance(memory, "other", 5), 0);
});

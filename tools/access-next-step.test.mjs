import assert from "node:assert/strict";
import test from "node:test";
import {
  ASSIGNMENTS_KEY,
  loadAssignments,
  nextStepModel,
  saveAssignments,
} from "../access-practice-lab/src/class/next-step.js";

const memory = () => {
  const m = new Map();
  return {
    get: (k) => m.get(k) ?? null,
    set: (k, v) => m.set(k, v),
    remove: (k) => m.delete(k),
    m,
  };
};
const A = (id, extra = {}) => ({
  id,
  title: `Task ${id}`,
  path: `/Reading/A/${id}`,
  due: null,
  ...extra,
});
const NOW = Date.parse("2026-12-02T15:00:00Z");

test("the assignment list survives a reload and only for its own class", () => {
  const store = memory();
  saveAssignments("ABC234", [A("one"), A("two")], store);
  assert.deepEqual(
    loadAssignments("ABC234", store).map((a) => a.id),
    ["one", "two"],
  );
  assert.deepEqual(loadAssignments("ZZZ999", store), [], "another class never inherits the list");
  assert.deepEqual(loadAssignments("", store), []);
});

test("saving with no class code clears the saved list; junk and failing storage never throw", () => {
  const store = memory();
  saveAssignments("ABC234", [A("one")], store);
  saveAssignments("", [], store);
  assert.equal(store.m.has(ASSIGNMENTS_KEY), false);
  store.set(ASSIGNMENTS_KEY, "{not json");
  assert.deepEqual(loadAssignments("ABC234", store), []);
  const broken = {
    get: () => {
      throw new Error("blocked");
    },
    set: () => {
      throw new Error("full");
    },
    remove: () => {
      throw new Error("blocked");
    },
  };
  assert.doesNotThrow(() => saveAssignments("ABC234", [A("one")], broken));
  assert.deepEqual(loadAssignments("ABC234", broken), []);
});

test("saved data holds only assignment fields, with bad paths dropped", () => {
  const store = memory();
  saveAssignments(
    "ABC234",
    [
      { ...A("one"), studentKey: "SECRET12", path: "//evil.example/x" },
      A("two", { path: "https://evil.example" }),
    ],
    store,
  );
  const raw = store.get(ASSIGNMENTS_KEY);
  assert.ok(!raw.includes("SECRET12"));
  assert.ok(!raw.includes("evil.example"));
});

test("the next step is the earliest-due open assignment, then list order", () => {
  const list = [A("a"), A("b", { due: "2026-12-10" }), A("c", { due: "2026-12-04" })];
  const m = nextStepModel(list, [], NOW);
  assert.equal(m.next.id, "c");
  assert.equal(m.total, 3);
  assert.equal(m.doneCount, 0);
  assert.equal(m.remaining, 3);
});

test("done work moves the tile on and counts progress", () => {
  const list = [A("a"), A("b"), A("c")];
  const m = nextStepModel(list, ["a"], NOW);
  assert.equal(m.next.id, "b");
  assert.equal(m.doneCount, 1);
  assert.equal(nextStepModel(list, ["a", "b", "c"], NOW).allDone, true);
  assert.equal(nextStepModel(list, ["a", "b", "c"], NOW).next, null);
});

test("drafts and not-yet-released work are not shown; overdue work still is", () => {
  const list = [
    A("draft", { draft: true }),
    A("later", { availableFrom: "2026-12-20" }),
    A("late", { due: "2026-11-30" }),
  ];
  const m = nextStepModel(list, [], NOW);
  assert.equal(m.total, 1);
  assert.equal(m.next.id, "late");
  assert.equal(m.overdue, true);
});

test("no assignments, or none with a link, gives an empty model", () => {
  assert.equal(nextStepModel([], [], NOW).total, 0);
  assert.equal(nextStepModel(undefined, [], NOW).next, null);
  assert.equal(nextStepModel([A("x", { path: "" })], [], NOW).total, 0);
});

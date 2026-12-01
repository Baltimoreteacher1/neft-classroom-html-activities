// Flexible grouping: constraints, determinism, comparability, labels and the Flexible groups board.
import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import { demoClass } from "../access-teacher/predictive/demo.js";
import {
  addReminder,
  allocateMinutes,
  distance,
  groupPlanText,
  moveStudent,
  profileOf,
  proposeGroups,
  reassessReminder,
  reminderExists,
  toggleLock,
} from "../access-teacher/predictive/grouping.js";
import { ABILITY_WORDS } from "../access-teacher/predictive/instruction-data.js";

const TODAY = new Date("2026-12-01T12:00:00Z");
const mk = (id, level, { grade = 5, year = "2023-24", name = id } = {}) => ({
  id,
  name,
  official: [
    {
      id: `${id}-r`,
      assessment: "ACCESS",
      year,
      date: "2024-02-10",
      grade,
      levels: { Listening: level, Speaking: level, Reading: level, Writing: level },
      overall: level,
      verified: true,
    },
  ],
  interim: [],
  entries: [],
  records: {},
});
const rubric = (domain, n, scores) =>
  Array.from({ length: n }, (_, i) => ({
    id: `e${i}`,
    date: `2026-11-0${i + 1}`,
    domain,
    kind: "rubric",
    rubric: { id: "r", scores },
  }));
const idsOf = (plan) => plan.groups.map((g) => g.members.map((m) => m.id).sort());
const GOAL = { domain: "Writing", klu: "Explain" };

test("deterministic, every student placed exactly once, sizes honor min and max", () => {
  const students = demoClass();
  const args = {
    students,
    goal: GOAL,
    constraints: { minSize: 3, maxSize: 4, minutesAvailable: 25 },
    today: TODAY,
  };
  const a = proposeGroups(args);
  const b = proposeGroups({ ...args, students: [...students].reverse() });
  assert.equal(JSON.stringify(a), JSON.stringify(proposeGroups(args)));
  assert.deepEqual(idsOf(a), idsOf(b), "input order must not change the groups");
  const all = a.groups.flatMap((g) => g.members.map((m) => m.id));
  assert.equal(all.length, 12);
  assert.equal(new Set(all).size, 12);
  for (const g of a.groups)
    assert.ok(g.members.length >= 3 && g.members.length <= 4, `size ${g.members.length}`);
  assert.equal(
    proposeGroups({ ...args, constraints: { ...args.constraints, groupCount: 4 } }).groups.length,
    4,
  );
  assert.equal(
    a.groups.reduce((s, g) => s + g.minutes, 0),
    25,
  );
});

test("groups follow closeness in the same grade cluster, not an overall level", () => {
  const levels = [1.5, 1.6, 1.7, 4.5, 4.6, 4.7];
  const students = levels.map((l, i) => mk(`s${i}`, l));
  const plan = proposeGroups({
    students,
    goal: GOAL,
    constraints: { minSize: 3, maxSize: 3 },
    today: TODAY,
  });
  assert.deepEqual(idsOf(plan).sort(), [
    ["s0", "s1", "s2"],
    ["s3", "s4", "s5"],
  ]);
  // A different overall level must not change anything.
  const tweaked = students.map((s, i) => ({
    ...s,
    official: [{ ...s.official[0], overall: i % 2 ? 1 : 6 }],
  }));
  assert.deepEqual(
    idsOf(
      proposeGroups({
        students: tweaked,
        goal: GOAL,
        constraints: { minSize: 3, maxSize: 3 },
        today: TODAY,
      }),
    ).sort(),
    idsOf(plan).sort(),
  );
});

test("classroom rubric evidence and confirmed tags place students ahead of equal levels", () => {
  const students = ["a", "b", "c", "d"].map((id) => mk(id, 3));
  const evidence = {
    a: rubric("Writing", 3, { "Linking ideas": 1 }),
    b: rubric("Writing", 3, { "Linking ideas": 1 }),
    c: rubric("Writing", 3, { Vocabulary: 2 }),
    d: rubric("Writing", 3, { Vocabulary: 2 }),
  };
  const plan = proposeGroups({
    students,
    goal: GOAL,
    constraints: { minSize: 2, maxSize: 2 },
    evidence,
    today: TODAY,
  });
  assert.deepEqual(idsOf(plan).sort(), [
    ["a", "b"],
    ["c", "d"],
  ]);
  const names = plan.groups.map((g) => g.name).join(" | ");
  assert.match(names, /Linking ideas with because, but and so/);
  assert.match(names, /Using precise academic words/);
  const tagged = proposeGroups({
    students,
    goal: GOAL,
    constraints: { minSize: 2, maxSize: 2 },
    tags: { a: ["evidence"], c: ["evidence"], b: ["vocabulary"], d: ["vocabulary"] },
    today: TODAY,
  });
  assert.deepEqual(idsOf(tagged).sort(), [
    ["a", "c"],
    ["b", "d"],
  ]);
  const g = tagged.groups.find((x) => x.members.some((m) => m.id === "a"));
  assert.equal(g.members[0].why.includes("Teacher-confirmed focus"), true);
  assert.equal(g.needsConfirmation, false);
});

test("locks are hard constraints; together and separate pairs are honored", () => {
  const students = demoClass();
  const base = { students, goal: GOAL, today: TODAY };
  const plan = proposeGroups({
    ...base,
    constraints: {
      minSize: 3,
      maxSize: 4,
      locks: { "DEMO-0001": "g2", "DEMO-0012": "g1" },
      separate: [["DEMO-0002", "DEMO-0003"]],
      together: [["DEMO-0004", "DEMO-0005"]],
    },
  });
  const where = (id) => plan.groups.find((g) => g.members.some((m) => m.id === id)).id;
  assert.equal(where("DEMO-0001"), "g2");
  assert.equal(where("DEMO-0012"), "g1");
  assert.notEqual(where("DEMO-0002"), where("DEMO-0003"));
  assert.equal(where("DEMO-0004"), where("DEMO-0005"));
  assert.equal(plan.warnings.filter((w) => /could not be placed|limits are/.test(w)).length, 0);
  assert.ok(
    plan.groups.find((g) => g.id === "g2").members.find((m) => m.id === "DEMO-0001").locked,
  );
  const clash = proposeGroups({
    ...base,
    constraints: {
      minSize: 3,
      maxSize: 4,
      separate: [["DEMO-0002", "DEMO-0003"]],
      together: [["DEMO-0002", "DEMO-0003"]],
    },
  });
  assert.ok(clash.warnings.some((w) => /cannot stay together/.test(w)));
});

test("levels from different grade clusters are never compared, and the group says so", () => {
  const young = ["y1", "y2"].map((id, i) => mk(id, 2 + i * 0.1, { grade: 3 }));
  const older = ["o1", "o2"].map((id, i) => mk(id, 2 + i * 0.1, { grade: 8 }));
  const [a] = young.map((s) => profileOf(s, "Writing"));
  const [b] = older.map((s) => profileOf(s, "Writing"));
  assert.notEqual(a.cohort, b.cohort);
  assert.equal(distance(a, b), 0.5, "cross-cohort levels contribute nothing");
  const split = proposeGroups({
    students: [...young, ...older],
    goal: GOAL,
    constraints: { minSize: 2, maxSize: 2 },
    today: TODAY,
  });
  assert.deepEqual(idsOf(split).sort(), [
    ["o1", "o2"],
    ["y1", "y2"],
  ]);
  assert.ok(split.groups.every((g) => g.comparability.mixed === false));
  const forced = proposeGroups({
    students: [...young, ...older],
    goal: GOAL,
    constraints: { minSize: 4, maxSize: 4 },
    today: TODAY,
  });
  assert.equal(forced.groups.length, 1);
  assert.equal(forced.mixedComparability, true);
  assert.match(forced.groups[0].comparability.note, /not compared/);
  assert.ok(
    forced.groups[0].members.some((m) => /different grade cluster or score version/.test(m.why)),
  );
  const beforeAfter = [
    mk("p", 3, { year: "2023-24", grade: 5 }),
    mk("q", 3, { year: "2026-27", grade: 5 }),
  ];
  assert.notEqual(
    profileOf(beforeAfter[0], "Writing").cohort,
    profileOf(beforeAfter[1], "Writing").cohort,
    "score versions differ",
  );
});

test("group names and text describe focus, never ability", () => {
  const plan = proposeGroups({
    students: demoClass(),
    goal: GOAL,
    constraints: { minSize: 3, maxSize: 4 },
    today: TODAY,
  });
  for (const g of plan.groups) {
    for (const text of [
      g.name,
      g.why,
      g.objective,
      ...g.successCriteria,
      ...g.members.map((m) => m.why),
    ])
      assert.doesNotMatch(text, ABILITY_WORDS);
    assert.match(g.name, /^Group \d+: /);
  }
  assert.doesNotMatch(groupPlanText(plan), ABILITY_WORDS);
});

test("each group carries reasons, objective, criteria, activity, minutes, reassess date and flexible flag", () => {
  const plan = proposeGroups({
    students: demoClass(),
    goal: { ...GOAL, objective: "the water cycle" },
    constraints: { minSize: 3, maxSize: 4, minutesAvailable: 30 },
    today: TODAY,
  });
  assert.equal(plan.flexible, true);
  assert.match(plan.regroupNote, /Regroup after this cycle/);
  assert.equal(plan.reassess, "2026-12-15");
  for (const g of plan.groups) {
    assert.equal(g.flexible, true);
    assert.ok(g.members.every((m) => m.why.length > 20));
    assert.match(g.objective, /water cycle/);
    assert.ok(g.successCriteria.length >= 3);
    assert.ok(g.activity.routine.steps.length && g.activity.resources.length);
    assert.ok(g.minutes >= 5);
    assert.equal(g.reassess, "2026-12-15");
  }
  assert.match(plan.warnings.join(" "), /No classroom evidence/);
  assert.equal(
    allocateMinutes([3, 3, 4], 20).reduce((a, b) => a + b, 0),
    20,
  );
  assert.deepEqual(allocateMinutes([2, 2], 0), [0, 0]);
});

test("a teacher move is recorded, locks the student and re-explains the groups", () => {
  const students = demoClass();
  const ctx = { students, evidence: {}, tags: {}, today: TODAY };
  const plan = proposeGroups({
    students,
    goal: GOAL,
    constraints: { minSize: 3, maxSize: 4 },
    today: TODAY,
  });
  const who = plan.groups[0].members[0].id;
  const to = plan.groups[1].id;
  const moved = moveStudent(plan, who, to, ctx, { at: "2026-12-02T10:00:00.000Z" });
  assert.equal(moved.overrides.length, 1);
  assert.deepEqual(moved.overrides[0], {
    studentId: who,
    from: plan.groups[0].id,
    to,
    at: "2026-12-02T10:00:00.000Z",
  });
  assert.equal(moved.locks[who], to);
  assert.ok(moved.groups.find((g) => g.id === to).members.find((m) => m.id === who).moved);
  assert.match(
    moved.groups.find((g) => g.id === to).members.find((m) => m.id === who).why,
    /You moved this student here/,
  );
  assert.equal(plan.membership[plan.groups[0].id].includes(who), true, "input plan is not mutated");
  const unlocked = toggleLock(moved, who, ctx);
  assert.equal(unlocked.locks[who], undefined);
  assert.ok(moveStudent(moved, who, "g9", ctx).membership.g9.includes(who));
  const crowded = moveStudent(moved, plan.groups[0].members[1].id, to, ctx);
  assert.ok(
    crowded.warnings.some((w) => /your limits are 3 to 4/.test(w)),
    "an override that breaks the limits is allowed but flagged",
  );
});

test("reassess reminders have the agreed shape and never duplicate", () => {
  const plan = proposeGroups({
    students: demoClass(),
    goal: GOAL,
    constraints: { minSize: 3, maxSize: 4 },
    today: TODAY,
  });
  const rem = reassessReminder(plan, plan.groups[0]);
  assert.deepEqual(
    Object.keys(rem).sort(),
    ["dueDate", "done", "groupId", "id", "kind", "text"].sort(),
  );
  assert.equal(rem.kind, "reassess");
  assert.equal(rem.done, false);
  for (const start of [undefined, [], {}]) {
    const state = { reminders: start };
    addReminder(state, rem);
    addReminder(state, rem);
    assert.equal(reminderExists(state, rem.id), true);
    assert.equal(
      Array.isArray(state.reminders) ? state.reminders.length : Object.keys(state.reminders).length,
      1,
    );
  }
});

test("invalid goals and impossible sizes fail fast or warn", () => {
  assert.throws(
    () => proposeGroups({ students: demoClass(), goal: { domain: "Dancing" } }),
    TypeError,
  );
  assert.throws(
    () => proposeGroups({ students: demoClass(), goal: { domain: "Writing", klu: "Rant" } }),
    TypeError,
  );
  const tiny = proposeGroups({
    students: [mk("a", 2), mk("b", 3)],
    goal: GOAL,
    constraints: { minSize: 4, maxSize: 5 },
    today: TODAY,
  });
  assert.ok(tiny.warnings.some((w) => /fewer students/.test(w)));
  assert.equal(proposeGroups({ students: [], goal: GOAL, today: TODAY }).groups.length, 0);
});

test("Flexible groups board: propose, move by select and by drop, lock, generate, reassess, export", async () => {
  const dom = new JSDOM("<!doctype html><body><div id='root'></div></body>", {
    pretendToBeVisual: true,
  });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.Node = dom.window.Node;
  const { renderGroups } = await import("../access-teacher/predictive/view-groups.js");
  const students = demoClass();
  students[0].name = "<img src=x onerror=alert(1)>";
  const msgs = [];
  const exported = [];
  const root = document.getElementById("root");
  const ws = {
    mode: "demo",
    students,
    state: {
      groupPlans: {},
      evidence: {},
      reminders: [],
      notes: {},
      plans: { keep: { status: "accepted" } },
    },
    today: TODAY,
    sub: {},
    selected: null,
    announce: (m) => msgs.push(m),
    save: () => {},
    rerender: () => root.replaceChildren(renderGroups(ws)),
    exportGroupPlan: (p) => exported.push(p),
  };
  ws.rerender();
  assert.equal(root.querySelector("[data-board]"), null, "no board before proposing");
  root
    .querySelector("form")
    .dispatchEvent(new dom.window.Event("submit", { cancelable: true, bubbles: true }));
  assert.ok(root.querySelector("[data-board]"));
  assert.equal(root.querySelectorAll("[data-card]").length, 12);
  assert.equal(root.querySelector("img"), null, "names are text, never markup");
  assert.ok(root.textContent.includes("<img src=x onerror=alert(1)>"));
  assert.match(root.textContent, /Regroup after this cycle/);
  assert.ok(
    [...root.querySelectorAll("[data-card]")].every(
      (c) =>
        c.getAttribute("draggable") === "true" &&
        c.querySelector("select[data-move]") &&
        c.querySelector("[data-lock]"),
    ),
  );
  const id = Object.keys(ws.state.groupPlans)[0];
  assert.ok(id);
  const card = root.querySelector("[data-card]");
  const sid = card.getAttribute("data-card");
  const from = card.closest("[data-group]").getAttribute("data-group");
  const sel = card.querySelector("select");
  const to = [...sel.options].find(
    (o) => o.value && o.value !== from && o.value.startsWith("g"),
  ).value;
  sel.value = to;
  sel.dispatchEvent(new dom.window.Event("change", { bubbles: true }));
  assert.equal(
    root.querySelector(`[data-card="${sid}"]`).closest("[data-group]").getAttribute("data-group"),
    to,
  );
  assert.equal(ws.state.groupPlans[id].overrides.length, 1);
  assert.ok(msgs.some((m) => /moved to/.test(m)));
  assert.ok(root.querySelector(`[data-card="${sid}"]`).textContent.includes("Moved by you"));
  // Drop onto a column (mouse alternative).
  const other = root.querySelectorAll("[data-card]")[5];
  const oid = other.getAttribute("data-card");
  const target = [...root.querySelectorAll("[data-group]")].find(
    (c) => c !== other.closest("[data-group]"),
  );
  const drop = new dom.window.Event("drop", { bubbles: true, cancelable: true });
  drop.dataTransfer = { getData: () => oid };
  target.dispatchEvent(drop);
  assert.equal(
    root.querySelector(`[data-card="${oid}"]`).closest("[data-group]").getAttribute("data-group"),
    target.getAttribute("data-group"),
  );
  assert.equal(ws.state.groupPlans[id].overrides.length, 2);
  // Lock toggle.
  root.querySelector("[data-lock]").dispatchEvent(new dom.window.Event("click", { bubbles: true }));
  assert.ok(Object.keys(ws.state.groupPlans[id].locks).length >= 3);
  // Generate, reassess, export.
  assert.equal(root.querySelector("[data-generated]"), null);
  root.querySelector("[data-generate]").click();
  assert.equal(
    root.querySelectorAll("[data-generated]").length,
    root.querySelectorAll("[data-group]").length,
  );
  root.querySelector("[data-reassess]").click();
  assert.equal(ws.state.reminders.length, 1);
  assert.equal(ws.state.reminders[0].kind, "reassess");
  assert.equal(ws.state.reminders[0].done, false);
  root.querySelector("[data-export]").click();
  assert.equal(exported.length, 1);
  assert.ok(exported[0].groups.length >= 2);
  delete ws.exportGroupPlan;
  root.querySelector("[data-export]").click();
  assert.match(root.querySelector("#pl-copy").value, /Why this group/);
  assert.deepEqual(ws.state.plans, { keep: { status: "accepted" } }, "older plans untouched");
  assert.doesNotMatch(root.textContent.replace(/Drop here/g, ""), ABILITY_WORDS);
});

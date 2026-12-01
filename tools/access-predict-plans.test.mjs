// Cycle plans: all eleven types, required fields, safety rules, and the Plans view (plus the Groups -> Plans link).
import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import { demoClass } from "../access-teacher/predictive/demo.js";
import { CYCLE_STEPS } from "../access-teacher/predictive/instruction-data.js";
import {
  buildPlan,
  EDITABLE_FIELDS,
  PLAN_TYPE_IDS,
  PLAN_TYPES,
  planText,
  REQUIRED_PLAN_FIELDS,
  validatePlan,
} from "../access-teacher/predictive/plan-builder.js";

const TODAY = new Date("2026-12-01T12:00:00Z");
const students = demoClass();
const SINGLE = new Set(["individual-goal", "language-conference"]);
const focus = { domain: "Writing", klu: "Explain" };
const forType = (type, extra = {}) =>
  buildPlan({
    type,
    students: SINGLE.has(type) ? students.slice(0, 1) : students.slice(0, 4),
    group: SINGLE.has(type) ? null : { id: "g1", name: "Group 1: Linking ideas" },
    focus,
    today: TODAY,
    ...extra,
  });
const rubric = (domain, n, scores) =>
  Array.from({ length: n }, (_, i) => ({
    id: `e${i}`,
    date: `2026-11-0${i + 1}`,
    domain,
    kind: "rubric",
    rubric: { id: "r", scores },
    note: "Used because in a sentence.",
  }));

test("there are exactly eleven plan types", () => {
  assert.deepEqual(
    [...PLAN_TYPE_IDS].sort(),
    [
      "co-teaching",
      "content-integration",
      "four-week-monitoring",
      "group-plan",
      "individual-goal",
      "language-conference",
      "pull-out",
      "push-in",
      "six-to-eight-week-intervention",
      "two-week-cycle",
      "weekly-esol",
    ].sort(),
  );
  for (const id of PLAN_TYPE_IDS) assert.ok(PLAN_TYPES[id].label && PLAN_TYPES[id].weeks >= 1);
});

test("every plan type has every required field and survives a JSON round trip", () => {
  for (const type of PLAN_TYPE_IDS) {
    const plan = forType(type);
    assert.deepEqual(validatePlan(plan), [], type);
    for (const key of REQUIRED_PLAN_FIELDS) assert.ok(key in plan, `${type}.${key}`);
    assert.deepEqual(JSON.parse(JSON.stringify(plan)), plan, `${type} is plain JSON`);
    assert.equal(plan.type, type);
    assert.equal(plan.status, "draft");
    assert.equal(plan.reviewed, false);
    assert.ok(plan.twrRoutines.length > 0 && plan.twrRoutines.every((r) => r.steps.length));
    assert.ok(plan.resources.length > 0);
    assert.ok(plan.supports.fadeSchedule.length >= 3);
  }
  assert.ok(EDITABLE_FIELDS.includes("documentedAccommodations"));
});

test("every plan runs the full cycle in order, laid out by days or weeks", () => {
  const shapes = {
    "weekly-esol": ["Day", 5],
    "two-week-cycle": ["Day", 10],
    "language-conference": ["Day", 5],
    "individual-goal": ["Week", 4],
    "four-week-monitoring": ["Week", 4],
    "group-plan": ["Week", 2],
    "six-to-eight-week-intervention": ["Week", 6],
  };
  for (const type of PLAN_TYPE_IDS) {
    const plan = forType(type);
    const phases = plan.sequence
      .flatMap((s) => s.items.map((i) => i.cyclePhase))
      .filter((p) => CYCLE_STEPS.includes(p));
    assert.deepEqual(phases, [...CYCLE_STEPS], `${type} cycle order`);
    assert.deepEqual(plan.cycle, [...CYCLE_STEPS]);
    assert.ok(
      plan.sequence.every((s) => s.items.length > 0),
      `${type} no empty slot`,
    );
    if (shapes[type]) {
      assert.match(plan.sequence[0].label, new RegExp(`^${shapes[type][0]} 1$`), type);
      assert.equal(plan.sequence.length, shapes[type][1], type);
    }
    assert.deepEqual(
      plan.feedbackRevision.map((f) => f.cyclePhase),
      ["Feedback", "Revision", "New independent attempt", "Updated planning"],
    );
  }
  assert.equal(forType("six-to-eight-week-intervention", { cycleLength: 8 }).sequence.length, 8);
  assert.equal(forType("six-to-eight-week-intervention", { cycleLength: 5 }).sequence.length, 6);
});

test("follow-up date, WIDA alignment and objectives are present and grounded", () => {
  const plan = forType("four-week-monitoring");
  assert.equal(plan.followUpAssessmentDate, "2026-12-29");
  assert.equal(plan.wida.gradeCluster, "6-8");
  assert.equal(plan.wida.klu, "Explain");
  assert.equal(plan.wida.domain, "Writing");
  assert.equal(plan.wida.standardsUrl, "https://wida.wisc.edu/teach/standards/eld");
  assert.equal(plan.wida.chartsUrl, "https://wida.wisc.edu/resources/wida-language-charts-pdf");
  assert.match(plan.languageObjective, /^Students will write/);
  assert.ok(plan.contentObjective.length > 20);
  assert.ok(plan.successCriteria.every((c) => /^I /.test(c)));
  assert.match(plan.supports.keepsGradeLevelDemand, /grade level/);
  assert.match(planText(plan), /Follow-up assessment: 2026-12-29/);
  const content = forType("content-integration", {
    focus: { ...focus, contentArea: "ELD-SC", topic: "the water cycle" },
  });
  assert.equal(content.wida.contentArea, "ELD-SC");
  assert.match(content.contentObjective, /natural phenomenon/);
  assert.match(content.languageObjective, /water cycle/);
});

test("accommodations are teacher-entered only; scores and evidence never fill them", () => {
  const evidence = { [students[0].id]: rubric("Writing", 4, { "Linking ideas": 1 }) };
  evidence[students[0].id][0].note = "IEP meeting notes mention reading support";
  for (const type of PLAN_TYPE_IDS) {
    const plan = forType(type, { evidence });
    assert.equal(plan.documentedAccommodations, "", type);
    assert.match(plan.accommodationsNote, /never infers/);
    assert.doesNotMatch(
      JSON.stringify({ ...plan, sourceEvidence: null, accommodationsNote: null }),
      /\b(disabilit\w*|IEP|504|dyslex\w*|special education)\b/i,
      type,
    );
  }
});

test("reported scores and classroom evidence stay in separate lists; plans say when they need confirming", () => {
  const scoreOnly = forType("group-plan");
  assert.equal(scoreOnly.basis.needsConfirmation, true);
  assert.match(scoreOnly.basis.confirmWith, /starting point to confirm with classroom work/);
  assert.equal(scoreOnly.sourceEvidence.classroom.length, 0);
  assert.ok(scoreOnly.sourceEvidence.reported.length === 4);
  const evidence = Object.fromEntries(
    students.slice(0, 4).map((s) => [s.id, rubric("Writing", 1, { "Linking ideas": 2 })]),
  );
  const withEvidence = forType("group-plan", { evidence });
  assert.equal(withEvidence.basis.needsConfirmation, false);
  assert.equal(withEvidence.focus.key, "connectors");
  assert.equal(withEvidence.sourceEvidence.classroom.length, 4);
  assert.ok(withEvidence.sourceEvidence.reported.every((r) => !/Rubric/.test(r.text)));
  assert.ok(withEvidence.sourceEvidence.classroom.every((r) => !/level \d/.test(r.text)));
  assert.equal(
    withEvidence.basis.mixedComparability,
    true,
    "the demo class includes a student from another grade cluster",
  );
});

test("plans are deterministic and invalid input fails fast", () => {
  assert.equal(JSON.stringify(forType("weekly-esol")), JSON.stringify(forType("weekly-esol")));
  assert.notEqual(forType("weekly-esol").id, forType("pull-out").id);
  assert.throws(() => buildPlan({ type: "nope", students, focus }), TypeError);
  assert.throws(
    () => buildPlan({ type: "group-plan", students, focus: { domain: "Math" } }),
    TypeError,
  );
  assert.throws(() => buildPlan({ type: "group-plan", students: [], focus }), TypeError);
  assert.ok(validatePlan({ type: "group-plan" }).length > 5);
});

test("Plans view: three choices to a draft, every field editable, save, review, older plans untouched", async () => {
  const dom = new JSDOM("<!doctype html><body><div id='root'></div></body>", {
    pretendToBeVisual: true,
  });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.Node = dom.window.Node;
  const { renderPlans } = await import("../access-teacher/predictive/view-plans.js");
  const { renderGroups } = await import("../access-teacher/predictive/view-groups.js");
  const root = document.getElementById("root");
  const msgs = [];
  const ws = {
    mode: "demo",
    students,
    state: {
      groupPlans: {},
      plans2: {},
      evidence: {},
      reminders: [],
      notes: {},
      plans: { old: { status: "accepted" } },
    },
    today: TODAY,
    sub: {},
    selected: null,
    announce: (m) => msgs.push(m),
    save: () => {},
    rerender: () => root.replaceChildren(renderPlans(ws)),
  };
  ws.rerender();
  assert.ok(
    root.querySelector("#pl-type") &&
      root.querySelector("#pl-who") &&
      root.querySelector("[data-build]"),
  );
  assert.equal(root.querySelectorAll("form select").length >= 2, true);
  assert.equal(root.querySelector("[data-plan-form]"), null);
  root
    .querySelector("form")
    .dispatchEvent(new dom.window.Event("submit", { cancelable: true, bubbles: true }));
  const form = root.querySelector("[data-plan-form]");
  assert.ok(form, "draft appears after Build draft");
  const fields = form.querySelectorAll("textarea, input[type=text], input[type=date]");
  assert.ok(fields.length > 20, `editable fields: ${fields.length}`);
  assert.match(form.textContent, /WIDA Language Charts \(Released August 2026\)/);
  assert.ok(form.querySelector('a[href="https://wida.wisc.edu/teach/standards/eld"]'));
  assert.match(form.textContent, /starting point to confirm with classroom work/);
  const notes = [...form.querySelectorAll("textarea")].find((t) =>
    t.closest(".pi-field").textContent.startsWith("Notes"),
  );
  notes.value = "Check again after the unit test.";
  form.dispatchEvent(new dom.window.Event("submit", { cancelable: true, bubbles: true }));
  const saved = Object.values(ws.state.plans2);
  assert.equal(saved.length, 1);
  assert.equal(saved[0].teacherNotes, "Check again after the unit test.");
  assert.equal(saved[0].documentedAccommodations, "");
  assert.deepEqual(ws.state.plans, { old: { status: "accepted" } });
  assert.ok(msgs.includes("Plan saved."));
  assert.ok(root.querySelector("[data-saved-plan]"));
  root.querySelector("[data-review]").click();
  assert.equal(Object.values(ws.state.plans2)[0].reviewed, true);
  assert.equal(root.querySelector("[data-review]"), null);
  assert.match(root.querySelector("[data-saved-plan]").textContent, /Reviewed 2026-12-01/);
  assert.ok(root.querySelector("[data-saved-plan] a[data-activity]"), "resources are linked");
  // Groups from the board appear as a choice.
  const groupsRoot = document.createElement("div");
  ws.rerender = () => groupsRoot.replaceChildren(renderGroups(ws));
  ws.rerender();
  groupsRoot
    .querySelector("form")
    .dispatchEvent(new dom.window.Event("submit", { cancelable: true, bubbles: true }));
  assert.ok(Object.keys(ws.state.groupPlans).length === 1);
  ws.rerender = () => root.replaceChildren(renderPlans(ws));
  ws.sub.plans.who = "";
  ws.rerender();
  assert.ok(root.querySelector("#pl-who optgroup[label^='Groups']"));
  assert.match(root.querySelector("#pl-who").value, /^g:gp-/);
  root
    .querySelector("form")
    .dispatchEvent(new dom.window.Event("submit", { cancelable: true, bubbles: true }));
  assert.match(root.querySelector("[data-plan-form] input").value, /Group 1/);
  // Plans from a malicious student name stay text.
  students[1].name = "<script>alert(1)</script>";
  ws.sub.plans.who = `s:${students[1].id}`;
  ws.rerender();
  root
    .querySelector("form")
    .dispatchEvent(new dom.window.Event("submit", { cancelable: true, bubbles: true }));
  assert.equal(root.querySelector("script"), null);
});

// WIDA Data Studio classroom evidence: validation and normalization, rubric comparability, Theil-Sen change
// detection, reminders, the feedback loop, immutability, the fabricated demo generator, and a JSDOM smoke test of
// the evidence view. Fabricated data only.
import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import {
  addEvidence,
  cycleComparison,
  cycleFor,
  evidenceOf,
  feedbackCycleStatus,
  normalizeEvidence,
  perCriterionSeries,
  removeEvidence,
  setLoopStep,
  timeline,
  updateEvidence,
  upsertCycle,
  validateEntry,
} from "../access-teacher/predictive/evidence.js";
import { applyDemoEvidence, demoEvidence } from "../access-teacher/predictive/evidence-demo.js";
import {
  addReminder,
  dueReminders,
  setReminderDone,
  suggestReminders,
  upcomingReminders,
} from "../access-teacher/predictive/evidence-reminders.js";
import {
  criterionIds,
  RUBRICS,
  rubricById,
} from "../access-teacher/predictive/evidence-rubrics.js";
import {
  analyzeChange,
  independentShare,
  mulberry32,
  theilSen,
  theilSenSlope,
} from "../access-teacher/predictive/evidence-stats.js";

const TODAY = "2026-12-01";
const S1 = "stu-1";
const CBS = "write-because-but-so";
const EXPL = "write-evidence-explanation";
const scores3 = (a, b, c) => ({ connect: a, sentence: b, words: c });
const entry = (over = {}) => ({
  id: over.id || `e-${Math.random().toString(36).slice(2, 8)}`,
  date: "2026-11-10",
  domain: "Writing",
  rubric: { id: CBS, scores: scores3(2, 3, 2) },
  ...over,
});
const add = (state, raw, sid = S1) => {
  const r = addEvidence(state, sid, raw, { today: TODAY });
  assert.ok(r.ok, r.errors.join("; "));
  return r.state;
};
const snapshot = (x) => JSON.parse(JSON.stringify(x));

test("rubrics: 8-10 short classroom rubrics with 3-4 criteria and four descriptors each", () => {
  assert.ok(RUBRICS.length >= 8 && RUBRICS.length <= 10);
  const ids = new Set();
  for (const r of RUBRICS) {
    assert.ok(!ids.has(r.id));
    ids.add(r.id);
    assert.ok(r.criteria.length >= 3 && r.criteria.length <= 4, r.id);
    assert.ok(r.minutesToScore >= 1);
    assert.ok([null, "Narrate", "Inform", "Explain", "Argue"].includes(r.kluFocus));
    for (const c of r.criteria)
      for (const n of [1, 2, 3, 4]) assert.ok(c.descriptors[n]?.length > 5, `${r.id}.${c.id}.${n}`);
  }
  assert.deepEqual(criterionIds(CBS), ["connect", "sentence", "words"]);
});

test("validateEntry normalizes a good entry and fills defaults", () => {
  const r = validateEntry(entry({ id: "a", note: "  fine  " }), { today: TODAY });
  assert.ok(r.ok);
  assert.equal(r.entry.kind, "writing");
  assert.equal(r.entry.note, "fine");
  assert.equal(r.entry.attempt, null);
  assert.equal(r.entry.cycleId, null);
});

test("validateEntry rejects bad dates, domains, scores and unscored rubrics", () => {
  const bad = (over, re) => {
    const r = validateEntry(entry(over), { today: TODAY });
    assert.equal(r.ok, false);
    assert.match(r.errors.join(" "), re);
  };
  bad({ date: "2026-02-30" }, /real date/);
  bad({ date: "2026-12-03" }, /future/);
  assert.ok(
    validateEntry(entry({ date: "2026-12-02" }), { today: TODAY }).ok,
    "tomorrow is allowed",
  );
  bad({ domain: "Math" }, /Domain/);
  bad({ rubric: { id: CBS, scores: scores3(5, 3, 2) } }, /1 to 4/);
  bad({ rubric: { id: CBS, scores: scores3(2.5, 3, 2) } }, /1 to 4/);
  bad({ rubric: { id: CBS, scores: { connect: 2, sentence: 3 } } }, /not seen/);
  bad({ rubric: { id: CBS, scores: scores3(null, null, null) } }, /at least one/);
  bad({ rubric: { id: "nope", scores: {} } }, /Unknown rubric/);
  bad({ domain: "Reading" }, /Writing rubric/);
  bad({ rubric: null, note: "" }, /rubric score or a note/);
  bad({ attempt: "third" }, /Attempt/);
});

test("an explicit null marks a criterion not seen and is stored as absent, not zero", () => {
  const r = validateEntry(entry({ rubric: { id: CBS, scores: scores3(3, null, 4) } }), {
    today: TODAY,
  });
  assert.ok(r.ok);
  assert.deepEqual(r.entry.rubric.scores, { connect: 3, words: 4 });
});

test("normalizeEvidence is lenient on stored data and drops untrustworthy entries", () => {
  const { evidence, dropped } = normalizeEvidence({
    [S1]: [
      entry({ id: "ok", rubric: { id: CBS, scores: { connect: 3 } } }),
      { id: "bad-date", date: "yesterday", domain: "Writing", note: "x" },
      entry({ id: "dup" }),
      entry({ id: "dup" }),
      { id: "note-only", date: "2026-11-01", domain: "Speaking", note: "talked a lot" },
      {
        id: "unknown-rubric",
        date: "2026-11-01",
        domain: "Speaking",
        rubric: { id: "zzz", scores: { a: 1 } },
      },
    ],
  });
  assert.deepEqual(
    evidence[S1].map((e) => e.id),
    ["ok", "dup", "note-only"],
  );
  assert.equal(dropped, 3);
  assert.equal(evidence[S1][2].kind, "note");
});

test("addEvidence, updateEvidence and removeEvidence never mutate their input", () => {
  const s0 = { evidence: {}, cycles: {}, reminders: [] };
  const before = snapshot(s0);
  const r1 = addEvidence(s0, S1, entry({ id: "x1" }), { today: TODAY });
  assert.deepEqual(s0, before);
  assert.notEqual(r1.state, s0);
  const s1 = r1.state;
  const frozen = snapshot(s1);
  const r2 = updateEvidence(
    s1,
    S1,
    "x1",
    { note: "changed", rubric: { id: CBS, scores: scores3(4, 4, null) } },
    { today: TODAY },
  );
  assert.ok(r2.ok, r2.errors.join(";"));
  assert.deepEqual(s1, frozen);
  assert.equal(r2.state.evidence[S1][0].note, "changed");
  assert.deepEqual(r2.state.evidence[S1][0].rubric.scores, { connect: 4, sentence: 4 });
  const r3 = removeEvidence(r2.state, S1, "x1");
  assert.equal(r3.state.evidence[S1].length, 0);
  assert.equal(r2.state.evidence[S1].length, 1);
  assert.equal(updateEvidence(s1, S1, "missing", {}, { today: TODAY }).ok, false);
  assert.equal(
    addEvidence(s1, S1, entry({ id: "x1" }), { today: TODAY }).ok,
    false,
    "duplicate id refused",
  );
});

test("updateEvidence revalidates strictly and keeps unscored criteria unscored", () => {
  const s = add({}, entry({ id: "u", rubric: { id: CBS, scores: scores3(2, null, 3) } }));
  const bad = updateEvidence(s, S1, "u", { date: "2099-01-01" }, { today: TODAY });
  assert.equal(bad.ok, false);
  const ok = updateEvidence(s, S1, "u", { note: "n" }, { today: TODAY });
  assert.deepEqual(ok.entry.rubric.scores, { connect: 2, words: 3 });
});

test("timeline sorts by date, domain, kind and keeps unscored entries as null mean", () => {
  let s = {};
  s = add(
    s,
    entry({ id: "b", date: "2026-11-05", domain: "Speaking", rubric: null, note: "chat" }),
  );
  s = add(s, entry({ id: "a", date: "2026-11-05", domain: "Writing" }));
  s = add(s, entry({ id: "c", date: "2026-11-01", domain: "Writing" }));
  const rows = timeline(s, S1);
  assert.deepEqual(
    rows.map((r) => r.id),
    ["c", "b", "a"],
  );
  assert.equal(rows[1].mean, null);
  assert.ok(Math.abs(rows[0].mean - 7 / 3) < 1e-9);
  assert.deepEqual(
    timeline(s, S1, { domain: "Speaking" }).map((r) => r.id),
    ["b"],
  );
  assert.deepEqual(
    timeline(s, S1, { from: "2026-11-03" }).map((r) => r.id),
    ["b", "a"],
  );
});

test("perCriterionSeries leaves a gap for a criterion not seen", () => {
  let s = add(
    {},
    entry({ id: "p1", date: "2026-11-01", rubric: { id: CBS, scores: scores3(2, null, 3) } }),
  );
  s = add(
    s,
    entry({ id: "p2", date: "2026-11-08", rubric: { id: CBS, scores: scores3(3, 3, 3) } }),
  );
  const out = perCriterionSeries(s, S1, CBS);
  const sentence = out.criteria.find((c) => c.id === "sentence");
  assert.deepEqual(
    sentence.points.map((p) => p.date),
    ["2026-11-08"],
  );
  assert.deepEqual(sentence.missingDates, ["2026-11-01"]);
});

const cycleState = () => {
  let s = { evidence: {}, cycles: {}, reminders: [] };
  s = upsertCycle(s, {
    id: "c1",
    label: "Cycle 1",
    studentIds: [S1],
    startDate: "2026-10-01",
    reviewDate: "2026-10-15",
    focus: { domain: "Writing" },
    status: "reviewed",
  }).state;
  s = upsertCycle(s, {
    id: "c2",
    label: "Cycle 2",
    studentIds: [S1],
    startDate: "2026-11-01",
    reviewDate: "2026-11-15",
    focus: { domain: "Writing" },
    status: "active",
  }).state;
  return s;
};

test("cycleComparison compares the same rubric to itself", () => {
  let s = cycleState();
  s = add(
    s,
    entry({
      id: "k1",
      date: "2026-10-05",
      cycleId: "c1",
      rubric: { id: CBS, scores: scores3(1, 2, 2) },
    }),
  );
  s = add(
    s,
    entry({
      id: "k2",
      date: "2026-11-05",
      cycleId: "c2",
      rubric: { id: CBS, scores: scores3(3, 3, 2) },
    }),
  );
  const r = cycleComparison(s, S1, "c1", "c2");
  assert.ok(r.comparable);
  const c = r.comparisons[0].criteria.find((x) => x.id === "connect");
  assert.equal(c.diff, 2);
  assert.match(r.comparisons[0].summary, /higher in the second cycle/);
  assert.match(r.comparisons[0].summary, /few entries/);
});

test("cycleComparison refuses different rubrics and says why", () => {
  let s = cycleState();
  s = add(s, entry({ id: "k1", date: "2026-10-05", cycleId: "c1" }));
  s = add(
    s,
    entry({
      id: "k2",
      date: "2026-11-05",
      cycleId: "c2",
      rubric: { id: EXPL, scores: { claim: 3, evidence: 3, reason: 2, precision: 2 } },
    }),
  );
  const r = cycleComparison(s, S1, "c1", "c2");
  assert.equal(r.comparable, false);
  assert.match(r.reasons.join(" "), /different rubrics are never compared/);
  assert.deepEqual(r.onlyA, [CBS]);
  assert.deepEqual(r.onlyB, [EXPL]);
});

test("cycleComparison explains other reasons it cannot compare", () => {
  const s = cycleState();
  assert.match(cycleComparison(s, S1, "c1", "c1").reasons[0], /two different/);
  assert.match(cycleComparison(s, S1, "c1", "nope").reasons[0], /Choose two cycles/);
  assert.match(cycleComparison(s, S1, "c1", "c2").reasons.join(" "), /No rubric scores/);
  assert.match(cycleComparison(s, "other", "c1", "c2").reasons.join(" "), /not in the first cycle/);
});

test("cycleFor finds the active cycle that covers a date", () => {
  const s = cycleState();
  assert.equal(cycleFor(s, S1, "2026-11-10").id, "c2");
  assert.equal(cycleFor(s, S1, "2026-10-20"), null);
  assert.equal(
    upsertCycle(s, { label: "", studentIds: [], startDate: "x", reviewDate: "y" }).ok,
    false,
  );
  assert.equal(
    upsertCycle(s, {
      label: "L",
      studentIds: [S1],
      startDate: "2026-11-10",
      reviewDate: "2026-11-01",
    }).ok,
    false,
  );
});

test("Theil-Sen slope matches the hand-computed median of pairwise slopes", () => {
  // x = 0,7,14,21 days; y = 1,2,2,3. Pairwise slopes per day: 1/7, 1/14, 2/21, 0, 1/14, 1/7.
  // Sorted: 0, 1/14, 1/14, 2/21, 1/7, 1/7. Median = (1/14 + 2/21) / 2 = 1/12 per day.
  const pts = [0, 7, 14, 21].map((x, i) => ({ x, y: [1, 2, 2, 3][i] }));
  assert.ok(Math.abs(theilSenSlope(pts) - 1 / 12) < 1e-12);
  const fit = theilSen(pts);
  assert.ok(Math.abs(fit.slope - 1 / 12) < 1e-12);
  assert.equal(
    theilSenSlope([
      { x: 1, y: 1 },
      { x: 1, y: 3 },
    ]),
    null,
  );
  // x = 0,1,2; y = 5,1,3: slopes -4, -1, 2 -> median -1.
  assert.equal(
    theilSenSlope([
      { x: 0, y: 5 },
      { x: 1, y: 1 },
      { x: 2, y: 3 },
    ]),
    -1,
  );
});

test("bootstrap interval is deterministic for a fixed seed", () => {
  const pts = [0, 7, 14, 21, 28].map((x, i) => ({ x, y: [1, 1.5, 2, 2.2, 3][i] }));
  assert.deepEqual(theilSen(pts).interval, theilSen(pts).interval);
  assert.equal(theilSen(pts).interval.length, 2);
  const r = mulberry32(5);
  const a = [r(), r()];
  const r2 = mulberry32(5);
  assert.deepEqual(a, [r2(), r2()]);
});

const seriesEntries = (ys, { rubric = CBS, start = "2026-09-01", stepDays = 7 } = {}) => {
  const d0 = Date.parse(`${start}T00:00:00Z`);
  return ys.map((y, i) => ({
    id: `s${i}`,
    date: new Date(d0 + i * stepDays * 864e5).toISOString().slice(0, 10),
    domain: "Writing",
    rubric: { id: rubric, scores: scores3(y, y, y) },
  }));
};

test("analyzeChange: too few observations, short span, mixed rubrics", () => {
  assert.equal(analyzeChange(seriesEntries([1, 2, 3])).type, "too-few-observations");
  assert.match(
    analyzeChange(seriesEntries([1, 2, 3])).reason,
    /Not enough observations to describe a trend/,
  );
  assert.equal(analyzeChange(seriesEntries([1, 2, 3, 4], { stepDays: 2 })).code, "short-span");
  const mixed = [
    ...seriesEntries([1, 2, 3, 4]),
    ...seriesEntries([1, 2, 3, 4], { rubric: "read-text-evidence" }).map((e) => ({
      ...e,
      rubric: { id: "read-text-evidence", scores: { main: 2, find: 2, explain: 2 } },
    })),
  ];
  const r = analyzeChange(mixed);
  assert.equal(r.type, "too-few-observations");
  assert.equal(r.code, "mixed-rubrics");
  assert.match(r.reason, /never compared/);
});

test("analyzeChange: likely-increase, likely-decrease and no-clear-change with readable reasons", () => {
  const up = analyzeChange(seriesEntries([1, 1, 2, 2, 3, 3, 4, 4]));
  assert.equal(up.type, "likely-increase");
  assert.ok(up.slopePerWeek > 0 && up.interval[0] > 0);
  assert.match(up.reason, /rose about/);
  const down = analyzeChange(seriesEntries([4, 4, 3, 3, 2, 2, 1, 1]));
  assert.equal(down.type, "likely-decrease");
  const flat = analyzeChange(seriesEntries([2, 2, 2, 2, 2, 2]));
  assert.equal(flat.type, "no-clear-change");
  const noisy = analyzeChange(seriesEntries([2, 3, 2, 3, 2, 3]));
  assert.equal(noisy.type, "no-clear-change");
  assert.match(noisy.reason, /small sample/);
});

test("analyzeChange only uses entries that scored every criterion and says so", () => {
  const e = seriesEntries([1, 2, 3, 4, 4]);
  e[0].rubric.scores.words = null;
  const r = analyzeChange(e);
  assert.equal(r.n, 4);
  assert.match(r.reason, /left out/);
});

test("independentShare counts only recorded attempts and never returns 0 for none", () => {
  assert.equal(independentShare([{ attempt: null }, { attempt: null }]).share, null);
  const r = independentShare([
    { attempt: "first" },
    { attempt: "revised" },
    { attempt: "independent" },
    { attempt: null },
  ]);
  assert.equal(r.attempts, 3);
  assert.ok(Math.abs(r.share - 1 / 3) < 1e-12);
});

test("reminders: due and upcoming on fixed dates; done removes them", () => {
  let s = { reminders: [] };
  for (const [due, text] of [
    ["2026-11-25", "a"],
    ["2026-12-01", "b"],
    ["2026-12-10", "c"],
    ["2027-02-01", "d"],
  ])
    s = addReminder(s, { studentId: S1, dueDate: due, kind: "collect", text }).state;
  assert.deepEqual(
    dueReminders(s, TODAY).map((r) => r.text),
    ["a", "b"],
  );
  assert.deepEqual(
    upcomingReminders(s, TODAY).map((r) => r.text),
    ["c"],
  );
  const id = dueReminders(s, TODAY)[0].id;
  const s2 = setReminderDone(s, id).state;
  assert.deepEqual(
    dueReminders(s2, TODAY).map((r) => r.text),
    ["b"],
  );
  assert.equal(s.reminders.find((r) => r.id === id).done, false, "input untouched");
  assert.equal(
    addReminder(s, { dueDate: "2026-12-01", kind: "collect", text: "x" }).ok,
    false,
    "needs student or group",
  );
  assert.equal(
    addReminder(s, {
      studentId: S1,
      groupId: "g",
      dueDate: "2026-12-01",
      kind: "collect",
      text: "x",
    }).ok,
    false,
  );
});

test("suggestReminders: 4-week cadence, cycle review and a missing domain", () => {
  const students = [{ id: S1 }, { id: "stu-2" }, { id: "stu-3" }];
  let s = cycleState();
  // stu-1: last evidence 2026-11-03 -> next check 2026-12-01, and Writing is the only domain used (others 6+ weeks "missing" since first entry 2026-09-01)
  s = add(s, entry({ id: "a", date: "2026-09-01" }));
  s = add(s, entry({ id: "b", date: "2026-11-03" }));
  // stu-2: recent evidence in all domains, nothing due
  for (const d of ["Listening", "Speaking", "Reading", "Writing"])
    s = add(
      s,
      entry({ id: `r-${d}`, date: "2026-11-25", domain: d, rubric: null, note: "n" }),
      "stu-2",
    );
  const out = suggestReminders(s, students, TODAY);
  const mine = out.find((x) => x.studentId === S1);
  assert.equal(mine.kind, "collect");
  assert.match(mine.text, /Progress check due 2026-12-01/);
  assert.match(mine.text, /No evidence in Listening, Speaking, Reading for 6\+ weeks/);
  assert.ok(!out.some((x) => x.studentId === "stu-2"));
  assert.match(out.find((x) => x.studentId === "stu-3").text, /No classroom evidence/);
  // cycle 2 reviews 2026-11-15 and is not reviewed, so it is a suggestion; cycle 1 is reviewed.
  const review = out.filter((x) => x.kind === "review");
  assert.deepEqual(
    review.map((x) => x.groupId),
    ["c2"],
  );
  // An existing open reminder suppresses the suggestion.
  const s2 = addReminder(s, {
    studentId: S1,
    dueDate: TODAY,
    kind: "collect",
    text: "already",
  }).state;
  assert.ok(!suggestReminders(s2, students, TODAY).some((x) => x.studentId === S1));
});

test("feedbackCycleStatus walks every stage in order", () => {
  const OBJ = "obj-1";
  const att = (id, attempt, date, extra = {}) =>
    entry({ id, date, objectiveId: OBJ, attempt, ...extra });
  let s = {};
  let st = feedbackCycleStatus(s, S1, OBJ);
  assert.equal(st.next, "evidence");
  assert.equal(st.missing.length, 7);

  s = add(s, entry({ id: "ev", date: "2026-11-01", objectiveId: OBJ }));
  assert.equal(feedbackCycleStatus(s, S1, OBJ).next, "response");
  s = setLoopStep(s, S1, OBJ, "response", "2026-11-02").state;
  assert.equal(feedbackCycleStatus(s, S1, OBJ).next, "attempt");
  s = add(s, att("a1", "first", "2026-11-04", { supportLevel: "high" }));
  assert.equal(feedbackCycleStatus(s, S1, OBJ).next, "feedback");
  s = setLoopStep(s, S1, OBJ, "feedback", "2026-11-05").state;
  assert.equal(feedbackCycleStatus(s, S1, OBJ).next, "revision");
  s = add(s, att("a2", "revised", "2026-11-06", { supportLevel: "some" }));
  assert.equal(feedbackCycleStatus(s, S1, OBJ).next, "independent");
  s = add(s, att("a3", "independent", "2026-11-12", { supportLevel: "some" }));
  const withSupport = feedbackCycleStatus(s, S1, OBJ);
  assert.equal(withSupport.next, "independent");
  assert.match(withSupport.summary, /with support/);
  s = updateEvidence(s, S1, "a3", { supportLevel: "none" }, { today: TODAY }).state;
  assert.equal(feedbackCycleStatus(s, S1, OBJ).next, "planning");
  s = setLoopStep(s, S1, OBJ, "planUpdated", "2026-11-13").state;
  st = feedbackCycleStatus(s, S1, OBJ);
  assert.ok(st.complete);
  assert.equal(st.next, null);
  assert.deepEqual(st.missing, []);
});

test("feedbackCycleStatus flags work recorded out of order", () => {
  let s = add({}, entry({ id: "r", date: "2026-11-06", objectiveId: "o", attempt: "revised" }));
  const st = feedbackCycleStatus(s, S1, "o");
  assert.equal(st.next, "response");
  assert.ok(st.outOfOrder.includes("revision"));
  assert.equal(setLoopStep(s, S1, "o", "bogus", "2026-11-06").ok, false);
});

const STUDENTS = ["d1", "d2", "d3", "d4", "d5", "d6"].map((id) => ({
  id,
  name: `Demo ${id}`,
  section: id < "d4" ? "A" : "B",
  official: [],
  interim: [],
}));

test("demoEvidence is deterministic, valid, fictional and covers each student", () => {
  const a = demoEvidence(STUDENTS, TODAY);
  const b = demoEvidence(STUDENTS, TODAY);
  assert.deepEqual(a, b);
  assert.notDeepEqual(demoEvidence(STUDENTS, "2026-12-02"), a);
  const { evidence, dropped } = normalizeEvidence(a.evidence, { today: TODAY });
  assert.equal(dropped, 0);
  for (const s of STUDENTS) {
    assert.ok(evidence[s.id].length >= 8, s.id);
    for (const e of evidence[s.id]) {
      assert.ok(e.date <= TODAY);
      assert.ok(!e.note.includes("Demo"), "notes carry no names");
      assert.equal(e.sourceNote, "Sample evidence (fictional)");
    }
  }
  assert.ok(Object.keys(a.cycles).length === 2);
});

test("demo evidence supports change detection for repeated rubric and applyDemoEvidence keeps existing data", () => {
  const { evidence } = demoEvidence(STUDENTS, TODAY);
  const rows = evidence.d1.filter((e) => e.rubric.id === CBS);
  assert.ok(analyzeChange(rows).n >= 4);
  const base = add({ evidence: {}, cycles: {} }, entry({ id: "mine" }), "d1");
  const { state, added } = applyDemoEvidence(base, STUDENTS, TODAY);
  assert.equal(added, 5);
  assert.equal(state.evidence.d1.length, 1);
  assert.equal(base.evidence.d2, undefined, "input untouched");
});

// ---------- JSDOM smoke test of the evidence view ----------
const dom = new JSDOM("<!doctype html><body></body>", { pretendToBeVisual: true });
globalThis.document = dom.window.document;
globalThis.Node = dom.window.Node;
const { renderEvidence } = await import("../access-teacher/predictive/view-evidence.js");

function fabricatedWs(over = {}) {
  const host = document.createElement("div");
  document.body.append(host);
  const ws = {
    mode: "real",
    students: STUDENTS,
    state: { evidence: {}, cycles: {}, reminders: [] },
    today: new Date(2026, 11, 1, 12),
    view: "quick",
    selected: "d1",
    sub: {},
    saves: 0,
    announced: [],
    went: [],
    save() {
      ws.saves++;
    },
    announce(m) {
      ws.announced.push(m);
    },
    go(id) {
      ws.went.push(id);
    },
    rerender() {
      host.replaceChildren(renderEvidence(ws));
    },
    host,
    ...over,
  };
  ws.rerender();
  return ws;
}
const q = (ws, sel) => ws.host.querySelector(sel);
const click = (el) =>
  el.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true, cancelable: true }));
const setVal = (el, v) => {
  el.value = v;
  el.dispatchEvent(new dom.window.Event("change", { bubbles: true }));
};

test("view: renders the four sub-sections without throwing and states the ACCESS separation", () => {
  const ws = fabricatedWs();
  assert.match(ws.host.textContent, /not ACCESS scores/i);
  for (const id of ["quick", "timeline", "cycles", "reminders"]) {
    ws.sub.evidence = id;
    ws.rerender();
    assert.ok(ws.host.querySelector(`[data-testid="ev-section-${id}"]`), id);
  }
});

test("view: Quick add stores an entry from the DOM controls and saves", () => {
  const ws = fabricatedWs();
  setVal(q(ws, '[data-testid="ev-rubric"]'), CBS);
  click(q(ws, `[data-testid="ev-score-connect-3"]`));
  click(q(ws, `[data-testid="ev-score-words-2"]`));
  setVal(q(ws, '[data-testid="ev-note"]'), "Used because on her own.");
  click(q(ws, '[data-testid="ev-save"]'));
  const list = ws.state.evidence.d1;
  assert.equal(list.length, 1);
  assert.deepEqual(list[0].rubric.scores, { connect: 3, words: 2 });
  assert.equal(list[0].date, "2026-12-01");
  assert.equal(list[0].domain, "Writing");
  assert.equal(list[0].note, "Used because on her own.");
  assert.ok(ws.saves >= 1);
  assert.match(q(ws, '[data-testid="ev-status"]').textContent, /Saved/);
});

test("view: Quick add refuses an entry with nothing scored and stores nothing", () => {
  const ws = fabricatedWs();
  click(q(ws, '[data-testid="ev-save"]'));
  assert.equal((ws.state.evidence.d1 || []).length, 0);
  assert.match(q(ws, '[data-testid="ev-status"]').textContent, /at least one|Score/i);
});

test("view: bulk mode stores one entry per student row that has a score", () => {
  const ws = fabricatedWs();
  click(q(ws, '[data-testid="ev-mode-bulk"]'));
  setVal(q(ws, '[data-testid="ev-rubric"]'), CBS);
  setVal(q(ws, '[data-testid="ev-bulk-d1-connect"]'), "3");
  setVal(q(ws, '[data-testid="ev-bulk-d2-sentence"]'), "2");
  click(q(ws, '[data-testid="ev-bulk-save"]'));
  assert.equal(ws.state.evidence.d1.length, 1);
  assert.equal(ws.state.evidence.d2.length, 1);
  assert.equal(ws.state.evidence.d3, undefined);
});

test("view: timeline shows ACCESS dates as a separate marker class and honest small-sample text", () => {
  const students = STUDENTS.map((s, i) =>
    i === 0
      ? {
          ...s,
          official: [
            {
              assessment: "ACCESS",
              year: "2025-26",
              levels: { Listening: 3, Speaking: 3, Reading: 3, Writing: 3 },
              overall: 3,
              date: "2026-02-10",
            },
          ],
        }
      : s,
  );
  const ws = fabricatedWs({ students });
  ws.state = add(ws.state, entry({ id: "t1" }), "d1");
  ws.sub.evidence = "timeline";
  ws.rerender();
  assert.ok(ws.host.querySelector("svg .ev-access-mark"), "ACCESS marker present");
  assert.ok(ws.host.querySelector("svg .ev-dot"), "evidence dot present");
  assert.match(ws.host.textContent, /Not enough observations to describe a trend/);
  assert.ok(ws.host.querySelector("table"), "table alternative present");
  assert.ok(!ws.host.querySelector("svg .ev-trend"), "no trend line drawn");
});

test("view: demo evidence button appears only in demo mode and fills the state", () => {
  const real = fabricatedWs();
  assert.equal(real.host.querySelector('[data-testid="ev-demo"]'), null);
  const demo = fabricatedWs({ mode: "demo" });
  click(demo.host.querySelector('[data-testid="ev-demo"]'));
  assert.ok(demo.state.evidence.d1.length >= 8);
  assert.ok(demo.saves >= 1);
});

test("view: reminders open the student and mark done", () => {
  const ws = fabricatedWs();
  ws.state = addReminder(ws.state, {
    studentId: "d2",
    dueDate: "2026-11-30",
    kind: "collect",
    text: "Collect a speaking sample.",
  }).state;
  ws.sub.evidence = "reminders";
  ws.rerender();
  click(q(ws, '[data-testid="ev-open-student"]'));
  assert.equal(ws.selected, "d2");
  assert.deepEqual(ws.went, ["students"]);
  click(q(ws, '[data-testid="ev-reminder-done"]'));
  assert.equal(ws.state.reminders[0].done, true);
  assert.ok(ws.saves >= 1);
});

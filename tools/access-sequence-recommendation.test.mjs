import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import {
  recommendSequence,
  sequenceBand,
  sequenceLink,
} from "../access-teacher/predictive/sequence-recommendation.js";

const today = new Date("2026-12-10T12:00:00Z");
const report = (extra = {}) => ({
  year: "2025-26",
  date: "2026-03-15",
  grade: 6,
  assessment: "ACCESS",
  levels: { Listening: 4.2, Speaking: 3.8, Reading: 3.4, Writing: 2.5 },
  ...extra,
});
const student = (official = [report()], interim = []) => ({
  id: "synthetic-learner",
  name: "Fictional learner",
  official,
  interim,
});
const suggest = (st, state) => recommendSequence({ student: st, state, today });

test("reported domain levels suggest emphasis/support while grade-level unit content stays intact", () => {
  const r = suggest(student());
  assert.equal(r.focus, "Writing");
  assert.equal(r.support, "scaffold");
  assert.equal(r.band, "6-8");
  assert.equal(r.unit, "belong");
  assert.equal(r.reviewRequired, false);
});

test("zero, string, blank, null and invalid levels never masquerade as low scores", () => {
  for (const bad of [0, "1.0", "", null, undefined, NaN, 6.1, 1.23, -1]) {
    const r = suggest(
      student([report({ levels: { Listening: 4.2, Speaking: bad, Reading: 4.8, Writing: bad } })]),
    );
    assert.equal(r.focus, "Listening", String(bad));
    assert.match(r.warnings.join(" "), /2 domains/);
  }
});

test("ties are transparent and incomplete domains do not override valid ones", () => {
  const r = suggest(
    student([
      report({ levels: { Listening: 2.5, Speaking: 2.5 }, notAssessed: ["Reading", "Writing"] }),
    ]),
  );
  assert.deepEqual(r.tied, ["Listening", "Speaking"]);
  assert.match(r.reason, /Listening and Speaking share/);
});

test("latest ACCESS report controls; newer MODEL and composites are not substituted", () => {
  const r = suggest(
    student(
      [
        report({ year: "2024-25", date: "2025-03-12", levels: { Reading: 1 } }),
        report({ levels: { Listening: 5.3, Writing: 5.1 }, overall: 1 }),
      ],
      [
        report({
          assessment: "MODEL_ONLINE",
          year: "2026-27",
          date: "2026-09-10",
          levels: { Reading: 1 },
        }),
      ],
    ),
  );
  assert.equal(r.report.year, "2025-26");
  assert.equal(r.focus, "Writing");
  assert.equal(r.support, "independent");
});

test("old, unverified, invalid-date and missing reports require review", () => {
  for (const row of [
    report({ year: "2023-24", date: "2024-03-15" }),
    report({ verified: false }),
    report({ date: "2026-99-99" }),
  ]) {
    const r = suggest(student([row]));
    assert.equal(r.reviewRequired, true);
    assert.equal(r.support, "guided");
  }
  assert.equal(suggest(student([], [report({ assessment: "MODEL_ONLINE" })])).report, null);
  assert.equal(suggest(student([report({ assessment: "ALTERNATE_ACCESS" })])).report, null);
  assert.equal(suggest(student([report({ assessment: "MODEL_ONLINE" })])).report, null);
  assert.equal(suggest(student([report({ year: "2027-28", date: "2028-01-01" })])).report, null);
});

test("same-student classroom goals and active cycles guide emphasis and unit, not score thresholds", () => {
  const st = student();
  const state = {
    goals: { [st.id]: [{ domain: "Reading" }] },
    cycles: {
      unrelated: {
        status: "active",
        studentIds: ["other"],
        focus: { domain: "Listening", klu: "Narrate" },
      },
      relevant: {
        status: "active",
        studentIds: [st.id],
        focus: { domain: "Speaking", klu: "Argue" },
        startDate: "2026-12-01",
      },
    },
    evidence: {
      [st.id]: [{ domain: "Speaking", date: "2026-12-08", supportLevel: "some" }],
      other: [{ domain: "Speaking", date: "2026-12-09", supportLevel: "none" }],
    },
  };
  const r = suggest(st, state);
  assert.equal(r.focus, "Speaking");
  assert.equal(r.unit, "argue");
  assert.equal(r.evidenceCount, 1);
  assert.match(r.evidenceNote, /some help/);
  assert.equal(r.support, "guided");
  assert.equal(suggest(st, { goals: state.goals }).focus, "Reading");
});

test("grade mapping and link allowlist preserve pedagogical context with no private data", () => {
  assert.deepEqual(["K", 1, 2, 3, 4, 5, 6, 8, 9].map(sequenceBand), [
    "K",
    "1",
    "2-3",
    "2-3",
    "4-5",
    "4-5",
    "6-8",
    "6-8",
    null,
  ]);
  const link = sequenceLink(
    {
      band: "4-5",
      focus: "Speaking",
      support: "scaffold",
      unit: "evidence",
      week: 3,
      studentId: "secret-id",
      name: "private-name",
      score: 1.7,
    },
    "family",
  );
  const params = new URL(link, "https://example.test").searchParams;
  assert.deepEqual([...params.keys()], ["grades", "for", "focus", "support", "unit", "week"]);
  assert.equal(params.get("grades"), "4-5");
  assert.equal(params.get("for"), "family");
  assert.equal(params.get("week"), "3");
  assert.doesNotMatch(link, /secret|private|score|studentId/);
  assert.equal(
    new URL(
      sequenceLink({ unit: "<script>", week: "99" }),
      "https://example.test",
    ).searchParams.get("unit"),
    "belong",
  );
});

test("teacher panel changes links in place and exposes editable, labeled controls", async () => {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "https://example.test/access-teacher/predictive/",
  });
  const old = {
    document: globalThis.document,
    Node: globalThis.Node,
    location: globalThis.location,
  };
  Object.assign(globalThis, {
    document: dom.window.document,
    Node: dom.window.Node,
    location: dom.window.location,
  });
  try {
    const { learningPathPanel } = await import(
      "../access-teacher/predictive/view-learning-path.js"
    );
    const st = student();
    const ws = { student: () => st, state: {}, today };
    const panel = learningPathPanel(ws);
    document.body.append(panel);
    assert.equal(panel.querySelectorAll("select").length, 5);
    for (const select of panel.querySelectorAll("select"))
      assert.ok(document.querySelector(`label[for="${select.id}"]`));
    const focus = panel.querySelector('select[id$="Domain"]');
    focus.value = "Listening";
    focus.dispatchEvent(new dom.window.Event("change", { bubbles: true }));
    assert.equal(
      new URL(panel.querySelector("[data-sequence-student]").href).searchParams.get("focus"),
      "Listening",
    );
    assert.doesNotMatch(panel.querySelector("[data-sequence-family]").href, /Fictional|synthetic/);
  } finally {
    Object.assign(globalThis, old);
    dom.window.close();
  }
});

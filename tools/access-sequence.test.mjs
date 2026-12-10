import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CONTENT_BANDS } from "../access-practice-lab/src/bands.js";
import { extensionsFor, REFS } from "../access-practice-lab/src/sequence/catalog.js";
import { UNITS, unitContent } from "../access-practice-lab/src/sequence/curriculum.js";
import {
  cleanLesson,
  cleanSequence,
  completedCount,
  isFinished,
  mergeSequence,
  nextLesson,
  optionsFrom,
  pathHref,
  readyToFinish,
} from "../access-practice-lab/src/sequence/model.js";

const UNIT_IDS = [
  "belong",
  "describe",
  "sequence",
  "main-idea",
  "compare",
  "cause",
  "evidence",
  "argue",
];

import { importProgressData } from "../access-practice-lab/src/store.js";
import { storage } from "../access-practice-lab/src/util.js";

const pair = (v) =>
  Array.isArray(v) &&
  v.length === 2 &&
  v.every((s) => typeof s === "string" && s.trim().length > 4);
const done = {
  checks: { listening: { choice: 0, correct: true }, reading: { choice: 1, correct: true } },
  draft: "An idea with a reason.",
  spoken: true,
  reviewed: [0, 1, 2],
  completedAt: "2026-12-10T12:00:00Z",
};
const index = JSON.parse(
  readFileSync(new URL("../access-practice-lab/content/index.json", import.meta.url)),
);

test("32 lessons cover all grade bands with distinct texts and grounded check contracts", () => {
  assert.deepEqual(
    UNITS.map((u) => u.id),
    UNIT_IDS,
  );
  const passages = new Set();
  for (const unit of UNITS) {
    assert.equal(unit.weeks.length, 4);
    assert.ok(pair(unit.title) && pair(unit.goal) && pair(unit.prerequisite));
    for (const week of unit.weeks) assert.ok(pair(week.title) && pair(week.focus));
    for (const band of CONTENT_BANDS) {
      const c = unitContent(unit.id, band);
      assert.ok(c.passage.length >= 25, `${band}/${unit.id}: passage`);
      assert.ok(!passages.has(c.passage), `${band}/${unit.id}: distinct passage`);
      passages.add(c.passage);
      assert.ok(c.transferPassage.length >= 25 && c.transferPassage !== c.passage);
      assert.ok(c.vocabulary.length >= 3 && c.model && c.frame && c.transfer);
      for (const domain of ["listeningQuestion", "readingQuestion"]) {
        assert.equal(c[domain].length, 4, `${band}/${unit.id}/${domain}`);
        assert.equal(new Set(c[domain].map((q) => q.prompt)).size, 4, "four weekly checks");
        for (const q of c[domain]) {
          assert.ok(q.prompt && q.feedback);
          assert.ok(q.choices.length >= 2 && q.choices.length <= 6);
          assert.equal(new Set(q.choices).size, q.choices.length);
          assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.choices.length);
        }
      }
      for (const key of ["speaking", "writing", "family", "teacher"]) {
        assert.equal(c[key].length, 4, `${band}/${unit.id}/${key}`);
        assert.equal(new Set(c[key].map((v) => JSON.stringify(v))).size, 4);
      }
      assert.ok(c.family.every(pair) && c.teacher.every(pair));
      assert.equal(c.criteria.length, 3);
      assert.ok(c.criteria.every(pair));
    }
  }
  assert.equal(passages.size, 40);
});

test("extension refs match actual grade, domain and tier; catalog gaps stay honest", () => {
  for (const [band, units] of Object.entries(REFS))
    for (const [unit, refs] of Object.entries(units)) {
      const actual = extensionsFor(index, band, unit);
      assert.equal(actual.length, refs.length, `${band}/${unit}`);
      for (const ref of actual) assert.match(ref.href, /intro=sequence/);
    }
  assert.deepEqual(extensionsFor(index, "K", "evidence"), []);
});

test("shared links allow only instructional choices and normalize the visible upper elementary band", () => {
  const url = new URL(
    pathHref({
      grades: "3-5",
      for: "family",
      focus: "Writing",
      support: "scaffold",
      unit: "evidence",
      week: 3,
      score: 1.4,
      name: "Private",
      rosterId: "no",
    }),
    "https://example.test",
  );
  assert.equal(url.searchParams.get("grades"), "4-5");
  assert.equal(url.searchParams.get("unit"), "evidence");
  assert.deepEqual([...url.searchParams.keys()].sort(), [
    "focus",
    "for",
    "grades",
    "support",
    "unit",
    "week",
  ]);
  assert.equal(
    optionsFrom({ grades: "unknown", for: "admin", week: "99", support: "unsafe", unit: "bad" })
      .band,
    "",
  );
  assert.equal(optionsFrom({ week: "99" }).week, 1);
});

test("clicks, drafts, family conversation and checklist alone do not complete a lesson", () => {
  assert.equal(readyToFinish(cleanLesson(null)), false);
  assert.equal(isFinished(done), true);
  for (const patch of [
    { spoken: false },
    { draft: " " },
    { reviewed: [0, 1] },
    { checks: {} },
    { completedAt: "" },
  ])
    assert.equal(isFinished({ ...done, ...patch }), false);
  assert.equal(isFinished({ familyTalk: true, completedAt: done.completedAt }), false);
});

test("restore preserves local responses, adds absent work, and keeps grades separate", () => {
  const local = {
    v: 1,
    bands: {
      "6-8": {
        lessons: { "evidence:1": done },
        plan: { unit: "evidence", week: 1, focus: "Writing", support: "scaffold" },
      },
    },
  };
  const incoming = {
    v: 1,
    bands: {
      "6-8": { lessons: { "evidence:1": { draft: "older" }, "belong:1": done } },
      K: { lessons: { "belong:1": done } },
    },
  };
  const merged = mergeSequence(local, incoming);
  assert.equal(merged.bands["6-8"].lessons["evidence:1"].draft, done.draft);
  assert.equal(completedCount(merged, "6-8"), 2);
  assert.equal(completedCount(merged, "K"), 1);
  assert.deepEqual(nextLesson(merged, "6-8"), { unit: "evidence", week: 2 });
  assert.equal(cleanSequence({ v: 1, bands: { bad: {} } }).bands.bad, undefined);
  assert.deepEqual(cleanSequence(null), { v: 1, bands: {} });
});

test("Passport imports the sequence with the same non-destructive merge contract", () => {
  const key = "accessPracticeLab:v1:sequence";
  storage.set(key, JSON.stringify({ v: 1, bands: { K: { lessons: { "belong:1": done } } } }));
  importProgressData({
    [key]: JSON.stringify({
      v: 1,
      bands: { K: { lessons: { "belong:1": { draft: "old" }, "describe:1": done } } },
    }),
  });
  const restored = JSON.parse(storage.get(key));
  assert.equal(restored.bands.K.lessons["belong:1"].draft, done.draft);
  assert.equal(restored.bands.K.lessons["describe:1"].draft, done.draft);
  assert.throws(() => importProgressData({ [key]: '{"v":1,"bands":[]}' }), /invalid learning path/);
  storage.remove(key);
});

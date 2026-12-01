// Source registry, cut-table gate and comparability engine (lead-owned foundation of the 2026-12 studio work).
import assert from "node:assert/strict";
import test from "node:test";
import {
  comparabilityReport,
  scaleGrowthAllowed,
} from "../access-teacher/predictive/comparability.js";
import {
  CUT_STATUS,
  checkReportedLevel,
  levelFromScale,
  OFFICIAL_CUT_TABLES,
  validateCutTable,
} from "../access-teacher/predictive/cut-tables.js";
import { fromStored } from "../access-teacher/predictive/records.js";
import { levelVersionOf, SOURCES } from "../access-teacher/predictive/rules.js";
import {
  registryProblems,
  SOURCE_REGISTRY,
  sourceById,
} from "../access-teacher/predictive/source-registry.js";

const rec = (year, grade, overall, scaleOverall, extra = {}) =>
  fromStored(
    {
      year,
      grade,
      levels: { Reading: overall },
      overall,
      scale: { Overall: scaleOverall },
      ...extra,
    },
    "fab-1",
  );

test("source registry is complete, unique and honest about reading depth", () => {
  assert.deepEqual(registryProblems(), []);
  assert.ok(SOURCE_REGISTRY.length >= 12);
  // every URL the rules module cites is in the registry
  for (const [name, url] of Object.entries(SOURCES)) {
    const known = SOURCE_REGISTRY.some((s) => s.url === url || s.documentUrl === url);
    assert.ok(
      known ||
        [
          "weightsTable",
          "revising",
          "standardSettingOutcome",
          "languageCharts",
          "scores",
          "interpretiveGuide",
          "access2026_27Guidance",
          "concordance",
          "concordanceUse",
          "scoring",
          "reset",
          "standardSetting",
        ].includes(name),
      `${name} not in registry`,
    );
  }
  for (const id of [
    "wida-concordance-2026",
    "wida-standard-setting-2026",
    "wida-language-charts",
    "wida-assessments-2026-27",
  ])
    assert.ok(sourceById(id), id);
  assert.equal(
    sourceById("wida-standard-setting-2026").limitations.some((l) => /not published/i.test(l)),
    true,
  );
  assert.equal(sourceById("eld-standards-2020").readDepth, "unread");
  assert.ok(registryProblems([{ id: "x" }]).length > 5, "a bad entry is reported");
});

test("no official cut table is assumed: 2026 cuts are unavailable until verified", () => {
  assert.deepEqual(Object.keys(OFFICIAL_CUT_TABLES), []);
  assert.equal(CUT_STATUS["2026-cuts"].available, false);
  const r = rec("2026-27", 4, 3.5, 380);
  assert.equal(r.levelVersion, "2026-cuts");
  const c = checkReportedLevel(r, "Overall");
  assert.equal(c.checked, false);
  assert.match(c.reason, /not published/);
});

test("cut table shape is validated and applied grade-specifically (fabricated, test-only table)", () => {
  const table = {
    id: "TEST-ONLY",
    levelVersion: "test",
    scaleVersion: "test",
    source: "fabricated for software tests",
    verifiedOn: "2026-12-01",
    rounding: "truncate",
    cuts: { 3: { Reading: [200, 250, 300, 350, 400] }, 4: { Reading: [220, 270, 320, 370, 420] } },
  };
  assert.deepEqual(validateCutTable(table), []);
  assert.equal(levelFromScale(table, 3, "Reading", 275).level, 3.5);
  assert.equal(
    levelFromScale(table, 4, "Reading", 275).level,
    3.1,
    "same score, different grade, different level",
  );
  assert.equal(levelFromScale(table, 3, "Reading", 199).level, 1.0);
  assert.equal(levelFromScale(table, 3, "Reading", 400).level, 6.0);
  assert.equal(levelFromScale(table, 5, "Reading", 300).status, "unavailable");
  assert.equal(levelFromScale({ ...table, rounding: "round" }, 3, "Reading", 259).level, 3.2);
  assert.equal(
    levelFromScale(table, 3, "Reading", 259).level,
    3.1,
    "truncation vs rounding is explicit, never assumed",
  );
  assert.ok(validateCutTable({ ...table, rounding: undefined }).some((p) => /rounding/.test(p)));
  assert.ok(
    validateCutTable({ ...table, cuts: { 3: { Reading: [200, 200, 300, 350, 400] } } }).some((p) =>
      /increase/.test(p),
    ),
  );
  assert.ok(
    validateCutTable({ ...table, cuts: { 13: { Reading: [1, 2, 3, 4, 5] } } }).some((p) =>
      /grade/.test(p),
    ),
  );
});

test("comparability: the 2025-26 reset blocks scale growth, the new baseline starts a new era, levels never cross cut regimes", () => {
  const records = [
    rec("2023-24", 4, 3.0, 380),
    rec("2024-25", 5, 3.4, 395),
    rec("2025-26", 6, 3.6, 330),
    rec("2026-27", 7, 3.9, 345),
  ];
  const rep = comparabilityReport(records);
  const [a, b, c, d] = records;
  assert.equal(scaleGrowthAllowed(a, b).allowed, true, "same 2016 scale");
  const reset = scaleGrowthAllowed(b, c);
  assert.equal(reset.allowed, false);
  assert.match(reset.reason, /reset/i);
  assert.equal(scaleGrowthAllowed(c, d).allowed, true, "2025-26 baseline to 2026-27: same scale");
  const pair = (from) => rep.pairs.find((p) => p.from.endsWith(from));
  assert.equal(pair("2024-25").scale.allowed, false);
  assert.equal(pair("2025-26").scale.allowed, true);
  assert.equal(
    pair("2025-26").level.allowed,
    false,
    "levels before and after the new cuts are not the same measure",
  );
  assert.equal(pair("2023-24").level.allowed, false, "different tested grades");
  assert.equal(rep.eras.length, 3);
  assert.equal(rep.baseline.academicYear, "2025-26");
  assert.ok(rep.notes.some((n) => /baseline/.test(n)));
  assert.ok(rep.notes.some((n) => /new cut scores/.test(n)));
  assert.equal(levelVersionOf("ACCESS", "2025-26"), "2016-cuts");
});

test("comparability: MODEL and ACCESS never pair; one record gives a baseline note and no pairs", () => {
  const model = fromStored(
    {
      assessment: "MODEL_ONLINE",
      year: "2025-26",
      grade: 5,
      levels: { Reading: 3 },
      overall: 3,
      scale: { Overall: 300 },
    },
    "fab-1",
    "interim",
  );
  const access = rec("2025-26", 5, 3.2, 340);
  const rep = comparabilityReport([model, access]);
  assert.equal(rep.pairs.length, 0);
  assert.equal(rep.eras.length, 2);
  assert.match(rep.notes[0], /baseline/);
  assert.equal(scaleGrowthAllowed(model, access).allowed, false);
});

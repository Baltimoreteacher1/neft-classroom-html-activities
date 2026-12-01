// Evidence-to-instruction engine: structure, safety rules and real resources.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  isRealResource,
  languageObjectiveFor,
  MIN_RUBRIC_ITEMS,
  recommendFor,
  recommendOne,
  resourcesFor,
  summarizeEvidence,
} from "../access-teacher/predictive/instruction.js";
import {
  CLUSTER_GRADE,
  CONTENT_AREAS,
  GRADE_CLUSTERS,
  gradeClusterOf,
  KLUS,
  SUPPORT_TIERS,
  tierFor,
  WIDA_LINKS,
} from "../access-teacher/predictive/instruction-data.js";
import { setActivityIndex } from "../access-teacher/predictive/practice.js";

const TODAY = new Date("2026-12-01T12:00:00Z");
const DOMAINS = ["Listening", "Speaking", "Reading", "Writing"];
const DEFICIT =
  /\b(lacks?|lacking|deficits?|unable|struggl\w*|weak\w*|disorders?|disabilit\w*|IEP|at-risk|low)\b/i;
const rubricItems = (domain, n, scores) =>
  Array.from({ length: n }, (_, i) => ({
    id: `e${i}`,
    date: `2026-11-0${i + 1}`,
    domain,
    kind: "rubric",
    rubric: { id: "r1", scores },
    note: "",
  }));

test("grade clusters follow the WIDA 2020 structure", () => {
  assert.deepEqual([...GRADE_CLUSTERS], ["K", "1", "2-3", "4-5", "6-8", "9-12"]);
  const cases = [
    ["K", "K"],
    [1, "1"],
    [2, "2-3"],
    [3, "2-3"],
    [4, "4-5"],
    [5, "4-5"],
    [6, "6-8"],
    [8, "6-8"],
    [9, "9-12"],
    [12, "9-12"],
    [null, null],
    ["x", null],
  ];
  for (const [g, want] of cases) assert.equal(gradeClusterOf(g), want, `grade ${g}`);
  for (const c of GRADE_CLUSTERS) assert.equal(gradeClusterOf(CLUSTER_GRADE[c]), c);
});

test("score-only recommendations never claim a skill deficit and always need confirmation", () => {
  let count = 0;
  for (const domain of DOMAINS)
    for (const klu of KLUS)
      for (const level of [1.2, 2.8, 4.4, null])
        for (const grade of ["K", 3, 7, 11]) {
          const [rec] = recommendFor({ grade, domain, level, klu, today: TODAY });
          count++;
          assert.equal(rec.needsConfirmation, true, `${domain} ${klu} ${level} ${grade}`);
          assert.match(rec.confirmWith, /starting point to confirm with classroom work/);
          assert.notEqual(rec.basis, "evidence");
          assert.doesNotMatch(JSON.stringify(rec), DEFICIT);
        }
  assert.equal(count, 4 * 4 * 4 * 4);
  const [one] = recommendFor({
    grade: 5,
    domain: "Writing",
    level: 2.8,
    klu: "Explain",
    today: TODAY,
  });
  assert.match(one.explanation.meaning, /does not show which specific skill/);
  assert.match(one.explanation.meaning, /starting point to confirm with classroom work/);
});

test("every recommendation carries the full explanation object and review date", () => {
  const [rec] = recommendFor({
    grade: 4,
    domain: "Reading",
    level: 3.2,
    klu: "Inform",
    today: TODAY,
  });
  for (const key of ["observed", "evidence", "meaning", "nextStep", "missing", "reviewBy"])
    assert.ok(typeof rec.explanation[key] === "string" && rec.explanation[key].length > 5, key);
  assert.equal(rec.explanation.reviewBy, "2026-12-15");
  for (const key of [
    "languageFunction",
    "vocabularyApproach",
    "languageFeatures",
    "contentApplication",
    "strategy",
    "formativeAssessment",
    "successCriteria",
    "followUpEvidence",
    "fadePlan",
    "supportTier",
  ])
    assert.ok(rec[key], key);
  assert.deepEqual(
    rec.strategy.sequence.map((s) => s.phase),
    ["Model", "Guided", "Independent"],
  );
});

test("WIDA grounding: cluster, domain, KLU and official links, no invented expectation text", () => {
  const [rec] = recommendFor({
    grade: 6,
    domain: "Speaking",
    level: 3,
    klu: "Argue",
    today: TODAY,
  });
  assert.equal(rec.wida.gradeCluster, "6-8");
  assert.equal(rec.wida.domain, "Speaking");
  assert.equal(rec.wida.klu, "Argue");
  assert.equal(rec.wida.standardsUrl, "https://wida.wisc.edu/teach/standards/eld");
  assert.equal(rec.wida.chartsUrl, "https://wida.wisc.edu/resources/wida-language-charts-pdf");
  assert.equal(rec.wida.release, "Released August 2026");
  assert.equal(WIDA_LINKS.release, "Released August 2026");
  assert.equal(rec.contentApplication.length, 5);
  assert.deepEqual(
    rec.contentApplication.map((a) => a.id),
    CONTENT_AREAS.map((a) => a.id),
  );
  assert.ok(rec.contentApplication.every((a) => a.task.length > 10));
  assert.doesNotMatch(JSON.stringify(rec), /Language Expectation:|Proficiency Level Descriptor:/);
});

test("classroom rubric evidence can name a focus; two items cannot", () => {
  const scores = { "Linking ideas": 2, Vocabulary: 3 };
  const three = recommendFor({
    grade: 5,
    domain: "Writing",
    level: 2.8,
    klu: "Explain",
    evidence: rubricItems("Writing", MIN_RUBRIC_ITEMS, scores),
    today: TODAY,
  })[0];
  assert.equal(three.basis, "evidence");
  assert.equal(three.needsConfirmation, false);
  assert.equal(three.focus.key, "connectors");
  assert.match(three.explanation.observed, /"Linking ideas" averages 2 of 4 across 3 items/);
  const two = recommendFor({
    grade: 5,
    domain: "Writing",
    level: 2.8,
    klu: "Explain",
    evidence: rubricItems("Writing", 2, scores),
    today: TODAY,
  })[0];
  assert.equal(two.needsConfirmation, true);
  assert.match(two.explanation.missing, /1 more rubric-scored writing item/);
  const wrongDomain = recommendFor({
    grade: 5,
    domain: "Reading",
    level: 2.8,
    klu: "Explain",
    evidence: rubricItems("Writing", 5, scores),
    today: TODAY,
  })[0];
  assert.equal(wrongDomain.needsConfirmation, true);
  const s = summarizeEvidence({ items: rubricItems("Writing", 3, scores) }, "Writing");
  assert.equal(s.rubricN, 3);
  assert.equal(s.lowest.name, "Linking ideas");
});

test("deterministic: no randomness, same input gives the same JSON", () => {
  const real = Math.random;
  Math.random = () => {
    throw new Error("Math.random must not be used");
  };
  try {
    const args = { grade: 7, domain: "Writing", level: 3.4, klu: "Explain", today: TODAY };
    assert.equal(JSON.stringify(recommendFor(args)), JSON.stringify(recommendFor(args)));
    assert.equal(recommendFor({ grade: 7, domain: "Reading", level: 3.4, today: TODAY }).length, 4);
  } finally {
    Math.random = real;
  }
});

test("support tiers follow the level but never lower the grade-level demand", () => {
  assert.equal(tierFor(1.2), "fuller");
  assert.equal(tierFor(3), "partial");
  assert.equal(tierFor(5), "light");
  assert.equal(tierFor(null), "unknown");
  for (const level of [1.2, 3, 5, null]) {
    const [rec] = recommendFor({ grade: 5, domain: "Writing", level, klu: "Inform", today: TODAY });
    assert.ok(rec.fadePlan.steps.length >= 3);
    assert.match(rec.fadePlan.steps.at(-1), /Independent|independent/);
    assert.match(rec.fadePlan.keepsGradeLevelDemand, /grade level/);
  }
  assert.ok(Object.keys(SUPPORT_TIERS).every((k) => !DEFICIT.test(SUPPORT_TIERS[k].label)));
});

test("writing recommendations include TWR sentence routines; invalid input fails fast", () => {
  const [rec] = recommendFor({ grade: 5, domain: "Writing", klu: "Explain", today: TODAY });
  assert.ok(rec.strategy.routines.some((r) => r.id === "because-but-so" && r.twr));
  assert.throws(() => recommendFor({ domain: "Singing" }), TypeError);
  assert.throws(() => recommendFor({ domain: "Writing", klu: "Persuade" }), TypeError);
  const noKlu = recommendOne({ grade: 5, domain: "Writing", today: TODAY });
  assert.equal(noKlu.klu, "Explain");
  assert.match(noKlu.explanation.missing, /No Key Language Use was chosen/);
  assert.match(languageObjectiveFor(noKlu, "plants"), /^Students will write/);
});

test("resourcesFor returns only activities that exist", () => {
  const index = JSON.parse(
    readFileSync(new URL("../access-practice-lab/content/index.json", import.meta.url), "utf8"),
  );
  setActivityIndex(index);
  const known = new Set();
  for (const band of Object.values(index.bands))
    for (const d of Object.values(band.domains || {}))
      for (const lv of Object.values(d.levels || {}))
        for (const a of lv.activities || []) known.add(`act:${a[0]}`);
  let checked = 0;
  for (const domain of DOMAINS)
    for (const grade of ["K", 2, 4, 7])
      for (const level of [1.5, 3, 5, null]) {
        const [rec] = recommendFor({ grade, domain, level, klu: "Explain", today: TODAY });
        const res = resourcesFor(rec);
        assert.ok(res.length > 0, `${domain} ${grade} ${level}`);
        for (const r of res) {
          checked++;
          assert.ok(isRealResource(r.id), `real: ${r.id}`);
          assert.ok(r.title && r.href.startsWith("/"), r.id);
          if (r.id.startsWith("act:")) assert.ok(known.has(r.id), `in index: ${r.id}`);
        }
        assert.equal(new Set(res.map((r) => r.id)).size, res.length);
      }
  assert.ok(checked > 100);
  assert.equal(isRealResource("not-a-page"), false);
  assert.equal(isRealResource("prep:nope"), false);
  setActivityIndex(null);
});

test("no innerHTML in the new studio files", () => {
  for (const f of [
    "instruction.js",
    "instruction-data.js",
    "grouping.js",
    "plan-builder.js",
    "view-groups.js",
    "view-plans.js",
  ])
    assert.doesNotMatch(
      readFileSync(new URL(`../access-teacher/predictive/${f}`, import.meta.url), "utf8"),
      /innerHTML|outerHTML|insertAdjacentHTML/,
      f,
    );
});

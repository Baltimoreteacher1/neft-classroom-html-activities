// Statistical engine, conformal intervals and model eligibility. Fabricated data only. Expected values are worked
// by hand or follow from a stated identity, never from the code under test.
import assert from "node:assert/strict";
import test from "node:test";
import {
  absoluteResiduals,
  conformalInterval,
  conformalQuantile,
  coverageWithinBand,
  evaluateCoverage,
  fitSplitConformal,
} from "../access-practice-lab/src/predict/conformal.js";
import { IMPLEMENTED, transitionsFromSeries } from "../access-practice-lab/src/predict/models.js";
import { rng } from "../access-practice-lab/src/predict/stats.js";
import { syntheticCohort } from "../access-practice-lab/src/predict/synthetic.js";
import { VALIDATION_CONFIG, validateEra } from "../access-practice-lab/src/predict/validate.js";
import {
  CANDIDATE_MODELS,
  eligibility,
  evidenceMode,
  modelDrift,
  outOfDistribution,
  summaryFromValidation,
  trainingRange,
} from "../access-teacher/predictive/model-eligibility.js";
import * as S from "../access-teacher/predictive/stat-engine.js";

const close = (a, b, eps = 1e-9) =>
  assert.ok(Math.abs(a - b) <= eps, `${a} is not within ${eps} of ${b}`);
const P = (date, scale, sem, o = {}) => ({
  assessmentType: o.type || "ACCESS",
  scaleVersion: o.sv || "access-2016-scale",
  levelVersion: "2016-cuts",
  grade: "4",
  administrationDate: date,
  academicYear: date ? date.slice(0, 4) : "2024-25",
  scale,
  sem,
  level: o.level ?? null,
});
const PRE = "pre-2025-reset";
const transitionsOf = (cohort) =>
  cohort.flatMap((s) => transitionsFromSeries(s.student, s.domain, s.series, s.formativeByYear));

test("descriptive: missing values are counted by reason, never turned into zeros", () => {
  const input = Object.freeze([
    2,
    4,
    4,
    4,
    5,
    5,
    7,
    9,
    null,
    "",
    "abc",
    "not-assessed",
    { status: "not-assessed" },
    Number.NaN,
  ]);
  const d = S.descriptive(input);
  assert.equal(d.n, 8);
  assert.equal(d.denominator, 14);
  assert.deepEqual(d.missing, { blank: 2, invalid: 2, notAssessed: 2, total: 6 });
  close(d.mean, 5);
  assert.equal(d.median, 4.5);
  close(d.sd, Math.sqrt(32 / 7)); // squared deviations about 5 sum to 32
  assert.equal(d.mad, 0.5);
  close(d.madScaled, 0.5 * 1.4826);
  assert.equal(d.small, true);
  assert.match(d.smallNote, /Fewer than 10/);
  assert.equal(S.descriptive(input, { small: 8 }).small, false);
});

test("descriptive: zero is a value; one value has no SD; no usable value returns nulls", () => {
  const z = S.descriptive([0, 0, 3, null]);
  assert.equal(z.n, 3);
  assert.equal(z.zeroIsAValue, 2);
  close(z.mean, 1);
  const one = S.descriptive([3.2]);
  assert.equal(one.sd, null);
  assert.equal(one.mad, 0);
  const none = S.descriptive([null, "", "not-assessed"]);
  assert.equal(none.n, 0);
  assert.equal(none.mean, null);
  assert.equal(none.histogram, null);
  assert.equal(none.missing.total, 3);
});

test("descriptive: quartiles, Tukey fences, robust z, ceiling and floor shares", () => {
  const d = S.descriptive([1, 2, 3, 4, 5, 6, 7, 8, 9, 40], { scaleMin: 1, scaleMax: 6, bins: 5 });
  assert.equal(d.q1, 3.25);
  assert.equal(d.q3, 7.75);
  assert.equal(d.iqr, 4.5);
  close(d.fences.lower, -3.5);
  close(d.fences.upper, 14.5);
  assert.deepEqual(d.tukeyOutliers, [{ index: 9, value: 40 }]);
  assert.deepEqual(
    d.robustOutliers.map((o) => o.index),
    [9],
  );
  assert.equal(d.ceilingShare, 0.5); // 6, 7, 8, 9, 40 are at or above 6
  assert.equal(d.floorShare, 0.1);
  assert.equal(d.median, 5.5);
  assert.equal(d.mad, 2.5);
});

test("descriptive: when most values tie the MAD is zero and outliers are still flagged by the fences", () => {
  const d = S.descriptive([4, 4, 4, 4, 4, 4, 5, 3, 4, 4, 9]);
  assert.equal(d.mad, 0);
  assert.deepEqual(d.robustOutliers, []); // no spread to measure against
  assert.deepEqual(
    d.tukeyOutliers.map((o) => o.index),
    [6, 7, 10],
  );
});

test("histogram keeps every value including the maximum and the ends of explicit edges", () => {
  const d = S.descriptive([1, 2, 3, 4, 5, 6], { bins: 5, scaleMin: 1, scaleMax: 6 });
  assert.equal(
    d.histogram.bins.reduce((s, b) => s + b.count, 0),
    6,
  );
  assert.deepEqual(
    d.histogram.bins.map((b) => b.count),
    [1, 1, 1, 1, 2],
  );
  const e = S.descriptive([0.5, 1, 2, 2, 3.5, 4, 5.9, 6, 7], { edges: [0, 2, 4, 6] });
  assert.deepEqual(
    e.histogram.bins.map((b) => b.count),
    [2, 3, 3],
  );
  assert.equal(e.histogram.outsideRange, 1);
});

test("small-cell suppression hides 1..k-1 and adds a complementary cell so subtraction cannot recover it", () => {
  const r = S.smallCellSuppress({ a: 3, b: 25, c: 40, d: 12 }, 10);
  const byKey = Object.fromEntries(r.cells.map((c) => [c.key, c]));
  assert.equal(byKey.a.reason, "primary");
  assert.equal(byKey.d.reason, "complementary"); // smallest visible cell
  assert.equal(byKey.b.count, 25);
  assert.equal(byKey.a.count, null);
  assert.equal(r.total, 80);
  const audit = S.derivableCells(r);
  assert.deepEqual(audit.exact, []);
  assert.equal(audit.hiddenSum, 15);
  assert.equal(audit.hiddenSumBelowK, false);
});

test("small-cell suppression: zero cells are shown, an unpublished total needs no complement, impossible cases hide the total", () => {
  assert.equal(S.smallCellSuppress({ a: 0, b: 25, c: 40 }, 10).cells[0].count, 0);
  const noTotal = S.smallCellSuppress({ a: 3, b: 25, c: 40 }, 10, { showTotal: false });
  assert.equal(noTotal.cells.filter((c) => c.suppressed).length, 1);
  assert.equal(noTotal.total, null);
  const tiny = S.smallCellSuppress({ a: 3, b: 2, c: 1 }, 10);
  assert.equal(tiny.totalSuppressed, true);
  assert.equal(tiny.total, null);
  assert.equal(S.smallCellSuppress({ a: 1.5 }, 10).ok, false);
  assert.equal(S.smallCellSuppress({ a: -1 }, 10).ok, false);
});

test("small-cell suppression: no random table ever leaves a hidden cell derivable", () => {
  const r = rng(99);
  for (let i = 0; i < 300; i++) {
    const counts = Object.fromEntries(
      Array.from({ length: 2 + Math.floor(r.uniform() * 6) }, (_, j) => [
        `g${j}`,
        Math.floor(r.uniform() * 30),
      ]),
    );
    const out = S.smallCellSuppress(counts, 10);
    const audit = S.derivableCells(out);
    assert.deepEqual(audit.exact, [], JSON.stringify(counts));
    for (const c of out.cells) if (!c.suppressed) assert.ok(c.count === 0 || c.count >= 10);
    if (out.total != null && audit.hiddenSum != null)
      assert.ok(audit.hiddenSum >= 10 || audit.hiddenSum === 0, JSON.stringify(counts));
  }
});

test("cohort composition separates the same students changing from a change in who is scored", () => {
  const prev = [
    { id: "A", value: 2 },
    { id: "B", value: 4 },
    { id: "C", value: 6 },
  ];
  const curr = [
    { id: "B", value: 5 },
    { id: "C", value: 7 },
    { id: "D", value: 9 },
  ];
  const c = S.cohortComposition(prev, curr);
  assert.equal(c.ok, true);
  close(c.meanChange, 3);
  close(c.withinChange, 1);
  close(c.compositionChange, 2);
  close(c.withinChange + c.compositionChange, c.meanChange);
  assert.deepEqual(c.left.ids, ["A"]);
  assert.deepEqual(c.entered.ids, ["D"]);
  assert.equal(c.meanChangeIsMostlyComposition, true);
  assert.match(c.plain, /who was scored/);
  assert.equal(S.cohortComposition(prev, [{ id: "Z", value: 1 }]).withinChange, null);
  assert.equal(
    S.cohortComposition(
      [
        { id: "A", value: 1 },
        { id: "A", value: 2 },
      ],
      curr,
    ).ok,
    false,
  );
  assert.equal(S.cohortComposition([{ id: "A", value: null }], curr).ok, false);
});

test("t distribution matches table values and round-trips", () => {
  close(S.tQuantile(0.975, 1), 12.7062047362, 1e-8);
  close(S.tQuantile(0.975, 5), 2.5705818366, 1e-8);
  close(S.tQuantile(0.975, 30), 2.0422724563, 1e-8);
  close(S.tQuantile(0.975, 1e9), 1.959963985, 1e-6);
  close(S.tCdf(0, 7), 0.5, 1e-12);
  close(S.tCdf(-1.3, 9) + S.tCdf(1.3, 9), 1, 1e-12);
  close(S.tCdf(S.tQuantile(0.9, 12), 12), 0.9, 1e-10);
  close(S.tQuantile(0.1, 12), -S.tQuantile(0.9, 12));
});

test("comparableChange: SE_diff and the reliable-change verdict use only reported SEMs", () => {
  const big = S.comparableChange(P("2023-01-20", 350, 12), P("2024-01-20", 420, 10));
  assert.equal(big.ok, true);
  assert.equal(big.change, 70);
  close(big.seDiff, Math.sqrt(244));
  close(big.rci, 70 / Math.sqrt(244));
  assert.equal(big.verdict, "change is larger than measurement error");
  close(big.measurementErrorBand95[0], 70 - 1.96 * Math.sqrt(244));
  const small = S.comparableChange(P("2023-01-20", 350, 12), P("2024-01-20", 365, 10));
  assert.equal(small.verdict, "cannot be distinguished from score variation");
  const noSem = S.comparableChange(P("2023-01-20", 350, null), P("2024-01-20", 380, 10));
  assert.equal(noSem.ok, true);
  assert.equal(noSem.seDiff, null);
  assert.equal(noSem.measurementErrorBand95, null);
  assert.equal(noSem.rci, null);
  assert.equal(noSem.verdict, "cannot be tested: SEM not reported");
  assert.equal(
    S.comparableChange(P("2023-01-20", 350, 0), P("2024-01-20", 380, 10)).verdictCode,
    "sem-not-reported",
  );
});

test("comparableChange refuses other scale versions, other assessments, levels and missing scores", () => {
  const reset = S.comparableChange(
    P("2024-01-20", 350, 12),
    P("2026-01-20", 380, 10, { sv: "access-2025-scale" }),
  );
  assert.equal(reset.ok, false);
  assert.match(reset.reason, /reset/);
  const model = S.comparableChange(
    P("2024-01-20", 350, 12),
    P("2024-10-20", 380, 10, { type: "MODEL_ONLINE", sv: "model-scale" }),
  );
  assert.equal(model.ok, false);
  assert.match(model.reason, /different assessments/);
  const level = S.comparableChange(P("2023-01-20", 350, 12), P("2024-01-20", 380, 10), {
    measure: "level",
  });
  assert.equal(level.ok, false);
  assert.equal(level.reason, S.LEVEL_REFUSAL);
  assert.match(
    S.comparableChange(P("2023-01-20", null, null, { level: 3 }), P("2024-01-20", 380, 10)).reason,
    /not equal steps/,
  );
  const reordered = S.comparableChange(P("2024-01-20", 380, 10), P("2023-01-20", 350, 12));
  assert.equal(reordered.reordered, true);
  assert.equal(reordered.change, 30);
});

test("scoreBand is a measurement-error band about one observed score, null without a reported SEM", () => {
  const b = S.scoreBand(P("2024-01-20", 350, 12));
  close(b[0], 350 - 1.96 * 12);
  close(b[1], 350 + 1.96 * 12);
  assert.equal(S.scoreBand(P("2024-01-20", 350, null)), null);
});

test("months between dates and annualized growth with gap flags", () => {
  close(S.monthsBetween("2024-01-01", "2025-01-01"), 366 / 30.4375);
  assert.equal(S.monthsBetween("2024-01-01", null), null);
  const g = S.annualizedGrowth([
    P("2021-02-01", 330, 12),
    P("2021-05-01", 338, 12),
    P("2022-05-01", 360, 12),
    P("2024-11-01", 395, 12),
  ]);
  assert.equal(g.pairs.length, 3);
  assert.equal(g.pairs[0].flag, "short-gap"); // about 3 months
  assert.equal(g.pairs[1].flag, null);
  assert.equal(g.pairs[2].flag, "long-gap"); // about 30 months
  close(g.pairs[1].annualized, (22 * 12) / g.pairs[1].months);
  assert.equal(g.flagged, 2);
  assert.equal(g.summaryInRange.n, 1);
});

test("annualized growth refuses pairs without dates or across the scale reset, and refuses levels", () => {
  const g = S.annualizedGrowth([
    P("2021-02-01", 330, 12),
    P(null, 350, 12),
    P("2026-02-01", 400, 10, { sv: "access-2025-scale" }),
  ]);
  assert.equal(g.ok, false);
  assert.equal(g.refused.length, 2);
  assert.match(g.refused[0].why + g.refused[1].why, /gap in months is unknown/);
  assert.equal(
    S.annualizedGrowth([P("2021-02-01", 330, 12)], { measure: "level" }).reason,
    S.LEVEL_REFUSAL,
  );
});

test("trajectory recovers a known line with OLS and Theil-Sen and refuses with fewer than three comparable points", () => {
  const day = 86400000;
  const start = Date.UTC(2020, 1, 1);
  const pts = [0, 365, 731, 1096, 1461].map((d) =>
    P(new Date(start + d * day).toISOString().slice(0, 10), 300 + (20 * d) / 365.25, 10),
  );
  const ols = S.trajectory(pts);
  assert.equal(ols.ok, true);
  close(ols.slopePerYear, 20, 1e-9);
  close(ols.interceptAtFirst, 300, 1e-9);
  close(ols.r2, 1, 1e-12);
  const sen = S.trajectory(pts, { method: "theil-sen" });
  close(sen.slopePerYear, 20, 1e-9);
  assert.match(ols.note, /not a prediction interval/);
  const two = S.trajectory(pts.slice(0, 2));
  assert.equal(two.ok, false);
  assert.match(two.reason, /at least 3/);
  assert.equal(S.trajectory(pts, { measure: "level" }).reason, S.LEVEL_REFUSAL);
  const levels = [
    P("2021-02-01", null, null, { level: 2 }),
    P("2022-02-01", null, null, { level: 3 }),
    P("2023-02-01", null, null, { level: 4 }),
  ];
  assert.equal(S.trajectory(levels).reason, S.LEVEL_REFUSAL);
});

test("OLS slope interval matches a hand calculation", () => {
  // x in years is exactly 0, 1, 2 only if dates are 365.25 days apart; use days 0, 365.25*k rounded and check against the formula
  const dates = ["2020-01-01", "2021-01-01", "2022-01-01"];
  const days = [0, 366, 731];
  const y = [300, 322, 330];
  const t = S.trajectory(dates.map((d, i) => P(d, y[i], 10)));
  const x = days.map((d) => d / 365.25);
  const mx = x.reduce((a, b) => a + b) / 3;
  const my = y.reduce((a, b) => a + b) / 3;
  const sxx = x.reduce((s, v) => s + (v - mx) ** 2, 0);
  const slope = x.reduce((s, v, i) => s + (v - mx) * (y[i] - my), 0) / sxx;
  close(t.slopePerYear, slope, 1e-9);
  const rss = y.reduce((s, v, i) => s + (v - my - slope * (x[i] - mx)) ** 2, 0);
  close(t.seSlope, Math.sqrt(rss / 1 / sxx), 1e-9);
  close(t.slopeInterval95[1] - t.slopeInterval95[0], 2 * 12.7062047362 * t.seSlope, 1e-6);
});

test("growth consistency, cohort distribution and missing-score sensitivity", () => {
  const c = S.growthConsistency([1, 2, 3, 4, 5]);
  close(c.sd, Math.sqrt(2.5));
  assert.equal(c.mad, 1);
  const mk = (id, step) => ({
    id,
    points: [P("2021-02-01", 300, 10), P("2022-02-01", 300 + step, 10)],
  });
  const dist = S.growthDistribution([
    mk("a", 10),
    mk("b", 20),
    mk("c", 30),
    { id: "d", points: [P("2021-02-01", 300, 10)] },
  ]);
  assert.equal(dist.cohort.n, 3);
  assert.equal(dist.perStudent[3].growth, null);
  assert.equal(dist.perStudent[1].percentile, 0.5);
  close(dist.perStudent[1].differenceFromMedian, 0);
  assert.match(dist.note, /not to any outside norm/);
  const m = S.missingSensitivity(
    ["t1", "t2"],
    [
      { id: "A", values: [1, 2] },
      { id: "B", values: [3, 4] },
      { id: "C", values: [5, null] },
      { id: "D", values: [null, 10] },
    ],
  );
  assert.equal(m.completeCase.n, 2);
  close(m.completeCase.change, 1);
  close(m.availableCase.change, 16 / 3 - 3);
  close(m.difference, 16 / 3 - 3 - 1);
  assert.equal(m.droppedForCompleteCase, 2);
});

test("regression to the mean is quantified only with reliability and a population mean", () => {
  const q = S.regressionToMean({ observedMean: 290, populationMean: 340, reliability: 0.9 });
  assert.equal(q.quantified, true);
  close(q.expectedShift, 5);
  close(q.expectedNextMean, 295);
  const none = S.regressionToMean({ observedMean: 290, populationMean: 340 });
  assert.equal(none.quantified, false);
  assert.equal(none.flag, "not quantified");
  assert.equal(
    S.regressionToMean({ observedMean: 290, populationMean: 340, reliability: 1.2 }).quantified,
    false,
  );
});

test("error metrics: hand-computed", () => {
  const m = S.errorMetrics([3, 4, 5], [2, 4, 7]); // errors 1, 0, -2
  close(m.mae, 1);
  close(m.rmse, Math.sqrt(5 / 3));
  close(m.medianAE, 1);
  close(m.bias, -1 / 3);
});

test("conformal quantile uses ceil((n + 1)(1 - alpha)) and is unbounded when n is too small", () => {
  const s = Array.from({ length: 9 }, (_, i) => i + 1);
  assert.equal(conformalQuantile(s, 0.2), 8); // ceil(10 x 0.8) = 8
  assert.equal(conformalQuantile([1, 2, 3], 0.2), Number.POSITIVE_INFINITY); // ceil(3.2) = 4 > 3
  assert.equal(conformalQuantile([1, 2, 3, 4], 0.2), 4); // ceil(4) = 4
  assert.equal(
    conformalQuantile(
      Array.from({ length: 99 }, (_, i) => i + 1),
      0.2,
    ),
    80,
  ); // float noise cannot push k to 81
  assert.equal(conformalQuantile([], 0.2), Number.POSITIVE_INFINITY);
  assert.throws(() => conformalQuantile([1], 1.5), RangeError);
  assert.deepEqual(absoluteResiduals([3, 4], [2, 6]), [1, 2]);
  assert.deepEqual(conformalInterval(5.8, 0.5, [1, 6]), [5.3, 6]);
});

test("conformal intervals reach about the stated coverage on exchangeable data", () => {
  const r = rng(321);
  const draw = (n) =>
    Array.from({ length: n }, () => ({ p: 3 + r.normal(), e: 0.45 * r.normal() }));
  const cal = draw(500);
  const test = draw(4000);
  const f = fitSplitConformal(
    cal.map((c) => c.p + c.e),
    cal.map((c) => c.p),
    { alpha: 0.2 },
  );
  assert.equal(f.finiteSample, true);
  assert.equal(f.n, 500);
  const cov = evaluateCoverage(
    test.map((c) => c.p + c.e),
    test.map((c) => f.interval(c.p)),
  );
  assert.ok(Math.abs(cov.coverage - 0.8) < 0.03, `coverage ${cov.coverage}`);
  assert.equal(cov.covered + cov.below + cov.above, 4000);
  close(cov.meanWidth, 2 * f.q);
  assert.equal(coverageWithinBand(cov.coverage, VALIDATION_CONFIG.coverageBand), true);
  assert.equal(coverageWithinBand(0.9, VALIDATION_CONFIG.coverageBand), false);
  const edge = evaluateCoverage(
    [1, 2, 3],
    [
      [1, 1],
      [2, 3],
      [0, 2.5],
    ],
  );
  assert.equal(edge.covered, 2); // endpoints count as covered; 3 is above 2.5
});

test("model registry lists every candidate with an allowed status and reads its gate from VALIDATION_CONFIG", () => {
  const ids = CANDIDATE_MODELS.map((m) => m.id);
  for (const id of [
    "last-observed",
    "historical-mean-growth",
    "regularized-linear",
    "longitudinal-mixed-effects",
    "hierarchical-bayesian",
    "empirical-bayes-partial-pooling",
    "quantile-regression",
    "gradient-boosting",
    "conformal-intervals",
  ])
    assert.ok(ids.includes(id), id);
  assert.equal(new Set(ids).size, ids.length);
  for (const built of IMPLEMENTED)
    assert.ok(
      CANDIDATE_MODELS.some((m) => m.productionId === built),
      `no registry entry for built model ${built}`,
    );
  for (const m of CANDIDATE_MODELS)
    assert.ok(["implemented", "assessed-not-implemented"].includes(m.status));
  const thin = eligibility("regularized-linear", {
    trainTransitions: 50,
    testTransitions: 10,
    temporal: true,
    outcomeYears: ["a", "b"],
    holdout: {},
  });
  assert.equal(thin.eligible, false);
  assert.equal(thin.abstain, true);
  assert.ok(thin.reasons.some((r) => r.includes(String(VALIDATION_CONFIG.minTrain))));
  assert.ok(thin.reasons.some((r) => r.includes(String(VALIDATION_CONFIG.minTest))));
  const unknown = eligibility("magic", {});
  assert.equal(unknown.eligible, false);
});

test("models that are assessed but not built are never eligible and abstain", () => {
  for (const id of [
    "hierarchical-bayesian",
    "gradient-boosting",
    "longitudinal-mixed-effects",
    "quantile-regression",
  ]) {
    const e = eligibility(id, {
      students: 5000,
      schools: 100,
      trainTransitions: 9000,
      testTransitions: 2000,
      studentsWithThreeReports: 3000,
      temporal: true,
      outcomeYears: ["a", "b"],
      holdout: {},
    });
    assert.equal(e.eligible, false, id);
    assert.equal(e.abstain, true, id);
    assert.match(e.reasons[0], /^Not implemented/);
  }
});

test("eligibility agrees with the production gate on synthetic cohorts", () => {
  const ld = validateEra(
    transitionsOf(
      syntheticCohort({
        seed: 11,
        students: 900,
        years: ["2020-21", "2021-22", "2022-23", "2023-24", "2024-25"],
      }),
    ),
    PRE,
  );
  const s = summaryFromValidation(ld);
  const map = {
    "level-adjusted-growth": "level-adjusted-growth",
    "last-observed": "persistence",
    "regularized-linear": "ridge",
    "empirical-bayes-partial-pooling": "shrunk-trend",
  };
  for (const [id, pid] of Object.entries(map)) {
    const e = eligibility(id, { ...s, studentsWithThreeReports: 500 });
    assert.equal(e.eligible, ld.models[pid].passes, `${id}: ${e.reasons.join(" ")}`);
  }
  assert.equal(eligibility("regularized-linear", s).eligible, true);
  assert.equal(eligibility("last-observed", s).eligible, false); // persistence is miscalibrated on a growing cohort
  const rw = validateEra(
    transitionsOf(
      syntheticCohort({
        seed: 5,
        students: 900,
        growth: 0,
        pull: 0,
        years: ["2020-21", "2021-22", "2022-23", "2023-24", "2024-25"],
      }),
    ),
    PRE,
  );
  const lose = eligibility("regularized-linear", summaryFromValidation(rw));
  assert.equal(lose.eligible, false);
  assert.equal(lose.abstain, false, "tested and lost is a finding, not missing information");
  assert.ok(lose.reasons.some((r) => /does not beat persistence/.test(r)));
});

const student = (rows) => ({ id: "SYN-E1", official: rows, interim: [] });
const row = (year, grade, level, scale) => ({
  year,
  grade,
  levels: { Writing: level },
  overall: level,
  scale: { Writing: scale, Overall: scale },
  sem: { Writing: 10, Overall: 8 },
});

test("evidenceMode returns the strongest legitimate of exactly four modes", () => {
  const one = student([row("2023-24", "4", 3.1, 350)]);
  assert.equal(evidenceMode(one, { key: "Writing" }).mode, "descriptive");
  assert.equal(evidenceMode(student([]), { key: "Writing" }).hasData, false);
  const two = student([row("2022-23", "3", 2.8, 330), row("2023-24", "3", 3.1, 350)]);
  assert.equal(evidenceMode(two, { key: "Writing" }).mode, "comparable-growth");
  const gradeChange = student([row("2022-23", "3", 2.8, 330), row("2023-24", "4", 3.1, 350)]);
  assert.equal(evidenceMode(gradeChange, { key: "Writing" }).allowed["comparable-growth"], true); // scale scores are comparable across grades
  const reset = student([row("2024-25", "4", 3.1, 350), row("2025-26", "5", 3.4, 380)]);
  const r = evidenceMode(reset, { key: "Writing" });
  assert.equal(r.allowed["comparable-growth"], false);
  assert.equal(r.mode, "descriptive");
  assert.equal(
    evidenceMode(two, { key: "Writing", scenarioRequested: true }).mode,
    "exploratory-scenario",
  );
  assert.equal(
    evidenceMode(student([]), { scenarioRequested: true }).allowed["exploratory-scenario"],
    false,
  );
});

test("validated-forecast only when forecast.js reports validated with numbers", () => {
  const two = student([row("2022-23", "3", 2.8, 330), row("2023-24", "3", 3.1, 350)]);
  const ok = evidenceMode(two, {
    key: "Writing",
    forecast: { status: "validated", numbers: { expected: 3.4 } },
  });
  assert.equal(ok.mode, "validated-forecast");
  for (const status of ["experimental", "insufficient", "hypothetical"]) {
    const m = evidenceMode(two, {
      key: "Writing",
      forecast: { status, numbers: null, plain: "no model" },
    });
    assert.notEqual(m.mode, "validated-forecast", status);
    assert.ok(m.blocked.some((b) => b.mode === "validated-forecast"));
  }
  assert.notEqual(
    evidenceMode(two, { key: "Writing", forecast: { status: "validated", numbers: null } }).mode,
    "validated-forecast",
  );
});

test("out-of-distribution flags a last level, grade or gap outside the training range", () => {
  const t = transitionsOf(syntheticCohort({ seed: 3, students: 300 }));
  const range = trainingRange(t, { grades: [3, 4, 5], gapMonths: [11, 12, 13] });
  assert.equal(range.n, t.length);
  assert.ok(range.level[0] >= 1 && range.level[1] <= 6);
  assert.equal(
    outOfDistribution({ lastLevel: 3, grade: 4, gapMonths: 12 }, range).inDistribution,
    true,
  );
  const high = outOfDistribution({ lastLevel: 6.5, grade: 4, gapMonths: 12 }, range);
  assert.equal(high.abstain, true);
  assert.equal(high.flags[0].feature, "level");
  assert.equal(
    outOfDistribution({ lastLevel: 3, grade: 9, gapMonths: 12 }, range).flags[0].feature,
    "grade",
  );
  assert.equal(
    outOfDistribution({ lastLevel: 3, grade: 4, gapMonths: 30 }, range).flags[0].feature,
    "gap",
  );
  assert.equal(outOfDistribution({ lastLevel: null }, range).abstain, true);
});

test("model drift: stable, bias shift, error growth and too few recent residuals", () => {
  const r = rng(77);
  const res = (n, mu, sdv) => Array.from({ length: n }, () => mu + sdv * r.normal());
  const train = res(400, 0, 0.45);
  assert.equal(modelDrift(train, res(120, 0, 0.45)).status, "stable");
  const bias = modelDrift(train, res(120, 0.25, 0.45));
  assert.equal(bias.status, "drift");
  assert.equal(bias.bias.flag, true);
  assert.ok(bias.bias.z > 2);
  const wide = modelDrift(train, res(120, 0, 0.9));
  assert.equal(wide.mae.flag, true);
  assert.equal(modelDrift(train, res(10, 0, 0.45)).status, "insufficient");
});

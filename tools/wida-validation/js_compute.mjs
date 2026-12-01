// Computes, with the PRODUCTION JavaScript, every statistic the Python reference re-computes, and returns them in
// one normalized shape (non-finite numbers become null) so the two sides can be compared leaf by leaf.
// Used by make_fixtures.mjs (to commit js-production.json) and by tools/access-predict-parity.test.mjs.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  evaluateCoverage,
  fitSplitConformal,
} from "../../access-practice-lab/src/predict/conformal.js";
import {
  fitModel,
  IMPLEMENTED,
  transitionsFromSeries,
} from "../../access-practice-lab/src/predict/models.js";
import { hash32 } from "../../access-practice-lab/src/predict/stats.js";
import {
  interval,
  splitTransitions,
  VALIDATION_CONFIG,
  validateEra,
} from "../../access-practice-lab/src/predict/validate.js";
import { modelDrift } from "../../access-teacher/predictive/model-eligibility.js";
import * as S from "../../access-teacher/predictive/stat-engine.js";

export const FIXTURES = fileURLToPath(new URL("./fixtures/", import.meta.url));
export const readFixture = (name) => JSON.parse(readFileSync(`${FIXTURES}${name}`, "utf8"));

/** JSON-safe copy: NaN and +/-Infinity become null; undefined keys disappear. */
export const clean = (v) =>
  JSON.parse(
    JSON.stringify(v, (_, x) => (typeof x === "number" && !Number.isFinite(x) ? null : x)),
  );

const pick = (o, keys) => Object.fromEntries(keys.map((k) => [k, o[k] ?? null]));

function descriptive(c) {
  const d = S.descriptive(c.values, c.options || {});
  return {
    ...pick(d, [
      "n",
      "denominator",
      "zeroIsAValue",
      "small",
      "mean",
      "median",
      "sd",
      "mad",
      "madScaled",
      "q1",
      "q3",
      "iqr",
      "min",
      "max",
      "ceilingShare",
      "floorShare",
    ]),
    missing: d.missing,
    fences: d.fences && { lower: d.fences.lower, upper: d.fences.upper },
    tukeyOutliers: d.tukeyOutliers.map((o) => o.index),
    robustOutliers: d.robustOutliers.map((o) => o.index),
    histogram: d.histogram && {
      counts: d.histogram.bins.map((b) => b.count),
      edges: [...d.histogram.bins.map((b) => b.lo), d.histogram.bins.at(-1).hi],
      outsideRange: d.histogram.outsideRange,
    },
  };
}

const suppression = (c) => {
  const r = S.smallCellSuppress(c.counts, c.k, { showTotal: c.showTotal ?? true });
  return {
    cells: r.cells,
    total: r.total,
    totalSuppressed: r.totalSuppressed,
    derivable: S.derivableCells(r),
  };
};

function composition(c) {
  const r = S.cohortComposition(c.prev, c.curr);
  if (!r.ok) return { ok: false };
  return {
    ok: true,
    prevN: r.prev.n,
    prevMean: r.prev.mean,
    currN: r.curr.n,
    currMean: r.curr.mean,
    stayersN: r.stayers.n,
    stayersPrevMean: r.stayers.prevMean,
    stayersCurrMean: r.stayers.currMean,
    leftIds: r.left.ids,
    leftMean: r.left.mean,
    enteredIds: r.entered.ids,
    enteredMean: r.entered.mean,
    meanChange: r.meanChange,
    within: r.withinChange,
    composition: r.compositionChange,
    mostlyComposition: r.meanChangeIsMostlyComposition,
  };
}

function comparableChange(c) {
  const r = S.comparableChange(c.a, c.b);
  if (!r.ok) return { ok: false };
  return {
    ok: true,
    change: r.change,
    months: r.months,
    seDiff: r.seDiff,
    band: r.measurementErrorBand95,
    rci: r.rci,
    verdictCode: r.verdictCode,
    reordered: r.reordered,
  };
}

const spreadOf = (s) => pick(s, ["n", "mean", "median", "sd"]);
function annualized(c) {
  const r = S.annualizedGrowth(c.points, c.options || {});
  return {
    ok: r.ok,
    pairs: r.pairs.map((p) => pick(p, ["change", "months", "annualized", "flag"])),
    refused: r.refused.length,
    summary: spreadOf(r.summary),
    summaryInRange: spreadOf(r.summaryInRange),
    flagged: r.flagged,
  };
}

function trajectory(c) {
  const r = S.trajectory(c.points, { method: c.method });
  if (!r.ok) return { ok: false };
  return pick(r, [
    "ok",
    "n",
    "slopePerYear",
    "interceptAtFirst",
    "slopeInterval95",
    "seSlope",
    "r2",
  ]);
}

function growthDistribution(c) {
  const r = S.growthDistribution(c.students);
  return {
    cohort: pick(r.cohort, ["n", "mean", "median", "q1", "q3", "sd"]),
    consistency: r.consistency,
    perStudent: r.perStudent.map((p) =>
      pick(p, ["id", "growth", "pairs", "percentile", "differenceFromMedian"]),
    ),
  };
}

function missingSensitivity(c) {
  const r = S.missingSensitivity(c.periods, c.rows);
  return {
    completeCase: r.completeCase,
    availableCase: r.availableCase,
    dropped: r.droppedForCompleteCase,
    difference: r.difference,
  };
}

const drift = (c) => {
  const r = modelDrift(c.train, c.recent, c.options || {});
  return r.status === "insufficient"
    ? { status: r.status }
    : { status: r.status, bias: r.bias, mae: r.mae };
};

function conformalCase(c) {
  const f = fitSplitConformal(c.calActual, c.calPred, { alpha: c.alpha, bounds: c.bounds });
  const cov = evaluateCoverage(
    c.testActual,
    c.testPred.map((p) => f.interval(p)),
  );
  return {
    q: f.q,
    nCal: f.n,
    finiteSample: f.finiteSample,
    ...pick(cov, [
      "covered",
      "coverage",
      "meanWidth",
      "medianWidth",
      "unbounded",
      "below",
      "above",
    ]),
    nTest: cov.n,
  };
}

const transitionsOf = (cohort) =>
  cohort.flatMap((s) => transitionsFromSeries(s.student, s.domain, s.series, s.formativeByYear));
const ERA = "pre-2025-reset";
const CONFORMAL_ALPHA = 0.2;
const FOLDS = 5;

/** Production forecast validation, plus the extra metrics and the conformal protocol the lab compares. */
export function forecast(fixture) {
  const transitions = transitionsOf(fixture.cohort);
  const v = validateEra(transitions, ERA);
  const { train, test } = splitTransitions(transitions, ERA);
  const testStudents = new Set(test.map((t) => t.student));
  const overlap = train.filter((t) => testStudents.has(t.student)).length;
  const maxTrainYear = train
    .map((t) => t.to.year)
    .sort()
    .at(-1);
  const minTestYear = test.map((t) => t.to.year).sort()[0];
  const fitSet = train.filter((t) => hash32(t.student) % FOLDS !== 0);
  const calSet = train.filter((t) => hash32(t.student) % FOLDS === 0);
  const models = {};
  const conformal = {};
  for (const id of IMPLEMENTED) {
    const m = v.models[id];
    const fit = fitModel(id, train);
    const preds = test.map((t) => fit.predict(t));
    const actual = test.map((t) => t.to.level);
    const em = S.errorMetrics(
      actual,
      preds.map((p) => p.mean),
    );
    const cov = evaluateCoverage(
      actual,
      preds.map((p) => interval(p)),
    );
    models[id] = {
      n: m.n,
      mae: m.mae,
      rmse: m.rmse,
      bias: m.bias,
      medianAE: em.medianAE,
      coverage: m.coverage,
      meanWidth: cov.meanWidth,
      medianWidth: cov.medianWidth,
      brier: m.brier,
      calibrationError: m.calibrationError,
      calibrationRows: m.calibration.map((r) => ({
        n: r.n,
        predicted: r.predicted,
        observed: r.observed,
      })),
      residualSd: m.residualSd,
      passes: m.passes,
    };
    const fitC = fitModel(id, fitSet);
    const calA = calSet.map((t) => t.to.level);
    const calP = calSet.map((t) => fitC.predict(t).mean);
    const fc = fitSplitConformal(calA, calP, { alpha: CONFORMAL_ALPHA, bounds: [1, 6] });
    const tp = test.map((t) => fitC.predict(t).mean);
    const cc = evaluateCoverage(
      actual,
      tp.map((p) => fc.interval(p)),
    );
    conformal[id] = {
      q: fc.q,
      nCal: fc.n,
      coverage: cc.coverage,
      meanWidth: cc.meanWidth,
      medianWidth: cc.medianWidth,
    };
  }
  return {
    status: v.status,
    selected: v.selected,
    nTrain: v.nTrain,
    nTest: v.nTest,
    trainStudents: v.trainStudents,
    testStudents: v.testStudents,
    temporal: v.temporal,
    outcomeYears: v.outcomeYears,
    excludedCrossReset: v.excludedCrossReset,
    splitIsolation: { overlap, testAfterTraining: minTestYear > maxTrainYear },
    models,
    conformal,
  };
}

/** Everything the parity comparison covers. */
export function computeJs(cases, forecastFixtures) {
  const per = (list, fn) => Object.fromEntries(list.map((c) => [c.id, fn(c)]));
  return clean({
    descriptive: per(cases.descriptive, descriptive),
    suppression: per(cases.suppression, suppression),
    composition: per(cases.composition, composition),
    comparableChange: per(cases.comparableChange, comparableChange),
    annualized: per(cases.annualized, annualized),
    trajectory: per(cases.trajectory, trajectory),
    growthDistribution: per(cases.growthDistribution, growthDistribution),
    missingSensitivity: per(cases.missingSensitivity, missingSensitivity),
    regressionToMean: per(cases.regressionToMean, (c) =>
      pick(S.regressionToMean(c.input), ["quantified", "expectedShift", "expectedNextMean"]),
    ),
    tDistribution: {
      quantiles: cases.tDistribution.quantiles.map((c) => S.tQuantile(c.p, c.df)),
      cdfs: cases.tDistribution.cdfs.map((c) => S.tCdf(c.t, c.df)),
    },
    errorMetrics: per(cases.errorMetrics, (c) => S.errorMetrics(c.actual, c.predicted)),
    conformal: per(cases.conformal, conformalCase),
    drift: per(cases.drift, drift),
    forecast: Object.fromEntries(
      Object.entries(forecastFixtures).map(([k, f]) => [k, forecast(f)]),
    ),
  });
}

export const loadAll = () => ({
  cases: readFixture("stat-cases.json"),
  forecastFixtures: {
    levelDependent: readFixture("cohort-level-dependent.json"),
    randomWalk: readFixture("cohort-random-walk.json"),
  },
});
export { VALIDATION_CONFIG };

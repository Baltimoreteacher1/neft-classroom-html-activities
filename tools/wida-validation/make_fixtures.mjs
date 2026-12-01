// Exports FABRICATED data and the production JavaScript's results to tools/wida-validation/fixtures/.
// Everything is generated from fixed seeds (access-practice-lab/src/predict/synthetic.js and stats.js rng);
// no real student, name or score appears. Run: node tools/wida-validation/make_fixtures.mjs
// Writes: cohort-level-dependent.json, cohort-random-walk.json, stat-cases.json, js-production.json.
// acceptance-criteria.json is written once by make_criteria.mjs and is never touched here.
import { writeFileSync } from "node:fs";
import { rng } from "../../access-practice-lab/src/predict/stats.js";
import {
  SYNTHETIC_PROCESS,
  syntheticCohort,
} from "../../access-practice-lab/src/predict/synthetic.js";
import { clean, computeJs, FIXTURES, loadAll } from "./js_compute.mjs";

const write = (name, data) => writeFileSync(`${FIXTURES}${name}`, `${JSON.stringify(data)}\n`);
const YEARS = ["2020-21", "2021-22", "2022-23", "2023-24", "2024-25"];
const round = (x, p = 0) => Number(x.toFixed(p));

function cohortFixture(label, seed, params) {
  const cohort = syntheticCohort({
    seed,
    students: 900,
    years: YEARS,
    domain: "Writing",
    ...params,
  });
  return {
    label,
    synthetic: true,
    generator: "access-practice-lab/src/predict/synthetic.js syntheticCohort",
    seed,
    students: 900,
    years: YEARS,
    params: { ...SYNTHETIC_PROCESS.defaults, ...params },
    cohort,
  };
}

function statCases() {
  const r = rng(20261201);
  const N = (mu, sdv, p = 0) => round(mu + sdv * r.normal(), p);
  const scores = Array.from({ length: 40 }, () => N(350, 40));
  const levels = Array.from({ length: 30 }, () =>
    Math.min(6, Math.max(1, round(3.3 + 1.4 * r.normal(), 1))),
  );
  levels.push(6, 6, 6, 1, 1);
  const P = (date, scale, sem, o = {}) => ({
    assessmentType: o.type || "ACCESS",
    scaleVersion: o.sv || "access-2016-scale",
    levelVersion: "2016-cuts",
    grade: o.grade || "4",
    administrationDate: date,
    academicYear: date ? `${date.slice(0, 4)}` : "2024-25",
    scale,
    sem,
    level: o.level ?? null,
  });
  const series = (start, n, step, base, sd2, gapDays = 365, semV = 12) =>
    Array.from({ length: n }, (_, i) =>
      P(
        new Date(Date.UTC(start, 1, 1) + i * gapDays * 86400000).toISOString().slice(0, 10),
        N(base + step * i, sd2),
        semV,
      ),
    );
  const mkStudents = (m, nPoints, base, stepMean, sdStep) =>
    Array.from({ length: m }, (_, i) => ({
      id: `SYN-G${String(i + 1).padStart(3, "0")}`,
      points: series(2021, nPoints, N(stepMean, sdStep), N(base, 20), 6),
    }));
  const ids = (p, n) => Array.from({ length: n }, (_, i) => `${p}${i + 1}`);
  const comp = (pids, cids) => ({
    prev: pids
      .map((id) => ({ id, value: N(3.0, 0.7, 1) }))
      .concat([{ id: "SYN-NULL1", value: null }]),
    curr: cids.map((id) => ({ id, value: N(3.5, 0.7, 1) })),
  });
  const matrixRows = Array.from({ length: 36 }, (_, i) => {
    const base = N(340, 30);
    return {
      id: `SYN-M${i + 1}`,
      values: [base, base + N(18, 10), base + N(35, 14)].map((v) =>
        r.uniform() < 0.18 ? null : v,
      ),
    };
  });
  const resid = (n, mu, s2) => Array.from({ length: n }, () => round(mu + s2 * r.normal(), 4));
  const conf = (id, nc, nt, alpha) => {
    const f = () => Array.from({ length: nc }, () => 3 + r.normal());
    const calPred = f();
    return {
      id,
      alpha,
      bounds: [1, 6],
      calPred,
      calActual: calPred.map((p) => p + 0.45 * r.normal()),
      testPred: (() => {
        const t = Array.from({ length: nt }, () => 3 + r.normal());
        return t;
      })(),
    };
  };
  const confCases = [
    conf("n200-a20", 200, 300, 0.2),
    conf("n200-a05", 200, 300, 0.05),
    conf("n3-a20", 3, 50, 0.2),
    conf("n4-a20", 4, 50, 0.2),
    conf("n19-a05", 19, 40, 0.05),
  ];
  for (const c of confCases) c.testActual = c.testPred.map((p) => p + 0.45 * r.normal());
  const tp = [0.6, 0.9, 0.95, 0.975, 0.995, 0.5, 0.2];
  const dfs = [1, 2, 3, 5, 10, 30, 100, 1000];
  return {
    descriptive: [
      {
        id: "scale-scores-with-gaps",
        values: [...scores, null, "", "n/a", "not-assessed", { status: "not-assessed" }, 520, 190],
        options: { scaleMin: 100, scaleMax: 600, bins: 5 },
      },
      {
        id: "levels-ceiling-floor",
        values: levels,
        options: { scaleMin: 1, scaleMax: 6, bins: 5 },
      },
      { id: "small-n7", values: [2.1, 3.4, 3.4, 2.8, 4.9, 3.0, 3.6], options: {} },
      { id: "mostly-ties", values: [4, 4, 4, 4, 4, 4, 5, 3, 4, 4, 9], options: {} },
      { id: "single-value", values: [3.2], options: {} },
      { id: "all-missing", values: [null, "", "not-assessed", "x"], options: {} },
      {
        id: "zeros-are-values",
        values: [0, 0, 1, 2, 0, 5, 3, null],
        options: { scaleMin: 0, scaleMax: 5, bins: 5 },
      },
      { id: "constant", values: [5, 5, 5, 5], options: { bins: 3 } },
      {
        id: "explicit-edges",
        values: [0.5, 1, 2, 2, 3.5, 4, 5.9, 6, 7],
        options: { edges: [0, 2, 4, 6] },
      },
    ],
    suppression: [
      { id: "one-small-cell", counts: { a: 3, b: 25, c: 40, d: 12 }, k: 10 },
      { id: "two-small-cells", counts: { a: 3, b: 2, c: 40, d: 12 }, k: 10 },
      { id: "no-small-cells", counts: { a: 30, b: 25, c: 40 }, k: 10 },
      { id: "zero-cell-shown", counts: { a: 0, b: 25, c: 40 }, k: 10 },
      { id: "all-small-cannot-hide-total", counts: { a: 3, b: 2, c: 1 }, k: 10 },
      { id: "complementary-chain", counts: { a: 1, b: 12, c: 13, d: 14 }, k: 10 },
      { id: "total-not-published", counts: { a: 3, b: 25, c: 40 }, k: 10, showTotal: false },
      { id: "k5", counts: { a: 4, b: 5, c: 6, d: 30 }, k: 5 },
    ],
    composition: [
      { id: "mixed-roster", ...comp(ids("S", 12), [...ids("S", 12).slice(3), "N1", "N2", "N3"]) },
      { id: "same-students", ...comp(ids("S", 10), ids("S", 10)) },
      { id: "no-overlap", ...comp(ids("S", 6), ids("T", 6)) },
      {
        id: "duplicate-id",
        prev: [
          { id: "A", value: 1 },
          { id: "A", value: 2 },
        ],
        curr: [{ id: "A", value: 3 }],
      },
    ],
    comparableChange: [
      { id: "beyond-error", a: P("2023-01-20", 350, 12), b: P("2024-01-20", 420, 10) },
      { id: "within-error", a: P("2023-01-20", 350, 12), b: P("2024-01-20", 365, 10) },
      { id: "sem-missing-one-side", a: P("2023-01-20", 350, null), b: P("2024-01-20", 380, 10) },
      { id: "sem-zero-not-reported", a: P("2023-01-20", 350, 0), b: P("2024-01-20", 380, 10) },
      {
        id: "scale-reset",
        a: P("2024-01-20", 350, 12),
        b: P("2026-01-20", 380, 10, { sv: "access-2025-scale" }),
      },
      {
        id: "different-assessments",
        a: P("2024-01-20", 350, 12),
        b: P("2024-10-20", 380, 10, { type: "MODEL_ONLINE", sv: "model-scale" }),
      },
      { id: "reversed-input", a: P("2024-01-20", 380, 10), b: P("2023-01-20", 350, 12) },
      {
        id: "level-only-point",
        a: P("2023-01-20", null, null, { level: 3.5 }),
        b: P("2024-01-20", 380, 10),
      },
      { id: "date-missing", a: P(null, 350, 12), b: P(null, 380, 10) },
      { id: "negative-change", a: P("2023-01-20", 400, 8), b: P("2024-01-20", 372, 8) },
    ],
    annualized: [
      { id: "regular-yearly", points: series(2021, 5, 22, 330, 6) },
      {
        id: "short-and-long-gaps",
        points: [
          P("2021-02-01", 330, 12),
          P("2021-05-01", 338, 12),
          P("2022-05-01", 360, 12),
          P("2024-11-01", 395, 12),
        ],
      },
      {
        id: "missing-date-and-reset",
        points: [
          P("2021-02-01", 330, 12),
          P(null, 350, 12),
          P("2023-02-01", 370, 12),
          P("2026-02-01", 400, 10, { sv: "access-2025-scale" }),
        ],
      },
      { id: "single-point", points: [P("2021-02-01", 330, 12)] },
      {
        id: "custom-range",
        points: series(2021, 4, 20, 330, 5, 240),
        options: { minMonths: 9, maxMonths: 12 },
      },
    ],
    trajectory: [
      { id: "ols-5pts", method: "ols", points: series(2020, 5, 20, 320, 7) },
      { id: "sen-5pts", method: "theil-sen", points: series(2020, 5, 20, 320, 7) },
      { id: "ols-3pts", method: "ols", points: series(2021, 3, 24, 330, 6) },
      { id: "sen-3pts", method: "theil-sen", points: series(2021, 3, 24, 330, 6) },
      { id: "two-points-refused", method: "ols", points: series(2021, 2, 24, 330, 6) },
      { id: "sen-8pts-irregular", method: "theil-sen", points: series(2018, 8, 14, 300, 9, 200) },
      { id: "ols-8pts-irregular", method: "ols", points: series(2018, 8, 14, 300, 9, 200) },
      {
        id: "mixed-scales-uses-larger-group",
        method: "ols",
        points: [
          ...series(2020, 4, 18, 320, 6),
          ...series(2026, 2, 18, 330, 6).map((p) => ({ ...p, scaleVersion: "access-2025-scale" })),
        ],
      },
      {
        id: "sen-tied-dates",
        method: "theil-sen",
        points: [
          P("2021-02-01", 330, 12),
          P("2022-02-01", 352, 12),
          P("2022-02-01", 349, 12),
          P("2023-02-01", 371, 12),
          P("2024-02-01", 398, 12),
        ],
      },
      {
        id: "levels-only-refused",
        method: "ols",
        points: [
          P("2021-02-01", null, null, { level: 2 }),
          P("2022-02-01", null, null, { level: 3 }),
          P("2023-02-01", null, null, { level: 4 }),
        ],
      },
    ],
    growthDistribution: [
      {
        id: "cohort-14",
        students: [
          ...mkStudents(14, 4, 330, 20, 8),
          { id: "SYN-G-ONE", points: series(2021, 1, 0, 330, 5) },
        ],
      },
      { id: "cohort-6", students: mkStudents(6, 3, 340, 15, 6) },
    ],
    missingSensitivity: [
      { id: "three-periods", periods: ["2022", "2023", "2024"], rows: matrixRows },
      {
        id: "two-periods-all-present",
        periods: ["a", "b"],
        rows: matrixRows
          .slice(0, 8)
          .map((m) => ({ id: m.id, values: [m.values[0] ?? 300, m.values[1] ?? 320] })),
      },
    ],
    regressionToMean: [
      {
        id: "quantified-low-group",
        input: { observedMean: 290, populationMean: 340, reliability: 0.9 },
      },
      {
        id: "quantified-high-group",
        input: { observedMean: 410, populationMean: 340, reliability: 0.8 },
      },
      { id: "reliability-missing", input: { observedMean: 290, populationMean: 340 } },
      {
        id: "reliability-out-of-range",
        input: { observedMean: 290, populationMean: 340, reliability: 1.2 },
      },
    ],
    tDistribution: {
      quantiles: dfs.flatMap((df) => tp.map((p) => ({ p, df }))),
      cdfs: dfs.flatMap((df) => [-3.1, -1, 0, 0.4, 1.96, 2.7, 12.7].map((t) => ({ t, df }))),
    },
    errorMetrics: [
      { id: "n60", actual: resid(60, 3.4, 1), predicted: resid(60, 3.3, 1) },
      { id: "n5", actual: [3, 4, 2, 5, 3.5], predicted: [3.2, 3.9, 2.6, 4.1, 3.5] },
    ],
    conformal: confCases,
    drift: [
      { id: "stable", train: resid(400, 0, 0.45), recent: resid(120, 0, 0.45) },
      { id: "bias-shift", train: resid(400, 0, 0.45), recent: resid(120, 0.25, 0.45) },
      { id: "error-growth", train: resid(400, 0, 0.45), recent: resid(120, 0, 0.9) },
      { id: "too-few-recent", train: resid(400, 0, 0.45), recent: resid(10, 0, 0.45) },
      {
        id: "custom-params",
        train: resid(300, 0, 0.45),
        recent: resid(40, 0.1, 0.45),
        options: { zCrit: 1.5, minRecent: 20 },
      },
    ],
  };
}

write(
  "cohort-level-dependent.json",
  cohortFixture("level-dependent growth (default process)", 11, {}),
);
write(
  "cohort-random-walk.json",
  cohortFixture("random walk: no growth, no pull toward the middle", 5, { growth: 0, pull: 0 }),
);
write("stat-cases.json", clean(statCases()));
const { cases, forecastFixtures } = loadAll();
write("js-production.json", computeJs(cases, forecastFixtures));
console.log("fixtures written to", FIXTURES);

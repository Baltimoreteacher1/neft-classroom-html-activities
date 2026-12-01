// Pre-registers the acceptance criteria BEFORE any held-out evaluation is run in the validation lab.
// The forecast gate is read from VALIDATION_CONFIG (access-practice-lab/src/predict/validate.js); nothing is
// copied by hand. Refuses to overwrite an existing file, so the registration cannot be quietly edited after the
// fact (git history is the second witness). Usage: node tools/wida-validation/make_criteria.mjs

import { createHash } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  VALIDATION_CONFIG,
  VALIDATION_VERSION,
} from "../../access-practice-lab/src/predict/validate.js";

const out = fileURLToPath(new URL("./fixtures/acceptance-criteria.json", import.meta.url));
if (existsSync(out)) {
  console.error(`Refusing to overwrite ${out}: acceptance criteria are pre-registered and frozen.`);
  process.exit(1);
}

const criteria = {
  schema: 1,
  preRegisteredOn: "2026-12-01",
  frozenAt: new Date().toISOString(),
  statement:
    "Written and frozen before any held-out evaluation was run in tools/wida-validation. Forecast-gate thresholds are read from VALIDATION_CONFIG in access-practice-lab/src/predict/validate.js at the version named below; they are not copied or tuned. Parity tolerances and machinery expectations are set here from the known numerical properties of the code (see methodology.md), not from observed results.",
  dataScope:
    "Synthetic cohorts only (access-practice-lab/src/predict/synthetic.js). Results prove software correctness and nothing about prediction of real students.",
  forecastGate: {
    source: "access-practice-lab/src/predict/validate.js",
    validationVersion: VALIDATION_VERSION,
    config: VALIDATION_CONFIG,
    rules: [
      "minTrain same-era training transitions and minTest held-out transitions",
      "temporal holdout: test outcomes are the latest outcome year, training outcomes are earlier, no student in both",
      "a model must have coverage of its 80% interval inside coverageBand",
      "calibration error (ten-bin ECE of threshold probabilities) must not exceed maxCalibrationError",
      "every model except persistence must cut held-out MAE against persistence by at least minGainOverBaseline",
    ],
  },
  parityTolerances: {
    note: "absolute difference, or relative where a value exceeds 1. JS and Python must agree within these.",
    exactStatistics: {
      tolerance: 1e-9,
      covers:
        "mean, median, SD, MAD, quartiles, IQR, fences, robust z, shares, growth arithmetic, RCI, composition, regression-to-the-mean",
    },
    exactCounts: {
      tolerance: 0,
      covers:
        "n, missing counts, histogram counts, suppression decisions, outlier indices, fold assignment, split sizes",
    },
    tDistribution: {
      tolerance: 1e-8,
      covers: "tCdf, tQuantile and OLS slope confidence limits (JS incomplete beta vs scipy)",
    },
    modelFit: {
      tolerance: 1e-8,
      covers: "OLS, ridge, level-adjusted growth, shrunk trend predictions and residual SD",
    },
    normalProbability: {
      tolerance: 2e-6,
      covers:
        "Brier score and calibration error. JS normalCdf is Abramowitz-Stegun 7.1.26 (error below 1.5e-7 per probability); scipy is exact.",
    },
    intervalEndpoints: {
      tolerance: 1e-8,
      covers: "80% interval endpoints (JS normalInv is Acklam, relative error about 1e-9)",
    },
    coverage: {
      tolerance: 1e-12,
      covers:
        "interval coverage and width; a value within 1e-9 of an endpoint is the only legitimate source of difference",
    },
    theilSen: {
      tolerance: 1e-9,
      covers:
        "Theil-Sen slope, intercept and Sen (1968) confidence limits (scipy.stats.theilslopes, method separate)",
    },
  },
  machineryExpectations: {
    note: "What the synthetic generators are designed to show. A failure means a software defect, not a scientific finding.",
    levelDependentGrowthCohort:
      "At least one non-persistence model passes the full gate and status is validated.",
    randomWalkCohort:
      "No non-persistence model passes the gain-over-persistence criterion (the generator has no signal beyond the last level).",
    splitIsolation:
      "Zero students appear in both the training and test sets; every test outcome year is later than every training outcome year.",
    conformal:
      "Split-conformal 80% intervals reach coverage inside coverageBand on the held-out set of the exchangeable cohort.",
  },
  labCandidates: {
    note: "Models assessed only in the Python lab on synthetic data. They face the same gate as production models; passing on synthetic data does not make them eligible for real students.",
    models: ["historical-mean-growth", "longitudinal-mixed-effects", "quantile-regression"],
  },
  realWorldClaims: {
    status: "blocked: no authorized real longitudinal data",
    unblockRequirements: "see docs/wida-studio/validation-results.md, section Blockers",
  },
};

const text = `${JSON.stringify(criteria, null, 2)}\n`;
writeFileSync(out, text);
console.log(`wrote ${out}\nsha256 ${createHash("sha256").update(text).digest("hex")}`);

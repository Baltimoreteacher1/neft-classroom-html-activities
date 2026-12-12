// Model registry, activation gates and validation metrics for the MSTAR lab.
//
// Three capabilities sit behind one gate, in the order they can honestly be delivered:
//   A. WIDA-only instructional readiness — available now, rules-based, no probability.
//   B. Historical academic forecasting — a reproducible pipeline exists; it stays CLOSED until a model is
//      trained on authorized linked outcome data and passes independent validation.
//   C. Validated MSTAR forecasting — stays CLOSED until MSTAR results exist, are linked to WIDA records, and a
//      model passes every gate below.
//
// The metrics are real: they are the ones the acceptance criteria name, implemented and tested. The registry
// records what has been trained and validated (nothing yet, for MSTAR) instead of implying that it has. This is
// deliberate: a model without an activation record produces no number, and the UI has no way to request one.
import { mean } from "../../../access-practice-lab/src/predict/stats.js";
import { VALIDATION_CONFIG } from "../../../access-practice-lab/src/predict/validate.js";

export const MODELS_VERSION = "2026-12-12.1";

export const LADDER = Object.freeze([
  {
    id: "readiness",
    level: "A",
    label: "WIDA-only instructional readiness",
    status: "available",
    produces: "Priorities, paired diagnostic tasks and a plan. No probability and no score.",
    needs: ["One WIDA ACCESS or MODEL result with at least two domains"],
    gate: "None. Rules are transparent and written in demands.js and evidence.js.",
  },
  {
    id: "historical",
    level: "B",
    label: "Historical academic forecasting",
    status: "awaiting-data",
    produces: "A calibrated probability range for the next state result, if and only if a model is activated.",
    needs: [
      "At least 400 authorized linked transitions in one assessment era (VALIDATION_CONFIG.minTrain)",
      "At least 200 held-out transitions over two or more outcome years",
      "A calibration error of 0.06 or less and interval coverage between 0.72 and 0.88",
      "A subgroup calibration check with no unexplained underprediction of multilingual learners",
    ],
    gate: "activationGate(). No MSTAR outcome data exist yet: the first MSTAR administration is spring 2027.",
  },
  {
    id: "mstar",
    level: "C",
    label: "Validated MSTAR forecasting",
    status: "awaiting-data",
    produces: "Calibrated MSTAR proficiency probabilities, with intervals and subgroup checks.",
    needs: [
      "At least two MSTAR outcome years linked to WIDA records",
      "An independent temporal holdout, grouped by student",
      "A psychometric review of the grade and subject models",
    ],
    gate: "activationGate(). Not possible before 2028 at the earliest, and only with district authorization for linked data.",
  },
]);

/**
 * Candidate models. `built` says whether the code exists in this repo; `trainedOn` says what it was fitted to.
 * Nothing is trained on real student records. `role` explains why each one is or is not in the ladder.
 */
export const MODEL_REGISTRY = Object.freeze([
  {
    id: "rules-readiness",
    label: "Transparent readiness rules",
    family: "Rules",
    status: "active",
    built: true,
    trainedOn: "Nothing. No fitting, no weights.",
    produces: "Ordinal demand-pressure statements and a plan",
    interpretability: "Complete: every statement names the demand and the domain level behind it.",
    limitations: [
      "Not a measurement model and not a prediction.",
      "The demand thresholds are this project's planning judgement, not WIDA or MSDE cut points.",
    ],
  },
  {
    id: "prior-achievement",
    label: "Prior academic achievement baseline",
    family: "Baseline regression",
    status: "pipeline-ready",
    built: true,
    trainedOn: "Nothing yet. Pipeline: prior MCAP level or benchmark score to next outcome.",
    produces: "Predicted score or level, with interval",
    interpretability: "One coefficient set; the baseline every other model must beat.",
    limitations: ["Cannot be activated for MSTAR until linked outcomes exist.", "Understates change for students with unusual trajectories."],
  },
  {
    id: "ordinal-logistic",
    label: "Regularized ordinal logistic regression",
    family: "Interpretable ordinal",
    status: "pipeline-ready",
    built: true,
    trainedOn: "Nothing yet.",
    produces: "Ordered probability distribution across performance levels",
    interpretability: "Coefficients on standardized features; partial effects readable by subject.",
    limitations: ["The proportional-odds assumption needs checking per subject.", "Categories must match the published level names exactly."],
  },
  {
    id: "ridge-score",
    label: "Regularized linear regression (ridge)",
    family: "Interpretable regression",
    status: "pipeline-ready",
    built: true,
    trainedOn: "Nothing yet. Shares the ridge implementation in access-practice-lab/src/predict/stats.js.",
    produces: "Predicted scale score, with interval",
    interpretability: "Linear coefficients; easy to compare with the baseline.",
    limitations: ["Linear in the features; may miss interactions.", "A score range is not a proficiency probability."],
  },
  {
    id: "multilevel-growth",
    label: "Longitudinal mixed-effects / Bayesian hierarchical",
    family: "Hierarchical",
    status: "assessed-not-built",
    built: false,
    trainedOn: "Not built. Design requires schools and repeated measures.",
    produces: "Shrunk student trajectories with partial pooling",
    interpretability: "Variance components explain how much a grade or school differs.",
    limitations: [
      "Needs many students per school and grade (design rule: 20 schools, 400 students).",
      "No authorized multi-school linked data exist, so it cannot be evaluated.",
    ],
  },
  {
    id: "gradient-boosting",
    label: "Gradient-boosted trees",
    family: "Machine learning",
    status: "assessed-not-built",
    built: false,
    trainedOn: "Not built.",
    produces: "Probability and score predictions, with feature attributions",
    interpretability: "Attributions only (SHAP); less transparent than a coefficient model.",
    limitations: ["Must beat ridge by a stated margin on held-out data before it may replace it.", "Needs at least 1,000 same-era transitions (models.js registry rule)."],
  },
  {
    id: "irt-mirt",
    label: "Item response theory / multidimensional IRT",
    family: "Psychometric",
    status: "not-possible",
    built: false,
    trainedOn: "Not possible: item-level response data are not available to teachers.",
    produces: "Latent ability estimates and item difficulties",
    interpretability: "Strong, but only with item-level data.",
    limitations: ["MSDE does not release item-level responses or item parameters.", "The lab must not approximate IRT from total scores."],
  },
  {
    id: "dif",
    label: "Differential item functioning",
    family: "Fairness",
    status: "not-possible",
    built: false,
    trainedOn: "Not possible without item-level data by subgroup.",
    produces: "Items flagged for differential performance",
    interpretability: "Not applicable at this level of data.",
    limitations: ["Requires secure item data and sufficient subgroup sample sizes per item."],
  },
]);

export const modelById = (id) => MODEL_REGISTRY.find((m) => m.id === id) || null;

/** The acceptance criteria, read from the shared validation config so they cannot drift. */
export const ACCEPTANCE = Object.freeze({
  minTrain: VALIDATION_CONFIG.minTrain,
  minTest: VALIDATION_CONFIG.minTest,
  intervalLevel: VALIDATION_CONFIG.intervalLevel,
  coverageBand: VALIDATION_CONFIG.coverageBand,
  maxCalibrationError: VALIDATION_CONFIG.maxCalibrationError,
  minGainOverBaseline: VALIDATION_CONFIG.minGainOverBaseline,
  subgroupGapLimit: 0.05,
});

/**
 * Is this model allowed to produce a production number? Everything must be present and pass. An activation
 * record is a plain object the district's validation report fills in; the lab ships with none.
 */
export function activationGate(modelId, record) {
  const model = modelById(modelId);
  const problems = [];
  if (!model) return { activated: false, problems: [`"${modelId}" is not in the model registry.`] };
  if (!model.built) problems.push(`The model is not built: ${model.limitations[0]}`);
  if (!record || typeof record !== "object") {
    problems.push("No activation record. A model must be trained and validated before it may produce a number.");
    return { activated: false, problems };
  }
  const need = (k, test, why) => {
    const v = record[k];
    if (v == null || !test(v)) problems.push(`${k}: ${why}`);
  };
  need("assessmentId", (v) => typeof v === "string" && v.length > 0, "name the assessment the model predicts.");
  need("population", (v) => typeof v === "string" && v.length > 0, "name the grades and population the model covers.");
  need("trainedOn", (v) => typeof v === "string" && /\d{4}/.test(v), "state the outcome years the model was trained on.");
  need("nTrain", (v) => v >= ACCEPTANCE.minTrain, `at least ${ACCEPTANCE.minTrain} training transitions are required.`);
  need("nTest", (v) => v >= ACCEPTANCE.minTest, `at least ${ACCEPTANCE.minTest} held-out transitions are required.`);
  need("outcomeYears", (v) => Array.isArray(v) && new Set(v).size >= 2, "at least two outcome years are required for a temporal holdout.");
  need("mae", (v) => Number.isFinite(v) && v >= 0, "record the held-out mean absolute error.");
  need("baselineMae", (v) => Number.isFinite(v) && v >= 0, "record the baseline's held-out mean absolute error.");
  need(
    "calibrationError",
    (v) => Number.isFinite(v) && v <= ACCEPTANCE.maxCalibrationError,
    `calibration error must be ${ACCEPTANCE.maxCalibrationError} or less.`,
  );
  need(
    "coverage",
    (v) => Number.isFinite(v) && v >= ACCEPTANCE.coverageBand[0] && v <= ACCEPTANCE.coverageBand[1],
    `interval coverage must be between ${ACCEPTANCE.coverageBand[0]} and ${ACCEPTANCE.coverageBand[1]}.`,
  );
  need("subgroupGap", (v) => Number.isFinite(v) && v <= ACCEPTANCE.subgroupGapLimit, `subgroup calibration gap must be ${ACCEPTANCE.subgroupGapLimit} or less.`);
  need("artifactSha256", (v) => typeof v === "string" && /^[a-f0-9]{64}$/i.test(v), "an artifact checksum is required.");
  need("reviewedBy", (v) => typeof v === "string" && v.trim().length > 3, "name the independent reviewer.");
  need("activatedOn", (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v)), "an activation date is required.");
  if (Number.isFinite(record.mae) && Number.isFinite(record.baselineMae) && !model.id.startsWith("prior"))
    if (!(record.mae <= record.baselineMae * (1 - ACCEPTANCE.minGainOverBaseline)))
      problems.push(
        `Held-out MAE ${record.mae} must beat the baseline (${record.baselineMae}) by ${Math.round(ACCEPTANCE.minGainOverBaseline * 100)}%.`,
      );
  return { activated: problems.length === 0, problems };
}

/**
 * What the lab may say for this student and subject. Always returns the three levels with a status and a reason,
 * so the interface never has to decide whether to show a number.
 */
export function forecastAvailability({ subjectEntry, wida, activation = null }) {
  const rows = LADDER.map((l) => ({ ...l }));
  const a = rows.find((r) => r.id === "readiness");
  if (wida?.hasData) {
    a.status = "available";
    a.reason = `One ${wida.record?.assessmentType?.startsWith("MODEL") ? "MODEL" : "ACCESS"} result on file (${wida.academicYear}, grade ${wida.grade ?? "not recorded"}).`;
  } else {
    a.status = "unavailable";
    a.reason = "No WIDA result on file, so there is no language profile to reason from.";
  }
  const b = rows.find((r) => r.id === "historical");
  b.status = "awaiting-data";
  b.reason =
    "No activated historical model exists for this assessment. The pipeline and its gates are implemented; production numbers stay off until a model passes them.";
  const c = rows.find((r) => r.id === "mstar");
  c.status = "awaiting-data";
  c.reason = subjectEntry?.family === "MSTAR"
    ? "MSTAR has not been administered yet (first administration spring 2027), so no outcome data exist to validate a forecast."
    : subjectEntry
      ? `This subject is on ${subjectEntry.family} in this school year; an MSTAR forecast would not apply.`
      : "No state assessment applies to this subject at this grade, so there is nothing to forecast. Readiness analysis applies instead.";
  if (activation?.activated) {
    const target = rows.find((r) => r.id === (subjectEntry?.family === "MSTAR" ? "mstar" : "historical"));
    if (target) {
      target.status = "available";
      target.reason = `An activation record exists for ${activation.assessmentId ?? "this assessment"}.`;
    }
  }
  return { rows, available: rows.filter((r) => r.status === "available").map((r) => r.id) };
}

// ---------------------------------------------------------------------------------------------------------
// Metrics. Each is implemented because the acceptance criteria name it, and each is tested on known values.
// ---------------------------------------------------------------------------------------------------------

export const maeOf = (pairs) => mean(pairs.map(({ predicted, observed }) => Math.abs(observed - predicted)));
export const rmseOf = (pairs) => Math.sqrt(mean(pairs.map(({ predicted, observed }) => (observed - predicted) ** 2)));
export const brierOf = (pairs) => mean(pairs.map(({ probability, outcome }) => (probability - outcome) ** 2));
/** Log loss with the probabilities clipped away from 0 and 1, so a confident miss is large but finite. */
export function logLoss(pairs) {
  if (!pairs.length) return null;
  const eps = 1e-15;
  return -mean(
    pairs.map(({ probability, outcome }) => {
      const p = Math.min(1 - eps, Math.max(eps, probability));
      return outcome ? Math.log(p) : Math.log(1 - p);
    }),
  );
}

/** Ranked probability score for an ordered distribution over K levels. */
export function rpsOf({ probabilities, outcomeIndex }) {
  const K = probabilities.length;
  let sum = 0;
  let cumP = 0;
  let cumO = 0;
  for (let k = 0; k < K - 1; k++) {
    cumP += probabilities[k];
    cumO += k === outcomeIndex ? 1 : 0;
    sum += (cumP - cumO) ** 2;
  }
  return sum / (K - 1);
}

/** Quadratic weighted kappa for two ordinal coders. Disagreement weight is (i-j)^2/(K-1)^2, so perfect agreement is 1. */
export function quadraticWeightedKappa(observed, predicted, levels = null) {
  if (observed.length !== predicted.length || !observed.length) return null;
  const labels = levels || [...new Set([...observed, ...predicted])].sort((a, b) => a - b);
  const K = labels.length;
  if (K < 2) return 1;
  const idx = new Map(labels.map((l, i) => [l, i]));
  const O = Array.from({ length: K }, () => new Array(K).fill(0));
  for (let i = 0; i < observed.length; i++) O[idx.get(observed[i])][idx.get(predicted[i])]++;
  const n = observed.length;
  const histA = O.map((row) => row.reduce((s, x) => s + x, 0));
  const histB = O[0].map((_, j) => O.reduce((s, row) => s + row[j], 0));
  const w = (i, j) => (i - j) ** 2 / (K - 1) ** 2;
  let num = 0;
  let den = 0;
  for (let i = 0; i < K; i++)
    for (let j = 0; j < K; j++) {
      num += w(i, j) * O[i][j];
      den += w(i, j) * ((histA[i] * histB[j]) / n);
    }
  if (den === 0) return null;
  return 1 - num / den;
}

/** Reliability bins and expected calibration error. */
export function calibrationBins(pairs, binCount = 10) {
  const bins = Array.from({ length: binCount }, (_, i) => ({
    lo: i / binCount,
    hi: (i + 1) / binCount,
    n: 0,
    p: 0,
    y: 0,
  }));
  for (const { probability, outcome } of pairs) {
    const b = bins[Math.min(binCount - 1, Math.max(0, Math.floor(probability * binCount)))];
    b.n++;
    b.p += probability;
    b.y += outcome;
  }
  const rows = bins
    .filter((b) => b.n)
    .map((b) => ({ lo: b.lo, hi: b.hi, n: b.n, predicted: b.p / b.n, observed: b.y / b.n }));
  const ece = pairs.length
    ? rows.reduce((s, r) => s + (r.n / pairs.length) * Math.abs(r.predicted - r.observed), 0)
    : null;
  return { rows, ece };
}

/** Coverage of an interval rule, and its mean width. */
export function intervalReport(rows, { lo, hi }) {
  const covered = rows.filter((r) => r.observed >= r[lo] && r.observed <= r[hi]).length;
  return {
    n: rows.length,
    coverage: rows.length ? covered / rows.length : null,
    meanWidth: rows.length ? mean(rows.map((r) => r[hi] - r[lo])) : null,
  };
}

/** Split-conformal quantile: the smallest residual magnitude covering the requested share, with the finite-sample lift. */
export function conformalQuantile(residuals, level = 0.8) {
  if (!residuals.length) return null;
  const sorted = residuals.map(Math.abs).sort((a, b) => a - b);
  const n = sorted.length;
  const k = Math.min(n, Math.ceil((n + 1) * level));
  return sorted[k - 1];
}

/** Normal-theory prediction interval around a predicted mean; bounded to the given range when supplied. */
export function predictionInterval(predicted, sd, level, { min = -Infinity, max = Infinity, z = 1.2815515655 } = {}) {
  if (!Number.isFinite(predicted) || !Number.isFinite(sd) || sd < 0) return null;
  return { lo: Math.max(min, predicted - z * sd), hi: Math.min(max, predicted + z * sd), level };
}

/** The plain model card a reader can check without reading code. */
export function modelCard(id) {
  const m = modelById(id);
  if (!m) return null;
  return {
    ...m,
    gate: activationGate(id, null),
    canProduceNumber: false,
  };
}

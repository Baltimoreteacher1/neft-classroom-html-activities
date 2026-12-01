// Which forecasting models may be used, and when the studio must stay at a weaker kind of statement.
// Pure; no DOM. Numeric gate values are READ from VALIDATION_CONFIG (access-practice-lab/src/predict/validate.js),
// never copied. Design minimums that exist only here (schools, repeat students, transition counts for models
// that are not built) are project rules of thumb, labelled as such, and are to be revisited when real
// authorized longitudinal data exist. Nothing here predicts a score.
import { IMPLEMENTED, MODEL_REGISTRY } from "../../access-practice-lab/src/predict/models.js";
import { VALIDATION_CONFIG } from "../../access-practice-lab/src/predict/validate.js";
import { mean, sd } from "../../access-practice-lab/src/predict/stats.js";
import { comparableSteps } from "./interpret.js";
import { recordsOf } from "./records.js";

export const MODES = Object.freeze([
  "descriptive",
  "comparable-growth",
  "exploratory-scenario",
  "validated-forecast",
]);
const DESIGN_RULE = "project design rule, not from the research literature";

/** Registry of candidate models. `productionId` links to models.js; `labOnly` models exist in tools/wida-validation. */
export const CANDIDATE_MODELS = Object.freeze([
  {
    id: "last-observed",
    label: "Last observed level",
    status: "implemented",
    productionId: "persistence",
    role: "baseline",
    needs: {},
  },
  {
    id: "historical-mean-growth",
    label: "Historical mean growth",
    status: "implemented",
    productionId: null,
    engine: "validation-lab",
    role: "baseline",
    note: "A constant mean change per year, run in the Python validation lab. Production's level-adjusted-growth model generalizes it (growth depends on the starting level).",
    needs: {},
  },
  {
    id: "level-adjusted-growth",
    label: "Level-adjusted growth",
    status: "implemented",
    productionId: "level-adjusted-growth",
    role: "challenger",
    note: "Typical change depends on the starting level, fitted on training students (models.js).",
    needs: {},
  },
  {
    id: "regularized-linear",
    label: "Regularized linear (ridge)",
    status: "implemented",
    productionId: "ridge",
    role: "challenger",
    needs: {},
  },
  {
    id: "empirical-bayes-partial-pooling",
    label: "Empirical-Bayes partial pooling (shrunk trend)",
    status: "implemented",
    productionId: "shrunk-trend",
    role: "challenger",
    needs: { studentsWithThreeReports: { min: 1, basis: DESIGN_RULE } },
  },
  {
    id: "conformal-intervals",
    label: "Split-conformal intervals",
    status: "implemented",
    productionId: null,
    role: "interval-method",
    note: "access-practice-lab/src/predict/conformal.js; not wired into production gating.",
    needs: {
      calibrationRows: { min: VALIDATION_CONFIG.minTest, basis: "VALIDATION_CONFIG.minTest" },
    },
  },
  {
    id: "longitudinal-mixed-effects",
    label: "Longitudinal mixed-effects",
    status: "assessed-not-implemented",
    productionId: null,
    labCandidate: true,
    role: "challenger",
    why: "Assessed in the Python validation lab (statsmodels MixedLM) on synthetic data only; no production implementation.",
    needs: {
      students: { min: 200, basis: DESIGN_RULE },
      studentsWithThreeReports: { min: 100, basis: DESIGN_RULE },
    },
  },
  {
    id: "hierarchical-bayesian",
    label: "Hierarchical Bayesian",
    status: "assessed-not-implemented",
    productionId: null,
    role: "challenger",
    why: "Assessed, not added: needs MCMC tooling and enough students per school and grade, and no validation dataset exists that could justify it.",
    needs: { schools: { min: 20, basis: DESIGN_RULE }, students: { min: 400, basis: DESIGN_RULE } },
  },
  {
    id: "quantile-regression",
    label: "Quantile regression",
    status: "assessed-not-implemented",
    productionId: null,
    labCandidate: true,
    role: "challenger",
    why: "Assessed in the Python validation lab (statsmodels QuantReg) on synthetic data only; no production implementation.",
    needs: { trainTransitions: { min: 1000, basis: DESIGN_RULE } },
  },
  {
    id: "gradient-boosting",
    label: "Gradient boosting",
    status: "assessed-not-implemented",
    productionId: null,
    role: "challenger",
    why: "Not built. models.js requires at least 1,000 same-era transitions and a demonstrated gain over ridge first.",
    needs: { trainTransitions: { min: 1000, basis: "models.js registry text" } },
    mustAlsoBeat: "regularized-linear",
  },
]);

// Guard against drift between this registry and models.js: every productionId must be a built model.
for (const m of CANDIDATE_MODELS)
  if (m.productionId && !IMPLEMENTED.includes(m.productionId))
    throw new Error(`registry out of sync with models.js: ${m.productionId}`);
export const PRODUCTION_REGISTRY = MODEL_REGISTRY;

const NEED_WORDS = {
  students: "students",
  schools: "schools",
  trainTransitions: "same-era training transitions",
  studentsWithThreeReports: "students with three or more reports",
  calibrationRows: "calibration rows",
};

/** Data summary from a validateEra() result. Schools are unknown to the engine, so they stay null. */
export const summaryFromValidation = (v) => ({
  era: v.era,
  students: v.trainStudents,
  trainTransitions: v.nTrain,
  testTransitions: v.nTest,
  schools: null,
  studentsWithThreeReports: null,
  calibrationRows: v.nTest,
  outcomeYears: v.outcomeYears,
  temporal: v.temporal,
  holdout: v.models,
});

/**
 * Is this model eligible for these data? `dataSummary`: { students, trainTransitions, testTransitions, schools,
 * studentsWithThreeReports, calibrationRows, outcomeYears, temporal, holdout: { [productionId]: { mae, coverage,
 * calibrationError } } }. Returns { eligible, reasons, abstain }. `abstain` is true when the information needed to
 * decide is missing or the model is not built (say nothing); it is false when the model was tested and did not
 * earn a place (a finding, so fall back to the baseline).
 */
export function eligibility(modelId, dataSummary = {}) {
  const m = CANDIDATE_MODELS.find((x) => x.id === modelId);
  if (!m)
    return {
      eligible: false,
      reasons: [`"${modelId}" is not in the model registry.`],
      abstain: true,
    };
  const cfg = VALIDATION_CONFIG;
  const s = dataSummary;
  const missingInfo = [];
  const failed = [];
  if (m.status !== "implemented") missingInfo.push(`Not implemented: ${m.why}`);
  for (const [key, rule] of Object.entries(m.needs)) {
    if (s[key] == null)
      missingInfo.push(
        `${NEED_WORDS[key]} is unknown; at least ${rule.min} are needed (${rule.basis}).`,
      );
    else if (s[key] < rule.min)
      missingInfo.push(
        `${s[key]} ${NEED_WORDS[key]}; at least ${rule.min} are needed (${rule.basis}).`,
      );
  }
  if (m.role !== "interval-method") {
    if (s.trainTransitions == null || s.trainTransitions < cfg.minTrain)
      missingInfo.push(
        `${s.trainTransitions ?? "No"} same-era training transitions; at least ${cfg.minTrain} are required.`,
      );
    if (s.testTransitions == null || s.testTransitions < cfg.minTest)
      missingInfo.push(
        `${s.testTransitions ?? "No"} held-out transitions; at least ${cfg.minTest} are required.`,
      );
  }
  if (!s.temporal || (s.outcomeYears?.length ?? 0) < 2)
    missingInfo.push("A time-based holdout needs at least two outcome years in the same scale era.");
  const h = s.holdout?.[m.productionId ?? m.id];
  if (m.status === "implemented") {
    if (!h || h.error) missingInfo.push("No held-out evaluation of this model is on file.");
    else {
      const [lo, hi] = cfg.coverageBand;
      const base = s.holdout?.persistence;
      if (h.coverage < lo || h.coverage > hi)
        failed.push(
          `Held-out coverage of the ${Math.round(cfg.intervalLevel * 100)}% interval is ${h.coverage.toFixed(3)}; it must be between ${lo} and ${hi}.`,
        );
      if (h.calibrationError != null && h.calibrationError > cfg.maxCalibrationError)
        failed.push(
          `Calibration error is ${h.calibrationError.toFixed(3)}; it must be ${cfg.maxCalibrationError} or less.`,
        );
      if (m.role === "challenger") {
        if (!base?.mae)
          missingInfo.push("Persistence has no held-out MAE on file to compare against.");
        else if (h.mae > base.mae * (1 - cfg.minGainOverBaseline))
          failed.push(
            `Held-out MAE ${h.mae.toFixed(3)} does not beat persistence (${base.mae.toFixed(3)}) by ${Math.round(cfg.minGainOverBaseline * 100)}%.`,
          );
      }
    }
  }
  if (m.mustAlsoBeat && h) {
    const ref = CANDIDATE_MODELS.find((x) => x.id === m.mustAlsoBeat);
    const r = s.holdout?.[ref.productionId];
    if (!r || !h || h.mae >= r.mae) failed.push(`Must also beat ${ref.label} on held-out MAE.`);
  }
  const reasons = [...missingInfo, ...failed];
  const eligible = reasons.length === 0;
  return { eligible, reasons, abstain: !eligible && missingInfo.length > 0 };
}

/** Eligibility of every registered model for one data summary. */
export const eligibilityTable = (dataSummary) =>
  CANDIDATE_MODELS.map((m) => ({ id: m.id, status: m.status, ...eligibility(m.id, dataSummary) }));

/**
 * The strongest statement the data licence for one student and series: "descriptive" (what was reported),
 * "comparable-growth" (change between comparable reports), "exploratory-scenario" (a labelled what-if the
 * teacher asked for), "validated-forecast" (only when forecast.js reports status "validated" with numbers).
 * `ctx`: { key = "Overall", forecast = result of ws.forecast(student, key), scenarioRequested = false }.
 */
export function evidenceMode(student, ctx = {}) {
  const key = ctx.key ?? "Overall";
  const records = recordsOf(student);
  const rows = comparableSteps(student).flatMap((s) => s.rows.filter((r) => r.key === key));
  const comparable = rows.some((r) => r.levelChange != null || r.scaleChange != null);
  const f = ctx.forecast;
  const validated = f?.status === "validated" && f.numbers != null;
  const allowed = {
    descriptive: true,
    "comparable-growth": comparable,
    "exploratory-scenario": records.length > 0 && ctx.scenarioRequested === true,
    "validated-forecast": validated,
  };
  const blocked = [];
  if (!comparable)
    blocked.push({
      mode: "comparable-growth",
      why:
        records.length > 1
          ? "No two reports are comparable (same assessment family, scale version and, for levels, grade)."
          : "Only one report or none is on file.",
    });
  if (!allowed["exploratory-scenario"])
    blocked.push({
      mode: "exploratory-scenario",
      why: records.length ? "No scenario was requested." : "A scenario needs a starting result.",
    });
  if (!validated)
    blocked.push({
      mode: "validated-forecast",
      why:
        f == null
          ? "No forecast status was supplied."
          : f.plain || f.reasons?.[0] || `Forecast status is "${f.status}", not "validated".`,
    });
  const mode = [...MODES].reverse().find((m) => allowed[m]);
  return {
    mode,
    allowed,
    blocked,
    hasData: records.length > 0,
    reasons: [
      records.length
        ? `${records.length} result${records.length === 1 ? "" : "s"} on file.`
        : "No results on file, so there is nothing to describe yet.",
      ...(mode === "validated-forecast"
        ? ["A validated model covers this series."]
        : blocked.filter((b) => b.mode === "validated-forecast").map((b) => b.why)),
    ],
  };
}

/** Feature ranges seen in training transitions (models.js shape). Grades and gaps are optional extras. */
export function trainingRange(transitions, { grades = null, gapMonths = null } = {}) {
  const levels = transitions.map((t) => t.from.level);
  return {
    n: transitions.length,
    level: levels.length ? [Math.min(...levels), Math.max(...levels)] : null,
    grades: grades ? [...new Set(grades.map(String))] : null,
    gapMonths:
      gapMonths && gapMonths.length ? [Math.min(...gapMonths), Math.max(...gapMonths)] : null,
  };
}

/** Is a student's last level, grade and gap inside what the model was trained on? Outside means abstain. */
export function outOfDistribution({ lastLevel, grade = null, gapMonths = null }, range) {
  const flags = [];
  const [lo, hi] = range.level ?? [null, null];
  if (lastLevel == null || lo == null)
    flags.push({ feature: "level", text: "No last level or no training range to compare." });
  else if (lastLevel < lo || lastLevel > hi)
    flags.push({
      feature: "level",
      value: lastLevel,
      range: [lo, hi],
      text: `Last level ${lastLevel} is outside the training range ${lo} to ${hi}.`,
    });
  if (range.grades && grade != null && !range.grades.includes(String(grade)))
    flags.push({
      feature: "grade",
      value: grade,
      text: `Grade ${grade} was not in the training data.`,
    });
  if (
    range.gapMonths &&
    gapMonths != null &&
    (gapMonths < range.gapMonths[0] || gapMonths > range.gapMonths[1])
  )
    flags.push({
      feature: "gap",
      value: gapMonths,
      range: range.gapMonths,
      text: `A gap of ${gapMonths.toFixed(1)} months is outside the training range ${range.gapMonths[0].toFixed(1)} to ${range.gapMonths[1].toFixed(1)}.`,
    });
  return { inDistribution: flags.length === 0, flags, abstain: flags.length > 0 };
}

/**
 * Has the model gotten worse on recent data? Welch-style z for the mean residual (bias) and for the mean absolute
 * residual (error size). `zCrit` 2 is a convention (about 5% two-sided) and `minRecent` 30 keeps the SDs usable; both
 * are parameters, not findings. A flag asks for a review of the model, not an automatic change.
 */
export function modelDrift(trainResiduals, recentResiduals, { zCrit = 2, minRecent = 30 } = {}) {
  const z = (a, b) => {
    const se = Math.sqrt(sd(a) ** 2 / a.length + sd(b) ** 2 / b.length);
    return se > 0 ? (mean(b) - mean(a)) / se : null;
  };
  const absOf = (r) => r.map(Math.abs);
  if (trainResiduals.length < 2 || recentResiduals.length < minRecent)
    return {
      status: "insufficient",
      n: { train: trainResiduals.length, recent: recentResiduals.length },
      text: `At least ${minRecent} recent residuals are needed to check for drift.`,
    };
  const zb = z(trainResiduals, recentResiduals);
  const zm = z(absOf(trainResiduals), absOf(recentResiduals));
  const biasFlag = zb != null && Math.abs(zb) > zCrit;
  const maeFlag = zm != null && zm > zCrit;
  return {
    status: biasFlag || maeFlag ? "drift" : "stable",
    n: { train: trainResiduals.length, recent: recentResiduals.length },
    bias: { train: mean(trainResiduals), recent: mean(recentResiduals), z: zb, flag: biasFlag },
    mae: {
      train: mean(absOf(trainResiduals)),
      recent: mean(absOf(recentResiduals)),
      z: zm,
      flag: maeFlag,
    },
    zCrit,
    text:
      biasFlag || maeFlag
        ? "Recent errors differ from the errors the model was validated on. Re-validate before showing further forecasts."
        : "Recent errors look like the errors the model was validated on.",
  };
}

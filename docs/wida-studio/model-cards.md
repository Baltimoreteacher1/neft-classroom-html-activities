# WIDA Data Studio: model cards

Status: 2026-12-01. Registry: `access-teacher/predictive/model-eligibility.js` (`CANDIDATE_MODELS`). Gate numbers come from
`VALIDATION_CONFIG` in `access-practice-lab/src/predict/validate.js` (version 2026-11-05.1): 400 training and 200 held-out
same-era transitions, at least two outcome years, 80% interval coverage between 0.72 and 0.88, calibration error at most
0.06, and at least 3% lower held-out MAE than persistence (every model except persistence). Method: `methodology.md`.
Results: `validation-results.md`.

**Shared limits (apply to every card).**
- **Performance figures are from fabricated cohorts** (900 synthetic students, five years). They show the software works.
  They say nothing about real-world accuracy. Real-world validation is blocked: no authorized real longitudinal data.
- **Never-use cases, for every model:** deciding or recommending services, program placement, or reclassification/exit; labelling a
  child with a risk category; inferring a disability or IEP status; replacing the official ACCESS result or a teacher's
  judgment; any use with levels or scale scores across the 2025-26 scale reset or across cut-score versions; showing a number
  when the studio reports the series as not validated. State exit criteria are shown as comparisons only (`view-exit.js`).
- **Inputs are reported levels of one domain or Overall,** never a composite built by averaging domain levels. ACCESS levels
  are grade-specific; a model that predicts a level change does not know the student changed grade.
- MAE is in proficiency-level units (1.0 to 6.0). Each model is validated per series and era; a pass in one series says
  nothing about another.

Synthetic performance, cohort A (growth depends on the starting level) / cohort B (random walk), held-out students:

## 1. Last observed level (`last-observed`, production id `persistence`)

- **Status:** implemented. Role: baseline.
- **Intended use:** the benchmark every other model must beat; a fallback statement ("same level as last report") when it
  passes the gate.
- **Inputs:** the last reported level in the same era.
- **Eligibility:** the common gate (data thresholds, coverage band, calibration error). It is exempt from the 3% gain test.
- **Synthetic performance:** MAE 0.481 / 0.356; 80% coverage 0.722 / 0.764; calibration error 0.1296 / 0.0210; gate: fails /
  passes. Bias +0.37 on A: it systematically predicts too low when students grow.
- **Limitations:** assumes no change. Wrong by construction wherever the typical student grows.
- **Never use:** as evidence that a student "did not grow".

## 2. Historical mean growth (`historical-mean-growth`)

- **Status:** implemented in the validation lab only (production's level-adjusted growth generalizes it).
- **Intended use:** a second naive baseline: next = last + the training mean change.
- **Inputs:** last level; the training mean change.
- **Eligibility:** common gate plus 3% gain over persistence.
- **Synthetic performance:** MAE 0.357 / 0.356; gain 25.8% / -0.1%; conformal coverage 0.853 / 0.807; lab gate passes / fails.
- **Limitations:** one growth number for everyone, so it ignores that higher-scoring students tend to grow less.
- **Never use:** in the studio; it is a lab benchmark.

## 3. Level-adjusted growth (`level-adjusted-growth`)

- **Status:** implemented. Role: the simplest growth model; it must still beat persistence by 3% like any non-persistence model.
- **Intended use:** a validated one-year-ahead forecast range for a domain or Overall when it passes the gate.
- **Inputs:** last level (OLS of next-year change on starting level, fitted on training students).
- **Eligibility:** common gate plus 3% gain over persistence.
- **Synthetic performance:** MAE 0.349 / 0.360; gain 27.4% (20.2 to 33.7) / -1.1% (-2.4 to 0.0); coverage 0.803 / 0.776;
  calibration error 0.0216 / 0.0216; conformal coverage 0.803 / 0.792; gate: passes / fails.
- **Limitations:** a straight-line relationship between starting level and change; no student-specific trend; the interval
  assumes a normal spread equal for all students.
- **Never use:** for a student whose last level, grade, or gap lies outside the training range (`outOfDistribution`).

## 4. Regularized linear (ridge) (`regularized-linear`, production id `ridge`)

- **Status:** implemented.
- **Intended use:** a challenger that also uses the last change and, when most training rows have it, independent-practice share.
- **Inputs:** last level, last change (with a missing-change flag), optionally practice share; ridge lambda 1 on standardized features.
- **Eligibility:** common gate plus 3% gain over persistence.
- **Synthetic performance:** MAE 0.350 / 0.360; gain 27.3% (20.2 to 33.6) / -1.3% (-2.7 to 0.0); coverage 0.807 / 0.772;
  calibration error 0.0221 / 0.0197; gate: passes / fails.
- **Limitations:** on cohort A it matches the simpler level-adjusted model and adds nothing, so the simpler model is preferred.
- **Never use:** to claim practice time "causes" higher levels; practice share is an input, not a cause.

## 5. Empirical-Bayes partial pooling (`empirical-bayes-partial-pooling`, production id `shrunk-trend`)

- **Status:** implemented (a simple n/(n+2) shrinkage, not a full hierarchical fit).
- **Intended use:** a student's own multi-year trend pulled toward the group's typical change, for students with 3+ reports.
- **Inputs:** the student's earlier levels and last level; the training level-adjusted change.
- **Eligibility:** common gate plus 3% gain; at least one student with three reports (project design rule).
- **Synthetic performance:** MAE 0.382 / 0.345; gain 20.6% (12.0 to 27.9) / 2.9% (-1.7 to 7.7); coverage 0.792 / 0.784;
  calibration error 0.0184 / 0.0212; calibration slope 0.90; gate: passes / fails (2.9% is under 3%, and its interval spans zero).
- **Limitations:** weaker than the level-adjusted model on cohort A because it leans on a noisy personal slope; its
  probabilities are somewhat too extreme.
- **Never use:** as a personal "growth potential" figure.

## 6. Split-conformal intervals (`conformal-intervals`)

- **Status:** implemented as a module (`conformal.js`); not wired into production gating.
- **Intended use:** checking that interval coverage holds on held-out students without assuming normal errors.
- **Inputs:** calibration residuals from students held out of the fit; a point model.
- **Eligibility:** at least 200 calibration rows (`minTest`), at least two outcome years, coverage inside 0.72-0.88 on the
  held-out set. With fewer than 4 rows at 80% the interval is unbounded by design.
- **Synthetic performance:** coverage 0.80 for level-adjusted growth and ridge on A; 0.78 to 0.85 on B; persistence over-covers on A
  (0.896, outside the band). Mean width about 1.14 for fitted models on A.
- **Limitations:** the guarantee needs calibration and test rows to be exchangeable; a different school year can break it.
  It gives one width for everyone.
- **Never use:** to present a range that was not measured on held-out data.

## 7. Longitudinal mixed-effects (`longitudinal-mixed-effects`)

- **Status:** assessed-not-implemented. Run in the Python lab (statsmodels MixedLM) on synthetic data only.
- **Intended use:** modelling each student's own level and slope over time with a random intercept and slope.
- **Inputs:** every earlier report of the student; fitted covariance.
- **Eligibility:** not eligible for production. If built: at least 200 students and 100 students with three reports (project
  design rules) plus the common gate.
- **Synthetic performance:** MAE 0.403 / 0.370; gain 16.3% / -4.0%; conformal coverage 0.776 / 0.795; lab gate passes / fails.
  Worse than level-adjusted growth on both cohorts.
- **Limitations:** assumes linear individual growth; the synthetic process has level-dependent growth, which it misses.
  Convergence can fail on real data.
- **Never use:** in the studio.

## 8. Hierarchical Bayesian (`hierarchical-bayesian`)

- **Status:** assessed-not-implemented. Not added: needs MCMC tooling and a validation dataset with students nested in schools
  that does not exist.
- **Intended use (if ever built):** pool information across students, schools, and grades.
- **Eligibility:** at least 20 schools and 400 students (project design rules) plus the common gate; never eligible today.
- **Synthetic performance:** none.
- **Limitations:** heavy dependencies, slow checks, and hard-to-explain output; `shrunk-trend` is the transparent stand-in.
- **Never use:** in the studio.

## 9. Quantile regression (`quantile-regression`)

- **Status:** assessed-not-implemented. Run in the Python lab (statsmodels QuantReg at 0.1, 0.5, 0.9) on synthetic data only.
- **Intended use:** median forecast with a native 10th to 90th percentile band, no normal assumption.
- **Inputs:** last level, last change, missing-change flag.
- **Eligibility:** not eligible for production. If built: at least 1,000 same-era training transitions (project design rule)
  plus the common gate.
- **Synthetic performance:** MAE 0.348 / 0.356; gain 27.7% / 0.0%; native band coverage 0.803 / 0.780; conformal 0.799 / 0.799;
  lab gate passes / fails. Equal to level-adjusted growth on A.
- **Limitations:** tail quantiles need many rows; no gain over the simpler model here.
- **Never use:** in the studio.

## 10. Gradient boosting (`gradient-boosting`)

- **Status:** assessed-not-implemented (`models.js` registry: not built until 1,000 same-era transitions exist and it beats ridge).
- **Intended use:** none until data justify it.
- **Eligibility:** at least 1,000 same-era training transitions, the common gate, and a held-out MAE below ridge's.
- **Synthetic performance:** none.
- **Limitations:** hard to explain to a teacher or family; easy to overfit at current data sizes.
- **Never use:** in the studio.

# WIDA Data Studio: validation results

Run: 2026-12-01, `tools/wida-validation/run_validation.py` (Python 3.15.2; numpy 2.5.5, scipy 1.18.1, pandas 3.1.2,
statsmodels 0.15.0, scikit-learn 1.9.1). Raw output: `tools/wida-validation/results/validation-results.json` and
`validation-table.md`. Method: `methodology.md`. Model cards: `model-cards.md`.

## What these results can and cannot say

**The only data available are synthetic** (`access-practice-lab/src/predict/synthetic.js`, ids `SYN-...`). The generating
process is written down, so the model that recovers it proves the software works. These results prove software correctness
only. They are not evidence that any model predicts a real student's ACCESS level.

**Real-world forecast validation: blocked: no authorized real longitudinal data.** See Blockers for exactly what would
unblock it.

## Pre-registration

`fixtures/acceptance-criteria.json` was written and frozen on 2026-12-01 at 14:24:18Z (sha256
`76674c3432ed2784...`, recorded in every result file) before any held-out evaluation was run in the lab. It reads the forecast
gate from `VALIDATION_CONFIG` (validation version 2026-11-05.1): 400 training and 200 held-out transitions, 80% interval,
coverage band 0.72 to 0.88, calibration error at most 0.06, at least 3% MAE gain over persistence, test share 0.3. The
parity test asserts that the file still equals `VALIDATION_CONFIG` and that its hash matches the one recorded by the Python
run. Limits of the registration: it was not committed to git by this worker (the lead commits), so until it is, the freeze
rests on the file time and the recorded hash; and the production JavaScript was run on the fixtures after the freeze, not
before. One machinery expectation ("split-conformal 80% intervals reach coverage inside the band") did not say which model;
the evaluator applies it to the selected model of each cohort, and the table below shows every model, including one that
misses.

## Parity: production JavaScript versus independent Python

1,529 leaf values compared, 0 outside tolerance. The Python is a separate implementation from the written specification;
it shares no code with the JavaScript. Tolerances are those frozen in the criteria file. The deviation column is the largest
observed (absolute, or relative where the value exceeds 1).

| section | tolerance class | leaves | max deviation | tolerance | result |
| --- | --- | ---: | ---: | ---: | --- |
| descriptive | exact statistics | 189 | 0 | 1e-9 | pass |
| descriptive | exact counts | 105 | 0 | 0 | pass |
| suppression | exact statistics / counts | 21 / 123 | 0 / 0 | 1e-9 / 0 | pass |
| composition | exact statistics / counts | 21 / 40 | 4.4e-16 / 0 | 1e-9 / 0 | pass |
| comparableChange | exact statistics / counts | 33 / 31 | 7.1e-15 / 0 | 1e-9 / 0 | pass |
| annualized | exact statistics / counts | 51 / 48 | 0 / 0 | 1e-9 / 0 | pass |
| trajectory (OLS and Theil-Sen) | exact statistics / t distribution / counts | 20 / 20 / 26 | 4.4e-16 / 6.4e-15 / 0 | 1e-9 / 1e-8 / 0 | pass |
| growthDistribution | exact statistics / counts | 76 / 49 | 1.1e-16 / 0 | 1e-9 / 0 | pass |
| missingSensitivity | exact statistics / counts | 14 / 8 | 0 / 0 | 1e-9 / 0 | pass |
| regressionToMean | exact statistics / counts | 4 / 8 | 0 / 0 | 1e-9 / 0 | pass |
| tDistribution (quantiles and CDF) | t distribution | 112 | 1.4e-12 | 1e-8 | pass |
| errorMetrics | exact statistics / counts | 8 / 2 | 2.0e-16 / 0 | 1e-9 / 0 | pass |
| conformal (finite-sample quantile, coverage, width) | exact stats / coverage / counts | 14 / 5 / 36 | 2.8e-15 / 0 / 0 | 1e-9 / 1e-12 / 0 | pass |
| drift | exact statistics / counts | 24 / 13 | 1.8e-14 / 0 | 1e-9 / 0 | pass |
| forecast pipeline (split sizes, selected model, gate decisions) | exact counts | 132 | 0 | 0 | pass |
| forecast MAE, RMSE, median AE, bias, residual SD, conformal q | model fit | 64 | 3.7e-15 | 1e-8 | pass |
| forecast interval widths | interval endpoints | 16 | 1.1e-9 | 1e-8 | pass |
| forecast coverage | coverage | 16 | 0 | 1e-12 | pass |
| forecast Brier, calibration error, reliability bins | normal probability | 200 | 6.9e-8 | 2e-6 | pass |

What the largest deviations are: 6.9e-8 on probabilities comes from the JavaScript normal CDF approximation (documented
error below 1.5e-7); 1.1e-9 on interval widths comes from the JavaScript inverse normal (relative error about 1e-9).
Everything else agrees to rounding error. `python-expected.json` reproduces byte for byte on a second run.

The comparator itself is tested: `tools/access-predict-parity.test.mjs` perturbs values, deletes a key, and changes an
array length and confirms each is caught.

## Machinery checks (pre-registered)

| check | result |
| --- | --- |
| Level-dependent cohort: status `validated` with a non-persistence model (selected: level-adjusted-growth) | pass |
| Random-walk cohort: no non-persistence model passes the gate | pass |
| Split isolation, both cohorts: zero students on both sides; every test year after every training year | pass |
| Split-conformal coverage inside 0.72-0.88 for the selected model: 0.803 (level-dependent), 0.849 (random walk) | pass |

## Benchmark against naive models (synthetic data, held-out students in the latest year)

Two fabricated cohorts of 900 students, five school years (2020-21 to 2024-25), 1,923 training and 259 held-out
transitions each. Cohort A follows the default process (growth 0.45 with a pull toward the middle, noise 0.45). Cohort B is a
random walk with no growth and no pull, so no model should beat "next level equals last level". Gain is 1 - MAE / persistence
MAE with a 95% percentile bootstrap interval (2,000 resamples of test students, seed 20261201). "Gate" applies the same
criteria as production: coverage 0.72 to 0.88, calibration error at most 0.06, 3% gain over persistence. Calibration for the
lab-only models uses a normal spread taken from a calibration fold, and their coverage is split-conformal.

**Cohort A: level-dependent growth**

| model | MAE | gain vs persistence | median AE | bias | 80% coverage | calibration error | conformal coverage | gate |
| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | --- |
| persistence | 0.481 | baseline | 0.400 | 0.369 | 0.722 | 0.1296 | 0.896 | no |
| level-adjusted-growth | 0.349 | 27.4% (20.2 to 33.7) | 0.269 | 0.013 | 0.803 | 0.0216 | 0.803 | pass |
| shrunk-trend | 0.382 | 20.6% (12.0 to 27.9) | 0.324 | -0.040 | 0.792 | 0.0184 | 0.807 | pass |
| ridge | 0.350 | 27.3% (20.2 to 33.6) | 0.268 | 0.017 | 0.807 | 0.0221 | 0.803 | pass |
| historical-mean-growth (lab) | 0.357 | 25.8% | 0.263 | -0.078 | n/a | 0.0109 | 0.853 | pass |
| longitudinal-mixed-effects (lab) | 0.403 | 16.3% | 0.325 | -0.106 | n/a | 0.0220 | 0.776 | pass |
| quantile-regression (lab) | 0.348 | 27.7% | 0.270 | -0.011 | 0.803 native band | 0.0151 | 0.799 | pass |

**Cohort B: random walk**

| model | MAE | gain vs persistence | median AE | bias | 80% coverage | calibration error | conformal coverage | gate |
| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | --- |
| persistence | 0.356 | baseline | 0.300 | 0.034 | 0.764 | 0.0210 | 0.849 | pass |
| level-adjusted-growth | 0.360 | -1.1% (-2.4 to 0.0) | 0.319 | 0.023 | 0.776 | 0.0216 | 0.792 | no |
| shrunk-trend | 0.345 | 2.9% (-1.7 to 7.7) | 0.304 | 0.027 | 0.784 | 0.0212 | 0.784 | no |
| ridge | 0.360 | -1.3% (-2.7 to 0.0) | 0.319 | 0.021 | 0.772 | 0.0197 | 0.799 | no |
| historical-mean-growth (lab) | 0.356 | -0.1% | 0.313 | 0.022 | n/a | 0.0187 | 0.807 | no |
| longitudinal-mixed-effects (lab) | 0.370 | -4.0% | 0.304 | 0.009 | n/a | 0.0320 | 0.795 | no |
| quantile-regression (lab) | 0.356 | 0.0% | 0.300 | 0.034 | 0.780 native band | 0.0202 | 0.799 | no |

Reading these tables, on synthetic data only:
- Persistence is too low on a growing cohort (bias +0.37, calibration error 0.13), so it fails the gate there even though it
  is the benchmark. On the random walk it is the best simple model, as designed.
- Where growth depends on the starting level, the level-adjusted model and ridge reach about 27% lower error than persistence
  and shrunk-trend about 21%; the intervals exclude zero. On the random walk no challenger clears 3%. Shrunk-trend's 2.9%
  point gain comes with an interval from -1.7% to 7.7%: a point estimate near a threshold is not evidence of a gain.
- Mixed-effects did worse than the simple level-adjusted model here. That is expected: the generator's growth depends on
  the current level, which the random-intercept-and-slope form does not capture. It is a statement about this generator.
- Calibration recalibration slopes are near 1 for level-adjusted growth (1.06) and ridge (1.05), and below 1 for shrunk-trend
  (0.90 and 0.89), meaning its probabilities are somewhat too extreme.
- Error by starting-level band (a covariate the generator creates, not a demographic group) differs by at most 1.23 to 1.26 x
  for persistence and about 1.1 to 1.2 x for the other models.
- Conformal intervals reach 0.78 to 0.81 coverage for the fitted models; persistence over-covers on cohort A (0.896)
  because its calibration residuals are larger than the test residuals. It is the one case outside 0.72 to 0.88.

## Existing tests

`tools/access-predict.test.mjs`, `forecast-stats.test.mjs`, `predict-then-reveal.test.mjs`,
`learning-labs-predict.test.mjs`, `studio-model-coordinates-reflect-predict.test.mjs`, `access-predictive-ui.test.mjs`
pass unchanged. New: `access-predict-stats.test.mjs` (29 tests) and `access-predict-parity.test.mjs` (8 tests).

## Blockers

1. **No authorized real longitudinal data.** Until there is, the forecast validation result for real-world claims is
   **blocked: no authorized real longitudinal data**. No accuracy, calibration, or fairness statement about real students may
   be made from this document.
2. What would unblock it, for each series (Listening, Speaking, Reading, Writing, Overall) and each scale era separately:
   - **Students and years.** Consecutive-year ACCESS results with a stable de-identified student key, covering at least three
     report years so there are at least two outcome years in one era. The held-out set is a 30% hash-selected share of students
     in the latest outcome year, so about 670 students with consecutive-year results in that year are needed to reach the
     200-transition minimum, plus at least 400 earlier-year training transitions from the other students. In practice this
     means roughly 700 or more students per series and era.
   - **Same-era transitions.** At least 400 training and 200 held-out. Pairs that cross the 2025-26 scale reset do not
     count, and levels from the 2016 and 2026 cut scores are never one series. The post-reset era will have only one outcome
     year until 2026-27 results exist, so it cannot pass the time-based test before then.
   - **Schools.** At least 20 schools (project design rule) and 400 students to consider any school-level pooling or
     hierarchical model; school identifiers are needed to check that a model trained on some schools holds on others.
   - **Subgroup fields.** Any subgroup error comparison on real students (for example home-language group, grade, program)
     needs those fields supplied under authorization. None exist in the fabricated data, and none were invented.
   - **Volume for heavier models.** At least 1,000 same-era training transitions for gradient boosting or quantile regression.
   - **Authorization and handling.** Written district approval, de-identified input, no student identifiers in logs, URLs,
     or telemetry, and results reviewed by the data owner before any number is shown to a teacher.
3. **Reliability figures** for regression to the mean are not held anywhere in the studio; that statistic stays a caveat
   until a documented source is supplied.
4. **Pre-registration commit.** The criteria file should be committed with this work so the freeze has a second witness.

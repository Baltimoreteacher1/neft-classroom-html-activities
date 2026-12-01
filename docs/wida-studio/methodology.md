# WIDA Data Studio: statistical methodology

Status: 2026-12-01. Code: `access-teacher/predictive/stat-core.js`, `stat-growth.js`, `stat-engine.js` (re-exports both),
`model-eligibility.js`; `access-practice-lab/src/predict/conformal.js`, `validate.js`, `models.js`, `stats.js`.
Independent check: `tools/wida-validation/` (Python). Parity and benchmark results: `validation-results.md`.
Model cards: `model-cards.md`.

Every statistic here describes reported scores or tests a model on fabricated data. None of it decides a service,
placement, or reclassification for a child. Nothing infers a disability or IEP status from a language score.

## Ground rules

1. **Scale scores for growth, levels for description.** A proficiency level is an ordered band tied to a grade. Bands are
   not equal steps, so no growth rate, slope, or measurement-error test is computed from levels. Every growth function
   refuses level input and returns the reason (`LEVEL_REFUSAL`). Levels are still described and compared one grade at
   a time elsewhere in the studio (`rules.js`, `levelComparable`).
2. **Same scale only.** Two scale scores are compared only when `scaleVersion` and assessment family match
   (`whyNotComparable(a, b, "scale")` supplies the refusal text). ACCESS 2025-26 scale scores are a new baseline and are
   never compared with earlier scale scores. MODEL and ACCESS are never compared.
3. **Never fabricate an uncertainty.** An interval that needs a reported SEM is `null` when the SEM is not reported. No
   typical, pooled, or default SEM is substituted. Composite scale scores that were calculated rather than reported are
   not used.
4. **Two kinds of range, kept apart by name.**
   - _Measurement-error band_ (`measurementErrorBand95`, `scoreBand`): about an **observed** score or change. It says how
     far the same child's score could move from test noise alone.
   - _Prediction interval_ (`interval80`, conformal interval): about a **future** outcome. It comes only from a model that
     passed the validation gate.
     A band is never presented as a prediction and a prediction interval is never presented as measurement error.
5. **Refuse rather than guess.** Too few points, unknown gap between tests, different scales, missing SEM: the function
   returns `ok: false` or a `null` field plus a plain reason.
6. **No external norms.** Percentiles and differences are relative to the group supplied. No WIDA norm, cut score, or
   research effect size is invented.

## Descriptive analytics (`descriptive`)

Input is one group of entries. Each entry is a finite number, or it is counted as missing for exactly one reason:
`blank` (null, undefined, empty text), `invalid` (non-finite number, other text, anything else), `not-assessed`
(`"not-assessed"` or `{status: "not-assessed"}`). A **zero is a value**: it stays in `n` and is also counted in
`zeroIsAValue` so it is visible that it was not treated as missing. Numeric text such as `"3.5"` is `invalid`; nothing is
coerced silently.

| quantity              | definition                                                                                                                                                                         |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `n`, `denominator`    | usable values; all entries supplied                                                                                                                                                |
| mean, SD              | arithmetic mean; sample SD with divisor n-1 (null when n < 2)                                                                                                                      |
| median, quartiles     | linear interpolation between order statistics (type 7, the numpy default): position (n-1)p                                                                                         |
| IQR                   | Q3 - Q1                                                                                                                                                                            |
| MAD                   | median of absolute deviations from the median (unscaled); `madScaled` = 1.4826 x MAD                                                                                               |
| Tukey fences          | Q1 - 1.5 IQR and Q3 + 1.5 IQR; a value outside is flagged                                                                                                                          |
| robust z              | (x - median) / (1.4826 x MAD); if MAD is 0, IQR / 1.349; if that is 0, every z is 0. Flagged when abs(z) > 3.5                                                                     |
| ceiling / floor share | share of values at or above `scaleMax` / at or below `scaleMin`; null when the bound is not supplied                                                                               |
| histogram             | equal-width bins over the scale bounds (or observed range); half-open except the last, which includes its right edge. Values outside supplied bounds are counted in `outsideRange` |
| `small`               | true when n < 10 (parameter); carries a note not to read a pattern into the group                                                                                                  |

Assumptions and limits: quartiles and the robust z do not assume a bell curve; the mean and SD are shown beside them and
are pulled by extreme values. A flagged outlier is a prompt to look at the record, not a reason to remove it. The 3.5 cut
for robust z and the 1.5 for fences are conventions, not properties of ACCESS scores. A ceiling share needs the real
scale bounds; observed maxima are not substituted.

> **For teachers.** This section counts how many scores are usable and why the others are not. A zero is a real score.
> The median is the middle student; the "middle half" is where the middle 50% of scores sit. A flagged score is one far
> from the rest. It might be a typing error or a student who needs a closer look, so check it before anything else.
> With fewer than 10 scores, describe the group and stop there.

## Small-cell suppression (`smallCellSuppress`, `derivableCells`)

Counts from 1 to k-1 (default k = 10) are hidden. If a total is published, a lone hidden cell equals the total minus the
visible cells, so the smallest visible positive cells are also hidden until at least two are hidden and their combined size
is at least k. If that cannot be reached, the total is hidden as well. Zero cells are shown. `derivableCells` audits a
result: it lists any hidden cell still recoverable by subtraction (always empty after suppression) and whether the hidden
sum is itself below k. A test runs 300 random tables through this audit.

Limits: this protects one table. A reader who can compare two overlapping tables (a class and the same class minus one
student) can still difference them; do not publish overlapping tables for small groups. k = 10 is a project default, not
a legal standard; use the district's rule when it is different.

> **For teachers.** When a group is small, the report hides some numbers so nobody can work out how an individual child
> did. Sometimes a second number is hidden too, because otherwise the first could be found by subtraction.

## Cohort composition (`cohortComposition`)

Students scored in both periods are "stayers". With period means m0 and m1, the stayers' own change
`within = mean1(stayers) - mean0(stayers)`, and `composition = (m1 - m0) - within`. So the identity
`mean change = within + composition` holds exactly. Students scored only in the first period (`left`) and only in the
second (`entered`) are listed with their mean. `meanChangeIsMostlyComposition` is true when abs(composition) > abs(within).
A duplicate student id in one period is refused.

Limits: "entered" means newly scored, which includes a student who was on the roster but unscored before. The split
describes the arithmetic; it does not say why students came and went.

> **For teachers.** A class average can rise because different students are in the class, with nobody learning more. This
> shows how much of the change in the average comes from the same students growing and how much comes from who was
> counted. Only the first part is growth.

## Comparable change and the reliable-change test (`comparableChange`)

For two scale scores on the same scale version, `change = score_later - score_earlier`. Records are ordered by test date
(then school year). When **both** SEMs are reported and positive:

`SE_diff = sqrt(sem_a^2 + sem_b^2)`, `RCI = change / SE_diff`, `measurementErrorBand95 = change +/- 1.96 x SE_diff`.

Verdicts (exact strings): `change is larger than measurement error` when abs(RCI) > 1.96; `cannot be distinguished from
score variation` otherwise; `cannot be tested: SEM not reported` when either SEM is missing or not above zero (then
`seDiff`, the band, and RCI are `null`).

Assumptions: the two measurement errors are independent; each reported SEM applies to that score; 1.96 is the normal
multiplier (about 95%). Limits: "larger than measurement error" does not mean the change matters for instruction, and
"cannot be distinguished" does not mean no growth happened. The test addresses one pair of scores; it does not correct for
looking at many students.

> **For teachers.** Every test score has some wiggle. If a student's gain is bigger than the combined wiggle of the two
> tests, the gain is real. If it is smaller, the scores cannot tell the gain from ordinary test-to-test variation, so
> collect more evidence. If the report gives no wiggle (SEM) figure, nothing is tested.

## Score band (`scoreBand`)

`[scale - 1.96 x sem, scale + 1.96 x sem]` for one observed score, `null` without a reported SEM. It is a measurement-error
band about an observed score, not a forecast.

## Annualized growth (`annualizedGrowth`)

For consecutive comparable pairs (sorted by date) with a known positive gap: `months = days / 30.4375`,
`annualized = change x 12 / months`. A pair is refused (and listed in `refused`) when it is not comparable, a date is
missing, or the dates are the same or out of order. Gaps under 6 months are flagged `short-gap` and over 24 months
`long-gap` (parameters). `summary` uses every usable pair; `summaryInRange` leaves flagged pairs out.

Limits: scaling to a year assumes growth is steady; one test-to-test change over a short gap is mostly noise multiplied
by a large factor. Growth across a summer and growth within a school year are not the same thing and are not separated.

> **For teachers.** This turns each change into "points per year" so students tested at different spacings can be put side
> by side. Very short or very long gaps are marked because the per-year number is shaky there.

## Individual trajectory (`trajectory`)

Needs at least 3 comparable scale scores with valid dates, all on one scale version and assessment family (the largest
such group is used; if the 2025-26 reset splits a student's history, only the larger side is used and the refusal text
says why others were left out). Time x is years since the first test (days / 365.25).

- **OLS** (`method: "ols"`): slope = Sxy / Sxx, intercept at the first date, `seSlope = sqrt(RSS / (n-2) / Sxx)`, 95%
  interval slope +/- t(0.975, n-2) x seSlope, R-squared.
- **Theil-Sen** (`method: "theil-sen"`): median of all pairwise slopes (pairs with different dates); intercept =
  median(y) - slope x median(x); interval from Sen (1968) as implemented in `scipy.stats.theilslopes` (default method),
  including tie corrections, with rounding half to even.

Both intervals describe scatter of the scores around the line. They are not built from the reported SEM and are not
prediction intervals. With 3 or 4 points the interval is very wide; that is the honest answer. The t quantile is computed
in `stat-core.js` (regularized incomplete beta, bisection) and agrees with scipy to about 1e-12.

> **For teachers.** With three or more tests, the studio can draw the straight line that best fits one student's scores and
> say how many points per year it climbs. The range around that number shows how much the scores bounce around the line.
> It does not predict the next score.

## Growth distribution and consistency (`growthDistribution`, `growthConsistency`)

Each student's rate is the mean of their in-range annualized pair rates. The cohort distribution is `descriptive` of
those rates. A student's percentile is a mid-rank within this group: (count below + 0.5 x count equal) / n. `consistency`
is SD, MAD and IQR of the rates: how alike students' growth is, not how large it is. Students with no usable pair are
listed with a reason and excluded.

Limits: the comparison group is whoever was supplied, and the comparison is not adjusted for starting score, grade, or
program. There are no outside norms.

> **For teachers.** This shows where one student's yearly growth sits among the other students in the same group. It is a
> comparison with your group, not with the state or the nation.

## Sensitivity to missing scores (`missingSensitivity`)

Complete-case: only students scored in every period; mean change = last-period mean minus first-period mean.
Available-case: everyone scored in each period; change = mean of last-period scores minus mean of first-period scores.
`difference` = available minus complete. The available-case change also moves when the set of students moves (see
cohort composition). The size of `difference` is the size of the question mark that missing scores put on the result.

> **For teachers.** If students with a missing score are left out, does the story change? This runs it both ways and shows
> the gap between the two answers.

## Regression to the mean (`regressionToMean`)

Quantified only when group-level reliability r (0 to 1) and the population mean are supplied:
`expected shift = (1 - r) x (population mean - observed mean)`. Assumes equal reliability at both times, no true change,
and selection on the first score. Otherwise the result is `quantified: false`, flagged `"not quantified"`, with a
qualitative caveat. The studio holds no reliability figures of its own, so in practice this is a caveat until a source is
supplied.

> **For teachers.** If you pick the students with the lowest scores, many will score a bit higher next time even if nothing
> changed, because part of any score is luck. Subtract that before calling a gain growth.

## Error metrics (`errorMetrics`)

With error e = actual - predicted: MAE = mean abs(e); RMSE = sqrt(mean(e^2)); median absolute error; bias = mean(e)
(positive means the model predicted too low). Interval coverage and width are in `conformal.js` (`evaluateCoverage`):
coverage = share of outcomes inside `[lo, hi]` with a 1e-9 allowance at the ends (as in `validate.js`).

## Forecast validation gate (existing: `validate.js`, `models.js`)

Unchanged by this work; described so the lab's checks are reproducible.

- **Series and era.** Transitions are consecutive school years in one scale era (`pre-2025-reset`, `post-2025-reset`). Pairs
  that cross the reset are dropped and counted.
- **Split.** Student-isolated and time-respecting: the test set is the latest outcome year for a hash-selected 30% of
  students (FNV-1a hash of the student id); training is earlier outcome years for the other students. A model is evaluated
  only on students and a year it did not see.
- **Models.** persistence (next = last); level-adjusted growth (OLS of change on starting level); shrunk trend (own slope
  over 3+ reports shrunk toward the level-adjusted change with weight n/(n+2)); ridge on last level, last change, a
  missing-change flag (and independent-practice share only when present for 80% of rows), lambda 1 on standardized
  features.
- **Interval.** mean +/- z x sigma with z = normal quantile at 0.9 (an 80% interval) clamped to 1.0-6.0. sigma is the
  out-of-fold residual SD over five hash folds of training students.
- **Threshold probability.** P(reported level >= t) = 1 - Phi((t - 0.05 - mean) / sigma) for t in 3.0, 3.5, 4.0, 4.5; Brier
  score per threshold; **calibration error** = size-weighted mean absolute gap between predicted probability and observed
  rate over ten equal-width bins.
- **Gate (`VALIDATION_CONFIG`).** At least 400 training and 200 held-out transitions, at least two outcome years, interval
  coverage between 0.72 and 0.88, calibration error at most 0.06, and every model except persistence must cut held-out MAE by
  at least 3% against persistence. Status is `validated`, `provisional`, or `insufficient-data`. The workspace shows numbers
  only for `validated`.

## Split-conformal intervals (`conformal.js`)

Fit the point model on part of the training students, compute absolute residuals on a held-out calibration part, take the
`k`-th smallest where `k = ceil((n + 1)(1 - alpha))` (a 1e-9 guard stops floating-point noise from raising k). If k > n the
calibration set is too small for that alpha and the quantile is infinite (the interval is the whole reporting range). The
interval is prediction +/- q, clamped to 1.0-6.0. The coverage guarantee holds when calibration and test rows are
exchangeable; a school year unlike the calibration years can break it, which is why coverage is always measured on the
held-out set. It is not wired into production gating.

> **For teachers.** A forecast range is only worth showing if, on students the model had not seen, about 8 in 10 really
> landed inside it. The studio checks that before it shows any number, and shows nothing if the check fails.

## Eligibility, evidence modes, out-of-distribution and drift (`model-eligibility.js`)

- **`eligibility(modelId, dataSummary)`** returns `{eligible, reasons, abstain}`. Gate numbers are read from
  `VALIDATION_CONFIG`. Structural minimums that exist only in the registry (schools, students with three reports,
  transitions for models not built) are labelled "project design rule, not from the research literature" and are to be
  revisited with real data. `abstain` is true when information is missing or the model is not built, and false when the
  model was tested and did not earn a place (a finding: use the baseline).
- **`evidenceMode(student, ctx)`** returns the strongest of exactly four modes the data allow: `descriptive` (what was
  reported), `comparable-growth` (change between comparable reports), `exploratory-scenario` (a labelled what-if the teacher
  asked for), `validated-forecast` (only when `forecast.js` reports status `validated` with numbers). Reasons and blocked
  modes are listed.
- **`outOfDistribution`** compares a student's last level, grade, and gap between tests with the training ranges and
  advises abstaining when any falls outside.
- **`modelDrift`** compares recent-year residuals with the validation residuals using a Welch z for the mean residual and
  for the mean absolute residual; |z| > 2 (bias) or z > 2 (error growth) flags drift when at least 30 recent residuals
  exist. Both numbers are parameters (a convention, not a finding). A flag asks for re-validation.

## Python validation laboratory (`tools/wida-validation/`)

`reference_stats.py` and `reference_models.py` re-implement the statistics above and the validation pipeline from this
specification with numpy, scipy, statsmodels and scikit-learn (ridge). `run_validation.py` compares them with the
production JavaScript leaf by leaf. Tolerances were frozen in `fixtures/acceptance-criteria.json` before any held-out
evaluation: 1e-9 for deterministic statistics, 0 for counts and decisions, 1e-8 for t-distribution and model fits, 2e-6 for
Brier score and calibration error (the JavaScript normal CDF is Abramowitz-Stegun 7.1.26, error below 1.5e-7), 1e-8 for
interval endpoints, 1e-12 for coverage.

Lab-only candidates (never in production): historical mean growth, longitudinal mixed-effects (statsmodels MixedLM, random
intercept and slope by student, a held-out student's random effects estimated from their own earlier reports), quantile
regression (statsmodels QuantReg at 0.1, 0.5, 0.9). Lab-only statistics: calibration slope and intercept (logistic
recalibration of outcome on logit of predicted probability; slope 1 and intercept 0 are perfect), seeded percentile
bootstrap of the MAE gain over persistence (resampling test students, 2,000 resamples), and error by subgroup.

Synthetic data only. Parity shows the JavaScript computes what the specification says. It does not show that any model
predicts real students.

## What was assessed and not added

- **Bayesian hierarchical models (PyMC, ArviZ).** Not added. They need MCMC tooling and heavy dependencies, and there is no
  validation dataset with students nested in schools that could show a hierarchical fit beats the shrunk-trend model.
  `shrunk-trend` (empirical-Bayes-style shrinkage) is the transparent stand-in.
- **Conformal prediction libraries (MAPIE).** Not added. Split-conformal is a dozen lines, written directly in JavaScript
  (`conformal.js`) and in Python (`reference_stats.py`) so a reader can audit it and the two can be compared exactly.
- **DuckDB.** Not added. The data volumes involved (hundreds to a few thousand rows per series) need no analytical
  database, and no larger dataset exists to justify one.
- **Gradient boosting, quantile regression, mixed-effects in production.** Assessed; see `model-cards.md` for why each stays
  out of production.

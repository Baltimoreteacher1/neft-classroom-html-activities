# WIDA Data Studio validation laboratory

An independent Python check on the Data Studio's statistics and forecast models. It re-computes every production
statistic from the written specification (`docs/wida-studio/methodology.md`), compares the result with the production
JavaScript, and benchmarks forecast models against naive baselines under criteria that were written down first.

**All data are fabricated** (`access-practice-lab/src/predict/synthetic.js`). A pass shows the software is correct.
It shows nothing about how well any model predicts real students. See `docs/wida-studio/validation-results.md`.

## Set up (the virtualenv lives outside the repository)

```sh
python3 -m venv ~/.cache/wida-validation/venv
~/.cache/wida-validation/venv/bin/pip install -r tools/wida-validation/requirements.txt
```

Do not create the environment inside this folder: `.gitignore` cannot be edited for it and the repository must not
contain a virtualenv. The scripts set `sys.dont_write_bytecode`, so no `__pycache__` is written here either.

Not installed on purpose: PyMC, ArviZ, MAPIE and DuckDB (see methodology.md, "What was assessed and not added").

## Run

```sh
node tools/wida-validation/make_fixtures.mjs        # only to regenerate fixtures; they are committed
~/.cache/wida-validation/venv/bin/python tools/wida-validation/run_validation.py
node --test tools/access-predict-parity.test.mjs     # works without Python; live step skips without the venv
```

`run_validation.py` exits non-zero if any parity leaf is outside its tolerance or a machinery check fails.
Options: `--skip-lab` (parity only, about 10 s), `--expected PATH`, `--results-dir DIR`.

## Files

| file | purpose |
| --- | --- |
| `fixtures/acceptance-criteria.json` | Pre-registered criteria and parity tolerances, frozen 2026-12-01 before any held-out evaluation. Written once by `make_criteria.mjs`, which refuses to overwrite it. |
| `fixtures/tolerance-map.json` | Which tolerance class applies to which result path. Read by Python and by the Node parity test. |
| `fixtures/cohort-*.json` | Two fabricated cohorts exported from `syntheticCohort` (level-dependent growth; random walk). |
| `fixtures/stat-cases.json` | Fabricated edge cases for every statistic in `stat-engine.js` and `conformal.js`. |
| `fixtures/js-production.json` | What the production JavaScript produced on those inputs (`make_fixtures.mjs`). |
| `fixtures/python-expected.json` | What the independent Python produced (`run_validation.py`); the Node test checks JavaScript against it. |
| `reference_stats.py` | Descriptive, suppression, composition, growth, drift, conformal, calibration, bootstrap, subgroup statistics. |
| `reference_models.py` | Split, persistence, level-adjusted growth, shrunk trend, ridge (scikit-learn), mean growth, mixed-effects and quantile regression (statsmodels). |
| `js_compute.mjs` | Runs the production JavaScript over the fixtures in the shared comparison shape. |
| `results/` | `validation-results.json` and `validation-table.md` from the last run (includes the parity table). |

## Pre-registration and its limit

`acceptance-criteria.json` carries its freeze time and `run_validation.py` refuses to run if the file is dated after
the run. The git commit of that file is the second witness; until it is committed the freeze rests on the file time.

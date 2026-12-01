#!/usr/bin/env python3
"""Run the independent validation laboratory end to end.

1. Check that the acceptance criteria were frozen BEFORE this run (fixtures/acceptance-criteria.json).
2. Re-compute every production statistic and the forecast-validation pipeline in Python from the committed
   fabricated fixtures (fixtures/*.json, written by make_fixtures.mjs).
3. Write fixtures/python-expected.json (what tools/access-predict-parity.test.mjs checks the JavaScript against).
4. Compare Python with the production JavaScript results (fixtures/js-production.json) within the pre-registered
   tolerances and print a parity summary.
5. Run the lab-only analyses (candidate models, bootstrap CIs, calibration slope, subgroup comparison, machinery
   checks) and write results/validation-results.json and results/validation-table.md.

Usage (virtualenv lives outside the repository, see README.md):
    ~/.cache/wida-validation/venv/bin/python tools/wida-validation/run_validation.py

Everything is fabricated. A pass proves the software is correct; it says nothing about real students.
"""

import sys

sys.dont_write_bytecode = True

import argparse
import datetime as dt
import hashlib
import json
import math
import re
import time
from pathlib import Path

import numpy as np
import scipy
import sklearn
import statsmodels

import reference_stats as R
import reference_models as M

HERE = Path(__file__).resolve().parent
FIX = HERE / "fixtures"
ERA = "pre-2025-reset"


def load(name):
    return json.loads((FIX / name).read_text())


# --------------------------------------------------------------------------- python side of the parity comparison


def python_results(cases, cohorts, cfg):
    per = lambda items, fn: {c["id"]: fn(c) for c in items}
    out = {
        "descriptive": per(
            cases["descriptive"], lambda c: R.descriptive(c["values"], c.get("options"))
        ),
        "suppression": per(
            cases["suppression"],
            lambda c: R.suppress(c["counts"], c["k"], c.get("showTotal", True)),
        ),
        "composition": per(
            cases["composition"], lambda c: R.composition(c["prev"], c["curr"])
        ),
        "comparableChange": per(
            cases["comparableChange"], lambda c: R.comparable_change(c["a"], c["b"])
        ),
        "annualized": per(
            cases["annualized"], lambda c: R.annualized(c["points"], c.get("options"))
        ),
        "trajectory": per(
            cases["trajectory"], lambda c: R.trajectory(c["points"], c["method"])
        ),
        "growthDistribution": per(
            cases["growthDistribution"], lambda c: R.growth_distribution(c["students"])
        ),
        "missingSensitivity": per(
            cases["missingSensitivity"],
            lambda c: R.missing_sensitivity(c["periods"], c["rows"]),
        ),
        "regressionToMean": per(
            cases["regressionToMean"], lambda c: R.regression_to_mean(c["input"])
        ),
        "tDistribution": {
            "quantiles": [
                R.num(R.sps.t.ppf(c["p"], c["df"]))
                for c in cases["tDistribution"]["quantiles"]
            ],
            "cdfs": [
                R.num(R.sps.t.cdf(c["t"], c["df"]))
                for c in cases["tDistribution"]["cdfs"]
            ],
        },
        "errorMetrics": per(
            cases["errorMetrics"],
            lambda c: R.error_metrics(c["actual"], c["predicted"]),
        ),
        "conformal": per(
            cases["conformal"],
            lambda c: R.split_conformal(
                c["calActual"],
                c["calPred"],
                c["testActual"],
                c["testPred"],
                c["alpha"],
                tuple(c["bounds"]),
            ),
        ),
        "drift": per(
            cases["drift"], lambda c: R.drift(c["train"], c["recent"], c.get("options"))
        ),
        "forecast": {},
    }
    details = {}
    for key, fx in cohorts.items():
        trans = M.transitions_of(fx["cohort"])
        res, train, test, extras = M.validate_era(trans, ERA, cfg)
        res["conformal"] = M.conformal_for_models(train, test, M.FITTERS)
        out["forecast"][key] = res
        details[key] = {
            "transitions": trans,
            "train": train,
            "test": test,
            "extras": extras,
            "cohort": fx["cohort"],
        }
    return json.loads(json.dumps(out, default=_json_default)), details


def _json_default(o):
    if isinstance(o, (np.integer,)):
        return int(o)
    if isinstance(o, (np.floating,)):
        return None if not math.isfinite(o) else float(o)
    if isinstance(o, np.bool_):
        return bool(o)
    if isinstance(o, np.ndarray):
        return o.tolist()
    raise TypeError(type(o))


def clean(v):
    """Round-trip through JSON so NaN/inf become null exactly as the JavaScript side's output does."""

    def fix(x):
        if isinstance(x, float) and not math.isfinite(x):
            return None
        if isinstance(x, dict):
            return {k: fix(y) for k, y in x.items()}
        if isinstance(x, list):
            return [fix(y) for y in x]
        return x

    return fix(v)


# --------------------------------------------------------------------------- parity comparison


def tolerance_class(path, rules):
    norm = re.sub(r"\[\d+\]", "[]", path)
    for r in rules["rules"]:
        if re.search(r["match"], norm):
            return r["class"]
    return rules["default"]


def compare(js, py, tolerances, rules):
    """Leaf-by-leaf comparison. Returns rows grouped by (section, class)."""
    stats = {}
    failures = []

    def record(path, cls, diff, ok):
        section = path.split(".")[0]
        row = stats.setdefault(
            (section, cls),
            {
                "section": section,
                "class": cls,
                "leaves": 0,
                "maxDeviation": 0.0,
                "tolerance": tolerances[cls]["tolerance"],
                "failures": 0,
            },
        )
        row["leaves"] += 1
        row["maxDeviation"] = max(row["maxDeviation"], diff)
        if not ok:
            row["failures"] += 1
            if len(failures) < 25:
                failures.append(path)

    def walk(a, b, path):
        if isinstance(a, dict) and isinstance(b, dict):
            for k in sorted(set(a) | set(b)):
                if k not in a or k not in b:
                    record(f"{path}.{k}" if path else k, "exactCounts", math.inf, False)
                else:
                    walk(a[k], b[k], f"{path}.{k}" if path else k)
        elif isinstance(a, list) and isinstance(b, list):
            if len(a) != len(b):
                record(path + "[]", "exactCounts", math.inf, False)
                return
            for i, (x, y) in enumerate(zip(a, b)):
                walk(x, y, f"{path}[{i}]")
        else:
            cls = tolerance_class(path, rules)
            numeric = lambda v: isinstance(v, (int, float)) and not isinstance(v, bool)
            if numeric(a) and numeric(b):
                tol = tolerances[cls]["tolerance"]
                diff = abs(a - b) / max(1.0, abs(b))
                record(path, cls, diff, diff <= tol)
            else:
                record(path, "exactCounts", 0.0 if a == b else math.inf, a == b)

    walk(js, py, "")
    rows = sorted(stats.values(), key=lambda r: (r["section"], r["class"]))
    for r in rows:
        r["pass"] = r["failures"] == 0
    return rows, failures


# --------------------------------------------------------------------------- lab-only analyses


def lab_analyses(key, d, py_forecast, cfg):
    trans, train, test, ex = d["transitions"], d["train"], d["test"], d["extras"]
    y = np.array([t["to"] for t in test], float)
    pm = ex["persistence"]["mean"]
    base_mae = py_forecast["models"]["persistence"]["mae"]
    out = {
        "models": {},
        "labCandidates": None,
        "subgroups": {},
        "calibrationRecalibration": {},
    }
    bands = [
        "start < 3.0"
        if t["from"] < 3.0
        else ("start 3.0 to 3.9" if t["from"] < 4.0 else "start 4.0 or more")
        for t in test
    ]
    for pid in M.PRODUCTION_MODELS:
        m = py_forecast["models"][pid]
        mean = ex[pid]["mean"]
        ci = None
        if pid != "persistence":
            ci = R.bootstrap_ci(
                lambda idx: (
                    1
                    - np.mean(np.abs(y[idx] - mean[idx]))
                    / np.mean(np.abs(y[idx] - pm[idx]))
                ),
                len(y),
            )
        out["models"][pid] = {
            "mae": m["mae"],
            "rmse": m["rmse"],
            "medianAE": m["medianAE"],
            "bias": m["bias"],
            "coverage80": m["coverage"],
            "meanWidth80": m["meanWidth"],
            "calibrationError": m["calibrationError"],
            "passesGate": m["passes"],
            "gainOverPersistence": 1 - m["mae"] / base_mae,
            "gainBootstrapCI95": ci,
            "conformalCoverage80": py_forecast["conformal"][pid]["coverage"],
            "conformalMeanWidth80": py_forecast["conformal"][pid]["meanWidth"],
        }
        out["calibrationRecalibration"][pid] = R.calibration_slope_intercept(
            ex[pid]["probs"], ex[pid]["outs"]
        )
        out["subgroups"][pid] = R.subgroup_errors(bands, y, mean)
    t0 = time.time()
    out["labCandidates"] = M.evaluate_candidates(
        d["cohort"], train, test, cfg, base_mae
    )
    out["labCandidateSeconds"] = round(time.time() - t0, 1)
    return out


def machinery_checks(py, cfg):
    lo, hi = cfg["coverageBand"]
    nonbase = [m for m in M.PRODUCTION_MODELS if m != "persistence"]
    checks = []
    ld, rw = py["forecast"]["levelDependent"], py["forecast"]["randomWalk"]
    checks.append(
        (
            "levelDependentGrowthCohort: status validated with a non-persistence model",
            ld["status"] == "validated" and ld["selected"] in nonbase,
        )
    )
    checks.append(
        (
            "randomWalkCohort: no non-persistence model passes the gate",
            not any(rw["models"][m]["passes"] for m in nonbase),
        )
    )
    for k, f in py["forecast"].items():
        iso = f["splitIsolation"]
        checks.append(
            (
                f"splitIsolation ({k}): zero students on both sides, test years after training years",
                iso["overlap"] == 0 and iso["testAfterTraining"],
            )
        )
        sel = f["selected"]
        cov = f["conformal"][sel]["coverage"] if sel else None
        checks.append(
            (
                f"conformal ({k}): selected model {sel} coverage {cov:.3f} inside [{lo}, {hi}]",
                cov is not None and lo <= cov <= hi,
            )
        )
    return [{"check": c, "pass": bool(ok)} for c, ok in checks]


# --------------------------------------------------------------------------- markdown


def fmt(x, p=3):
    return (
        "n/a"
        if x is None
        else (f"{x:.{p}f}" if isinstance(x, (int, float)) else str(x))
    )


def markdown(report):
    L = []
    L.append("# Validation laboratory results (fabricated data only)\n")
    L.append(
        f"Generated {report['generatedAt']} by tools/wida-validation/run_validation.py. Criteria frozen {report['criteria']['frozenAt']} (sha256 {report['criteria']['sha256'][:16]}...).\n"
    )
    L.append(
        "Synthetic data proves the software is correct. It does not show that any model predicts real students.\n"
    )
    L.append("## Parity: production JavaScript vs independent Python\n")
    L.append(
        "| section | tolerance class | leaves compared | max deviation | tolerance | result |\n|---|---|---:|---:|---:|---|"
    )
    for r in report["parity"]["rows"]:
        L.append(
            f"| {r['section']} | {r['class']} | {r['leaves']} | {r['maxDeviation']:.2e} | {r['tolerance']:.0e} | {'pass' if r['pass'] else 'FAIL'} |"
        )
    L.append(
        f"\nTotal leaves compared: {report['parity']['leaves']}; failures: {report['parity']['failures']}.\n"
    )
    for key, a in report["cohorts"].items():
        L.append(f"## Benchmark: {key} cohort (held-out students, latest year)\n")
        L.append(
            "| model | MAE | gain vs persistence (95% bootstrap CI) | median AE | bias | 80% coverage | mean width | calibration error | conformal coverage | gate |\n|---|---:|---|---:|---:|---:|---:|---:|---:|---|"
        )
        for pid, m in a["models"].items():
            ci = m["gainBootstrapCI95"]
            gain = (
                "baseline"
                if pid == "persistence"
                else f"{m['gainOverPersistence'] * 100:.1f}% ({ci['lo'] * 100:.1f}% to {ci['hi'] * 100:.1f}%)"
            )
            L.append(
                f"| {pid} | {fmt(m['mae'])} | {gain} | {fmt(m['medianAE'])} | {fmt(m['bias'])} | {fmt(m['coverage80'])} | {fmt(m['meanWidth80'])} | {fmt(m['calibrationError'], 4)} | {fmt(m['conformalCoverage80'])} | {'pass' if m['passesGate'] else 'no'} |"
            )
        for cid, m in a["labCandidates"].items():
            if m.get("status") != "evaluated":
                L.append(f"| {cid} (lab only) | failed to fit | | | | | | | | |")
                continue
            L.append(
                f"| {cid} (lab only) | {fmt(m['mae'])} | {m['gainOverPersistence'] * 100:.1f}% | {fmt(m['medianAE'])} | {fmt(m['bias'])} | n/a | n/a | {fmt(m['calibrationError'], 4)} | {fmt(m['conformalCoverage'])} | {'pass' if m['passesGate'] else 'no'} |"
            )
        q = a["labCandidates"].get("quantile-regression", {})
        if q.get("status") == "evaluated":
            L.append(
                f"\nQuantile regression native 10th-90th percentile band: coverage {fmt(q['nativeQuantileCoverage'])}, mean width {fmt(q['nativeQuantileMeanWidth'])}.\n"
            )
        L.append(
            "\nCalibration recalibration (logit(outcome) on logit(probability); slope 1 and intercept 0 are perfect):\n"
        )
        L.append("| model | intercept | slope |\n|---|---:|---:|")
        for pid, c in a["calibrationRecalibration"].items():
            L.append(f"| {pid} | {fmt(c.get('intercept'))} | {fmt(c.get('slope'))} |")
        L.append(
            "\nError by starting-level band (a covariate generated by the synthetic process, not a demographic group):\n"
        )
        L.append("| model | band | n | MAE | bias |\n|---|---|---:|---:|---:|")
        for pid, sg in a["subgroups"].items():
            for name, v in sg["groups"].items():
                L.append(
                    f"| {pid} | {name} | {v['n']} | {fmt(v['mae'])} | {fmt(v['bias'])} |"
                )
    L.append("\n## Machinery checks (pre-registered expectations)\n")
    L.append("| check | result |\n|---|---|")
    for c in report["machinery"]:
        L.append(f"| {c['check']} | {'pass' if c['pass'] else 'FAIL'} |")
    return "\n".join(L) + "\n"


# --------------------------------------------------------------------------- main


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument(
        "--expected",
        default=str(FIX / "python-expected.json"),
        help="where to write the Python expected values",
    )
    ap.add_argument(
        "--results-dir",
        default=str(HERE / "results"),
        help="where to write validation-results.json and validation-table.md",
    )
    ap.add_argument(
        "--skip-lab",
        action="store_true",
        help="parity only: skip candidate models and bootstrap (fast)",
    )
    args = ap.parse_args()
    started = dt.datetime.now(dt.timezone.utc)

    crit_path = FIX / "acceptance-criteria.json"
    crit_text = crit_path.read_text()
    crit = json.loads(crit_text)
    frozen = dt.datetime.fromisoformat(crit["frozenAt"].replace("Z", "+00:00"))
    if frozen >= started:
        sys.exit(
            "acceptance-criteria.json is dated after this run; criteria must be frozen first."
        )
    cfg = crit["forecastGate"]["config"]

    cases = load("stat-cases.json")
    cohorts = {
        "levelDependent": load("cohort-level-dependent.json"),
        "randomWalk": load("cohort-random-walk.json"),
    }
    py, details = python_results(cases, cohorts, cfg)
    py = clean(py)

    expected = {
        "meta": {
            "purpose": "Values computed by the independent Python reference. tools/access-predict-parity.test.mjs checks the production JavaScript against these.",
            "criteriaSha256": hashlib.sha256(crit_text.encode()).hexdigest(),
            "python": sys.version.split()[0],
            "numpy": np.__version__,
            "scipy": scipy.__version__,
            "scikit-learn": sklearn.__version__,
            "statsmodels": statsmodels.__version__,
            "synthetic": True,
        },
        "results": py,
    }
    Path(args.expected).write_text(json.dumps(expected, indent=1) + "\n")

    js = load("js-production.json")
    rules = load("tolerance-map.json")
    rows, failures = compare(js, py, crit["parityTolerances"], rules)
    parity = {
        "rows": rows,
        "leaves": sum(r["leaves"] for r in rows),
        "failures": sum(r["failures"] for r in rows),
        "failingPaths": failures,
    }

    cohort_out = {}
    if not args.skip_lab:
        for key, d in details.items():
            cohort_out[key] = lab_analyses(key, d, py["forecast"][key], cfg)
    report = {
        "generatedAt": started.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "synthetic": True,
        "claim": "Software correctness on fabricated data only. No statement about real-world predictive accuracy.",
        "criteria": {
            "sha256": hashlib.sha256(crit_text.encode()).hexdigest(),
            "frozenAt": crit["frozenAt"],
            "preRegisteredOn": crit["preRegisteredOn"],
        },
        "versions": expected["meta"],
        "parity": parity,
        "cohorts": cohort_out,
        "machinery": machinery_checks(py, cfg),
    }
    if not args.skip_lab:
        out_dir = Path(args.results_dir)
        out_dir.mkdir(parents=True, exist_ok=True)
        (out_dir / "validation-results.json").write_text(
            json.dumps(report, indent=1, default=_json_default) + "\n"
        )
        (out_dir / "validation-table.md").write_text(markdown(report))

    print("PARITY SUMMARY (production JavaScript vs independent Python)")
    print(f"{'section':<20}{'class':<20}{'leaves':>8}{'max dev':>12}{'tol':>9}  result")
    for r in rows:
        print(
            f"{r['section']:<20}{r['class']:<20}{r['leaves']:>8}{r['maxDeviation']:>12.2e}{r['tolerance']:>9.0e}  {'pass' if r['pass'] else 'FAIL'}"
        )
    print(f"total leaves {parity['leaves']}, failures {parity['failures']}")
    if failures:
        print("first failing paths:", *failures[:10], sep="\n  ")
    for c in report["machinery"]:
        print(("PASS  " if c["pass"] else "FAIL  ") + c["check"])
    sys.exit(
        1
        if parity["failures"] or not all(c["pass"] for c in report["machinery"])
        else 0
    )


if __name__ == "__main__":
    main()

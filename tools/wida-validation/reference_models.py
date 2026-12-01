"""Independent re-implementation of the forecast-validation pipeline, plus candidate models that exist only here.

Production models re-implemented (parity targets): persistence, level-adjusted growth, shrunk trend, ridge
(scikit-learn). Lab-only baselines and candidates: historical mean growth, longitudinal mixed-effects
(statsmodels MixedLM), quantile regression (statsmodels QuantReg). Every model is scored the same way as
access-practice-lab/src/predict/validate.js: student-isolated, time-respecting split; coverage of an 80% interval;
Brier score and calibration error for threshold probabilities; and the gate in VALIDATION_CONFIG.

Fabricated data only. The numbers it produces prove the machinery works, not that any model predicts real students.
"""

import sys

sys.dont_write_bytecode = True

import math
import warnings

import numpy as np
from scipy import stats as sps
from sklearn.linear_model import Ridge

from reference_stats import (
    calibration_bins,
    conformal_quantile,
    coverage_of,
    error_metrics,
    num,
    split_conformal,
)

LEVEL_MIN, LEVEL_MAX = 1.0, 6.0
FOLDS = 5
SCALE_RESET_YEAR = "2025-26"
PRODUCTION_MODELS = ["persistence", "level-adjusted-growth", "shrunk-trend", "ridge"]


def hash32(text):
    """FNV-1a, 32 bit: how students are assigned to folds and to the test set (no dependence on row order)."""
    h = 2166136261
    for ch in text:
        h = ((h ^ ord(ch)) * 16777619) & 0xFFFFFFFF
    return h


def era_of(year):
    return "post-2025-reset" if year >= SCALE_RESET_YEAR else "pre-2025-reset"


def next_year(y):
    a = int(y[:4]) + 1
    return f"{a}-{(a + 1) % 100:02d}"


def transitions_from_series(student, domain, series, formative_by_year):
    """Consecutive-school-year pairs. `history` is every level before the starting point."""
    out = []
    for i in range(len(series) - 1):
        if next_year(series[i]["year"]) != series[i + 1]["year"]:
            continue
        out.append(
            {
                "student": student,
                "domain": domain,
                "from_year": series[i]["year"],
                "from": series[i]["level"],
                "to_year": series[i + 1]["year"],
                "to": series[i + 1]["level"],
                "history": [p["level"] for p in series[:i]],
                "formative": formative_by_year.get(series[i + 1]["year"]),
            }
        )
    return out


def transitions_of(cohort):
    return [
        t
        for s in cohort
        for t in transitions_from_series(
            s["student"], s["domain"], s["series"], s.get("formativeByYear") or {}
        )
    ]


def delta(t):
    return t["to"] - t["from"]


def prev_change(t):
    return t["from"] - t["history"][-1] if t["history"] else None


# --------------------------------------------------------------------------- split


def split_transitions(rows, era, test_share=0.3):
    rows = [t for t in rows if era_of(t["to_year"]) == era]
    years = sorted({t["to_year"] for t in rows})
    is_test = lambda t: (hash32(t["student"]) % 1000) / 1000 < test_share
    if len(years) >= 2:
        latest = years[-1]
        test = [t for t in rows if t["to_year"] == latest and is_test(t)]
        test_students = {t["student"] for t in test}
        train = [
            t
            for t in rows
            if t["to_year"] < latest and t["student"] not in test_students
        ]
        return train, test, True, years, latest
    return (
        [t for t in rows if not is_test(t)],
        [t for t in rows if is_test(t)],
        False,
        years,
        (years[0] if years else None),
    )


def isolation_check(train, test):
    train_students = {t["student"] for t in train}
    overlap = sum(1 for t in test if t["student"] in train_students)
    # the training set is built from transitions, so compare the rows used on each side
    return {
        "overlap": overlap,
        "testAfterTraining": min(t["to_year"] for t in test)
        > max(t["to_year"] for t in train),
    }


# --------------------------------------------------------------------------- fitters: each returns f(transition) -> prediction


def _line(x, y):
    x, y = np.asarray(x, float), np.asarray(y, float)
    sxx = float(np.sum((x - x.mean()) ** 2))
    slope = float(np.sum((x - x.mean()) * (y - y.mean())) / sxx) if sxx else 0.0
    return float(y.mean() - slope * x.mean()), slope


def fit_persistence(train):
    return lambda t: t["from"]


def fit_mean_growth(train):
    g = float(np.mean([delta(t) for t in train]))
    return lambda t: t["from"] + g


def fit_level_adjusted(train):
    a, b = _line([t["from"] for t in train], [delta(t) for t in train])
    return lambda t: t["from"] + a + b * t["from"]


def fit_shrunk_trend(train, k=2):
    a, b = _line([t["from"] for t in train], [delta(t) for t in train])

    def predict(t):
        pop = a + b * t["from"]
        pts = t["history"] + [t["from"]]
        if len(pts) < 3:
            return t["from"] + pop
        slope = _line(range(len(pts)), pts)[1]
        w = len(pts) / (len(pts) + k)
        return t["from"] + (1 - w) * pop + w * slope

    return predict


def fit_ridge(train, lam=1.0):
    use_form = sum(1 for t in train if t["formative"] is not None) / len(train) >= 0.8

    def row(t):
        pc = prev_change(t)
        base = [t["from"], 0.0 if pc is None else pc, 1.0 if pc is None else 0.0]
        return base + (
            [t["formative"] if t["formative"] is not None else 0.0] if use_form else []
        )

    X = np.array([row(t) for t in train], float)
    y = np.array([delta(t) for t in train], float)
    mu = X.mean(axis=0)
    sd = X.std(axis=0, ddof=1)
    sd = np.where((sd == 0) | ~np.isfinite(sd), 1.0, sd)
    model = Ridge(alpha=lam, fit_intercept=True).fit((X - mu) / sd, y)
    return lambda t: (
        t["from"]
        + float(model.predict(((np.array(row(t), float) - mu) / sd).reshape(1, -1))[0])
    )


FITTERS = {
    "persistence": fit_persistence,
    "level-adjusted-growth": fit_level_adjusted,
    "shrunk-trend": fit_shrunk_trend,
    "ridge": fit_ridge,
}
LAB_BASELINES = {"historical-mean-growth": fit_mean_growth}


def folds_of(rows):
    parts = [[] for _ in range(FOLDS)]
    for t in rows:
        parts[hash32(t["student"]) % FOLDS].append(t)
    return parts


def cross_residual_sd(fitter, rows):
    """Out-of-fold residual SD with students grouped by hash fold: interval width reflects error on unseen students."""
    parts = folds_of(rows)
    res = []
    for i in range(FOLDS):
        train = [t for j, p in enumerate(parts) if j != i for t in p]
        if len(train) < 20 or not parts[i]:
            continue
        f = fitter(train)
        res.extend(t["to"] - f(t) for t in parts[i])
    return float(np.std(res, ddof=1))


def clamp(x):
    return min(LEVEL_MAX, max(LEVEL_MIN, x))


def fit_model(fitter, train):
    f = fitter(train)
    sigma = cross_residual_sd(fitter, train)
    return {"sigma": sigma, "predict": lambda t: clamp(f(t)), "n": len(train)}


# --------------------------------------------------------------------------- scoring


def score(model_predict, sigma, test, cfg):
    mean = np.array([model_predict(t) for t in test])
    y = np.array([t["to"] for t in test], float)
    z = sps.norm.ppf(0.5 + cfg["intervalLevel"] / 2)
    lo, hi = (
        np.maximum(LEVEL_MIN, mean - z * sigma),
        np.minimum(LEVEL_MAX, mean + z * sigma),
    )
    cov = coverage_of(y, lo, hi)
    brier, probs, outs = {}, [], []
    thresholds = cfg["thresholds"]
    for thr in thresholds:
        p = 1 - sps.norm.cdf((thr - 0.05 - mean) / sigma)
        o = (y >= thr).astype(float)
        brier[f"{thr:g}"] = float(np.mean((p - o) ** 2))
    # pooled in the order the production code pools them: each test row, then each threshold
    for i in range(len(test)):
        for thr in thresholds:
            probs.append(1 - sps.norm.cdf((thr - 0.05 - mean[i]) / sigma))
            outs.append(1.0 if y[i] >= thr else 0.0)
    rows, ece = calibration_bins(probs, outs)
    em = error_metrics(y, mean)
    return (
        {
            "n": len(test),
            "mae": em["mae"],
            "rmse": em["rmse"],
            "bias": em["bias"],
            "medianAE": em["medianAE"],
            "coverage": cov["coverage"],
            "meanWidth": cov["meanWidth"],
            "medianWidth": cov["medianWidth"],
            "brier": brier,
            "calibrationError": ece,
            "calibrationRows": rows,
            "residualSd": sigma,
        },
        mean,
        np.array(probs),
        np.array(outs),
    )


def gate(models, cfg, ids):
    """The forecast gate from VALIDATION_CONFIG: coverage band, calibration error, and (non-baselines) gain over persistence."""
    base = models["persistence"]["mae"]
    lo, hi = cfg["coverageBand"]
    out = {}
    for i in ids:
        m = models[i]
        ok = (
            lo <= m["coverage"] <= hi
            and m["calibrationError"] <= cfg["maxCalibrationError"]
        )
        out[i] = bool(
            ok
            and (
                i == "persistence"
                or m["mae"] <= base * (1 - cfg["minGainOverBaseline"])
            )
        )
    return out


def validate_era(transitions, era, cfg):
    usable = [t for t in transitions if era_of(t["from_year"]) == era_of(t["to_year"])]
    train, test, temporal, years, test_year = split_transitions(
        usable, era, cfg["testShare"]
    )
    models, extras = {}, {}
    for pid in PRODUCTION_MODELS:
        fm = fit_model(FITTERS[pid], train)
        models[pid], mean, probs, outs = score(fm["predict"], fm["sigma"], test, cfg)
        extras[pid] = {"mean": mean, "probs": probs, "outs": outs, "fit": fm}
    passes = gate(models, cfg, PRODUCTION_MODELS)
    for pid in PRODUCTION_MODELS:
        models[pid]["passes"] = passes[pid]
    reasons = []
    if len(train) < cfg["minTrain"] or len(test) < cfg["minTest"] or not temporal:
        reasons.append("data-thresholds")
    candidates = sorted(
        (i for i in PRODUCTION_MODELS if passes[i]), key=lambda i: models[i]["mae"]
    )
    selected = candidates[0] if candidates else None
    if not selected:
        reasons.append("no-model-passed")
    status = (
        "validated"
        if not reasons
        else ("provisional" if selected else "insufficient-data")
    )
    return (
        {
            "status": status,
            "selected": selected,
            "nTrain": len(train),
            "nTest": len(test),
            "trainStudents": len({t["student"] for t in train}),
            "testStudents": len({t["student"] for t in test}),
            "temporal": temporal,
            "outcomeYears": years,
            "excludedCrossReset": len(transitions) - len(usable),
            "splitIsolation": isolation_check(train, test),
            "models": models,
        },
        train,
        test,
        extras,
    )


def conformal_for_models(train, test, fitters, alpha=0.2):
    """Calibrate on a student-held-out fifth of training, fit on the rest, test on the held-out students."""
    fit_set = [t for t in train if hash32(t["student"]) % FOLDS != 0]
    cal_set = [t for t in train if hash32(t["student"]) % FOLDS == 0]
    out = {}
    actual = [t["to"] for t in test]
    for mid, fitter in fitters.items():
        f = fit_model(fitter, fit_set)["predict"]
        r = split_conformal(
            [t["to"] for t in cal_set],
            [f(t) for t in cal_set],
            actual,
            [f(t) for t in test],
            alpha,
            (LEVEL_MIN, LEVEL_MAX),
        )
        out[mid] = {
            k: r[k] for k in ["q", "nCal", "coverage", "meanWidth", "medianWidth"]
        }
    return out


# --------------------------------------------------------------------------- candidates that exist only in the lab


def _observations(cohort, train_students, last_year):
    rows = []
    for s in cohort:
        if s["student"] in train_students:
            rows += [
                (s["student"], int(p["year"][:4]), p["level"])
                for p in s["series"]
                if p["year"] <= last_year
            ]
    return rows


def fit_mixed_effects(cohort_by_student):
    """Returns fit(train_rows) -> predictor. Level = intercept + slope x year with a random intercept and slope per
    student (statsmodels MixedLM). A held-out student's own random effects are estimated from their earlier reports
    (best linear unbiased prediction) using the fitted covariance, so no future information is used."""
    import pandas as pd
    import statsmodels.formula.api as smf

    def fit(train):
        students = {t["student"] for t in train}
        last_year = max(t["to_year"] for t in train)
        obs = [
            o
            for s in students
            for o in [
                (s, int(p["year"][:4]), p["level"])
                for p in cohort_by_student[s]["series"]
                if p["year"] <= last_year
            ]
        ]
        df = pd.DataFrame(obs, columns=["student", "year", "level"])
        df["t"] = df["year"] - df["year"].min()
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            res = None
            for re_formula in ("~t", None):
                try:
                    md = smf.mixedlm(
                        "level ~ t", df, groups=df["student"], re_formula=re_formula
                    )
                    res = md.fit(method=["lbfgs"], reml=True)
                    break
                except Exception:  # singular covariance or non-convergence: fall back to a random intercept
                    continue
        if res is None:
            raise RuntimeError("MixedLM did not fit")
        beta = np.asarray(res.fe_params, float)
        G = np.atleast_2d(np.asarray(res.cov_re, float))
        s2 = float(res.scale)
        y0 = int(df["year"].min())
        has_slope = G.shape[0] == 2

        def predict(t):
            hist = cohort_by_student[t["student"]]["series"]
            pts = [
                (int(p["year"][:4]) - y0, p["level"])
                for p in hist
                if p["year"] <= t["from_year"]
            ]
            tt = np.array([a for a, _ in pts], float)
            y = np.array([b for _, b in pts], float)
            X = np.column_stack([np.ones_like(tt), tt])
            Z = X if has_slope else X[:, :1]
            V = Z @ G @ Z.T + s2 * np.eye(len(tt))
            b = G @ Z.T @ np.linalg.solve(V, y - X @ beta)
            t_next = int(t["to_year"][:4]) - y0
            z_next = np.array([1.0, t_next]) if has_slope else np.array([1.0])
            return float(np.array([1.0, t_next]) @ beta + z_next @ b)

        return predict

    return fit


def fit_quantile(train, quantiles=(0.1, 0.5, 0.9)):
    """Quantile regression of next-year change on last level and last change (statsmodels QuantReg)."""
    import statsmodels.api as sm

    def row(t):
        pc = prev_change(t)
        return [1.0, t["from"], 0.0 if pc is None else pc, 1.0 if pc is None else 0.0]

    X = np.array([row(t) for t in train], float)
    y = np.array([delta(t) for t in train], float)
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        fits = {q: sm.QuantReg(y, X).fit(q=q, max_iter=5000) for q in quantiles}
    b = {q: np.asarray(f.params, float) for q, f in fits.items()}

    def predict(t):
        return t["from"] + float(np.array(row(t)) @ b[0.5])

    def band(t):
        r = np.array(row(t))
        return (t["from"] + float(r @ b[0.1]), t["from"] + float(r @ b[0.9]))

    predict.band = band
    return predict


def evaluate_candidates(cohort, train, test, cfg, baseline_mae):
    """Score the lab-only models on the same held-out transitions and apply the same gate. Candidate intervals are
    split-conformal (calibration fifth of training students) so the gate's coverage check is meaningful."""
    by_student = {s["student"]: s for s in cohort}
    fit_set = [t for t in train if hash32(t["student"]) % FOLDS != 0]
    cal_set = [t for t in train if hash32(t["student"]) % FOLDS == 0]
    out = {}
    builders = {
        "historical-mean-growth": lambda rows: fit_mean_growth(rows),
        "longitudinal-mixed-effects": fit_mixed_effects(by_student),
        "quantile-regression": fit_quantile,
    }
    y = np.array([t["to"] for t in test], float)
    for mid, build in builders.items():
        try:
            full = build(train)
            part = build(fit_set)
        except Exception as e:
            out[mid] = {"status": "failed-to-fit", "error": f"{type(e).__name__}: {e}"}
            continue
        point = lambda f, rows: np.array([clamp(f(t)) for t in rows])
        mean = point(full, test)
        cal_res = np.array([t["to"] for t in cal_set]) - point(part, cal_set)
        sigma = float(np.std(cal_res, ddof=1))
        conf = split_conformal(
            [t["to"] for t in cal_set],
            point(part, cal_set),
            y,
            point(part, test),
            0.2,
            (LEVEL_MIN, LEVEL_MAX),
        )
        sc, _, _, _ = score(lambda t, f=full: clamp(f(t)), sigma, test, cfg)
        entry = {
            "status": "evaluated",
            "mae": sc["mae"],
            "rmse": sc["rmse"],
            "medianAE": sc["medianAE"],
            "bias": sc["bias"],
            "gainOverPersistence": 1 - sc["mae"] / baseline_mae,
            "conformalCoverage": conf["coverage"],
            "conformalMeanWidth": conf["meanWidth"],
            "calibrationError": sc["calibrationError"],
            "sigmaFromCalibrationFold": sigma,
        }
        if mid == "quantile-regression":
            bands = np.array([full.band(t) for t in test])
            cov = coverage_of(
                y,
                np.maximum(LEVEL_MIN, bands[:, 0]),
                np.minimum(LEVEL_MAX, bands[:, 1]),
            )
            entry["nativeQuantileCoverage"] = cov["coverage"]
            entry["nativeQuantileMeanWidth"] = cov["meanWidth"]
        lo, hi = cfg["coverageBand"]
        entry["passesGate"] = bool(
            lo <= conf["coverage"] <= hi
            and sc["calibrationError"] <= cfg["maxCalibrationError"]
            and sc["mae"] <= baseline_mae * (1 - cfg["minGainOverBaseline"])
        )
        out[mid] = entry
    return out

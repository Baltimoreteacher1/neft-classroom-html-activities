"""Independent reference implementations of every statistic the production JavaScript computes.

Nothing here imports or transliterates the JavaScript: each function is written from the written specification
in docs/wida-studio/methodology.md using numpy, scipy and statsmodels, so a shared bug is unlikely. Inputs and
outputs are plain JSON-compatible values; non-finite numbers are returned as None.

Fabricated data only. Passing proves software correctness, not predictive accuracy on real students.
"""

import sys

sys.dont_write_bytecode = True

import math
import datetime as dt

import numpy as np
from scipy import stats as sps

MONTH_DAYS = 365.25 / 12
Z95 = 1.96  # the studio's stated multiplier for "about 95%" measurement-error bands


def num(x):
    """JSON-safe float: None for NaN/inf, plain float otherwise."""
    if x is None:
        return None
    x = float(x)
    return x if math.isfinite(x) else None


def is_number(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v)


# --------------------------------------------------------------------------- descriptive


def missing_reason(v):
    """blank | invalid | not-assessed | None (usable). A zero is a value."""
    if v is None:
        return "blank"
    if isinstance(v, str):
        if v.strip() == "":
            return "blank"
        return "not-assessed" if v == "not-assessed" else "invalid"
    if isinstance(v, dict):
        return "not-assessed" if v.get("status") == "not-assessed" else "invalid"
    return None if is_number(v) else "invalid"


def histogram(xs, lo, hi, bins=5, edges=None):
    if edges is None:
        a, b = (lo - 0.5, hi + 0.5) if lo == hi else (lo, hi)
        edges = np.linspace(a, b, bins + 1)
    edges = np.asarray(edges, dtype=float)
    inside = [x for x in xs if edges[0] <= x <= edges[-1]]
    counts, _ = np.histogram(inside, bins=edges)
    return {
        "counts": [int(c) for c in counts],
        "edges": [num(e) for e in edges],
        "outsideRange": len(xs) - len(inside),
    }


def descriptive(values, options=None):
    o = {
        "small": 10,
        "scaleMin": None,
        "scaleMax": None,
        "bins": 5,
        "edges": None,
        "fenceK": 1.5,
        "robustCut": 3.5,
    }
    o.update(options or {})
    missing = {"blank": 0, "invalid": 0, "notAssessed": 0}
    xs, at = [], []
    for i, v in enumerate(values):
        why = missing_reason(v)
        if why is None:
            xs.append(float(v))
            at.append(i)
        elif why == "not-assessed":
            missing["notAssessed"] += 1
        else:
            missing[why] += 1
    missing["total"] = missing["blank"] + missing["invalid"] + missing["notAssessed"]
    n = len(xs)
    base = {
        "n": n,
        "denominator": len(values),
        "missing": missing,
        "zeroIsAValue": sum(1 for x in xs if x == 0),
        "small": n < o["small"],
    }
    keys = [
        "mean",
        "median",
        "sd",
        "mad",
        "madScaled",
        "q1",
        "q3",
        "iqr",
        "min",
        "max",
        "ceilingShare",
        "floorShare",
    ]
    if n == 0:
        return {
            **base,
            **{k: None for k in keys},
            "fences": None,
            "tukeyOutliers": [],
            "robustOutliers": [],
            "histogram": None,
        }
    a = np.array(xs)
    med = float(np.median(a))
    mad = float(np.median(np.abs(a - med)))
    q1, q3 = (float(v) for v in np.percentile(a, [25, 75], method="linear"))
    iqr = q3 - q1
    lower, upper = q1 - o["fenceK"] * iqr, q3 + o["fenceK"] * iqr
    # robust z: 1.4826 x MAD; fall back to IQR / 1.349 when MAD is zero; zero when there is no spread at all
    scale = 1.4826 * mad
    if not scale:
        scale = iqr / 1.349
    z = (a - med) / scale if scale else np.zeros(n)
    lo = o["scaleMin"] if o["scaleMin"] is not None else float(a.min())
    hi = o["scaleMax"] if o["scaleMax"] is not None else float(a.max())
    return {
        **base,
        "mean": num(a.mean()),
        "median": med,
        "sd": num(a.std(ddof=1)) if n > 1 else None,
        "mad": mad,
        "madScaled": 1.4826 * mad,
        "q1": q1,
        "q3": q3,
        "iqr": iqr,
        "min": float(a.min()),
        "max": float(a.max()),
        "fences": {"lower": lower, "upper": upper},
        "tukeyOutliers": [at[j] for j in range(n) if a[j] < lower or a[j] > upper],
        "robustOutliers": [at[j] for j in range(n) if abs(z[j]) > o["robustCut"]],
        "ceilingShare": None
        if o["scaleMax"] is None
        else float(np.mean(a >= o["scaleMax"])),
        "floorShare": None
        if o["scaleMin"] is None
        else float(np.mean(a <= o["scaleMin"])),
        "histogram": histogram(xs, lo, hi, o["bins"], o["edges"]),
    }


def error_metrics(actual, predicted):
    e = np.asarray(actual, float) - np.asarray(predicted, float)
    return {
        "n": len(e),
        "mae": num(np.mean(np.abs(e))),
        "rmse": num(np.sqrt(np.mean(e**2))),
        "medianAE": num(np.median(np.abs(e))),
        "bias": num(np.mean(e)),
    }


# --------------------------------------------------------------------------- small-cell suppression


def suppress(counts, k=10, show_total=True):
    """Hide 1..k-1. With a published total, keep hiding the smallest visible positive cell until at least two cells
    are hidden and their sum is at least k; if impossible, hide the total as well."""
    cells = [
        {
            "key": key,
            "count": c,
            "suppressed": 0 < c < k,
            "reason": "primary" if 0 < c < k else None,
        }
        for key, c in counts.items()
    ]
    total_hidden = False
    if show_total and any(c["suppressed"] for c in cells):
        while True:
            hid = [c for c in cells if c["suppressed"]]
            if len(hid) >= 2 and sum(c["count"] for c in hid) >= k:
                break
            visible = [c for c in cells if not c["suppressed"] and c["count"] > 0]
            if not visible:
                total_hidden = True
                break
            nxt = min(
                visible, key=lambda c: c["count"]
            )  # min() keeps the first of equal counts
            nxt["suppressed"], nxt["reason"] = True, "complementary"
    total = sum(c["count"] for c in cells)
    out_cells = [
        {
            "key": c["key"],
            "count": None if c["suppressed"] else c["count"],
            "suppressed": c["suppressed"],
            "reason": c["reason"],
        }
        for c in cells
    ]
    result = {
        "cells": out_cells,
        "total": total if show_total and not total_hidden else None,
        "totalSuppressed": bool(show_total and total_hidden),
    }
    result["derivable"] = derivable(result, k)
    return result


def derivable(result, k):
    hidden = [c for c in result["cells"] if c["suppressed"]]
    if result["total"] is None or not hidden:
        return {"exact": [], "hiddenSum": None, "hiddenSumBelowK": False}
    shown = sum(c["count"] for c in result["cells"] if not c["suppressed"])
    hidden_sum = result["total"] - shown
    return {
        "exact": [hidden[0]["key"]] if len(hidden) == 1 else [],
        "hiddenSum": hidden_sum,
        "hiddenSumBelowK": hidden_sum < k,
    }


# --------------------------------------------------------------------------- cohort composition


def composition(prev, curr):
    ids = lambda lst: [s["id"] for s in lst]
    if len(set(ids(prev))) != len(prev) or len(set(ids(curr))) != len(curr):
        return {"ok": False}
    a = {s["id"]: s["value"] for s in prev if is_number(s["value"])}
    b = {s["id"]: s["value"] for s in curr if is_number(s["value"])}
    if not a or not b:
        return {"ok": False}
    stay = [i for i in a if i in b]
    left = [i for i in a if i not in b]
    entered = [i for i in b if i not in a]
    mean_of = lambda idx, src: float(np.mean([src[i] for i in idx])) if idx else None
    prev_mean, curr_mean = (
        float(np.mean(list(a.values()))),
        float(np.mean(list(b.values()))),
    )
    change = curr_mean - prev_mean
    within = mean_of(stay, b) - mean_of(stay, a) if stay else None
    comp = None if within is None else change - within
    return {
        "ok": True,
        "prevN": len(a),
        "prevMean": prev_mean,
        "currN": len(b),
        "currMean": curr_mean,
        "stayersN": len(stay),
        "stayersPrevMean": mean_of(stay, a),
        "stayersCurrMean": mean_of(stay, b),
        "leftIds": left,
        "leftMean": mean_of(left, a),
        "enteredIds": entered,
        "enteredMean": mean_of(entered, b),
        "meanChange": change,
        "within": within,
        "composition": comp,
        "mostlyComposition": bool(within is not None and abs(comp) > abs(within)),
    }


# --------------------------------------------------------------------------- growth


def family_of(assessment_type):
    if assessment_type.startswith("MODEL") or assessment_type == "KINDERGARTEN_MODEL":
        return "MODEL"
    return "K" if assessment_type == "KINDERGARTEN_ACCESS" else "ACCESS"


def parse_date(d):
    try:
        if not isinstance(d, str) or len(d) != 10:
            return None
        return dt.date.fromisoformat(d)
    except ValueError:
        return None


def months_between(a, b):
    x, y = parse_date(a), parse_date(b)
    return None if x is None or y is None else (y - x).days / MONTH_DAYS


def time_key(p):
    return p.get("administrationDate") or p.get("academicYear") or ""


def usable(p):
    return p is not None and is_number(p.get("scale"))


def comparable_change(a, b):
    if not usable(a) or not usable(b):
        return {"ok": False}
    reordered = time_key(a) > time_key(b)
    frm, to = (b, a) if reordered else (a, b)
    if (
        family_of(frm["assessmentType"]) != family_of(to["assessmentType"])
        or frm["scaleVersion"] != to["scaleVersion"]
    ):
        return {"ok": False}
    change = to["scale"] - frm["scale"]
    both = all(is_number(p.get("sem")) and p["sem"] > 0 for p in (frm, to))
    se = math.hypot(frm["sem"], to["sem"]) if both else None
    rci = change / se if se else None
    code = (
        "sem-not-reported"
        if rci is None
        else (
            "beyond-measurement-error" if abs(rci) > Z95 else "within-measurement-error"
        )
    )
    return {
        "ok": True,
        "change": change,
        "months": months_between(
            frm.get("administrationDate"), to.get("administrationDate")
        ),
        "seDiff": se,
        "band": [change - Z95 * se, change + Z95 * se] if se else None,
        "rci": rci,
        "verdictCode": code,
        "reordered": reordered,
    }


def spread(xs):
    a = np.asarray(xs, float)
    return {
        "n": len(xs),
        "mean": num(a.mean()) if len(xs) else None,
        "median": num(np.median(a)) if len(xs) else None,
        "sd": num(a.std(ddof=1)) if len(xs) > 1 else None,
    }


def annualized(points, options=None):
    o = {"minMonths": 6, "maxMonths": 24}
    o.update(options or {})
    pts = sorted(points, key=time_key)  # stable
    pairs, refused = [], 0
    for prev, cur in zip(pts, pts[1:]):
        c = comparable_change(prev, cur)
        if not c["ok"] or c["months"] is None or c["months"] <= 0:
            refused += 1
            continue
        flag = (
            "short-gap"
            if c["months"] < o["minMonths"]
            else ("long-gap" if c["months"] > o["maxMonths"] else None)
        )
        pairs.append(
            {
                "change": c["change"],
                "months": c["months"],
                "annualized": c["change"] * 12 / c["months"],
                "flag": flag,
            }
        )
    in_range = [p["annualized"] for p in pairs if not p["flag"]]
    return {
        "ok": len(pairs) > 0,
        "pairs": pairs,
        "refused": refused,
        "summary": spread([p["annualized"] for p in pairs]),
        "summaryInRange": spread(in_range),
        "flagged": sum(1 for p in pairs if p["flag"]),
    }


def trajectory(points, method="ols"):
    withscale = [p for p in points if usable(p)]
    dated = [
        p for p in withscale if parse_date(p.get("administrationDate")) is not None
    ]
    groups = {}
    for p in dated:
        groups.setdefault(
            (family_of(p["assessmentType"]), p["scaleVersion"]), []
        ).append(p)
    best = []
    for g in groups.values():
        if (len(g), time_key(g[-1])) > (len(best), time_key(best[-1]) if best else ""):
            best = g
    if len(best) < 3:
        return {"ok": False}
    best = sorted(best, key=time_key)
    t0 = parse_date(best[0]["administrationDate"])
    x = np.array(
        [(parse_date(p["administrationDate"]) - t0).days / 365.25 for p in best]
    )
    y = np.array([p["scale"] for p in best], float)
    n = len(x)
    if len(set(x.tolist())) < 2:
        return {"ok": False}
    if method == "theil-sen":
        slope, intercept, lo, hi = sps.theilslopes(y, x, alpha=0.95)
        return {
            "ok": True,
            "n": n,
            "slopePerYear": num(slope),
            "interceptAtFirst": num(intercept),
            "slopeInterval95": None
            if not (math.isfinite(lo) and math.isfinite(hi))
            else [float(lo), float(hi)],
            "seSlope": None,
            "r2": None,
        }
    fit = sps.linregress(x, y)
    tq = sps.t.ppf(0.975, n - 2)
    return {
        "ok": True,
        "n": n,
        "slopePerYear": float(fit.slope),
        "interceptAtFirst": float(fit.intercept),
        "slopeInterval95": [
            float(fit.slope - tq * fit.stderr),
            float(fit.slope + tq * fit.stderr),
        ],
        "seSlope": float(fit.stderr),
        "r2": float(fit.rvalue**2),
    }


def growth_distribution(students):
    rows = []
    for s in students:
        g = annualized(s["points"])
        n = g["summaryInRange"]["n"]
        rows.append(
            {
                "id": s["id"],
                "growth": g["summaryInRange"]["mean"] if n else None,
                "pairs": n,
            }
        )
    values = [r["growth"] for r in rows if r["growth"] is not None]
    d = descriptive(values)
    out = []
    for r in rows:
        if r["growth"] is None:
            out.append({**r, "percentile": None, "differenceFromMedian": None})
        else:
            out.append(
                {
                    **r,
                    "percentile": float(
                        sps.percentileofscore(values, r["growth"], kind="mean") / 100
                    ),
                    "differenceFromMedian": r["growth"] - d["median"],
                }
            )
    return {
        "cohort": {k: d[k] for k in ["n", "mean", "median", "q1", "q3", "sd"]},
        "consistency": {"n": d["n"], "sd": d["sd"], "mad": d["mad"], "iqr": d["iqr"]},
        "perStudent": out,
    }


def missing_sensitivity(periods, rows):
    m = np.array(
        [[np.nan if v is None else v for v in r["values"]] for r in rows], float
    )
    complete = ~np.isnan(m).any(axis=1)
    first, last = m[:, 0], m[:, -1]
    cc_first = float(first[complete].mean()) if complete.any() else None
    cc_last = float(last[complete].mean()) if complete.any() else None
    ok_first, ok_last = first[~np.isnan(first)], last[~np.isnan(last)]
    cc_change = None if cc_first is None else cc_last - cc_first
    avail = (
        float(ok_last.mean() - ok_first.mean())
        if len(ok_first) and len(ok_last)
        else None
    )
    return {
        "completeCase": {
            "n": int(complete.sum()),
            "firstMean": cc_first,
            "lastMean": cc_last,
            "change": cc_change,
        },
        "availableCase": {
            "nFirst": len(ok_first),
            "nLast": len(ok_last),
            "firstMean": float(ok_first.mean()) if len(ok_first) else None,
            "lastMean": float(ok_last.mean()) if len(ok_last) else None,
            "change": avail,
        },
        "dropped": int((~complete).sum()),
        "difference": None if avail is None or cc_change is None else avail - cc_change,
    }


def regression_to_mean(inp):
    o, p, r = inp.get("observedMean"), inp.get("populationMean"), inp.get("reliability")
    if not all(is_number(v) for v in (o, p, r)) or r < 0 or r > 1:
        return {"quantified": False, "expectedShift": None, "expectedNextMean": None}
    shift = (1 - r) * (p - o)
    return {"quantified": True, "expectedShift": shift, "expectedNextMean": o + shift}


def drift(train, recent, options=None):
    o = {"zCrit": 2, "minRecent": 30}
    o.update(options or {})
    tr, rc = np.asarray(train, float), np.asarray(recent, float)
    if len(tr) < 2 or len(rc) < o["minRecent"]:
        return {"status": "insufficient"}

    def welch(a, b):  # Welch t statistic, recent minus train
        s = sps.ttest_ind(b, a, equal_var=False).statistic
        return num(s)

    zb, zm = welch(tr, rc), welch(np.abs(tr), np.abs(rc))
    bias_flag = zb is not None and abs(zb) > o["zCrit"]
    mae_flag = zm is not None and zm > o["zCrit"]
    return {
        "status": "drift" if bias_flag or mae_flag else "stable",
        "bias": {
            "train": float(tr.mean()),
            "recent": float(rc.mean()),
            "z": zb,
            "flag": bool(bias_flag),
        },
        "mae": {
            "train": float(np.abs(tr).mean()),
            "recent": float(np.abs(rc).mean()),
            "z": zm,
            "flag": bool(mae_flag),
        },
    }


# --------------------------------------------------------------------------- conformal


def conformal_quantile(scores, alpha):
    s = np.sort(np.asarray([x for x in scores if math.isfinite(x)], float))
    n = len(s)
    if n == 0:
        return math.inf
    k = math.ceil((n + 1) * (1 - alpha) - 1e-9)
    return math.inf if k > n else float(s[max(1, k) - 1])


def coverage_of(actual, lo, hi, tol=1e-9):
    y, lo, hi = (np.asarray(v, float) for v in (actual, lo, hi))
    below, above = int(np.sum(y < lo - tol)), int(np.sum(y > hi + tol))
    widths = (hi - lo)[np.isfinite(hi - lo)]
    return {
        "covered": len(y) - below - above,
        "coverage": (len(y) - below - above) / len(y) if len(y) else None,
        "meanWidth": num(widths.mean()) if len(widths) else None,
        "medianWidth": num(np.median(widths)) if len(widths) else None,
        "unbounded": int(len(y) - len(widths)),
        "below": below,
        "above": above,
        "nTest": len(y),
    }


def split_conformal(
    cal_actual, cal_pred, test_actual, test_pred, alpha=0.2, bounds=(1, 6)
):
    q = conformal_quantile(
        np.abs(np.asarray(cal_actual, float) - np.asarray(cal_pred, float)), alpha
    )
    p = np.asarray(test_pred, float)
    lo, hi = p - q, p + q
    if bounds:
        lo, hi = np.maximum(bounds[0], lo), np.minimum(bounds[1], hi)
    return {
        "q": num(q),
        "nCal": len(cal_actual),
        "finiteSample": math.isfinite(q),
        **coverage_of(test_actual, lo, hi),
    }


# --------------------------------------------------------------------------- calibration, bootstrap, subgroups


def calibration_bins(probs, outcomes, nbins=10):
    """Ten equal-width reliability bins and the size-weighted expected calibration error."""
    p, y = np.asarray(probs, float), np.asarray(outcomes, float)
    idx = np.minimum(nbins - 1, np.floor(p * nbins).astype(int))
    rows, ece = [], 0.0
    for b in range(nbins):
        m = idx == b
        if m.any():
            rows.append(
                {
                    "n": int(m.sum()),
                    "predicted": float(p[m].mean()),
                    "observed": float(y[m].mean()),
                }
            )
            ece += m.sum() / len(p) * abs(p[m].mean() - y[m].mean())
    return rows, float(ece)


def calibration_slope_intercept(probs, outcomes):
    """Logistic recalibration: logit(y) ~ a + b logit(p). Slope 1 and intercept 0 mean calibrated. Lab-only statistic."""
    import statsmodels.api as sm

    p = np.clip(np.asarray(probs, float), 1e-6, 1 - 1e-6)
    y = np.asarray(outcomes, float)
    try:
        fit = sm.Logit(y, sm.add_constant(np.log(p / (1 - p)))).fit(disp=0)
        return {
            "intercept": float(fit.params[0]),
            "slope": float(fit.params[1]),
            "interceptSE": float(fit.bse[0]),
            "slopeSE": float(fit.bse[1]),
        }
    except Exception as e:  # perfect separation or singular design
        return {"intercept": None, "slope": None, "error": type(e).__name__}


def bootstrap_ci(fn, n, reps=2000, seed=20261201, level=0.95):
    """Percentile bootstrap of fn(index array) resampling rows with replacement; deterministic given numpy's PCG64."""
    rng = np.random.default_rng(seed)
    draws = np.array([fn(rng.integers(0, n, n)) for _ in range(reps)])
    lo, hi = np.percentile(draws, [(1 - level) / 2 * 100, (1 + level) / 2 * 100])
    return {"lo": float(lo), "hi": float(hi), "reps": reps, "seed": seed}


def subgroup_errors(groups, actual, predicted):
    """MAE and bias within each named subgroup, plus the worst-to-best MAE ratio. A comparison, not a fairness verdict."""
    y, p = np.asarray(actual, float), np.asarray(predicted, float)
    out = {}
    for name in sorted(set(groups)):
        m = np.array([g == name for g in groups])
        out[name] = {
            "n": int(m.sum()),
            "mae": float(np.mean(np.abs(y[m] - p[m]))),
            "bias": float(np.mean(y[m] - p[m])),
        }
    maes = [v["mae"] for v in out.values() if v["n"] >= 20]
    return {
        "groups": out,
        "worstToBestMae": float(max(maes) / min(maes)) if len(maes) > 1 else None,
    }

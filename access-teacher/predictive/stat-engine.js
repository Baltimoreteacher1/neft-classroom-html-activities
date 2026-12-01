// Statistical engine for the Data Studio. Pure and deterministic; no DOM, storage or network.
//   stat-core.js    t distribution, descriptive analytics, error metrics
//   stat-growth.js  comparable change, annualized growth, trajectories, growth distribution, missing-score
//                   sensitivity, regression to the mean (scale scores only; levels are refused)
//   this file       small-cell suppression and cohort composition, plus the re-exports above
// Two ideas are kept apart in names and docs: a measurement-error band (about an OBSERVED score or change, from the
// reported SEM) and a prediction interval (about a FUTURE outcome, from a validated model).
import { mean } from "../../access-practice-lab/src/predict/stats.js";
import { finite } from "./stat-core.js";

export * from "./stat-core.js";
export * from "./stat-growth.js";

/* ---------- small-cell suppression ---------- */

/**
 * Hide counts from 1 to k-1. With a published total a lone hidden cell is the total minus the others, so more
 * cells are hidden (smallest first) until at least two are hidden and their combined size is at least k; if that
 * cannot be reached the total is hidden too. Zero cells are shown. `groupCounts` is `{key: count}` or `[{key, count}]`.
 */
export function smallCellSuppress(groupCounts, k = 10, { showTotal = true } = {}) {
  const entries = Array.isArray(groupCounts)
    ? groupCounts.map((c) => [c.key ?? c.label, c.count])
    : Object.entries(groupCounts);
  if (entries.some(([, c]) => !Number.isInteger(c) || c < 0))
    return { ok: false, reason: "Every count must be a whole number, zero or more." };
  const cells = entries.map(([key, count]) => ({
    key,
    count,
    suppressed: count > 0 && count < k,
    reason: count > 0 && count < k ? "primary" : null,
  }));
  const hidden = () => cells.filter((c) => c.suppressed);
  let totalSuppressed = false;
  if (showTotal && hidden().length)
    while (hidden().length < 2 || hidden().reduce((s, c) => s + c.count, 0) < k) {
      const next = cells
        .filter((c) => !c.suppressed && c.count > 0)
        .sort((a, b) => a.count - b.count)[0];
      if (!next) {
        totalSuppressed = true;
        break;
      }
      next.suppressed = true;
      next.reason = "complementary";
    }
  const total = cells.reduce((s, c) => s + c.count, 0);
  return {
    ok: true,
    k,
    cells: cells.map((c) => ({
      key: c.key,
      count: c.suppressed ? null : c.count,
      suppressed: c.suppressed,
      reason: c.reason,
    })),
    total: showTotal && !totalSuppressed ? total : null,
    totalSuppressed: showTotal && totalSuppressed,
  };
}

/** Audit a suppression result: which hidden cells could a reader still compute by subtraction, and is the hidden sum itself small? */
export function derivableCells(result) {
  const hidden = result.cells.filter((c) => c.suppressed);
  if (result.total == null || !hidden.length)
    return { exact: [], hiddenSum: null, hiddenSumBelowK: false };
  const hiddenSum =
    result.total - result.cells.reduce((s, c) => s + (c.suppressed ? 0 : c.count), 0);
  return {
    exact: hidden.length === 1 ? [hidden[0].key] : [],
    hiddenSum,
    hiddenSumBelowK: hiddenSum < result.k,
  };
}

/* ---------- cohort composition ---------- */

/**
 * Who is in the scored group each period, and how much of the change in the group mean comes from different
 * students rather than the same students changing. mean change = stayers' own change (within) + composition.
 * Each student is `{ id, value }`; only finite values count as scored.
 */
export function cohortComposition(prevStudents, currStudents) {
  const scored = (list) => {
    const m = new Map();
    for (const s of list) if (finite(s.value)) m.set(s.id, s.value);
    return m;
  };
  const dupes = (list) => new Set(list.map((s) => s.id)).size !== list.length;
  if (dupes(prevStudents) || dupes(currStudents))
    return { ok: false, reason: "A student id appears more than once in one period." };
  const a = scored(prevStudents);
  const b = scored(currStudents);
  if (!a.size || !b.size)
    return { ok: false, reason: "Both periods need at least one scored student." };
  const stay = [...a.keys()].filter((id) => b.has(id));
  const left = [...a.keys()].filter((id) => !b.has(id));
  const entered = [...b.keys()].filter((id) => !a.has(id));
  const m = (ids, src) => (ids.length ? mean(ids.map((id) => src.get(id))) : null);
  const prevMean = mean([...a.values()]);
  const currMean = mean([...b.values()]);
  const meanChange = currMean - prevMean;
  const within = stay.length ? m(stay, b) - m(stay, a) : null;
  const composition = within == null ? null : meanChange - within;
  const mostlyComposition = within != null && Math.abs(composition) > Math.abs(within);
  return {
    ok: true,
    prev: { n: a.size, mean: prevMean },
    curr: { n: b.size, mean: currMean },
    stayers: { n: stay.length, prevMean: m(stay, a), currMean: m(stay, b) },
    left: { ids: left, mean: m(left, a) },
    entered: { ids: entered, mean: m(entered, b) },
    meanChange,
    withinChange: within,
    compositionChange: composition,
    meanChangeIsMostlyComposition: mostlyComposition,
    plain:
      within == null
        ? "No student was scored in both periods, so the mean change reflects different students and says nothing about growth."
        : `The group mean moved ${meanChange.toFixed(2)}. The ${stay.length} students scored both times changed ${within.toFixed(2)} on average; the rest (${composition.toFixed(2)}) comes from who was in the group each time${mostlyComposition ? ". Most of this mean change is a change in who was scored, not growth." : "."}`,
  };
}


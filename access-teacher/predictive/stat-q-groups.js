// Group questions for the Statistical lab: "Do these two groups differ?" and "Do two groups reach a level at different rates?".
// Pure; groups are independent students, each counted once.
import { mean, sd } from "../../access-practice-lab/src/predict/stats.js";
import { LEVEL_REFUSAL } from "./stat-growth.js";
import { bootstrapCI, permutationTest } from "./stat-resample.js";
import { mannWhitney } from "./stat-rank.js";
import { minDetectableEffect, twoByTwo, twoSampleEffect, welchT } from "./stat-tests.js";
import {
  A, NOT_CAUSE, SMALL, SEED, evidence, f, meanOf, normalityCheck, pText, range, rbTwo, signRank, unitOf,
} from "./stat-q-common.js";

/** Two independent groups on one outcome. */
export function analyzeTwo(g1, g2, measure, labelOf) {
  const [a, b] = [g1.rows.map((r) => r.value), g2.rows.map((r) => r.value)];
  const unit = unitOf(measure);
  const base = {
    id: "differ",
    n: a.length + b.length,
    unit,
    warnings: [SMALL(Math.min(a.length, b.length))].filter(Boolean),
    assumptions: [],
    chart: {
      type: "groups",
      unit,
      groups: [g1, g2].map((g) => ({
        label: g.label,
        points: g.rows.map((r) => ({ label: labelOf(r.student), v: r.value })),
      })),
    },
    table: {
      caption: "Each student's value by group",
      headers: ["Student", "Group", `Value (${unit})`],
      rows: [g1, g2].flatMap((g) =>
        g.rows.map((r) => [labelOf(r.student), g.label, f(r.value, 1)]),
      ),
    },
  };
  if (a.length < 2 || b.length < 2)
    return {
      ...base,
      ok: false,
      reason: `Each group needs at least 2 students (now ${a.length} and ${b.length}).`,
    };
  const mw = mannWhitney(a, b);
  const data = [...a.map((v) => ({ g: 0, v })), ...b.map((v) => ({ g: 1, v }))];
  const perm = permutationTest({ a, b, seed: SEED });
  const also = [];
  base.assumptions.push(
    A(
      "Independent groups",
      "info",
      "Each student is in exactly one group and counted once. Groups you chose after looking at outcomes would make the p-value too optimistic.",
    ),
  );
  if (perm.ok)
    also.push({
      name: perm.exact
        ? "Permutation test (exact)"
        : `Permutation test (${perm.permutations} seeded shuffles)`,
      p: perm.p,
      note: "Difference in means; no bell-curve assumption",
    });
  let primary;
  let effect;
  let estimate;
  if (measure === "level") {
    base.assumptions.push(
      A(
        "Ordered levels",
        "info",
        `${LEVEL_REFUSAL} Only the rank-based Mann-Whitney test is used.`,
      ),
    );
  }
  const sw =
    measure === "level"
      ? null
      : [normalityCheck(a, `${g1.label} scores`), normalityCheck(b, `${g2.label} scores`)];
  const wt = measure === "level" ? { ok: false } : welchT(a, b);
  const ef = measure === "level" ? { ok: false } : twoSampleEffect(a, b);
  const useT = wt.ok && ef.ok && sw.every((s) => s.pass);
  if (sw) {
    base.assumptions.push(...sw.map((s) => s.a));
    if (ef.ok)
      base.assumptions.push(
        A(
          "Equal spread not assumed",
          "info",
          `Welch's test does not assume equal variances. Spread ratio (larger SD / smaller SD) is ${f(ef.sdRatio, 1)}.${ef.sdRatio > 2 ? " The effect-size interval assumes equal spread and is approximate here." : ""}`,
        ),
      );
    base.assumptions.push(
      A(
        "Method chosen",
        "info",
        useT
          ? "Both groups look close enough to bell-shaped, so Welch's t-test is the main result."
          : "A group is small or not clearly bell-shaped, so the rank-based Mann-Whitney test is the main result; Welch's t-test is shown for comparison.",
      ),
    );
  }
  if (wt.ok)
    also.push({
      name: "Welch t-test",
      p: wt.p,
      note: `t(${f(wt.df, 1)}) = ${f(wt.t)}; difference ${f(wt.diff, 1)} (95% CI ${range(wt.ci, 1)})`,
    });
  if (mw.ok)
    also.push({
      name: "Mann-Whitney U",
      p: mw.p,
      note: `${mw.method}; probability a random ${g1.label} student scores higher: ${f(mw.probSuperiority)}`,
    });
  if (useT) {
    primary = {
      name: "Welch two-sample t-test",
      p: wt.p,
      method: `t(${f(wt.df, 1)}) = ${f(wt.t)}`,
    };
    effect = {
      name: "Hedges g",
      value: ef.g,
      ci: ef.ciG,
      ciNote: `${ef.method}; Cohen d = ${f(ef.d)}`,
    };
    estimate = {
      name: `Difference in means (${g1.label} minus ${g2.label})`,
      value: wt.diff,
      ci: wt.ci,
      unit,
    };
    const mde = minDetectableEffect({ design: "two", n1: a.length, n2: b.length });
    if (mde.ok)
      base.power = {
        d: mde.d,
        points: mde.d * Math.sqrt((sd(a) ** 2 + sd(b) ** 2) / 2),
        text: `With groups of ${a.length} and ${b.length}, a difference smaller than about ${f(mde.d)} standard deviations (roughly ${f(mde.d * Math.sqrt((sd(a) ** 2 + sd(b) ** 2) / 2), 1)} ${unit}) would usually be missed (80% power).`,
      };
  } else if (mw.ok) {
    primary = { name: "Mann-Whitney U test", p: mw.p, method: mw.method };
    const rb = bootstrapCI(data, rbTwo, {
      B: 2000,
      seed: SEED,
      method: "percentile",
      strata: data.map((r) => r.g),
    });
    effect = {
      name: "Rank-biserial correlation",
      value: mw.rankBiserial,
      ci: rb.ok ? rb.ci : null,
      ciNote: "seeded percentile bootstrap, groups kept at their sizes",
    };
    estimate = {
      name: `Typical difference (Hodges-Lehmann, ${g1.label} minus ${g2.label})`,
      value: mw.shift,
      ci: mw.shiftCI,
      unit,
      note: `${f(mw.confidence * 100, 1)}% achieved coverage`,
    };
  } else return { ...base, ok: false, reason: "Neither test could be computed on these values." };
  base.chart.centers = [g1, g2].map((g) => ({
    label: g.label,
    mean: mean(g.rows.map((r) => r.value)),
  }));
  const reading = `${g1.label} (n = ${a.length}) and ${g2.label} (n = ${b.length}) differ by ${f(estimate.value, 1)} ${unit} (95% CI ${range(estimate.ci, 1)}). A difference this size is ${evidence(primary.p)}.`;
  return {
    ...base,
    ok: true,
    effect,
    estimate,
    primary,
    also,
    reading,
    notMean: `${NOT_CAUSE} The groups may have differed before anything else happened.`,
    effectValue: effect.value,
    exploratoryP: primary.p,
  };
}


/** Share of students at or above a level, two groups, by Fisher exact and chi-square. */
export function analyzeShare(g1, g2, threshold, labelOf) {
  const n1 = g1.rows.length;
  const n2 = g2.rows.length;
  const yes1 = g1.rows.filter((r) => r.value >= threshold).length;
  const yes2 = g2.rows.filter((r) => r.value >= threshold).length;
  const base = {
    id: "share",
    n: n1 + n2,
    unit: "percentage points",
    warnings: [SMALL(Math.min(n1, n2))].filter(Boolean),
    assumptions: [
      A(
        "Levels as bands",
        "info",
        `Proficiency levels are ordered bands, so this only asks who is at or above level ${threshold}; it does not average levels. ${LEVEL_REFUSAL.split(".")[0]}.`,
      ),
      A("Independent groups", "info", "Each student is in one group and counted once."),
    ],
    chart: {
      type: "rates",
      groups: [
        [g1, yes1, n1],
        [g2, yes2, n2],
      ].map(([g, y, n]) => ({ label: g.label, yes: y, n })),
    },
    table: {
      caption: "Counts at or above the level",
      headers: ["Group", "At or above", "Below", "Share at or above"],
      rows: [
        [g1.label, String(yes1), String(n1 - yes1), `${f((100 * yes1) / n1, 0)}%`],
        [g2.label, String(yes2), String(n2 - yes2), `${f((100 * yes2) / n2, 0)}%`],
      ],
    },
  };
  if (yes1 + yes2 === 0 || yes1 + yes2 === n1 + n2)
    return { ...base, ok: false, reason: `${yes1 + yes2 === 0 ? "No one" : "Everyone"} is at or above level ${threshold}, so there is nothing to compare. Try a different level.` };
  const t = twoByTwo([
    [yes1, n1 - yes1],
    [yes2, n2 - yes2],
  ]);
  if (!t.ok) return { ...base, ok: false, reason: t.reason };
  base.assumptions.push(
    A(
      "Expected counts",
      t.minExpected >= 5 ? "pass" : "caution",
      `Smallest expected cell ${f(t.minExpected, 1)}. ${t.minExpected >= 5 ? "The chi-square approximation is reasonable, and Fisher's exact test is the main result anyway." : "Below 5, so Fisher's exact test (the main result) is used rather than chi-square."}`,
    ),
  );
  const primary = { name: "Fisher exact test", p: t.fisherP, method: "two-sided" };
  const effect = {
    name: "Odds ratio",
    value: t.oddsRatio,
    ci: t.orCI,
    ciNote: t.orCorrected
      ? "Woolf interval; 0.5 added to each cell because a cell was empty"
      : "Woolf interval on the log scale",
  };
  const estimate = {
    name: `Difference in share (${g1.label} minus ${g2.label})`,
    value: t.riskDiff * 100,
    ci: null,
    unit: "percentage points",
    note: "interval not shown: the odds-ratio interval above is the honest one at this n",
  };
  return {
    ...base,
    ok: true,
    effect,
    estimate,
    primary,
    also: [
      { name: "Pearson chi-square", p: t.chi2P, note: `chi-square(1) = ${f(t.chi2)}` },
      {
        name: "Chi-square with Yates correction",
        p: t.chi2YatesP,
        note: `chi-square(1) = ${f(t.chi2Yates)}`,
      },
    ],
    reading: `${yes1} of ${n1} in ${g1.label} and ${yes2} of ${n2} in ${g2.label} are at or above level ${threshold} (${f((100 * yes1) / n1, 0)}% vs ${f((100 * yes2) / n2, 0)}%). The odds ratio is ${f(t.oddsRatio)} (95% CI ${range(t.orCI)}), and a gap this large is ${evidence(t.fisherP)}.`,
    notMean: `${NOT_CAUSE} Counting students above a cut line also throws away how far above or below they are.`,
    effectValue: t.oddsRatio,
    exploratoryP: t.fisherP,
  };
}

/**
 * Run one question. `params`: { measure, domain, pairKey, year, domainB, splitMode, chosen, g1, g2, threshold }.
 * Returns the result for the selected domain plus `family` (the same question run on every skill, with Holm and
 * Benjamini-Hochberg adjusted p-values) so a teacher can see how many looks were taken.
 */

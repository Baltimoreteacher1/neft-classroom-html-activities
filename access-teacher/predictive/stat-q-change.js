// Change questions for the Statistical lab: "Did this group grow?" (paired) and "Is growth different across grades?".
// Pure; interval-assuming methods run on scale scores only, levels get rank methods (LEVEL_REFUSAL).
import { mean, sd } from "../../access-practice-lab/src/predict/stats.js";
import { exactSignTest } from "./analysis.js";
import { growthRows, pairChoices, splitRows } from "./stat-data.js";
import { LEVEL_REFUSAL } from "./stat-growth.js";
import { bootstrapCI, permutationTest } from "./stat-resample.js";
import { dunn, friedman, kruskalWallis, wilcoxonSignedRank } from "./stat-rank.js";
import { adjustFamily, minDetectableEffect, pairedEffect, pairedT, welchAnova, welchPairwise } from "./stat-tests.js";
import {
  A, NOT_CAUSE, SMALL, SEED, evidence, f, meanOf, normalityCheck, pText, range, rbTwo, signRank, unitOf,
} from "./stat-q-common.js";

/** Paired change in one domain's differences `d` (array of numbers) with students labelled for the chart table. */
export function analyzePaired(rows, measure, labelOf) {
  const d = rows.map((r) => r.value);
  const n = d.length;
  const unit = unitOf(measure);
  const base = {
    id: "grew",
    n,
    unit,
    chart: {
      type: "diff",
      unit,
      points: rows.map((r, i) => ({ label: labelOf(r.student), v: r.value, i })),
    },
    table: {
      caption: "Each student's change",
      headers: ["Student", "Earlier", "Later", `Change (${unit})`],
      rows: rows.map((r) => [labelOf(r.student), f(r.from, 1), f(r.to, 1), f(r.value, 1)]),
    },
    warnings: [SMALL(n)].filter(Boolean),
    assumptions: [],
  };
  if (n < 3)
    return {
      ...base,
      ok: false,
      reason: `Only ${n} complete student pair${n === 1 ? "" : "s"}: tests need at least 3. The change for each student is plotted so you can look at it directly.`,
    };
  const wsr = wilcoxonSignedRank(d);
  const sign = exactSignTest(d);
  const perm = permutationTest({ a: d, paired: true, seed: SEED });
  base.assumptions.push(
    A(
      "Independent students",
      "info",
      "Each student contributes one change. Students in the same class can still share teachers and conditions, which these tests cannot see.",
    ),
  );
  const also = [
    {
      name: "Exact sign test",
      p: sign.p,
      note: `${sign.positive} up, ${sign.negative} down, ${d.length - sign.n} unchanged`,
    },
  ];
  if (perm.ok)
    also.push({
      name: perm.exact
        ? "Permutation test (exact, sign flips)"
        : `Permutation test (${perm.permutations} seeded flips)`,
      p: perm.p,
      note: "Mean change; no bell-curve assumption",
    });
  let effect;
  let estimate;
  let primary;
  let reading;
  if (measure === "level") {
    base.assumptions.push(
      A("Ordered levels", "info", `${LEVEL_REFUSAL} Only rank-based methods are used here.`),
    );
    const hl = wsr.ok ? wsr : null;
    primary = { name: "Wilcoxon signed-rank test", p: hl?.p ?? sign.p, method: hl?.method };
    const bs = bootstrapCI(d, signRank, { B: 2000, seed: SEED, method: "percentile" });
    effect = {
      name: "Matched rank-biserial correlation",
      value: hl?.rankBiserial ?? sign.effect,
      ci: bs.ok ? bs.ci : null,
      ciNote: "seeded percentile bootstrap",
    };
    estimate = {
      name: "Typical change (Hodges-Lehmann)",
      value: hl?.pseudomedian,
      ci: hl?.pseudomedianCI,
      unit,
      note: hl ? `${f(hl.confidence * 100, 1)}% achieved coverage` : "",
    };
    reading = `Most of the ${n} students' levels moved ${effect.value > 0 ? "up" : effect.value < 0 ? "down" : "neither way"}${effect.value === 0 ? "" : ` (rank-biserial ${f(effect.value)}; 1 means every change was upward and larger than any downward one)`}. The direction of change is ${evidence(primary.p)}.`;
  } else {
    const sw = normalityCheck(d, "changes");
    base.assumptions.push(sw.a);
    const tt = pairedT(d);
    const eff = pairedEffect(d);
    const useT = tt.ok && eff.ok && sw.pass;
    base.assumptions.push(
      A(
        "Method chosen",
        "info",
        useT
          ? "The changes look close enough to bell-shaped, so the paired t-test is the main result."
          : "The changes are few or not clearly bell-shaped, so the rank-based Wilcoxon test is the main result and the paired t-test is shown below for comparison.",
      ),
    );
    const bs = bootstrapCI(d, (v) => meanOf(v), { B: 4000, seed: SEED, method: "bca" });
    if (tt.ok)
      also.push({
        name: "Paired t-test",
        p: tt.p,
        note: `t(${tt.df}) = ${f(tt.t)}; mean change ${f(tt.mean, 1)} (95% CI ${range(tt.ci, 1)})`,
      });
    if (wsr.ok)
      also.push({
        name: "Wilcoxon signed-rank",
        p: wsr.p,
        note: `${wsr.method}; ${wsr.zeros} unchanged left out`,
      });
    if (bs.ok)
      also.push({
        name: "Bootstrap mean change (BCa)",
        p: null,
        note: `95% CI ${range(bs.ci, 1)} from ${bs.B} seeded resamples`,
      });
    if (useT) {
      primary = { name: "Paired t-test", p: tt.p, method: `t(${tt.df}) = ${f(tt.t)}` };
      effect = {
        name: "Cohen d_z (Hedges g_z)",
        value: eff.dz,
        ci: eff.ciDz,
        ciNote: `${eff.method}; g_z = ${f(eff.gz)}`,
      };
      estimate = { name: "Average change", value: tt.mean, ci: tt.ci, unit };
    } else if (wsr.ok) {
      primary = { name: "Wilcoxon signed-rank test", p: wsr.p, method: wsr.method };
      const rb = bootstrapCI(d, signRank, { B: 2000, seed: SEED, method: "percentile" });
      effect = {
        name: "Matched rank-biserial correlation",
        value: wsr.rankBiserial,
        ci: rb.ok ? rb.ci : null,
        ciNote: "seeded percentile bootstrap",
      };
      estimate = {
        name: "Typical change (Hodges-Lehmann)",
        value: wsr.pseudomedian,
        ci: wsr.pseudomedianCI,
        unit,
        note: `${f(wsr.confidence * 100, 1)}% achieved coverage`,
      };
    } else
      return {
        ...base,
        ok: false,
        reason: "Every student's change is identical (or zero), so there is nothing to test.",
      };
    const mde = minDetectableEffect({ design: "paired", n });
    base.power = mde.ok
      ? {
          d: mde.d,
          points: mde.d * sd(d),
          text: `With ${n} pairs, a change smaller than about ${f(mde.d)} standard deviations (roughly ${f(mde.d * sd(d), 1)} ${unit}) would usually be missed (80% power).`,
        }
      : null;
    base.chart.center = { value: estimate.value, ci: estimate.ci };
    reading = `On average these ${n} students changed by ${f(estimate.value, 1)} ${unit} (95% CI ${range(estimate.ci, 1)}), a ${Math.abs(effect.value) < 0.5 ? "small" : Math.abs(effect.value) < 0.8 ? "medium" : "large"} effect for this group. The pattern is ${evidence(primary.p)}.`;
  }
  base.chart.center ??= { value: estimate.value, ci: estimate.ci };
  if (primary.p >= 0.05 && n < 10)
    base.warnings.push(
      "A non-significant result with this few students does not mean there was no growth.",
    );
  return {
    ...base,
    ok: true,
    effect,
    estimate,
    primary,
    also,
    reading,
    notMean: NOT_CAUSE,
    exploratoryP: primary.p,
    effectValue: effect.value,
  };
}


/** Growth across grades: independent students at different grades, or the same students across grade transitions. */
export function analyzeGrades(students, domain, labelOf) {
  const pairs = pairChoices(students, "scale");
  const latest = new Map();
  for (const p of pairs)
    for (const r of growthRows(p, domain, "scale"))
      if (!latest.has(r.student.id)) latest.set(r.student.id, { ...r, pairTo: p.to });
  const rows = [...latest.values()].map((r) => ({ ...r, student: r.student }));
  const groups = splitRows(rows, "grade").filter((g) => g.rows.length >= 2);
  const base = {
    id: "grades",
    unit: "scale points",
    warnings: [],
    assumptions: [
      A(
        "Scale scores only",
        "info",
        "Growth is the change in reported scale scores, which sit on one scale across grades within a scale version. Levels are grade-specific and are not compared across grades.",
      ),
    ],
  };
  if (groups.length >= 2) {
    const vals = groups.map((g) => g.rows.map((r) => r.value));
    const n = vals.flat().length;
    const sws = groups.map((g, i) => normalityCheck(vals[i], `${g.label} growth`));
    base.assumptions.push(...sws.map((s) => s.a));
    const wa = welchAnova(vals);
    const kw = kruskalWallis(vals);
    const useA = wa.ok && sws.every((s) => s.pass);
    base.assumptions.push(
      A(
        "Independent students",
        "info",
        "Each student's most recent year-to-year change is used once, grouped by the grade tested at the later date. Different students sit in different groups.",
      ),
    );
    base.assumptions.push(
      A(
        "Method chosen",
        "info",
        useA
          ? "Every group looks close enough to bell-shaped, so Welch ANOVA (unequal variances) is the main result."
          : "A group is small or not clearly bell-shaped, so Kruskal-Wallis is the main result; Welch ANOVA is shown for comparison.",
      ),
    );
    const also = [];
    if (wa.ok)
      also.push({
        name: "Welch ANOVA",
        p: wa.p,
        note: `F(${wa.df1}, ${f(wa.df2, 1)}) = ${f(wa.F)}; eta squared ${f(wa.eta2)}`,
      });
    if (kw.ok)
      also.push({
        name: "Kruskal-Wallis",
        p: kw.p,
        note: `H(${kw.df}) = ${f(kw.H)}; epsilon squared ${f(kw.epsilon2)}`,
      });
    const post = useA
      ? adjustFamily(
          welchPairwise(
            vals,
            groups.map((g) => g.label),
          ).map((r) => ({ label: `${r.a} vs ${r.b}`, p: r.p })),
        )
      : kw.ok
        ? dunn(
            vals,
            groups.map((g) => g.label),
          )
        : [];
    const main = useA
      ? {
          name: "Welch ANOVA",
          p: wa.p,
          method: `F(${wa.df1}, ${f(wa.df2, 1)}) = ${f(wa.F)}`,
          e: { name: "Eta squared", value: wa.eta2 },
        }
      : {
          name: "Kruskal-Wallis test",
          p: kw.p,
          method: `H(${kw.df}) = ${f(kw.H)}`,
          e: { name: "Epsilon squared", value: kw.epsilon2 },
        };
    const reading = `Mean growth by grade: ${groups.map((g, i) => `${g.label} ${f(mean(vals[i]), 1)}`).join(", ")} scale points. Differences among these groups are ${evidence(main.p)}. ${main.e.name} = ${f(main.e.value)} (share of the variation in growth that lines up with grade).`;
    return {
      ...base,
      ok: true,
      n,
      effect: {
        name: main.e.name,
        value: main.e.value,
        ci: null,
        ciNote: "an interval for an omnibus effect is not stable at class sizes and is not shown",
      },
      estimate: {
        name: "Mean growth per group",
        value: null,
        text: groups
          .map((g, i) => `${g.label}: ${f(mean(vals[i]), 1)} (n = ${vals[i].length})`)
          .join("; "),
      },
      primary: main,
      also,
      post,
      reading,
      notMean: `${NOT_CAUSE} Grade is confounded with school year and testing conditions.`,
      chart: {
        type: "groups",
        unit: "scale points",
        groups: groups.map((g) => ({
          label: g.label,
          points: g.rows.map((r) => ({ label: labelOf(r.student), v: r.value })),
        })),
      },
      table: {
        caption: "Growth by grade",
        headers: ["Student", "Grade", "Growth"],
        rows: groups.flatMap((g) =>
          g.rows.map((r) => [labelOf(r.student), g.label, f(r.value, 1)]),
        ),
      },
      exploratoryP: main.p,
      effectValue: main.e.value,
      mode: "independent",
    };
  }
  const chrono = [...pairs].reverse();
  const cols = chrono.map(
    (p) => new Map(growthRows(p, domain, "scale").map((r) => [r.student.id, r])),
  );
  const ids = [...(cols[0]?.keys?.() ?? [])].filter((id) => cols.every((c) => c.has(id)));
  if (cols.length >= 3 && ids.length >= 3) {
    const data = ids.map((id) => cols.map((c) => c.get(id).value));
    const fr = friedman(data);
    const labels = chrono.map((p) => `${p.from} to ${p.to}`);
    const post = [];
    for (let i = 0; i < cols.length; i++)
      for (let j = i + 1; j < cols.length; j++) {
        const w = wilcoxonSignedRank(data.map((r) => r[i] - r[j]));
        post.push({ label: `${labels[i]} vs ${labels[j]}`, p: w.ok ? w.p : null });
      }
    base.assumptions.push(
      A(
        "Same students each year",
        "info",
        `Only one grade was tested at the later date, so the grades are compared as year-to-year transitions for the same ${ids.length} students (Friedman test, which keeps each student's own scores together). Students missing any year are left out.`,
      ),
    );
    return {
      ...base,
      ok: !!fr.ok,
      reason: fr.reason,
      n: ids.length,
      warnings: [SMALL(ids.length)].filter(Boolean),
      effect: {
        name: "Kendall's W",
        value: fr.kendallW,
        ci: null,
        ciNote: "an interval for an omnibus effect is not stable at class sizes and is not shown",
      },
      estimate: {
        name: "Mean growth per transition",
        value: null,
        text: labels.map((l, i) => `${l}: ${f(meanOf(data.map((r) => r[i])), 1)}`).join("; "),
      },
      primary: { name: "Friedman test", p: fr.p, method: `chi-square(${fr.df}) = ${f(fr.Q)}` },
      also: [],
      post: adjustFamily(post),
      reading: `Mean growth per transition: ${labels.map((l, i) => `${l} ${f(meanOf(data.map((r) => r[i])), 1)}`).join("; ")} scale points. Whether growth differs between these transitions is ${evidence(fr.p)}.`,
      notMean: `${NOT_CAUSE} Each transition is a different school year, so grade, year and testing conditions are mixed together.`,
      chart: {
        type: "groups",
        unit: "scale points",
        groups: labels.map((l, i) => ({
          label: l,
          points: ids.map((id) => ({
            label: labelOf(cols[i].get(id).student),
            v: cols[i].get(id).value,
          })),
        })),
      },
      table: {
        caption: "Growth per transition",
        headers: ["Student", ...labels],
        rows: ids.map((id) => [
          labelOf(cols[0].get(id).student),
          ...cols.map((c) => f(c.get(id).value, 1)),
        ]),
      },
      exploratoryP: fr.p,
      effectValue: fr.kendallW,
      mode: "repeated",
    };
  }
  return {
    ...base,
    ok: false,
    n: rows.length,
    reason:
      "This needs either two or more tested grades with at least 2 students each, or at least 3 consecutive year-to-year changes for the same students. This class has neither on one comparable scale.",
  };
}

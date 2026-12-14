// Association question for the Statistical lab: "Are these two skills related?". Pure.
import { kendallTau, pearson, simpleOLS, spearman } from "./stat-assoc.js";
import { LEVEL_REFUSAL } from "./stat-growth.js";
import {
  A, NOT_CAUSE, SMALL, SEED, evidence, f, meanOf, normalityCheck, pText, range, rbTwo, signRank, unitOf,
} from "./stat-q-common.js";

/** Two skills across the same students. */
export function analyzeRelated(rows, measure, names, labelOf) {
  const x = rows.map((r) => r.x);
  const y = rows.map((r) => r.y);
  const n = rows.length;
  const base = {
    id: "related",
    n,
    unit: unitOf(measure),
    warnings: [SMALL(n)].filter(Boolean),
    assumptions: [
      A(
        "Association, not cause",
        "info",
        "Students who are high in one skill tend to be high or low in the other; this cannot say that one skill drives the other.",
      ),
    ],
    chart: {
      type: "scatter",
      names,
      points: rows.map((r) => ({ label: labelOf(r.student), x: r.x, y: r.y })),
    },
    table: {
      caption: "Each student's two scores",
      headers: ["Student", names[0], names[1]],
      rows: rows.map((r) => [labelOf(r.student), f(r.x, 1), f(r.y, 1)]),
    },
  };
  const sp = spearman(x, y);
  if (!sp.ok) return { ...base, ok: false, reason: `${sp.reason} (${n} complete students)` };
  const kt = kendallTau(x, y, { seed: SEED });
  const also = [
    {
      name: "Kendall tau-b",
      p: kt.ok ? kt.p : null,
      note: kt.ok ? `tau-b = ${f(kt.tau)} (95% CI ${range(kt.ci)}; ${kt.method})` : kt.reason,
    },
  ];
  let primary;
  let effect;
  if (measure === "level") {
    base.assumptions.push(
      A("Ordered levels", "info", `${LEVEL_REFUSAL} Spearman and Kendall use ranks only.`),
    );
    primary = { name: "Spearman rank correlation", p: sp.p, method: `n = ${n}` };
    effect = {
      name: "Spearman rho",
      value: sp.rho,
      ci: sp.ci,
      ciNote: "Fisher-z interval (Bonett-Wright SE)",
    };
  } else {
    const [nx, ny] = [
      normalityCheck(x, `${names[0]} scores`),
      normalityCheck(y, `${names[1]} scores`),
    ];
    base.assumptions.push(nx.a, ny.a);
    const pe = pearson(x, y);
    const fit = simpleOLS(x, y);
    const usePearson = pe.ok && nx.pass && ny.pass;
    base.assumptions.push(
      A(
        "Method chosen",
        "info",
        usePearson
          ? "Both skills look close enough to bell-shaped, so Pearson r (straight-line relationship) is the main result."
          : "A skill is not clearly bell-shaped (or n is small), so Spearman's rank correlation is the main result; Pearson r and the fitted line are shown for comparison.",
      ),
    );
    if (pe.ok)
      also.push({ name: "Pearson r", p: pe.p, note: `r = ${f(pe.r)} (95% CI ${range(pe.ci)})` });
    also.push({
      name: "Spearman rho",
      p: sp.p,
      note: `rho = ${f(sp.rho)} (95% CI ${range(sp.ci)})`,
    });
    primary = usePearson
      ? { name: "Pearson correlation", p: pe.p, method: `n = ${n}` }
      : { name: "Spearman rank correlation", p: sp.p, method: `n = ${n}` };
    effect = usePearson
      ? { name: "Pearson r", value: pe.r, ci: pe.ci, ciNote: "Fisher-z interval" }
      : {
          name: "Spearman rho",
          value: sp.rho,
          ci: sp.ci,
          ciNote: "Fisher-z interval (Bonett-Wright SE)",
        };
    if (fit.ok) {
      base.fit = {
        slope: fit.slope,
        intercept: fit.intercept,
        r2: fit.r2,
        sigma: fit.sigma,
        flags: fit.flags,
        line: [Math.min(...x), Math.max(...x)].map((v) => ({ x: v, ...fit.at(v) })),
      };
      base.fit.curve = Array.from(
        { length: 21 },
        (_, i) => Math.min(...x) + ((Math.max(...x) - Math.min(...x)) * i) / 20,
      ).map((v) => ({ x: v, ...fit.at(v) }));
      base.assumptions.push(
        A(
          "Line fit",
          fit.flags.length ? "caution" : "pass",
          fit.flags.length
            ? fit.flags.join(" ")
            : `Residuals look acceptable (Shapiro-Wilk ${pText(fit.shapiro.p)}; no unusually influential student).`,
        ),
      );
    }
  }
  const estimate = base.fit
    ? {
        name: `Slope (${names[1]} per 1 ${names[0]} point)`,
        value: base.fit.slope.est,
        ci: base.fit.slope.ci,
        unit: "points",
      }
    : { name: "Direction", value: effect.value, ci: effect.ci, unit: "" };
  const reading = `Higher ${names[0]} goes with ${effect.value >= 0 ? "higher" : "lower"} ${names[1]} in this group (${effect.name} = ${f(effect.value)}, 95% CI ${range(effect.ci)}). The relationship is ${evidence(primary.p)}.`;
  return {
    ...base,
    ok: true,
    effect,
    estimate,
    primary,
    also,
    reading,
    notMean:
      "It does not show that one skill causes the other, and a line fitted to one class should not be used to forecast an individual student's score.",
    effectValue: effect.value,
    exploratoryP: primary.p,
  };
}

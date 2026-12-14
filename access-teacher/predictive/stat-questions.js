// The Statistical lab's question runner: a teacher's plain-language question goes in, the right test is picked and run,
// and a result object comes out (effect size first, then CI, then p, a plain reading, assumption checks, a chart spec and
// an exploratory family table with Holm and Benjamini-Hochberg adjustment). Pure: no DOM, storage or network.
// Interval-assuming methods run on SCALE scores only; proficiency LEVELS get rank methods and LEVEL_REFUSAL says why.
import { jointRows, pairChoices, growthRows, scoreRows, splitRows, studentLabel } from "./stat-data.js";
import { analyzeGrades, analyzePaired } from "./stat-q-change.js";
import { f } from "./stat-q-common.js";
import { analyzeShare, analyzeTwo } from "./stat-q-groups.js";
import { analyzeRelated } from "./stat-q-related.js";
import { adjustFamily } from "./stat-tests.js";

export { SEED } from "./stat-q-common.js";
export const QUESTIONS = [
  ["grew", "Did this group grow?"],
  ["differ", "Do these two groups differ?"],
  ["related", "Are these two skills related?"],
  ["grades", "Is growth different across grades?"],
  ["share", "Do two groups reach a level at different rates?"],
];

/** The two groups to compare: the named ones when valid, otherwise the two largest. */
export function pickGroups(groups, label1, label2) {
  const first = groups.find((g) => g.label === label1) || groups[0];
  const second = groups.find((g) => g.label === label2 && g !== first) || groups.find((g) => g !== first);
  return [first, second];
}

const NO_PAIR = {
  scale: "No student has reported scale scores in two adjacent school years on the same scale version.",
  level: "Proficiency levels are only compared at the same tested grade, and no student has adjacent-year results at one grade. Use scale scores to measure growth.",
};
const NO_GROUPS = "Two groups are needed. Pick a split that puts students in two groups, or choose students for Group A.";

/**
 * Run one question. `params`: { measure, domain, pairKey, year, domainB, splitMode, chosen, g1, g2, threshold }.
 * Returns the result for the selected skill plus `family`: the same question run on every skill, with Holm and
 * Benjamini-Hochberg adjusted p-values, so a teacher can see how many looks were taken (all exploratory).
 */
export function runQuestion(id, students, params, domains) {
  const labelOf = (s) => studentLabel(students, s);
  const measure = id === "grades" ? "scale" : params.measure || "scale";
  const related = (a, b) => analyzeRelated(jointRows(students, params.year, a, b, measure), measure, [a, b], labelOf);
  const one = (domain) => {
    if (id === "grew") {
      const pair = pairChoices(students, measure).find((p) => p.key === params.pairKey);
      return pair ? analyzePaired(growthRows(pair, domain, measure), measure, labelOf) : { ok: false, id, reason: NO_PAIR[measure] };
    }
    if (id === "grades") return analyzeGrades(students, domain, labelOf);
    if (id === "related") return related(domain, domain === params.domainB ? domains.find((d) => d !== domain) : params.domainB);
    const groups = splitRows(scoreRows(students, params.year, domain, id === "share" ? "level" : measure), params.splitMode, params.chosen).filter((g) => g.rows.length);
    const [g1, g2] = pickGroups(groups, params.g1, params.g2);
    if (!g1 || !g2) return { ok: false, id, reason: NO_GROUPS };
    return id === "share" ? analyzeShare(g1, g2, params.threshold ?? 3, labelOf) : analyzeTwo(g1, g2, measure, labelOf);
  };
  const main = one(params.domain);
  const names = id === "related" ? domains.flatMap((a, i) => domains.slice(i + 1).map((b) => [a, b])) : domains;
  const family = names.map((nm) => {
    const r = id === "related" ? related(nm[0], nm[1]) : one(nm);
    return {
      label: id === "related" ? `${nm[0]} with ${nm[1]}` : nm,
      ok: r.ok,
      n: r.n,
      p: r.ok ? r.exploratoryP : null,
      method: r.ok ? r.primary.name : "not run",
      effect: r.ok ? `${r.effect.name} ${f(r.effectValue)}` : "—",
      reason: r.reason,
    };
  });
  main.family = adjustFamily(family);
  main.measure = measure;
  return main;
}

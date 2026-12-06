#!/usr/bin/env node
// Phase 0 data audit for the PFA pages. Read-only. Prints JSON to stdout.
//   node tools/pfa/v2/audit-data.mjs > audit-data.json
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { GENERATORS, generate } from "../../../functions/_lib/pfa/generators.js";

const ROOT = new URL("../../../", import.meta.url).pathname;
const load = (p) => JSON.parse(readFileSync(join(ROOT, p), "utf8"));
const lessons = readdirSync(join(ROOT, "data/practice"))
  .filter((f) => /^\d/.test(f))
  .map((f) => f.replace(".json", ""));
const taxonomy = load("data/misconception-taxonomy.json");

const out = { lessons: lessons.length };

// 1. Static problem structure + repetition ---------------------------------------------------
const struct = (p) => `${p.type}|${p.gen || ""}|${p.misconception || ""}`;
let totalProblems = 0;
let sameRunOver2 = 0;
let maxRun = 0;
const perLesson = {};
const skillCounts = {};
const typeCounts = {};
for (const id of lessons) {
  const d = load(`data/practice/${id}.json`);
  const sigs = d.problems.map(struct);
  const typeSigs = d.problems.map((p) => p.type);
  let run = 1;
  let worst = 1;
  for (let i = 1; i < typeSigs.length; i++) {
    run = typeSigs[i] === typeSigs[i - 1] ? run + 1 : 1;
    worst = Math.max(worst, run);
  }
  if (worst > 2) sameRunOver2++;
  maxRun = Math.max(maxRun, worst);
  const byType = {};
  for (const p of d.problems) {
    byType[p.type] = (byType[p.type] || 0) + 1;
    typeCounts[p.type] = (typeCounts[p.type] || 0) + 1;
    const skill = p.gen || p.misconception || "untagged";
    skillCounts[skill] = (skillCounts[skill] || 0) + 1;
  }
  const distinctStructs = new Set(sigs).size;
  perLesson[id] = {
    n: d.problems.length,
    distinctStructures: distinctStructs,
    sameStructureShare: +(1 - distinctStructs / d.problems.length).toFixed(2),
    worstTypeRun: worst,
    byType,
    similar: d.similar,
  };
  totalProblems += d.problems.length;
}
out.static = {
  totalProblems,
  lessonsWithTypeRunOver2: sameRunOver2,
  maxTypeRun: maxRun,
  typeCounts,
  meanSameStructureShare: +(
    Object.values(perLesson).reduce((a, l) => a + l.sameStructureShare, 0) / lessons.length
  ).toFixed(3),
};
out.perLesson = perLesson;

// 2. Feedback: tag coverage and specificity -------------------------------------------------
let choiceDistractors = 0;
let distractorTagged = 0;
let distractorWithWhy = 0;
const whyTexts = new Map();
const hintTexts = new Map();
let hintCount = 0;
let _problemsWithHints = 0;
let problemsWithoutHints = 0;
const noHints = [];
let explainNoFeedback = 0;
for (const id of lessons) {
  const d = load(`data/practice/${id}.json`);
  for (const p of d.problems) {
    for (const c of p.choices || []) {
      if (c.correct) continue;
      choiceDistractors++;
      if (c.tag) distractorTagged++;
      if (c.why?.en) {
        distractorWithWhy++;
        whyTexts.set(c.why.en, (whyTexts.get(c.why.en) || 0) + 1);
      }
    }
    if (p.hints) {
      _problemsWithHints++;
      for (const k of ["conceptual", "procedural"]) {
        const t = p.hints[k]?.en;
        if (t) {
          hintCount++;
          hintTexts.set(t, (hintTexts.get(t) || 0) + 1);
        }
      }
    } else if (!["gen", "table", "line", "numeric"].includes(p.type)) {
      problemsWithoutHints++;
      noHints.push(p.id);
    }
    if (p.type === "explain") explainNoFeedback++;
  }
}
const repeatedWhy = [...whyTexts.entries()].filter(([, n]) => n > 1);
out.feedback = {
  staticDistractors: choiceDistractors,
  distractorTagged,
  distractorWithWhy,
  distinctWhyTexts: whyTexts.size,
  whyTextsReusedAcrossProblems: repeatedWhy.length,
  distractorsSharingReusedWhy: repeatedWhy.reduce((a, [, n]) => a + n, 0),
  hintCount,
  distinctHintTexts: hintTexts.size,
  explainItems: explainNoFeedback,
  authoredProblemsMissingHints: problemsWithoutHints,
  taxonomyTagCount: Object.keys(taxonomy.taxonomy || {}).length,
};

// 3. Generator variety: distinct stems across seeds -----------------------------------------
const gens = {};
const specs = new Set();
for (const id of lessons) {
  const d = load(`data/practice/${id}.json`);
  if (d.similar) specs.add(d.similar);
}
for (const spec of specs) {
  const stems = new Set();
  const ans = new Set();
  let leakDistractorsUntagged = 0;
  let n = 0;
  for (let s = 1; s <= 300; s++) {
    try {
      const p = generate(spec, s * 7919);
      stems.add(p.stem?.en);
      ans.add(String(p.answer));
      for (const dd of p.distractors || []) if (!dd.tag) leakDistractorsUntagged++;
      n++;
    } catch (e) {
      gens[spec] = { error: String(e.message).slice(0, 80) };
    }
  }
  if (!gens[spec])
    gens[spec] = {
      variants: stems.size,
      distinctAnswers: ans.size,
      untaggedDistractors: leakDistractorsUntagged,
      samples: n,
    };
}
out.generators = {
  count: Object.keys(GENERATORS).length,
  specsUsed: specs.size,
  minDistinctStems: Math.min(...Object.values(gens).map((g) => g.variants ?? 1e9)),
  perSpec: gens,
};

// 4. Translation consistency (lexicon check) ------------------------------------------------
// EN term -> groups of acceptable ES renderings. A lesson that uses >1 group for one EN term is flagged.
const LEX = {
  "sparkling water": [
    /agua mineral/i,
    /agua con gas/i,
    /agua gaseosa/i,
    /soda/i,
    /agua carbonatada/i,
  ],
  scoop: [/cucharada/i, /\bmedidas?\b/i, /cucharón|cucharones/i, /porci[oó]n/i, /bola/i],
  cup: [/\btazas?\b/i, /\bvasos?\b/i],
  recipe: [/receta/i],
  ratio: [/raz[oó]n/i, /proporci[oó]n/i],
  rate: [/\btasa\b/i, /\bvelocidad\b/i, /raz[oó]n/i],
  "unit rate": [/tasa unitaria/i, /raz[oó]n unitaria/i, /tasa por unidad/i],
  percent: [/porcentaje/i, /por ciento/i],
  equivalent: [/equivalente/i],
  fraction: [/fracci[oó]n/i],
  quotient: [/cociente/i],
  "tape diagram": [/diagrama de cinta/i, /cinta/i, /diagrama de barras/i],
  "double number line": [/recta num[eé]rica doble/i, /doble recta num[eé]rica/i],
  "ratio table": [/tabla de razones/i, /tabla de proporciones/i],
  juice: [/jugo/i, /zumo/i],
  pizza: [/pizza/i],
  dollar: [/d[oó]lar/i],
  student: [/estudiante/i, /alumno/i],
  mix: [/mezcla/i],
};
function walkPairs(node, acc) {
  if (Array.isArray(node)) return node.forEach((n) => walkPairs(n, acc));
  if (node && typeof node === "object") {
    if (typeof node.en === "string" && typeof node.es === "string") acc.push(node);
    for (const v of Object.values(node)) walkPairs(v, acc);
  }
}
const tconf = [];
for (const id of lessons) {
  const pairs = [];
  walkPairs(load(`data/practice/${id}.json`), pairs);
  walkPairs(load(`data/family/${id}.json`), pairs);
  for (const [term, groups] of Object.entries(LEX)) {
    const enRe = new RegExp(`\\b${term}s?\\b`, "i");
    const hits = new Array(groups.length).fill(0);
    for (const pr of pairs) {
      if (!enRe.test(pr.en)) continue;
      groups.forEach((g, i) => {
        if (g.test(pr.es)) hits[i]++;
      });
    }
    const used = hits.map((h, i) => (h ? i : -1)).filter((i) => i >= 0);
    // ratio/rate overlap legitimately uses raz[oó]n; only flag if >1 distinct group beyond that
    if (used.length > 1 && !["ratio", "rate"].includes(term))
      tconf.push({ lesson: id, term, es: used.map((i) => `${groups[i]}: ${hits[i]}`) });
  }
  // generators: EN "scoops" paired with ES "cucharadas" (tablespoons) is a different measure
  for (const pr of pairs) {
    if (/\bscoops?\b/i.test(pr.en) && /cucharada/i.test(pr.es))
      tconf.push({ lesson: id, term: "scoop->cucharada (tablespoon)", es: [pr.es.slice(0, 80)] });
  }
}
out.translation = { flagged: tconf.length, items: tconf.slice(0, 60) };

// 5. Contexts: food-only runs ---------------------------------------------------------------
const FOOD =
  /\b(recipe|cups?|juice|pizza|trail mix|lemonade|smoothie|cookies?|bak(e|ing)|flour|sugar|milk|cream|fruit|salad|soup|pancakes?|punch|snack|sandwich|scoops?)\b/i;
let foodHeavy = 0;
let foodLessons = [];
for (const id of lessons) {
  const d = load(`data/practice/${id}.json`);
  const texts = d.problems.map((p) => p.prompt?.en || "").filter(Boolean);
  const f = texts.filter((t) => FOOD.test(t)).length;
  if (texts.length && f / texts.length > 0.5) {
    foodHeavy++;
    foodLessons.push(`${id}:${f}/${texts.length}`);
  }
}
out.contexts = { lessonsOver50PctFood: foodHeavy, list: foodLessons.slice(0, 40) };

// 6. Quoted-category stems ------------------------------------------------------------------
const quoted = [];
for (const id of lessons) {
  const d = load(`data/practice/${id}.json`);
  for (const p of d.problems)
    if (p.type === "select" && /["“][^"”]+["”]/.test(p.prompt?.en || ""))
      quoted.push(`${p.id}: ${p.prompt.en}`);
}
out.quotedCategoryStems = { count: quoted.length, items: quoted.slice(0, 25) };

console.log(JSON.stringify(out, null, 2));

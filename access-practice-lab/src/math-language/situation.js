// Math Literacy Studio — Layer 0: the semantic backbone.
//
// A Situation is the structure of a word problem independent of its wording:
// what is happening, what is known, what is unknown, how the quantities relate,
// what model fits, and what a reasonable answer looks like. mls/families/*.js
// already states this directly for many families via the `structure` field
// (the `S(happening, known, unknown, relationship, model, reasonable)` shape
// used by access-practice-lab/src/mls/model.js's "word problem anatomy"
// organizer). This module is the single place that reads it, so every
// consumer (Trap Hunter, home-language bridge cards, the teacher X-ray) sees
// the same Situation instead of five reimplementations of the same optional
// chaining.
//
// Families that do not yet author a `structure` (all of g78.js and gk.js, plus
// some of g12/g34) get a best-effort ADAPTER derived only from fields the
// Problem already states (stem, ask, hints) — it never invents a known
// quantity it cannot point at in the Problem, and callers can tell the two
// apart via `source`.
import { generate, generateSet } from "../mls/families.js";

/**
 * @typedef {Object} Situation
 * @property {string} happening
 * @property {{label:string,value:string}[]} known
 * @property {string} unknown
 * @property {string} relationship
 * @property {string} model
 * @property {string} reasonable
 */

function adaptStructure(problem) {
  const stem = problem.stem?.standard || problem.stem?.plain || problem.stem?.rich || "";
  const ask = problem.ask?.standard || problem.ask?.plain || problem.ask?.rich || "";
  return {
    happening: stem,
    // Deliberately empty: free-text stem/ask carry no reliable label/value pairs
    // without NLP this engine does not have, and a guessed "known" quantity is
    // worse than none — adapter consumers must read `unknown`/`happening` instead.
    known: [],
    unknown: ask,
    relationship: problem.hints?.conceptual || "",
    model: problem.visual?.kind || "none",
    reasonable: problem.hints?.procedural || "",
  };
}

/**
 * One Problem plus its Situation. Same arguments always return the same pair
 * (generate() is itself deterministic; this adds no randomness).
 * @returns {{problem: object, situation: Situation, source: "native"|"adapter"}}
 */
export function situationFor(familyId, params = {}, opts = {}) {
  const problem = generate(familyId, params, opts);
  const native = !!problem.structure;
  const situation = native ? { ...problem.structure } : adaptStructure(problem);
  return { problem, situation, source: native ? "native" : "adapter" };
}

/** n distinct Situations for the same family/params, seeds drawn upward from `seed` (mirrors generateSet). */
export function situationSetFor(familyId, params, opts = {}) {
  const problems = generateSet(familyId, params, opts);
  return problems.map((problem) => {
    const native = !!problem.structure;
    return {
      problem,
      situation: native ? { ...problem.structure } : adaptStructure(problem),
      source: native ? "native" : "adapter",
    };
  });
}

/**
 * Known trap types for a Problem: the family author's own tagged distractors
 * (mls/families/*.js's `distr()` helper — `{text, misconception}` pairs).
 * Surfaced, never invented: F1 (Trap Hunter) reads this instead of generating
 * its own wrong answers, so every trap in the product traces to a human-authored
 * misconception tag.
 */
export function trapsFor(problem) {
  return (problem.distractors || []).map((d) => ({ text: d.text, misconception: d.misconception }));
}

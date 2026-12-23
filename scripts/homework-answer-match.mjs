// Homework pages are standalone HTML with a classic (non-module) inline
// script, so they cannot `import` the site-wide answer matcher — but they must
// not carry a second, divergent copy of the grading rules either. This inlines
// `engine/core/answer-match.js` verbatim at generate time, wrapped in an IIFE
// so its helper names (`norm`, `numberOf`, …) cannot collide with the other
// inline scripts on the page.
//
// Consumers call `NTAnswerMatch.isRight(studentValue, correctValue)`.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
export const ANSWER_MATCH_SOURCE_PATH = join(HERE, "..", "engine", "core", "answer-match.js");

const EXPORTED = ["norm", "numberOf", "stripLabel", "numericValue", "isRight", "fullerFormHint"];

const readInlined = (path) => readFileSync(path, "utf8").replace(/^export\s+/gm, "");
const source = readInlined(ANSWER_MATCH_SOURCE_PATH);
// The row-variable rule is shared with the lesson-page table (engine/components/fill-table.js).
const variableSource = readInlined(join(HERE, "..", "engine", "core", "answer-variable.js"));

// Homework tables may show both equivalent numeric forms (5/2 = 2 1/2)
// or ask for an inequality. Preserve the shared matcher's other contracts,
// including refusing an incomplete bare number for an inequality.
// A table cell also passes its row: accept lists other correct forms, and givens
// is what the row already prints, which is never an answer on its own.
const HOMEWORK_EQUIVALENCES = String.raw`
const sharedIsRight = isRight;
const comparisonSymbols = (value) => String(value ?? "")
  .replace(/>=/g, "≥").replace(/<=/g, "≤");
function simpleComparison(value) {
  const text = norm(comparisonSymbols(value));
  const parts = text.match(/^(.+?)([<>≤≥])(.+)$/);
  if (!parts) return null;
  const [, left, operator, right] = parts;
  const variable = /^[a-z][a-z0-9]?$/;
  const leftNumber = numericValue(left), rightNumber = numericValue(right);
  if (variable.test(left) && rightNumber != null) {
    return { variable: left, operator, boundary: rightNumber };
  }
  if (variable.test(right) && leftNumber != null) {
    return { variable: right, operator: {">":"<", "<":">", "≥":"≤", "≤":"≥"}[operator], boundary: leftNumber };
  }
  return null;
}
// The algebra check reads every letter as a variable, so words must never reach it: it calls "VI" equal to "IV".
function sameAlgebra(a, b) {
  // The algebra check ignores spaces, so "2 1/2" is written out as a sum first.
  // (x+3)6 is a product too; the check only reads it with the times sign written.
  const readable = (value) => String(value)
    .replace(/(\d+)\s+(\d+)\s*\/\s*(\d+)/g, "($1+$2/$3)")
    .replace(/\)(?=\s*[0-9])/g, ")*");
  return typeof window !== "undefined" && typeof window.__hwAlgEq === "function" &&
    !/[a-z]{2}|\d\s+\d/i.test(readable(a) + "," + readable(b)) &&
    window.__hwAlgEq(readable(a), readable(b));
}
// One-word graph choices, and the longer way a family writes the same choice.
const choicePhrases = [
  [/^(open|abierto)$/, /^(an?)?open(circle|dot)$|^(un)?(circulo|punto)(abierto|vacio)$/],
  [/^(closed|cerrado)$/, /^a?(closed|filled|filledin|solid)(circle|dot)$|^(un)?(circulo|punto)(cerrado|relleno)$/],
  [/^(left|izquierda)$/, /^totheleft$|^(a|hacia)laizquierda$/],
  [/^(right|derecha)$/, /^totheright$|^(a|hacia)laderecha$/],
];
function sameChoice(typed, target) {
  return choicePhrases.some(([word, phrase]) => word.test(tightForm(target)) && phrase.test(tightForm(typed)));
}
function equivalentHomeworkAnswer(input, answer) {
  const typed = comparisonSymbols(input), target = comparisonSymbols(answer);
  if (sharedIsRight(typed, target) || sameChoice(typed, target)) return true;
  if (sameAlgebra(typed, target)) return true;
  const typedComparison = simpleComparison(typed), targetComparison = simpleComparison(target);
  if (typedComparison && targetComparison) {
    return typedComparison.variable === targetComparison.variable &&
      typedComparison.operator === targetComparison.operator &&
      Math.abs(typedComparison.boundary - targetComparison.boundary) < 1e-9;
  }
  // Only treat an authored equality as a numeric equivalence when every
  // side is numeric and equal. Never split or repair the student's input.
  if (!target.includes("=")) return false;
  const values = target.split("=").map((part) => numericValue(stripLabel(part.trim())));
  if (values.length < 2 || values.some((value) => value == null || Math.abs(value - values[0]) >= 1e-9)) return false;
  const studentValue = numericValue(stripLabel(typed));
  return studentValue != null && Math.abs(studentValue - values[0]) < 1e-9;
}
// Spacing and case never matter here, and no unit is stripped: "5" is not "5n".
// A space between two digits stays: "2 1/2" is not "21/2".
function tightForm(value) {
  return norm(comparisonSymbols(value)).replace(/(\d) (?=\d)/g, "$1|").replace(/\s+/g, "");
}
// How an expression is written: bracketed, wrapped whole in brackets, and its count of top-level terms.
function writtenForm(value) {
  // "+ (-5y)" is one way to write "- 5y": no bracketing of its own.
  const text = tightForm(value).replace(/\+\((-(?:\d+(?:\.\d+)?)?[a-z]?)\)(?=$|[+\-=)])/g, "+$1");
  let depth = 0, terms = 1, wrapped = text.startsWith("(");
  for (let i = 0; i < text.length; i++) {
    const c = text.charAt(i);
    if (c === "(") depth++;
    else if (c === ")") { depth--; if (depth === 0 && i < text.length - 1) wrapped = false; }
    // A sign that follows an operator ("+ -5y") is not another term.
    else if (depth === 0 && i > 0 && (c === "+" || c === "-") && !"+-/^=(".includes(text.charAt(i - 1))) terms++;
  }
  return [text.includes("("), wrapped, terms].join();
}
function isRowAnswer(input, keys, row) {
  const typed = tightForm(input);
  const accept = row.accept || [], givens = row.givens || [];
  if (keys.concat(accept).some((value) => tightForm(value) === typed)) return true;
  if (givens.some((given) => tightForm(given) === typed)) return false;
  if (lacksRowVariable(input, keys, givens)) return false;
  // A rewrite task prints an expression equal to the answer, so a reshuffled copy of it is not the rewrite.
  const rewritten = (form) =>
    !givens.some((given) => sameAlgebra(given, form)) || writtenForm(input) === writtenForm(form);
  if (accept.some((value) => sameAlgebra(comparisonSymbols(input), value) && rewritten(value))) return true;
  // A key with two equations is two pieces of work: one side of it ("11") is not the answer.
  return keys.some((key) =>
    String(key).split("=").length < 3 && equivalentHomeworkAnswer(input, key) && rewritten(key));
}
isRight = (input, answer, row) => {
  if (answer == null || !String(input ?? "").trim()) return false;
  const keys = (Array.isArray(answer) ? answer : [answer]).filter((value) => value != null && value !== "");
  if (row) return isRowAnswer(input, keys, row);
  return keys.some((value) => equivalentHomeworkAnswer(input, value));
};
`;

// A backtick or "${" in either module would break the generator's template
// literals downstream; fail loudly rather than emit a corrupted page.
if (/[`]|\$\{/.test(source + variableSource)) {
  throw new Error(
    "answer-match.js or answer-variable.js now contains a backtick or ${ — it can no longer be inlined verbatim into homework HTML.",
  );
}

// This text lands inside every homework page, where `audit:homework` decides
// which topic the page's visual explainer is about by grepping the whole
// document. A literal superscript power in a comment reads as "this page shows
// an exponents visual" and knocked all 8 Unit 7 equation/inequality lessons out
// of alignment. Keep the matcher's prose free of those signals.
const AUDIT_TOPIC_SIGNALS =
  /Base = \d · Exponent|introduction-to-exponents|2³|Multiply 2 three times/i;
if (AUDIT_TOPIC_SIGNALS.test(source + variableSource)) {
  throw new Error(
    "answer-match.js contains text that audit:homework reads as an exponents visual. " +
      "Write powers as 2^3 rather than with a superscript glyph.",
  );
}

// `indent` is the column the block sits at in its host file. Homework pages
// drop it at the top level of an inline script (0); the Study Pack engine puts
// it inside an IIFE (2). Getting this right matters because the host file is
// then formatted by Biome, and a mis-indented generated block fails
// `npm run check`.
export function answerMatchBlock(indent = 0, includeHomework = true) {
  const pad = " ".repeat(indent);
  const body = (
    includeHomework ? [source, variableSource, HOMEWORK_EQUIVALENCES].join("\n") : source
  )
    .split("\n")
    .map((line) => (line ? `${pad}  ${line}` : line))
    .join("\n");
  return [
    `${pad}// ── Shared answer matcher — generated from engine/core/answer-match.js.`,
    `${pad}// Do not edit here; edit that file and re-run the generator that emits it.`,
    `${pad}var NTAnswerMatch = (function () {`,
    body,
    `${pad}  return { ${EXPORTED.join(", ")} };`,
    `${pad}})();`,
  ].join("\n");
}

export const ANSWER_MATCH_JS = answerMatchBlock(0);

// Other consumers keep the shared engine contract without homework-only extensions.
export const CORE_ANSWER_MATCH_JS = answerMatchBlock(0, false);

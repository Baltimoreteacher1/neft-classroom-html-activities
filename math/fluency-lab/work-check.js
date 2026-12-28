// "Check my work": judges each written line on its own terms and names the likely mistake. Pure (no DOM). It reads
// lines with the Step Lab's engine (mixed numbers, ÷ and /), so a verdict and its diagnosis come from one parser.
// A true side calculation is never marked wrong, and anything it cannot read is left alone.
import { evalRPN, parseLine } from "../../engine/core/step-diagnosis-engine.js";
import { diagnoseStep } from "../../engine/core/step-diagnosis.js";
import { stepNudge } from "../../engine/core/step-diagnosis-nudges.js";

const SUPERSCRIPTS = "⁰¹²³⁴⁵⁶⁷⁸⁹";

// Student notation -> what the engine reads correctly: whole superscript runs and negative exponents are bracketed
// and a spaced x between numbers is "times". A spaced slash is division only beside a fraction on a line with no ÷
// (otherwise "3 / 4 ÷ 1 / 2" would lose its fraction bars). `minusTimes: false` reads "8 x -9" as 8x - 9.
export const clean = (line, { minusTimes = true } = {}) => {
  let text = String(line ?? "")
    .replace(/(\d),(?=\d{3}(?!\d))/g, "$1")
    .replace(/[−–]/g, "-")
    .replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (run) => `^(${[...run].map((c) => (c === "⁻" ? "-" : SUPERSCRIPTS.indexOf(c))).join("")})`)
    .replace(/\^\s*-\s*(\d+(?:\.\d+)?)/g, "^(-$1)")
    .replace(/([\d)])(\s*)x(?=\s*\d)/gi, "$1$2×")
    .replace(/([\d)])\s+x\s+(?=\(|x\b)/gi, "$1 × ");
  if (minusTimes) text = text.replace(/([\d)])\s+x\s+(?=-\d)/gi, "$1 × ");
  if (!text.includes("÷")) text = text.replace(/(\d\/\d+)\s+\/\s+/g, "$1 ÷ ").replace(/\s+\/\s+(?=\d+\/\d)/g, " ÷ ");
  return text.replace(/[?.!]+\s*$/, "").trim();
};

const close = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
const side = (text) => {
  try {
    const parsed = parseLine(text);
    return parsed.sides.length === 1 && text.trim() ? parsed : null;
  } catch {
    return null;
  }
};
const valueOf = (text) => {
  const parsed = side(text);
  if (!parsed || parsed.vars.size) return null;
  const value = evalRPN(parsed.sides[0], 0);
  return Number.isFinite(value) ? value : null;
};
const equationOf = (text) => {
  try {
    const parsed = parseLine(text);
    return parsed.sides.length === 2 && parsed.vars.size === 1 ? parsed : null;
  } catch {
    return null;
  }
};

const POINTS = [0.37, 1.91, 5.3, -4.7, 101.3];
const gap = (parsed, x) => evalRPN(parsed.sides[0], x) - evalRPN(parsed.sides[1], x);
// { slope, at0 } when left minus right is a straight line in the variable, otherwise null.
function linear(parsed) {
  const values = POINTS.map((x) => gap(parsed, x));
  if (!values.every(Number.isFinite)) return null;
  const slope = (values[1] - values[0]) / (POINTS[1] - POINTS[0]);
  const at0 = values[0] - slope * POINTS[0];
  return POINTS.every((x, i) => close(values[i], at0 + slope * x)) ? { slope, at0 } : null;
}

const isIdentity = (parsed) => {
  const line = linear(parsed);
  return Boolean(line) && Math.abs(line.slope) < 1e-12 && Math.abs(line.at0) < 1e-9;
};

// true / false when the two equations can be compared, null when they cannot.
export function sameSolutions(before, after) {
  const [p, q] = [linear(before), linear(after)];
  const flat = (l) => Math.abs(l.slope) < 1e-12;
  if (p && q) {
    if (flat(p) || flat(q)) return flat(p) && flat(q) ? (Math.abs(p.at0) < 1e-9) === (Math.abs(q.at0) < 1e-9) : false;
    return close(-p.at0 / p.slope, -q.at0 / q.slope);
  }
  // One side is linear: its single solution must satisfy the other (12 / x = 3, x^2 = 49).
  const [line, other] = p ? [p, after] : q ? [q, before] : [null, null];
  if (!line || flat(line)) return null;
  const value = gap(other, -line.at0 / line.slope);
  return Number.isFinite(value) ? Math.abs(value) < 1e-6 : null;
}

// What the problem itself gives: a number sentence to work out, or an equation to solve.
export function problemStart(question) {
  // "Solve: x + 4 = 13. Find x." -> "x + 4 = 13". Words around the math are dropped; a sentence stays unread.
  const text = clean(question)
    .replace(/^[a-z' ]+:\s*/i, "")
    .replace(/^(?:solve|find|evaluate|simplify)\s+/i, "")
    .replace(/[.,;]\s*(?:find|solve for|what is)\s+[a-z]$/i, "")
    .replace(/\s*=\s*[?□_]*$/, "")
    .replace(/[.]$/, "");
  if (equationOf(text)) return { kind: "equation", text };
  const parsed = side(text);
  return parsed ? { kind: parsed.vars.size ? "expression" : "number", text } : { kind: "none", text: "" };
}

const BINARY = /^\s*(-?\d+(?:\.\d+)?)\s*([+\-×*÷/])\s*\(?\s*(-?\d+(?:\.\d+)?)\s*\)?\s*$/;
const PLACES = ["ones", "tens", "hundreds", "thousands", "ten thousands"];
const run = (a, op, b) => (op === "+" ? a + b : op === "-" ? a - b : op === "×" || op === "*" ? a * b : a / b);

// Subtracting the smaller digit from the larger one in every column: the classic regrouping mistake.
function largerFromSmaller(a, b) {
  const width = String(a).length;
  const [x, y] = [String(a), String(b).padStart(width, "0")];
  return Number([...x].map((d, i) => Math.abs(d - y[i])).join(""));
}

// Does this sum or difference actually carry or borrow in some column?
function regroups(a, op, b) {
  for (let x = a, y = b; y > 0; x = Math.floor(x / 10), y = Math.floor(y / 10))
    if (op === "+" ? (x % 10) + (y % 10) > 9 : x % 10 < y % 10) return true;
  return false;
}

// Why `expression = claimed` is false. Returns { key, place } with key a sentence for the learner, or null.
export function numberMistake(expression, claimed) {
  const match = BINARY.exec(expression);
  if (!match) return null;
  const [a, op, b] = [Number(match[1]), match[2] === "*" ? "×" : match[2] === "/" ? "÷" : match[2], Number(match[3])];
  const right = run(a, op, b);
  const whole = Number.isInteger(a) && Number.isInteger(b) && a >= 0 && b >= 0 && Number.isInteger(right) && right >= 0 && Number.isInteger(claimed);
  let place = null;
  if (whole && op !== "÷") {
    for (let i = 0; i < PLACES.length; i += 1) {
      if (Math.floor(claimed / 10 ** i) % 10 !== Math.floor(right / 10 ** i) % 10) {
        place = PLACES[i];
        break;
      }
    }
  }
  const named = (key) => ({ key, place });
  if (claimed !== 0 && close(claimed, -right)) return named("Check the sign. Should this be above zero or below zero?");
  const additive = op === "+" || op === "-";
  const swaps = (additive ? ["+", "-", "×"] : ["+", "-", "×", "÷"]).filter((other) => other !== op);
  if (swaps.some((other) => close(claimed, run(a, other, b)))) return named("Check the operation sign. Did you do the operation the line shows?");
  if (op === "-" && whole && a >= b && claimed === largerFromSmaller(a, b))
    return named("In a column where the top digit is smaller, regroup. Do not flip the digits.");
  if (op === "×" && Number.isInteger(a) && Number.isInteger(b) && (close(Math.abs(claimed - right), Math.abs(a)) || close(Math.abs(claimed - right), Math.abs(b))))
    return named("That is one group too many or too few. Count the groups again.");
  if (right !== 0 && [10, 100, 1000].some((k) => close(claimed, right * k) || close(claimed, right / k)))
    return named("Check place value. About how big should this be?");
  if (additive && whole && regroups(a, op, b) && [10, 100, 1000].includes(Math.abs(claimed - right)))
    return named("Check the regrouping: a ten or a hundred was carried or borrowed wrong.");
  if (whole && Math.abs(claimed - right) <= 2) return named("Very close. Count that part again.");
  return place ? { key: null, place } : null;
}

// A line that only states an answer ("47", "= 47", "+3.8", "9 R 2", "x = 5"). The answer box judges answers.
const NUMBER = String.raw`\(?\s*[+-]?\s*(?:\d+(?:\.\d+)?|\.\d+)(?:(?:\s+\d+)?\/\d+)?\s*\)?`;
const ANSWER_ONLY = new RegExp(String.raw`^(?:[a-z]\s*=|=)?\s*${NUMBER}(?:\s*R\s*\d+)?(?:\s*=\s*[a-z])?$`, "i");

const REMAINDER = /^(\d+)\s*÷\s*(\d+)\s*=\s*(\d+)\s*[Rr]\s*(\d+)$/;

function numberLine(parts) {
  const values = parts.map(valueOf);
  if (values.some((v) => v === null)) return { status: "unchecked" };
  const bad = values.findIndex((v, i) => i && !close(v, values[i - 1]));
  if (bad < 0) return { status: "ok" };
  // Explain the side that was computed wrong: the one with an operation, against the number it claims.
  const [left, right] = [parts[bad - 1], parts[bad]];
  const flipped = !BINARY.test(left);
  const [expression, claimed] = flipped ? [right, values[bad - 1]] : [left, values[bad]];
  const actual = flipped ? values[bad] : values[bad - 1];
  const written = /^-?\d*\.(\d+)$/.exec(flipped ? left : right);
  if (written && Math.abs(actual - claimed) <= 0.5 * 10 ** -written[1].length + 1e-12) return { status: "rounded" };
  const division = BINARY.exec(expression);
  const wholes = division && [division[1], division[3]].every((n) => /^\d+$/.test(n));
  if (wholes && /[÷/]/.test(division[2]) && !Number.isInteger(actual) && claimed === Math.floor(actual))
    return { status: "leftover" };
  if (parts.length > 2) return { status: "wrong", key: "Each side of = must be equal. Start a new line for each step." };
  const mistake = numberMistake(expression, claimed);
  if (mistake) return { status: "wrong", ...mistake, expression, claimed };
  const tag = diagnoseStep(expression, String(claimed), "expression")?.tag;
  return { status: "wrong", nudge: stepNudge(tag), expression, claimed };
}

const sameExpression = (first, second) => {
  const [a, b] = [side(first), side(second)];
  return Boolean(a && b) && [-7 / 3, 0.5, 2, 5].every((x) => close(evalRPN(a.sides[0], x), evalRPN(b.sides[0], x)));
};

/** One verdict per non-empty line: { line, n, status: "ok"|"wrong"|"differs"|"rounded"|"leftover"|"answer"|"unchecked", key?, place?, nudge? }. */
export function checkLines(text, question) {
  const start = problemStart(question);
  let equation = start.kind === "equation" ? start.text : null;
  const given = start.kind === "number" || start.kind === "expression" ? start.text : null;
  let previous = given;
  let above = null;
  const results = [];
  for (const [index, raw] of String(text ?? "").split("\n").entries()) {
    const line = clean(raw);
    if (!line) continue;
    const add = (result) => results.push({ line: raw.trim(), n: index + 1, ...result });
    if (ANSWER_ONLY.test(line)) {
      add({ status: "answer" });
      continue;
    }
    const remainder = REMAINDER.exec(line);
    if (remainder) {
      const [a, b, q, r] = remainder.slice(1).map(Number);
      if (r >= b) add({ status: "wrong", key: "What is left must be smaller than the divisor. One more group fits." });
      else add(q * b + r === a ? { status: "ok" } : { status: "wrong", key: "Multiply the quotient by the divisor, then add the remainder. Does it give the number you started with?" });
      continue;
    }
    if (/[a-z]{2,}|[%≈<>]/i.test(line) || /\.\.|…/.test(raw)) {
      add({ status: "unchecked" });
      continue;
    }
    const parts = line.split("=").map((part) => part.trim());
    // "8 x -9 = 79" may be 8 × (-9) or 8x - 9: the reading that keeps the equation's answer counts.
    const asVariable = equation && equationOf(clean(raw, { minusTimes: false }));
    if (asVariable && sameSolutions(parseLine(equation), asVariable) === true) {
      // The next line is judged and hinted against this one. An identity (4x ÷ 4 = x) is not a new equation.
      if (!isIdentity(asVariable)) equation = clean(raw, { minusTimes: false });
      add({ status: "ok" });
      continue;
    }
    const variable = /[a-z]/i.test(line);
    if (variable && parts.length === 2) {
      const next = equationOf(line);
      // "4x ÷ 4 = x" is true for every x: a simplifying step, not a new equation.
      if (next && equation && isIdentity(next)) {
        add({ status: "ok" });
        continue;
      }
      const same = next && equation ? sameSolutions(parseLine(equation), next) : null;
      if (same === null) add({ status: "unchecked" });
      else if (same) {
        equation = line;
        add({ status: "ok" });
      } else add({ status: "wrong", nudge: stepNudge(diagnoseStep(equation, line, "equation")?.tag), key: "This line changes the answer to the equation. Do the same thing to both sides." });
      continue;
    }
    // A step may follow the line above or the problem itself (side calculations come in between).
    const targets = [previous, given, above].filter(Boolean);
    if (parts.length > 1) {
      // "= 40 + 7" continues whichever of those it equals.
      if (!parts[0]) parts[0] = targets.find((target) => sameExpression(target, parts[1])) ?? targets[0] ?? "";
      const result = numberLine(parts);
      if (result.status === "ok") previous = parts.at(-1);
      add(result);
      continue;
    }
    // A line with no equals sign is a rewrite.
    if (!side(line) || !targets.length) {
      add({ status: "unchecked" });
      continue;
    }
    const same = targets.some((target) => sameExpression(target, line));
    above = line;
    if (same) previous = line;
    add(same ? { status: "ok" } : { status: "differs" });
  }
  return results;
}

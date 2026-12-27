// "Check my work": judges each written line on its own terms and names the likely mistake. Pure (no DOM). It reads
// lines with the Step Lab's engine (mixed numbers, ÷ and /), so a verdict and its diagnosis come from one parser.
// A true side calculation is never marked wrong, and anything it cannot read is left alone.
import { eqEquivalent, evalRPN, parseLine } from "../../engine/core/step-diagnosis-engine.js";
import { diagnoseStep } from "../../engine/core/step-diagnosis.js";
import { stepNudge } from "../../engine/core/step-diagnosis-nudges.js";

export const clean = (line) =>
  String(line ?? "")
    .replace(/(\d),(?=\d{3}(?!\d))/g, "$1")
    .replace(/[−–]/g, "-")
    .replace(/(\d\s*)x(\s*\d)/g, "$1×$2")
    .replace(/[?.!]+\s*$/, "")
    .trim();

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
  const swaps = ["+", "-", "×", "÷"].filter((other) => other !== op);
  if (swaps.some((other) => close(claimed, run(a, other, b)))) return named("Check the operation sign. Did you do the operation the line shows?");
  if (op === "-" && whole && a >= b && claimed === largerFromSmaller(a, b))
    return named("In a column where the top digit is smaller, regroup. Do not flip the digits.");
  if (op === "×" && (close(Math.abs(claimed - right), Math.abs(a)) || close(Math.abs(claimed - right), Math.abs(b))))
    return named("That is one group too many or too few. Count the groups again.");
  if (right !== 0 && [10, 100, 1000].some((k) => close(claimed, right * k) || close(claimed, right / k)))
    return named("Check place value. About how big should this be?");
  if ((op === "+" || op === "-") && [10, 100, 1000].includes(Math.abs(claimed - right)))
    return named("Check the regrouping: a ten or a hundred was carried or borrowed wrong.");
  if (whole && Math.abs(claimed - right) <= 2) return named("Very close. Count that part again.");
  return place ? { key: null, place } : null;
}

// A line that only states an answer ("47", "-5", "x = 5"). The answer box judges answers, not this checker.
const ANSWER_ONLY = /^(?:[a-z]\s*=\s*)?-?\d+(?:\.\d+)?(?:(?:\s+\d+)?\/\d+)?(?:\s*=\s*[a-z])?$/i;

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
  const mistake = numberMistake(expression, claimed);
  if (mistake) return { status: "wrong", ...mistake, expression, claimed };
  const tag = diagnoseStep(expression, String(claimed), "expression")?.tag;
  return { status: "wrong", nudge: stepNudge(tag), expression, claimed };
}

/** One verdict per non-empty line: { line, n, status: "ok"|"wrong"|"differs"|"answer"|"unchecked", key?, place?, nudge? }. */
export function checkLines(text, question) {
  const start = problemStart(question);
  let equation = start.kind === "equation" ? start.text : null;
  let previous = start.kind === "number" || start.kind === "expression" ? start.text : null;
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
    if (/[a-z]{2,}|[%≈<>]/i.test(line)) {
      add({ status: "unchecked" });
      continue;
    }
    const parts = line.split("=").map((part) => part.trim());
    const variable = /[a-z]/i.test(line);
    if (variable && parts.length === 2) {
      const next = equationOf(line);
      if (!next || !equation) {
        add({ status: "unchecked" });
        continue;
      }
      if (eqEquivalent(parseLine(equation), next)) {
        equation = line;
        add({ status: "ok" });
      } else add({ status: "wrong", nudge: stepNudge(diagnoseStep(equation, line, "equation")?.tag), key: "This line changes the answer to the equation. Do the same thing to both sides." });
      continue;
    }
    if (parts.length > 1) {
      // "= 47" continues the line above.
      if (!parts[0] && previous) parts[0] = previous;
      const result = numberLine(parts);
      if (result.status === "ok") previous = parts.at(-1);
      add(result);
      continue;
    }
    // A line with no equals sign is a rewrite of the line above.
    const now = side(line);
    const before = previous && side(previous);
    if (!now || !before) {
      add({ status: "unchecked" });
      continue;
    }
    const probes = [-7 / 3, 0.5, 2, 5];
    const same = probes.every((x) => close(evalRPN(now.sides[0], x), evalRPN(before.sides[0], x)));
    if (same) previous = line;
    add(same ? { status: "ok" } : { status: "differs" });
  }
  return results;
}

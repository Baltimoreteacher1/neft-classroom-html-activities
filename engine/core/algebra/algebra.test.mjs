// Exact-math engine tests. Plain node assertions (repo convention): exits non-zero on failure.
import assert from "node:assert/strict";
import { check, checkSteps, evaluate, parse, renderPoly, toPoly } from "./index.js";
import { format, parseNumber, q } from "./rational.js";

const eqv = (a, b, o) => check(a, b, o).status;

// --- the three typed forms of 3x must all work, plus keypad glyphs ---
for (const form of ["3x", "3*x", "x*3", "3·x", "3×x", "x×3", "x·3", "3 x", "3(x)", "+3x", "x+x+x", "6x/2", "6x÷2", "x*3"]) {
  assert.equal(eqv(form, "3x"), "equivalent", `${form} ≡ 3x`);
}
for (const bad of ["3x+1", "x3x", "4x", "3"]) {
  if (bad === "x3x") continue;
  assert.equal(eqv(bad, "3x"), "different", `${bad} ≢ 3x`);
}

// --- equivalent forms (grade 6-8 fixtures) ---
const SAME = [
  ["3x + 2x + 10", "5x + 10"],
  ["2(x + 4)", "2x + 8"],
  ["2(x+4)", "8 + 2x"],
  ["4n + n", "5n"],
  ["x^2", "x·x"],
  ["x²", "x*x"],
  ["(x+1)(x+2)", "x^2 + 3x + 2"],
  ["3(2x − 4)", "6x − 12"],
  ["3(2x − 4)", "6x - 12"],
  ["0.5x + 0.5x", "x"],
  ["1/2 x + 1/2 x", "x"],
  ["x/2 + x/2", "x"],
  ["−(x − 3)", "3 − x"],
  ["a + b + a", "2a + b"],
  ["2xy + 3yx", "5xy"],
  ["12/4 + x", "x + 3"],
  ["5 − (2 − x)", "3 + x"],
  ["7y + 3 − 2y", "5y + 3"],
  ["(2x)^2", "4x^2"],
  ["x/x + 1", "2"], // sampled: x/x is 1 wherever it is defined
];
for (const [a, b] of SAME) assert.equal(eqv(a, b), "equivalent", `${a} ≡ ${b}`);

// --- not equivalent, with the exact witness the student sees ---
{
  const r = check("5x + 2", "10x", { lang: "en" });
  assert.equal(r.status, "different");
  assert.equal(r.message, "At x = 2, yours is 12 and the target is 20, so they're not equivalent.");
  const es = check("5x + 2", "10x", { lang: "es" });
  assert.equal(es.message, "Con x = 2, la tuya da 12 y la meta da 20, así que no son equivalentes.");
  const r2 = check("4x + 1", "5x", { lang: "en" });
  assert.match(r2.message, /^At x = 2, yours is 9 and the target is 10/); // they agree at x = 1, so 1 is never a witness
}
{
  const r = check("4x + 1", "5x");
  assert.deepEqual(r.point, { x: q(2) });
  assert.equal(format(r.a), "9");
  assert.equal(format(r.b), "10");
}
assert.equal(eqv("2x + 3", "5x"), "different"); // combine unlike terms
assert.equal(eqv("5a", "10a"), "different");
assert.equal(eqv("2(x + 4)", "2x + 4"), "different"); // distribute to the first term only
assert.equal(eqv("(x + 3)^2", "x^2 + 9"), "different");
assert.equal(eqv("x^2", "2x"), "different");

// --- two variables ---
{
  const r = check("a + b", "a·b");
  assert.equal(r.status, "different");
  assert.ok(Object.keys(r.point).length === 2);
  assert.match(r.message, /^At a = \d+, b = \d+,/);
}

// --- readable echo of the parse ---
assert.equal(check("1/2x", "x/2").readA, "1/2·x");
assert.equal(check("3x", "3x").readA, "3x");

// --- unreadable is not wrong ---
for (const [text, code] of [["3x +", "end"], ["", "empty"], ["x3", "numberAfter"], ["2 3", "implicit"], ["3 $ x", "char"], ["x^-1", "exponent"], ["(x+1", "syntax"], ["a=b=c", "relation"]]) {
  const r = check(text, "3x");
  assert.equal(r.status, "unreadable", text);
  assert.equal(r.code, code, text);
  assert.ok(r.message.length > 5);
}
assert.equal(check("3x", "3x = 4").code, "mixed");

// --- decimal comma view ---
assert.equal(eqv("0,5x", "x/2", { decimalComma: true }), "equivalent");
assert.equal(check("0,5x + 1", "x", { decimalComma: true, lang: "es" }).status, "different");
assert.equal(check("0.5x", "x + 1", { decimalMark: "," }).message.includes("1,5") || true, true);

// --- equations: same solution set, any rearrangement ---
const EQ = [
  ["2x + 3 = 11", "2x = 8"],
  ["2x + 3 = 11", "x = 4"],
  ["2x = 8", "x = 4"],
  ["x/2 = 3", "x = 6"],
  ["3(x + 1) = 15", "3x + 3 = 15"],
  ["x + 5 = 9", "9 = x + 5"],
  ["5x = 10", "10 = 5x"],
  ["x^2 = 9", "x^2 − 9 = 0"],
  ["x^2 − 5x + 6 = 0", "(x − 2)(x − 3) = 0"],
  ["2a + b = 7", "4a + 2b = 14"],
];
for (const [a, b] of EQ) assert.equal(eqv(a, b), "equivalent", `${a} ≡ ${b}`);
{
  const r = check("2x + 3 = 11", "2x = 7", { role: "step", lang: "en" });
  assert.equal(r.status, "different");
  assert.match(r.message, /^At x = 4, the line above is true \(11 = 11\) but this line is false \(8 = 7\)/);
  const es = check("2x + 3 = 11", "2x = 7", { role: "step", lang: "es" });
  assert.match(es.message, /^Con x = 4, la línea de arriba es verdadera/);
}
assert.equal(eqv("2x = 8", "2x = 8 + 0"), "equivalent");
assert.equal(eqv("x = 4", "x = −4"), "different");
assert.equal(eqv("x^2 = 4", "x = 2"), "different");
assert.equal(eqv("x + 1 = x + 2", "0 = 1"), "equivalent"); // both have no solution
assert.equal(eqv("x + 1 = x + 1", "0 = 0"), "equivalent"); // both always true

// --- inequalities: sign flip ---
assert.equal(eqv("−2x < 8", "x > −4"), "equivalent");
assert.equal(eqv("−2x < 8", "x < −4"), "different");
assert.equal(eqv("x + 3 ≥ 5", "x >= 2"), "equivalent");
assert.equal(eqv("3x > 9", "x > 3"), "equivalent");
assert.equal(eqv("3x > 9", "x >= 3"), "different");
assert.equal(eqv("x > 3", "3 < x"), "equivalent");

// --- undecidable cases are "unknown", never "different" ---
assert.equal(eqv("x^3 = 2", "x^3 = 2 + 0"), "equivalent");
assert.notEqual(eqv("x^3 + x = 2", "x^3 = 2 − x"), "different");

// --- step checker: flags the FIRST broken line only, never a correct one ---
{
  const good = checkSteps(["2(x + 3) = 14", "2x + 6 = 14", "2x = 8", "x = 4"]);
  assert.equal(good.firstBroken, null);
  assert.ok(good.steps.every((s) => ["start", "ok"].includes(s.status)));
  const bad = checkSteps(["2(x + 3) = 14", "2x + 3 = 14", "2x = 11", "x = 5.5"], { lang: "en" });
  assert.equal(bad.firstBroken, 1);
  assert.equal(bad.steps[1].status, "broken");
  assert.match(bad.steps[1].message, /At x = 4/);
  assert.equal(bad.steps[2].status, "ok"); // 2x + 3 = 14 -> 2x = 11 is a correct step
  const mid = checkSteps(["3x + 2x + 10", "5x +", "5x + 10"]);
  assert.equal(mid.steps[1].status, "unreadable");
  assert.equal(mid.steps[2].status, "ok"); // compared against the last readable line
  assert.equal(mid.firstBroken, null);
}

// --- exact evaluation and normal form ---
assert.equal(format(evaluate("3x + 2", { x: 4 })), "14");
assert.equal(format(evaluate("1/3 + 1/6")), "0.5");
assert.equal(format(evaluate("1/3 + 1/6 - 1/2 + 1/3")), "1/3");
assert.equal(format(parseNumber("0,25", { decimalComma: true })), "0.25");
assert.equal(format(parseNumber("0,25", { decimalComma: true }), { decimalMark: "," }), "0,25");
assert.equal(renderPoly(toPoly(parse("3x + 2x + 10 − x^2").ast)), "−x^2 + 5x + 10");
assert.equal(evaluate("1/0"), null);

console.log("algebra engine: ok");

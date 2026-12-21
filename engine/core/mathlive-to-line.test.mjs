#!/usr/bin/env node
/* MathLive LaTeX -> the text line the Step Lab reader understands. Each case also
 * runs the result through the real reader so the spelling is proven, not assumed. */
import assert from "node:assert/strict";
import test from "node:test";
import { evalRPN, parseLine } from "./step-diagnosis-engine.js";
import { latexToLine } from "./mathlive-to-line.js";

const val = (latex, x = 0) => evalRPN(parseLine(latexToLine(latex)).sides[0], x);

test("fractions keep the reader's precedence", () => {
  assert.equal(latexToLine("\\frac{3}{4}\\div\\frac{1}{8}"), "3/4 ÷ 1/8");
  assert.equal(val("\\frac{3}{4}\\div\\frac{1}{8}"), 6);
  assert.equal(latexToLine("\\frac{x+1}{2}"), "(x + 1)/2");
  assert.equal(val("\\frac{x+1}{2}", 5), 3);
  assert.equal(latexToLine("2\\times\\frac{3}{4}"), "2 × (3/4)");
  assert.equal(val("2\\times\\frac{3}{4}"), 1.5);
  assert.equal(latexToLine("\\dfrac{1}{2}"), "1/2");
});

test("exponents", () => {
  assert.equal(latexToLine("x^{2}"), "x^2");
  assert.equal(latexToLine("x^2"), "x^2");
  assert.equal(val("3^{2}+4"), 13);
  assert.equal(latexToLine("2^{x+1}"), "2^(x + 1)");
  assert.equal(val("x^{2}", 3), 9);
  assert.equal(val("-x^{2}", 3), -9);
});

test("mixed numbers become the reader's 'a b/c' spelling", () => {
  assert.equal(latexToLine("2\\frac{1}{2}"), "2 1/2");
  assert.equal(val("2\\frac{1}{2}"), 2.5);
  assert.equal(val("2\\frac{1}{2}+1\\frac{1}{4}"), 3.75);
  // a letter before a fraction is multiplication, not a mixed number
  assert.equal(latexToLine("x\\frac{1}{2}"), "x(1/2)");
});

test("operators and equations", () => {
  assert.equal(latexToLine("3x+6=18"), "3x + 6 = 18");
  assert.equal(latexToLine("4\\cdot5+3^{2}"), "4 × 5 + 3^2");
  assert.equal(val("4\\cdot5+3^{2}"), 29);
  assert.equal(latexToLine("\\left(x+2\\right)\\times3"), "(x + 2) × 3");
  assert.equal(latexToLine("-x+5"), "-x + 5");
  assert.equal(parseLine(latexToLine("3x+6=18")).sides.length, 2);
});

test("inequalities are spelled with ≤ ≥ < >; the reader still refuses them (unchanged)", () => {
  assert.equal(latexToLine("x\\ge3"), "x ≥ 3");
  assert.equal(latexToLine("2x+1\\le7"), "2x + 1 ≤ 7");
  assert.equal(latexToLine("x<5"), "x < 5");
  assert.equal(latexToLine("x>-2"), "x > -2");
  assert.throws(() => parseLine(latexToLine("x\\ge3")), { message: "symbol" });
});

test("what it cannot spell reaches the reader as an unreadable symbol", () => {
  assert.throws(() => parseLine(latexToLine("\\sqrt{9}")), { message: "symbol" });
  assert.equal(latexToLine(""), "");
  assert.equal(latexToLine(undefined), "");
  assert.equal(latexToLine("\\placeholder{}"), "");
});

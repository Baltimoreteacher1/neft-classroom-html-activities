import assert from "node:assert/strict";
import { balanceEquation, wholeFraction, wholeOperation } from "./operation-shape.js";

const item = (question, answer, skill) => ({ question, answers: [String(answer)], displayAnswer: String(answer), skill });

// A whole problem, and only a whole problem, is read.
assert.deepEqual(wholeOperation(item("9 × 7 = ?", 63)), { a: 9, op: "×", b: 7 });
assert.deepEqual(wholeOperation(item("6 − 5 = ?", 1)), { a: 6, op: "-", b: 5 });
assert.deepEqual(wholeOperation(item("What is 4 + 4?", 8)), { a: 4, op: "+", b: 4 });
for (const [question, answer] of [
  ["39 − 9 × 4 = ?", 3],
  ["24.5 ÷ 5 = ?", 4.9],
  ["6.9 × 7.4 = ?", 51.06],
  ["4/9 × 8/10 = ?", "16/45"],
  ["3/8 ÷ 6/8 = ?", "1/2"],
  ["Volume of a rectangular prism: 5 × 2 × 5?", 50],
]) assert.equal(wholeOperation(item(question, answer, { strand: "Multiplication" })), null, question);

// The graded answer has to be what the card would show.
assert.equal(wholeOperation(item("7 × 6 = ?", 40)), null);
assert.deepEqual(wholeOperation(item("Sam has 12 apples and gets 5 more. How many now?", 17, { op: "add" })), { a: 12, op: "+", b: 5 });
assert.equal(wholeOperation(item("Sam has 12 apples and gives 5 away. How many now?", 7, { op: "add" })), null);
assert.deepEqual(wholeOperation(item("47 ÷ 5 has a remainder. What is the remainder?", 2, { op: "div" })), { a: 47, op: "÷", b: 5 });

// Signed numbers only when asked for.
assert.equal(wholeOperation(item("-30 + (-17) = ?", -47)), null);
assert.deepEqual(wholeOperation(item("-30 + (-17) = ?", -47), { signed: true }), { a: -30, op: "+", b: -17 });

assert.deepEqual(wholeFraction(item("3/8 ÷ 6/8 = ?", "1/2")), { a: 3, b: 8, op: "÷", c: 6, d: 8 });
assert.deepEqual(wholeFraction(item("3/4 ÷ 2 = ?", "3/8")), { a: 3, b: 4, op: "÷", c: 2, d: undefined });
for (const question of ["-1/3 ÷ 3/7 = ?", "-1/3 − 2/5 = ?", "1/2 + 1/4 + 1/8 = ?", "1/0 + 1/2 = ?"]) {
  assert.equal(wholeFraction(item(question, 1)), null, question);
}

// The balance shows the learner's equation, or nothing.
assert.deepEqual(balanceEquation(item("2x + 6 = 14. Find x.", 4)), { coeff: 2, constant: 6, rightTotal: 14 });
assert.deepEqual(balanceEquation(item("x + 3 = 4. Find x.", 1)), { coeff: 1, constant: 3, rightTotal: 4 });
for (const question of ["7x − 4 = 73. Find x.", "7x + 4 = 73. Find x.", "10 liters = ? mL", "2x + 1 = 3x. Find x."]) {
  assert.equal(balanceEquation(item(question, 1)), null, question);
}

console.log("operation-shape: ok");

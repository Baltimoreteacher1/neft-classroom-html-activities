// The Fluency Lab teaches one method for long division: divide, multiply, subtract, bring down.
import assert from "node:assert/strict";
import {
  renderTactileExpressionDecomposer,
  renderTriRepBench,
} from "../math/fluency-lab/fluency-2-innovations.js";
import { StandardLongDivisionModel } from "../math/fluency-lab/long-division-model.js";
import {
  decimalLongDivisionSteps,
  longDivisionWork,
} from "../math/fluency-lab/long-division-work.js";

// 1. The typed board asks for its boxes in the order of the algorithm, Bring Down included.
for (const [dividend, divisor] of [
  [84, 3],
  [782, 6],
  [3071, 24],
  [23001, 33],
]) {
  const html = StandardLongDivisionModel.renderHtml(dividend, divisor, { hideAnswer: true });
  const order = [
    ...html.matchAll(/data-ld-target="(\d+)" data-ld-phase="(\w+)" data-ld-step-idx="(\d+)"/g),
  ].map(([, target, phase, step]) => `${step}:${phase}:${target}`);
  const { cycles } = longDivisionWork(dividend, divisor);
  const expected = cycles.flatMap((c, i) => [
    `${i}:divide:${c.qDigit}`,
    `${i}:multiply:${c.product}`,
    `${i}:subtract:${c.remainder}`,
    ...(c.next === null ? [] : [`${i}:bringdown:${c.next}`]),
  ]);
  assert.deepEqual(order, expected, `${dividend} ÷ ${divisor}`);
}

// 2. The counters bench only draws the problem's own small whole numbers: never division.
for (const question of ["3,071 ÷ 24 = ?", "84 ÷ 3 = ?", "340 + 25 = ?", "7.2 + 0.6 = ?"])
  assert.equal(renderTriRepBench({ question }), "", question);
assert.equal(
  renderTactileExpressionDecomposer({ question: "32 ÷ 3 = ?" }),
  "",
  "a divisor is never split",
);
assert.match(renderTriRepBench({ question: "8 + 5 = ?" }), /data-tri-bench="addsub"/);

// 3. Decimal division shows each cycle and where the point goes.
const steps = decimalLongDivisionSteps("24.5", "0.5").join(" ");
assert.match(steps, /245 ÷ 5/);
assert.match(
  steps,
  /Divide: 5 goes into 24 4 times\. Multiply: 4 × 5 = 20\. Subtract: 24 − 20 = 4\. Bring down the 5\./,
);
assert.match(decimalLongDivisionSteps("7", "4").join(" "), /Write 2 zeros/);

console.log(
  "fluency long division: standard algorithm order, no counters for division, decimal cycles shown",
);

// A wrong box gets a direction or the two numbers to redo, never the digit itself.
const { boxMistake } = await import("../math/fluency-lab/long-division-model.js");
const step = { cur: 43, qDigit: 3, prod: 36, rem: 7 };
assert.match(boxMistake("divide", "4", step, 12, 432).key, /smaller/);
assert.match(boxMistake("divide", "2", step, 12, 432).key, /bigger/);
assert.ok(
  !Object.values(boxMistake("subtract", "9", step, 12, 432).vars).includes(7),
  "difference leaked",
);
console.log("long division box mistakes: direction named, digit withheld");

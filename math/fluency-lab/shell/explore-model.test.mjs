import assert from "node:assert/strict";
import test from "node:test";
import { normalize, solve, matchesAnswer, challengeGoal, checkBuild } from "./explore-model.js";

test("all array splits preserve the product", () => {
  for (let rows = 2; rows <= 5; rows++)
    for (let cols = 2; cols <= 8; cols++)
      for (let split = 1; split < cols; split++) {
        const { answer, parts } = solve("array", { rows, cols, split });
        assert.equal(answer, rows * cols);
        assert.equal(parts[0] + parts[1], answer);
      }
});
test("ten frames, ratio scaling and signed moves", () => {
  for (let count = 5; count <= 10; count++)
    assert.equal(solve("frame", { count }).parts.reduce((a, b) => a + b), count);
  for (let scale = 1; scale <= 4; scale++) {
    const { answer, parts } = solve("ratio", { scale });
    assert.equal(answer, 3 * scale);
    assert.equal(parts[0] * 3, parts[1] * 2);
  }
  for (let start = -4; start <= 4; start++)
    for (let move = -4; move <= 4; move++)
      assert.equal(solve("line", { start, move }).answer, start + move);
});
test("fraction comparisons agree with exact common denominators", () => {
  for (let b = 2; b <= 8; b++) for (let d = 2; d <= 8; d++)
    for (let a = 0; a <= b; a++) for (let c = 0; c <= d; c++) {
      const expected = a * d < c * b ? "<" : a * d > c * b ? ">" : "=";
      assert.equal(solve("fraction", { a, b, c, d }).answer, expected);
    }
});
test("bounds and answer parsing", () => {
  assert.deepEqual(normalize("array", { rows: 99, cols: 2, split: 8 }), { rows: 5, cols: 2, split: 1 });
  assert.deepEqual(normalize("fraction", { a: 9, b: 2, c: -1, d: 99 }), { a: 2, b: 2, c: 0, d: 8 });
  assert.equal(matchesAnswer(" -2 ", -2), true);
  assert.equal(matchesAnswer("", 0), false);
  assert.equal(matchesAnswer("2.5", 2), false);
  assert.equal(matchesAnswer("<", "<"), true);
});

test("each challenge has a valid construction", () => {
  for (let round = 0; round < 3; round++) {
    const goal = challengeGoal("array", round), shapes = new Set();
    for (let rows = 2; rows <= 5; rows++) for (let cols = 2; cols <= 8; cols++) {
      const result = checkBuild("array", { rows, cols }, goal);
      if (result.partial) shapes.add(result.shape);
    }
    assert.ok(shapes.size >= 2);
    const [first, second] = [...shapes];
    const [rows, cols] = second.split("×").map(Number);
    assert.equal(checkBuild("array", { rows, cols }, goal, first).ok, true);
    assert.equal(checkBuild("array", { rows, cols }, goal, second).same, true);
  }
  for (let round = 0; round < 4; round++) {
    const count = challengeGoal("frame", round);
    assert.equal(checkBuild("frame", { count }, count).ok, true);
  }
  for (let round = 0; round < 3; round++) {
    const ratio = challengeGoal("ratio", round);
    assert.equal(checkBuild("ratio", { scale: ratio / 3 }, ratio).ok, true);
    const line = challengeGoal("line", round);
    assert.equal(checkBuild("line", { start: line - 1, move: 1 }, line).ok, true);
    const goal = challengeGoal("fraction", round);
    const examples = { "<": { a: 1, b: 3, c: 1, d: 2 }, "=": { a: 1, b: 2, c: 2, d: 4 }, ">": { a: 2, b: 3, c: 1, d: 2 } };
    assert.equal(checkBuild("fraction", examples[goal], goal).ok, true);
  }
});

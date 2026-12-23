// Typed answers: every authored key passes, reorderings pass, and restating the question or a near miss does not.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkTyped } from "../assets/math-studio/typed.mjs";

const { lessons } = JSON.parse(
  readFileSync(new URL("../data/math-studio/typed-answers.json", import.meta.url), "utf8"),
);
let count = 0;
for (const [id, items] of Object.entries(lessons)) {
  const html = readFileSync(new URL(`../math/studio/${id}/index.html`, import.meta.url), "utf8");
  const built = JSON.parse(
    /id="ms-data"[^>]*>(.*?)<\/script>/s.exec(html)[1],
  ).practice.regular.filter((i) => i.kind === "expr");
  assert.equal(built.length, items.length, `${id}: the studio page carries its typed questions`);
  for (const item of items) {
    count += 1;
    const where = `${id} "${item.prompt}"`;
    assert.deepEqual(
      [checkTyped(item, item.answer).correct, checkTyped(item, item.answer).parsed],
      [true, true],
      where,
    );
    assert.ok(
      item.hints.length === 2 && item.hintsEs.length === 2 && item.promptEs && item.explanationEs,
      where,
    );
    if (item.same)
      assert.equal(
        checkTyped(item, item.same).correct,
        false,
        `${where}: restating is not an answer`,
      );
  }
}

const key = (answer) => ({ answer });
const verdict = (answer, typed) => {
  const r = checkTyped(key(answer), typed);
  return r.correct ? "right" : r.parsed ? "wrong" : "retry";
};
for (const [answer, typed, expected] of [
  ["5a + 12", "12 + 5a", "right"],
  ["6(x + 3)", "(3 + x) × 6", "right"],
  ["w ≤ 12", "12 >= w", "right"],
  ["n + 8 = 21", "21 = 8 + n", "right"],
  ["4b = 36", "36 = b × 4", "right"],
  ["4p + 6 ≤ 30", "6 + 4p <= 30", "right"],
  ["n + 8 = 21", "n = 13", "retry"],
  ["y ≥ 12", "y + 7 ≥ 19", "retry"],
  ["4n + 12", "4(n + 3)", "retry"],
  ["9y + 7", "7y + 2 + 2y + 5", "retry"],
  ["4n + 12", "4n + 3", "wrong"],
  ["h > 48", "h ≥ 48", "wrong"],
  ["m − 6 = 15", "m + 6 = 15", "wrong"],
  ["n + 9", "n + 9 = 0", "retry"],
  ["w ≤ 12", "12", "retry"],
  ["7t + 4", "7x + 4", "retry"],
  ["7t + 4", "7t +", "retry"],
  ["7t + 4", "seven t plus four", "retry"],
  ["7t + 4", "7 x t + 4", "retry"],
  ["7t + 4", "7t + 4 dollars", "retry"],
  ["6(x + 3)", "6 x (x + 3)", "retry"],
  ["4b = 36", "4 x b = 36", "retry"],
  ["6(x + 3)", "6⋅(x+3)", "right"],
  ["6(x + 3)", "6((x+3))", "right"],
  ["h > 48", "h > 48 inches", "retry"],
  ["7t + 4", "7•t + 4", "right"],
  ["w ≤ 12", "w =< 12", "right"],
  ["n + 8 = 21", "(n + 8) = 21", "right"],
  ["4b = 36", "4(b) = 36", "right"],
  ["4p + 6 ≤ 30", "(4p) + 6 <= 30", "right"],
  ["8k − 6", "8k + (-6)", "right"],
  ["y ≥ 12", "-y <= -12", "retry"],
  ["d < 9", "-d > -9", "retry"],
])
  assert.equal(verdict(answer, typed), expected, `${answer} <- ${typed}`);
console.log(
  `math-studio typed answers: ok (${count} questions in ${Object.keys(lessons).length} lessons)`,
);

// "Check my work" must never mark true work wrong, and must catch a wrong number.
import assert from "node:assert/strict";
import { ALL_SKILLS, generateProblem, seededRandom } from "../math/fluency-lab/problem-bank.js";
import { checkLines } from "../math/fluency-lab/work-check.js";

const one = (line, question = "1 + 1 = ?") => checkLines(line, question)[0];

// 1. Verdicts on the lines students write.
assert.equal(one("2 1/2 + 1/2 = 3").status, "ok", "mixed numbers");
assert.equal(one("3/4 ÷ 3/8 = 2").status, "ok", "fraction division");
assert.equal(one("1,200 + 34 = 1,234").status, "ok", "thousands commas");
assert.equal(one("20 x 4 = 80", "24 × 4 = ?").status, "ok", "a true side calculation");
assert.equal(one("47 ÷ 5 = 9 R 2").status, "ok");
assert.equal(one("47 ÷ 5 = 8 R 7").status, "wrong", "remainder too large");
assert.equal(one("I counted 5 groups").status, "unchecked");
// A stated answer is never confirmed or rejected here, right or wrong.
for (const line of ["47", "-5", "3/4", "2 1/2", "x = 5", "5 = x"])
  assert.equal(one(line).status, "answer", line);
assert.deepEqual(
  checkLines("3x = 15\nx = 5", "Solve 3x + 4 = 19").map((r) => r.status),
  ["ok", "answer"],
);
assert.equal(one("3x = 23", "Solve 3x + 4 = 19").status, "wrong");
assert.deepEqual(
  checkLines("-7 + 2\n-5", "-7 - (-2) = ?").map((r) => r.status),
  ["ok", "answer"],
);
assert.equal(
  checkLines("40 + 8", "23 + 24 = ?")[0].status,
  "differs",
  "a soft prompt, not a mistake",
);

// Problem wording around the math is dropped, so steps are checked against the problem's own equation.
for (const question of ["x + 4 = 13. Find x.", "Solve x + 4 = 13", "Solve for x: x + 4 = 13"])
  assert.deepEqual(
    checkLines("x + 4 - 4 = 13 - 4\nx + 4 - 4 = 13 + 4", question).map((r) => r.status),
    ["ok", "wrong"],
    question,
  );
assert.equal(one("5x - 7x + 2 - 7", "Simplify the expression: 5x + 2 − 7x − 7.").status, "ok");

// 2. The hint names the mistake.
assert.match(one("52 - 27 = 35").key, /regroup/i);
assert.match(one("6 × 7 = 48").key, /one group/i);
assert.match(one("8 + 5 = 3").key, /operation sign/i);
assert.match(one("-3 + 1 = 2").key, /above zero or below/i);
assert.equal(one("345 + 128 = 463").place, "tens");

// 3. Cases an independent review broke.
const verdicts = (text, question) =>
  checkLines(text, question)
    .map((r) => r.status)
    .join();
assert.equal(one("8.8 × 10^-2 = 0.088", "8.8 × 10^-2 = ?").status, "ok");
assert.equal(one("4 × 2^-3 = 1/2").status, "ok");
assert.equal(one("(8 × 10⁷) × (7 × 10²) = 5.6 × 10¹⁰").status, "ok");
assert.equal(one("10¹² = 10").status, "wrong");
assert.equal(one("x = 12 + 80", "x ÷ 9 = 12. Find x.").status, "wrong");
assert.equal(one("x = 100 + 8", "x ÷ 9 = 12. Find x.").status, "ok");
assert.equal(one("x = 84 + 7", "12/8 = x/56. Find x.").status, "wrong");
assert.equal(one("4 x (7) = 28", "4x = 28. Find x.").status, "ok");
assert.equal(one("8 x -3 + 7 = -17", "8x + 7 = -17").status, "ok");
assert.equal(one("2 x 2 x 2 = 8").status, "ok");
assert.equal(one("187 ÷ 2 = 93").status, "leftover");
for (const line of ["10 ÷ 3 = 3.33", "2/3 = 0.67", "22/7 = 3.14"])
  assert.equal(one(line).status, "rounded", line);
assert.equal(one("1/3 = 0.333...").status, "unchecked");
assert.equal(one("2/8 / 5/8 = 2/5").status, "ok");
assert.equal(verdicts("20 + 20 = 40\n3 + 4 = 7\n40 + 7", "23 + 24 = ?"), "ok,ok,ok");
assert.equal(verdicts("23 + 20 = 43\n43 + 4", "23 + 24 = ?"), "ok,ok");
assert.match(one("5 + 3 = 8 + 2 = 10").key, /new line/);
for (const line of ["5 + 3 = 18", "20 + 20 = 50"])
  assert.doesNotMatch(one(line).key ?? "", /carried/, line);
assert.doesNotMatch(one("0.5 × 0.5 = 0.75").key ?? "", /group/);
assert.doesNotMatch(one("6 - 3 = 2").key ?? "", /operation sign/);
assert.equal(one("12 = 3x", "12/x = 3").status, "ok");
assert.equal(one("9x = 72", "9/12 = 6/x").status, "ok");
assert.equal(one("x = 7 × 1", "x^2 = 49").status, "ok");
for (const line of ["9 R 2", "= 25", "(3.8)", "+3.8", ".38"])
  assert.equal(one(line).status, "answer", line);

assert.equal(one("3 / 4 ÷ 1 / 2 = 1 1/2").status, "ok");
assert.equal(one("3 / 4 ÷ 1 / 2 = 3/8").status, "wrong");
assert.equal(one("8 x -9 = 79", "8x − 9 = 79. Find x.").status, "ok");
assert.equal(one("10¹⁰⁻⁷ = 10³").status, "ok");
assert.notEqual(one("11.4 ÷ 3 = 3").status, "leftover");
assert.equal(one("4 X 7 = 28", "4x = 28. Find x.").status, "ok");
for (const line of ["4x ÷ 4 = x", "8x/8 = x"])
  assert.equal(one(line, "4x = 28. Find x.").status, "ok", line);
assert.equal(one("9 x 30 = 10 x x", "9/10 = x/30").status, "ok");
assert.equal(verdicts("20 + 20\n= 10 + 30", "23 + 24 = ?"), "differs,ok");
for (const [a, b, c, d] of [
  [3, 4, 1, 2],
  [2, 8, 5, 8],
  [5, 6, 2, 3],
  [1, 2, 1, 4],
]) {
  const value = `${a * d}/${b * c}`;
  assert.equal(
    one(`${a} / ${b} ÷ ${c} / ${d} = ${value}`).status,
    "ok",
    `spaced fractions ${value}`,
  );
  assert.equal(one(`${a}/${b} / ${c}/${d} = ${value}`).status, "ok", `spaced division ${value}`);
}
for (let a = 2; a < 9; a += 1)
  assert.equal(one(`${a} x -9 = ${a * 6 - 9}`, `${a}x − 9 = ${a * 6 - 9}. Find x.`).status, "ok");

// A hint is worked out from the line above, not from the original problem.
let hinted = 0;
for (const wrong of [
  "x = 16 + 8",
  "x = 16 - 8",
  "x = 16 × 8",
  "8x = 16 + 8",
  "x = 8",
  "x = -2",
  "x = 128",
]) {
  const alone = checkLines(wrong, "8x = 16")[0];
  if (alone.status !== "wrong" || !alone.nudge) continue;
  hinted += 1;
  assert.deepEqual(
    checkLines(`8x = 16\n${wrong}`, "8x − 11 = 5. Find x.")[1].nudge,
    alone.nudge,
    wrong,
  );
}
assert.ok(hinted > 0, "no wrong line produced a diagnosis, so the test proves nothing");

// 4. A question followed by the bank's own answer is never marked wrong.
const falselyMarked = [];
for (const skill of ALL_SKILLS) {
  const rng = seededRandom(skill.grade * 211 + 3);
  for (let i = 0; i < 40; i += 1) {
    const item = generateProblem(skill, rng);
    const key = String(item.answers?.[0] ?? "");
    const left = item.question.replace(/\s*=\s*\?\s*$/, "");
    if (left === item.question || !/^-?[\d.,/ ]+$/.test(key) || /[a-wyz]{2}/i.test(left)) continue;
    const line = `${left} = ${key}`;
    if (one(line, item.question)?.status === "wrong") falselyMarked.push(`${skill.id}: ${line}`);
  }
}
assert.deepEqual(falselyMarked.slice(0, 8), []);

// 5. Every number sentence the problem bank itself writes passes, and breaking it is caught.
const SENTENCE =
  /(?<![\w.,/)])-?\(?\d[\d,]*(?:\.\d+)?(?:\s*[+−×÷-]\s*\(?-?\d[\d,]*(?:\.\d+)?\)?)+\s*=\s*-?\d[\d,]*(?:\.\d+)?(?![\w/.(]|,\d|\s*[+−×÷^=/R-]|\s+\d)/g;
let checked = 0;
const wrong = [];
const missed = [];
for (const skill of ALL_SKILLS) {
  const rng = seededRandom(skill.grade * 101 + 7);
  for (let i = 0; i < 25; i += 1) {
    const item = generateProblem(skill, rng);
    for (const step of item.steps || []) {
      for (const match of String(step).matchAll(SENTENCE)) {
        // A sentence that starts mid-expression ("… × (3 + 4) = 7") is not a whole line.
        const before = String(step).slice(0, match.index).trimEnd();
        if (/[+−×÷\-^/=(]$/.test(before)) continue;
        const line = match[0];
        const balanced = line.split("(").length === line.split(")").length;
        if (!balanced) continue;
        checked += 1;
        if (one(line).status === "wrong")
          wrong.push(`${skill.grade}:${skill.id} ${line} | ${step}`);
        const broken = line.replace(/(\d[\d,.]*)$/, (n) =>
          String(Number(n.replaceAll(",", "")) + 7),
        );
        if (one(broken).status !== "wrong") missed.push(`${skill.grade}:${skill.id} ${broken}`);
      }
    }
  }
}
console.log(wrong.slice(0, 15).join("\n"));
console.log(missed.slice(0, 5).join("\n"));
assert.equal(wrong.length, 0, `${wrong.length} true bank sentences marked wrong`);
assert.equal(missed.length, 0, `${missed.length} broken sentences not caught`);
assert.ok(checked > 1000, `only ${checked} sentences`);
console.log(`work check: ${checked} bank sentences pass, each broken copy is caught`);

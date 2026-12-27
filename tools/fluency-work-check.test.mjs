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

// 3. Every number sentence the problem bank itself writes passes, and breaking it is caught.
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

/**
 * The "Your turn" answer in a book's worked-example panel: right answers in any fair form pass,
 * wrong ones and copies of the question do not, and every book carries the same grading code.
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { test } from "node:test";

const AC = resolve(import.meta.dirname, "../graphic-novels/axiom-city");
const EPISODES = join(AC, "episodes");
const block = (html) => {
  const a = html.indexOf("/* Practice answers.");
  return a < 0 ? null : html.slice(a, html.indexOf("function openWorked(G){", a));
};
const books = readdirSync(EPISODES)
  .filter((f) => f.endsWith(".html"))
  .map((file) => ({ file, html: readFileSync(join(EPISODES, file), "utf8") }))
  .filter((b) => block(b.html));
const shell = books.find((b) => b.file === "axiom-city-u6-e2-the-power-ring.html");
const { practiceTyped: typed, practiceRight: right } = new Function(
  `${block(shell.html)};return { practiceTyped, practiceRight };`,
)();

// key: accepted answers
const ACCEPT = {
  35: ["35", "35.0", "+35", "35 m²", "35 m2", "35 m^2", "35m²", "35 square meters", "35 sq m"],
  15: ["15 m³", "15 m3", "15 cubic meters", "n = 15", "15 = n"],
  9: ["9", "9.0", "9.", "18/2"],
  1200: ["1,200", "$1200", "$1,200.00"],
  23: ["23%", "23 %", "23 percent"],
  "1/10": ["1/10", "1 / 10", "0.1", ".1", "2/20"],
  "4 ½": ["4 1/2", "4½", "4.5", "9/2", "4 1/2 cups"],
  "16/3": ["16/3", "16 / 3", "5 1/3"],
  "−¼": ["-1/4", "−0.25", "- 1/4", "–¼"],
  "18 meters": ["18", "18 m", "18 meters"],
  "3 km per hour": ["3", "3 km/h", "3 km per hour", "3 km / hour"],
  "k = 2.5": ["2.5", "k=2.5", "2.5 = k"],
  "2n + 12": ["2n+12", "12 + 2n", "2*n + 12"],
  "3(y + 4)": ["3(4+y)", "3 x (y+4)", "3*(y + 4)"],
  "y = 7x": ["y=7x", "7x = y", "y = 7*x", "Y = 7X"],
  "3c = 21": ["21 = 3c"],
  "n < 7": ["n<7", "7 > n"],
  "s ≤ 5": ["s<=5", "5 >= s", "s ≤ 5"],
  "b > 15": ["b>15", "15 < b"],
  "2 × 5²": ["2x5^2", "2 * 5²", "5^2 x 2"],
  "3 × 3": ["3*3", "3 x 3"],
  "(−3, −2)": ["(-3,-2)", "( −3 , −2 )"],
  "5, 10, 15, 20": ["5,10,15,20", "5 10 15 20"],
  "y − 10": ["y-10"],
  "|−1|": ["|-1|"],
  Yes: ["yes", "YES."],
};
const REJECT = {
  35: ["", " ", "3.5", "-35", "35 or 36", "34 m²", "m²"],
  16: ["16²", "4", "16/2"],
  "1/10": ["1", "10", "1/100"],
  "4 ½": ["4", "4 1/3", "41/2"],
  "−¼": ["1/4", "0.25"],
  "2n + 12": ["2n", "14n", "2 + 12n", "2n - 12"],
  "3(y + 4)": ["4(y+3)", "3y+4"],
  "y = 7x": ["x = 7y", "7", "y=7"],
  "n < 7": ["n > 7", "7 < n", "n <= 7", "7"],
  "s ≤ 5": ["s < 5", "5 <= s"],
  "(−3, −2)": ["(-2,-3)", "(3,2)"],
  "5, 10, 15, 20": ["20 15 10 5", "5 10 15"],
  "y − 10": ["10 - y", "y+10"],
  "2 × 5²": ["2^5 x 2", "50 x"],
  Yes: ["no", "y"],
};

test("right answers pass in any fair form", () => {
  for (const [key, answers] of Object.entries(ACCEPT))
    for (const v of answers)
      assert.ok(typed(key) && right(v, key), `"${v}" should pass for "${key}"`);
});

test("wrong answers do not pass", () => {
  for (const [key, answers] of Object.entries(REJECT))
    for (const v of answers) assert.ok(!right(v, key), `"${v}" should not pass for "${key}"`);
});

test("a number copied from the question is not an answer", () => {
  assert.ok(!right("18/4", "4 ½", "Simplify 18/4."));
  assert.ok(right("4 1/2", "4 ½", "Simplify 18/4."));
  assert.ok(right("9/2", "4 ½", "Simplify 18/4."));
  assert.ok(!right("5 1/3", "16/3", "Convert 5 ⅓ to an improper fraction."));
  assert.ok(right("16/3", "16/3", "Convert 5 ⅓ to an improper fraction."));
  assert.ok(!right("-0.25", "−¼", "Which fraction is at −0.25?"));
  assert.ok(right("9", "9", "Is it 9 or 7?"));
});

test("every book has the same grading code, and its stored answers pass", () => {
  assert.ok(books.length >= 40, `only ${books.length} books carry the practice check`);
  for (const b of books) {
    assert.equal(
      block(b.html),
      block(shell.html),
      `${b.file} has its own copy of the grading code`,
    );
    assert.ok(b.html.includes("G.worked.a,G.worked.q)"), `${b.file} does not pass the question`);
    for (const [, q, a] of b.html.matchAll(
      /\bq:\s*"((?:[^"\\]|\\.)*)",\s*a:\s*"((?:[^"\\]|\\.)*)"/g,
    ))
      if (typed(a)) assert.ok(right(a, a, q), `${b.file}: "${a}" fails its own check`);
  }
  for (const f of readdirSync(join(AC, "_engine/books")))
    for (const g of JSON.parse(readFileSync(join(AC, "_engine/books", f), "utf8")).gates)
      if (typed(g.worked.a))
        assert.ok(right(g.worked.a, g.worked.a, g.worked.q), `${f}: "${g.worked.a}" fails`);
});

// Grade 6-8 fixture matrix for the Counterexample Machine and Step Checker (Family Practice feature 2).
// Contract: every equivalent form below is accepted, a correct step is never called broken, and a difference
// always comes with a concrete value in the reader's language.
import assert from "node:assert/strict";
import { check, checkSteps } from "./index.js";

const EQUIVALENT_EXPRESSIONS = [
  ["3x", "3*x"], ["3x", "x*3"], ["3x", "x+2x"], ["3x", "3·x"], ["3x", "3×x"], ["3x", "x×3"], ["3x", "(3)x"], ["3x", "3(x)"],
  ["3x", "x + x + x"], ["3x", "6x - 3x"], ["3x", "0.5x + 2.5x"], ["3x", "x/1 * 3"], ["3x", "−(−3x)"],
  ["2(x+3)", "2x+6"], ["2(x + 3)", "6 + 2x"], ["2(x-3)", "2x-6"], ["-2(x-1)", "2-2x"], ["(x+1)(x+2)", "x^2+3x+2"],
  ["(x+1)^2", "x^2+2x+1"], ["(x-1)^2", "x^2-2x+1"], ["(x+2)(x-2)", "x^2-4"], ["x^2*x", "x^3"], ["x·x", "x^2"],
  ["x²", "x*x"], ["3x + 2x + 10", "5x + 10"], ["5x + 10", "10 + 5x"], ["5(x + 2)", "5x + 10"], ["4n + n", "5n"],
  ["5a + 3 + 2a", "7a + 3"], ["6y + 2y", "8y"], ["2y + 5y + 3", "7y + 3"], ["5k + 7 + 2k - 3", "7k + 4"],
  ["3(x + 4) - 2x", "x + 12"], ["10 - (x - 3)", "13 - x"], ["x/2", "0.5x"], ["x/2", "(1/2)x"], ["x/4 + x/4", "x/2"],
  ["2/3 x + 1/3 x", "x"], ["0.25", "1/4"], ["50%", "1/2"], ["25%x", "x/4"], ["20% + 30%", "0.5"], ["12 ÷ 4", "3"],
  ["3 + 4 × 2", "11"], ["(3 + 4) × 2", "14"], ["2^3", "8"], ["2³", "8"], ["3²+4²", "25"], ["4 + 2 × 3^2", "22"],
  ["a + b", "b + a"], ["a*b", "b*a"], ["ab", "ba"], ["2xy", "y*2*x"], ["3x + 2y", "2y + 3x"], ["2(a + b)", "2a + 2b"],
  ["(a + b)/2", "a/2 + b/2"], ["9x - 3(x + 1)", "6x - 3"], ["7 - 2(x - 1)", "9 - 2x"], ["x(x + 3)", "x^2 + 3x"],
  ["2x(x - 1)", "2x^2 - 2x"], ["(2x)^2", "4x^2"], ["(3x)(2x)", "6x^2"], ["12x/3", "4x"], ["(6x + 9)/3", "2x + 3"],
  ["1/2(4x + 6)", "2x + 3"], ["0.1x + 0.9x", "x"], ["3.5x + 1.5x", "5x"],
];
const EQUIVALENT_RELATIONS = [
  ["2x+3=7", "2x=4"], ["2x+3=7", "x=2"], ["2x=4", "x=2"], ["x+5=9", "x=4"], ["x-5=9", "x=14"], ["x/3=4", "x=12"],
  ["3x=12", "x=4"], ["2(x+1)=10", "2x+2=10"], ["2(x+1)=10", "x+1=5"], ["x+x=10", "2x=10"], ["5=x+2", "x+2=5"],
  ["4x-3=2x+5", "2x=8"], ["4x-3=2x+5", "x=4"], ["3(x-2)=9", "x=5"], ["0.5x=3", "x=6"], ["x/2+1=4", "x=6"],
  ["x+5>8", "x>3"], ["-2x<6", "x>-3"], ["2x-1>=7", "x>=4"], ["x/2<3", "x<6"], ["3x>12", "x>4"], ["x+2<=5", "x<=3"],
  ["a+3=10", "a=7"], ["y/5=2", "y=10"], ["2n+6=14", "n=4"],
];
const DIFFERENT_EXPRESSIONS = [
  ["3x", "x^3"], ["3x+2", "3x+5"], ["2x+3", "2x+4"], ["x+x", "x^2"], ["5a + 3 + 2a", "10a + 3"], ["5a + 3 + 2a", "7a"],
  ["6y + 2y", "12y"], ["6y + 2y", "62y"], ["6y + 2y", "8"], ["4n + n", "4n^2"], ["4n + n", "4n"], ["2(x + 3)", "2x + 3"],
  ["2(x + 3)", "x + 6"], ["2(x + 3)", "5x"], ["(x+1)^2", "x^2+1"], ["(x-1)^2", "x^2-1"], ["x/2", "2x"], ["5x + 10", "15x"],
  ["3x + 2y", "5xy"], ["a - b", "b - a"], ["x - 3", "3 - x"], ["4(x - 1)", "4x - 1"], ["10 - (x - 3)", "7 - x"],
  ["(2x)^2", "2x^2"], ["12x/3", "9x"], ["50%", "0.4"], ["2^3", "6"], ["3 + 4 × 2", "14"], ["x/4", "x/2"], ["7k + 4", "7k + 10"],
];
const DIFFERENT_RELATIONS = [["2x+3=7", "x=3"], ["x+5>8", "x>13"], ["-2x<6", "x<-3"], ["3x=12", "x=36"], ["x/2=3", "x=1.5"]];

const WITNESS = /[a-z] = -?\d/;
const ES_WITNESS = /Con [a-z] = -?\d/;

for (const [a, b] of EQUIVALENT_EXPRESSIONS) {
  for (const [x, y] of [[a, b], [b, a]]) {
    const r = check(x, y);
    assert.equal(r.status, "equivalent", `${x} should equal ${y}: ${r.message}`);
  }
}
for (const [a, b] of EQUIVALENT_RELATIONS) {
  for (const [x, y] of [[a, b], [b, a]]) assert.equal(check(x, y).status, "equivalent", `${x} should keep the meaning of ${y}`);
}
for (const [a, b] of [...DIFFERENT_EXPRESSIONS, ...DIFFERENT_RELATIONS]) {
  const en = check(a, b);
  assert.equal(en.status, "different", `${a} should differ from ${b}`);
  assert.match(en.message, /not equivalent|same solutions|not the same|differ/i, `English message for ${a} vs ${b}: ${en.message}`);
  const es = check(a, b, { lang: "es" });
  assert.equal(es.status, "different");
  assert.match(es.message, /equivalentes|mismas soluciones|iguales|distint/i, `Spanish message for ${a} vs ${b}: ${es.message}`);
}
for (const [a, b] of DIFFERENT_EXPRESSIONS.filter(([x, y]) => !/[=<>]/.test(x + y) && /[a-z]/i.test(x + y))) {
  assert.match(check(a, b).message, WITNESS, `names a value: ${a} vs ${b}`);
  assert.match(check(a, b, { lang: "es" }).message, ES_WITNESS, `names a value in Spanish: ${a} vs ${b}`);
}

// two plain numbers have no variable to name
assert.equal(check("50%", "0.4").message, "Yours is 0.5 and the target is 0.4, so they're not equivalent.");
assert.match(check("50%", "0.4", { lang: "es" }).message, /^La tuya da 0\.5 y la meta da 0\.4/);

// the typed forms of one idea all work, with Spanish decimals too
for (const form of ["3x", "3*x", "x*3", "3 x", "3·x", "3×x", "x×3", "x·3", "(3)(x)", "3(x)", "x(3)"]) {
  assert.equal(check(form, "x+2x").status, "equivalent", form);
}
assert.equal(check("0,5x", "x/2", { decimalComma: true, lang: "es" }).status, "equivalent");
assert.equal(check("1,5 + 2,5", "4", { decimalComma: true }).status, "equivalent");

// step chains: a correct step is never called broken
const CORRECT_CHAINS = [
  ["3x + 2x + 10", "5x + 10", "10 + 5x"],
  ["2(x + 3) + 4", "2x + 6 + 4", "2x + 10"],
  ["5a + 3 + 2a", "5a + 2a + 3", "7a + 3"],
  ["3(x + 4) - 2x", "3x + 12 - 2x", "x + 12"],
  ["2x + 3 = 11", "2x = 8", "x = 4"],
  ["5x - 7 = 3x + 9", "2x - 7 = 9", "2x = 16", "x = 8"],
  ["3(x - 2) = 12", "x - 2 = 4", "x = 6"],
  ["x/2 + 1 = 5", "x/2 = 4", "x = 8"],
  ["-2x > 8", "x < -4"],
  ["4 + 2 × 3^2", "4 + 2 × 9", "4 + 18", "22"],
  ["(x + 1)(x + 2)", "x^2 + 2x + x + 2", "x^2 + 3x + 2"],
  ["10 - (x - 3)", "10 - x + 3", "13 - x"],
  ["1/2(4x + 6)", "2x + 3"],
  ["25%x + 25%x", "50%x", "x/2"],
];
for (const chain of CORRECT_CHAINS) {
  for (const lang of ["en", "es"]) {
    const r = checkSteps(chain, { lang });
    assert.equal(r.firstBroken, null, `${chain.join(" | ")} (${lang}): ${JSON.stringify(r.steps.filter((s) => s.status === "broken"))}`);
    assert.equal(r.steps.filter((s) => s.status === "ok").length, chain.length - 1);
  }
}
const BROKEN_CHAINS = [
  [["3x + 2x + 10", "5x + 10", "10 + 6x"], 2],
  [["2(x + 3)", "2x + 3", "2x + 3"], 1],
  [["2x + 3 = 11", "2x = 14", "x = 7"], 1],
  [["5a + 3 + 2a", "7a + 3", "10a + 3"], 2],
  [["x/2 + 1 = 5", "x/2 = 6", "x = 12"], 1],
  [["-2x > 8", "x > -4"], 1],
];
for (const [chain, index] of BROKEN_CHAINS) {
  const r = checkSteps(chain, { lang: "es" });
  assert.equal(r.firstBroken, index, chain.join(" | "));
  assert.match(r.steps[index].message, /\d/, "the flagged line carries a concrete value");
}

// property: random valid rewrites are never marked wrong, and a changed constant always is
let seed = 20261130;
const rnd = (lo, hi) => {
  seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
  return lo + (seed % (hi - lo + 1));
};
const sgn = (n) => (n < 0 ? `- ${-n}` : `+ ${n}`);
for (let i = 0; i < 600; i++) {
  const a = rnd(2, 9), b = rnd(-9, 9), c = rnd(-9, 9), d = rnd(-12, 12);
  const v = ["x", "y", "n", "k"][rnd(0, 3)];
  const typed = `${a}(${v} ${sgn(b)}) ${sgn(c)}${v} ${sgn(d)}`.replace(/\+ -/g, "- ");
  const expanded = `${a + c}${v} ${sgn(a * b + d)}`;
  assert.equal(check(typed, expanded).status, "equivalent", `${typed} vs ${expanded}`);
  assert.equal(check(typed, `${a + c}*${v} ${sgn(a * b + d)}`).status, "equivalent");
  const wrong = `${a + c}${v} ${sgn(a * b + d + 1)}`;
  assert.equal(check(typed, wrong).status, "different", `${typed} vs ${wrong}`);
  assert.match(check(typed, wrong, { lang: "es" }).message, ES_WITNESS);
}

// unreadable input is explained, never judged
for (const bad of ["", "3x +", "x3", "((x)", "x + $", "2 3"]) {
  const r = check(bad, "x");
  assert.equal(r.status, "unreadable", bad);
  assert.ok(r.message.length > 5);
  assert.ok(check(bad, "x", { lang: "es" }).message.length > 5);
}

console.log(
  `PASS algebra grade 6-8 fixtures: ${EQUIVALENT_EXPRESSIONS.length * 2 + EQUIVALENT_RELATIONS.length * 2} equivalent pairs both ways, ${DIFFERENT_EXPRESSIONS.length + DIFFERENT_RELATIONS.length} differences in EN and ES, ${CORRECT_CHAINS.length} correct chains, ${BROKEN_CHAINS.length} broken chains, 600 random rewrites`,
);

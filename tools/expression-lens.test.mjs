// Unit test for the Expression Lens model (assets/studio/expression-lens-model.mjs): the steps shown beside a
// Practice Studio problem must rewrite exactly the stem's own expression, or show nothing, and may name only the
// mistakes they can see. Every step is recomputed here independently of the model.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import {
  combined,
  parseStem,
  readChoice,
  statusForMiss,
  steps,
  termsText,
} from "../assets/studio/expression-lens-model.mjs";

const line = (st) => st.pieces.map((p) => p.t).join("");
const lines = (q) => steps(parseStem(q)).map((s) => `${s.id}: ${line(s)}`);

assert.deepEqual(lines("Simplify 4(y + 3) + 2y."), [
  "distribute: 4 × y + 4 × 3 + 2y",
  "multiply: 4y + 12 + 2y",
  "combine: 6y + 12",
]);
assert.deepEqual(lines("Expand 5(2n + 3)."), [
  "distribute: 5 × 2n + 5 × 3",
  "multiply: 10n + 15",
  "combine: 10n + 15",
]);
assert.deepEqual(lines("Combine like terms: 5a + 3 + 2a"), [
  "multiply: 5a + 3 + 2a",
  "combine: 7a + 3",
]);
assert.deepEqual(lines("Which expression is equivalent to 3(2x + 5) + 4(x + 1)?"), [
  "distribute: 3 × 2x + 3 × 5 + 4 × x + 4 × 1",
  "multiply: 6x + 15 + 4x + 4",
  "combine: 10x + 19",
]);
assert.equal(combined(parseStem("Which expression is equivalent to 6 + n + n + n?")), "3n + 6");
assert.equal(
  parseStem("A shirt costs s dollars and a hat costs $4. She pays 3(s + 4) dollars.").text,
  "3(s + 4)",
);
assert.equal(termsText("y", 1, 3), "y + 3");
assert.equal(termsText("y", 2, 0), "2y");

// Like terms carry their kind, so the page colours them alike.
const mult = steps(parseStem("Simplify 4(y + 3) + 2y.")).find((s) => s.id === "multiply");
assert.deepEqual(
  mult.pieces.filter((p) => p.k !== "op").map((p) => p.k),
  ["x", "u", "x"],
);

// Nothing rather than something wrong or off-topic.
for (const stem of [
  "Which two terms are like terms?", // no expression
  "Evaluate 3n + 4 when n = 5.", // nothing to rewrite
  "Evaluate 5x − 2 when x = 4.", // subtraction
  "Combine 4n and 4m + 2.", // two letters
  "Simplify 2(3(x + 1)).", // nested
  "The board is 5 m + 3 m long.", // a measurement, not terms
  "A bakery graphs trays of muffins (x) and muffins baked (y).", // axis labels
  "Write four copies of (x + 3) as one long sum.", // no outside factor
  "Marcus rewrote 6 + (2n + 5) as (6 + 2n) + 5.", // associative property, no factor
  "36 + 24p = ___(3 + 2p). What number goes in the blank?", // the factor is the blank
  "",
])
  assert.equal(parseStem(stem), null, stem);

// Choices and misses.
assert.deepEqual(readChoice("6y + 3", "y"), { x: 6, u: 3 });
assert.deepEqual(readChoice("18y", "y"), { x: 18, u: 0 });
assert.equal(readChoice("6x + 3", "y"), null);
let m = parseStem("Simplify 4(y + 3) + 2y.");
assert.equal(statusForMiss(null, m, "6y + 3"), "miss_partial");
assert.equal(statusForMiss(null, m, "18y"), "miss_unlike");
assert.equal(statusForMiss(null, m, "4y + 14"), "exploring");
assert.equal(statusForMiss("combined-unlike-terms", m, "4y + 14"), "miss_unlike");
assert.equal(
  statusForMiss("term-dropped", m, "6y + 3"),
  "exploring",
  "a tag the steps cannot show changes nothing",
);
m = parseStem("Expand 5(2n + 3).");
assert.equal(statusForMiss(null, m, "10n + 3"), "miss_partial");
assert.equal(statusForMiss(null, parseStem("Combine like terms: 4n + 7n."), "28n"), "exploring");
assert.equal(statusForMiss(null, null, "6y + 3"), "exploring");

// Every authored stem in every studio: a lens only where the stem prints the expression, and every step's
// arithmetic recomputed independently (sum the products of each distributed term).
let drawn = 0;
const where = new Set();
for (const dir of ["data/practice-studio", "data/practice-studio-u4"])
  for (const f of readdirSync(new URL(`../${dir}`, import.meta.url))) {
    if (!/^\d+-\d+\.json$/.test(f)) continue;
    const data = JSON.parse(readFileSync(new URL(`../${dir}/${f}`, import.meta.url), "utf8"));
    JSON.stringify(data, (k, v) => {
      if (k !== "q" || typeof v !== "string") return v;
      const p = parseStem(v);
      if (!p) return v;
      drawn++;
      where.add(f.replace(".json", ""));
      assert.ok(v.includes(p.text), `${v} -> ${p.text}`);
      let x = 0;
      let u = 0;
      for (const s of p.seq)
        for (const t of s.kind === "group" ? s.inner : [s]) {
          const c = (s.kind === "group" ? s.a : 1) * t.c;
          if (t.x) x += c;
          else u += c;
        }
      assert.equal(line(steps(p).at(-1)), termsText(p.v, x, u), v);
      return v;
    });
  }
assert.deepEqual(
  [...where].sort(),
  ["6-14", "6-15", "6-5", "6-6", "6-8"],
  "only expressions lessons draw a lens",
);
assert.ok(drawn >= 50, `drew ${drawn}`);
console.log(
  `PASS expression-lens model (${drawn} authored stems in ${[...where].sort().join(", ")})`,
);

// Contract for the shared "draw the arrows, then multiply" helper (shared/distribute-arrows/distribute-arrows.js).
// It must find a(b + c) in a problem's own words, never invent one, and never carry the answer.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(
  new URL("../shared/distribute-arrows/distribute-arrows.js", import.meta.url),
  "utf8",
);
const window = {};
vm.runInNewContext(source, { window, document: { getElementById: () => null } });
// The helper runs in its own realm, so compare plain copies.
const parse = (text) => JSON.parse(JSON.stringify(window.EWLDistributeArrows.parse(text)));

assert.deepEqual(parse("Which expression is equivalent to 4(3x + 2)?"), {
  outside: "4",
  first: "3x",
  sign: "+",
  second: "2",
});
assert.deepEqual(parse("5(6 + 4): a rectangle 5 tall"), {
  outside: "5",
  first: "6",
  sign: "+",
  second: "4",
});
assert.deepEqual(parse("Expand 6(x − 3)"), { outside: "6", first: "x", sign: "−", second: "3" });
assert.deepEqual(parse("Expand 6(x - 3)"), { outside: "6", first: "x", sign: "−", second: "3" });
assert.equal(parse("Factor 36t + 48"), null, "no brackets, nothing to draw");
assert.equal(parse("Simplify (3 + 4)"), null, "no outside number");
assert.equal(parse(""), null);
assert.equal(parse(undefined), null);
console.log("distribute-arrows: 8 assertions passed");

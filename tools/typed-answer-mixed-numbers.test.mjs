// Typed answers in the median missions of math/statistics/gemini-data-quest/: a fraction or mixed
// number is read as one.
// Stripping spaces first turned "9 1/2" into 912, so a right answer was marked wrong.
//
// Usage: node tools/typed-answer-mixed-numbers.test.mjs

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

/** The shipping parseNumber, cut out of its page script. */
function parserIn(path) {
  const source = readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
  const found = source.match(/^([ \t]*)function parseNumber\([\s\S]*?\n\1\}/m);
  assert.ok(found, `${path}: parseNumber not found`);
  return new Function(`${found[0]}\nreturn parseNumber;`)();
}

const FRACTIONS = [
  ["9 1/2", 9.5],
  ["9  1 / 2", 9.5],
  ["-1 3/4", -1.75],
  ["- 1 3/4", -1.75],
  ["5/2", 2.5],
  ["14/2", 7],
  ["2 1/2 cups", 2.5],
  ["x = 2 1/2", 2.5],
  ["1/0", Number.NaN],
];
const PLAIN = [
  ["7", 7],
  [" 7 ", 7],
  ["32.1", 32.1],
  [".5", 0.5],
  ["-4", -4],
];

const PARSERS = {
  "math/statistics/gemini-data-quest/index.html": [...FRACTIONS, ...PLAIN],
};

const failures = [];
let cases = 0;
for (const [path, expected] of Object.entries(PARSERS)) {
  const parse = parserIn(path);
  for (const [typed, want] of expected) {
    cases++;
    const got = parse(typed);
    if (!Object.is(got, want))
      failures.push(`${path}: ${JSON.stringify(typed)} -> ${got} (want ${want})`);
  }
}
if (failures.length) console.error(failures.join("\n"));
assert.equal(failures.length, 0, "typed numbers are read correctly");
console.log(`${cases} typed-number cases read correctly`);

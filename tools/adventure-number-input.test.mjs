// The unit adventure reviews grade typed numbers: a mixed number must read as its value, not as its digits run
// together ("2 1/2" was 21/2), and the other accepted forms must keep working.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const cases = [
  ["2 1/2", 2.5],
  ["-2 1/2", -2.5],
  ["1 3 / 4", 1.75],
  ["3/4", 0.75],
  ["1,200", 1200],
  ["1 200", 1200],
  ["$5.65", 5.65],
  [" 7 ", 7],
  [".5", 0.5],
  ["2 1/0", null],
  ["\u22123", -3],
  ["\u22122 1/2", -2.5],
  ["abc", null],
  ["", null],
];
for (let unit = 2; unit <= 9; unit++) {
  const page = readFileSync(
    new URL(`../curriculum/unit-${unit}-adventure-review/index.html`, import.meta.url),
    "utf8",
  );
  const source = page.match(/function parseNum\(s\) \{[\s\S]*?\n {2}\}/)?.[0];
  assert.ok(source, `unit ${unit} has no number reader`);
  const parseNum = new Function(`${source}; return parseNum;`)();
  for (const [typed, value] of cases)
    assert.equal(parseNum(typed), value, `unit ${unit} reads "${typed}"`);
}
console.log("adventure-number-input: units 2-9 read typed numbers correctly");

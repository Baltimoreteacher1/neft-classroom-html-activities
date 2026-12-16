import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

// Run against the code a family's browser gets: a lost backslash in the template literal once shipped
// `replace(/s+/g, " ")`, so no vocabulary word containing an "s" ("base", "expression") was ever linked.
const page = readFileSync(new URL("../lessons/6-3/homework.html", import.meta.url), "utf8");
const core = page.match(/\/assets\/homework\/(homework-core-\w+\.bundle\.js)/)[1];
const js = readFileSync(new URL(`../assets/homework/${core}`, import.meta.url), "utf8");
const source = js.match(/function norm\(s\)\{var t=String[\s\S]*?\}(?=function surfaceFits)/)[0];
const norm = Function(`${source}; return norm;`)();

test("the shipped word lookup keeps the letter s inside a word", () => {
  assert.equal(norm("base"), "base");
  assert.equal(norm("Bases"), "base");
  assert.equal(norm("numerical  expression"), "numerical expression");
  assert.equal(norm("identity properties"), "identity property");
});

test("lesson 6-3 defines base as part of a power, and its example does not answer question 1", () => {
  const entry = page.match(/\{"term":"Base".*?\}/)[0];
  assert.match(entry, /power/);
  assert.match(entry, /"example":"In 2/);
});

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { vocabHolds } from "../scripts/lib/homework-vocab-hold.mjs";
import { lessonPath } from "./lib/curriculum-source.mjs";

// Run against the code a family's browser gets: a lost backslash in the template literal once shipped
// `replace(/s+/g, " ")`, so no vocabulary word containing an "s" ("base", "expression") was ever linked.
const page = readFileSync(lessonPath("6-3", "homework.html"), "utf8");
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

test("a popup never shows the answer to the problem it was opened from", () => {
  const section = (choice) =>
    `<section class="problem-section card" id="problem_0"><p class="problem-stem">What is the median of 3, 5, 9?</p>` +
    `<div class="mc-options" data-correct="1"><label><input value="1"><span class="choice-text">${choice}</span></label></div></section>`;
  const entries = [{ term: "Median", example: "3, 5, 9: the median is 5", img: "" }];
  assert.deepEqual(vocabHolds(section("5"), entries), { problem_0: { 0: 1 } });
  assert.deepEqual(vocabHolds(section("5 units"), entries), { problem_0: { 0: 1 } });
  assert.deepEqual(vocabHolds(section("15"), entries), {}, "15 is not 5");
  assert.deepEqual(vocabHolds(section("5.5"), entries), {}, "5.5 is not 5");
});

test("the shipped median lesson holds its example back", () => {
  const html = readFileSync(lessonPath("2-3", "homework.html"), "utf8");
  const holds = JSON.parse(html.match(/__HW_VOCAB_HOLD__ = (\{.*?\});\n/)[1]);
  const terms = JSON.parse(html.match(/__HW_VOCAB__ = (\[.*?\]);\n/s)[1]);
  const median = terms.findIndex((entry) => entry.term === "Median");
  // Problem 4 asks for the median of 3, 5, 9, which is the Median card's own example.
  assert.equal(holds.problem_3?.[median], 1);
});

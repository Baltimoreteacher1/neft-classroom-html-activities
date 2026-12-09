// Math Rescue tutor (assets/family-mission/rescue/index.mjs): the topic it picks must match the lesson, and the
// factors topic must give a real GCF question and a correct GCF transfer problem. Before 12-08 a GCF lesson fell
// through to the equation default and asked a stuck family to solve x + 5 = 12.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  diagnoseMisconception,
  generateEquivalentProblem,
  inferLessonDomain,
} from "../assets/family-mission/rescue/index.mjs";

const gcd = (a, b) => (b ? gcd(b, a % b) : a);

test("factor and GCF lessons get the factors topic, any -partN page included", () => {
  assert.equal(inferLessonDomain("6-7"), "factors");
  assert.equal(inferLessonDomain("6-7-part2"), "factors");
  assert.equal(inferLessonDomain("6-8-part3"), "factors");
  assert.equal(inferLessonDomain("6-8", "What is the GCF of 12 and 18?"), "factors");
});

test("other lessons keep their topic", () => {
  assert.equal(inferLessonDomain("1-3", "Find a common factor to simplify 6/8."), "fractions");
  assert.equal(inferLessonDomain("6-3"), "exponents");
  assert.equal(inferLessonDomain("3-2"), "ratio");
  assert.equal(inferLessonDomain("8-2", "Solve x + 4 = 10"), "balance");
});

test("a GCF miss is diagnosed as a GCF misconception with a GCF question", () => {
  const d = diagnoseMisconception({
    lessonId: "6-8-part3",
    stem: "What is the GCF of 28 and 42?",
    chosenText: "7",
  });
  assert.equal(d.misconception.domain, "factors");
  assert.match(d.misconception.reconstructQEn, /GCF of 18 and 27/);
  const right = d.misconception.reconstructOpts.filter((o) => o.ok);
  assert.equal(right.length, 1);
  assert.match(right[0].en, /→ 9$/);
});

test("every factors transfer problem has the true GCF as its one correct choice", () => {
  for (let seed = 1; seed <= 10; seed++) {
    const p = generateEquivalentProblem("factors", seed);
    const [a, b] = p.stemEn
      .match(/(\d+) and (\d+)/)
      .slice(1)
      .map(Number);
    assert.equal(p.correct, String(gcd(a, b)), p.stemEn);
    assert.ok(p.choices.includes(p.correct));
    assert.equal(new Set(p.choices).size, p.choices.length, "no repeated choice");
    assert.match(p.stemEs, /MCD/);
  }
});

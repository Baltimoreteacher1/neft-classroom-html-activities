import assert from "node:assert/strict";
import test from "node:test";
import g35 from "../access-practice-lab/content/units/g3-5.json" with { type: "json" };
import g68 from "../access-practice-lab/content/units/g6-8.json" with { type: "json" };
import {
  rankTwrLessonConnections,
  twrLessonHref,
} from "../access-practice-lab/src/writing-desk/lesson-links.js";
import { MOVES, planText, selection } from "../access-practice-lab/src/writing-desk/model.js";

const ids = (choices) => choices.map(({ unit, lesson }) => `${unit.id}:${lesson.id}`);

test("TWR connections rank lessons by the strategy's stated language move", () => {
  const cause = ids(rankTwrLessonConnections(g68.units, "because-but-so"));
  assert.ok(cause.includes("energy-inventions:2"));
  assert.ok(cause.includes("ocean-systems:2"));
  assert.ok(!cause.includes("voices-of-change:1"));

  const argument = ids(rankTwrLessonConnections(g68.units, "thesis"));
  assert.ok(argument.includes("voices-of-change:2"));
  assert.ok(argument.includes("numbers-that-tell-stories:4"));

  const water = ids(rankTwrLessonConnections(g35.units, "because-but-so"));
  assert.ok(water.includes("water-on-our-planet:2"));

  const sequence = ids(rankTwrLessonConnections(g35.units, "transitions"));
  assert.ok(sequence.includes("water-on-our-planet:2"));
  assert.ok(sequence.includes("habitats-and-food-chains:4"));
});

test("TWR connections offer at most one source-backed lesson from each unit", () => {
  for (const units of [g35.units, g68.units]) {
    const choices = rankTwrLessonConnections(units, "because-but-so");
    assert.ok(choices.length > 0 && choices.length <= 3);
    assert.equal(new Set(choices.map(({ unit }) => unit.id)).size, choices.length);
    assert.ok(
      choices.every(({ unit, lesson }) =>
        lesson.steps.some((step) => {
          const source = String(unit.texts?.[step.text]?.on || unit.texts?.[step.text]?.en || "");
          return step.t === "read" && source.split(/\n\s*\n/).some((paragraph) => paragraph.trim());
        }),
      ),
    );
  }
  assert.deepEqual(rankTwrLessonConnections(g68.units, "not-a-strategy"), []);
  assert.deepEqual(rankTwrLessonConnections(g68.units, "revise"), []);
});

test("transition connections open a transition practice instead of a sentence-combining move", () => {
  const move = MOVES.find((item) => item.id === "transitions");
  assert.ok(move);
  assert.equal(
    planText(move, {
      first: "the class measured the sunny path",
      result: "they found it was warmer",
    }),
    "First, the class measured the sunny path\nAs a result, they found it was warmer",
  );
});

test("a lesson without readable source text is not offered as a connection", () => {
  const unit = {
    id: "empty-source",
    title: { en: "Energy study" },
    texts: { missing: { title: { en: "A title with no reading" } } },
    lessons: [
      {
        id: "1",
        title: { en: "Cause and effect" },
        goal: { en: "I can find causes and effects in a text." },
        steps: [{ t: "read", text: "missing" }],
      },
    ],
  };
  assert.deepEqual(rankTwrLessonConnections([unit], "because-but-so"), []);
});

test("a matched lesson opens its source on the TWR writing desk with grade and move", () => {
  const unit = g68.units.find((item) => item.id === "energy-inventions");
  const lesson = unit.lessons.find((item) => item.id === "2");
  const url = new URL(twrLessonHref("6-8", unit, lesson, "because"), "https://example.test");
  assert.equal(url.pathname, "/access-practice-lab/twr");
  assert.equal(url.searchParams.get("grades"), "6-8");
  assert.equal(url.searchParams.get("desk"), "1");
  assert.equal(url.searchParams.get("lesson"), "energy-inventions:2");
  assert.equal(url.searchParams.get("move"), "because");
});

test("paragraph remains the default writing desk move when no move is requested", () => {
  assert.equal(selection("").move.id, "paragraph");
  assert.equal(selection("?move=transitions").move.id, "transitions");
});

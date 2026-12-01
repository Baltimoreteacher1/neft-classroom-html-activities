// Unit tests for tools/lib/bcpss-writing-lessons.mjs (Writing Lab -> real lesson companions) and the runtime
// projection withWritingLessons in functions/_lib/bcpss/lesson-links.js.
import assert from "node:assert/strict";
import { test } from "node:test";
import { withWritingLessons } from "../functions/_lib/bcpss/lesson-links.js";
import { linkWriting, skillScore } from "./lib/bcpss-writing-lessons.mjs";

const lesson = (sequence, title, fn, terms) => ({
  id: `g9-sci-u1-l${String(sequence).padStart(2, "0")}`,
  sequence,
  title,
  content_objective: title,
  language_objective: { function: fn },
  vocab: terms.map((term) => ({ term, new_or_review: "new" })),
});

// The standard lesson sequence: each lesson names one language skill plainly, vocabulary cycles.
const standard = [
  lesson(1, "Meet “orbit” and “planet”", "define key words and use them in a sentence", [
    "orbit",
    "planet",
  ]),
  lesson(2, "Say it with “rover”", "use key words in complete spoken sentences", [
    "rover",
    "orbit",
  ]),
  lesson(
    3,
    "Notice how the sentence works",
    "explain how a mentor sentence is built and use its pattern to explain a unit idea",
    ["planet"],
  ),
  lesson(
    4,
    "Join ideas around “gravity”",
    "connect two unit ideas with a word that shows their relationship",
    ["gravity", "rover"],
  ),
  lesson(
    5,
    "Find and fix the mistake",
    "revise an unclear or inaccurate sentence so its meaning is precise",
    ["orbit"],
  ),
  lesson(6, "Read like a detective", "find language evidence in a short text", ["rover"]),
  lesson(7, "Put the ideas in order", "sequence steps, events, or ideas with signal words", [
    "planet",
  ]),
  lesson(
    8,
    "Give a reason",
    "support a claim with relevant evidence and explain how the evidence fits",
    ["gravity"],
  ),
  lesson(9, "Show what you know", "explain the unit's big idea in your own words", ["orbit"]),
];

const writing = {
  genre: "argue",
  lessons: [
    { id: "A", title: "How rovers explore" },
    { id: "B", title: "Gravity and orbits" },
  ],
  source: { title: "Rovers", lesson: "A", text: "A rover drives on a planet." },
  notes: [{ sentence: "A rover drives.", note: "rover drives" }],
  bbs: [{ lesson: "B", kernel: "Gravity pulls the rover", because: "x", but: "y", so: "z" }],
  expand: [{ lesson: "A", kernel: "The rover moved.", parts: {}, model: "The rover moved." }],
  fragments: [{ text: "Rover on Mars.", is_sentence: false, fix: "The rover is on Mars." }],
  appositives: [{ lesson: "B", sentence: "An orbit, ___, is a path.", noun: "orbit" }],
  subordinate: [
    {
      lesson: "A",
      conjunction: "when",
      stem: "the rover lands",
      model: "When the rover lands, it waits.",
    },
  ],
  spo: { details: [{ note: "rover → planet", lesson: "A" }] },
  counter: {
    lesson: "B",
    claim: "Gravity matters.",
    opposing: "It does not.",
    rebuttal: "It does.",
    evidence: [],
  },
  prompt: { l1_2: "Tell about gravity" },
  model: { l1_2: "Gravity pulls." },
  revise: ["Did I name the planet?"],
};

test("skillScore finds the lesson that names each step's skill", () => {
  const best = (step) =>
    [...standard].sort((a, b) => skillScore(step, b) - skillScore(step, a))[0].sequence;
  assert.equal(best("bbs"), 4);
  assert.equal(best("appos"), 1);
  assert.equal(best("frag"), 5);
  assert.equal(best("notes"), 6);
  assert.equal(best("counter"), 8);
  assert.equal(best("draft"), 9);
});

test("standard sequence: steps and items follow the skill lesson", () => {
  const map = linkWriting({ writing, lessons: standard });
  const seq = (id) => standard.find((l) => l.id === id).sequence;
  assert.equal(seq(map.steps.bbs), 4);
  assert.equal(seq(map.steps.appos), 1);
  assert.equal(seq(map.steps.sub), 3);
  assert.equal(seq(map.steps.revise), 5);
  assert.equal(seq(map.items.bbs[0]), 4);
  assert.equal(seq(map.items.appositives[0]), 1);
  assert.equal(seq(map.items.counter), 8);
  // Only lessons the writing uses are listed, in teaching order, each with its skill and steps.
  const seqs = map.lessons.map((l) => l.sequence);
  assert.deepEqual(
    seqs,
    [...seqs].sort((a, b) => a - b),
  );
  for (const l of map.lessons) {
    assert.ok(l.skill.length > 10);
    assert.ok(l.steps.length > 0);
  }
  for (const l of map.links) assert.ok(standard.some((x) => x.id === l.id));
});

test("hand-authored lessons: vocabulary leads when no lesson names the skill plainly", () => {
  const authored = [
    lesson(1, "Describe a ratio", "describe a ratio in order", ["ratio"]),
    lesson(2, "Percent as a rate per 100", "explain what a percent means", ["percent"]),
  ];
  const w = {
    ...writing,
    genre: "explain",
    counter: undefined,
    lessons: [{ id: "A", title: "Percent" }],
    expand: [
      {
        lesson: "A",
        kernel: "The team won.",
        parts: { what: "80 percent of games" },
        model: "80 percent",
      },
    ],
  };
  const map = linkWriting({ writing: w, lessons: authored });
  assert.equal(map.items.expand[0], authored[1].id);
  assert.equal(map.links.find((l) => l.item === "expand[0]").how, "terms");
  assert.equal(map.steps.counter, undefined);
});

test("withWritingLessons swaps focus letters for real lesson ids and keeps the authored focus", () => {
  const map = linkWriting({ writing, lessons: standard });
  const out = withWritingLessons(writing, { writing: map });
  assert.deepEqual(out.focus, writing.lessons);
  assert.equal(out.lessons, map.lessons);
  assert.equal(out.step_lessons, map.steps);
  assert.equal(out.source.lesson, map.items.source);
  assert.equal(out.bbs[0].lesson, map.items.bbs[0]);
  assert.equal(out.spo.details[0].lesson, map.items.details[0]);
  assert.equal(out.counter.lesson, map.items.counter);
  assert.equal(writing.bbs[0].lesson, "B", "input is not mutated");
  assert.equal(withWritingLessons(writing, null), writing);
  assert.equal(withWritingLessons(null, { writing: map }), null);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  categoriesOf,
  checkParallelSentence,
  scoreColorCoding,
} from "../bcpss-teachers/writing-lab/wl-mentor-sentence.js";

const MENTOR = {
  mentor_sentence:
    "To find the surface area of the box, I decomposed its net into six rectangles because every face of a rectangular prism is a rectangle.",
  gist: "The speaker splits a flat pattern into rectangles and explains why that works.",
  chunks: [
    {
      text: "To find the surface area of the box,",
      role: "The goal",
      color_token: "concept",
      student_question: "What does the speaker want to find out?",
    },
    {
      text: "I decomposed its net into six rectangles",
      role: "The strategy",
      color_token: "precision",
      student_question: "What did the speaker do?",
    },
    {
      text: "because",
      role: "The reason signal",
      color_token: "connector",
      student_question: "Which word tells you a reason is coming?",
    },
    {
      text: "every face of a rectangular prism is a rectangle.",
      role: "The proof",
      color_token: "evidence",
      student_question: "What fact makes the strategy work?",
    },
  ],
};

test("categoriesOf: the real four categories from this unit's mentor sentence, in order", () => {
  assert.deepEqual(categoriesOf(MENTOR.chunks), ["concept", "precision", "connector", "evidence"]);
});

test("scoreColorCoding: all four tapped correctly", () => {
  const r = scoreColorCoding(MENTOR.chunks, ["concept", "precision", "connector", "evidence"]);
  assert.deepEqual(r, { correct: 4, total: 4, firstWrongIndex: -1 });
});

test("scoreColorCoding negative control: a wrong tap is counted and located, not silently passed", () => {
  const r = scoreColorCoding(MENTOR.chunks, ["concept", "evidence", "connector", "evidence"]);
  assert.equal(r.correct, 3);
  assert.equal(r.firstWrongIndex, 1);
});

test("scoreColorCoding: untapped chunks (null) count as neither correct nor the first wrong", () => {
  const r = scoreColorCoding(MENTOR.chunks, ["concept", null, null, null]);
  assert.equal(r.correct, 1);
  assert.equal(r.firstWrongIndex, -1, "an untapped chunk is not yet wrong");
});

test("checkParallelSentence: a real parallel sentence about new content passes", () => {
  const r = checkParallelSentence(
    "To find the volume of the tank, I multiplied its length, width and height because volume measures the space inside a solid.",
    MENTOR,
  );
  assert.deepEqual(r, { ok: true, issue: null });
});

test("checkParallelSentence negative control: copying the mentor sentence (near-verbatim) is rejected", () => {
  const r = checkParallelSentence(
    "To find the surface area of the box, I decomposed its net into six rectangles because every face is a rectangle.",
    MENTOR,
  );
  assert.equal(r.ok, false);
  assert.equal(r.issue, "too-similar");
});

test("checkParallelSentence negative control: no reason signal at all is rejected", () => {
  const r = checkParallelSentence(
    "To find the volume of the tank, I multiplied its length, width and height.",
    MENTOR,
  );
  assert.equal(r.ok, false);
  assert.equal(r.issue, "no-reason-signal");
});

test("checkParallelSentence negative control: an empty answer is rejected, not scored as passing", () => {
  assert.deepEqual(checkParallelSentence("", MENTOR), { ok: false, issue: "empty" });
  assert.deepEqual(checkParallelSentence("   ", MENTOR), { ok: false, issue: "empty" });
});

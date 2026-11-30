import assert from "node:assert/strict";
import { lessonReadingVocabulary } from "../bcpss-teachers/vocab-reader.js";
import { lessonVocabularyFocus, normalizeVocab } from "../bcpss-teachers/vocab-studio.js";

const raw = JSON.stringify([
  { word: "coefficient", definition: "A number that multiplies a variable." },
  { word: "expression", definition: "Numbers, variables, and operations." },
]);
const studioVocab = normalizeVocab(raw);
const lesson = {
  id: "u2-l3",
  sequence: 3,
  title: "Write expressions",
  vocab: ["EXPRESSION", "unlisted term"],
};

const vocabFocus = lessonVocabularyFocus(lesson, studioVocab);
assert.deepEqual(
  vocabFocus.map((word) => word.word),
  ["expression"],
);
assert.equal(vocabFocus[0].definition, "Numbers, variables, and operations.");
assert.deepEqual(lessonVocabularyFocus({ vocab: ["missing"] }, studioVocab), []);
assert.deepEqual(lessonVocabularyFocus(undefined, studioVocab), []);

const readerVocab = studioVocab.map(({ word, definition }) => ({ term: word, def: definition }));
assert.deepEqual(
  lessonReadingVocabulary(lesson, readerVocab).map((word) => word.term),
  ["expression"],
);
assert.deepEqual(lessonReadingVocabulary({ vocab: ["missing"] }, readerVocab), []);
assert.deepEqual(lessonReadingVocabulary(undefined, readerVocab), []);

console.log("BCPSS lesson-aware overview/vocabulary helper checks passed.");

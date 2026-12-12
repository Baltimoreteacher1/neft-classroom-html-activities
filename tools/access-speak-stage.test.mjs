// "Say it, see it" (access-practice-lab/src/speak-stage.js): which words become chips, and that every Speaking task
// gets a picture (its own, a lab scene, or none when its own chart or table is the picture).
import assert from "node:assert/strict";
import test from "node:test";
import { speakStageHTML, stageWords } from "../access-practice-lab/src/speak-stage.js";
import { rawText } from "../access-practice-lab/src/util.js";

const I = { spanish: false, bilingual: false, T: (en) => en, S: (en) => en };

test("stageWords takes up to six distinct single words from array or object vocabulary", () => {
  const vocab = [
    ["slide", "a", "x"],
    ["slide", "dup", "x"],
    { word: "swing" },
    ["a very very long phrase that is not a chip", "", ""],
    "tree",
  ];
  assert.deepEqual(stageWords({ vocabulary: vocab }), ["slide", "swing", "tree"]);
  assert.equal(
    stageWords({ vocabulary: Array.from({ length: 9 }, (_, i) => [`w${i}`]) }).length,
    6,
  );
  assert.deepEqual(stageWords({}), []);
});

test("a task with its own picture and words gets a board, chips and a polite live region", () => {
  const a = {
    id: "t1",
    picture: { src: "pictures/68-classroom.svg", alt: "A classroom." },
    vocabulary: [["desk"], ["board"]],
  };
  const out = rawText(speakStageHTML(a, I));
  assert.match(out, /data-ss="t1"/);
  assert.equal((out.match(/data-ss-word=/g) || []).length, 2);
  assert.match(out, /aria-live="polite"/);
});

test("a task whose chart is its picture gets no generated scene", () => {
  const a = { id: "t2", chart: { kind: "bar", data: [] }, vocabulary: [["panel"]] };
  assert.equal(rawText(speakStageHTML(a, I)), "");
});

test("a task with no picture gets a lab scene or idea card with alt text", () => {
  const a = {
    id: "t3",
    title: "Playground talk",
    prompt: "Tell about the playground.",
    vocabulary: [["slide"]],
  };
  const out = rawText(speakStageHTML(a, I));
  assert.match(out, /<svg/);
  assert.match(out, /aria-label="[^"]+"/);
});

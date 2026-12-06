// Language Lens (lp/assets/language-lens.js): the feedback is deterministic, never a score, never rewrites, and
// suggests the one next move a teacher would expect for each kind of draft.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const { analyzeWriting, nextStep, KLU_WORDS, LENS_TEXT, NEXT } = await import(
  "../../lp/assets/language-lens.js"
);

test("every Key Language Use has word groups, each with a label in both languages", () => {
  for (const klu of ["Narrate", "Inform", "Explain", "Argue"]) {
    for (const id of Object.keys(KLU_WORDS[klu])) {
      assert.ok(LENS_TEXT[`g_${id}`]?.en && LENS_TEXT[`g_${id}`]?.es, id);
      assert.notEqual(LENS_TEXT[`g_${id}`].en, LENS_TEXT[`g_${id}`].es);
    }
  }
  for (const [k, v] of Object.entries(NEXT)) assert.ok(v.en && v.es && v.en !== v.es, k);
});

test("the next step follows a fixed order a teacher can predict", () => {
  const n = (text, klu = "Narrate") => analyzeWriting(text, { klu, glossary: ["station"] }).next;
  assert.equal(n("I go."), "start");
  assert.equal(n("I go train. I see map. I walk north. I see museum."), "connect");
  assert.equal(n("first I went to the station. Then I saw a map"), "marks");
  assert.equal(
    n("I went first. I saw a map then. I walked north when it rained. I found it."),
    "openers",
  );
  assert.equal(
    n("First the plant got light and water. Then it grew tall. It had six leaves.", "Explain"),
    "add-cause",
  );
  assert.equal(
    n(
      "I think we should pick the park because it is near the station. For example, it is big. However, it is far. Therefore, it is best.",
      "Argue",
    ),
    "keep",
  );
});

test("task words are found with simple endings, and the analysis is the same every time", () => {
  const text = "We arrived at the stations and crossed two bridges.";
  const r = analyzeWriting(text, {
    klu: "Narrate",
    glossary: ["arrive", "station", "bridge", "goods"],
  });
  assert.deepEqual(r.word.used, ["arrive", "station", "bridge"]);
  assert.deepEqual(r.word.unused, ["goods"]);
  assert.deepEqual(
    analyzeWriting(text, { klu: "Narrate" }),
    analyzeWriting(text, { klu: "Narrate" }),
  );
});

test("feedback never states a score or a level, in either language", () => {
  const drafts = [
    "",
    "I go.",
    "When I arrived, I looked. Then I left. Finally I ate.",
    "the dog. the cat",
  ];
  for (const d of drafts) {
    for (const klu of Object.keys(KLU_WORDS)) {
      const r = analyzeWriting(d, { klu, glossary: ["map"] });
      for (const l of ["en", "es"]) {
        const s = nextStep(r, { klu, l });
        assert.ok(s.length > 10, s);
        assert.doesNotMatch(s, /\{|\}|undefined|score|level|nivel|nota|\d+ ?%/i, s);
      }
    }
  }
});

test("the lens sends and stores nothing", () => {
  const src = readFileSync(new URL("../../lp/assets/language-lens.js", import.meta.url), "utf8");
  assert.doesNotMatch(
    src,
    /fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB/,
  );
});

// Tell it back (tools/lp/site/retell.mjs -> lp/assets/retell.js): one retell step after the questions of every
// reading and listening set. These checks prove, on EVERY such set, that the step is generated from the set's own
// words, follows its Key Language Use, quotes no passage or script line (so it cannot leak an answer), and that the
// saved record is cleaned and the supports fade and return.
import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { cleanRecord, supportFor, usedTerms, wordCount } from "../../lp/assets/retell-model.js";
import { loadData } from "./site/data.mjs";
import { retellData, retellPanel, retellSheet, retellWords } from "./site/retell.mjs";
import { loadTermPictures, setGlossary } from "./site/words.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const data = loadData(ROOT);
const pictures = loadTermPictures(ROOT);
const sets = data.practice.filter((s) => Array.isArray(s.items));
const panels = sets.map((s) => ({
  s,
  words: retellWords(s, pictures),
  panel: String(retellPanel(s, data)),
  sheet: String(retellSheet(s, data)),
}));

const DETAIL = {
  Narrate: "What happened first, and what happened next?",
  Inform: "What is one important detail?",
  Explain: "Why did it happen?",
  Argue: "What is the idea, and what supports it?",
};

test("the sweep covers every reading and listening set", () => {
  assert.ok(sets.length >= 18, `only ${sets.length} reading/listening sets`);
  assert.ok(
    sets.every((s) => s.domain === "reading" || s.domain === "listening"),
    "a set with items is not reading or listening",
  );
});

test("words: 3+ chips per set, each the set's own glossary term with a picture", () => {
  for (const { s, words } of panels) {
    assert.ok(words.length >= 3, `${s.id}: ${words.length} chips`);
    const gloss = setGlossary(s);
    for (const w of words) {
      const g = gloss.find((x) => x.term === w.term);
      assert.ok(g, `${s.id}: ${w.term} is not in the glossary`);
      assert.ok(w.emoji, `${s.id}: ${w.term} has no picture`);
    }
    assert.equal(
      new Set(words.map((w) => w.term.toLowerCase())).size,
      words.length,
      `${s.id}: repeats`,
    );
    assert.ok(words.length <= 8, `${s.id}: more than 8 chips`);
  }
});

test("panel: three prompts, the Key Language Use's question, a frame, a word chip and a labelled text area", () => {
  for (const { s, words, panel } of panels) {
    assert.match(panel, new RegExp(`data-retell="${s.id}"`), s.id);
    assert.equal((panel.match(/class="retell-n"/g) || []).length, 3, `${s.id}: prompts`);
    assert.ok(panel.includes(DETAIL[s.klu]), `${s.id}: no ${s.klu} prompt`);
    assert.equal((panel.match(/data-frame="/g) || []).length, 3, `${s.id}: frames`);
    assert.equal((panel.match(/data-word="/g) || []).length, words.length, `${s.id}: chips`);
    assert.match(panel, /<label for="retell-[^"]+-text"/, `${s.id}: text area has no label`);
    assert.match(panel, /data-i18n="retell\.title"/, `${s.id}: title is not translatable`);
    assert.match(panel, /No score|There is no score/, `${s.id}: no score statement`);
  }
});

test("panel and sheet quote no passage sentence or script line", () => {
  for (const { s, panel, sheet } of panels) {
    const lines = [...(s.passage?.paragraphs || []), ...(s.script?.lines || []).map((l) => l.text)];
    for (const line of lines)
      for (const sentence of String(line).split(/(?<=[.!?])\s+/)) {
        const t = sentence.trim();
        if (!t) continue;
        assert.ok(!panel.includes(t), `${s.id}: the panel quotes "${t.slice(0, 40)}"`);
        assert.ok(!sheet.includes(t), `${s.id}: the sheet quotes "${t.slice(0, 40)}"`);
      }
  }
});

test("print sheet: the same prompts, a word box, and ruled lines; no script", () => {
  for (const { s, words, sheet } of panels) {
    assert.match(sheet, /Tell it back/, s.id);
    assert.match(sheet, /class="write-lines"/, `${s.id}: no lines to write on`);
    if (words.length) assert.match(sheet, /Word box:/, `${s.id}: no word box`);
    assert.ok(!sheet.includes("data-i18n"), `${s.id}: a print sheet should be plain`);
  }
});

test("data for the page names the set and exactly its chip terms", () => {
  for (const { s, words } of panels) {
    const d = retellData(s, pictures);
    assert.equal(d.id, s.id);
    assert.deepEqual(
      d.words,
      words.map((w) => w.term),
    );
  }
});

test("a plural or -ed/-ing form of a set word counts as used; another word does not", () => {
  assert.deepEqual(
    usedTerms("The surfaces absorbed the heat.", ["surfaces", "absorb", "reflect"]),
    ["surfaces", "absorb"],
  );
  assert.deepEqual(usedTerms("It reflects light.", ["reflect"]), ["reflect"]);
  assert.deepEqual(usedTerms("The surface absorbs heat.", ["surfaces"]), ["surfaces"]);
  assert.deepEqual(usedTerms("", ["heat"]), []);
  assert.deepEqual(usedTerms("The water is warm.", ["heat"]), []);
  assert.equal(wordCount("  one  two\nthree "), 3);
});

test("supports start full, fade to light only after a completed retell with 2+ words, and never lock", () => {
  const terms = ["heat", "absorb"];
  assert.equal(supportFor(null), "full");
  assert.equal(supportFor({ doneAt: null, words: 80, used: terms }), "full");
  assert.equal(supportFor({ doneAt: 1, words: 12, used: ["heat"] }), "full");
  assert.equal(supportFor({ doneAt: 1, words: 40, used: ["heat"] }), "full");
  assert.equal(supportFor({ doneAt: 1, words: 40, used: terms }), "light");
  // the record keeps a chosen level, including "on my own", so the fade is always reversible
  for (const support of ["full", "light", "none"])
    assert.equal(cleanRecord({ v: 1, support, supportChosen: true }, terms).support, support);
  // a level the student never chose is not stored as a choice: the next visit fades from the work
  const earned = cleanRecord({ v: 1, words: 40, used: terms, doneAt: 1 }, terms);
  assert.equal(earned.supportChosen, false);
  assert.equal(supportFor(earned), "light");
});

test("a saved retell is cleaned: bad version dropped, unknown words removed, fields clamped", () => {
  const terms = ["heat", "absorb"];
  assert.equal(cleanRecord(null, terms), null);
  assert.equal(cleanRecord({ v: 2, draft: "x" }, terms), null);
  const r = cleanRecord(
    {
      v: 1,
      draft: "Heat moves.",
      words: 2,
      used: ["heat", "not-a-word"],
      checklist: [true, 0, 1],
      support: "light",
      doneAt: 123,
    },
    terms,
  );
  assert.deepEqual(r.used, ["heat"]);
  assert.deepEqual(r.checklist, [true, false, true]);
  assert.equal(r.support, "light");
  assert.equal(r.doneAt, 123);
  const bad = cleanRecord({ v: 1, support: "maximum", checklist: "yes", doneAt: "soon" }, terms);
  assert.equal(bad.support, "full");
  assert.deepEqual(bad.checklist, [false, false, false]);
  assert.equal(bad.doneAt, null);
  assert.equal(cleanRecord({ v: 1, draft: "a".repeat(9000) }, terms).draft.length, 4000);
});

test("the build is deterministic", () => {
  for (const s of sets.slice(0, 6)) {
    assert.equal(String(retellPanel(s, data)), String(retellPanel(s, data)), s.id);
    assert.equal(String(retellSheet(s, data)), String(retellSheet(s, data)), s.id);
  }
});

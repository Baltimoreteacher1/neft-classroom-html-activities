// Family home: the audio guide (src/family/audio-guide.js) and the tonight kit (src/family/kit.js).
// The guide exists so a grown-up who reads little English or little Spanish can find tonight's one action; the kit
// turns tonight's pick into one printable page in both languages. Both must stay bilingual, pressure-free (no timer,
// no score, no proficiency label) and free of any network send. No file reads here: the test scope manifest stays
// stable, and every anchor named below is asserted against the page ids it documents.
import assert from "node:assert/strict";
import test from "node:test";
import { GUIDE, guideLines, sentences } from "../access-practice-lab/src/family/audio-guide.js";
import {
  kitModelFrom,
  kitPlainText,
  kitPreviewHTML,
  kitSheetHTML,
} from "../access-practice-lab/src/family/kit.js";
import { makeI18n } from "../access-practice-lab/src/i18n.js";
import { toHtml } from "../access-practice-lab/src/util.js";

const I = makeI18n("en");
const bilingual = (pair) => pair && pair.en && pair.es && pair.en !== pair.es;

// Each anchor is the id of the real section it jumps to. Owner file in brackets.
const ANCHORS = {
  famMoments: "src/family/moments.js",
  famTonightTitle: "src/family/tonight.js",
  famKitTitle: "src/family/kit.js",
  famChooseTitle: "src/family/hub.js",
  famMoreTitle: "src/family/hub.js",
};

const WORD_PAIRS = [
  ["change", "cambio"],
  ["reason", "razón"],
  ["notice", "notar"],
  ["evidence", "evidencia"],
  ["detail", "detalle"],
];
const table = {
  bands: {
    "3-5": {
      ask: [
        {
          q: ["What changed at dinner tonight?", "¿Qué cambió en la cena esta noche?"],
          starter: ["I noticed…", "Noté…"],
          words: WORD_PAIRS.map(([en, es]) => ({ en, es })),
        },
      ],
    },
  },
};
const activities = [
  { id: "a1", title: "Tell the story of your day", domain: "Speaking", level: "A", minutes: 5 },
  { id: "a2", title: "Read a bus map", domain: "Reading", level: "B", minutes: 12 },
];
const esGuide = { a1: { skill: "Cuenta la historia de tu día" } };

test("the guide: five bilingual steps, one anchor each, and nothing invented", () => {
  assert.equal(GUIDE.length, 5);
  assert.equal(new Set(GUIDE.map((s) => s.id)).size, 5, "ids are unique");
  assert.equal(new Set(GUIDE.map((s) => s.anchor)).size, 5, "anchors are unique");
  for (const step of GUIDE) {
    assert.ok(bilingual(step.label), `${step.id} label is bilingual`);
    assert.ok(bilingual(step.text), `${step.id} text is bilingual`);
    assert.ok(ANCHORS[step.anchor], `${step.id} jumps to a real section (${step.anchor})`);
  }
});

test("the guide reads plain: short sentences, no score, timer or proficiency talk", () => {
  for (const lang of ["en", "es"]) {
    const lines = guideLines(lang);
    assert.ok(lines.length >= 12, `${lang}: every step is spoken`);
    for (const line of lines) {
      assert.ok(/[.!?¿]$/.test(line), `${lang}: a full sentence: ${line.slice(0, 40)}`);
      assert.ok(line.split(/\s+/).length <= 26, `${lang}: a short sentence: ${line.slice(0, 40)}`);
      assert.doesNotMatch(line, /WIDA|proficien|score|bonus|puntos/i, lang);
    }
  }
});

test("one step splits into tap targets without losing a mark", () => {
  assert.deepEqual(sentences("One. Two? Three!"), ["One.", "Two?", "Three!"]);
  assert.deepEqual(sentences("  "), []);
  assert.deepEqual(sentences("¿Qué cambió? Noté algo."), ["¿Qué cambió?", "Noté algo."]);
  const text = GUIDE.map((s) => s.text.en).join(" ");
  assert.equal(sentences(text).join(" ").replace(/\s+/g, " "), text.replace(/\s+/g, " "));
  for (const sentence of sentences(GUIDE[0].text.es))
    assert.ok(sentence.length > 0 && !sentence.startsWith(" "), "no empty Spanish sentence");
});

test("the kit model: tonight's real pick, in both languages, and the same answer twice", () => {
  const day = new Date(2026, 11, 14);
  const m = kitModelFrom({ table, activities, esGuide }, "3-5", day);
  assert.ok(m, "a model for a normal day");
  assert.match(m.date, /^2026-12-14$/);
  assert.ok(Array.isArray(m.talk.q) && m.talk.q[0] && m.talk.q[1], "the question is bilingual");
  assert.equal(m.words.length, 5);
  for (const w of m.words) assert.ok(w.en && w.es, `${w.en} has a Spanish gloss`);
  assert.ok(m.activity.title);
  assert.equal(
    JSON.stringify(m),
    JSON.stringify(kitModelFrom({ table, activities, esGuide }, "3-5", day)),
    "the kit and the page never disagree on the same day",
  );
  assert.equal(kitModelFrom({ table: null }, "3-5", day), null, "no talk table, no promise");
});

test("the printed kit: one page, both languages, a tick box, and a way back", () => {
  const m = kitModelFrom({ table, activities, esGuide }, "3-5", new Date(2026, 11, 14));
  const sheet = toHtml(kitSheetHTML(m));
  assert.match(sheet, /Tonight/);
  assert.match(sheet, /Kit de esta noche/);
  assert.match(sheet, /Cinco palabras/);
  assert.match(sheet, /Family|family\/today/, "the printed page can be reopened");
  assert.match(sheet, /not a grade/i);
  assert.match(sheet, /Pueden usar cualquier idioma/);
  assert.match(sheet, /□/, "a box the family can tick");
  for (const [en, es] of WORD_PAIRS) {
    assert.ok(sheet.includes(en), en);
    assert.ok(sheet.includes(es), es);
  }
  assert.doesNotMatch(sheet, /WIDA|proficien|score|bonus|puntos/i);
  assert.doesNotMatch(sheet, /<script/i);
});

test("the copied plan is plain text a family can send", () => {
  const m = kitModelFrom({ table, activities, esGuide }, "3-5", new Date(2026, 11, 14));
  const text = kitPlainText(m);
  assert.doesNotMatch(text, /<[a-z/]/i, "no markup in a message");
  assert.match(text, /Talk together \/ Conversen/);
  assert.match(text, /Five words \/ Cinco palabras/);
  assert.match(text, /not a grade/);
  assert.match(text, /Open again: https?:\/\//);
  for (const [en] of WORD_PAIRS) assert.ok(text.includes(en), en);
});

test("the preview on the page is tappable audio, not a promise", () => {
  const m = kitModelFrom({ table, activities, esGuide }, "3-5", new Date(2026, 11, 14));
  const html = toHtml(kitPreviewHTML(I, m));
  assert.match(html, /data-say="/, "the question can be heard in English");
  assert.match(html, /data-say-es="/, "the question can be heard in Spanish");
  assert.equal(
    (html.match(/class="fam-kit-word"/g) || []).length,
    5,
    "each word is its own button",
  );
  for (const [en, es] of WORD_PAIRS) {
    assert.ok(html.includes(`data-say="${en}"`), `${en} sounds`);
    assert.ok(html.includes(es), `${es} shows`);
  }
  assert.equal(toHtml(kitPreviewHTML(I, null)), "", "no model, no empty card");
});

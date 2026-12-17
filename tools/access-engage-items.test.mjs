// Richer interactions: the mapping names real activities that fit, and answering through them is the same as
// answering through the standard controls (access-practice-lab/src/engage/items/).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { heardOn } from "../access-practice-lab/src/engage/items/compare.js";
import {
  karaokeHTML,
  sentencesOf,
  wordAtChar,
  wordAtTime,
  wordsOf,
} from "../access-practice-lab/src/engage/items/karaoke.js";
import {
  kindsFor,
  presentClick,
  presentFor,
  presentHTML,
  presentReady,
} from "../access-practice-lab/src/engage/items/present.js";
import { isCorrect } from "../access-practice-lab/src/grade.js";
import { makeI18n } from "../access-practice-lab/src/i18n.js";
import { rawText } from "../access-practice-lab/src/util.js";

const en = makeI18n("en");
const read = (path) =>
  JSON.parse(
    readFileSync(new URL(`../access-practice-lab/content/${path}`, import.meta.url), "utf8"),
  );
const map = read("interactions.json");
globalThis.CSS ||= { escape: (x) => x };
globalThis.document ||= { getElementById: () => null, querySelector: () => null }; // announce() finds no live region here
const all = new Map();
for (const band of ["g3-5", "g6-8"])
  for (const domain of ["Listening", "Reading", "Speaking", "Writing"])
    for (const level of Object.values(read(`${band}/${domain}.json`).levels))
      for (const a of level.activities) all.set(a.id, { a, domain });

/** A click target that matches one data attribute, like the real button would. */
const tap = (name, value) => ({
  closest: (q) =>
    q === `[${name}]`
      ? { dataset: { [name.slice(5).replace(/-(.)/g, (_, c) => c.toUpperCase())]: value } }
      : null,
});

test("every mapped activity exists, and every kind fits it", () => {
  const perSkill = {};
  for (const id of Object.keys(map.activities)) {
    const hit = all.get(id);
    assert.ok(hit, `${id} is not an activity`);
    for (const kind of kindsFor(hit.a, map)) {
      if (kind === "karaoke-listen") assert.ok(hit.a.script, `${id} has no script`);
      else if (kind === "speak-compare")
        assert.ok(
          hit.domain === "Speaking" && hit.a.type === "constructed" && hit.a.models,
          `${id} has no model answers`,
        );
      else assert.equal(presentFor(hit.a, map), kind, `${kind} does not fit ${id} (${hit.a.type})`);
    }
    perSkill[hit.domain] = (perSkill[hit.domain] || 0) + 1;
  }
  for (const skill of ["Listening", "Reading", "Speaking", "Writing"])
    assert.ok(perSkill[skill] >= 2, skill);
});

test("placing every answer through the new controls is graded correct, and the markup never shows the key", () => {
  for (const id of Object.keys(map.activities)) {
    const { a } = all.get(id);
    const kind = presentFor(a, map);
    if (!kind) continue;
    const fresh = rawText(presentHTML(kind, en, a, undefined));
    assert.doesNotMatch(fresh, /is-right|is-answer|Belongs in/, id);
    let answer;
    const go = (t) => {
      const r = presentClick(kind, en, a, answer, t);
      if (r?.answer) answer = r.answer;
    };
    if (kind === "drag-sort")
      for (const it of a.items) {
        go(tap("data-eg-card", it.id));
        go(tap("data-eg-put", it.answer));
      }
    else if (kind === "highlight-evidence") for (const s of a.answers) go(tap("data-eg-mark", s));
    else if (a.type === "cloze")
      for (const s of a.segments.filter((x) => x.blank)) go(tap("data-eg-tile", s.blank.answer));
    else
      for (const x of a.answer) {
        assert.equal(presentReady(kind, a, answer), false);
        assert.equal(answer, undefined, "an unfinished order is never an answer");
        go(tap("data-eg-add", x));
      }
    assert.ok(isCorrect(a, answer), `${id}: ${JSON.stringify(answer)}`);
  }
});

test("an activity that is not mapped keeps the standard controls", () => {
  const { a } = all.get("g35-w-c-order-bees");
  assert.equal(presentFor(a, map), "");
  assert.equal(presentFor({ ...a, interaction: ["word-tiles"] }, map), "word-tiles");
  assert.equal(
    presentFor({ ...a, interaction: ["drag-sort"] }, map),
    "",
    "a kind that does not fit is ignored",
  );
});

test("karaoke: words, sentences and timing files line up, and the words start closed", () => {
  const text = "The sun heats the water. It rises! Does it cool?";
  assert.deepEqual(
    sentencesOf(text).map((s) => [s.text, s.at]),
    [
      ["The sun heats the water.", 0],
      ["It rises!", 25],
      ["Does it cool?", 35],
    ],
  );
  const words = wordsOf(text);
  assert.equal(words[wordAtChar(words, 25)].word, "It");
  assert.equal(words[wordAtChar(words, 38)].sentence, 2);
  assert.equal(
    wordAtTime(
      {
        words: [
          [0, "The"],
          [0.4, "sun"],
        ],
      },
      0.5,
    ),
    1,
  );
  assert.equal(wordAtTime(null, 1), -1);
  assert.match(rawText(karaokeHTML(en, { script: text })), /<details[^>]*data-eg-karaoke\s*>/);
});

test("the on-device word helper is off until a learner turns it on", () =>
  assert.equal(heardOn(), false));

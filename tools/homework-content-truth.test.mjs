// Family homework content that must not teach something false: 1 is neither prime
// nor composite, a question to one person is not statistical, and one idea has one
// vocabulary entry.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { buildHomeworkGame } from "../scripts/homework-games.mjs";
import { FAMILY_GAME_BANKS } from "../scripts/homework-guided-notes.mjs";
import { termIdentity } from "../scripts/lib/family-plain-definitions.mjs";
import { lessonPath, listLessonDirs, loadLessonConfig } from "./lib/curriculum-source.mjs";

const isPrime = (n) => n > 1 && [...Array(n).keys()].slice(2).every((d) => n % d);
const isComposite = (n) => n > 1 && !isPrime(n);
const BIN_RULES = {
  prime: isPrime,
  composite: isComposite,
  "not prime": (n) => !isPrime(n),
};

function checkNumberBins(set, where) {
  const bins = [set.a.en, set.b.en].map((label) => label.toLowerCase());
  for (const card of set.cards) {
    const rule = BIN_RULES[bins[card.bucket]];
    if (rule) assert.ok(rule(Number(card.t)), `${where}: ${card.t} sorted as ${bins[card.bucket]}`);
  }
}

test("the number sort never files 1 under Composite", () => {
  for (const [topic, set] of Object.entries(FAMILY_GAME_BANKS.sort)) checkNumberBins(set, topic);
  const one = FAMILY_GAME_BANKS.sort.factors.cards.find((card) => card.t === "1");
  assert.ok(one, "the trick card stays: 1 is the case worth talking about");
  assert.match(one.en, /not prime/i);
  assert.match(one.es, /no es primo/i);
});

test("every generated homework page ships a true number sort", () => {
  let checked = 0;
  for (const id of listLessonDirs()) {
    const file = lessonPath(id, "homework.html");
    if (!existsSync(file)) continue;
    const match = /window\.__HW_FAMGAMES__ = (\{.*?\});<\/script>/.exec(readFileSync(file, "utf8"));
    if (!match) continue;
    const { sort } = JSON.parse(match[1]);
    if (!sort) continue;
    checkNumberBins(sort, id);
    checked++;
  }
  assert.ok(checked > 100, `only ${checked} pages checked`);
});

test("Stat Sort cards are questions, and no question to one person counts as statistical", () => {
  const html = buildHomeworkGame(loadLessonConfig("2-1")).html;
  const raw = /data-items='([^']*)'/.exec(html)[1];
  const cards = JSON.parse(raw.replace(/&#39;/g, "'").replace(/&amp;/g, "&"));
  assert.equal(cards.length, 6);
  for (const card of cards) {
    assert.match(card.text, /\?$/, `"${card.text}" is not a question`);
    if (card.bucket === "stat") {
      assert.doesNotMatch(card.text, /\b(your|you|my|I)\b/i, `"${card.text}" has one answer`);
    }
  }
  assert.equal(cards.filter((card) => card.bucket === "stat").length, 4);
});

test("a notebook copy panel lists one idea once", () => {
  const failures = [];
  for (const id of listLessonDirs()) {
    for (const point of loadLessonConfig(id).notebook?.checkpoints || []) {
      const seen = new Set();
      for (const { term } of point.copyPanel?.items || []) {
        if (term && seen.size === seen.add(termIdentity(term)).size)
          failures.push(`${id}: ${term}`);
      }
    }
  }
  assert.deepEqual(failures, []);
});

test("the 3-3 notebook panels give the whole meaning of a scale factor", () => {
  // The panel limit is under 12 words, taken word for word from the definition.
  // Without the closing "by" the card stops in the middle of the sentence.
  const whole = "The number you multiply both parts of a ratio by";
  for (const id of ["3-3", "3-3-part2"]) {
    const config = loadLessonConfig(id);
    const card = config.notebook.checkpoints
      .flatMap((point) => point.copyPanel?.items || [])
      .find((item) => item.term === "Scale factor");
    const full = config.vocabulary.find((v) => v.term === "Scale factor").definition;
    assert.equal(card?.meaning, whole, id);
    assert.ok(full.startsWith(`${whole} `), id);
  }
});

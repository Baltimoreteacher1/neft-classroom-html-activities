import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  buildMiniPractice,
  canPractice,
  PRACTICE_TAGS,
} from "@eduwonderlab/engine/core/radar/mini-practice.js";
import {
  coachSnapshot,
  detectPatterns,
  itemKey,
  normalise,
  recordFixed,
  recordPick,
  recordPracticed,
} from "@eduwonderlab/engine/core/radar/radar.js";
import { choiceFeedbackSpanish } from "../scripts/lib/homework-problems.mjs";
import { lessonPath, loadLessonConfig, REPO_ROOT } from "./lib/curriculum-source.mjs";
import {
  checkLessonRadar,
  checkMiniPractice,
  checkRegistry,
  checkRenderedPage,
  loadRegistry,
  loadSidecar,
} from "./lib/radar.mjs";

const read = (p) => JSON.parse(readFileSync(join(REPO_ROOT, p), "utf8"));
const taxonomy = read("data/misconception-taxonomy.json").taxonomy;
const notes = read("data/family-homework-notes/6-6.json");
const config = loadLessonConfig("6-6");
const registry = loadRegistry();
const clone = (v) => JSON.parse(JSON.stringify(v));
const run = (sidecar, reg = registry) =>
  checkLessonRadar({
    lessonId: "6-6",
    notes,
    config,
    sidecar,
    registry: reg,
    spanishMap: choiceFeedbackSpanish,
  });
const fails = (errors, needle) =>
  assert.ok(
    errors.some((e) => e.includes(needle)),
    `expected an error containing "${needle}", got:\n${errors.slice(0, 5).join("\n")}`,
  );

// ---- the shipped data passes -----------------------------------------------------------------
const sidecar = loadSidecar("6-6");
assert.deepEqual(checkRegistry(registry, taxonomy), []);
assert.deepEqual(run(sidecar), []);
assert.ok(Object.keys(registry).length >= 40, "40+ named grade-6 patterns");
assert.equal(sidecar.items.length, 22, "every 6-6 multiple-choice item is covered");
const distractors = sidecar.items.reduce((n, s) => n + s.tags.filter(Boolean).length, 0);
assert.equal(distractors, 61, "all 61 distractors are named");

// ---- every gate fires on a deliberately broken fixture --------------------------------------
{
  const s = clone(sidecar);
  s.items[1].tags[0] = null;
  fails(run(s), "distractor has no named misconception");
}
{
  const s = clone(sidecar);
  s.items[0].tags[1] = "expr-multiply-coefficients";
  fails(run(s), "the correct choice carries a tag");
}
{
  const s = clone(sidecar);
  s.items[1].tags[0] = "not-a-real-tag";
  fails(run(s), "unknown radar tag");
}
{
  const s = clone(sidecar);
  s.items = s.items.filter((i) => i.path !== "warmup[2]");
  fails(run(s), "warmup[2]: no radar entry");
}
{
  const s = clone(sidecar);
  s.items.find((i) => i.path === "powerUp").stem = "Which expression is equivalent to 9x + 9x?";
  fails(run(s), "radar stem does not match");
}
{
  const s = clone(sidecar);
  s.items.find((i) => i.path === "powerUp").feedback.en[0] = "";
  fails(run(s), "no EN feedback");
}
{
  const s = clone(sidecar);
  s.items.find((i) => i.path === "transfer").feedback.es[1] = "";
  fails(run(s), "no ES feedback");
}
{
  const s = clone(sidecar);
  s.items.find((i) => i.path === "powerUp").feedback.en[0] = "That answer is wrong. Try again.";
  fails(run(s), "blames the learner");
}
{
  const s = clone(sidecar);
  s.items.find((i) => i.path === "powerUp").feedback.es[0] =
    "Revisen el 5 y el 2. Escriban cuántos grupos hay.";
  fails(run(s), "Spanish register");
}
{
  const s = clone(sidecar);
  s.esStatus = "reviewed";
  fails(run(s), "needs_review");
}
{
  const s = clone(sidecar);
  s.items.push({ path: "warmup[9]", stem: "Ghost", tags: [null, "expr-drop-constant"] });
  fails(run(s), "radar entry for a missing item");
}
{
  const reg = clone(registry);
  reg["expr-drop-constant"].kind = "That is incorrect, you should have kept the 3.";
  fails(checkRegistry(reg, taxonomy), "blames the learner");
}
{
  const reg = clone(registry);
  reg["expr-drop-constant"].kindEs = reg["expr-drop-constant"].kind;
  fails(checkRegistry(reg, taxonomy), "Spanish copies English");
}
{
  const reg = clone(registry);
  reg["expr-drop-constant"].askEs = "";
  fails(checkRegistry(reg, taxonomy), "missing askEs");
}
{
  const reg = clone(registry);
  reg["expr-drop-constant"].insightTag = "no-such-taxonomy-key";
  fails(checkRegistry(reg, taxonomy), "insightTag");
}
{
  const reg = Object.fromEntries(Object.entries(registry).slice(0, 20));
  fails(checkRegistry(reg, taxonomy), "needs 40+");
}
{
  // a tag with no template cannot be practised
  const s = clone(sidecar);
  s.items[1].tags[0] = "stat-center-vs-spread";
  fails(run(s), "no mini-practice template");
}
{
  // a mini-practice choice naming a tag outside the registry is refused
  const reg = clone(registry);
  delete reg["expr-coefficients-without-letter"];
  fails(checkMiniPractice("expr-multiply-coefficients", [], reg, 5), "unknown tag");
}

// ---- the rendered page ----------------------------------------------------------------------
const html = readFileSync(lessonPath("6-6", "homework.html"), "utf8");
assert.deepEqual(
  checkRenderedPage("6-6", html, registry),
  [],
  "the shipped 6-6 page carries its radar",
);
fails(
  checkRenderedPage("6-6", html.replace(/ data-radar-tags='[^']*'/, ""), registry),
  "no radar tags",
);
fails(
  checkRenderedPage(
    "6-6",
    html.replace(
      /(data-radar-tags='[^']*?)&quot;expr-multiply-coefficients&quot;/,
      "$1&quot;no-such-tag&quot;",
    ),
    registry,
  ),
  "unregistered tag",
);
fails(
  checkRenderedPage(
    "6-6",
    html.replace(/ data-choice-feedback-es='[^']*'/, " data-choice-feedback-es='[]'"),
    registry,
  ),
  "no ES feedback on the page",
);
fails(
  checkRenderedPage(
    "6-6",
    html.replace(/homework-radar-[0-9a-f]{10}\.bundle\.js/g, "radar.js"),
    registry,
  ),
  "content-hashed radar runtime",
);
fails(
  checkRenderedPage(
    "6-6",
    html.replace(/homework-radar-practice-6-6-[0-9a-f]{10}\.json/g, "practice.json"),
    registry,
  ),
  "content-hashed practice file",
);
fails(
  checkRenderedPage(
    "6-6",
    html.replace(
      /(<button type="button" class="hw-spiral-opt-btn" data-correct="0") data-radar-item="[^"]*" data-radar-tag="[^"]*"/,
      "$1",
    ),
    registry,
  ),
  "choice has no radar item",
);
fails(
  checkRenderedPage(
    "6-6",
    html.replace(/data-radar-tag="exponent-as-multiplication"/, 'data-radar-tag=""'),
    registry,
  ),
  "no registered tag",
);
fails(checkRenderedPage("6-6", "<html></html>", registry), "no multiple-choice items");

// ---- engine: detection ----------------------------------------------------------------------
const A = itemKey("Combine the like terms: 6y + 2y.");
const B = itemKey("Which expression is equivalent to 5x + 2x?");
const C = itemKey("Simplify 5a + 3 + 2a.");
assert.equal(
  itemKey("  Combine the LIKE terms:  6y + 2y. "),
  A,
  "stem key ignores case, spacing, punctuation",
);

let log = recordPick({}, { item: A, tag: "expr-multiply-coefficients", t: 1 });
assert.deepEqual(detectPatterns(log, registry).patterns, [], "one pick is a hint, not a pattern");
assert.equal(detectPatterns(log, registry).hints.length, 1);
log = recordPick(log, { item: A, tag: "expr-multiply-coefficients", t: 2 });
assert.equal(normalise(log).picks.length, 1, "the same pick on the same item counts once");
log = recordPick(log, { item: B, tag: "expr-multiply-coefficients", t: 3 });
let found = detectPatterns(log, registry);
assert.equal(found.patterns.length, 1, "the same tag on two different items is a named pattern");
assert.equal(found.patterns[0].tag, "expr-multiply-coefficients");
assert.equal(found.patterns[0].count, 2);
log = recordPick(log, { item: C, tag: "expr-drop-constant", t: 4 });
found = detectPatterns(log, registry);
assert.deepEqual(
  found.patterns.map((p) => p.tag),
  ["expr-multiply-coefficients"],
);
assert.deepEqual(
  found.hints.map((p) => p.tag),
  ["expr-drop-constant"],
);
assert.equal(
  detectPatterns(recordFixed(log, A), registry).patterns.length,
  0,
  "fixing an item removes it from the pattern",
);
assert.equal(
  detectPatterns(recordPracticed(log, "expr-multiply-coefficients", 9), registry).patterns[0]
    .practiced,
  true,
);
assert.equal(
  detectPatterns(recordPick({}, { item: A, tag: "made-up", t: 1 }), registry).hints.length,
  0,
  "unknown tags are ignored",
);

// ---- engine: Parent Coach hook --------------------------------------------------------------
const coachEn = coachSnapshot(log, registry, "en");
assert.equal(coachEn.last.tag, "expr-drop-constant");
assert.match(coachEn.last.ask, /plain number/);
assert.equal(coachEn.patterns[0].count, 2);
const coachEs = coachSnapshot(log, registry, "es");
assert.match(coachEs.last.ask, /número solo/);
assert.ok(
  !JSON.stringify(coachEn).match(/correct|answer key|\bis 7x\b/i),
  "the coach never carries an answer",
);
assert.equal(coachSnapshot({}, registry).last, null);

// ---- engine: mini-practice -----------------------------------------------------------------
assert.ok(
  PRACTICE_TAGS.length >= 20 &&
    canPractice("expr-multiply-coefficients") &&
    !canPractice("stat-center-vs-spread"),
);
assert.equal(buildMiniPractice("stat-center-vs-spread", 1), null, "no template, no set");
const one = buildMiniPractice("expr-multiply-coefficients", 7);
assert.deepEqual(
  one,
  buildMiniPractice("expr-multiply-coefficients", 7),
  "seeded: a family can resume the same set",
);
assert.notDeepEqual(
  one,
  buildMiniPractice("expr-multiply-coefficients", 8),
  "a different seed gives a different set",
);
assert.equal(one.problems.length, 3);
const lessonStems = [notes.basicPractice[1].stem, notes.corner.powerUp.qEn];
for (const seed of [1, 2, 3, 4, 5, 6]) {
  const avoided = buildMiniPractice("expr-multiply-coefficients", seed, { avoid: lessonStems });
  for (const p of avoided.problems)
    assert.ok(
      !lessonStems.map(itemKey).includes(itemKey(p.stem.en)),
      "never repeats a lesson problem",
    );
}
const positions = new Set();
for (let seed = 1; seed <= 40; seed++)
  positions.add(
    buildMiniPractice("expr-add-before-multiply", seed).problems[0].choices.findIndex(
      (c) => c.correct,
    ),
  );
assert.ok(positions.size >= 2, "the correct answer does not sit at one position");

// every template, many seeds, zero CAS failures
for (const tag of PRACTICE_TAGS)
  assert.deepEqual(checkMiniPractice(tag, [], registry, 40), [], tag);

console.log(
  "PASS validate-radar.test: shipped data, 26 broken fixtures, detection, coach hook, mini-practice",
);

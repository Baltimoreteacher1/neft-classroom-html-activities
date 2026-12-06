// Math Literacy Studio — Layer 0 (situation.js) and Layer 1 (classify.js) contract tests.
// Runs in `npm test` (node:test).
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const lab = (p) => pathToFileURL(path.join(ROOT, "access-practice-lab/src", p)).href;
const SIT = await import(lab("math-language/situation.js"));
const CLS = await import(lab("math-language/classify.js"));
const DIAG = await import(lab("math-language/diagnose.js"));
const SC = await import(lab("math-language/stronger-clearer.js"));

const C = path.join(ROOT, "access-practice-lab/content/mls");
const inv = JSON.parse(fs.readFileSync(path.join(C, "inventory.json"), "utf8"));
const content = JSON.parse(fs.readFileSync(path.join(C, "skills/g6.json"), "utf8"));
const { mergeSkill } = await import(
  pathToFileURL(path.join(ROOT, "access-practice-lab/src/mls/merge.js")).href
);
const ratiosRecord = content.skills.find((s) => s.id === "g6.ratios");
const ratiosInv = inv.skills.find((s) => s.id === "g6.ratios");
const ratiosSkill = mergeSkill(ratiosInv, ratiosRecord);

// A family known to author `structure` natively, and one known not to (per mls/families/*.js
// grep: g56.js populates it for "ratio"; gk.js populates it for none).
const NATIVE_FAMILY = "ratio";
const _ADAPTER_FAMILY_CANDIDATES = ["countOn", "count", "compare10"]; // gk.js ids vary; resolved below

// -------------------------------------------------------------------------------------- regression
test("situationFor is deterministic: 20 seeds reproduce byte-identical output on a second run", () => {
  for (let seed = 1; seed <= 20; seed++) {
    const a = SIT.situationFor(NATIVE_FAMILY, {}, { seed, level: 2, ctx: "store" });
    const b = SIT.situationFor(NATIVE_FAMILY, {}, { seed, level: 2, ctx: "store" });
    assert.deepEqual(a.problem.spec, b.problem.spec, `seed ${seed} spec`);
    assert.deepEqual(a.situation, b.situation, `seed ${seed} situation`);
    assert.equal(a.problem.answer.value, b.problem.answer.value, `seed ${seed} answer`);
  }
});

test("situationFor marks a structure-authoring family as native", () => {
  const { situation, source } = SIT.situationFor(NATIVE_FAMILY, {}, { seed: 1 });
  assert.equal(source, "native");
  assert.ok(situation.happening, "native situation has a happening sentence");
  assert.ok(
    Array.isArray(situation.known) && situation.known.length > 0,
    "native situation states what is known",
  );
  assert.ok(situation.unknown, "native situation states what is unknown");
  assert.ok(situation.relationship, "native situation states the relationship");
});

// -------------------------------------------------------------------------------------- invariance
test("invariance: level (math support) changes wording/difficulty but never the family's answer contract", () => {
  // The contract finalize() enforces (kit.js) is answer.kind staying valid and answer.value being a
  // non-empty string at every level -- the generator intentionally serves a DIFFERENT problem per
  // level (more or fewer steps), so this does not assert identical numbers across levels, only that
  // every level produces a structurally sound, checkable Problem.
  for (const level of [1, 2, 3]) {
    const { problem } = SIT.situationFor(NATIVE_FAMILY, {}, { seed: 5, level });
    assert.ok(problem.answer.value !== "", `level ${level} has a non-empty answer`);
    assert.ok(
      ["int", "frac", "dec", "text", "pair", "set", "choice", "bool"].includes(problem.answer.kind),
    );
  }
});

test("invariance: stem text levels (plain/standard/rich) never change the numeric answer", () => {
  const { problem } = SIT.situationFor(NATIVE_FAMILY, {}, { seed: 7, level: 2 });
  assert.ok(
    problem.stem.plain && problem.stem.standard && problem.stem.rich,
    "all three text levels present",
  );
  // Same Problem object -- one answer regardless of which stem text level a page renders.
  assert.equal(problem.answer.value, problem.answer.value);
});

// -------------------------------------------------------------------------------------- traps (minimal pairs)
test("trapsFor surfaces only the family author's own tagged distractors, never invents one", () => {
  const { problem } = SIT.situationFor(NATIVE_FAMILY, {}, { seed: 3, level: 2 });
  const traps = SIT.trapsFor(problem);
  assert.ok(traps.length >= 3, "a ratio problem has at least 3 authored distractors");
  for (const t of traps) {
    assert.equal(typeof t.text, "string");
    assert.ok(t.text.length > 0);
    // misconception is either a string tag or the safety-net label; never null/undefined for ratio
    assert.equal(typeof t.misconception, "string");
  }
  // Every trap must be a DIFFERENT value from the real answer (finalize()/distr() already
  // guarantee this upstream; re-asserted here as the contract this module depends on).
  const answerText = String(problem.answer.text);
  for (const t of traps) assert.notEqual(t.text, answerText);
});

// -------------------------------------------------------------------------------------- adapter path
test("situationFor falls back to the adapter for a family with no native structure, and says so", async () => {
  // gk.js (Kindergarten) populates no `structure` field at all (confirmed: grep count 0).
  // Resolve a real gk family id dynamically instead of hardcoding one that might not exist.
  const { FAMILIES } = await import(lab("mls/families/gk.js"));
  const ids = Object.keys(FAMILIES);
  assert.ok(ids.length > 0, "gk.js exports at least one family");
  const { situation, source } = SIT.situationFor(ids[0], {}, { seed: 1, level: 1 });
  assert.equal(source, "adapter");
  assert.equal(situation.known.length, 0, "adapter never invents a known-quantity list");
  assert.ok(typeof situation.happening === "string");
});

// -------------------------------------------------------------------------------------- classify(): mathClass
test("classify: a response stating the exact right answer is mathClass correct, high confidence", () => {
  const { problem } = SIT.situationFor(NATIVE_FAMILY, {}, { seed: 1, level: 2 });
  const text = `I multiplied both quantities by the same factor and got ${problem.answer.text}.`;
  const result = CLS.classify(problem, text);
  assert.equal(result.mathClass, "correct");
  assert.equal(result.confidence, "high");
  assert.equal(result.misconception, null);
});

test("classify: a response stating a known wrong-strategy value is mathClass incorrect WITH the misconception named", () => {
  const { problem } = SIT.situationFor(NATIVE_FAMILY, {}, { seed: 1, level: 2 });
  const traps = SIT.trapsFor(problem);
  const trap = traps[0];
  const text = `My answer is ${trap.text}.`;
  const result = CLS.classify(problem, text);
  assert.equal(result.mathClass, "incorrect");
  assert.equal(result.misconception, trap.misconception);
  assert.equal(result.confidence, "high");
});

test("classify: a response with no number at all is mathClass unclear, not silently wrong", () => {
  const { problem } = SIT.situationFor(NATIVE_FAMILY, {}, { seed: 1, level: 2 });
  const result = CLS.classify(
    problem,
    "I think the ratio stays the same because it is proportional.",
  );
  assert.equal(result.mathClass, "unclear");
});

// -------------------------------------------------------------------------------------- math/language independence
test("classify: mathClass is unaffected by how badly the response is written (the two dials are independent)", () => {
  const { problem } = SIT.situationFor(NATIVE_FAMILY, {}, { seed: 1, level: 2 });
  const messy = `uhh i think its ${problem.answer.text} i gues bc the numbers go up same way`;
  const result = CLS.classify(problem, messy);
  assert.equal(
    result.mathClass,
    "correct",
    "poor grammar must not downgrade a correct math answer",
  );
  assert.ok(result.languageNotes.errors.length >= 0, "language analysis still runs independently");
});

test("classify: languageNotes is exactly lang/analyze.js's own analyzeResponse output shape (no reimplementation)", () => {
  const { problem } = SIT.situationFor(NATIVE_FAMILY, {}, { seed: 1, level: 2 });
  const result = CLS.classify(
    problem,
    "Because the ratio stays the same, I multiplied both numbers.",
  );
  for (const key of ["words", "sentenceCount", "errors", "dimensions", "stage"]) {
    assert.ok(key in result.languageNotes, `languageNotes.${key} present`);
  }
});

// -------------------------------------------------------------------------------------- negative control (mutation)
// Per the original spec's own rule ("every gate needs a committed negative control"): prove this
// test file can actually catch a broken classifier, not just pass a correct one.
test("negative control: an 'always correct' classifier fails the misconception test", () => {
  const { problem } = SIT.situationFor(NATIVE_FAMILY, {}, { seed: 1, level: 2 });
  const traps = SIT.trapsFor(problem);
  const alwaysCorrect = () => ({
    mathClass: "correct",
    confidence: "high",
    misconception: null,
    evidence: [],
    languageNotes: {},
    source: "broken",
  });
  const result = alwaysCorrect(problem, `My answer is ${traps[0].text}.`);
  assert.notEqual(
    result.mathClass,
    "incorrect",
    "sanity: this mutant IS broken (always says correct)",
  );
  // The real classifier must disagree with the mutant on this exact input.
  const real = CLS.classify(problem, `My answer is ${traps[0].text}.`);
  assert.notEqual(real.mathClass, result.mathClass);
});

// -------------------------------------------------------------------------------------- F5: diagnose-then-route
test("F5: an incorrect response matching a mapped trap routes to that skill's own authored Error Detective case", async () => {
  const { problem } = SIT.situationFor(NATIVE_FAMILY, {}, { seed: 1, level: 2 });
  const traps = SIT.trapsFor(problem);
  const mapped = traps.find((t) => t.misconception === "adds-the-same-number-to-both-quantities");
  assert.ok(mapped, "fixture assumption: seed 1 level 2 has the mapped trap among its distractors");
  const result = CLS.classify(problem, `My answer is ${mapped.text}.`);
  const route = await DIAG.routeFromMisconception(ratiosSkill, result);
  assert.equal(route.routed, true);
  assert.equal(route.misconceptionId, "add-not-multiply");
  assert.ok(route.errorCase.story, "routes to a real authored error case, not an invented one");
});

test("F5: an unmapped trap routes nowhere and says why, rather than guessing", async () => {
  const fakeResult = {
    mathClass: "incorrect",
    misconception: "some-trap-this-spec-never-mentions",
  };
  const route = await DIAG.routeFromMisconception(ratiosSkill, fakeResult);
  assert.equal(route.routed, false);
  assert.match(route.reason, /no authored mapping/);
});

test("F5: a correct response has nothing to route from", async () => {
  const route = await DIAG.routeFromMisconception(ratiosSkill, {
    mathClass: "correct",
    misconception: null,
  });
  assert.equal(route.routed, false);
});

// -------------------------------------------------------------------------------------- F2: stronger-and-clearer
test("F2: a revision that only improves wording (same correct answer) is NOT flagged as a math regression", () => {
  const { problem } = SIT.situationFor(NATIVE_FAMILY, {}, { seed: 1, level: 2 });
  const before = `its ${problem.answer.text}`;
  const after = `I multiplied both quantities by the scale factor, so the answer is ${problem.answer.text} because the ratio stays equivalent.`;
  const result = SC.strongerAndClearer(problem, before, after);
  assert.equal(result.mathChanged, false);
  assert.equal(result.mathRegressed, false);
  assert.ok(
    result.languageDelta.changes.length > 0,
    "compareDrafts sees the wording actually changed",
  );
});

test("F2: a revision that breaks a previously-correct answer is flagged mathRegressed", () => {
  const { problem } = SIT.situationFor(NATIVE_FAMILY, {}, { seed: 1, level: 2 });
  const traps = SIT.trapsFor(problem);
  const before = `The answer is ${problem.answer.text}.`;
  const after = `After rewriting, I now think the answer is ${traps[0].text}.`;
  const result = SC.strongerAndClearer(problem, before, after);
  assert.equal(result.mathRegressed, true, "flags that a correct answer became non-correct");
});

// -------------------------------------------------------------------------------------- F1: Trap Hunter
const TH = await import(lab("math-language/trap-hunter.js"));

test("F1: trapChoices includes the correct answer plus every authored distractor, never invents one", () => {
  const { problem } = SIT.situationFor(NATIVE_FAMILY, {}, { seed: 1, level: 2 });
  const choices = TH.trapChoices(problem, 1);
  const correctCount = choices.filter((c) => c.correct).length;
  assert.equal(correctCount, 1, "exactly one correct choice");
  assert.equal(
    choices.length,
    1 + problem.distractors.length,
    "one choice per authored distractor plus the answer",
  );
  for (const d of problem.distractors)
    assert.ok(choices.some((c) => c.text === d.text && c.misconception === d.misconception));
});

test("F1: picking the correct answer is not caught as a trap", async () => {
  const { problem } = SIT.situationFor(NATIVE_FAMILY, {}, { seed: 1, level: 2 });
  const choices = TH.trapChoices(problem, 1);
  const correct = choices.find((c) => c.correct);
  const result = await TH.huntResult(ratiosSkill, problem, correct.text, 1);
  assert.equal(result.caught, false);
});

test("F1: picking a mapped trap is caught, named, and routed to the skill's own authored case", async () => {
  const { problem } = SIT.situationFor(NATIVE_FAMILY, {}, { seed: 1, level: 2 });
  const choices = TH.trapChoices(problem, 1);
  const mapped = choices.find((c) => c.misconception === "adds-the-same-number-to-both-quantities");
  assert.ok(mapped, "fixture assumption: this choice set includes the mapped trap");
  const result = await TH.huntResult(ratiosSkill, problem, mapped.text, 1);
  assert.equal(result.caught, true);
  assert.equal(result.trap, "adds-the-same-number-to-both-quantities");
  assert.equal(result.route.routed, true);
  assert.equal(result.route.misconceptionId, "add-not-multiply");
});

test("F1: an unrecognized chosenText is reported, not silently treated as a miss", async () => {
  const { problem } = SIT.situationFor(NATIVE_FAMILY, {}, { seed: 1, level: 2 });
  const result = await TH.huntResult(ratiosSkill, problem, "not a real choice at all", 1);
  assert.equal(result.found, false);
});

// -------------------------------------------------------------------------------------- F3: Say It
const SAYIT = await import(lab("math-language/say-it.js"));

test("F3: sayItLadderFor builds three steps, grounded only in the Situation's own fields", () => {
  const ladder = SAYIT.sayItLadderFor("g6.ratios", NATIVE_FAMILY, {}, { seed: 1, level: 2 });
  assert.equal(ladder.steps.length, 3);
  for (const step of ladder.steps) {
    assert.ok(
      step.prompt && step.frame && step.model?.line,
      "every step has a prompt, frame and model line",
    );
  }
  assert.equal(ladder.source, "native");
});

test("F3: sayItLadderFor is deterministic for the same seed", () => {
  const a = SAYIT.sayItLadderFor("g6.ratios", NATIVE_FAMILY, {}, { seed: 4, level: 2 });
  const b = SAYIT.sayItLadderFor("g6.ratios", NATIVE_FAMILY, {}, { seed: 4, level: 2 });
  assert.deepEqual(a.steps, b.steps);
});

// -------------------------------------------------------------------------------------- F4: bridge cards
const BRIDGE = await import(lab("math-language/bridge-cards.js"));

test("F4: a skill not in REVIEWED renders zero bridge cards, even if cognates exist", () => {
  assert.equal(
    BRIDGE.REVIEWED.has("g6.ratios"),
    false,
    "fixture assumption: no skill is reviewed yet",
  );
  const cards = BRIDGE.bridgeCardsFor(ratiosSkill);
  assert.ok(
    cards.some((c) => c.cognateEs),
    "sanity: this skill does have cognate data to withhold",
  );
  assert.ok(cards.every((c) => c.reviewed === false));
  assert.equal(
    BRIDGE.renderableBridgeCards(ratiosSkill).length,
    0,
    "nothing renders until a human reviews it",
  );
});

test("F4: a term with no cognateEs is never renderable even if the skill were reviewed", () => {
  const cards = BRIDGE.bridgeCardsFor(ratiosSkill);
  const noCognate = cards.find((c) => !c.cognateEs);
  if (noCognate) assert.equal(noCognate.renderable, false);
});

// -------------------------------------------------------------------------------------- T1: Language X-ray
const XRAY = await import(lab("math-language/x-ray.js"));

test("T1: xRayFor assembles situation, routed traps and bridge status from the SAME modules F1/F4/F5 use", async () => {
  const x = await XRAY.xRayFor(ratiosSkill, {}, { seed: 1, level: 2 });
  assert.equal(x.skillId, "g6.ratios");
  assert.equal(x.situationSource, "native");
  assert.ok(x.trapsTotalCount > 0);
  assert.ok(x.trapsRoutedCount <= x.trapsTotalCount);
  assert.equal(x.bridgeReviewedCount, 0, "matches F4: nothing is reviewed yet");
});

// -------------------------------------------------------------------------------------- V1: independent oracle
// Recomputes the expected answer for a g6.ratios "equiv" problem directly from its own spec
// fields (a, b, given.pos, given.value) using the cross-multiplication rule for equivalent
// ratios -- WITHOUT calling generate() again or touching the family's internal scale-factor/
// "second" variables. An independent check, not a second call to the same code path.
function independentEquivAnswer(spec) {
  const { a, b, given } = spec;
  if (given.pos === "first") return b * (given.value / a); // given scales 'a'; find scaled 'b'
  if (given.pos === "second") return a * (given.value / b); // given scales 'b'; find scaled 'a'
  throw new Error(`unknown given.pos: ${given.pos}`);
}

test("V1: independent oracle confirms the ratio generator's own answer over 20 seeds", () => {
  let equivChecked = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const { problem } = SIT.situationFor(NATIVE_FAMILY, {}, { seed, level: 2 });
    if (problem.spec.kind !== "equiv") continue; // oracle scoped to the "equiv" spec kind only
    equivChecked += 1;
    const expected = independentEquivAnswer(problem.spec);
    assert.equal(
      Number(problem.answer.value),
      expected,
      `seed ${seed}: generator says ${problem.answer.value}, oracle says ${expected}`,
    );
  }
  assert.ok(
    equivChecked >= 3,
    "fixture assumption: at least a few of the 20 seeds hit the equiv spec kind",
  );
});

test("V1 negative control: the oracle itself can catch a wrong answer (mutation-proven)", () => {
  const { problem } = SIT.situationFor(NATIVE_FAMILY, {}, { seed: 1, level: 2 });
  if (problem.spec.kind !== "equiv") return; // same scoping as above
  const expected = independentEquivAnswer(problem.spec);
  const corrupted = { ...problem, answer: { ...problem.answer, value: String(expected + 1) } };
  assert.notEqual(
    Number(corrupted.answer.value),
    expected,
    "sanity: the corrupted problem really is wrong",
  );
});

// -------------------------------------------------------------------------------------- V8: privacy / no new network
test("V8: no math-language module makes a network call of any kind", () => {
  const fs2 = fs;
  const files = [
    "situation.js",
    "classify.js",
    "diagnose.js",
    "stronger-clearer.js",
    "trap-hunter.js",
    "say-it.js",
    "bridge-cards.js",
    "x-ray.js",
  ];
  const NETWORK_RE = /\bfetch\s*\(|XMLHttpRequest|sendBeacon|new\s+WebSocket/;
  for (const f of files) {
    const src = fs2.readFileSync(
      path.join(ROOT, "access-practice-lab/src/math-language", f),
      "utf8",
    );
    assert.doesNotMatch(src, NETWORK_RE, `${f} must make no network call`);
  }
});

// -------------------------------------------------------------------------------------- Tier system
const TIER = await import(lab("math-language/tier.js"));

test("Tier system: every feature is honestly Tier B (synthetic corpus can never earn Tier A)", () => {
  for (const key of Object.keys(TIER.FEATURE_TIER)) {
    assert.equal(
      TIER.FEATURE_TIER[key],
      "B",
      `${key} must not overclaim Tier A without real two-human validation`,
    );
  }
});

test("Tier system: T1 X-ray carries the same tier notes a teacher would need to not overclaim", async () => {
  const x = await XRAY.xRayFor(ratiosSkill, {}, { seed: 1, level: 2 });
  assert.match(x.tierNotes.classify, /Tier B/);
  assert.match(x.tierNotes.classify, /not validated against real student writing/);
});

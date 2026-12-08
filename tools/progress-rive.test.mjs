// Progress medallion model (access-practice-lab/src/progress-model.js, contract rive/progress/contract.json).
//
//   node --test tools/progress-rive.test.mjs
//
// The host computes progress / level / stamp from the lab's real saved records; Rive only draws them.
import assert from "node:assert/strict";
import test from "node:test";
import { makeI18n } from "../access-practice-lab/src/i18n.js";
import { MISSION_IDS, STEP_IDS } from "../access-practice-lab/src/journey/curriculum.js";
import {
  completeStep,
  emptyState,
  parseState,
  startStep,
} from "../access-practice-lab/src/journey/state.js";
import {
  journeyProgress,
  passportProgress,
  progressCaption,
  progressLevel,
  progressSentence,
  progressView,
  SPANISH_STATUS,
  stampEarned,
} from "../access-practice-lab/src/progress-model.js";

const BAND = "3-5";
const ALL_STEPS = MISSION_IDS.length * STEP_IDS.length;
const NOW = "2026-12-08T12:00:00.000Z";

function finishSteps(state, mission, n) {
  let s = state;
  for (const step of STEP_IDS.slice(0, n)) {
    s = startStep(s, BAND, mission, step, NOW);
    s = completeStep(s, BAND, mission, step, { now: NOW });
  }
  return s;
}

test("progressLevel: tiers, and junk reads as 0", () => {
  assert.equal(progressLevel(0), 0);
  assert.equal(progressLevel(0.01), 1);
  assert.equal(progressLevel(0.49), 1);
  assert.equal(progressLevel(0.5), 2);
  assert.equal(progressLevel(0.99), 2);
  assert.equal(progressLevel(1), 3);
  for (const bad of [-1, Number.NaN, undefined, null, "0.7", {}])
    assert.equal(progressLevel(bad), 0);
});

test("progressView clamps: done never exceeds total, progress stays in 0..1", () => {
  assert.deepEqual(progressView({ done: 9, total: 4, milestones: 2 }), {
    done: 4,
    total: 4,
    milestones: 2,
    milestonesOf: 0,
    progress: 1,
    level: 3,
  });
  const z = progressView({ done: 3, total: 0 });
  assert.equal(z.progress, 0);
  assert.equal(z.level, 0);
  const junk = progressView({ done: "x", total: -5, milestones: Number.POSITIVE_INFINITY });
  assert.deepEqual([junk.done, junk.total, junk.milestones, junk.progress], [0, 0, 0, 0]);
  assert.equal(progressView().progress, 0);
});

test("journey: an empty store is 0 of all steps, level 0", () => {
  const v = journeyProgress(emptyState(), BAND);
  assert.equal(v.done, 0);
  assert.equal(v.total, ALL_STEPS);
  assert.equal(v.milestones, 0);
  assert.equal(v.milestonesOf, MISSION_IDS.length);
  assert.equal(v.progress, 0);
  assert.equal(v.level, 0);
});

test("journey: a malformed store (garbage JSON, wrong shapes, null) reads as empty, never throws", () => {
  for (const raw of [
    "{not json",
    '{"v":2,"bands":{}}',
    '{"v":1,"bands":{"3-5":{"missions":"x"}}}',
    "null",
  ]) {
    const v = journeyProgress(parseState(raw), BAND);
    assert.equal(v.done, 0, raw);
    assert.equal(v.progress, 0, raw);
  }
  // Unparsed junk handed straight in is sanitised by bandState too.
  assert.equal(journeyProgress(null, BAND).progress, 0);
  assert.equal(
    journeyProgress(
      { bands: { [BAND]: { missions: { [MISSION_IDS[0]]: { steps: { x: 1 } } } } } },
      BAND,
    ).done,
    0,
  );
});

test("journey: counts real finished steps and complete missions from the saved record", () => {
  let s = finishSteps(emptyState(), MISSION_IDS[0], STEP_IDS.length); // one whole mission
  s = finishSteps(s, MISSION_IDS[1], 2); // and two steps of the next
  const v = journeyProgress(s, BAND);
  assert.equal(v.done, STEP_IDS.length + 2);
  assert.equal(v.milestones, 1);
  assert.equal(v.progress, (STEP_IDS.length + 2) / ALL_STEPS);
  assert.equal(v.level, 1);
  // Another band's work never leaks in.
  assert.equal(journeyProgress(s, "6-8").done, 0);
});

test("journey: a started-but-unfinished step is not progress", () => {
  const s = startStep(emptyState(), BAND, MISSION_IDS[0], STEP_IDS[0], NOW);
  assert.equal(journeyProgress(s, BAND).done, 0);
});

test("passport: sums the domain stats; empty and malformed stats read as 0", () => {
  const v = passportProgress([
    { domain: "Listening", done: 3, total: 10 },
    { domain: "Reading", done: 12, total: 10 }, // over-count is clamped per domain
  ]);
  assert.deepEqual([v.done, v.total, v.milestones, v.level], [13, 20, 13, 2]);
  assert.equal(passportProgress([]).progress, 0);
  for (const bad of [null, undefined, "stats", 7, [null, "x", { done: "3", total: Number.NaN }]])
    assert.equal(passportProgress(bad).progress, 0);
});

test("stampEarned: only when a previous value was seen and the count grew", () => {
  assert.equal(stampEarned(undefined, 3), false, "first view of a session never fires");
  assert.equal(stampEarned(2, 3), true);
  assert.equal(stampEarned(3, 3), false);
  assert.equal(stampEarned(4, 3), false, "a smaller count (import, reset) never fires");
  assert.equal(stampEarned(Number.NaN, 3), false);
  assert.equal(stampEarned(2, "x"), false);
});

test("sentence and caption follow the language mode; Spanish is tagged needs_review", () => {
  const v = progressView({ done: 5, total: 72, milestones: 0, milestonesOf: 12 });
  assert.equal(
    progressSentence(makeI18n("en").S, "journey", v),
    "Journey progress: 5 of 72 steps finished, 0 of 12 missions complete.",
  );
  assert.match(
    progressSentence(makeI18n("es").S, "journey", v),
    /^Progreso del viaje: 5 de 72 pasos/,
  );
  const bi = progressSentence(makeI18n("bi").S, "passport", progressView({ done: 2, total: 9 }));
  assert.match(bi, /Passport stamps: 2 of 9 .* \/ Sellos del pasaporte: 2 de 9/);
  assert.equal(
    progressCaption(makeI18n("en").S, "passport", progressView({ done: 2, total: 9 })),
    "2 of 9 stamps",
  );
  assert.equal(SPANISH_STATUS, "needs_review");
});

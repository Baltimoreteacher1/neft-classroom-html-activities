// Sound Bridge Rive mapping (access-practice-lab/src/lang/sound-bridge-rive.js): the view model follows the game's
// own state and the existing return of choose(); a wrong choice never moves a stone. Run: node --test tools/sound-bridge-rive.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import {
  choose,
  currentRound,
  newGame,
  PLANKS,
  seeded,
} from "../access-practice-lab/src/lang/sound-bridge.js";
import {
  bridgeValues,
  outcomeTriggers,
} from "../access-practice-lab/src/lang/sound-bridge-rive.js";

const SET = {
  id: "t",
  pairs: [
    ["ship", "a boat", "chip", "a small piece"],
    ["sheep", "an animal", "cheap", "low price"],
  ],
};

test("a new game maps to all stones ahead, none crossed", () => {
  const g = newGame(SET, { rng: seeded(3) });
  assert.deepEqual(bridgeValues(g), { stonesTotal: PLANKS, stonesCrossed: 0 });
});

test("a right choice fires choose + crossed and moves one stone", () => {
  const g = newGame(SET, { rng: seeded(5) });
  const r = choose(g, currentRound(g).target);
  assert.deepEqual(outcomeTriggers(r), ["choose", "crossed"]);
  assert.equal(bridgeValues(g).stonesCrossed, 1);
});

test("negative: a wrong choice fires gentleRetry, never crossed, and no stone is lost", () => {
  const g = newGame(SET, { rng: seeded(7) });
  choose(g, currentRound(g).target); // one stone crossed first
  const before = bridgeValues(g);
  const r = choose(g, 1 - currentRound(g).target);
  const t = outcomeTriggers(r);
  assert.deepEqual(t, ["choose", "gentleRetry"]);
  assert.ok(!t.includes("crossed"));
  assert.deepEqual(bridgeValues(g), before);
});

test("negative: no choice (null, invalid pick, finished game) fires nothing", () => {
  assert.deepEqual(outcomeTriggers(null), []);
  assert.deepEqual(outcomeTriggers(undefined), []);
  assert.deepEqual(outcomeTriggers({ correct: "yes" }), []);
  const g = newGame(SET, { rng: seeded(9), planks: 1 });
  assert.equal(choose(g, 2), null);
  choose(g, currentRound(g).target);
  assert.deepEqual(outcomeTriggers(choose(g, 0)), []);
  assert.deepEqual(bridgeValues(g), { stonesTotal: 1, stonesCrossed: 1 });
});

test("bad input is clamped to whole numbers, crossed never above total", () => {
  assert.deepEqual(bridgeValues(null), { stonesTotal: 0, stonesCrossed: 0 });
  assert.deepEqual(bridgeValues({ goal: 8, placed: 12 }), { stonesTotal: 8, stonesCrossed: 8 });
  assert.deepEqual(bridgeValues({ goal: 8.7, placed: -2 }), { stonesTotal: 8, stonesCrossed: 0 });
  assert.deepEqual(bridgeValues({ goal: "x", placed: 3 }), { stonesTotal: 0, stonesCrossed: 0 });
});

test("mapping does not mutate the game or touch what it saves", () => {
  const g = newGame(SET, { rng: seeded(11) });
  const snap = JSON.stringify({ ...g, rng: undefined });
  bridgeValues(g);
  outcomeTriggers({ correct: true });
  assert.equal(JSON.stringify({ ...g, rng: undefined }), snap);
});

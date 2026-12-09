// Story Path Rive mapping (access-practice-lab/src/games/story-creator-rive.js): the view model follows the game's own
// state; Rive never judges. Run: node --test tools/story-path-rive.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import story from "../access-practice-lab/src/games/story-creator.js";
import { pathTriggers, pathValues } from "../access-practice-lab/src/games/story-creator-rive.js";

const env = {
  band: "3-5",
  rng: () => 0.5,
  content: { bands: { "3-5": { seeds: [{ id: "a", panels: [] }] } } },
};
const settle = (P) => {
  P.prs.status = "right";
  P.lrs.status = "right";
};

test("before a seed is chosen: nothing done, first station current", () => {
  const s = story.init(env);
  assert.deepEqual(pathValues(s), { panelsDone: 0, current: 0 });
});

test("a new story (build phase, p 0) is 0 done, current 0", () => {
  const s = { phase: "build", p: 0, panels: Array.from({ length: 4 }, fresh) };
  assert.deepEqual(pathValues(s), { panelsDone: 0, current: 0 });
});

function fresh() {
  return { prs: { status: "open" }, lrs: { status: "open" } };
}

test("one finished step is not a finished panel; both steps are", () => {
  const s = { phase: "build", p: 0, panels: Array.from({ length: 4 }, fresh) };
  s.panels[0].prs.status = "right";
  assert.equal(pathValues(s).panelsDone, 0);
  s.panels[0].lrs.status = "revealed"; // a revealed answer settles the step too, like the game's settled()
  assert.deepEqual(pathValues(s), { panelsDone: 1, current: 0 });
});

test("negative: a retry never counts as done", () => {
  const s = { phase: "build", p: 0, panels: Array.from({ length: 4 }, fresh) };
  s.panels[0].prs.status = "retry";
  s.panels[0].lrs.status = "retry";
  assert.equal(pathValues(s).panelsDone, 0);
});

test("walking panels 1..4 follows s.p and the finished count; ending -> 4 done, current 3", () => {
  const s = { phase: "build", p: 0, panels: Array.from({ length: 4 }, fresh) };
  for (let i = 0; i < 4; i++) {
    s.p = i;
    assert.deepEqual(pathValues(s), { panelsDone: i, current: i });
    settle(s.panels[i]);
    assert.deepEqual(pathValues(s), { panelsDone: i + 1, current: i });
  }
  s.phase = "publish";
  assert.deepEqual(pathValues(s), { panelsDone: 4, current: 3 });
  s.phase = "done";
  assert.deepEqual(pathValues(s), { panelsDone: 4, current: 3 });
});

test("triggers: completion -> stationDone; fewer -> reset; first render or no change -> none", () => {
  assert.deepEqual(pathTriggers(null, { panelsDone: 1, current: 0 }), []);
  assert.deepEqual(pathTriggers({ panelsDone: 0, current: 0 }, { panelsDone: 1, current: 0 }), [
    "stationDone",
  ]);
  assert.deepEqual(pathTriggers({ panelsDone: 1, current: 0 }, { panelsDone: 1, current: 1 }), []);
  assert.deepEqual(pathTriggers({ panelsDone: 3, current: 3 }, { panelsDone: 0, current: 0 }), [
    "reset",
  ]);
});

test("the real game's progress() agrees with panelsDone when panels settle", () => {
  const s = story.init(env);
  s.phase = "build";
  s.p = 1;
  s.panels = Array.from({ length: 4 }, () => ({
    prs: { status: "open" },
    lrs: { status: "open" },
  }));
  settle(s.panels[0]);
  assert.equal(story.progress(s).done, pathValues(s).panelsDone * 2);
});

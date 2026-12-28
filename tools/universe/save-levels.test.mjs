// A returning student lands on the level they left, even after levels are added around it.
import assert from "node:assert/strict";
import {
  emptyGameSave,
  FORMER_LEVELS,
  LAYOUT,
  settleLevels,
} from "../../math/games/universe/runtime/save.js";

const levels = (...ids) => ids.map((id) => ({ id }));
const now = levels(
  "warm-up",
  "cold-start",
  "extra-a",
  "coil-budget",
  "extra-b",
  "sequencer-hall",
  "helix-core",
);
const old = (patch) => ({ ...emptyGameSave("power-plant"), ...patch });

// A student who has never played is left alone.
assert.deepEqual(settleLevels(old({}), now), old({}));

// An old save holds positions in the former order; they move with their levels.
const moved = settleLevels(
  old({
    level: 1,
    unlocked: 2,
    completed: ["cold-start"],
    checkpoint: { level: 1, id: "x", snapshot: "{}" },
  }),
  now,
);
assert.equal(moved.level, 3);
assert.equal(moved.levelId, "coil-budget");
assert.equal(moved.unlocked, 5);
assert.equal(moved.checkpoint, null, "a former layout's checkpoint is not restored");
assert.deepEqual(moved.completed, ["cold-start"]);

// A save from this build follows its level id and keeps its checkpoint.
const cp = { level: 1, id: "t1", snapshot: "{}" };
const kept = settleLevels(
  old({ level: 1, levelId: "coil-budget", unlocked: 1, checkpoint: cp }),
  now,
);
assert.equal(kept.level, 3);
assert.equal(kept.checkpoint.level, 3);

// Settling twice changes nothing.
assert.deepEqual(settleLevels(moved, now), moved);

// Every former id still exists in its game.
for (const [game, ids] of Object.entries(FORMER_LEVELS)) {
  const { LEVELS } = await import(`../../math/games/universe/games/${game}/levels.js`);
  for (const id of ids)
    assert.ok(
      LEVELS.some((l) => l.id === id),
      `${game} lost level ${id}`,
    );
}
// A replaced world's checkpoint is dropped; the level and progress stay.
for (const [gameId, layout] of Object.entries(LAYOUT)) {
  const list = levels("a", "b");
  const save = { ...emptyGameSave(gameId), level: 1, levelId: "b", unlocked: 1, completed: ["a"] };
  const foreign = settleLevels(
    { ...save, checkpoint: { level: 1, id: "x", snapshot: "{}" } },
    list,
  );
  assert.equal(foreign.checkpoint, null);
  assert.equal(foreign.level, 1);
  assert.deepEqual(foreign.completed, ["a"]);
  const own = settleLevels(
    { ...save, checkpoint: { level: 1, id: "x", snapshot: "{}", layout } },
    list,
  );
  assert.equal(own.checkpoint.layout, layout);
}

// A level that no longer exists leaves no checkpoint behind.
const gone = settleLevels(
  { ...emptyGameSave("x"), level: 9, levelId: "zz", checkpoint: { level: 9 } },
  levels("a"),
);
assert.equal(gone.checkpoint, null);
console.log("save-levels: ok");

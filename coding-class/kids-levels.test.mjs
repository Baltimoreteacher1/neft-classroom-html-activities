/* Every level must be winnable with the blocks on screen, and never win with no code.
   Run: node --test coding-class/kids-levels.test.mjs */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const box = { window: {} };
for (const file of ["kids-levels.js", "kids-logic.js", "kids-puzzles.js", "kids-session.js"]) {
  vm.runInNewContext(readFileSync(new URL(file, import.meta.url), "utf8"), box);
}
const { KidsLevels, KidsLogic: logic, KidsSession } = box.window;
const sessions = KidsLevels.map((week, i) => KidsSession.build(week, i + 1));
const weeks = KidsLevels.map((week, i) => ({ title: week.title, levels: sessions[i].activities }));

test("every session fills 50 to 60 minutes", () => {
  for (const s of sessions) {
    assert.ok(s.minutes >= 50 && s.minutes <= 60, `minutes ${s.minutes}`);
    assert.ok(s.activities.length >= 30, `only ${s.activities.length} activities`);
  }
});

test("ten weeks with at least four levels each", () => {
  assert.equal(weeks.length, 10);
  for (const week of weeks) assert.ok(week.levels.length >= 4, week.title);
});

for (const [w, week] of weeks.entries()) {
  for (const [l, level] of week.levels.entries()) {
    test(`week ${w + 1} level ${l + 1} (${level.type}) can be won`, () => {
      if (level.blocks) assert.equal(typeof level.blocks.map, "function", "blocks must be a list");
      if (level.type === "walk") {
        const map = level.map.join("");
        assert.equal(map.split("H").length, 2, "one hero");
        assert.equal(map.split("G").length, 2, "one goal");
        assert.ok(level.map.every((row) => row.length === level.map[0].length), "square rows");
        for (const block of level.sol) assert.ok(level.blocks.includes(block), `missing block ${block}`);
        assert.ok(level.sol.length <= logic.maxBlocks(level), "answer fits");
        assert.equal(logic.runWalk(level, level.sol).result, "win");
        assert.notEqual(logic.runWalk(level, []).result, "win");
        if (level.start) assert.notEqual(logic.runWalk(level, level.start).result, "win", "bug must be real");
      } else if (level.type === "copy") {
        for (const block of level.target) assert.ok(level.blocks.includes(block), `missing block ${block}`);
        assert.ok(logic.sameMoves(level, level.sol));
        assert.ok(!logic.sameMoves(level, []));
      } else if (level.type === "pattern") {
        assert.ok(level.options.includes(level.answer));
      } else if (level.type === "rule") {
        const then = new Map(level.rules);
        for (const round of level.rounds) assert.equal(then.get(round.item), round.answer);
      } else if (level.type === "make") {
        const way = logic.solve(level);
        assert.equal(logic.runWalk(level, way).result, "win");
      } else if (level.type === "card") {
        assert.ok(level.lines.length >= 3);
      } else {
        assert.ok(level.min <= logic.maxBlocks(level));
      }
    });
  }
}

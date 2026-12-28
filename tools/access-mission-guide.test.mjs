import assert from "node:assert/strict";
import test from "node:test";
import {
  coachMoves,
  guideHTML,
  missionMapHTML,
} from "../access-practice-lab/src/games/mission-guide.js";
import { GAMES } from "../access-practice-lab/src/games/registry.js";
import { rawText } from "../access-practice-lab/src/util.js";

const I = { T: (en) => en, S: (en) => en };

test("every game has three bilingual coaching moves and a valid answer", () => {
  for (const g of GAMES) {
    const m = coachMoves(g.skill, g.id);
    assert.equal(m.choices.length, 3, g.id);
    assert.ok(m.correct >= 0 && m.correct < 3, g.id);
    for (const pair of [...m.choices, m.reason]) assert.ok(pair[0] && pair[1], g.id);
    const closed = rawText(guideHTML(I, { game: g.id, skill: g.skill }));
    const open = rawText(
      guideHTML(I, { game: g.id, skill: g.skill, open: true, choice: m.correct }),
    );
    assert.ok(!closed.includes("data-coach-choice"), g.id);
    assert.ok(open.includes('role="status"'), g.id);
  }
});

test("route handles short and long sessions without losing exact progress", () => {
  for (const total of [0, 1, 3, 8, 9, 24]) {
    const out = rawText(missionMapHTML(I, { done: Math.min(2, total), total }, GAMES[0]));
    assert.ok(out.includes('role="progressbar"'));
    assert.ok(out.includes(`aria-valuenow="${Math.min(2, total)}"`));
    assert.ok(out.includes(`${Math.min(2, total)} / ${total} complete`));
    if (total > 0 && total / Math.min(8, total) <= Math.min(2, total))
      assert.ok(out.includes('fill="#176447"'));
  }
});

test("compressed routes show partial progress without completing a checkpoint early", () => {
  const out = rawText(missionMapHTML(I, { done: 1, total: 9 }, GAMES[0]));
  assert.ok(!out.includes('fill="#176447"'));
  assert.ok(out.includes('stroke-dasharray="88.88888888888889 100"'));
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { BOOKS } from "./js/books/index.js";
import { checkBeams, lightOrder, mirrors, solveBeams, solveDrone, solveLaser, runDrone, traceLaser } from "./js/logic.js";
import { CHARACTERS } from "./js/art.js";
import { GAMES } from "./js/games/index.js";
import { PROPS, SCENES, drawPanel } from "./js/scenes.js";

const pages = BOOKS.flatMap((b) => b.pages.map((p, n) => ({ ...p, at: `${b.id}/${n}` })));
const levels = pages.flatMap((p) => [...(p.levels || []), ...(p.expert ? [p.expert] : [])].map((l) => ({ ...l, at: p.at })));

test("seven files, each with story, several kinds of mission and a debrief", () => {
  assert.equal(BOOKS.length, 7);
  assert.equal(new Set(BOOKS.map((b) => b.id)).size, 7);
  for (const b of BOOKS) {
    const kinds = new Set(b.pages.flatMap((p) => (p.levels || []).map((l) => l.game)));
    assert.ok(kinds.size >= 2, `${b.id} uses only ${[...kinds]}`);
    assert.ok(b.pages.flatMap((p) => p.panels || []).length >= 10, `${b.id} is thin`);
    assert.ok(b.gadget.length === 2 && b.coreName && b.mission, b.id);
  }
});

test("every panel draws with known scenes, characters and props", () => {
  const panels = [
    ...BOOKS.map((b) => b.cover),
    ...pages.flatMap((p) => p.panels || []),
    ...levels.flatMap((l) => (l.scene ? [l.scene] : [])),
  ];
  for (const panel of panels) {
    assert.ok(SCENES[panel.bg], `scene ${panel.bg}`);
    for (const [who] of panel.actors || []) assert.ok(CHARACTERS[who], who);
    for (const [who] of panel.say || []) assert.ok(panel.actors.some(([a]) => a === who), `${who} speaks off panel`);
    for (const [name] of panel.props || []) assert.ok(PROPS[name], `prop ${name}`);
    assert.doesNotMatch(drawPanel(panel, "x"), /undefined|NaN/);
  }
});

test("every choice has a panel that follows from each answer, or says the outcome itself", () => {
  for (const b of BOOKS)
    for (const c of b.pages.filter((p) => p.kind === "choice")) {
      assert.equal(new Set(c.options.map((o) => o[2])).size, c.options.length);
      for (const p of b.pages.flatMap((q) => q.panels || []).filter((q) => q.when?.[0] === c.flag))
        assert.ok(c.options.some((o) => o[2] === p.when[1]), `${b.id}: unreachable panel`);
    }
});

test("every mission level is solvable and does not start solved", () => {
  for (const l of levels) {
    assert.ok(GAMES[l.game], `${l.at}: ${l.game}`);
    if (l.game === "drone") {
      const solution = solveDrone(l);
      assert.ok(solution && solution.length <= l.slots, `${l.at}: drone needs more than ${l.slots} blocks`);
      assert.ok(runDrone(l, solution).solved, l.at);
    }
    if (l.game === "laser") {
      assert.ok(solveLaser(l.map), `${l.at}: no mirror setting works`);
      assert.ok(!traceLaser(l.map, mirrors(l.map)).solved, `${l.at}: starts solved`);
    }
    if (l.game === "beams") assert.ok(checkBeams(l, solveBeams(l) || []).ok, `${l.at}: beams cannot span`);
    if (l.game === "lock") assert.ok(l.code.every((s) => l.symbols.includes(s)), l.at);
    if (l.game === "cipher") assert.match(l.answer, /^[A-Z ]+$/);
    if (l.game === "hunt") assert.ok(l.spots.filter((s) => s.clue).length >= 3, l.at);
  }
});

test("hanukkah candles are lit newest (leftmost) first", () => {
  assert.deepEqual(lightOrder(4), [4, 3, 2, 1]);
});

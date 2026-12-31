import assert from "node:assert/strict";
import test from "node:test";
import { gameFlow } from "../assets/family-studio/game-flow.mjs";

import { gameUnderWay } from "../curriculum/family-connections/shared/try-first.js";

const rounds = [{ id: "one" }, { id: "two" }];
const screen = (name) => (round) => `${name}${round ? `:${round.id}` : ""}`;
const screens = {
  story: () => "story",
  intro: screen("intro"),
  team: () => "team",
  reveal: () => "reveal",
  party: () => "party",
};

test("quick game keeps one round and the shared team finish", () => {
  assert.deepEqual(
    gameFlow({ quick: true, rounds, ...screens }).map((run) => run()),
    ["story", "intro:one", "team", "reveal", "party"],
  );
});

test("full game keeps both rounds in order", () => {
  assert.deepEqual(
    gameFlow({ quick: false, rounds, ...screens }).map((run) => run()),
    ["story", "intro:one", "intro:two", "team", "reveal", "party"],
  );
});

test("constructing the route does not render the round screens", () => {
  const rendered = [];
  const flow = gameFlow({
    quick: false,
    rounds,
    ...screens,
    intro: (round) => rendered.push(round.id),
  });
  assert.deepEqual(rendered, []);
  flow[1]();
  assert.deepEqual(rendered, ["one"]);
});

test("a completed quick game does not offer to resume", () => {
  assert.equal(gameUnderWay({ at: 3, quick: true }), true);
  assert.equal(gameUnderWay({ at: 4, quick: true }), false);
  assert.equal(gameUnderWay({ at: 4 }), true);
});

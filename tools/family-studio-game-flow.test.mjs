import assert from "node:assert/strict";
import test from "node:test";
import { gameFlow } from "../assets/family-studio/game-flow.mjs";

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

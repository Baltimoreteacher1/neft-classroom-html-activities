import assert from "node:assert/strict";
import test from "node:test";
import {
  check,
  coins,
  correct,
  fresh,
  recommend,
  record,
  restore,
  validate,
} from "../curriculum/fieldwork/model.js";
import { games } from "../curriculum/fieldwork/quests.js";

function median(values) {
  const a = values.toSorted((x, y) => x - y);
  return (a[Math.floor((a.length - 1) / 2)] + a[Math.floor(a.length / 2)]) / 2;
}
const scale = (a, b, n) => [(n * a) / (a + b), (n * b) / (a + b)].join(" ");
const counts = [8, 3, 11, 2, 6];
const targets = [
  [counts.toSorted((a, b) => a - b).join(" "), median(counts), median([7, 3, 5, 9, 11, 15])],
  [scale(2, 3, 10), scale(2, 3, 15), scale(3, 4, 14)],
  [40 / 4, (40 * 75) / 100, (60 * 85) / 100],
  [[4, 12 / 4].join(" "), [2, (24 - 4 * 3) / 2].join(" "), [5, (26 - 3 * 2) / 5].join(" ")],
  ["3 ( n + 2 )", 3 * 4 + 3 * 2, 5 * 6 + 5],
  [[-2, 1].join(" "), [-(-2), 1].join(" "), [1, -(-2)].join(" ")],
  ["Subtract 5 from both sides", 13 - 5, 19 - 7],
  [[2, 2 * 2].join(" "), [3, 3 * 2].join(" "), [3, 3 + 2].join(" ")],
  // "After you cross" makes the bridge first, even though the mill is named first.
  ["Bell", "Bell Gate Oak", "Bridge Mill Pond"],
  [
    "Do you mean the riverbank or the town bank?",
    "At the riverbank at noon, right?",
    "Do you mean pale or easy to lift?",
  ],
  // The diary reports a sleeping gull but does not identify who made the marks.
  ["Fresh tracks", "Which animal made the tracks", "The lamp was likely on recently."],
  ["The bridge closed because the path flooded.", "so", "The path dried, so we left."],
  ["Dry dust", "Saturated", "Became smaller"],
  ["Swam", "The seal swam to the pier.", "A falcon dove toward its nest."],
].map((row) => row.map(String));

test("Eight math units and six language domains have playable, independently checked tasks", () => {
  assert.deepEqual(
    games.map((g) => g.unit),
    [
      "2",
      "3",
      "4",
      "5",
      "6",
      "7",
      "8",
      "9",
      "Listening",
      "Speaking",
      "Reading",
      "Grammar",
      "Vocabulary",
      "Writing",
    ],
  );
  for (const [i, g] of games.entries()) {
    assert.equal(validate(g), "", g.title);
    assert.equal(g.steps.length, targets[i].length);
    for (const [j, s] of g.steps.entries()) {
      assert.ok(correct(s, targets[i][j]), s.prompt);
      assert.ok(!correct(s, ""), s.prompt);
      if (s.kind === "choice") {
        for (const option of s.parts.split("|"))
          assert.equal(correct(s, option), option === targets[i][j], s.prompt);
      } else if (s.kind === "write") {
        assert.ok(!correct(s, s.answer));
        assert.ok(!correct(s, "The " + s.answer.split(" ").reverse().join(" ")));
        assert.ok(correct(s, targets[i][j].toUpperCase()));
      } else {
        assert.equal(s.answer, targets[i][j]);
        assert.ok(
          !correct(
            s,
            s.answer.includes(" ")
              ? s.answer.split(" ").reverse().join(" ")
              : String(Number(s.answer) + 1),
          ),
        );
      }
    }
  }
});

test("Both branches require a craft stop and independent transfer before one reward", () => {
  for (const route of [0, 1]) {
    const state = fresh();
    let earned = 0;
    for (const [id, g] of games.entries()) {
      const r = (state.records[id] = { ...record(), route });
      assert.equal(check(r, g, targets[id][0]), false);
      r.stage = "work";
      for (const [i, value] of targets[id].entries()) {
        assert.equal(r.stage, "work");
        r.draft = "Try again";
        assert.equal(check(r, g, "?"), false);
        assert.equal(r.step, i);
        assert.equal(r.done, false);
        assert.equal(coins(state, games), earned);
        assert.equal(check(r, g, value), true);
        assert.equal(r.tries[i], 2);
        assert.equal(r.draft, "");
        if (i === (route ? 0 : 1)) {
          assert.equal(r.stage, "craft");
          assert.deepEqual(r.bag, g.recipe);
          assert.equal(check(r, g, targets[id][i + 1]), false);
          r.stage = "work";
        }
      }
      assert.equal(r.stage, "end");
      assert.equal(r.done, true);
      assert.equal(check(r, g, targets[id].at(-1)), false);
      earned += g.reward;
      assert.equal(coins(state, games), earned);
      assert.deepEqual(restore(JSON.stringify(state), games), state);
    }
    assert.equal(recommend(state, games)[0], 0);
  }
});

test("Author validation rejects impossible tasks and incomplete templates", () => {
  const base = games[0];
  for (const patch of [
    { grade: "9" },
    { reward: 0 },
    { reward: 10 },
    { steps: [] },
    { title: "" },
    { recipe: ["Wood", "Wood"] },
    { routes: ["A", "A"] },
  ])
    assert.ok(validate({ ...base, ...patch }));
  for (const [kind, parts, answer] of [
    ["order", "A|B", "A A"],
    ["listen", "A|B", "A"],
    ["number", "kg", "100"],
    ["balance", "5|13", "7"],
    ["point", "map", "4 0"],
    ["graph", "map", "0 -1"],
    ["plot", "x|y", "0 1"],
    ["mix", "a|b", "9 12"],
    ["choice", "A|B", "C"],
    ["write", "Draft", "..."],
  ]) {
    assert.ok(
      validate({ ...base, steps: [{ ...base.steps[0], kind, parts, answer }, base.steps[1]] }),
      kind,
    );
  }
});

test("Recover safely from damaged storage and preserve a valid journal", () => {
  const valid = {
    ...fresh(),
    active: [0],
    calm: true,
    records: { 0: { ...record(), stage: "work", tries: [1], help: [true], draft: "My draft" } },
  };
  assert.deepEqual(restore(JSON.stringify(valid), games), valid);
  for (const raw of [null, "{", "null", "{}", "[]"]) assert.deepEqual(restore(raw, games), fresh());
  for (const patch of [
    { v: 9 },
    { x: 11 },
    { y: -1 },
    { limit: 61 },
    { active: [99] },
    { records: null },
    { lots: { 0: { id: 1, parts: ["Gate"] } } },
    { records: [] },
    { lots: [] },
    { calm: "no" },
  ]) {
    assert.deepEqual(
      restore(JSON.stringify({ ...valid, ...patch }), games),
      fresh(),
      JSON.stringify(patch),
    );
  }
  for (const patch of [
    { stage: "oops" },
    { stage: "craft", step: 1, bag: [] },
    { stage: "place", step: 3 },
    { route: 3 },
    { bag: ["Coal"] },
    { help: [1] },
    { tries: [-2] },
    { step: 4 },
    { stage: "work", step: 3 },
    { note: "x".repeat(2001) },
  ]) {
    assert.deepEqual(
      restore(JSON.stringify({ ...valid, records: { 0: { ...record(), ...patch } } }), games),
      fresh(),
    );
  }
});

test("Recommendation prefers an active task, then a family goal, then a related skill", () => {
  const state = fresh();
  state.records[0] = { ...record(), done: true, step: 3, stage: "end", tries: [2, 1, 1] };
  assert.equal(recommend(state, games)[0], 3);
  state.goal = games[4].title;
  assert.equal(recommend(state, games)[0], 4);
  state.active = [2];
  assert.equal(recommend(state, games)[0], 2);
});

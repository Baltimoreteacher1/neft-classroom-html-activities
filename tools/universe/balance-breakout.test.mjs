// Balance Breakout — the balance is the equation. Mathematics recomputed
// independently, every room solved through the real rules, one-sided moves
// shown to tip the beam, and rewind restoring the exact pans.
import assert from "node:assert/strict";
import {
  createWorld,
  LEVELS,
  TOOL_DX,
} from "../../math/games/universe/games/balance-breakout/levels.js";
import {
  balanced,
  cancelPairs,
  copies,
  equationText,
  groupProblem,
  isolated,
  nextMove,
  oneGroup,
  side,
  solve,
  weight,
} from "../../math/games/universe/games/balance-breakout/math.js";
import { isLevel, rules } from "../../math/games/universe/games/balance-breakout/rules.js";
import { STRINGS } from "../../math/games/universe/games/balance-breakout/strings.js";
import { rand, Simulation } from "../../math/games/universe/runtime/sim.js";
import { Timeline } from "../../math/games/universe/runtime/timeline.js";

const X = { k: "x" };
const w = (v) => ({ k: "w", v });
const b = (v) => ({ k: "b", v });

// ---------- mathematics ----------
assert.deepEqual(side([X, X, w(1)]), { a2: 4, c: 1 });
assert.deepEqual(side([{ k: "half" }, b(2)]), { a2: 1, c: -2 });
assert.equal(equationText([X, w(3)], [w(8)]), "x + 3 = 8");
assert.equal(equationText([X, b(2)], [w(6)]), "x − 2 = 6");
assert.equal(equationText([X, X, X], [w(12)]), "3x = 12");
assert.equal(equationText([{ k: "half" }], [w(5)]), "x/2 = 5");
assert.equal(
  equationText([X], [w(5), w(1)]),
  "x = 5 + 1",
  "the plate shows the blocks, never their total: adding them is the student's work",
);
assert.equal(solve([X, X, w(1)], [w(9)]), 4);
assert.equal(solve([{ k: "half" }], [w(5)]), 10);
assert.ok(
  isolated([X], [w(5)]) &&
    isolated([w(5)], [X]) &&
    !isolated([X, w(1)], [w(6)]) &&
    !isolated([X, X], [w(8)]),
);
// One 12-block really does sort into 3 groups of 4; 3 crates into 2 groups needs a cut crate.
assert.equal(groupProblem([w(12)], 3, true), null);
assert.equal(groupProblem([X, X, X], 3, true), null);
assert.equal(groupProblem([X, X, X], 2, false), "crates");
assert.equal(groupProblem([X, X, X], 2, true), null);
assert.equal(groupProblem([X, X, X], 4, true), "crates");
assert.equal(groupProblem([w(9)], 2, true), "blocks");
assert.deepEqual(oneGroup([X, X, X], 3), [X]);
assert.deepEqual(oneGroup([w(12)], 3), [w(4)]);
assert.deepEqual(copies([{ k: "half" }], 2), [X]);
assert.deepEqual(copies([{ k: "half" }, w(5)], 3), [X, { k: "half" }, w(15)]);
assert.deepEqual(cancelPairs([X, b(2), w(2)]), [X]);
assert.deepEqual(cancelPairs([X, b(2), w(3)]), [X, b(2), w(3)]);
// Every equality-preserving transformation keeps the beam level for the true x, for many x.
for (let x = 1; x <= 20; x++) {
  const L = [X, X, w(3)];
  const R = [w(2 * x + 3)];
  assert.ok(balanced(L, R, x));
  assert.ok(balanced(copies(L, 3), copies(R, 3), x));
  assert.ok(balanced([...L, w(4)], [...R, w(4)], x));
  assert.ok(!balanced(L.slice(0, 2), R, x), "removing from one side unbalances");
  assert.equal(weight([X, b(2)], x), x - 2);
}

// ---------- level data: every room's equation is TRUE at its x and has that solution ----------
for (const L of LEVELS)
  for (const r of L.rooms) {
    if (r.mode === "isolate") {
      assert.ok(balanced(r.left, r.right, r.x), `${L.id}: room starts level`);
      assert.equal(
        solve(r.left, r.right),
        r.x,
        `${L.id}: x = ${r.x} solves ${equationText(r.left, r.right)}`,
      );
      assert.ok(!isolated(r.left, r.right), `${L.id}: room does not start solved`);
    } else {
      // keypad rooms start EMPTY on the right: the racks must hold a subset that balances.
      const blocks = r.racks.flatMap((k) => k.items.map((it) => it.v));
      const need = weight(r.left, r.x);
      const sums = new Set();
      for (let m = 1; m < 1 << blocks.length; m++) {
        let s = 0;
        for (let i = 0; i < blocks.length; i++) if (m & (1 << i)) s += blocks[i];
        sums.add(s);
      }
      assert.ok(sums.has(need), `${L.id}: the racks can balance ${need}`);
      assert.equal(r.xs[0], r.x);
      assert.equal(new Set(r.xs).size, r.xs.length);
      for (const x of r.xs)
        assert.ok(sums.has(weight(r.left, x)), `${L.id}: the racks can balance a crate of ${x}`);
    }
  }

// ---------- no two machines in a room share a spot ----------
for (const L of LEVELS)
  for (const r of L.rooms)
    for (const a of r.tools)
      for (const b2 of r.tools)
        if (a !== b2)
          assert.ok(
            Math.abs(TOOL_DX[a] - TOOL_DX[b2]) >= 80,
            `${L.id}: the ${a} and the ${b2} are drawn on top of each other`,
          );

// ---------- every rack can be reached by jumping ----------
// Peak jump height from the runtime's own feel: v^2 / 2g, with a 6 px margin.
import { FEEL } from "../../math/games/universe/runtime/physics.js";

const JUMP = (FEEL.jump * FEEL.jump) / (2 * FEEL.gravity) - 6;
for (const [li, L] of LEVELS.entries()) {
  const world = createWorld(li, 1);
  const surfaces = [520, ...world.solids.filter((x) => x.kind === "ledge").map((x) => x.y)];
  const reach = new Set([520]);
  for (let pass = 0; pass < 4; pass++)
    for (const l of world.solids.filter((x) => x.kind === "ledge"))
      for (const from of [...reach]) if (from - l.y > 0 && from - l.y <= JUMP) reach.add(l.y);
  for (const r of world.rooms)
    for (const rack of r.racks)
      assert.ok(
        reach.has(rack.y) || rack.y === 520,
        `${L.id}: rack at y ${rack.y} is out of jump reach (${JUMP.toFixed(0)} px)`,
      );
  assert.ok(surfaces.length >= 1);
}

// ---------- play through the rules ----------
function play(index) {
  const sim = new Simulation(rules, createWorld(index, 7));
  const tl = new Timeline(sim);
  const log = [];
  const act = (action) => {
    tl.mark("eq", { en: action.type, es: action.type }, action);
    sim.drain(log);
    for (let i = 0; i < 4; i++) {
      tl.step(0);
      sim.drain(log);
    }
  };
  const last = () => log.filter((e) => e.type === "outcome").at(-1);
  return { sim, tl, log, act, last, w: () => sim.world };
}

// Level 1: Counterweight (8-1)
{
  const g = play(0);
  const { act, w, last } = g;
  // Room 0: x = 6 on the left. Load 5 + 1 on the right.
  act({ type: "rackTake", room: 0, rack: 1, index: 1 }); // 5
  act({ type: "put", room: 0, pan: "right" });
  assert.equal(isLevel(w().rooms[0]), false);
  act({ type: "rackTake", room: 0, rack: 0, index: 0 }); // 1
  act({ type: "put", room: 0, pan: "right" });
  assert.ok(isLevel(w().rooms[0]), "5 + 1 balances x = 6");
  assert.ok(g.log.some((e) => e.type === "level"));
  act({ type: "keypad", room: 0, value: 6 });
  assert.equal(last().ok, true);
  assert.equal(w().solids[w().rooms[0].gate].open, 1);
  // Room 1: x + 2 = 7 with 4 + 3. Keying the right side's 7 is the classic slip.
  act({ type: "rackTake", room: 1, rack: 0, index: 0 }); // 3
  act({ type: "put", room: 1, pan: "right" });
  act({ type: "keypad", room: 1, value: 3 });
  assert.deepEqual(
    [last().ok, last().key],
    [false, "keypadTilted"],
    "a keypad on a tipped beam proves nothing",
  );
  act({ type: "rackTake", room: 1, rack: 0, index: 0 }); // 4
  act({ type: "put", room: 1, pan: "right" });
  act({ type: "keypad", room: 1, value: 7 });
  assert.deepEqual(
    [last().ok, last().key, last().misconception],
    [false, "keypadWrong", "equation-answered-with-given-number"],
  );
  act({ type: "keypad", room: 1, value: 6 });
  assert.deepEqual([last().key, last().vars.l, last().vars.r], ["keypadCheck", 8, 7]);
  act({ type: "keypad", room: 1, value: 5 });
  assert.equal(last().ok, true);
}
// Running through the numbers does not open a keypad door: the crate is swapped.
{
  const { act, w, last } = play(0);
  const balance = () => {
    act({ type: "rackTake", room: 0, rack: 1, index: 1 }); // 5
    act({ type: "put", room: 0, pan: "right" });
    act({ type: "rackTake", room: 0, rack: 0, index: 0 }); // 1
    act({ type: "put", room: 0, pan: "right" });
  };
  balance();
  for (const value of [1, 2, 3]) act({ type: "keypad", room: 0, value });
  const r = w().rooms[0];
  assert.equal(last().key, "keypadSwap");
  assert.deepEqual([r.x, r.right.length, r.solved], [8, 0, 0]);
  assert.equal(r.racks.flatMap((k) => k.items).length, 4, "every block is back on its rack");
  balance();
  assert.ok(!isLevel(w().rooms[0]), "the old answer does not balance the new crate");
  act({ type: "take", room: 0, pan: "right", index: 1 }); // the 1
  act({ type: "rackPut", room: 0, rack: 0 });
  act({ type: "rackTake", room: 0, rack: 1, index: 0 }); // 3
  act({ type: "put", room: 0, pan: "right" });
  act({ type: "keypad", room: 0, value: 8 });
  assert.equal(last().ok, true);
}

// Level 2: Twin Crane (8-2)
{
  const g = play(1);
  const { act, w, last, tl, sim } = g;
  const before = sim.snapshot();
  // One-sided: lift the 3 off the left only. The beam tips; the move is the outcome.
  const slip = tl.mark(
    "eq",
    { en: "take", es: "take" },
    { type: "take", room: 0, pan: "left", index: 1 },
  );
  sim.drain(g.log);
  assert.deepEqual([last().ok, last().key], [false, "tilted"]);
  for (let i = 0; i < 200; i++) tl.step(0);
  assert.ok(w().rooms[0].angle < -0.05, "the beam tips toward the heavier right pan");
  tl.rewindTo(slip);
  assert.equal(sim.snapshot(), before, "rewind restores the exact pans and beam");
  // The crane needs a 3 on BOTH pans: split 8 into 5 + 3 first (equivalent, stays level).
  act({ type: "craneRemove", room: 0, v: 3 });
  assert.deepEqual([last().ok, last().key], [false, "craneNeedsBoth"]);
  act({ type: "change", room: 0, pan: "right", index: 0, a: 4, b: 3 });
  assert.deepEqual([last().ok, last().key, last().vars.sum], [false, "splitWrong", 7]);
  assert.deepEqual(w().rooms[0].right, [{ k: "w", v: 8 }], "a wrong split changes nothing");
  // Knowing x is not enough: the door listens only once the crate is alone.
  act({ type: "keypad", room: 0, value: 5 });
  assert.deepEqual([last().ok, last().key], [false, "keypadNotAlone"]);
  act({ type: "change", room: 0, pan: "right", index: 0, a: 5, b: 3 });
  assert.ok(isLevel(w().rooms[0]), "8 -> 5 + 3 keeps the beam level");
  act({ type: "craneRemove", room: 0, v: 3 });
  assert.equal(last().key, "isolated");
  assert.equal(w().rooms[0].solved, 0, "the student still says what x is");
  act({ type: "keypad", room: 0, value: 8 });
  assert.equal(last().ok, false);
  act({ type: "keypad", room: 0, value: 5 });
  assert.equal(w().rooms[0].solved, 1);
  // Room 1: x + 4 = 3 + 10 -> change 10 into 4 + 6, crane 4, then crane the 3? No: x = 9 means 3 + 6 stays.
  act({ type: "change", room: 1, pan: "right", index: 1, a: 4, b: 6 });
  act({ type: "craneRemove", room: 1, v: 4 });
  assert.equal(equationText(w().rooms[1].left, w().rooms[1].right), "x = 3 + 6");
  act({ type: "keypad", room: 1, value: 9 });
  assert.equal(
    w().rooms[1].solved,
    1,
    "x = 3 + 6 counts as x alone: the student adds the right pan",
  );
  // Room 2: x − 2 = 6. Adding 3 to both is valid but leads away; adding 2 cancels the balloon.
  act({ type: "craneAdd", room: 2, v: 3 });
  assert.deepEqual([last().ok, last().misconception], [false, "equation-not-inverse-operation"]);
  assert.ok(isLevel(w().rooms[2]));
  act({ type: "craneRemove", room: 2, v: 3 });
  act({ type: "craneAdd", room: 2, v: 2 });
  act({ type: "keypad", room: 2, value: 8 });
  assert.ok(
    g.log.some((e) => e.type === "pop"),
    "the 2-block and the 2-balloon cancel",
  );
  assert.equal(w().rooms[2].solved, 1);
}

// Level 3: Splitter (8-3)
{
  const g = play(2);
  const { act, w, last } = g;
  const eq = (i) => equationText(w().rooms[i].left, w().rooms[i].right);
  // 3x = 12, divided by 3: the right inverse operation, with its result worked out, runs.
  act({ type: "divide", room: 0, k: 3, right: 5 });
  assert.deepEqual(
    [last().ok, last().key, last().vars],
    [false, "groupsWrong", { k: 3, n: 5, c: 12, total: 15 }],
    "3 groups of 5 are not 12, and that is the reason given",
  );
  assert.equal(eq(0), "3x = 12", "nothing moved");
  act({ type: "divide", room: 0, k: 4, right: 3 });
  assert.equal(last().key, "cannotCut", "12 makes 4 groups; it is the 3 crates that do not");
  // Dividing by 2 is legal and unhelpful: it cuts a crate, and it can be undone.
  act({ type: "divide", room: 0, k: 2, right: 6 });
  assert.deepEqual([last().ok, last().key, eq(0)], [false, "dividedAway", "3x/2 = 6"]);
  assert.ok(isLevel(w().rooms[0]));
  act({ type: "double", room: 0, k: 2, right: 12 });
  assert.equal(eq(0), "3x = 12");
  act({ type: "divide", room: 0, k: 3, right: 4 });
  assert.deepEqual([eq(0), last().key], ["x = 4", "isolated"]);
  assert.ok(g.log.some((e) => e.key === "divided" && e.ok));
  act({ type: "keypad", room: 0, value: 4 });
  assert.equal(w().rooms[0].solved, 1);
  // x/2 = 5: two copies of both pans, and the student says what they weigh.
  act({ type: "double", room: 1, k: 2, right: 5 });
  assert.deepEqual([last().ok, last().key], [false, "copiesWrong"]);
  act({ type: "double", room: 1, k: 3, right: 15 });
  assert.deepEqual([last().key, eq(1)], ["multipliedAway", "3x/2 = 15"]);
  act({ type: "double", room: 1, k: 2, right: 30 });
  act({ type: "divide", room: 1, k: 3, right: 10 });
  assert.equal(eq(1), "x = 10");
  act({ type: "keypad", room: 1, value: 10 });
  assert.equal(w().rooms[1].solved, 1);
  // 2x + 1 = 9: crane the 1 (after 9 -> 1 + 8), then divide by 2.
  act({ type: "divide", room: 2, k: 2, left: 1, right: 4 });
  assert.equal(last().key, "cannotShare", "a 1-block does not make 2 whole groups");
  act({ type: "change", room: 2, pan: "right", index: 0, a: 1, b: 8 });
  act({ type: "craneRemove", room: 2, v: 1 });
  act({ type: "divide", room: 2, k: 2, right: 4 });
  act({ type: "keypad", room: 2, value: 4 });
  assert.equal(w().rooms[2].solved, 1);
  // Replay the whole level from its decisions.
  const r = g.tl.replay(g.tl.head);
  while (r.pump());
  assert.ok(r.verify());
  r.end();
}

// ---------- guessing is a losing plan, and never a dead end ----------
const PAIRS = {
  crane: ["craneRemove", "craneAdd"],
  changer: ["change"],
  divider: ["divide"],
  doubler: ["double"],
};
const pickOne = (g, list) => list[Math.floor(rand(g) * list.length)];
const upTo = (g, n) => 1 + Math.floor(rand(g) * n);
/** Any button in the room, any whole number up to 12 in its boxes, 20 at the door. */
function guess(g, r) {
  const type = pickOne(g, [...r.tools.flatMap((t) => PAIRS[t]), "take", "put", "keypad"]);
  const pan = pickOne(g, ["left", "right"]);
  const index = Math.floor(rand(g) * r[pan].length);
  const n = () => upTo(g, 12);
  return {
    type,
    room: r.i,
    pan,
    index,
    v: n(),
    a: n(),
    b: n(),
    k: n(),
    left: n(),
    right: n(),
    value: upTo(g, 20),
  };
}
/** The game's own hints, followed with correct amounts, from wherever the guesser left the room. */
function finish(sim, i) {
  const r = () => sim.world.rooms[i];
  for (let n = 0; n < 60 && !r().solved; n++) {
    if (!isLevel(r())) {
      sim.apply({ type: "reset", room: i });
      continue;
    }
    const { key, vars } = nextMove(r().left, r().right);
    const c = { left: side(r().left).c, right: side(r().right).c };
    if (key === "stepHalf")
      sim.apply({ type: "double", room: i, k: 2, left: c.left * 2, right: c.right * 2 });
    else if (key === "stepGroups")
      sim.apply({
        type: "divide",
        room: i,
        k: vars.n,
        left: c.left / vars.n,
        right: c.right / vars.n,
      });
    else if (key === "stepBalloon") sim.apply({ type: "craneAdd", room: i, v: vars.v });
    else if (key === "stepDoor")
      sim.apply({ type: "keypad", room: i, value: solve(r().left, r().right) });
    else {
      const other = side(r().left).a2 ? "right" : "left";
      const items = r()[other];
      const index = items.findIndex((it) => it.v > vars.v);
      if (!items.some((it) => it.v === vars.v)) {
        // No block big enough: only a room reset (or joining moves) helps.
        if (index < 0) sim.apply({ type: "reset", room: i });
        else
          sim.apply({
            type: "change",
            room: i,
            pan: other,
            index,
            a: vars.v,
            b: items[index].v - vars.v,
          });
      }
      sim.apply({ type: "craneRemove", room: i, v: vars.v });
    }
  }
  return r().solved;
}
let tries = 0;
let lucky = 0;
for (const li of [1, 2])
  LEVELS[li].rooms.forEach((_, i) => {
    for (let seed = 1; seed <= 60; seed++) {
      const g = { rng: seed * 977 + i };
      const sim = new Simulation(rules, createWorld(li, 1));
      for (let n = 0; n < 40; n++) sim.apply(guess(g, sim.world.rooms[i]));
      const r = sim.world.rooms[i];
      tries++;
      if (r.solved) lucky++;
      assert.ok(Math.abs(weight(r.left, r.x)) < 1000);
      assert.equal(finish(sim, i), 1, `${LEVELS[li].id} room ${i}, seed ${seed}: still solvable`);
    }
  });
assert.ok(lucky / tries < 0.05, `random play solved ${lucky} of ${tries} isolate rooms`);

// ---------- a room saved by an older build still plays ----------
{
  const old = createWorld(2, 1);
  for (const r of old.rooms) for (const k of ["alone", "misses", "wrong", "crate"]) delete r[k];
  old.rooms[0].tools = ["divider", "changer"];
  const sim = new Simulation(rules, old);
  sim.apply({ type: "divide", room: 0, k: 2, right: 6 });
  assert.equal(sim.events.at(-1).key, "cannotCut", "no multiplier there, so no half-crates");
  sim.apply({ type: "divide", room: 0, k: 3, right: 4 });
  sim.apply({ type: "keypad", room: 0, value: 4 });
  assert.equal(sim.world.rooms[0].solved, 1);
}
assert.deepEqual(
  Object.keys(STRINGS.en).sort(),
  Object.keys(STRINGS.es).sort(),
  "both languages say everything",
);

console.log(
  "PASS balance breakout: mathematics, every room solved, one-sided moves tip, rewind exact",
);

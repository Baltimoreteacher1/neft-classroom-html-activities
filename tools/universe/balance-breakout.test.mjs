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
  clueValue,
  copies,
  equationText,
  generate,
  groupProblem,
  isolated,
  nextMove,
  oneGroup,
  roomSignature,
  side,
  solve,
  subsetSums,
  weight,
} from "../../math/games/universe/games/balance-breakout/math.js";
import {
  isLevel,
  roomShows,
  rules,
} from "../../math/games/universe/games/balance-breakout/rules.js";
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
    } else if (r.mode === "keypad") {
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

// ---------- the added levels ----------
// Weighed here from scratch, with exact fractions, so nothing rests on math.js.
const frac = (n, d = 1) => {
  const g = (a, b) => (b ? g(b, a % b) : Math.abs(a));
  const k = g(n, d) || 1;
  return { n: (n / k) * Math.sign(d), d: Math.abs(d) / k };
};
const plus = (a, c) => frac(a.n * c.d + c.n * a.d, a.d * c.d);
const pull = (items, x) =>
  items.reduce((s, it) => {
    const one =
      it.k === "x"
        ? frac(x)
        : it.k === "half"
          ? frac(x, 2)
          : it.k === "part"
            ? frac(it.n * x, it.d)
            : it.k === "w"
              ? frac(it.v)
              : it.k === "b"
                ? frac(-it.v)
                : it.k === "nx"
                  ? frac(-x)
                  : frac(it.v, x);
    return plus(s, one);
  }, frac(0));
const same = (a, c) => a.n === c.n && a.d === c.d;
const truly = (r, x = r.x) => same(pull(r.left, x), pull(r.right, x));
/** Every whole x in 1..200 that levels these pans. */
const solutions = (r) => Array.from({ length: 200 }, (_, i) => i + 1).filter((x) => truly(r, x));
const clueSolutions = (c) =>
  Array.from({ length: 200 }, (_, i) => i + 1).filter((v) =>
    c.op === "+"
      ? v + c.n === c.total
      : c.op === "-"
        ? v - c.n === c.total
        : c.op === "*"
          ? v * c.n === c.total
          : v === c.total * c.n,
  );
const sentence = (op, n, k) =>
  op === "+" ? k + n : op === "-" ? k - n : op === "*" ? k * n : k / n;
/** All locks the bench accepts for a crate of x: [op, n, other side]. */
function locks(x, ops) {
  const out = [];
  for (const op of ops)
    for (let n = op === "*" || op === "/" ? 2 : 1; n <= (op === "*" || op === "/" ? 12 : 20); n++) {
      const total = sentence(op, n, x);
      if (Number.isInteger(total) && total >= 1 && total <= 200) out.push([op, n, total]);
    }
  return out;
}

assert.deepEqual(
  LEVELS.map((l) => [l.id, l.lesson, !!l.extra]),
  [
    ["counterweight", "8-1", false],
    ["twin-crane", "8-2", false],
    ["splitter", "8-3", false],
    ["lockmaker", "8-1", true],
    ["clue-forge", "8-1", true],
    ["far-side", "8-2", true],
    ["backfire", "8-2", true],
    ["press-room", "8-3", true],
    ["overload", "8-3", true],
  ],
  "saved games store a level by place: the first three keep theirs",
);

/** The first pan levels with a subset of rack blocks: put them on through the rules. */
function loadRacks(sim, i, need) {
  const r = () => sim.world.rooms[i];
  const flat = r().racks.flatMap((k, ri) => k.items.map((it) => ({ ri, v: it.v })));
  let chosen;
  for (let m = 1; m < 1 << flat.length && !chosen; m++) {
    const set = flat.filter((_, j) => m & (1 << j));
    if (set.reduce((s, b) => s + b.v, 0) === need) chosen = set;
  }
  assert.ok(chosen, `racks make ${need}`);
  for (const bl of chosen) {
    sim.apply({
      type: "rackTake",
      room: i,
      rack: bl.ri,
      index: r().racks[bl.ri].items.findIndex((it) => it.v === bl.v),
    });
    sim.apply({ type: "put", room: i, pan: "right" });
  }
}
/** Solve a room by its mathematics alone, through the real rules. */
function solveIn(sim, i) {
  const r = () => sim.world.rooms[i];
  if (r().mode === "keypad") {
    const need = pull(r().left, r().x).n;
    loadRacks(sim, i, need);
    sim.apply({ type: "keypad", room: i, value: solutions(r())[0] });
  } else if (r().mode === "make") {
    const [op, n, total] = locks(r().x, r().ops)[0];
    sim.apply({ type: "make", room: i, op, n, total });
  } else if (r().mode === "forge") {
    const c = r().clue;
    sim.apply({ type: "forge", room: i, op: c.op, first: "x", n: c.n, total: c.total });
    const [v] = clueSolutions(c);
    assert.ok(truly(r(), v), "the forged pans are level for the clue's number");
    sim.apply({ type: "keypad", room: i, value: v });
  } else finishIso(sim, i);
  assert.equal(
    r().solved,
    1,
    `${LEVELS[sim.world.level].id} room ${i} (run ${sim.world.run}) solves`,
  );
}
function finishIso(sim, i) {
  const r = () => sim.world.rooms[i];
  for (let n = 0; n < 60 && !r().solved; n++) {
    if (!isLevel(r())) {
      sim.apply({ type: "reset", room: i });
      continue;
    }
    const { key, vars } = nextMove(r().left, r().right);
    const c = { left: side(r().left).c, right: side(r().right).c };
    if (key === "stepHalf" || key === "stepParts") {
      const k = key === "stepHalf" ? 2 : vars.n;
      sim.apply({ type: "double", room: i, k, left: c.left * k, right: c.right * k });
    } else if (key === "stepGroups")
      sim.apply({
        type: "divide",
        room: i,
        k: vars.n,
        left: c.left / vars.n,
        right: c.right / vars.n,
      });
    else if (key === "stepBalloon") sim.apply({ type: "craneAdd", room: i, v: vars.v });
    else if (key === "stepDoor") {
      const xs = solutions(r());
      assert.equal(xs.length, 1);
      sim.apply({ type: "keypad", room: i, value: xs[0] });
    } else {
      const other = side(r().left).a2 ? "right" : "left";
      const items = r()[other];
      if (r().balloons) {
        sim.apply({ type: "craneBalloon", room: i, v: vars.v });
        continue;
      }
      const index = items.findIndex((it) => it.v > vars.v);
      if (!items.some((it) => it.v === vars.v)) {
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
}

// Every authored level, and 500 fresh sets of numbers each, solved and checked.
for (const [li, L] of LEVELS.entries()) {
  const authored = createWorld(li, 1);
  const base = new Set(authored.rooms.map((r, i) => roomSignature(L.rooms[i])));
  let repeatsAuthored = 0;
  const seen = new Set();
  for (let run = 0; run <= 500; run++) {
    const fresh = run ? generate(L.id, run) : null;
    if (run) {
      assert.deepEqual(generate(L.id, run), fresh, `${L.id}: the same run gives the same rooms`);
      assert.equal(fresh.length, L.rooms.length);
      const sigs = fresh.map(roomSignature);
      assert.equal(new Set(sigs).size, sigs.length, `${L.id} run ${run}: no two rooms alike`);
      seen.add(sigs.join("|"));
      if (sigs.every((s) => base.has(s))) repeatsAuthored++;
    }
    const sim = new Simulation(rules, createWorld(li, 7, run));
    for (const [i, r] of sim.world.rooms.entries()) {
      // Numbers stay on grade: whole, positive, small.
      assert.ok(Number.isInteger(r.x) && r.x >= 3 && r.x <= 40, `${L.id} run ${run}: x = ${r.x}`);
      for (const it of [...r.left, ...r.right])
        if (it.v !== undefined) assert.ok(Number.isInteger(it.v) && it.v >= 1 && it.v <= 90);
      if (r.mode === "isolate") {
        assert.deepEqual(
          solutions(r),
          [r.x],
          `${L.id} run ${run} room ${i}: one solution, the crate's weight`,
        );
        assert.ok(!isolated(r.left, r.right), "it does not start solved");
      } else if (r.mode === "keypad") {
        const sums = subsetSums(r.racks.flatMap((k) => k.items.map((it) => it.v)));
        assert.equal(new Set(r.init.xs).size, 4, `${L.id} run ${run}: four crates to swap between`);
        for (const x of r.init.xs)
          assert.ok(sums.has(pull(r.left, x).n), `${L.id} run ${run}: racks balance ${x}`);
      } else if (r.mode === "make") {
        assert.equal(new Set(r.init.xs).size, 3);
        for (const x of r.init.xs)
          for (const op of r.ops)
            assert.ok(locks(x, [op]).length >= (op === "/" ? 1 : 2), `${op} locks for ${x}`);
        assert.ok(locks(r.x, r.ops).length >= 2, "more than one lock opens it");
      } else
        for (const c of r.init.clues) {
          const [v] = clueSolutions(c);
          assert.ok(
            clueSolutions(c).length === 1 && v >= 3 && v <= 60,
            `${L.id} run ${run}: clue ${c.op}${c.n}=${c.total}`,
          );
          assert.equal(clueValue(c), v);
        }
    }
    for (const r of sim.world.rooms) solveIn(sim, r.i);
  }
  assert.ok(seen.size > 100, `${L.id}: only ${seen.size} different sets in 500 runs`);
  assert.ok(
    repeatsAuthored < 10,
    `${L.id}: fresh numbers repeat the authored ones ${repeatsAuthored} times`,
  );
}

// Two answers, both accepted, one level per lesson.
{
  // 8-1 Counterweight: 6 is 5 + 1 and also 1 + 2 + 3.
  for (const set of [
    [5, 1],
    [1, 2, 3],
  ]) {
    const g = play(0);
    for (const v of set) {
      const rack = g.w().rooms[0].racks.findIndex((k) => k.items.some((it) => it.v === v));
      g.act({
        type: "rackTake",
        room: 0,
        rack,
        index: g.w().rooms[0].racks[rack].items.findIndex((it) => it.v === v),
      });
      g.act({ type: "put", room: 0, pan: "right" });
    }
    g.act({ type: "keypad", room: 0, value: 6 });
    assert.equal(g.w().rooms[0].solved, 1, `${set.join("+")} balances 6`);
  }
  // 8-1 Lockmaker: every lock the bench should accept is accepted, and no other.
  const accept = new Set(locks(6, ["+", "-", "*", "/"]).map((l) => l.join()));
  assert.ok(["+,3,9", "-,2,4", "*,2,12", "/,3,2"].every((l) => accept.has(l)));
  for (const op of ["+", "-", "*", "/"])
    for (let n = 1; n <= 20; n++)
      for (let total = 1; total <= 130; total++) {
        const sim = new Simulation(rules, createWorld(3, 1));
        sim.apply({ type: "make", room: 0, op, n, total });
        assert.equal(
          !!sim.world.rooms[0].solved,
          accept.has(`${op},${n},${total}`),
          `6 ${op} ${n} = ${total}`,
        );
      }
  // 8-2 Far side: two routes to x alone in 7 + x = 4 + 9 — tie the balloon, or split and lift.
  const a = play(5);
  a.act({ type: "craneBalloon", room: 2, v: 7 });
  assert.equal(equationText(a.w().rooms[2].left, a.w().rooms[2].right), "x = 4 + 9 − 7");
  const b2 = play(5);
  b2.act({ type: "change", room: 2, pan: "right", index: 1, a: 7, b: 2 });
  b2.act({ type: "craneRemove", room: 2, v: 7 });
  assert.equal(equationText(b2.w().rooms[2].left, b2.w().rooms[2].right), "x = 4 + 2");
  for (const g of [a, b2]) {
    g.act({ type: "keypad", room: 2, value: 6 });
    assert.equal(g.w().rooms[2].solved, 1);
  }
  assert.notDeepEqual(
    a.w().rooms[2].trail,
    b2.w().rooms[2].trail,
    "the door remembers which way it was opened",
  );
  // 8-3 Press room: 4x = 20 in one press of ÷4, or ÷2 twice.
  for (const route of [
    [[4, 5]],
    [
      [2, 10],
      [2, 5],
    ],
  ]) {
    const g = play(7);
    for (const [k, right] of route) g.act({ type: "divide", room: 0, k, right });
    assert.equal(equationText(g.w().rooms[0].left, g.w().rooms[0].right), "x = 5");
    assert.equal(g.w().rooms[0].trail.length, route.length);
    g.act({ type: "keypad", room: 0, value: 5 });
    assert.equal(g.w().rooms[0].solved, 1);
  }
}

// Catch the mistake, 8-1: the words turned round really do not balance, and it is recoverable.
{
  const g = play(4);
  const r = () => g.w().rooms[0];
  g.act({ type: "keypad", room: 0, value: 13 });
  assert.equal(g.last().key, "keypadNotBuilt", "knowing the number is not writing the equation");
  g.act({ type: "forge", room: 0, op: "-", first: "n", n: 8, total: 5 });
  assert.deepEqual(
    [g.last().ok, g.last().key, g.last().misconception],
    [false, "forgeOrder", "op-reversed-subtraction"],
  );
  assert.equal(roomShows(r()), "8 − x < 5");
  assert.ok(!truly(r()), "8 − x does not weigh 5 with this crate");
  // The second wrong sentence: a new clue, so running through the buttons does not work.
  g.act({ type: "forge", room: 0, op: "+", first: "x", n: 8, total: 5 });
  assert.equal(g.last().key, "forgeSwap");
  assert.deepEqual(
    [r().clue.n, r().clue.total, r().x, r().left.length, r().built],
    [6, 7, 13, 0, 0],
  );
  g.act({ type: "forge", room: 0, op: "-", first: "x", n: 6, total: 7 });
  g.act({ type: "keypad", room: 0, value: 13 });
  assert.equal(r().solved, 1);
  // Division: 4 ÷ x is a wafer and the pan flies up.
  g.act({ type: "forge", room: 1, op: "/", first: "n", n: 4, total: 6 });
  assert.equal(roomShows(g.w().rooms[1]), "4 ÷ x < 6");
  assert.equal(g.last().misconception, "op-reversed-division");
  g.act({ type: "forge", room: 2, op: "*", first: "x", n: 4, total: 6 });
  assert.equal(roomShows(g.w().rooms[2]), "4x > 6");
}
// Catch the mistake, 8-2: the same operation again leaves the beam level and x further away.
{
  const g = play(6);
  g.act({ type: "craneBalloon", room: 0, v: 4 });
  assert.deepEqual(
    [g.last().ok, g.last().misconception],
    [false, "equation-not-inverse-operation"],
  );
  assert.equal(equationText(g.w().rooms[0].left, g.w().rooms[0].right), "x − 4 − 4 = 9 − 4");
  assert.ok(isLevel(g.w().rooms[0]));
  g.act({ type: "reset", room: 0 });
  g.act({ type: "craneAdd", room: 0, v: 4 });
  assert.equal(equationText(g.w().rooms[0].left, g.w().rooms[0].right), "x = 9 + 4");
  // ...and one side only tips it.
  g.act({ type: "take", room: 1, pan: "left", index: 1 });
  assert.deepEqual([g.last().ok, g.last().key, g.last().vars.eq], [false, "tilted", "x < 14"]);
}
// Catch the mistake, 8-3: dividing a third again saws it smaller; multiplying 4x again overloads.
{
  const g = play(8);
  const r = (i) => g.w().rooms[i];
  g.act({ type: "divide", room: 0, k: 3, right: 2 });
  assert.deepEqual(
    [g.last().ok, g.last().key, equationText(r(0).left, r(0).right)],
    [false, "dividedAway", "x/9 = 2"],
  );
  assert.ok(isLevel(r(0)));
  g.act({ type: "double", room: 0, k: 9, right: 18 });
  g.act({ type: "keypad", room: 0, value: 18 });
  assert.equal(r(0).solved, 1);
  g.act({ type: "double", room: 1, k: 4, right: 80 });
  assert.deepEqual(
    [g.last().ok, g.last().misconception, equationText(r(1).left, r(1).right)],
    [false, "equation-not-inverse-operation", "16x = 80"],
  );
  g.act({ type: "divide", room: 1, k: 8, right: 10 });
  g.act({ type: "divide", room: 1, k: 2, right: 5 });
  g.act({ type: "keypad", room: 1, value: 5 });
  assert.equal(r(1).solved, 1);
}

// Guessing at the bench or the forge is a losing plan.
{
  let tries = 0;
  let lucky = 0;
  for (const li of [3, 4])
    for (let seed = 1; seed <= 200; seed++) {
      const g = { rng: seed * 131 + li };
      const sim = new Simulation(rules, createWorld(li, 1));
      for (let n = 0; n < 12; n++)
        sim.apply(
          li === 3
            ? {
                type: "make",
                room: 0,
                op: pickOne(g, ["+", "-", "*", "/"]),
                n: upTo(g, 12),
                total: upTo(g, 40),
              }
            : {
                type: "forge",
                room: 0,
                op: pickOne(g, ["+", "-", "*", "/"]),
                first: pickOne(g, ["x", "n"]),
                n: upTo(g, 12),
                total: upTo(g, 12),
              },
        );
      tries++;
      if (li === 3 ? sim.world.rooms[0].solved : sim.world.rooms[0].built) lucky++;
    }
  assert.ok(lucky / tries < 0.08, `random building opened ${lucky} of ${tries}`);
}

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

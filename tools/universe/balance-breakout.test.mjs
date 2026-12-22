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
  boltFits,
  cancelAll,
  cancelPairs,
  clueValue,
  copies,
  equationText,
  generate,
  groupProblem,
  isolated,
  nextMove,
  oneGroup,
  readEquation,
  roomSignature,
  side,
  solve,
  subsetSums,
  tidy,
  weight,
} from "../../math/games/universe/games/balance-breakout/math.js";
import {
  isLevel,
  laterTally,
  roomShows,
  rules,
  tallyOf,
  upgradeWorld,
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
  const note = () => log.filter((e) => e.type === "note").at(-1);
  return { sim, tl, log, act, last, note, w: () => sim.world };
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
  act({ type: "keypad", room: 1, value: 5 });
  assert.equal(last().ok, true);
}
// Running through the numbers does not open a keypad door: the second wrong key brings a new crate.
{
  const { act, w, last } = play(0);
  act({ type: "rackTake", room: 0, rack: 1, index: 1 }); // 5
  act({ type: "put", room: 0, pan: "right" });
  act({ type: "rackTake", room: 0, rack: 0, index: 0 }); // 1
  act({ type: "put", room: 0, pan: "right" });
  for (const value of [7, 8]) act({ type: "keypad", room: 0, value });
  const r = w().rooms[0];
  assert.equal(last().key, "keypadSwap");
  assert.notEqual(r.x, 6);
  assert.deepEqual([r.right.length, r.solved, r.slips], [0, 0, {}]);
  assert.equal(r.racks.flatMap((k) => k.items).length, 4, "every block is back on its rack");
}

// Level 2: Twin Crane (8-2)
{
  const g = play(1);
  const { act, w, last, note, tl, sim } = g;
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
  assert.deepEqual([note().key, last()?.ok !== false], ["craneAddedAway", true]);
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
  const { act, w, last, note } = g;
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
  assert.deepEqual([note().key, eq(0)], ["dividedAway", "3x/2 = 6"]);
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
  assert.deepEqual([note().key, eq(1)], ["multipliedAway", "3x/2 = 15"]);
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
  Array.from({ length: 200 }, (_, i) => i + 1).filter((v) => {
    const [a, b2] = c.first === "n" ? [c.n, v] : [v, c.n];
    return sentence(c.op, b2, a) === c.total;
  });
const SIGN = { "+": "+", "-": "−", "*": "×", "/": "÷" };
/** The clue as a student who reads it would write it. */
const written = (c) =>
  c.first === "n" ? `${c.n} ${SIGN[c.op]} x = ${c.total}` : `x ${SIGN[c.op]} ${c.n} = ${c.total}`;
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

/** The locks that suit the bolt being worked on, without a spent operation. */
const fits = (r) =>
  locks(
    r.x,
    r.ops.filter((o) => !r.used.includes(o)),
  ).filter(([, , total]) => {
    const b2 = r.bolts[r.drawn];
    return b2.k === "more" ? total > b2.v : total > 1 && total < b2.v;
  });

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
    for (let k = 0; k < 2; k++) {
      const [op, n, total] = fits(r())[0];
      sim.apply({ type: "make", room: i, op, n, total });
    }
  } else if (r().mode === "forge") {
    sim.apply({ type: "forge", room: i, text: written(r().clue) });
    const [v] = clueSolutions(r().clue);
    assert.ok(truly(r(), v), "the forged pans are level for the clue's number");
    sim.apply({ type: "keypad", room: i, value: v });
  } else finishIso(sim, i);
  assert.equal(
    r().solved,
    1,
    `${LEVELS[sim.world.level].id} room ${i} (run ${sim.world.run}) solves`,
  );
}
/** One move of the way to x alone, with its numbers worked out. */
function isoStep(sim, i) {
  const r = sim.world.rooms[i];
  if (!isLevel(r)) return sim.apply({ type: "reset", room: i });
  const { key, vars } = nextMove(r.left, r.right);
  const c = { left: side(r.left).c, right: side(r.right).c };
  if (key === "stepHalf" || key === "stepParts") {
    const k = key === "stepHalf" ? 2 : vars.n;
    return sim.apply({ type: "double", room: i, k, left: c.left * k, right: c.right * k });
  }
  if (key === "stepGroups") {
    const k = vars.n;
    return sim.apply({ type: "divide", room: i, k, left: c.left / k, right: c.right / k });
  }
  if (key === "stepBalloon") return sim.apply({ type: "craneAdd", room: i, v: vars.v });
  if (key === "stepDoor") {
    const xs = solutions(r);
    assert.equal(xs.length, 1);
    return sim.apply({ type: "keypad", room: i, value: xs[0] });
  }
  if (r.balloons) return sim.apply({ type: "craneBalloon", room: i, v: vars.v });
  const other = side(r.left).a2 ? "right" : "left";
  const items = r[other];
  if (!items.some((it) => it.v === vars.v)) {
    const index = items.findIndex((it) => it.v > vars.v);
    if (index < 0) return sim.apply({ type: "reset", room: i });
    const b2 = items[index].v - vars.v;
    sim.apply({ type: "change", room: i, pan: other, index, a: vars.v, b: b2 });
  }
  sim.apply({ type: "craneRemove", room: i, v: vars.v });
}
function finishIso(sim, i) {
  for (let n = 0; n < 60 && !sim.world.rooms[i].solved; n++) isoStep(sim, i);
}

// Every authored level, and 500 fresh sets of numbers each, solved and checked.
for (const [li, L] of LEVELS.entries()) {
  const authored = createWorld(li, 1);
  const base = new Set(authored.rooms.map((_r, i) => roomSignature(L.rooms[i])));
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
        assert.ok(sums.has(pull(r.left, r.x).n), `${L.id} run ${run}: racks balance ${r.x}`);
      } else if (r.mode === "make") {
        const all = (k) => {
          const bolt = r.bolts.find((b2) => b2.k === k);
          return locks(r.x, r.ops).filter(([, , total]) => boltFits(bolt, total));
        };
        assert.ok(
          all("more").length >= 2 && all("less").length >= 1,
          `${L.id} run ${run}: x ${r.x}`,
        );
        assert.ok(
          ![...all("more"), ...all("less")].some(
            ([op, n]) => (op === "+" && n === 1) || (op === "/" && n === r.x),
          ),
          "neither x + 1 nor x ÷ x suits a bolt",
        );
      } else {
        const c = r.clue;
        const [v] = clueSolutions(c);
        assert.ok(
          clueSolutions(c).length === 1 && v >= 3 && v <= 60,
          `${L.id} run ${run}: ${JSON.stringify(c)}`,
        );
        assert.equal(clueValue(c), v);
        assert.ok(STRINGS.en[c.say] && STRINGS.es[c.say]);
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
  const more10 = (total) => total > 10;
  const accept = new Set(
    locks(6, ["+", "-", "*", "/"])
      .filter((l) => more10(l[2]))
      .map((l) => l.join()),
  );
  assert.ok(["+,5,11", "*,2,12"].every((l) => accept.has(l)) && !accept.has("+,1,7"));
  for (const op of ["+", "-", "*", "/"])
    for (let n = 1; n <= 20; n++)
      for (let total = 1; total <= 130; total++) {
        const sim = new Simulation(rules, createWorld(3, 1));
        sim.apply({ type: "make", room: 0, op, n, total });
        assert.equal(
          sim.world.rooms[0].drawn,
          accept.has(`${op},${n},${total}`) ? 1 : 0,
          `6 ${op} ${n} = ${total}`,
        );
        assert.equal(sim.world.rooms[0].solved, 0, "a door has two bolts");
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
  const r = (i = 0) => g.w().rooms[i];
  g.act({ type: "keypad", room: 0, value: 13 });
  assert.equal(g.last().key, "keypadNotBuilt", "knowing the number is not writing the equation");
  g.act({ type: "forge", room: 0, text: "8 − x = 5" });
  assert.deepEqual(
    [g.last().ok, g.last().key, g.last().misconception],
    [false, "forgeOrder", "op-reversed-subtraction"],
  );
  assert.equal(roomShows(r()), "8 − x < 5");
  assert.ok(!truly(r()), "8 − x does not weigh 5 with this crate");
  g.act({ type: "forge", room: 0, text: "5=x-8" });
  assert.deepEqual([g.last().ok, roomShows(r())], [true, "5 = x − 8"], "either side may hold x");
  g.act({ type: "keypad", room: 0, value: 13 });
  assert.equal(r().solved, 1);
  // Division: 4 ÷ x is a wafer and the pan flies up. The second wrong sentence brings a new clue.
  g.act({ type: "forge", room: 1, text: "4 ÷ x = 6" });
  assert.equal(roomShows(r(1)), "4 ÷ x < 6");
  assert.equal(g.last().misconception, "op-reversed-division");
  // True, in other words than the clue's: said so, not marked, and the clue stays.
  {
    const h = play(4);
    const f = () => h.w().rooms[0];
    for (const text of ["5 + 8 = x", "x = 13", "x − 5 = 8", "13 − x = 5 − 5"]) {
      if (readEquation(text).error) continue;
      h.act({ type: "forge", room: 0, text });
      assert.deepEqual([h.note()?.key, h.last()], ["forgeTrue", undefined], text);
      assert.ok(isLevel(f()));
    }
    assert.deepEqual([f().x, f().crate, f().slips, f().misses, f().built], [13, 0, {}, 0, 0]);
    h.act({ type: "forge", room: 0, text: "5 + 9 = x" });
    assert.deepEqual([h.last().ok, f().misses], [false, 1], "a false one still counts");
    h.act({ type: "forge", room: 0, text: "x − 8 = 5" });
    assert.equal(f().built, 1);
  }
  const old = { ...r(1).clue };
  g.act({ type: "forge", room: 1, text: "4x = 6" });
  assert.deepEqual([g.last().key, g.last().vars.eq], ["forgeSwap", "4x > 6"]);
  assert.notDeepEqual(r(1).clue, old);
  assert.deepEqual([r(1).left.length, r(1).built, clueValue(r(1).clue)], [0, 0, r(1).x]);
  // The number first can be right: 15 decreased by a number equals 9.
  g.act({ type: "forge", room: 2, text: "x − 15 = 9" });
  assert.equal(g.last().misconception, "op-reversed-subtraction");
  g.act({ type: "forge", room: 2, text: "15 − x = 9" });
  assert.deepEqual([g.last().ok, truly(r(2))], [true, true]);
}
// What the forge reads: ordinary typing, one x, two whole sides, and nothing it cannot weigh truly.
{
  assert.equal(tidy(" X-8=5"), "x − 8 = 5");
  assert.equal(tidy("4*x = 24"), "4 × x = 24");
  for (const bad of [
    "",
    "x",
    "x =",
    "x − 8",
    "8 − 5 = 3",
    "x = x",
    "x − = 5",
    "x8 = 5",
    "x + 8 = 5 = 2",
    "x + 1 + 2 = 9",
  ])
    assert.equal(readEquation(bad).error, "shape", bad);
  assert.equal(readEquation("25x = 5").error, "size");
  assert.equal(readEquation("x + 0 = 5").error, "big");
  const weighed = (text, x) => {
    const q2 = readEquation(text);
    return [pull(q2.left.items, x), pull(q2.right.items, x)].map((f) => f.n / f.d);
  };
  assert.deepEqual(weighed("4x = 24", 6), [24, 24]);
  assert.deepEqual(weighed("x × 4 = 24", 6), [24, 24]);
  assert.deepEqual(weighed("20 − x = 5 + 8", 7), [13, 13]);
  assert.deepEqual(weighed("6 = x ÷ 4", 24), [6, 6]);
}
// Catch the mistake, 8-2: the same operation again leaves the beam level and x further away.
{
  const g = play(6);
  g.act({ type: "craneBalloon", room: 0, v: 4 });
  assert.deepEqual(
    [g.note().key, g.w().rooms[0].misses, g.last()],
    ["balloonAddedAway", 0, undefined],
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
    [g.note().key, r(0).misses, equationText(r(0).left, r(0).right)],
    ["dividedAway", 0, "x/9 = 2"],
  );
  assert.ok(isLevel(r(0)));
  g.act({ type: "double", room: 0, k: 9, right: 18 });
  g.act({ type: "keypad", room: 0, value: 18 });
  assert.equal(r(0).solved, 1);
  g.act({ type: "double", room: 1, k: 4, right: 80 });
  assert.deepEqual(
    [g.note().key, r(1).misses, equationText(r(1).left, r(1).right)],
    ["multipliedAway", 0, "16x = 80"],
  );
  g.act({ type: "divide", room: 1, k: 8, right: 10 });
  g.act({ type: "divide", room: 1, k: 2, right: 5 });
  g.act({ type: "keypad", room: 1, value: 5 });
  assert.equal(r(1).solved, 1);
}

// ---------- cheaters: never do the arithmetic, never read the words ----------
// 300 sets of numbers a level. Each cheater gets six wrong tries in a room, which is
// more patience than most, and the limits below are what keeps guessing a losing plan.
const SEEDS = 300;
const PATIENCE = 6;
const wrongs = (sim) => sim.events.filter((e) => e.type === "outcome" && !e.ok).length;
const share = (n, of) => Math.round((1000 * n) / of) / 10;
const cheated = {};

/** Follows every hint in an isolate room and counts for each number a hint leaves out. */
function countThrough(sim, i, next) {
  const act = (a) => sim.apply({ room: i, ...a });
  for (
    let guard = 0;
    guard < 400 && !sim.world.rooms[i].solved && wrongs(sim) < PATIENCE;
    guard++
  ) {
    const r = sim.world.rooms[i];
    if (!isLevel(r)) {
      act({ type: "reset" });
      continue;
    }
    const { key, vars } = nextMove(r.left, r.right);
    const other = side(r.left).a2 ? "right" : "left";
    if (key === "stepDoor") act({ type: "keypad", value: next() });
    else if (key === "stepBalloon") act({ type: "craneAdd", v: vars.v });
    else if (key === "stepBlock") {
      const j = r[other].findIndex((it) => it.v > vars.v);
      if (r.balloons) act({ type: "craneBalloon", v: vars.v });
      else if (r[other].some((it) => it.v === vars.v)) act({ type: "craneRemove", v: vars.v });
      else if (j >= 0) act({ type: "change", pan: other, index: j, a: vars.v, b: next() });
      else return false;
    } else {
      const v = next();
      act({ type: key === "stepGroups" ? "divide" : "double", k: vars?.n ?? 2, left: v, right: v });
    }
  }
  return !!sim.world.rooms[i].solved;
}
/** 1, 2, 3... and on through every change of numbers; or any likely number. */
const COUNTERS = {
  count: () => {
    let n = 0;
    return () => ++n;
  },
  likely: (g) => () => 2 + Math.floor(rand(g) * 11),
};
for (const [li, L] of LEVELS.entries())
  for (const [name, make] of Object.entries(COUNTERS)) {
    let rooms = 0;
    let open = 0;
    for (let seed = 1; seed <= SEEDS; seed++)
      LEVELS[li].rooms.forEach((plan, i) => {
        if (plan.mode !== "isolate") return;
        const sim = new Simulation(rules, createWorld(li, 1, 6000 + seed));
        rooms++;
        if (countThrough(sim, i, make({ rng: seed * 977 + i }))) open++;
      });
    if (!rooms) continue;
    cheated[`${L.id} ${name}`] = share(open, rooms);
    assert.ok(open / rooms < 0.28, `${L.id}: ${name} opened ${open} of ${rooms} rooms`);
  }

// The keypad rooms of level 1: level the beam by trial, then try likely keys.
{
  let rooms = 0;
  let open = 0;
  for (let seed = 1; seed <= SEEDS; seed++)
    for (const i of [0, 1]) {
      const g = { rng: seed * 31 + i };
      const sim = new Simulation(rules, createWorld(0, 1, 6000 + seed));
      const r = () => sim.world.rooms[i];
      for (let k = 0; k < PATIENCE && !r().solved; k++) {
        if (!isLevel(r())) loadRacks(sim, i, pull(r().left, r().x).n);
        sim.apply({ type: "keypad", room: i, value: 3 + Math.floor(rand(g) * 14) });
      }
      rooms++;
      open += r().solved;
    }
  cheated["counterweight keys"] = share(open, rooms);
  assert.ok(open / rooms < 0.4, `keys opened ${open} of ${rooms}`);
}

// The Clue Forge: the two numbers lifted off the clue as they come, and one shape for the rest.
{
  const shapes = [];
  for (const sign of ["+", "−", "×", "÷"])
    for (const [p, t] of [
      [0, 1],
      [1, 0],
    ])
      for (const f of ["x", "n"])
        shapes.push((nums) =>
          f === "x" ? `x ${sign} ${nums[p]} = ${nums[t]}` : `${nums[p]} ${sign} x = ${nums[t]}`,
        );
  const numbers = (c) => {
    const said = STRINGS.en[c.say];
    return said.indexOf("{n}") < said.indexOf("{total}") ? [c.n, c.total] : [c.total, c.n];
  };
  /** Rooms forged by the first, second and fourth try. `pick` gives the shape for try k. */
  const run = (pick) => {
    const at = [0, 0, 0, 0];
    for (let seed = 1; seed <= SEEDS; seed++)
      for (const i of [0, 1, 2]) {
        const sim = new Simulation(rules, createWorld(4, 1, 6000 + seed));
        const g = { rng: seed * 131 + i };
        for (let k = 0; k < 4 && !sim.world.rooms[i].built; k++) {
          sim.apply({ type: "forge", room: i, text: pick(k, g)(numbers(sim.world.rooms[i].clue)) });
          if (sim.world.rooms[i].built) for (let q2 = k; q2 < 4; q2++) at[q2]++;
        }
      }
    return at.map((n) => n / (SEEDS * 3));
  };
  // Copy the order, x first, and go through the four operations: what used to open every clue.
  const copy = run((k) => shapes[k * 4]);
  const any = run((_k, g) => pickOne(g, shapes));
  const always = shapes.map((s) => run(() => s)).sort((a, c) => c[3] - a[3])[0];
  Object.assign(cheated, {
    "clue-forge copy": copy.map((n) => share(n, 1)),
    "clue-forge random": any.map((n) => share(n, 1)),
    "clue-forge best shape": always.map((n) => share(n, 1)),
  });
  assert.ok(copy[0] < 0.15 && copy[1] < 0.25 && copy[3] < 0.4, `copying forged ${copy}`);
  assert.ok(any[3] < 0.4, `random shapes forged ${any}`);
  assert.ok(always[0] < 0.2 && always[3] < 0.55, `one shape forged ${always}`);
}

// The Lockmaker: x + 1 opens nothing, and guessing what the other pan weighs seldom does.
{
  let rooms = 0;
  let lazy = 0;
  let open = 0;
  for (const li of [3, 5, 7])
    for (let seed = 1; seed <= SEEDS; seed++)
      LEVELS[li].rooms.forEach((plan, i) => {
        if (plan.mode !== "make") return;
        rooms++;
        const one = new Simulation(rules, createWorld(li, 1, 6000 + seed));
        const lock = one.world.rooms[i];
        for (const op of lock.ops) {
          const n = op === "*" || op === "/" ? 2 : 1;
          if (op === "+") one.apply({ type: "make", room: i, op, n, total: lock.x + 1 });
        }
        lazy += one.world.rooms[i].drawn;
        const sim = new Simulation(rules, createWorld(li, 1, 6000 + seed));
        const g = { rng: seed * 71 + i };
        while (!sim.world.rooms[i].solved && wrongs(sim) < PATIENCE) {
          const r = sim.world.rooms[i];
          const bolt = r.bolts[r.drawn];
          const op = pickOne(
            g,
            r.ops.filter((o) => !r.used.includes(o)),
          );
          const total = bolt.k === "more" ? bolt.v + upTo(g, 10) : 1 + upTo(g, bolt.v - 2);
          sim.apply({ type: "make", room: i, op, n: 1 + upTo(g, 9), total });
        }
        open += sim.world.rooms[i].solved;
      });
  cheated["locks x + 1"] = share(lazy, rooms);
  cheated["locks guessed"] = share(open, rooms);
  assert.equal(lazy, 0, "x + 1 suits no bolt");
  assert.ok(open / rooms < 0.15, `guessing opened ${open} of ${rooms} locks`);
}
if (process.argv.includes("--rates")) console.log(cheated);

// ---------- what the play-test found, one check each ----------
// 1. No message after a wrong key carries x, or a total that is x.
for (const [li, L] of LEVELS.entries())
  L.rooms.forEach((plan, i) => {
    if (plan.mode === "make") return;
    const sim = new Simulation(rules, createWorld(li, 1));
    const r = () => sim.world.rooms[i];
    if (plan.mode === "keypad") loadRacks(sim, i, pull(r().left, r().x).n);
    else if (plan.mode === "forge") sim.apply({ type: "forge", room: i, text: written(r().clue) });
    else for (let n = 0; n < 9 && !r().alone; n++) isoStep(sim, i);
    const { x } = r();
    for (const k of [1, 2]) {
      sim.apply({ type: "keypad", room: i, value: x + k });
      const e = sim.events.filter((q2) => q2.type === "outcome").at(-1);
      const { eq, ...rest } = e.vars;
      assert.equal(e.ok, false);
      assert.deepEqual(
        rest,
        { value: x + k },
        `${L.id} room ${i}: only the student's own number is repeated`,
      );
      assert.ok(eq);
    }
    assert.notEqual(r().x, x, `${L.id} room ${i}: the second wrong key changes the numbers`);
  });
// 4. Two smaller presses are as good as one, and are never tagged.
{
  const g = play(7);
  const seen = () =>
    g.log.filter((e) => e.type === "outcome").map((e) => [e.ok, e.key, e.misconception]);
  g.act({ type: "double", room: 2, k: 2, right: 6 });
  assert.deepEqual(seen(), [[true, "multipliedPart", undefined]], "x/4 to x/2 is a step toward x");
  g.act({ type: "double", room: 2, k: 2, right: 12 });
  g.act({ type: "keypad", room: 2, value: 12 });
  assert.equal(g.w().rooms[2].solved, 1);
  assert.ok(seen().every(([ok]) => ok));
  // Past one whole crate is not closer.
  const h = play(7);
  h.act({ type: "double", room: 2, k: 8, right: 24 });
  assert.deepEqual([h.note().key, h.last()], ["multipliedAway", undefined]);
  // x/3 = 6 times 6 is a legal move: the beam shows 2x = 36, and it is no miss.
  const six = play(8);
  six.act({ type: "double", room: 0, k: 6, right: 36 });
  const rr = six.w().rooms[0];
  assert.deepEqual([equationText(rr.left, rr.right), isLevel(rr)], ["2x = 36", true]);
  assert.deepEqual([rr.misses, rr.slips, rr.tried, six.last()], [0, {}, 1, undefined]);
  six.act({ type: "divide", room: 0, k: 2, right: 18 });
  six.act({ type: "keypad", room: 0, value: 18 });
  assert.deepEqual(
    [rr.solved || six.w().rooms[0].solved, six.w().rooms[0].trail],
    [1, ["×6", "÷2"]],
  );
  // The same for a balloon: x − 2 needs 2 more, in one block or in two.
  const c = play(1);
  c.act({ type: "craneAdd", room: 2, v: 1 });
  assert.deepEqual([c.last().ok, c.last().key], [true, "craneAddedPart"]);
  c.act({ type: "craneAdd", room: 2, v: 1 });
  assert.equal(equationText(c.w().rooms[2].left, c.w().rooms[2].right), "x = 6 + 1 + 1");
  assert.deepEqual(cancelAll([X, w(3), w(4), b(7)]), [X]);
  assert.deepEqual(
    cancelAll([w(3), w(4), b(7)]),
    [w(3), w(4), b(7)],
    "the other pan is the student's to work out",
  );
}
// On a tipped beam no message says "still level".
{
  const g = play(1);
  g.act({ type: "take", room: 0, pan: "left", index: 1 });
  g.act({ type: "craneAdd", room: 0, v: 2 });
  assert.deepEqual([g.note().key, g.w().rooms[0].misses], ["stillTipped", 1]);
  assert.ok(!isLevel(g.w().rooms[0]));
}
// 5 and 6. The second wrong number of a kind changes the numbers; an honest slip of each kind does not.
{
  const g = play(2);
  const r = () => g.w().rooms[2]; // 2x + 1 = 9
  g.act({ type: "change", room: 2, pan: "right", index: 0, a: 1, b: 7 });
  assert.equal(g.last().key, "splitWrong");
  g.act({ type: "change", room: 2, pan: "right", index: 0, a: 1, b: 8 });
  g.act({ type: "craneRemove", room: 2, v: 1 });
  g.act({ type: "divide", room: 2, k: 2, right: 5 });
  assert.equal(g.last().key, "groupsWrong");
  assert.equal(equationText(r().left, r().right), "2x = 8", "one slip of each kind costs nothing");
  g.act({ type: "divide", room: 2, k: 2, right: 6 });
  assert.equal(g.last().key, "groupsSwap");
  assert.notEqual(r().x, 4);
  assert.ok(isLevel(r()) && !isolated(r().left, r().right), "the same idea, ready to start");
  solveIn(g.sim, 2);
}
// 2 and 6. Tries spent stay spent when time runs back, and the replay still verifies.
{
  const g = play(2);
  const r = () => g.w().rooms[0];
  g.act({ type: "divide", room: 0, k: 3, right: 5 });
  const slip = g.tl.head;
  const tally = laterTally(null, tallyOf(r()));
  g.tl.rewindTo(slip);
  assert.deepEqual(r().slips, {}, "the world itself went back");
  g.act({ type: "recall", room: 0, tally });
  assert.deepEqual(r().slips, { divide: 1 });
  g.act({ type: "divide", room: 0, k: 3, right: 6 });
  assert.equal(g.last().key, "groupsSwap");
  const later = tallyOf(r());
  assert.deepEqual(later, { crate: 1, slips: {} });
  g.tl.rewindTo(g.tl.head);
  assert.equal(r().x, 4);
  g.act({ type: "recall", room: 0, tally: later });
  assert.notEqual(r().x, 4, "a rewind does not bring the used-up numbers back");
  assert.equal(laterTally(tally, later), later);
  const replay = g.tl.replay(g.tl.head);
  while (replay.pump());
  assert.ok(replay.verify());
  replay.end();
}
// 11. No line runs past two short sentences.
for (const lang of ["en", "es"])
  for (const [k, text] of Object.entries(STRINGS[lang])) {
    const ends = (text.match(/[.?!](?=\s|$)/g) || []).length;
    assert.ok(ends <= 2 && text.length <= 130, `${lang}.${k}: ${text}`);
  }

// ---------- a room saved by an older build still plays ----------
// The Lockmaker had one lock to a door, and the Clue Forge listed its spare clues.
{
  const old = createWorld(3, 1);
  for (const r of old.rooms) {
    for (const k of ["bolts", "drawn", "used", "slips", "tail"]) delete r[k];
    r.init.xs = [6, 9, 4];
  }
  old.rooms[0].solved = 1;
  const sim = new Simulation(rules, upgradeWorld(old));
  assert.equal(sim.world.rooms[0].solved, 1, "a finished room stays finished");
  solveIn(sim, 1);
  const forge = createWorld(4, 1);
  const r = forge.rooms[0];
  Object.assign(r, {
    x: 13,
    clue: { say: "clueDecreased", op: "-", n: 8, total: 5 },
    text: "x − 8",
    built: 1,
  });
  r.left = [X, b(8)];
  r.right = [w(5)];
  delete r.slips;
  delete r.tail;
  const g = new Simulation(rules, upgradeWorld(forge));
  assert.equal(roomShows(g.world.rooms[0]), "x − 8 = 5");
  g.apply({ type: "keypad", room: 0, value: 13 });
  assert.equal(g.world.rooms[0].solved, 1);
}
{
  const old = createWorld(2, 1);
  for (const r of old.rooms)
    for (const k of ["alone", "misses", "slips", "crate", "init", "bolts", "used"]) delete r[k];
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

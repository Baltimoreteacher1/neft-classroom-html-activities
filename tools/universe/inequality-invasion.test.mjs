// Inequality Invasion — every gate sorts every glimmer by the rule. Mathematics
// against first principles, every room recomputed by a second method, every
// accepted setting listed, every level played to its end through the rules, the
// fresh numbers of 500 seeds per level, and each lesson's common slip recognised.
import assert from "node:assert/strict";
import {
  AT,
  createWorld,
  LEVELS,
  migrateSave,
} from "../../math/games/universe/games/inequality-invasion/levels.js";
import {
  EDGE_LAST,
  exprAt,
  gatesPass,
  generate,
  linearText,
  MODELS,
  passesAll,
  SYMBOLS,
  sameOn,
  satisfies,
  slipOf,
  solveLinear,
  sortsRight,
  truth,
  valueAt,
  wantAt,
} from "../../math/games/universe/games/inequality-invasion/math.js";
import { rules } from "../../math/games/universe/games/inequality-invasion/rules.js";
import { STRINGS } from "../../math/games/universe/games/inequality-invasion/strings.js";
import { emptyGameSave } from "../../math/games/universe/runtime/save.js";
import { Simulation } from "../../math/games/universe/runtime/sim.js";
import { Timeline } from "../../math/games/universe/runtime/timeline.js";

// ---------- mathematics ----------
for (let k = -5; k <= 15; k++)
  for (let v = -10; v <= 20; v++) {
    assert.equal(satisfies({ sym: "<", k }, v), v < k);
    assert.equal(satisfies({ sym: "≤", k }, v), v <= k);
    assert.equal(satisfies({ sym: ">", k }, v), v > k);
    assert.equal(satisfies({ sym: "≥", k }, v), v >= k);
    assert.equal(satisfies({ sym: "=", k }, v), v === k);
  }
assert.ok(
  sameOn({ sym: "≤", k: 8 }, { sym: "<", k: 9 }, -50, 50),
  "on whole numbers, x ≤ 8 and x < 9 agree",
);
assert.equal(slipOf({ sym: "≤", k: 8 }, { sym: "<", k: 8 }), "inequality-boundary-inclusion");
assert.equal(slipOf({ sym: "≤", k: 8 }, { sym: "≥", k: 8 }), "inequality-direction-flipped");
assert.equal(slipOf({ sym: "≤", k: 8 }, { sym: "=", k: 8 }), undefined);
assert.equal(linearText({ a: 3, b: 2, sym: "≤", c: 20 }), "3x + 2 ≤ 20");
assert.equal(linearText({ a: 1, b: -4, sym: ">", c: 3 }), "x − 4 > 3");
assert.equal(linearText({ a: 2, b: 4, sym: "≤", c: 20, flip: 1 }), "20 ≥ 2x + 4");
assert.equal(
  exprAt(
    [
      { op: "×", n: 3 },
      { op: "+", n: 2 },
    ],
    2,
  ),
  "3x + 2",
);
assert.equal(
  exprAt(
    [
      { op: "×", n: 3 },
      { op: "+", n: 2 },
    ],
    1,
  ),
  "3x",
);
// A glimmer wears its substitution, never the result.
assert.equal(
  exprAt(
    [
      { op: "×", n: 3 },
      { op: "+", n: 2 },
    ],
    2,
    6.5,
  ),
  "3·6.5 + 2",
);

// ---------- a second, separate reading of a room ----------
const OPS = {
  "<": (a, b) => a < b,
  "≤": (a, b) => a <= b,
  ">": (a, b) => a > b,
  "≥": (a, b) => a >= b,
  "=": (a, b) => a === b,
};
/** Work in hundredths, so nothing here shares the game's own arithmetic. */
function belongs(r, v) {
  const n = Math.round(v * 100);
  if (r.keep) return r.keep.includes(v) ? true : r.leave.includes(v) ? false : null;
  if (r.p) {
    // Read the sign as printed.
    const [left, sym, right] = linearText(r.p).split(/ ([<≤>≥]) /);
    const side = (s) => {
      if (!s.includes("x")) return Number(s) * 100;
      const [, a, op, b] = s.match(/^(\d*)x(?: ([+−]) (\d+))?$/);
      return Number(a || 1) * n + (op ? (op === "+" ? 100 : -100) * Number(b) : 0);
    };
    return OPS[sym](side(left), side(right));
  }
  let y = n;
  for (const o of r.ops) y = o.op === "×" ? y * o.n : o.op === "+" ? y + 100 * o.n : y - 100 * o.n;
  const WORDS = {
    atMost: "≤",
    noMore: "≤",
    lessThan: "<",
    atLeast: "≥",
    noLess: "≥",
    moreThan: ">",
    exactly: "=",
  };
  return r.tests.every((t) => OPS[WORDS[t.say]](y + 100 * t.load, 100 * t.c));
}

const show = (r, set) => set.map((s) => `${exprAt(r.ops, s.post)} ${s.sym} ${s.k}`).join(" & ");
/** Every setting the consoles of a room can make. */
function settings(r) {
  const one = [];
  for (let post = 0; post < r.posts; post++)
    for (const sym of r.syms) for (let k = 0; k <= r.dial; k++) one.push({ sym, k, post });
  if (r.gates === 1) return one.map((s) => [s]);
  const near = one.filter((s) => s.k <= 26);
  return near.flatMap((a) => near.map((b) => [a, b]));
}
/** Every number a glimmer could carry in this room, not only the ones in its wave. */
function line(r) {
  const out = [];
  const floor = Math.max(0, ...r.ops.map((o) => (o.op === "−" ? o.n : 0)));
  for (let v = floor || (r.whole ? 1 : 0.05); v <= 32; v += r.whole ? 1 : 0.05)
    out.push(Math.round(v * 100) / 100);
  if (!r.whole) for (const v of r.wave) if (!out.includes(v)) out.push(v);
  return out;
}

/**
 * The wave accepts a setting exactly when the setting means what the garden says.
 * Returns the accepted settings.
 */
function check(id, r, full = true) {
  assert.equal(new Set(r.wave).size, r.wave.length, `${id}: no number twice in a wave`);
  assert.ok(r.wave.length >= 4 && r.wave.length <= 8, `${id}: ${r.wave.length} glimmers`);
  for (const v of r.wave) {
    assert.ok(v > 0 && v <= 40, `${id}: a glimmer carries ${v}`);
    assert.equal(truth(r, v), belongs(r, v), `${id}: does ${v} belong?`);
    assert.ok(valueAt(r.ops, v) >= 0, `${id}: nothing on the path makes ${v} negative`);
    if (r.whole) assert.ok(Number.isInteger(v), "lanterns are counted whole");
  }
  assert.ok(
    r.wave.some((v) => belongs(r, v) === true) && r.wave.some((v) => belongs(r, v) === false),
  );
  if (!r.keep)
    r.tests.forEach((_, i) => {
      for (let p = 0; p < r.posts; p++)
        assert.ok(Number.isInteger(wantAt(r, i, p).k), `${id}: whole boundary`);
      assert.ok(r.wave.includes(wantAt(r, i).k), `${id}: the wave carries the boundary`);
    });
  if (r.p) assert.deepEqual(wantAt(r, 0), solveLinear(r.p));
  if (!full) return [];
  const all = line(r);
  const want = all.map((v) => belongs(r, v));
  const ok = [];
  for (const set of settings(r)) {
    const sorts = sortsRight(r, set);
    // Two-gate rooms try half a million pairs: only the pairs that sort need the long check.
    if (r.gates > 1 && !sorts) continue;
    const means = all.every((v, i) => want[i] === null || gatesPass(r, set, v) === want[i]);
    assert.equal(sorts, means, `${id}: ${show(r, set)} sorts ${sorts}, means ${means}`);
    if (sorts) ok.push(set);
  }
  return ok;
}

// ---------- the authored levels: every accepted answer, listed ----------
const ACCEPTED = {
  "first-light": [["x ≤ 8"], ["x > 4"], ["x ≥ 10"]],
  "pollen-path": [
    ["x ≤ 12", "x + 3 ≤ 15"],
    ["x > 8", "x + 2 > 10"],
    ["x < 7", "x ≤ 6"],
  ],
  "the-edge": [["x ≥ 12"], ["x ≤ 7"], ["x < 9"]],
  "open-closed": [["x ≥ 6"], ["x < 9"], ["x > 3"]],
  "who-belongs": [
    ["x > 4", "x > 5", "x ≥ 5", "x ≥ 6"],
    ["x < 8", "x < 9", "x ≤ 7", "x ≤ 8"],
    ["x > 4"],
  ],
  "mirror-signs": [["x ≥ 6"], ["x < 9"], ["x ≤ 5"]],
  "deep-valley": [["x ≤ 6"], ["x > 7"], ["x < 7"]],
  "moving-gate": [["x ≤ 8", "2x ≤ 16"], ["x ≥ 6"], ["x < 7", "3x < 21"]],
  "which-way": [["x > 6"], ["x ≤ 8"], ["x > 4"]],
  "exact-or-limit": [["x = 9"], ["x ≤ 12"], ["x = 6"]],
  "twin-gates": [
    ["x ≤ 9 & x ≥ 5", "x ≥ 5 & x ≤ 9"],
    [
      "x < 8 & x > 2",
      "x < 8 & x ≥ 3",
      "x > 2 & x < 8",
      "x > 2 & x ≤ 7",
      "x ≤ 7 & x > 2",
      "x ≤ 7 & x ≥ 3",
      "x ≥ 3 & x < 8",
      "x ≥ 3 & x ≤ 7",
    ],
    null, // counted below: the two limits either way round, or x = 7 with any gate that lets 7 by
  ],
  "one-or-many": [["x ≤ 6"], ["x = 8"], ["x ≥ 11"]],
};
const old = ["first-light", "deep-valley", "twin-gates"];
assert.deepEqual(LEVELS.map((l) => l.id).sort(), Object.keys(ACCEPTED).sort());
for (const l of ["8-4", "8-5", "8-6", "8-7"]) {
  const mine = LEVELS.filter((x) => x.lesson === l);
  assert.equal(mine.length, 3, `${l} has three levels`);
  assert.ok(
    mine.some((L) => L.rooms.some((r) => check(L.id, r).length > 1)),
    `${l}: a room with more than one right setting`,
  );
}
for (const id of old)
  assert.ok(
    LEVELS.some((l) => l.id === id),
    `${id} keeps its name`,
  );
for (const L of LEVELS)
  L.rooms.forEach((r, i) => {
    const got = check(`${L.id} ${i + 1}`, r).map((s) => show(r, s));
    const listed = ACCEPTED[L.id][i];
    if (listed) assert.deepEqual(got.sort(), [...listed].sort(), `${L.id} ${i + 1}`);
    else {
      for (const s of ["x ≥ 7 & x ≤ 7", "x ≤ 7 & x ≥ 7", "x = 7 & x = 7", "x ≤ 20 & x = 7"])
        assert.ok(got.includes(s), `two limits that meet: ${s}`);
      assert.ok(got.every((s) => /= 7|≥ 7 & x ≤ 7|≤ 7 & x ≥ 7/.test(s)));
    }
  });
// 8-7 needs both models: some rooms only an equation fits, some only an inequality.
{
  const rooms = LEVELS.filter((l) => l.lesson === "8-7").flatMap((l) => l.rooms);
  const fits = rooms.filter((r) => r.gates === 1).map((r) => check("8-7", r)[0][0].sym);
  assert.ok(fits.filter((s) => s === "=").length >= 3 && fits.filter((s) => s !== "=").length >= 3);
}
// 8-4 never prints its boundary: the sign's numbers are the limit and what is there already.
for (const L of LEVELS.filter((l) => l.lesson === "8-4"))
  for (const r of L.rooms)
    for (let p = 0; p < r.posts; p++) {
      const { k } = wantAt(r, 0, p);
      const printed = [r.tests[0].c, r.tests[0].load, ...r.ops.map((o) => o.n)];
      assert.ok(!printed.includes(k), `${L.id}: ${k} has to be worked out`);
    }
// A post is never offered where the sign could be copied down unsolved.
for (const L of LEVELS)
  for (const r of L.rooms)
    for (let p = 0; p < r.posts; p++)
      if (r.kind !== "sort" && r.kind !== "sign")
        assert.notEqual(wantAt(r, 0, p).k, r.tests[0].c, `${L.id}: post ${p + 1}`);
// Catch levels: the glimmer on the boundary comes last.
for (const L of LEVELS.filter((l) => EDGE_LAST.includes(l.id)))
  for (const r of L.rooms) assert.equal(r.wave.at(-1), wantAt(r, 0).k, `${L.id}: edge last`);
// No wrong single rule sorts a wave right by luck: flipped and boundary slips both fail it.
for (const L of LEVELS)
  for (const r of L.rooms.filter((x) => !x.keep && !x.syms.includes("=")))
    for (let i = 0; i < r.gates; i++)
      for (const flip of [
        { "<": "≤", "≤": "<", ">": "≥", "≥": ">" },
        { "<": ">", "≤": "≥", ">": "<", "≥": "≤" },
      ]) {
        const set = r.tests.map((_, j) => ({ ...wantAt(r, j), post: 0 }));
        set[i].sym = flip[set[i].sym];
        assert.equal(sortsRight(r, set), false, `${L.id}: the wave catches ${show(r, set)}`);
      }

// ---------- fresh numbers: 500 seeds per level ----------
const shape = (r) =>
  [r.kind, r.gates, r.posts, r.face, r.syms.length, r.ops.length, r.whole ? 1 : 0].join();
for (const L of LEVELS) {
  const seen = new Set([
    JSON.stringify(L.rooms.map((r) => [r.p, r.keep, r.leave, r.tests, r.ops])),
  ]);
  for (let seed = 1; seed <= 500; seed++) {
    const rooms = generate(L.id, seed);
    assert.deepEqual(generate(L.id, seed), rooms, "pure");
    const key = JSON.stringify(rooms.map((r) => [r.p, r.keep, r.leave, r.tests, r.ops]));
    assert.ok(!seen.has(key), `${L.id} seed ${seed} repeats another level`);
    seen.add(key);
    const edges = new Set();
    rooms.forEach((r, i) => {
      const id = `${L.id} seed ${seed} room ${i + 1}`;
      assert.equal(shape(r), shape(L.rooms[i]), `${id}: the same kind of room`);
      // Two-gate rooms get the full sweep on a sample: half a million settings each.
      const sample = r.gates > 1 ? seed % 100 === 0 : seed % 5 === 0;
      const ok = check(id, r, sample);
      if (sample) assert.ok(ok.length >= 1, `${id}: solvable`);
      if (r.keep) {
        const right = Math.min(...r.keep) > Math.max(...r.leave);
        const k = right ? Math.max(...r.leave) : Math.min(...r.leave);
        assert.ok(sortsRight(r, [{ sym: right ? ">" : "<", k, post: 0 }]), `${id}: solvable`);
        return;
      }
      const want = r.tests.map((_, j) => ({ ...wantAt(r, j), post: 0 }));
      assert.ok(sortsRight(r, want), `${id}: solvable`);
      for (const w of want) assert.ok(w.k >= 1 && w.k <= 20 && w.k <= r.dial, `${id}: k = ${w.k}`);
      for (const t of r.tests) assert.ok(t.c >= 1 && t.c <= 60, `${id}: limit ${t.c}`);
      for (const o of r.ops) assert.ok(o.op !== "×" || (o.n >= 2 && o.n <= 6), `${id}: ×${o.n}`);
      if (L.lesson === "8-4" && r.posts > 1) {
        const late = [{ ...wantAt(r, 0, 1), post: 1 }];
        assert.ok(sortsRight(r, late), `${id}: both posts work`);
      }
      if (r.gates === 1) {
        assert.ok(!edges.has(want[0].k), `${id}: a boundary used twice in one level`);
        edges.add(want[0].k);
      }
    });
  }
}

// ---------- play through the rules ----------
function play(index, run = 0) {
  const sim = new Simulation(rules, createWorld(index, 5, run));
  const tl = new Timeline(sim);
  const log = [];
  const act = (a) => {
    tl.mark("x", { en: a.type, es: a.type }, a);
    sim.drain(log);
  };
  const release = (room) => {
    act({ type: "release", room });
    for (let i = 0; i < 3000 && sim.world.rooms[room].run; i++) {
      tl.step(0);
      sim.drain(log);
    }
    return log.filter((e) => e.type === "outcome").at(-1);
  };
  const set = (room, gate, sym, k, post = 0) => act({ type: "rule", room, gate, sym, k, post });
  const walk = () => {
    for (let i = 0; i < 4000 && !sim.world.done; i++) {
      tl.step(2);
      sim.drain(log);
    }
  };
  return { sim, tl, log, release, set, walk, w: () => sim.world };
}
const levelAt = (id) => LEVELS.findIndex((l) => l.id === id);
const stateOf = (r, v) => r.last.find((g) => g.v === v).state;

{
  const g = play(levelAt("first-light"));
  // Nothing happens until every gate has a rule, and the dial takes only what it can show.
  g.release(0);
  assert.equal(g.w().rooms[0].runs, 0, "no rule, no wave");
  g.set(0, 0, "=", 8);
  g.set(0, 0, "<", 61);
  assert.equal(g.w().rooms[0].rules[0], null, "the console cannot make these");
  g.set(0, 0, "<", 8);
  let o = g.release(0);
  assert.deepEqual(
    [o.ok, o.misconception, o.detail.wrong],
    [false, "inequality-boundary-inclusion", [8]],
    "the 8-glimmer shows the boundary",
  );
  assert.ok(g.log.some((e) => e.type === "divert" && e.v === 8));
  // The one turned away by mistake goes back and the bridge holds it.
  assert.ok(
    g.log.some((e) => e.type === "proved" && e.v === 8),
    "8 crosses to show it could",
  );
  // Hints climb: a method first, then one glimmer to check, never the whole list.
  assert.deepEqual([o.key, o.vars.rules], ["missStory", "x < 8"]);
  g.set(0, 0, "<", 9);
  o = g.release(0);
  assert.deepEqual([o.ok, o.detail.wrong], [false, [8.5]], "x < 9 is not 'at most 8': 8.5 gets by");
  assert.ok(
    g.log.some((e) => e.type === "giveWay" && e.v === 8.5),
    "and the bridge gives way under it",
  );
  assert.equal(stateOf(g.w().rooms[0], 8.5), "side", "it floats off, unharmed");
  assert.deepEqual([o.key, o.vars.v], ["stepStory", 8.5]);
  // Copying a number from the sign is not enough.
  for (const k of [20, 12]) {
    g.set(0, 0, "≤", k);
    assert.equal(g.release(0).ok, false, `x ≤ ${k} copies the sign`);
  }
  g.set(0, 0, "≤", 8);
  assert.equal(g.release(0).ok, true);
  g.set(1, 0, "≥", 5);
  assert.equal(g.release(1).ok, false, "x ≥ 5 is not 'more than 4'");
  g.set(1, 0, "<", 4);
  o = g.release(1);
  assert.deepEqual([o.ok, o.misconception], [false, "inequality-direction-flipped"]);
  g.set(1, 0, ">", 4);
  assert.equal(g.release(1).ok, true);
  g.set(2, 0, ">", 9);
  assert.equal(g.release(2).ok, false, "x > 9 is not 'at least 10'");
  g.set(2, 0, "≥", 10);
  assert.equal(g.release(2).ok, true);
}
{
  const g = play(levelAt("deep-valley"));
  g.set(0, 0, "≤", 20);
  let o = g.release(0);
  assert.deepEqual(
    [o.ok, o.key],
    [false, "missSolve"],
    "the unsolved boundary lets too many through",
  );
  g.set(0, 0, "<", 7);
  o = g.release(0);
  assert.equal(o.ok, false, "x < 7 is not the solution of 3x + 2 ≤ 20");
  assert.deepEqual([o.key, o.vars.op], ["stepSolve", "+ 2"], "one step: undo the last thing");
  g.set(0, 0, "≤", 6);
  assert.equal(g.release(0).ok, true);
  g.set(1, 0, ">", 7);
  assert.equal(g.release(1).ok, true);
  g.set(2, 0, "<", 7);
  assert.equal(g.release(2).ok, true);
}
{
  const g = play(levelAt("twin-gates"));
  g.set(0, 0, "≥", 5);
  g.release(0);
  assert.equal(g.w().rooms[0].runs, 0, "both gates need a rule");
  g.set(0, 1, "≤", 20);
  assert.equal(g.release(0).ok, false, "one limit is not enough for two machines");
  g.set(0, 1, "≤", 9);
  assert.equal(g.release(0).ok, true);
  assert.ok(g.log.filter((e) => e.type === "outcome").every((e) => !/ and /.test(e.vars.rules)));
  g.set(1, 0, "≥", 3);
  g.set(1, 1, "≤", 7);
  assert.equal(g.release(1).ok, true);
  g.set(2, 0, "=", 7);
  g.set(2, 1, "≤", 7);
  assert.deepEqual(
    [g.release(2).ok, g.log.filter((e) => e.type === "outcome").at(-1).key],
    [true, "sortedMeetEq"],
  );
  const r = g.tl.replay(g.tl.head);
  while (r.pump());
  assert.ok(r.verify());
  r.end();
}
{
  // The twist: the same garden from either post, and the world is not the same.
  const seen = {};
  for (const [post, k] of [
    [0, 8],
    [1, 16],
  ]) {
    const g = play(levelAt("moving-gate"));
    g.set(0, 0, "≤", post ? 8 : 16, post);
    assert.equal(g.release(0).ok, false, "the number belongs to the post");
    g.set(0, 0, "≤", k, post);
    const o = g.release(0);
    seen[post] = [
      o.ok,
      o.key,
      g
        .w()
        .rooms[0].last.map((x) => x.ops)
        .join(""),
    ];
    // The second dial is too short for 5x: that post cannot say it.
    g.set(1, 0, "≥", 30, 1);
    assert.equal(g.w().rooms[1].rules[0], null, "the dial stops at 20");
  }
  assert.deepEqual([seen[0][0], seen[1][0]], [true, true]);
  assert.notEqual(seen[0][1], seen[1][1], "each route is named for what it did");
  assert.notEqual(seen[0][2], seen[1][2], "turned away before the pool, or after it");
}
{
  // Who belongs: two right graphs, two different gardens.
  const crowd = (sym, k) => {
    const g = play(levelAt("who-belongs"));
    g.set(0, 0, sym, k);
    assert.equal(g.release(0).ok, true);
    return g.w().rooms[0].last.filter((x) => x.state === "garden").length;
  };
  assert.ok(crowd(">", 4) > crowd("≥", 6));
}
// Each lesson's common mistake: tempting, seen to fail, named, and recoverable.
for (const [id, wrong, tag, event, v] of [
  ["the-edge", { sym: ">", k: 12 }, "inequality-boundary-inclusion", "proved", 12],
  ["mirror-signs", { sym: "≤", k: 6 }, "inequality-graph-direction", "giveWay", 5],
  ["mirror-signs", { sym: ">", k: 6 }, "inequality-boundary-inclusion", "proved", 6],
  ["which-way", { sym: "<", k: 6 }, "inequality-graph-direction", "giveWay", 5],
  ["one-or-many", { sym: "=", k: 6 }, undefined, "proved", 5],
]) {
  const g = play(levelAt(id));
  g.set(0, 0, wrong.sym, wrong.k);
  const o = g.release(0);
  assert.deepEqual([o.ok, o.misconception], [false, tag], id);
  assert.ok(
    g.log.some((e) => e.type === event && e.v === v),
    `${id}: ${v} ${event}`,
  );
  const w = wantAt(LEVELS[levelAt(id)].rooms[0], 0);
  g.set(0, 0, w.sym, w.k);
  assert.equal(g.release(0).ok, true, `${id}: put right`);
}
// A shared total is one number: a range lets in glimmers the scale tips under.
{
  const g = play(levelAt("one-or-many"));
  g.set(0, 0, "≤", 6);
  g.release(0);
  g.set(1, 0, "≥", 8);
  const o = g.release(1);
  assert.equal(o.ok, false);
  assert.ok(g.log.some((e) => e.type === "giveWay" && e.v === 9));
  g.set(1, 0, "=", 8);
  assert.equal(g.release(1).ok, true);
}

// The bot plays every level to the exit, authored and fresh, missing once in every room first.
for (let i = 0; i < LEVELS.length; i++)
  for (const run of [0, 1, 2, 77]) {
    const g = play(i, run);
    g.w().rooms.forEach((r, n) => {
      const bad = settings(r).find((s) => !sortsRight(r, s));
      bad.forEach((s, j) => g.set(n, j, s.sym, s.k, s.post));
      assert.equal(g.release(n).ok, false, "a wrong setting fails");
      assert.ok(!g.w().rooms[n].done && !g.w().rooms[n].run, "and can be tried again");
      const good = r.keep
        ? settings(r).find((s) => sortsRight(r, s))
        : r.tests.map((_, j) => ({ ...wantAt(r, j), post: 0 }));
      good.forEach((s, j) => g.set(n, j, s.sym, s.k, s.post));
      assert.equal(g.release(n).ok, true, `${LEVELS[i].id} run ${run} room ${n + 1}`);
    });
    g.walk();
    assert.ok(
      g.log.some((e) => e.type === "complete"),
      `${LEVELS[i].id} run ${run} reaches the exit`,
    );
    assert.equal(
      g.log.filter((e) => e.type === "checkpoint").length,
      2,
      "each new garden is a checkpoint",
    );
  }

// ---------- saves ----------
{
  // A save from before the levels were grouped by lesson: finished levels stay, the place moves.
  const was = {
    ...emptyGameSave("inequality-invasion"),
    level: 1,
    unlocked: 2,
    completed: ["first-light", "deep-valley"],
    checkpoint: { level: 2, id: "cp1", snapshot: "{}" },
  };
  const now = migrateSave(structuredClone(was));
  assert.deepEqual(
    [LEVELS[now.level].id, LEVELS[now.unlocked].id, now.completed, now.checkpoint],
    ["deep-valley", "twin-gates", was.completed, null],
  );
  now.level = 4;
  now.checkpoint = { level: 4, id: "cp0", snapshot: "{}" };
  assert.deepEqual(migrateSave(structuredClone(now)), now, "moved once, then left alone");
  assert.equal(migrateSave(emptyGameSave("inequality-invasion")).level, 0);
}

// ---------- words ----------
for (const s of [STRINGS.en, STRINGS.es]) {
  assert.ok(!/\{wrong\}/.test(Object.values(s).join()), "no miss lists every wrong glimmer");
  for (const L of LEVELS) assert.ok(s[`hello:${L.id}`], `${L.id} has an opening line`);
}
assert.deepEqual(Object.keys(STRINGS.en).sort(), Object.keys(STRINGS.es).sort());
for (const k of Object.keys(STRINGS.en)) {
  const vars = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
  assert.equal(vars(STRINGS.en[k]), vars(STRINGS.es[k]), `${k}: the same blanks in both languages`);
}
assert.ok(AT.posts[1] < AT.two[0] && passesAll([], 1) && MODELS.length === SYMBOLS.length + 1);

console.log(
  "PASS inequality invasion: 12 levels, every accepted answer listed, 500 fresh sets per level, all played to the exit, slips recognised",
);

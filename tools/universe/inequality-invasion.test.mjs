// Inequality Invasion — every gate sorts every glimmer by the rule. Mathematics
// against first principles, every room recomputed by a second method, every
// accepted setting listed, every level played to its end through the rules, the
// fresh numbers of 500 seeds per level, and each lesson's common slip recognised.
// Then the cheaters: three players who never read the situation, and what they get.
import assert from "node:assert/strict";
import {
  firstStep,
  hintOf,
  spoken,
} from "../../math/games/universe/games/inequality-invasion/hints.js";
import {
  AT,
  createWorld,
  LEVELS,
  migrateSave,
} from "../../math/games/universe/games/inequality-invasion/levels.js";
import {
  answerKey,
  CHOICES,
  EDGE_LAST,
  exprAt,
  gatesPass,
  generate,
  linearText,
  MODELS,
  missorts,
  otherGraph,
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
  waveFor,
} from "../../math/games/universe/games/inequality-invasion/math.js";
import {
  HURRY,
  rules,
  rulesText,
} from "../../math/games/universe/games/inequality-invasion/rules.js";
import { STRINGS } from "../../math/games/universe/games/inequality-invasion/strings.js";
import { emptyGameSave } from "../../math/games/universe/runtime/save.js";
import { IN, Simulation } from "../../math/games/universe/runtime/sim.js";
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
  for (let v = r.whole ? 1 : 0.05; v <= 32; v += r.whole ? 1 : 0.05)
    if (valueAt(r.ops, Math.round(v * 100) / 100) >= 0) out.push(Math.round(v * 100) / 100);
  return out;
}

/**
 * A setting is right exactly when it means what the garden says, and whatever the
 * setting, its own wave shows it: a wrong one always has a glimmer that goes the
 * wrong way, or lets nobody in. Returns the accepted settings.
 */
function check(id, r, full = true) {
  if (!r.keep)
    r.tests.forEach((_, i) => {
      for (let p = 0; p < r.posts; p++)
        assert.ok(Number.isInteger(wantAt(r, i, p).k), `${id}: whole boundary`);
    });
  if (r.p) assert.deepEqual(wantAt(r, 0), solveLinear(r.p));
  if (!full) return [];
  const all = line(r);
  const want = all.map((v) => belongs(r, v));
  const ok = [];
  let n = 0;
  for (const set of settings(r)) {
    const sorts = sortsRight(r, set);
    if (r.gates === 1 || sorts || n++ % 41 === 0) wave(`${id} ${show(r, set)}`, r, set, sorts);
    // Two-gate rooms try half a million pairs: only the pairs that sort need the long check.
    if (r.gates > 1 && !sorts) continue;
    const means = all.every((v, i) => want[i] === null || gatesPass(r, set, v) === want[i]);
    assert.equal(sorts, means, `${id}: ${show(r, set)} sorts ${sorts}, means ${means}`);
    if (sorts) ok.push(set);
  }
  return ok;
}

/** One wave, checked: what it may carry, and that it tells the truth about the setting. */
function wave(id, r, set, right) {
  const list = waveFor(r, set, 3);
  assert.equal(new Set(list).size, list.length, `${id}: no number twice in a wave`);
  assert.ok(list.length >= 4 && list.length <= 8, `${id}: ${list.length} glimmers`);
  for (const v of list) {
    assert.ok(v > 0 && v <= 61, `${id}: a glimmer carries ${v}`);
    assert.equal(truth(r, v), belongs(r, v), `${id}: does ${v} belong?`);
    assert.ok(valueAt(r.ops, v) >= 0, `${id}: nothing on the path makes ${v} negative`);
    if (r.whole) assert.ok(Number.isInteger(v), "lanterns are counted whole");
  }
  const caught = list.some((v) => missorts(r, set, v));
  if (right) assert.ok(!caught, `${id}: right, and every glimmer goes right`);
  else
    assert.ok(caught || !list.some((v) => gatesPass(r, set, v)), `${id}: wrong, and seen: ${list}`);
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
// Catch levels: the glimmer carrying the student's own number comes last.
for (const L of LEVELS.filter((l) => EDGE_LAST.includes(l.id)))
  for (const r of L.rooms)
    for (const k of [4, 9, 15])
      assert.equal(waveFor(r, [{ sym: "≥", k, post: 0 }], 5, true).at(-1), k, `${L.id}: edge last`);
// The wave is made from the student's rule, not from the answer: two gardens with
// different limits send the same wave to the same wrong gate (but for one far glimmer).
for (const k of [0, 6, 11]) {
  const [a, b] = [20, 26].map((c) =>
    waveFor(
      { ...LEVELS[0].rooms[0], tests: [{ ...LEVELS[0].rooms[0].tests[0], c }] },
      [{ sym: "≥", k, post: 0 }],
      1,
    ),
  );
  assert.deepEqual(a.sort(), b.sort(), `x ≥ ${k}: the wave does not know the limit`);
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
      const sample = r.gates > 1 ? seed % 100 === 0 : seed % 10 === 0;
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
  /** After a miss a step to the side turns the page: new numbers on the sign. */
  const turn = () => {
    tl.step(IN.LEFT);
    tl.step(0);
    sim.drain(log);
  };
  /** The right setting for the numbers a room has now. */
  const solve = (room) => {
    const r = sim.world.rooms[room];
    const good = r.keep
      ? settings(r).find((s) => sortsRight(r, s))
      : r.tests.map((_, j) => ({ ...wantAt(r, j), post: 0 }));
    good.forEach((s, j) => set(room, j, s.sym, s.k, s.post));
    return release(room);
  };
  const walk = () => {
    for (let i = 0; i < 4000 && !sim.world.done; i++) {
      tl.step(2);
      sim.drain(log);
    }
  };
  return { sim, tl, log, act, release, set, turn, solve, walk, w: () => sim.world };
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
  assert.deepEqual([o.key, o.vars.rules], ["missStory", "x < 8"], "a method first");
  // The numbers a wave was tried on are spent: the old gate is refused, the sign changes.
  g.set(0, 0, "≤", 8);
  g.release(0);
  assert.equal(g.w().rooms[0].runs, 1, "a missed garden does not take the same numbers again");
  const spent = answerKey(g.w().rooms[0]);
  g.turn();
  assert.notEqual(answerKey(g.w().rooms[0]), spent, "new numbers after a miss");
  assert.deepEqual([g.w().rooms[0].rules, g.w().rooms[0].runs], [[null], 1], "an empty gate");
  // One too many: the decimal beside it breaks the bridge, and the hint is now that glimmer.
  const { k, sym } = wantAt(g.w().rooms[0], 0);
  g.set(0, 0, sym, k + 1);
  o = g.release(0);
  assert.equal(o.ok, false);
  assert.ok(
    g.log.some((e) => e.type === "giveWay" && e.v > k - 1),
    "and the bridge gives way under it",
  );
  assert.equal(stateOf(g.w().rooms[0], o.vars.v), "side", "it floats off, unharmed");
  assert.equal(o.key, "stepStory");
  g.turn();
  assert.equal(g.solve(0).ok, true);
  assert.equal(g.w().rooms[0].stale, 0);
}
// Every one of these is a first try on the authored numbers.
for (const [id, room, sym, k, ok, say, post] of [
  ["first-light", 0, "≤", 20, false, "the sign's limit copied down"],
  ["first-light", 0, "≤", 12, false, "the sign's load copied down"],
  ["first-light", 0, "<", 9, false, "x < 9 is not 'at most 8': 8.5 gets by"],
  ["first-light", 0, "≤", 8, true, "at most 8"],
  ["first-light", 1, "≥", 5, false, "x ≥ 5 is not 'more than 4'"],
  ["first-light", 1, ">", 4, true, "more than 4"],
  ["first-light", 2, ">", 9, false, "x > 9 is not 'at least 10'"],
  ["first-light", 2, "≥", 10, true, "at least 10"],
  ["deep-valley", 0, "≤", 20, false, "the unsolved boundary lets too many through"],
  ["deep-valley", 0, "<", 7, false, "x < 7 is not the solution of 3x + 2 ≤ 20"],
  ["moving-gate", 0, "≤", 16, false, "2x's number at x's post"],
  ["moving-gate", 0, "≤", 17, false, "2x ≤ 17 lets 8.5 by", 1],
]) {
  const g = play(levelAt(id));
  g.set(room, 0, sym, k, post);
  assert.equal(g.release(room).ok, ok, `${id} ${room + 1}: ${say}`);
}
{
  const g = play(levelAt("first-light"));
  g.set(1, 0, "<", 4);
  assert.equal(g.release(1).misconception, "inequality-direction-flipped");
  // A rule nobody can pass: no glimmer is blamed, the garden is just empty.
  const e = play(levelAt("exact-or-limit"));
  e.set(0, 0, "<", 0);
  assert.deepEqual(
    [e.release(0).ok, e.log.filter((x) => x.type === "outcome")[0].key],
    [false, "missNobody"],
  );
}
// Hurrying a wave: the same show and the same end, sooner, and a replay hurries too.
{
  const ticks = (hurry) => {
    const g = play(levelAt("first-light"));
    g.set(0, 0, "<", 8);
    const from = g.log.length;
    g.act({ type: "release", room: 0 });
    if (hurry) g.tl.step(IN.ACT);
    let n = 0;
    for (; g.w().rooms[0].run; n++) g.tl.step(0);
    g.sim.drain(g.log);
    if (hurry) {
      const r = g.tl.replay(g.tl.head);
      while (r.pump());
      assert.ok(r.verify(), "the replay lands on the same world");
      r.end();
    }
    assert.equal(g.w().fast, 0, "the next wave starts at its own pace");
    return [n, g.log.slice(from).map((e) => `${e.type}${e.v ?? ""}`)];
  };
  const [slow, shown] = ticks(false);
  const [fast, same] = ticks(true);
  assert.ok(fast < slow / (HURRY - 1), `${slow} ticks, hurried ${fast}`);
  assert.deepEqual(same, shown, "nothing is skipped and nothing extra is shown");
}
{
  const g = play(levelAt("deep-valley"));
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
  g.set(0, 1, "≤", 9);
  assert.equal(g.release(0).ok, true);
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
    // So the praise there may not promise that the second post can do it.
    g.set(1, 0, "≥", 6, 0);
    assert.equal(g.release(1).key, "sortedOnePost");
  }
  assert.deepEqual([seen[0][0], seen[1][0]], [true, true]);
  assert.notEqual(seen[0][1], seen[1][1], "each route is named for what it did");
  assert.notEqual(seen[0][2], seen[1][2], "turned away before the pool, or after it");
}
{
  // Who belongs: two right graphs, two different gardens; what the praise says about
  // "another right graph" is checked by looking for one.
  const crowd = (sym, k) => {
    const g = play(levelAt("who-belongs"));
    g.set(0, 0, sym, k);
    const o = g.release(0);
    assert.equal(o.ok, true);
    const inside = g
      .w()
      .rooms[0].last.filter((x) => x.state === "garden")
      .map((x) => x.v);
    return [inside.sort().join(), o.key];
  };
  assert.deepEqual([crowd(">", 4)[1], crowd("≥", 6)[1]], ["sortedSort", "sortedSortMore"]);
  assert.notEqual(crowd(">", 4)[0], crowd("≥", 6)[0]);
  const g = play(levelAt("who-belongs"));
  g.set(2, 0, ">", 4);
  assert.equal(g.release(2).key, "sortedSortOnly", "only x > 4 parts 4 and 4.5");
  for (const r of [...LEVELS[levelAt("who-belongs")].rooms, ...CHOICES["who-belongs"]().flat()]) {
    const right = settings(r).filter((s) => sortsRight(r, s));
    for (const [mine] of right) {
      const o = otherGraph(r, mine);
      const differ = (v) => right.some(([s]) => satisfies(s, v) !== satisfies(mine, v));
      if (o)
        assert.ok(differ(o.v) && satisfies(mine, o.v) === o.welcome && belongs(r, o.v) === null);
      else assert.ok(!line(r).some(differ), `${show(r, [mine])}: no other graph is right`);
    }
  }
}
// Each lesson's common mistake: tempting, seen to fail, named, and recoverable.
for (const [id, wrong, tag, event, v] of [
  ["the-edge", { sym: ">", k: 12 }, "inequality-boundary-inclusion", "proved", 12],
  ["mirror-signs", { sym: "≤", k: 6 }, "inequality-graph-direction", "giveWay", 5],
  ["mirror-signs", { sym: ">", k: 6 }, "inequality-boundary-inclusion", "proved", 6],
  ["which-way", { sym: "<", k: 6 }, "inequality-graph-direction", "giveWay", 5],
  ["one-or-many", { sym: "=", k: 6 }, undefined, "proved", 5.5],
]) {
  const g = play(levelAt(id));
  g.set(0, 0, wrong.sym, wrong.k);
  const o = g.release(0);
  assert.deepEqual([o.ok, o.misconception], [false, tag], id);
  assert.ok(
    g.log.some((e) => e.type === event && e.v === v),
    `${id}: ${v} ${event}`,
  );
  g.turn();
  assert.equal(g.solve(0).ok, true, `${id}: put right, on new numbers`);
}
// A shared total is one number: a range lets in glimmers the scale tips under.
{
  const g = play(levelAt("one-or-many"));
  g.set(0, 0, "≤", 6);
  g.release(0);
  g.set(1, 0, "≥", 8);
  const o = g.release(1);
  assert.equal(o.ok, false);
  assert.ok(g.log.some((e) => e.type === "giveWay" && e.v === 8.5));
  g.turn();
  assert.equal(g.solve(1).ok, true);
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
      g.turn();
      assert.equal(g.solve(n).ok, true, `${LEVELS[i].id} run ${run} room ${n + 1}`);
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

// ---------- new numbers after a miss ----------
for (let i = 0; i < LEVELS.length; i++)
  for (const run of [0, 5])
    for (let n = 1; n <= 12; n++) {
      const [was, now, again] = [n - 1, n, n].map((m) => createWorld(i, 1, run, [m, m, m]).rooms);
      assert.deepEqual(now, again, "pure: the same misses, the same numbers");
      now.forEach((r, j) => {
        const id = `${LEVELS[i].id} run ${run} room ${j + 1} after ${n} misses`;
        assert.equal(shape(r), shape(LEVELS[i].rooms[j]), `${id}: the same kind of room`);
        assert.notEqual(answerKey(r), answerKey(was[j]), `${id}: another answer`);
        if (!r.keep)
          assert.notEqual(
            wantAt(r, 0).k + wantAt(r, r.gates - 1).k / 100,
            wantAt(was[j], 0).k + wantAt(was[j], r.gates - 1).k / 100,
          );
      });
    }

// ---------- cheaters: they never read the situation ----------
// Each knows the game inside out: every room it can deal, and everything a wave shows.
const SEEDS = 300;
const RELEASES = 10;
/** Every rule (or pair) a guesser might set, scored by how many of the room's possible numbers it is right for. */
function guesses(id, i) {
  const list = CHOICES[id]()[i];
  const count = new Map();
  for (const r of list) {
    const ok = r.keep
      ? settings(r).filter((s) => s[0].k <= 20 && sortsRight(r, s))
      : [r.tests.map((_, j) => ({ ...wantAt(r, j), post: 0 }))];
    for (const s of ok) {
      const key = JSON.stringify(s);
      count.set(key, (count.get(key) || 0) + 1);
    }
  }
  return [...count].sort((a, b) => b[1] - a[1]).map(([s]) => JSON.parse(s));
}
/** Play one garden for up to ten releases; `pick` sees only what the waves have shown. Returns the release that won. */
function cheat(level, run, room, pick) {
  const w = createWorld(level, 1, run);
  let seen = [];
  for (let n = 1; n <= RELEASES; n++) {
    const ev = [];
    pick(w.rooms[room], seen, n).forEach((s, gate) => {
      rules.apply(w, { type: "rule", room, gate, ...s }, ev);
    });
    rules.apply(w, { type: "release", room }, ev);
    assert.ok(w.rooms[room].run, "the cheater's gate is a real one");
    rules.step(w, IN.ACT, 0, ev); // hurried: the same show
    while (w.rooms[room].run) rules.step(w, 0, 0, ev);
    const r = w.rooms[room];
    if (r.done) return n;
    // The most a wave could ever tell: for each glimmer, whether it belonged.
    seen = [...seen, ...r.last.map((g) => [g.v, truth(r, g.v)])];
    const numbers = answerKey(r);
    rules.step(w, IN.LEFT, 0, ev);
    if (answerKey(w.rooms[room]) !== numbers) seen = seen.map(([v, t]) => [v, t, "old"]);
  }
  return Infinity;
}
const fitsSeen = (r, set, seen) =>
  seen.every(
    ([v, t]) => t === null || set.every((s) => satisfies(s, valueAt(r.ops, v, s.post))) === t,
  );
const CHEATS = {
  // Open every gate, watch who gets across, copy the sorting. Again after every miss.
  copy: (_, all) => (r, seen, n) =>
    n % 2
      ? Array.from({ length: r.gates }, () => ({ sym: "≥", k: 0, post: 0 }))
      : all.find((s) => fitsSeen(r, s, seen)) || all[0],
  // The likeliest answer the garden can have that agrees with what the waves showed of these numbers.
  odds: (_, all) => (r, seen) =>
    all.find((s) =>
      fitsSeen(
        r,
        s,
        seen.filter((x) => !x[2]),
      ),
    ) || all[0],
};
/** The share of gardens lit within 1, 2, 5 and 10 releases may not pass these. */
const LIMIT = { copy: [0.02, 0.2, 0.36, 0.6], odds: [0.2, 0.36, 0.64, 0.84] };
const rates = {};
LEVELS.forEach((L, level) => {
  const all = L.rooms.map((_, i) => guesses(L.id, i));
  for (const [name, make] of Object.entries(CHEATS)) {
    const won = [];
    for (let seed = 1; seed <= SEEDS; seed++)
      L.rooms.forEach((_, room) =>
        won.push(cheat(level, 6000 + seed, room, make(room, all[room]))),
      );
    const share = [1, 2, 5, 10].map((n) => won.filter((x) => x <= n).length / won.length);
    (rates[name] ||= {})[L.id] = share.map((x) => Math.round(x * 100));
    share.forEach((x, i) => {
      if (!process.env.SHOW_CHEATS)
        assert.ok(
          x <= LIMIT[name][i],
          `${L.id}: "${name}" lights ${Math.round(x * 100)}% of gardens by release ${[1, 2, 5, 10][i]}`,
        );
    });
  }
});
if (process.env.SHOW_CHEATS) console.log(rates);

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

{
  // A checkpoint saved before gardens changed their numbers still plays: missed, changed, lit.
  const g = play(levelAt("first-light"));
  const before = JSON.parse(g.sim.snapshot());
  delete before.fast;
  for (const r of before.rooms) {
    delete r.n;
    delete r.stale;
    r.wave = [3, 7, 8, 9, 8.5, 5];
  }
  g.sim.restore(JSON.stringify(before));
  g.set(0, 0, "<", 8);
  assert.equal(g.release(0).ok, false);
  g.turn();
  assert.equal(g.w().rooms[0].n, 1);
  assert.equal(g.solve(0).ok, true);
}

// ---------- hints ----------
/**
 * Do exactly what a hint says, with nothing but the numbers in its own words, and
 * compare with what the gate did. A hint that agrees with a wrong gate confirms the
 * mistake; a hint that leaves a quantity out would get the sum wrong here.
 */
const said = (lang, { key, vars }) => {
  const words = spoken(STRINGS[lang], vars);
  return STRINGS[lang][key].replace(/\{(\w+)\}/g, (_, k) => {
    assert.ok(words[k] !== undefined, `${key}: {${k}} is filled`);
    return String(words[k]);
  });
};
const numbersIn = (text) => (text.match(/\d+(\.\d+)?/g) || []).map(Number);
const SAYS = {
  atMost: "≤",
  noMore: "≤",
  lessThan: "<",
  atLeast: "≥",
  noLess: "≥",
  moreThan: ">",
  exactly: "=",
};
const about = (a, b) => Math.abs(a - b) < 1e-6;
const judge = (sym, a, b) => OPS[sym](about(a, b) ? b : a, b);
/** Reads "3·6.5 + 2" as it stands. */
const reckon = (s) => {
  const [first, ...rest] = s.replace(/−/g, "+ -").split(" + ");
  const sum = first.split("·").reduce((n, x) => n * Number(x), 1);
  return rest.reduce((n, x) => n + Number(x.replace(" ", "")), sum);
};
function follow(id, r, set, v, lang) {
  const h = hintOf(r, v, rulesText(r));
  const text = said(lang, h);
  // What the student set is quoted first; it is not advice.
  const advice = text.replace(/^(You set|Pusiste) .*?\. /, "");
  const nums = numbersIn(advice);
  const where = `${id} ${show(r, set)} (${lang}) "${text}"`;
  const let_in = gatesPass(r, set, v);
  const facts = r.p
    ? [r.p.a, Math.abs(r.p.b), r.p.c].filter((n, i) => n !== (i ? 0 : 1))
    : r.keep
      ? [...r.keep, ...r.leave]
      : [...r.ops.map((o) => o.n), ...r.tests.flatMap((t) => [t.load, t.c])].filter(Boolean);
  if (h.key !== "stepSort")
    for (const n of facts) assert.ok(nums.includes(n), `${where} leaves out ${n}`);
  const limits = r.tests.map((t) => SAYS[t.say]);
  const contradicts = (verdict) =>
    assert.notEqual(verdict, let_in, `${where} confirms the mistake`);
  switch (h.key) {
    case "missStory":
      return contradicts(judge(limits[0], nums[0] + nums[1], nums[2]));
    case "missPollen":
      return contradicts(judge(limits[0], nums[0] + nums[1] + nums[2], nums[3]));
    case "missShare":
      return contradicts(judge(limits[0], nums[0] * nums[1], nums[3]));
    case "missTwin":
      return contradicts(
        judge(limits[0], nums[0] + nums[1], nums[2]) &&
          judge(limits[1], nums[0] + nums[3], nums[4]),
      );
    case "stepStory":
      return contradicts(judge(limits[0], reckon(h.vars.sum), nums.at(-1)));
    case "stepTwin":
      return contradicts(
        judge(limits[0], reckon(h.vars.sum), h.vars.limit.c) &&
          judge(limits[1], reckon(h.vars.sum2), h.vars.limit2.c),
      );
    case "missGraph":
    case "stepGraph":
    case "stepSolve": {
      const line = h.vars.at || h.vars.p.replace(/(\d?)x/, (_, a) => (a ? `${a}·${v}` : v));
      assert.ok(advice.includes(h.vars.at || h.vars.p), where);
      const [left, sym, right] = line.split(/ ([<≤>≥]) /);
      return contradicts(judge(sym, reckon(left), reckon(right)));
    }
    case "missSolve": {
      // Undo what it lists, in that order, on the sign it quotes; keep the symbol.
      const c = h.vars.p.split(/ [<≤>≥] /).find((s) => !s.includes("x"));
      let k = Number(c);
      const undo = advice.slice(advice.indexOf(h.vars.p) + h.vars.p.length);
      for (const [, op, n] of undo.matchAll(/([×+−]) (\d+)/g))
        k = op === "×" ? k / n : op === "+" ? k - n : k + Number(n);
      const got = { sym: r.p.sym, k, post: set[0].post };
      assert.ok(sortsRight(r, [got]), `${where} leads to ${show(r, [got])}`);
      return;
    }
    case "missModel":
    case "missModelShare":
      // "exactly" allows one number, every other limit many: never what the gate said.
      assert.notEqual(limits[0] === "=", set[0].sym === "=", `${where} confirms the kind of rule`);
      return;
    case "missSort":
    case "stepSort":
      return contradicts(r.keep.includes(v));
    default:
      assert.fail(`no reading for ${h.key}`);
  }
}
{
  const heard = new Set();
  /** The slips a student makes: a quantity forgotten, one step off, the wrong symbol, plus the open gate. */
  const slips = (r) => {
    const out = [];
    for (let post = 0; post < r.posts; post++) {
      const parts = r.keep
        ? [...r.keep, ...r.leave]
        : r.tests.flatMap((t, i) => {
            const k = wantAt(r, i, post).k;
            const n = r.ops.map((o) => o.n);
            return [
              k,
              k - 1,
              k + 1,
              t.c,
              t.c - t.load,
              t.load,
              ...n.flatMap((x) => [t.c - x, t.c - t.load - x, k + x]),
            ];
          });
      for (const k of new Set([0, ...parts]))
        if (Number.isInteger(k) && k >= 0 && k <= r.dial)
          for (const sym of r.syms) out.push({ sym, k, post });
    }
    return out;
  };
  for (const [level, L] of LEVELS.entries())
    for (let seed = 0; seed <= 120; seed++)
      createWorld(level, 1, seed).rooms.forEach((r, i) => {
        const all = slips(r);
        all.forEach((s, j) => {
          const set = r.gates > 1 ? [s, all[(j * 7 + seed) % all.length]] : [s];
          if (sortsRight(r, set)) return;
          r.rules = set;
          for (r.runs = 1; r.runs <= 2; r.runs++)
            for (const v of waveFor(r, set, seed).filter((x) => missorts(r, set, x)))
              for (const lang of ["en", "es"]) {
                follow(`${L.id} seed ${seed} room ${i + 1}`, r, set, v, lang);
                heard.add(hintOf(r, v, "").key);
              }
        });
        // The first step on the console names all that is taken already.
        if (r.kind === "story")
          for (let gate = 0; gate < r.gates; gate++)
            for (let post = 0; post < r.posts; post++)
              for (const lang of ["en", "es"]) {
                const text = said(lang, firstStep(r, gate, post));
                const { load, c } = r.tests[gate];
                for (const n of [load, c, ...r.ops.map((o) => o.n)].filter(Boolean))
                  assert.ok(numbersIn(text).includes(n), `${L.id} "${text}" leaves out ${n}`);
              }
      });
  for (const lang of ["en", "es"])
    for (const k of Object.keys(STRINGS[lang]).filter((x) => /^(miss|step)[A-Z]/.test(x)))
      assert.ok(heard.has(k) || k === "missNobody", `${k} is heard`);
}
{
  // Pollen forgotten: 15 + 5 = 20 fits the bridge, so the hint has to say the pollen too.
  const g = play(levelAt("pollen-path"));
  g.set(0, 0, "≤", 15);
  const o = g.release(0);
  assert.equal(o.key, "missPollen");
  assert.match(
    said("en", o),
    /with 3 kg of pollen and the 5 kg there already, is the total at most 20 kg/,
  );
  // The right kind of rule with the wrong number: the hint is about the number.
  const e = play(levelAt("exact-or-limit"));
  e.set(0, 0, "=", 11);
  assert.equal(e.release(0).key, "missStory");
  e.set(1, 0, "=", 12);
  assert.equal(e.release(1).key, "missModel");
  e.set(2, 0, "=", 5);
  assert.equal(e.release(2).key, "missShare");
}

// ---------- words ----------
// A hint is at most two short sentences, and no list of numbers is read out before a release.
for (const s of [STRINGS.en, STRINGS.es]) {
  for (const [k, text] of Object.entries(s))
    if (/^(miss|step|start|sorted)[A-Z]|^sorted$/.test(k)) {
      const parts = text
        .replace(/^(Right|Correcto)\. /, "")
        .split(/[.?!](?:\s|$)/)
        .filter(Boolean);
      assert.ok(parts.length <= 2, `${k}: ${parts.length} sentences`);
      for (const p of parts) assert.ok(p.split(/\s+/).length <= 17, `${k}: "${p}" is long`);
    }
  assert.ok(!Object.values(s).join().includes("{wave}"), "the lever does not list the wave");
}
for (const say of ["atLeast", "noLess", "moreThan"])
  assert.ok(
    !/con (como|no|más)/.test(STRINGS.es.door.replace("{limit}", STRINGS.es[say])),
    "Spanish door",
  );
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

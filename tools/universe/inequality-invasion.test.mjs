// Inequality Invasion — every gate sorts every glimmer by the rule. Mathematics
// against first principles, every mission's wave proven to test its boundary,
// every room played through the rules, and the two classic slips recognised.
import assert from "node:assert/strict";
import {
  createWorld,
  LEVELS,
  waveOf,
} from "../../math/games/universe/games/inequality-invasion/levels.js";
import {
  linearText,
  passesAll,
  SYMBOLS,
  sameOn,
  satisfies,
  slipOf,
  solveLinear,
} from "../../math/games/universe/games/inequality-invasion/math.js";
import { rules } from "../../math/games/universe/games/inequality-invasion/rules.js";
import { STRINGS } from "../../math/games/universe/games/inequality-invasion/strings.js";
import { Simulation } from "../../math/games/universe/runtime/sim.js";
import { Timeline } from "../../math/games/universe/runtime/timeline.js";

// ---------- mathematics ----------
for (let k = -5; k <= 15; k++)
  for (let v = -10; v <= 20; v++) {
    assert.equal(satisfies({ sym: "<", k }, v), v < k);
    assert.equal(satisfies({ sym: "≤", k }, v), v <= k);
    assert.equal(satisfies({ sym: ">", k }, v), v > k);
    assert.equal(satisfies({ sym: "≥", k }, v), v >= k);
  }
assert.ok(
  sameOn({ sym: "≤", k: 8 }, { sym: "<", k: 9 }, -50, 50),
  "on whole numbers, x ≤ 8 and x < 9 agree",
);
assert.equal(slipOf({ sym: "≤", k: 8 }, { sym: "<", k: 8 }), "inequality-boundary-inclusion");
assert.equal(slipOf({ sym: "≤", k: 8 }, { sym: "≥", k: 8 }), "inequality-direction-flipped");
assert.equal(linearText({ a: 3, b: 2, sym: "≤", c: 20 }), "3x + 2 ≤ 20");
assert.equal(linearText({ a: 1, b: -4, sym: ">", c: 3 }), "x − 4 > 3");

// ---------- every mission is consistent, and its wave tests the boundary ----------
for (const L of LEVELS)
  for (const r of L.rooms) {
    if (r.kind === "solve") {
      const s = solveLinear(r.p);
      assert.ok(Number.isInteger(s.k), `${linearText(r.p)} has a whole-number boundary`);
      assert.deepEqual(s, r.want[0], `${linearText(r.p)} solves to the gate it requires`);
      // The two-step form and the solved form accept the same glimmers.
      for (let v = -10; v <= 30; v++)
        assert.equal(satisfies({ sym: r.p.sym, k: r.p.c }, r.p.a * v + r.p.b), satisfies(s, v));
    }
    if (r.kind === "between")
      for (let v = -10; v <= 30; v++)
        assert.equal(passesAll(r.want, v), v >= r.lo && v <= r.hi, `between ${r.lo} and ${r.hi}`);
    // Boundary in the wave: every wanted rule meets a glimmer AT its boundary and on both sides of it.
    for (const w of r.want) {
      const edge =
        w.sym === "<" || w.sym === ">"
          ? [w.k, w.sym === "<" ? w.k - 1 : w.k + 1]
          : [w.k, w.sym === "≤" ? w.k + 1 : w.k - 1];
      for (const v of edge)
        assert.ok(r.wave.includes(v), `${L.id}: the wave tests ${v} for ${w.sym} ${w.k}`);
    }
    // No wrong single rule sorts the wave right by luck: flipped and boundary slips both fail it.
    for (const [i, w] of r.want.entries())
      for (const slip of [
        { sym: { "<": "≤", "≤": "<", ">": "≥", "≥": ">" }[w.sym], k: w.k },
        { sym: { "<": ">", "≤": "≥", ">": "<", "≥": "≤" }[w.sym], k: w.k },
      ]) {
        const rulesTried = r.want.map((x, j) => (j === i ? slip : x));
        assert.ok(
          r.wave.some((v) => passesAll(rulesTried, v) !== passesAll(r.want, v)),
          `${L.id}: the wave catches ${slip.sym} ${slip.k}`,
        );
      }
  }

// ---------- the wave accepts a rule exactly when it means what the garden says ----------
// Every rule the dial can make (4 symbols, -10 to 30), compared with the wanted
// rule on every quarter (whole numbers only where the garden counts lanterns).
{
  const dial = SYMBOLS.flatMap((sym) => Array.from({ length: 41 }, (_, i) => ({ sym, k: i - 10 })));
  for (const L of LEVELS)
    for (const r of L.rooms) {
      const line = [];
      for (let v = -12; v <= 32; v += r.whole ? 1 : 0.25) line.push(v);
      if (r.whole) assert.ok(r.wave.every(Number.isInteger), "lanterns are counted whole");
      const sets =
        r.want.length === 1 ? dial.map((a) => [a]) : dial.flatMap((a) => dial.map((b) => [a, b]));
      let accepted = 0;
      for (const set of sets) {
        const sorts = r.wave.every((v) => passesAll(set, v) === passesAll(r.want, v));
        const means = line.every((v) => passesAll(set, v) === passesAll(r.want, v));
        if (sorts !== means)
          assert.fail(
            `${L.id} room wants ${JSON.stringify(r.want)}: ${JSON.stringify(set)} sorts ${sorts}, means ${means}`,
          );
        if (sorts) accepted++;
      }
      // One gate: one rule. Two gates: either order; for whole lanterns also x ≥ 3 and x ≤ 7.
      assert.equal(accepted, r.want.length === 1 ? 1 : r.whole ? 8 : 2);
    }
}

// ---------- play through the rules ----------
function play(index) {
  const sim = new Simulation(rules, createWorld(index, 5));
  const tl = new Timeline(sim);
  const log = [];
  const act = (a) => {
    tl.mark("x", { en: a.type, es: a.type }, a);
    sim.drain(log);
  };
  const release = (room) => {
    act({ type: "release", room });
    for (let i = 0; i < 2000 && sim.world.rooms[room].run; i++) {
      tl.step(0);
      sim.drain(log);
    }
    return log.filter((e) => e.type === "outcome").at(-1);
  };
  const set = (room, gate, sym, k) => act({ type: "rule", room, gate, sym, k });
  return { sim, tl, log, release, set, w: () => sim.world };
}

{
  const g = play(0);
  g.set(0, 0, "<", 8);
  let o = g.release(0);
  assert.deepEqual(
    [o.ok, o.misconception, o.detail.wrong],
    [false, "inequality-boundary-inclusion", [8]],
    "the 8-glimmer shows the boundary",
  );
  assert.ok(g.log.some((e) => e.type === "divert" && e.v === 8));
  // Hints climb: a method first, then one glimmer to check, never the whole list.
  assert.deepEqual([o.key, o.vars.rules], ["missorted", "x < 8"]);
  g.set(0, 0, "<", 9);
  o = g.release(0);
  assert.deepEqual([o.ok, o.detail.wrong], [false, [8.5]], "x < 9 is not 'at most 8': 8.5 gets in");
  assert.equal(g.w().rooms[0].last.find((x) => x.v === 8.5).state, "garden", "and is seen there");
  assert.deepEqual([o.key, o.vars.v], ["missortedStep", 8.5]);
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
  const g = play(1);
  g.set(0, 0, "≤", 20);
  assert.equal(g.release(0).ok, false, "the unsolved boundary lets too many through");
  g.set(0, 0, "<", 7);
  assert.equal(g.release(0).ok, false, "x < 7 is not the solution of 3x + 2 ≤ 20");
  g.set(0, 0, "≤", 6);
  assert.equal(g.release(0).ok, true);
  g.set(1, 0, ">", 7);
  assert.equal(g.release(1).ok, true);
  g.set(2, 0, "<", 7);
  assert.equal(g.release(2).ok, true);
}
{
  const g = play(2);
  g.set(0, 0, "≥", 5);
  assert.equal(g.release(0).ok, false, "one gate is not enough for 'between'");
  g.set(0, 1, "≤", 9);
  assert.equal(g.release(0).ok, true);
  assert.ok(g.log.filter((e) => e.type === "outcome").every((e) => !/ and /.test(e.vars.rules)));
  g.set(1, 0, "≥", 3);
  g.set(1, 1, "≤", 7);
  assert.equal(g.release(1).ok, true);
  const r = g.tl.replay(g.tl.head);
  while (r.pump());
  assert.ok(r.verify());
  r.end();
}

// A checkpoint saved before the waves had decimals still meets today's wave.
{
  const old = createWorld(0, 5);
  old.rooms[0].wave = [3, 7, 8, 9, 12, 5];
  old.rooms[0].rules[0] = { sym: "<", k: 9 };
  const sim = new Simulation(rules, old);
  const ev = [];
  rules.apply(sim.world, { type: "release", room: 0 }, ev);
  assert.deepEqual(
    sim.world.rooms[0].run.glimmers.map((g) => g.v),
    LEVELS[0].rooms[0].wave,
  );
  assert.deepEqual(waveOf(old, old.rooms[0]), LEVELS[0].rooms[0].wave);
}
for (const s of [STRINGS.en, STRINGS.es])
  assert.ok(!/\{wrong\}/.test(Object.values(s).join()), "no miss lists every wrong glimmer");
assert.deepEqual(Object.keys(STRINGS.en).sort(), Object.keys(STRINGS.es).sort());

console.log(
  "PASS inequality invasion: mathematics, waves test every boundary, three levels played, slips recognised",
);

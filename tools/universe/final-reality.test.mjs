// The Final Reality — every ring solvable on every deal and solved through the real rules,
// rings falling only in order, each miss dealing new numbers that survive a replay, one-sided
// moves undone, and no constant guess or shortcut worth making.
import assert from "node:assert/strict";
import { createWorld, deal, LEVELS } from "../../math/games/universe/games/final-reality/levels.js";
import {
  crates,
  eqText,
  probes,
  rules,
  SHOW,
  targetAt,
  tiltOf,
} from "../../math/games/universe/games/final-reality/rules.js";
import { STRINGS } from "../../math/games/universe/games/final-reality/strings.js";
import { passesAll, SYMBOLS } from "../../math/games/universe/games/inequality-invasion/math.js";
import { Simulation } from "../../math/games/universe/runtime/sim.js";
import { Timeline } from "../../math/games/universe/runtime/timeline.js";

// Saved games and reports are keyed by these: never renamed, only added to at the end.
assert.deepEqual(
  LEVELS.slice(0, 2).map((l) => l.id),
  ["the-unraveling", "encore"],
);

const answer = (s, i) => {
  if (s.kind === "structure") return { type: "structure", stage: i, h: s.volume / (s.l * s.w) };
  if (s.kind === "power") return { type: "power", stage: i, a: s.k + s.m, b: s.k * s.c };
  if (s.kind === "transport")
    return { type: "transport", stage: i, r: s.d / s.t, T: s.far / (s.d / s.t) };
  if (s.kind === "barrier")
    return { type: "barrier", stage: i, rules: s.want.map((r) => ({ ...r })) };
  return { type: "open", stage: i, x: (s.c - s.b) / s.a };
};
const half = (v) => Number.isInteger(v * 2);

// ---------- every deal is solvable on the machine's own controls ----------
const DEALS = 400;
const all = [];
for (let level = 0; level < LEVELS.length; level++)
  for (let i = 0; i < LEVELS[level].stages.length; i++) {
    const list = Array.from({ length: DEALS }, (_, go) => deal(level, i, go));
    all.push({ level, i, list });
    list.forEach((s, go) => {
      const at = `${LEVELS[level].id} ring ${i + 1} deal ${go}: ${JSON.stringify(s)}`;
      if (go)
        assert.notEqual(
          JSON.stringify(s),
          JSON.stringify(list[go - 1]),
          `${at}: a miss brings new numbers`,
        );
      assert.deepEqual(deal(level, i, go), s, "a deal is the same every time it is asked for");
      const a = answer(s, i);
      if (s.kind === "structure") assert.ok(a.h > 0 && a.h <= 9 && half(a.h) && half(s.volume), at);
      if (s.kind === "power") {
        assert.ok(a.a <= 30 && a.b <= 99 && Number.isInteger(a.b), at);
        for (let x = 0; x < 9; x++) assert.equal(targetAt(s, x), a.a * x + a.b, at);
        const [p, q] = probes(s, a.a, a.b + 1);
        assert.ok(targetAt(s, p) !== a.a * p + a.b + 1 && p !== q, "a miss is shown to differ");
      }
      if (s.kind === "transport")
        assert.ok(half(a.r) && Number.isInteger(a.T) && a.T <= 40 && Number.isInteger(s.d), at);
      if (s.kind === "barrier") {
        const [lo, hi] = s.line;
        const pass = s.codes.filter((c) => passesAll(s.want, c));
        assert.ok(
          pass.length >= 2 &&
            pass.length < s.codes.length &&
            s.codes.every((c) => c >= lo && c <= hi),
          at,
        );
        for (const w of s.want) assert.ok(s.codes.includes(w.k), `${at}: a code on each edge`);
        if (go < 12) {
          // Every pair the posts can make: the codes accept it only when it means the rule.
          const posts = SYMBOLS.flatMap((sym) =>
            Array.from({ length: hi - lo + 1 }, (_, k) => ({ sym, k: lo + k })),
          );
          const line = Array.from({ length: (hi - lo) * 4 + 9 }, (_, n) => lo - 1 + n / 4);
          for (const p of posts)
            for (const q of posts) {
              const same = (v) => passesAll([p, q], v) === passesAll(s.want, v);
              assert.equal(
                s.codes.every(same),
                line.every(same),
                `${at}: ${JSON.stringify([p, q])}`,
              );
            }
        }
      }
      if (s.kind === "shutdown")
        assert.ok(Number.isInteger(a.x) && a.x > 0 && a.x <= 40 && s.a <= 10 && s.c > 0, at);
    });
  }

// ---------- no constant guess, no shortcut ----------
const rate = [];
for (const { level, i, list } of all) {
  const counts = new Map();
  for (const s of list) {
    const { type, stage, ...a } = answer(s, i);
    const key = JSON.stringify(a);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const best = Math.max(...counts.values()) / list.length;
  const s = list[0];
  rate.push(`${LEVELS[level].id}/${s.kind} ${(best * 100).toFixed(1)}%`);
  assert.ok(best < 0.16, `${LEVELS[level].id} ${s.kind}: one constant guess wins ${best}`);
  const shortcuts = {
    structure: [
      (s) => ({ h: s.volume - s.l - s.w }),
      (s) => ({ h: s.volume / (s.l + s.w) }),
      (s) => ({ h: s.volume / s.l }),
      (s) => ({ h: s.volume / s.w }),
    ],
    power: [
      (s) => ({ a: s.k, b: s.c }),
      (s) => ({ a: s.k + s.m, b: s.c }),
      (s) => ({ a: s.k, b: s.k * s.c }),
      (s) => ({ a: s.k + s.m, b: s.k + s.c }),
    ],
    transport: [
      (s) => ({ r: s.d, T: s.far / s.d }),
      (s) => ({ r: s.t / s.d, T: (s.far * s.d) / s.t }),
      (s) => ({ r: 1, T: s.far }),
      (s) => ({ r: s.d - s.t, T: s.far - s.d + s.t }),
    ],
    barrier: [
      (s) => ({
        rules: [
          { sym: ">", k: s.want[0].k },
          { sym: "<", k: s.want[1].k },
        ],
      }),
      (s) => ({
        rules: [
          { sym: "≥", k: s.want[0].k },
          { sym: "≤", k: s.want[1].k },
        ],
      }),
    ],
    shutdown: [
      (s) => ({ x: s.c - s.b }),
      (s) => ({ x: s.c / s.a }),
      (s) => ({ x: (s.c + s.b) / s.a }),
      (s) => ({ x: s.c - s.a }),
    ],
  }[s.kind];
  // Forgetting the brackets only works when there is nothing to forget; the rest are slips.
  for (const [n, f] of shortcuts.entries()) {
    const wins = list.filter((s) => {
      const g = f(s);
      const a = answer(s, i);
      if (s.kind === "power" && n === 2) return false; // that one is the answer when there are no loose x
      if (s.kind === "barrier")
        return s.codes.every((c) => passesAll(g.rules, c) === passesAll(s.want, c));
      return Object.entries(g).every(([k, v]) => Math.abs(v - a[k]) < 1e-9);
    }).length;
    const limit = s.kind === "barrier" ? 0.35 : 0.08;
    assert.ok(wins / list.length < limit, `${s.kind} shortcut ${n} wins ${wins}/${list.length}`);
  }
}

// ---------- through the real rules ----------
function play(level, seed = 8, deals) {
  const sim = new Simulation(rules, createWorld(level, seed, deals));
  const tl = new Timeline(sim);
  const log = [];
  const act = (a) => {
    const from = log.length;
    tl.mark("x", { en: a.type, es: a.type }, a);
    sim.drain(log);
    return log.slice(from).find((e) => e.type === "outcome" || e.type === "refuse");
  };
  const wait = () => {
    while (sim.world.show) tl.step(0);
    sim.drain(log);
  };
  return { sim, tl, log, act, wait, w: () => sim.world };
}
const wrong = (s, i) => {
  const a = answer(s, i);
  if (a.type === "structure") return { ...a, h: a.h + 0.5 };
  if (a.type === "power") return { ...a, b: s.c };
  if (a.type === "transport") return { ...a, T: a.T + 1 };
  if (a.type === "barrier")
    return { ...a, rules: [{ ...s.want[0], k: s.want[0].k + 1 }, s.want[1]] };
  return { ...a, x: a.x + 1 };
};
for (let seed = 1; seed <= 60; seed++)
  for (let level = 0; level < LEVELS.length; level++) {
    const g = play(level, seed, [seed % 5, seed % 3, seed % 7, seed % 4, seed % 6]);
    for (let i = 0; i < 5; i++) {
      const before = g.w().stages[i];
      assert.equal(
        g.act({ type: "structure", stage: (i + 1) % 5, h: 1 }).type,
        "refuse",
        "rings fall in order",
      );
      const miss = g.act(wrong(before, i));
      assert.deepEqual([miss.ok, miss.key], [false, `${before.kind}${before.go ? "Step" : "No"}`]);
      assert.equal(g.w().stages[i].go, before.go + 1, "a miss deals the ring again");
      assert.equal(
        g.act(answer(g.w().stages[i], i)).type,
        "refuse",
        "not while the last one is showing",
      );
      g.wait();
      const hit = g.act(answer(g.w().stages[i], i));
      assert.deepEqual([hit.ok, hit.key], [true, `${before.kind}Ok`]);
      assert.equal(g.w().done, 0, "the Engine stops only when the last picture ends");
      g.wait();
    }
    assert.ok(g.w().done && g.log.filter((e) => e.type === "complete").length === 1);
    assert.equal(g.log.filter((e) => e.type === "checkpoint").length, 4);
    if (seed < 4) {
      const r = g.tl.replay(g.tl.head);
      while (r.pump());
      assert.ok(r.verify(), "a replay lands on the same world");
      r.end();
    }
  }
// Named slips are tagged, and no miss prints what would have worked.
{
  const g = play(0);
  const tag = (a) => {
    const o = g.act(a);
    g.wait();
    return o.misconception;
  };
  assert.equal(tag({ type: "structure", stage: 0, h: 29 }), "geom-volume-added-dimensions");
  g.w().stage = 1;
  assert.equal(tag({ type: "power", stage: 1, a: 3, b: 4 }), "algebra-distributive-partial");
  g.w().stage = 2;
  assert.equal(tag({ type: "transport", stage: 2, r: 18, T: 4 }), "rate-not-per-one");
  g.w().stage = 3;
  const k = g.w().stages[3].want;
  assert.equal(
    tag({ type: "barrier", stage: 3, rules: [{ sym: ">", k: k[0].k }, k[1]] }),
    "inequality-boundary-inclusion",
  );
  // A later redeal (rewind, restart) never goes back to used numbers.
  const now = g.w().stages[3].go;
  g.act({ type: "redeal", stage: 3, go: now - 1 });
  assert.equal(g.w().stages[3].go, now);
  g.act({ type: "redeal", stage: 3, go: now + 2 });
  assert.equal(g.w().stages[3].go, now + 2);
}
// The balance: one side tips and changes nothing; both sides stay true and nothing is worked out.
{
  const g = play(0);
  g.w().stage = 4;
  const move = (op, k, side = "both") => {
    const o = g.act({ type: "move", stage: 4, op, k, side });
    g.wait();
    return o;
  };
  const eq = () => eqText(g.w().stages[4]);
  let o = move("sub", 6, "left");
  assert.deepEqual([o.ok, o.key, eq()], [false, "moveBroke", "4x + 6 = 30"]);
  assert.equal(g.w().stages[4].go, 0, "a tipped scale keeps its numbers");
  o = move("add", 6);
  assert.deepEqual([o.ok, o.misconception], [false, "equation-not-inverse-operation"]);
  move("sub", 12);
  assert.equal(eq(), "4x = 30 + 6 − 12");
  assert.equal(move("div", 4).ok, true);
  assert.equal(eq(), "x = (30 + 6 − 12) ÷ 4", "the right side is never worked out");
  assert.equal(g.w().stage, 4, "the student still says what a crate holds");
  assert.equal(g.act({ type: "open", stage: 4, x: 6 }).ok, true);
  assert.equal(SHOW.ok > 0, true);
}

// ---------- the balance's picture ----------
// Every move, each side: the heavier pan is the one that sinks (1 right, -1 left).
{
  const s = { a: 4, b: 6, c: 30, eq: { a: 4, b: 6, c: 30 } };
  const tip = (op, side, k = 6, of = s) => tiltOf(of, { op, side, k });
  for (const [op, side, want] of [
    ["sub", "left", 1],
    ["add", "left", -1],
    ["div", "left", 1],
    ["sub", "right", -1],
    ["add", "right", 1],
    ["div", "right", -1],
    ["sub", "both", 0],
    ["add", "both", 0],
    ["div", "both", 0],
  ])
    assert.equal(tip(op, side), want, `${op} on ${side}`);
  assert.equal(tip("div", "left", 1), 0, "split into 1 changes nothing");
  assert.equal(tip("div", "left", 2, { eq: { a: 1, b: 0, c: -8 } }), -1, "half a lift is heavier");
  assert.equal(tiltOf(s, { type: "open", x: 7 }), -1, "too much in each crate sinks the crates");
  assert.equal(tiltOf(s, { type: "open", x: 5 }), 1);
  assert.equal(tiltOf(s, { type: "open", x: 6 }), 0);
}
// The left pan always holds as much crate as the equation says, fractions included.
for (let a = 1; a <= 10; a++)
  for (let d = 1; d <= 12; d++) {
    const { full, part } = crates({ a, d });
    assert.ok(
      part >= 0 && part < 1 && Math.abs(full + part - a / d) < 1e-9 && full + part > 0,
      `${a}/${d}`,
    );
  }
assert.deepEqual(crates({ a: 4, d: 3 }).full, 1);

// ---------- a miss is spoken over new numbers, so it cites none ----------
for (const s of [STRINGS.en, STRINGS.es])
  for (const [k, v] of Object.entries(s))
    if (/^(structure|power|transport|barrier|shutdown)(No|Step)$/.test(k))
      assert.ok(!v.includes("{") && !/\d(?! minut)/.test(v.replace("x = 0", "")), `${k}: ${v}`);

// ---------- a link's ?seed gives other numbers, and keeps them ----------
for (let level = 0; level < LEVELS.length; level++) {
  const plain = createWorld(level, 9).stages;
  const linked = createWorld(level, 9, [], 3).stages;
  assert.ok(linked.filter((s, i) => JSON.stringify(s) !== JSON.stringify(plain[i])).length >= 4);
  assert.deepEqual(createWorld(level, 9, [], 3).stages, linked);
  const g = new Simulation(rules, createWorld(level, 9, [], 3));
  g.apply({ type: "redeal", stage: 0, go: 2 });
  assert.equal(g.world.stages[0].volume, deal(level, 0, 2, 3).volume);
}

// ---------- words ----------
assert.deepEqual(Object.keys(STRINGS.en).sort(), Object.keys(STRINGS.es).sort());
for (const s of [STRINGS.en, STRINGS.es])
  for (const [k, v] of Object.entries(s)) {
    if (/^(obj|h[A-Z]|hello|\w+(No|Step|Ok)$)/.test(k))
      assert.ok((v.match(/[.?!](\s|$)/g) || []).length <= 2, `${k}: ${v}`);
    if (/(No|Step)$/.test(k)) assert.ok(!/\{(need|ans|T2)\}/.test(v), k);
  }

console.log(
  `PASS final reality: ${DEALS} deals a ring solvable, misses redeal, rules replay. Best constant guess: ${rate.join(", ")}`,
);

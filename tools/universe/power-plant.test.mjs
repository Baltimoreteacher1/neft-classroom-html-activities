// Power Plant: every rail recomputed by an independent parser (never the game's own
// arithmetic), every light traced as a tree of beams, a bot that plays all eight levels
// well and badly, 300 deals a level, and a guesser that should not get far.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const at = (p) => fileURLToPath(new URL(`../../math/games/universe/${p}`, import.meta.url));
const game = (f) => import(at(`games/power-plant/${f}.js`));
const { IN, Simulation } = await import(at("runtime/sim.js"));
const { Timeline } = await import(at("runtime/timeline.js"));
const { createWorld, generate, LEVELS, redealTo, rings, TOWN } = await game("levels");
const R = await game("rules");
const M = await game("math");
const P = await game("place");
const { STRINGS } = await game("strings");
const { CATALOG } = await game("catalog");
const labels = readFileSync(
  new URL("../../data/misconception-labels.json", import.meta.url),
  "utf8",
);
const DEALS = 300;

// ---------- an independent reader of rails: text in, exact value out ----------
const UP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const textOf = (cells, ring) =>
  cells.map((c, i) => `${ring?.[0] === i ? "(" : ""}${c}${ring?.[1] === i ? ")" : ""}`).join(" ");
/** Recursive descent on text such as "( 2 × 3 ) ^2". Fractions stay exact as [n, d]. */
const known = new Map();
function value(text) {
  if (!known.has(text)) known.set(text, work(text));
  return known.get(text);
}
function work(text) {
  const s = [...text.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (c) => `^${UP.indexOf(c)}`).replace(/\s/g, "")];
  const num = () => {
    let n = "";
    while (/\d/.test(s[0] ?? "")) n += s.shift();
    assert.ok(n, `a number was expected in ${text}`);
    return [Number(n), 1];
  };
  const atom = () => {
    let v;
    if (s[0] === "(") {
      s.shift();
      v = sum();
      assert.equal(s.shift(), ")");
    } else v = num();
    if (s[0] === "^") {
      s.shift();
      const [e] = num();
      const b = v;
      v = [1, 1];
      for (let i = 0; i < e; i++) v = [v[0] * b[0], v[1] * b[1]];
    }
    return v;
  };
  const term = () => {
    let v = atom();
    while (s[0] === "×" || s[0] === "÷") {
      const o = s.shift();
      const r = atom();
      v = o === "×" ? [v[0] * r[0], v[1] * r[1]] : [v[0] * r[1], v[1] * r[0]];
    }
    return v;
  };
  const sum = () => {
    let v = term();
    while (s[0] === "+" || s[0] === "−") {
      const g = s.shift() === "+" ? 1 : -1;
      const r = term();
      v = [v[0] * r[1] + g * r[0] * v[1], v[1] * r[1]];
    }
    return v;
  };
  const v = sum();
  assert.equal(s.length, 0, `unread text in ${text}`);
  return v[0] / v[1];
}
/** Beams split one at a time, as the picture shows them. */
const fans = new Map();
const beams = (row) => {
  const key = [...row].sort().join();
  if (!fans.has(key)) fans.set(key, split(row));
  return fans.get(key);
};
const split = (row) => {
  let list = [0];
  for (const n of row) list = list.flatMap((b) => Array.from({ length: n }, () => b));
  return list.length;
};
const orders = (list) =>
  list.length
    ? list.flatMap((x, i) =>
        orders([...list.slice(0, i), ...list.slice(i + 1)]).map((r) => [x, ...r]),
      )
    : [[]];

/** Every setting a student could commit in a round, as lists of actions. */
function settings(k) {
  if (k.k === "build") {
    const out = [];
    const grow = (row) => {
      if (row.length) out.push(row);
      // Far past any town already: longer rows only add more of the same miss.
      if (row.length < k.room && (!row.length || beams(row) < 1500))
        for (const n of k.sup) if (!k.way || !row.length || row[0] === n) grow([...row, n]);
    };
    grow([]);
    return out.map((row) => ({ v: beams(row), acts: row.map((v) => ({ type: "add", v })), row }));
  }
  if (k.k === "write") {
    const out = [];
    for (let b = 1; b <= 20; b++)
      for (let e = k.row ? 1 : 2; e <= 9; e++)
        out.push({
          get v() {
            return value(`${b}^${e}`);
          },
          acts: [{ type: "be", b, e }],
        });
    return out;
  }
  if (k.k === "guess")
    return Array.from({ length: TOWN }, (_, i) => ({ v: i + 1, acts: [{ type: "n", n: i + 1 }] }));
  if (k.k === "ring")
    return [null, ...rings(k.cells)].map((ring) => ({
      v: value(textOf(k.cells, ring)),
      acts: [{ type: "ring", ring }],
      ring,
    }));
  if (k.k === "fill") {
    const gaps = k.cells.flatMap((c, i) => (c === null ? [i] : []));
    let sets = [[]];
    for (const _ of gaps) sets = sets.flatMap((s) => k.sup.map((v) => [...s, v]));
    return sets.map((s) => {
      const cells = [...k.cells];
      gaps.forEach((g, i) => (cells[g] = s[i]));
      return {
        get v() {
          return value(textOf(cells));
        },
        cells,
        acts: gaps.map((g, i) => ({ type: "cell", i: g, v: s[i] })),
      };
    });
  }
  const out = [];
  for (const [a, b, c] of orders(k.sup))
    for (const o of M.OPS)
      for (const q of M.OPS)
        for (const ring of [null, [0, 2], [2, 4]]) {
          const cells = [a, o, b, q, c];
          out.push({
            get v() {
              return value(textOf(cells, ring));
            },
            cells,
            ring,
            acts: [...cells.map((v, i) => ({ type: "cell", i, v })), { type: "ring", ring }],
          });
        }
  return out;
}
/** The number the round is really after, worked out from what the round prints. */
function wanted(k) {
  if (k.k === "guess") return value(textOf(k.cells, k.ring));
  if (k.k === "order") {
    const { a, b, e, c } = k.v;
    const p = value(`${b}^${e}`);
    return { boats: a * p + c, broken: a * p - c, share: p / a + c, pairs: p * (a + c) }[k.story];
  }
  if (k.plate) return beams(Array(k.plate[1]).fill(k.plate[0]));
  if (k.row) return beams(k.row);
  return k.t;
}

function start(index, deals = 0, seed = 5) {
  const sim = new Simulation(R.rules, createWorld(index, seed, deals));
  return { sim, tl: new Timeline(sim), log: [] };
}
const run = (g, n, mask = 0) => {
  for (let i = 0; i < n; i++) {
    g.sim.step(mask);
    g.sim.drain(g.log);
  }
};
const send = (g, a) => {
  g.tl.mark("travel", { en: "x", es: "x" }, a);
  g.tl.resolve({ ok: true, key: "" });
  g.sim.drain(g.log);
};
function play(g, s) {
  for (const a of s.acts) send(g, a);
  assert.equal(R.refuse(g.sim.world), "", "a full setting was refused");
  const from = g.log.length;
  send(g, { type: "commit" });
  for (let i = 0; i < 3000 && g.sim.world.phase === "run"; i++) run(g, 1);
  return g.log.slice(from).find((e) => e.type === "outcome");
}
const clear = (g) => {
  if (g.sim.world.phase === "judged") send(g, { type: "again" });
};

test("the independent reader itself", () => {
  for (const [s, v] of [
    ["5+2×3²", 23],
    ["(5+2)×3²", 63],
    ["(2×3)²", 36],
    ["2×3²", 18],
    ["12−16÷2", 4],
    ["20−8−4", 8],
    ["7¹", 7],
  ])
    assert.equal(value(s), v, s);
});

test("catalog: ids, order, lessons and labels", () => {
  assert.deepEqual(
    CATALOG.map((l) => l.id),
    LEVELS.map((l) => l.id),
  );
  assert.deepEqual(
    CATALOG.filter((l) => !l.extra).map((l) => l.id),
    ["cold-start", "coil-budget", "sequencer-hall", "helix-core"],
  );
  assert.deepEqual(
    CATALOG.map((l) => l.lesson),
    [...Array(4).fill("6-3"), ...Array(4).fill("6-4")],
  );
  for (const id of ["exponent-as-multiplication", "order-of-operations-left-to-right"])
    assert.ok(labels.includes(`"${id}"`), id);
});

test("300 deals a level: whole, in the town's size, solvable, with the printed target", () => {
  LEVELS.forEach((lv, index) => {
    for (let d = 0; d <= DEALS; d++) {
      const w = createWorld(index, 7, d);
      assert.equal(w.rounds.length, lv.slots.length);
      assert.ok(w.rounds.length >= 3 && w.rounds.length <= 5);
      assert.deepEqual(JSON.parse(JSON.stringify(w)), w, "the world is plain JSON");
      w.rounds.forEach((k, r) => {
        const say = `${lv.id} deal ${d} round ${r} ${JSON.stringify(k)}`;
        assert.ok(Number.isInteger(k.t) && k.t >= 1 && k.t <= TOWN, say);
        assert.equal(wanted(k), k.t, say);
        if (k.row) assert.ok(new Set(k.row).size === 1, say);
        // The story's own expression first; other rounds try every setting.
        const hits =
          k.k === "order"
            ? [value(textOf(k.want, k.wantRing))].filter((v) => v === k.t)
            : settings(k).filter((s) => s.v === k.t);
        assert.ok(hits.length, `no answer: ${say}`);
        if (k.way)
          assert.ok(
            new Set(hits.map((h) => h.row[0])).size >= (r === lv.slots.length - 1 ? k.way : 2),
            `one way only: ${say}`,
          );
        if (k.k === "ring")
          assert.ok(hits.length === 1 && hits[0].ring, `the ring is not needed: ${say}`);
        if (k.k === "fill" && k.sup.includes("+")) assert.ok(hits.length < 3, `too easy: ${say}`);
      });
    }
  });
});

test("the machine agrees with the independent reader, step by step", () => {
  const seen = new Set();
  LEVELS.forEach((_, index) => {
    for (let d = 0; d < 12; d++)
      for (const k of createWorld(index, 3, d).rounds) {
        if (!k.cells) continue;
        const list =
          k.k === "guess"
            ? [{ cells: k.cells, ring: k.ring }]
            : settings(k).map((s) => ({ cells: s.cells || k.cells, ring: s.ring || null }));
        for (const { cells, ring } of list) {
          const text = textOf(cells, ring);
          if (seen.has(text)) continue;
          seen.add(text);
          const v = value(text);
          const res = M.run(cells, ring);
          if (res.err) {
            assert.equal(res.v, null);
            continue;
          }
          assert.equal(res.v, v, text);
          assert.equal(res.light, v, text);
          for (const s of res.steps) {
            assert.equal(value(s.before), v, `${text}: ${s.before}`);
            assert.equal(value(s.after), v, `${text}: ${s.after}`);
            assert.equal(s.before.indexOf(s.hot, s.pos) >= 0, true, `${s.before} / ${s.hot}`);
            // The fan is the number: walk its parts.
            let c = s.chain[0].n;
            for (const p of s.chain.slice(1)) {
              c = { split: c * p.n, copy: c * p.n, join: c + p.n, shade: c - p.n, share: c / p.n }[
                p.op
              ];
              assert.equal(p.c, c, `${text} ${JSON.stringify(s.chain)}`);
            }
          }
        }
      }
  });
  assert.ok(seen.size > 1500, `${seen.size} rails`);
});

test("a rail stops only when beams run out or cannot be shared", () => {
  assert.equal(M.run([4, "−", "3^2"]).err, "under");
  assert.equal(M.run([5, "+", 7, "÷", 2]).err, "uneven");
  assert.equal(M.run([20, "−", 8, "−", 4]).v, 8);
});

test("a bot plays all eight levels, first deal and fresh ones", () => {
  for (let index = 0; index < LEVELS.length; index++)
    for (const deals of [0, 1, 2, 3]) {
      const g = start(index, deals);
      for (let r = 0; r < g.sim.world.rounds.length; r++) {
        const k = R.round(g.sim.world);
        const s = settings(k).find(
          (x) => x.v === k.t && !(k.way && g.sim.world.used.some(([b]) => b === x.row[0])),
        );
        const e = play(g, s);
        assert.ok(e.ok, `${LEVELS[index].id} round ${r}`);
        assert.equal(e.vars.l, k.t);
        for (let i = 0; i < 900 && g.sim.world.at === r && !g.sim.world.over; i++) run(g, 1);
      }
      assert.ok(
        g.log.some((e) => e.type === "complete"),
        LEVELS[index].id,
      );
      assert.equal(g.sim.world.solved, g.sim.world.rounds.length);
    }
});

test("every accepted answer is accepted, and every other one is a miss of its true size", () => {
  LEVELS.forEach((lv, index) => {
    for (const deals of [0, 4]) {
      const count = createWorld(index, 5, deals).rounds.length;
      for (let r = 0; r < count; r++) {
        const k0 = createWorld(index, 5, deals).rounds[r];
        const all = settings(k0);
        const some = all.filter((s, i) => s.v === k0.t || i % Math.ceil(all.length / 40) === 0);
        for (const s of some) {
          const w = createWorld(index, 5, deals);
          w.at = r;
          const ev = [];
          w.cells = k0.cells ? [...k0.cells] : [];
          w.ring = k0.ring;
          for (const a of s.acts) R.rules.apply(w, a, ev);
          R.rules.apply(w, { type: "commit" }, ev);
          while (w.phase === "run") R.rules.step(w, 0, 0, ev);
          const e = ev.find((x) => x.type === "outcome");
          const say = `${lv.id} ${JSON.stringify(k0)} ${JSON.stringify(s.acts)}`;
          assert.equal(e.ok, s.v === k0.t, say);
          if (e.ok) continue;
          if (k0.k === "guess") {
            assert.equal(e.key, s.v > k0.t ? "openDark" : "openFew", say);
            assert.deepEqual(Object.keys(e.vars), ["more"], say);
          } else if (e.key === "few" || e.key === "many") {
            assert.equal(e.vars.l, s.v, say);
            assert.equal(e.vars.d, Math.abs(s.v - k0.t), say);
            assert.equal(e.key, s.v < k0.t ? "few" : "many", say);
          } else assert.ok(["under", "uneven"].includes(e.key), say);
        }
      }
    }
  });
});

test("the usual mistakes play out in their own way, are tagged, and can be put right", () => {
  const trap = (index, r, acts) => {
    const g = start(index);
    for (let i = 0; i < r; i++) {
      const k = R.round(g.sim.world);
      assert.ok(
        play(
          g,
          settings(k).find(
            (x) => x.v === k.t && !(k.way && g.sim.world.used.some(([b]) => b === x.row[0])),
          ),
        ).ok,
      );
      send(g, { type: "next" });
    }
    const e = play(g, { acts });
    return { g, e };
  };
  // 3⁴ read as 3 × 4: 12 lights, most of the town dark.
  let { g, e } = trap(1, 0, [{ type: "be", b: 3, e: 5 }]);
  assert.equal(e.vars.more, "whySwap");
  assert.equal(e.key, "many");
  ({ g, e } = trap(
    0,
    3,
    [3, 3, 3].map((v) => ({ type: "add", v })),
  ));
  assert.deepEqual([e.key, e.vars.l, e.vars.d], ["few", 27, 54]);
  clear(g);
  const p = R.round(g.sim.world);
  assert.ok(
    play(
      g,
      settings(p).find((x) => x.v === p.t),
    ).ok,
  );
  // Windows opened for base × exponent.
  ({ g, e } = trap(3, 1, [{ type: "n", n: 10 }]));
  assert.deepEqual([e.key, e.misconception], ["openFew", "exponent-as-multiplication"]);
  // Left to right: 5 + 2 × 3² read as 63.
  ({ g, e } = trap(7, 1, [{ type: "n", n: 63 }]));
  assert.deepEqual([e.key, e.misconception], ["openDark", "order-of-operations-left-to-right"]);
  const old = JSON.stringify(R.round(g.sim.world).cells);
  send(g, { type: "again" });
  const k = R.round(g.sim.world);
  assert.notEqual(JSON.stringify(k.cells), old, "a shown value was asked again");
  assert.ok(play(g, { acts: [{ type: "n", n: value(textOf(k.cells, k.ring)) }] }).ok);
  // Parts that would be right from left to right.
  const f = createWorld(4, 5, 0).rounds[1];
  const ltr = settings(f).find(
    (s) => value(`(${s.cells[0]}+${s.cells[2]})×${s.cells[4]}`) === f.t && s.v !== f.t,
  );
  ({ e } = trap(4, 1, ltr.acts));
  assert.deepEqual(
    [e.ok, e.key, e.misconception],
    [false, "few", "order-of-operations-left-to-right"],
  );
});

test("the lever refuses what is not finished, and says why without a verdict", () => {
  const first = (i, r = 0) => Object.assign(start(i).sim.world, { at: r });
  assert.equal(R.refuse(first(0)), "badEmpty");
  assert.equal(R.refuse(first(1)), "badPlate");
  assert.equal(R.refuse(Object.assign(first(1, 3), { b: 49, e: 1 })), "badFree");
  assert.equal(R.refuse(Object.assign(first(2), { row: [2, 4] })), "badMixed");
  assert.equal(
    R.refuse(Object.assign(first(2, 1), { row: [2, 2, 2, 2], used: [[2, 4]] })),
    "badUsed",
  );
  assert.equal(R.refuse(first(3)), "badWindows");
  assert.equal(R.refuse(first(4)), "badGap");
});

test("arrow keys alone can play, and both ends of the ring always rest on something real", () => {
  const g = start(0);
  const press = (m) => {
    run(g, 1, m);
    run(g, 2, 0);
  };
  press(IN.RIGHT);
  press(IN.RIGHT);
  assert.deepEqual(g.sim.world.row, [3, 3]);
  press(IN.LEFT);
  assert.equal(g.sim.world.row.length, 1);
  for (const index of [5, 6])
    for (let d = 0; d < 40; d++) {
      const w = createWorld(index, 9, d);
      for (let r = 0; r < w.rounds.length; r++) {
        w.at = r;
        w.cells = [...w.rounds[r].cells];
        const reached = new Set();
        for (const ring of [null, ...rings(w.cells)]) {
          w.ring = ring;
          for (const end of ["open", "close"])
            for (let i = 0; i < w.cells.length; i++) {
              const to = R.ringTo(w, end, i);
              reached.add(String(to));
              if (to && w.rounds[r].k === "ring")
                assert.ok(M.ringFits(w.cells, to), JSON.stringify([w.cells, to]));
            }
        }
        if (w.rounds[r].k === "ring")
          for (const x of rings(w.cells))
            assert.ok(reached.has(String(x)), `ring ${x} cannot be dragged on ${w.cells}`);
      }
    }
});

// ---------- what a miss may show, and what comes after it ----------
const answerOf = (k) => JSON.stringify([k.t, k.cells, k.row, k.plate]);
/** A wrong but complete setting of the round in hand. */
const wrong = (w) =>
  settings(R.round(w)).find((s) => s.v !== R.round(w).t && (!s.row || s.row.length));
/** Solve rounds until round r is in hand. */
function walk(g, r) {
  while (g.sim.world.at < r) {
    const k = R.round(g.sim.world);
    const hit = settings(k).find(
      (x) => x.v === k.t && !(k.way && g.sim.world.used.some(([b]) => b === x.row[0])),
    );
    assert.ok(play(g, hit).ok);
    send(g, { type: "next" });
  }
}

test("1: a missed guess shows no value, no working and no count", () => {
  const g = start(7);
  const e = play(g, { acts: [{ type: "n", n: 1 }] });
  const w = g.sim.world;
  assert.deepEqual([e.ok, w.hid, w.marks.length], [false, 1, 0]);
  assert.ok(!g.log.some((x) => x.type === "part"), "the working was shown part by part");
  for (const lang of ["en", "es"])
    for (const key of ["openDark", "openFew"]) assert.ok(!/\{[ldn]\}/.test(STRINGS[lang][key]));
  const right = start(7);
  assert.ok(play(right, { acts: [{ type: "n", n: 18 }] }).ok);
  assert.ok(right.log.some((x) => x.type === "part"));
});

test("2, 3: after a miss every round asks something else, also after a rewind or a restart", () => {
  LEVELS.forEach((lv, index) => {
    for (let r = 0; r < lv.slots.length; r++) {
      const g = start(index);
      walk(g, r);
      const before = g.sim.snapshot();
      const k = structuredClone(R.round(g.sim.world));
      const bad = wrong(g.sim.world);
      const say = `${lv.id} round ${r}`;
      assert.equal(play(g, bad).ok, false, say);
      // Nothing but "try new numbers" moves the station now.
      const held = g.sim.snapshot();
      for (const a of bad.acts) send(g, a);
      send(g, { type: "commit" });
      run(g, 1, IN.RIGHT);
      run(g, 500);
      const then = JSON.parse(held);
      for (const key of ["phase", "row", "cells", "ring", "n", "b", "e", "at"])
        assert.deepEqual(g.sim.world[key], then[key], `${say} ${key}`);
      send(g, { type: "again" });
      const now = structuredClone(R.round(g.sim.world));
      assert.notEqual(answerOf(now), answerOf(k), say);
      assert.notEqual(now.t, k.t, say);
      assert.equal(wanted(now), now.t, say);
      assert.equal(g.sim.world.misses, 1, say);
      // The Time Machine, or a saved spot from before the miss: the saved count deals again.
      const missed = [];
      missed[r] = 1;
      g.sim.restore(before);
      send(g, { type: "redeal", go: missed });
      assert.deepEqual(R.round(g.sim.world), now, say);
      assert.equal(g.sim.world.misses, 1, say);
      // Restart and level select build the world from the same count.
      const fresh = createWorld(index, 5, 0, missed);
      assert.notEqual(fresh.rounds[r].t, k.t, say);
    }
  });
});

test("2: miss after miss never repeats the last answer, and every deal can be solved", () => {
  LEVELS.forEach((lv, index) => {
    for (let d = 0; d < 4; d++)
      for (let r = 0; r < lv.slots.length; r++) {
        const w = createWorld(index, 2, d);
        w.at = r;
        const missed = [];
        for (let n = 1; n <= 12; n++) {
          const old = w.rounds[r].t;
          missed[r] = n;
          assert.ok(redealTo(w, missed), `${lv.id} ${r}`);
          assert.notEqual(w.rounds[r].t, old);
          for (const k of w.rounds.slice(r)) {
            assert.equal(wanted(k), k.t, JSON.stringify(k));
            if (k.k !== "order")
              assert.ok(
                settings(k).some((s) => s.v === k.t),
                JSON.stringify(k),
              );
          }
        }
      }
  });
});

test("2: a saved spot from before this fix still loads and is dealt on", () => {
  const w = createWorld(7, 5);
  for (const key of ["go", "seed", "hid"]) delete w[key];
  assert.ok(redealTo(w, [1]));
  assert.notEqual(w.rounds[0].t, 18);
});

test("4: no light before the lever, on the first towns too", () => {
  for (let d = 0; d < 30; d++)
    for (const k of createWorld(0, 1, d).rounds) assert.equal(k.live, undefined);
  const src = readFileSync(at("games/power-plant/render.js"), "utf8");
  assert.match(src, /optics\(ctx, l, s\.m, chain, w\.row\.length \? 1 : chain\.length/);
});

test("every dealt round can be solved, ways and all, over many seeds and misses", () => {
  let x = 9;
  const rnd = (n) => (x = (x * 1103515245 + 12345) % 2147483648) % n;
  LEVELS.forEach((lv, index) => {
    for (let seed = 1; seed <= 60; seed++) {
      const w = createWorld(index, seed, seed % 3);
      const missed = [];
      for (let r = 0; r < w.rounds.length; r++) {
        w.at = r;
        for (let n = rnd(4); n > 0; n--) {
          missed[r] = (missed[r] | 0) + 1;
          redealTo(w, missed);
        }
        const k = w.rounds[r];
        const say = `${lv.id} seed ${seed} round ${r} ${JSON.stringify(k)}`;
        if (k.way) {
          if (k.way === 1) w.used = [];
          const left = k.sup.flatMap((b) =>
            [1, 2, 3, 4, 5, 6]
              .filter((e) => b ** e === k.t)
              .filter(() => !w.used.some(([u]) => u === b))
              .map((e) => [b, e]),
          );
          let need = 1;
          while (lv.slots[r + need] === "again") need++;
          assert.ok(left.length >= need, `${left.length} ways left, ${need} wanted: ${say}`);
          w.used.push(left[rnd(left.length)]);
        } else if (k.k === "order") assert.equal(value(textOf(k.want, k.wantRing)), k.t, say);
        else
          assert.ok(
            settings(k).some((s) => s.v === k.t),
            say,
          );
      }
    }
  });
});

test("rings: no fixed pair of ends wins often, and a miss asks for two in a row", () => {
  const index = LEVELS.findIndex((l) => l.id === "bracket-ring");
  const wins = new Map();
  let pulls = 0;
  for (let seed = 1; seed <= 500; seed++)
    for (const k of createWorld(index, seed, 1).rounds) {
      pulls++;
      // Ends by cell, and by their place in the list of rings the arrow keys walk.
      rings(k.cells).forEach((ring, i) => {
        if (value(textOf(k.cells, ring)) !== k.t) return;
        for (const key of [`cells ${ring}`, `place ${i}`]) wins.set(key, (wins.get(key) | 0) + 1);
      });
    }
  for (const [key, n] of wins) assert.ok(n / pulls < 0.25, `${key}: ${n} of ${pulls}`);
  const places = createWorld(index, 1).rounds.map((k) =>
    String(rings(k.cells).find((g) => value(textOf(k.cells, g)) === k.t)),
  );
  assert.equal(new Set(places).size, 4, "the first rails ask for four different places");

  const g = start(index);
  const solve = () => {
    const k = R.round(g.sim.world);
    return play(
      g,
      settings(k).find((s) => s.v === k.t),
    );
  };
  assert.equal(play(g, { acts: [] }).ok, false);
  send(g, { type: "again" });
  assert.equal(solve().key, "okOnce");
  assert.deepEqual([g.sim.world.at, g.sim.world.solved], [0, 0]);
  const first = R.round(g.sim.world).t;
  send(g, { type: "next" });
  assert.deepEqual([g.sim.world.at, g.sim.world.owe], [0, 1]);
  assert.notEqual(R.round(g.sim.world).t, first);
  assert.ok(solve().ok);
  send(g, { type: "next" });
  assert.deepEqual([g.sim.world.at, g.sim.world.solved, g.sim.world.owe], [1, 1, 1]);
});

test("someone who only guesses rarely gets through", () => {
  let x = 12345;
  const rnd = (n) => (x = (x * 1103515245 + 12345) % 2147483648) % n;
  LEVELS.forEach((lv, index) => {
    let clean = 0;
    const tries = 200;
    for (let d = 1; d <= tries; d++) {
      const rounds = generate(
        index,
        (() => {
          let s = d * 7919;
          return () => (s = (s * 16807) % 2147483647) / 2147483647;
        })(),
      );
      if (
        rounds.every((k) => {
          const all = settings(k);
          return all[rnd(all.length)].v === k.t;
        })
      )
        clean++;
    }
    assert.ok(clean / tries < 0.05, `${lv.id}: ${clean} of ${tries} by luck`);
  });
});

test("rewinding gives the same world again", () => {
  const g = start(4);
  send(g, { type: "cell", i: 0, v: 3 });
  run(g, 5);
  const was = g.sim.snapshot();
  const then = JSON.stringify(g.sim.world);
  send(g, { type: "commit" });
  run(g, 200);
  g.sim.restore(was);
  assert.equal(JSON.stringify(g.sim.world), then);
});

test("every part can be reached on every screen shape", () => {
  for (const view of [
    { W: 960, H: 540, mode: "wide" },
    { W: 960, H: 540, mode: "side" },
    { W: 500, H: 540, mode: "stack" },
    { W: 500, H: 620, mode: "stack" },
  ])
    LEVELS.forEach((_, index) => {
      for (let d = 0; d < 20; d++) {
        const w = createWorld(index, 4, d);
        for (let r = 0; r < w.rounds.length; r++) {
          w.at = r;
          w.cells = w.rounds[r].cells ? [...w.rounds[r].cells] : [];
          w.ring = null;
          const l = P.place(view, w);
          for (const q of P.targets(w, l))
            assert.ok(
              q.x > -30 && q.y > 0 && q.x + q.w < view.W + 30 && q.y + q.h < view.H + 1,
              `${view.mode} ${view.H} ${q.id} ${JSON.stringify(q)}`,
            );
          const t = l.town;
          for (const n of [1, t.cols, t.cols + 1, t.n])
            if (n <= t.n) assert.equal(P.countAt(l, P.winX(l, n - 1), P.winY(l, n - 1)), n);
        }
      }
    });
});

test("words: both languages, nothing missing, nothing left over", () => {
  assert.deepEqual(Object.keys(STRINGS.en).sort(), Object.keys(STRINGS.es).sort());
  const dir = at("games/power-plant/");
  const code = readdirSync(dir)
    .filter((f) => f.endsWith(".js") && f !== "strings.js")
    .map((f) => readFileSync(dir + f, "utf8"))
    .join("\n");
  const shell = new Set(["wrenName", "guideHelp"]);
  for (const [key, en] of Object.entries(STRINGS.en)) {
    const es = STRINGS.es[key];
    const holes = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    assert.deepEqual(holes(en), holes(es), key);
    assert.ok(
      shell.has(key) || new RegExp(`\\b${key}\\b|"${key}"|lesson\\$`).test(code),
      `unused: ${key}`,
    );
    if (/^o[A-Z]|^boats|^broken|^share|^pairs/.test(key) && !/^ok|^open/.test(key))
      assert.ok(en.split(/\s+/).length <= 14, `long objective: ${en}`);
  }
  for (const f of readdirSync(dir))
    assert.ok(readFileSync(dir + f, "utf8").split("\n").length <= 750, `${f} is long`);
});

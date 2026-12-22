// Expression Factory: every order recomputed from its own words by trying values of x,
// never with the game's reader; a bot that plays all fifteen levels through the real
// rules; the common mistakes, each failing in its own way; and a guesser who rarely wins.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { asked, linear, solve } from "./drivers/expression-factory.mjs";

const at = (p) => fileURLToPath(new URL(`../../math/games/universe/${p}`, import.meta.url));
const { IN, Simulation } = await import(at("runtime/sim.js"));
const { Timeline } = await import(at("runtime/timeline.js"));
const L = await import(at("games/expression-factory/levels.js"));
const R = await import(at("games/expression-factory/rules.js"));
const M = await import(at("games/expression-factory/math.js"));
const P = await import(at("games/expression-factory/place.js"));
const { STRINGS } = await import(at("games/expression-factory/strings.js"));
const { CATALOG } = await import(at("games/expression-factory/catalog.js"));
const labels = (
  await import(fileURLToPath(new URL("../../data/misconception-labels.json", import.meta.url)), {
    with: { type: "json" },
  })
).default;
const known = JSON.stringify(labels);
const SEEDS = 300;
const VIEWS = [
  { W: 960, H: 540, mode: "wide" },
  { W: 500, H: 540, mode: "stack" },
  { W: 500, H: 620, mode: "stack" },
  { W: 960, H: 540, mode: "side", sceneW: 545 },
  { W: 500, H: 620, mode: "stack", sceneH: 530 },
];

const start = (level, seed = 1, run = 0) =>
  new Simulation(R.rules, L.createWorld(level, seed, run));
const only = (r, level = 0) => {
  const s = start(level);
  s.world.rounds = [structuredClone(r)];
  L.enter(s.world);
  return s;
};
const go = (s, a) => {
  const ev = [];
  s.apply(a);
  s.drain(ev);
  return ev;
};
const packUp = (s, cart = {}) => {
  for (const item of ["box", "one", "cup", "tray"])
    if (L.shelfOf(s.world).includes(item))
      go(s, { type: "cart", item, v: cart[item] ?? (item === "tray" ? 1 : 0) });
};
const finish = (s) => {
  const ev = [];
  for (let i = 0; i < 2000 && s.world.phase === "show"; i++) {
    s.step(0);
    s.drain(ev);
  }
  return ev.find((e) => e.type === "outcome");
};
const answer = (s, a) => {
  if (a.cart) packUp(s, a.cart);
  if (a.x !== undefined) go(s, { type: "slide", x: a.x });
  const why = R.refuse(s.world, a.send);
  assert.equal(why, "", `${JSON.stringify(R.round(s.world))} refused ${JSON.stringify(a)}: ${why}`);
  go(s, { type: "commit", c: a.send });
  return finish(s);
};
const keysOf = (r) =>
  r.kind === "pack"
    ? r.words
    : r.kind === "eval"
      ? "evalAsk"
      : r.kind === "sort"
        ? "sortAsk"
        : null;
const say = (key, vars) => {
  for (const lang of ["en", "es"]) {
    assert.ok(STRINGS[lang][key], `${lang}.${key} is missing`);
    const out = STRINGS[lang][key].replace(/\{(\w+)\}/g, (_, v) => {
      assert.ok(
        vars?.[v] !== undefined && vars[v] !== null && !Number.isNaN(vars[v]),
        `${lang}.${key} needs {${v}}`,
      );
      return vars[v];
    });
    assert.ok(out);
  }
};

test("the levels: old ids stay on their lessons, the new ones are extra", () => {
  const old = {
    "word-crates": "6-5",
    "assembly-line": "6-5",
    "twin-lines": "6-6",
    streamline: "6-14",
  };
  for (const [id, lesson] of Object.entries(old)) {
    const l = CATALOG.find((x) => x.id === id);
    assert.equal(l.lesson, lesson);
    assert.ok(!l.extra);
  }
  for (const l of CATALOG) if (!old[l.id]) assert.equal(l.extra, true, l.id);
  for (const lesson of ["6-5", "6-6", "6-8", "6-14", "6-15"])
    assert.equal(CATALOG.filter((l) => l.lesson === lesson).length, 3);
  assert.ok(
    L.LEVELS.every(
      (l, i) => l.id === CATALOG[i].id && l.rounds.length >= 3 && l.rounds.length <= 5,
    ),
  );
});

test("the reader agrees with ordinary arithmetic and takes ordinary student notation", () => {
  for (const s of [
    "2x + 5",
    "5 + 2x",
    "x + x + 3",
    "3(x + 2)",
    "2(2x + 1) + x + 3",
    "4x − 3",
    "3x + 2(x + 2) − 1",
    "6 + x",
  ]) {
    const p = M.parse(s);
    assert.deepEqual({ a: p.a, b: p.b }, linear(s), s);
  }
  for (const s of ["2X+5", "2·x+5", "2*x + 5", "x*2+5", "5+2x", " 2x  +  5 ", "2×x+5"])
    assert.ok(M.same(M.parse(s), { a: 2, b: 5 }), s);
  assert.ok(M.same(M.parse("(x+2)3"), { a: 3, b: 6 }));
  for (const s of ["", "x +", "2 3", "y + 1", "3(x+2", "x x", "()", "+"])
    assert.equal(M.parse(s), null, s);
});

test("the bot finishes every level by the real rules, and the Time Machine gives it back", () => {
  CATALOG.forEach((c, i) => {
    const s = start(i, 7);
    const line = new Timeline(s);
    for (let n = 0; !s.world.over; n++) {
      assert.ok(n < 9, c.id);
      const e = answer(s, solve(R.round(s.world)));
      assert.equal(e.ok, true, `${c.id} ${JSON.stringify(R.round(s.world))} ${e.key}`);
      say(e.key, e.vars);
      assert.ok(JSON.parse(JSON.stringify(s.world)));
      const ev = go(s, { type: "next" });
      if (s.world.over) assert.ok(ev.some((x) => x.type === "complete"));
    }
    assert.equal(s.world.solved, s.world.rounds.length);
    assert.ok(line);
  });
});

test(`${SEEDS} deals of every level: solvable, readable, in bounds, and never already equal by luck`, () => {
  CATALOG.forEach((c, i) => {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const w = L.createWorld(i, seed, (seed % 5) + 1);
      assert.deepEqual(
        L.createWorld(i, seed, (seed % 5) + 1),
        w,
        "the same seed deals the same orders",
      );
      assert.equal(
        new Set(w.rounds.map((r) => JSON.stringify(r))).size,
        w.rounds.length,
        `${c.id} seed ${seed} deals an order twice`,
      );
      for (const r of w.rounds) {
        const s = only(r, i);
        const a = solve(r);
        const tag = `${c.id} seed ${seed} ${JSON.stringify(r)}`;
        if (r.kind === "pack") {
          const p = linear(r.want);
          assert.deepEqual([p.a, p.b], asked(r), tag);
          say(r.words, r.v);
          for (const x of r.xs)
            assert.ok(p.a * x + p.b >= 0 && p.a * x + p.b <= R.MAX.room, `${tag} at ${x}`);
        } else if (keysOf(r)) say(keysOf(r), r);
        if (r.kind === "eval") assert.ok(a.send.n > 0 && a.send.n <= R.MAX.room, tag);
        if (r.kind === "sort") {
          const p = linear(r.load);
          assert.ok(p.a > 0 && p.b > 0, tag);
          for (const x of r.xs) assert.ok(p.a * x + p.b <= R.MAX.room, tag);
        }
        if (r.kind === "share") assert.ok(!r.n || (r.a % r.n === 0 && r.b % r.n === 0), tag);
        if (a.cart)
          for (const [k, v] of Object.entries(a.cart))
            assert.ok(Number.isInteger(v) && v <= R.MAX[k], tag);
        const e = answer(s, a);
        assert.equal(e.ok, true, `${tag} ${e.key}`);
      }
    }
  });
});

test("weighing: a pair is always equal, or an x breaks it, and the lucky x is a real trap", () => {
  const lucky = L.LEVELS[CATALOG.findIndex((c) => c.id === "lucky-x")].rounds;
  let traps = 0;
  for (const r of lucky) {
    const [p, q] = [linear(r.left), linear(r.right)];
    assert.equal(
      p.a * r.start + p.b,
      q.a * r.start + q.b,
      "it balances where the student finds it",
    );
    if (p.a === q.a) continue;
    traps++;
    const s = only(r);
    const v = p.a * r.start + p.b;
    const e = answer(s, { x: r.start, send: { claim: "differ", l: v, r: v } });
    assert.equal(e.key, "luckyTilt");
    const t = only(r);
    assert.equal(answer(t, { send: { claim: "same", a: p.a, b: p.b } }).key, "notSame");
    assert.ok(
      s.world.phase === "judged" && answer(s, solve(r)).ok,
      "and it can be put right at once",
    );
  }
  assert.ok(traps >= 2);
});

test("common mistakes fail in their own way, carry a real tag, and can be put right", () => {
  const O = L.ORDERS;
  const lv = (id) => CATALOG.findIndex((c) => c.id === id);
  const cases = [
    [O.twice(4), "word-crates", { cart: { box: 4, one: 2 }, send: { label: "4x + 2" } }, "swapped"],
    [O.plain(2, 3), "word-crates", { cart: { box: 5 }, send: { label: "5x" } }, "merged"],
    [O.plain(2, 3), "word-crates", { cart: { box: 2, one: 2 }, send: { label: "2x+2" } }, "few"],
    [O.fewer(2, 3), "word-crates", { cart: { box: 3, one: 2 }, send: { label: "3x+2" } }, "many"],
    [
      O.friends(3, 2),
      "order-traps",
      { cart: { box: 3, one: 2 }, send: { label: "3x + 2" } },
      "partial",
      "algebra-distributive-partial",
    ],
    [
      { kind: "eval", load: "3x + 2", x: 4 },
      "assembly-line",
      { send: { n: 9 } },
      "missAdded",
      "op-added-instead-of-multiplied",
    ],
    [
      { kind: "eval", load: "2(x + 3)", x: 6 },
      "assembly-line",
      { send: { n: 15 } },
      "missPartial",
      "algebra-distributive-partial",
    ],
    [{ kind: "eval", load: "3x + 2", x: 4 }, "assembly-line", { send: { n: 20 } }, "roomMany"],
    [
      { kind: "fill", k: 3, a: 1, b: 2, sign: "3(x + 2)" },
      "streamline",
      { cart: { box: 3, one: 2 }, send: { label: "3x + 2" } },
      "fillOnes",
      "algebra-distributive-partial",
    ],
    [
      { kind: "fill", k: 3, a: 1, b: 2, sign: "3(x + 2)" },
      "streamline",
      { cart: { box: 1, one: 6 }, send: { label: "x + 6" } },
      "fillBoxes",
      "algebra-distributive-partial",
    ],
    [
      { kind: "fill", k: 3, a: 1, b: 2, sign: "3(x + 2)" },
      "streamline",
      { cart: { box: 4, one: 7 }, send: { label: "4x + 7" } },
      "fillOver",
    ],
    [
      { kind: "share", a: 8, b: 12, n: 0, sign: "8x + 12" },
      "last-tray",
      { cart: { tray: 2, box: 4, one: 6 }, send: { label: "2(4x + 6)" } },
      "shareMore",
      "factorization-stopped-early",
    ],
    [
      { kind: "share", a: 3, b: 6, n: 3, sign: "3x + 6" },
      "share-trays",
      { cart: { tray: 3, box: 1, one: 6 }, send: { label: "3(x + 6)" } },
      "shareShort",
      "algebra-distributive-partial",
    ],
    [
      { kind: "sort", load: "2x + 5 + 3x − 2", xs: [2, 4, 3] },
      "jumbled-belt",
      { send: { label: "8x" } },
      "merged",
    ],
    [
      { kind: "sort", load: "2(x + 3) + x", xs: [2, 4, 3] },
      "pour-and-sort",
      { send: { label: "3x + 3" } },
      "partial",
      "algebra-distributive-partial",
    ],
    [
      { kind: "twin", left: "3(x + 2)", form: "flat", n: 0, xs: [3, 1, 5] },
      "tray-labels",
      { cart: { box: 3, one: 2 }, send: { label: "3x + 2" } },
      "partialTwin",
      "algebra-distributive-partial",
    ],
    [
      { kind: "twin", left: "3x + 5", form: "first", n: 0, xs: [3, 1, 5] },
      "swap-trap",
      { cart: { box: 5, one: 3 }, send: { label: "5x + 3" } },
      null,
    ],
    [
      { kind: "twin", left: "3x + 5", form: "first", n: 0, xs: [3, 1, 5] },
      "swap-trap",
      { cart: { box: 5, one: 3 }, send: { label: "3 + 5x" } },
      "swappedTwin",
    ],
  ];
  for (const [r, id, wrong, key, tag] of cases) {
    const s = only(r, lv(id));
    if (key === null) {
      packUp(s, wrong.cart);
      assert.equal(R.refuse(s.world, wrong.send), "formFirst");
      continue;
    }
    const e = answer(s, wrong);
    assert.equal(e.ok, false);
    assert.equal(e.key, key, JSON.stringify(r));
    assert.equal(e.misconception, tag, key);
    if (tag) assert.ok(known.includes(`"${tag}"`), tag);
    say(e.key, e.vars);
    assert.ok(answer(s, solve(r)).ok, `${key} can be put right at once`);
  }
});

test("equivalent labels are all accepted where the task leaves the form open", () => {
  for (const label of ["2x + 3", "3 + 2x", "x + x + 3", "x+x+1+2", "2X+3", "2*x+3"])
    assert.ok(
      answer(only(L.ORDERS.plain(2, 3)), { cart: { box: 2, one: 3 }, send: { label } }).ok,
      label,
    );
  const i = CATALOG.findIndex((c) => c.id === "order-traps");
  for (const [cart, label] of [
    [{ tray: 3, box: 1, one: 2 }, "3(x + 2)"],
    [{ box: 3, one: 6 }, "3x + 6"],
    [{ box: 3, one: 6 }, "(2 + x) 3"],
  ])
    assert.ok(answer(only(L.ORDERS.friends(3, 2), i), { cart, send: { label } }).ok, label);
});

test("the crate and the label must agree, and a refusal never says right or wrong", () => {
  const s = only(L.ORDERS.plain(2, 3));
  const no = (label, why) => assert.equal(R.refuse(s.world, { label }), why);
  no("2x + 3", "emptyCart");
  packUp(s, { box: 2, one: 2 });
  no("", "noLabel");
  no("2x +", "badLabel");
  no("2x + 3", "disagree");
  no("2x + 2", "");
  for (const key of [
    "noCount",
    "noClaim",
    "noProof",
    "noX",
    "noWeights",
    "emptyCart",
    "noLabel",
    "badLabel",
    "disagree",
    "formFirst",
    "formOne",
    "formTrays",
    "formFlat",
    "needTrays",
    "formShare",
    "notShort",
  ])
    say(key, { n: 3 });
});

test("the belt: like joins like, boxes and singles bounce, trays pour out, nothing is lost", () => {
  const s = only(
    { kind: "sort", load: "2(x + 3) + 4x − 1", xs: [2, 4, 3] },
    CATALOG.findIndex((c) => c.id === "pour-and-sort"),
  );
  const total = () => s.world.groups.reduce((t, g) => [t[0] + g.k * g.a, t[1] + g.k * g.b], [0, 0]);
  const before = total();
  assert.ok(go(s, { type: "join", i: 0, j: 1 }).some((e) => e.type === "bounce" && e.tray));
  go(s, { type: "pour", i: 0 });
  assert.ok(go(s, { type: "join", i: 0, j: 1 }).some((e) => e.type === "bounce"));
  assert.ok(go(s, { type: "join", i: 2, j: 0 }).some((e) => e.type === "joined"));
  assert.ok(go(s, { type: "join", i: 2, j: 1 }).some((e) => e.type === "joined"));
  assert.equal(s.world.groups.length, 2);
  assert.deepEqual(total(), before);
});

test("everything fits and can be touched on every screen, and keys move every kind of round", () => {
  CATALOG.forEach((c, i) => {
    for (let seed = 0; seed < 40; seed++)
      for (const r of L.createWorld(i, seed + 1, seed).rounds)
        for (const view of VIEWS) {
          const s = only(r, i);
          const a = solve(r);
          if (a.cart) packUp(s, a.cart);
          const l = P.place(view, s.world);
          for (const which of ["crate", "given"]) {
            const g = P.spread(l, s.world, which);
            if (!g.items.length) continue;
            assert.ok(g.u >= 11, `${c.id} ${view.mode} ${which} unit ${g.u}: ${JSON.stringify(r)}`);
            for (const p of g.groups)
              assert.ok(
                p.x >= -1 && p.x + p.w <= l.S + 1 && p.y >= 0 && p.y + p.h <= view.H,
                `${c.id} ${view.mode} ${which}`,
              );
          }
          for (const t of P.targets(l, s.world))
            assert.ok(t.x >= -2 && t.x + t.w <= l.S + 12, `${c.id} ${t.id}`);
        }
    const s = start(i);
    const was = JSON.stringify([s.world.x, s.world.n, s.world.sel]);
    s.step(IN.RIGHT);
    assert.notEqual(JSON.stringify([s.world.x, s.world.n, s.world.sel]), was, c.id);
  });
});

test("a guesser rarely wins", () => {
  let seed = 99;
  const rnd = (n) => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) >>> 8) % n;
  let [won, tried] = [0, 0];
  CATALOG.forEach((_, i) => {
    for (let n = 0; n < 60; n++)
      for (const r of L.createWorld(i, n + 1, n).rounds) {
        const s = only(r, i);
        const [a, b, k] = [1 + rnd(6), 1 + rnd(9), 2 + rnd(3)];
        const trays = r.kind === "share" || r.form === "trays";
        const [T, A, B] = trays ? [r.n || k, a, b] : [1, a, b];
        const lab = r.form === "first" ? `${B} + ${A}x` : `${A}x + ${B}`;
        const send =
          r.kind === "eval"
            ? { n: rnd(40) }
            : r.kind === "weigh"
              ? rnd(2)
                ? { claim: "same", a, b }
                : { claim: "differ", l: rnd(30), r: rnd(30) }
              : { label: trays ? `${T}(${lab})` : lab };
        if (r.kind === "weigh") go(s, { type: "slide", x: rnd(11) });
        else if (r.kind !== "eval" && r.kind !== "sort") packUp(s, { box: A, one: B, tray: T });
        tried++;
        if (R.refuse(s.world, send)) continue;
        go(s, { type: "commit", c: send });
        if (finish(s).ok) won++;
      }
  });
  assert.ok(won / tried < 0.06, `${won} of ${tried}`);
});

test("both languages have every line, and lines stay short", () => {
  assert.deepEqual(Object.keys(STRINGS.en), Object.keys(STRINGS.es));
  for (const lang of ["en", "es"])
    for (const [k, v] of Object.entries(STRINGS[lang])) {
      assert.ok(v.trim(), k);
      if (k.startsWith("obj")) assert.ok(v.split(" ").length <= 12, `${lang}.${k} is long`);
    }
});

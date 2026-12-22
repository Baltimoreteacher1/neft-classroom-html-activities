// The Long Nap: every task recomputed from the numbers it prints, by counting years
// one at a time and never with the game's own arithmetic; wrong ideas checked against
// what the wheel shows; and a bot that plays all nine levels, well and badly.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const at = (p) => fileURLToPath(new URL(`../../math/games/universe/${p}`, import.meta.url));
const { IN, Simulation } = await import(at("runtime/sim.js"));
const { Timeline } = await import(at("runtime/timeline.js"));
const L = await import(at("games/the-long-nap/levels.js"));
const R = await import(at("games/the-long-nap/rules.js"));
const H = await import(at("games/the-long-nap/hints.js"));
const { STRINGS } = await import(at("games/the-long-nap/strings.js"));
const { CATALOG } = await import(at("games/the-long-nap/catalog.js"));
const { parseWhole } = await import(at("games/the-long-nap/math.js"));
const labels = (
  await import(fileURLToPath(new URL("../../data/misconception-labels.json", import.meta.url)), {
    with: { type: "json" },
  })
).default;

const { createWorld, LEVELS, POOLS, MAKE } = L;
const { task } = R;
const known = JSON.stringify(labels);

// ---------- an independent solver: it counts, year by year ----------
const wakes = (s, end) => {
  const out = new Set();
  for (let y = s; y <= end; y += s) out.add(y);
  return out;
};
const firstShared = (a, b) => {
  const A = wakes(a, a * b);
  for (const y of wakes(b, a * b)) if (A.has(y)) return y;
  return null;
};
/** A nest simulated shell by shell: each counts the openings of the one around it. */
const firstOpen = (shells, limit = 5000) => {
  const n = shells.map(() => 0);
  for (let y = 1; y <= limit; y++) {
    let i = 0;
    for (; i < shells.length; i++) {
      if (++n[i] < shells[i]) break;
      n[i] = 0;
    }
    if (i === shells.length) return y;
  }
  return null;
};
const prime = (n) => {
  let c = 0;
  for (let d = 1; d <= n; d++) if (n % d === 0) c++;
  return c === 2;
};
const strip = (n) => {
  const out = [];
  while (n > 1) {
    let d = 2;
    while (n % d) d++;
    out.push(d);
    n = n / d;
  }
  return out;
};
const NUM = Array.from({ length: 99 }, (_, i) => i + 1);
/** Every single number a student could type that the task ought to accept. */
const accepted = (k) => {
  switch (k.kind) {
    case "sleeps":
      return NUM.filter((s) => {
        if (k.fussy && (s === 1 || s === k.years[0])) return false;
        return k.years.every((y) => wakes(s, y).has(y) && (!k.pots || wakes(s, y).size <= k.pots));
      });
    case "feast":
      return [k.c ? firstShared(firstShared(k.a, k.b), k.c) : firstShared(k.a, k.b)];
    case "partner":
      return NUM.filter((s) => s <= k.hi && firstShared(k.a, s) === k.duet);
    case "hide":
      return NUM.filter((s) => s >= k.lo && s <= k.hi && firstShared(s, k.owl) > k.through);
    case "open":
      return [firstOpen(k.shells)];
    default:
      return [];
  }
};
/** Numbers the student can already read on the task. */
const printed = (k) =>
  [
    k.a,
    k.b,
    k.c,
    k.duet,
    k.owl,
    k.through,
    k.lo,
    k.hi,
    k.n,
    k.limit,
    k.pots,
    ...(k.years || []),
    ...(k.shells || []),
    ...(k.want || []).map((w) => w[0]),
  ].filter(Boolean);

// ---------- playing ----------
const setTask = (k) => {
  const w = createWorld(0, 1);
  w.tasks = [JSON.parse(JSON.stringify(k)), MAKE.trio(12)];
  L.setUp(w);
  return new Simulation(R.rules, w);
};
const go = (s, a) => {
  const ev = [];
  s.apply(a);
  s.drain(ev);
  return ev;
};
const turn = (s, mask = IN.RIGHT, cap = 9000) => {
  const ev = [];
  for (let i = 0; i < cap && (s.world.phase === "wheel" || s.world.phase === "frost"); i++) {
    s.step(mask);
    s.drain(ev);
  }
  assert.equal(s.world.phase, "judged", "the wheel must arrive");
  return ev;
};
const answer = (s, v) => {
  go(s, { type: "commit", v: Array.isArray(v) ? v : [v] });
  const quick = s.world.phase === "judged";
  assert.ok(
    quick || s.world.phase === "wheel",
    `refused ${v} for ${JSON.stringify(task(s.world))}`,
  );
  if (!quick) return turn(s).find((e) => e.type === "outcome");
  return null;
};
/** Split every pod that still splits, taking the largest or the smallest part first. */
const splitAll = (s, wide = false) => {
  for (let n = 0; n < 40; n++) {
    const l = R.leaves(s.world).find((p) => !prime(p.v) && p.nest < 0);
    if (!l) return;
    const parts = NUM.filter((d) => d > 1 && d < l.v && l.v % d === 0);
    const a = wide ? parts[Math.floor(parts.length / 2)] : parts[0];
    const ev = go(s, { type: "split", tree: l.tree, node: l.node, a, b: l.v / a });
    assert.ok(ev.some((e) => e.type === "split" && e.ok));
  }
};
const nestPod = (s, v, into = 0) => {
  const l = R.leaves(s.world).find((p) => p.v === v && p.nest < 0);
  assert.ok(l, `no pod ${v}`);
  go(s, { type: "nest", tree: l.tree, node: l.node, nest: into });
};
const needed = (a, b) => {
  const out = strip(a);
  for (const p of new Set(strip(b)))
    while (out.filter((x) => x === p).length < strip(b).filter((x) => x === p).length) out.push(p);
  return out;
};
/** The right answer, found without the game. */
const solve = (s, wide = false) => {
  const k = task(s.world);
  let e = null;
  if (k.kind === "free") {
    turn(s);
    return true;
  }
  if (k.kind === "sleeps") e = answer(s, accepted(k).slice(-k.broods));
  else if (["feast", "partner", "hide", "open"].includes(k.kind))
    e = answer(s, wide ? accepted(k)[0] : accepted(k).at(-1));
  else if (k.kind === "short") {
    answer(
      s,
      k.want.map(([p]) => strip(k.n).filter((x) => x === p).length),
    );
    return s.world.ok === 1;
  } else {
    splitAll(s, wide);
    if (k.kind === "tree")
      for (const l of R.leaves(s.world))
        go(s, { type: "nest", tree: l.tree, node: l.node, nest: 0 });
    if (k.kind === "queen") for (const p of needed(k.a, k.b)) nestPod(s, p);
    if (k.kind === "share") {
      const a = NUM.find((d) => k.n % d === 0 && d <= k.limit && k.n / d <= k.limit);
      for (const p of strip(a)) nestPod(s, p, 0);
      for (const p of strip(k.n / a)) nestPod(s, p, 1);
    }
    go(s, { type: "close" });
    e = turn(s).find((x) => x.type === "outcome");
  }
  return e.ok;
};

/** Every task any pool can make. */
const all = [
  ...POOLS.TRIO.map((x) => MAKE.trio(x)),
  ...POOLS.FUSSY.map((x) => MAKE.fussy(x)),
  ...POOLS.TWO_FLOWERS.concat(POOLS.SAME_PAIR).flatMap((p) =>
    L.potChoices(...p).map((pots) => MAKE.flowers(p, pots)),
  ),
  ...POOLS.TRIOS.map((p) => MAKE.table3(p)),
  ...POOLS.SAME_PAIR.concat(POOLS.DUET, POOLS.NOTHING_SHARED).map((p) => MAKE.feast(p)),
  ...POOLS.PARTNER.map((p) => MAKE.partner(p)),
  ...POOLS.OWLS.map((p) => MAKE.owl(p)),
  ...POOLS.NESTS.map((p) => MAKE.open(p)),
  ...POOLS.STACKS.map((p) => MAKE.stack(p)),
  ...POOLS.TREES.map((n) => MAKE.tree(n)),
  ...POOLS.BIG.flatMap((p) => [MAKE.share(p), MAKE.short(p[0])]),
  ...POOLS.TWO_TREES.map((p) => MAKE.queen(p)),
  ...LEVELS.flatMap((l) => l.first),
];

test("typed numbers: whole numbers only", () => {
  for (const [a, n] of [
    ["12", 12],
    [" 7 ", 7],
    ["007", 7],
  ])
    assert.equal(parseWhole(a), n);
  for (const bad of ["", "0", "-3", "2.5", "1/2", "x", "1e2", "99999"])
    assert.equal(parseWhole(bad), null, bad);
});

test("every task: exactly the numbers that count right are accepted, and only those", () => {
  for (const k of all) {
    if (!["sleeps", "feast", "partner", "hide", "open"].includes(k.kind)) continue;
    const good = accepted(k);
    assert.ok(good.length >= (k.broods || 1), JSON.stringify(k));
    const tries =
      k.kind === "feast" || k.kind === "open"
        ? Array.from({ length: 200 }, (_, i) => i + 1).concat(good)
        : NUM;
    for (const s of tries) {
      // One brood of the trio is tried between two that are right.
      const v = k.broods === 3 ? [s, ...good.filter((g) => g !== s).slice(0, 2)] : [s];
      if (v.length < (k.broods || 1) || R.refuse(k, v)) {
        assert.ok(k.broods === 3 || !good.includes(s), `${s} refused for ${JSON.stringify(k)}`);
        continue;
      }
      const w = { ...createWorld(0, 1), tasks: [k], at: 0 };
      L.setUp(w);
      R.rules.apply(w, { type: "commit", v }, []);
      const ev = [];
      R.rules.apply(w, { type: "travel" }, ev);
      const out = ev.find((e) => e.type === "outcome");
      assert.equal(out.ok, good.includes(s), `${s} for ${JSON.stringify(k)}`);
      if (out.misconception) assert.ok(known.includes(`"${out.misconception}"`), out.misconception);
    }
  }
});

test("one sleep wins with honey, one year wins at a table, two sleeps hide", () => {
  for (const k of all) {
    if (k.kind === "sleeps" && k.pots) assert.equal(accepted(k).length, 1, JSON.stringify(k));
    if (k.kind === "partner") assert.ok(accepted(k).length >= 1 && !accepted(k).includes(k.duet));
    if (k.kind === "hide") {
      const n = accepted(k).length;
      assert.ok(n >= 1 && n / (k.hi - k.lo + 1) < 0.45, JSON.stringify(k));
    }
  }
});

test("nests, trees and stacks: solved from the printed number alone, split two ways", () => {
  for (const k of all) {
    if (!["open", "tree", "share", "short", "queen"].includes(k.kind)) continue;
    for (const wide of [false, true]) assert.ok(solve(setTask(k), wide), JSON.stringify(k));
  }
});

test("a nest opens when the shells count to it, in any order", () => {
  for (const shells of [
    [2, 3],
    [3, 2],
    [2, 2, 2],
    [5, 3],
    [3, 2, 2, 3, 2],
  ]) {
    const first = firstOpen(shells);
    for (let y = 1; y <= first * 2; y++)
      assert.equal(R.openShells(shells, y) === shells.length, y % first === 0, `${shells} in ${y}`);
  }
  // What each shell shows is what it has counted.
  assert.deepEqual(
    [1, 2, 3, 4, 5, 6].map((y) => R.counts([2, 3], y)),
    [
      [1, 0],
      [2, 1],
      [1, 1],
      [2, 2],
      [1, 2],
      [2, 3],
    ],
  );
});

test("splitting: seeds left, seeds short, a 1 is dust, primes never fork", () => {
  for (const n of [
    ...new Set(
      POOLS.TREES.concat(
        POOLS.BIG.map((b) => b[0]),
        POOLS.TWO_TREES.flat(),
      ),
    ),
  ]) {
    for (let a = 1; a <= 12; a++)
      for (let b = 1; b <= 12; b++) {
        const s = setTask(MAKE.tree(n));
        const e = go(s, { type: "split", tree: 0, node: 0, a, b }).find((x) => x.type === "split");
        assert.equal(!!e.ok, a * b === n && a > 1 && b > 1, `${a}x${b} for ${n}`);
        assert.equal(e.how, a * b !== n ? "spill" : a === 1 || b === 1 ? "dust" : "fork");
        if (a * b !== n) assert.equal(e.left, n - a * b);
      }
  }
});

test("frost finds every unfinished pod, and only that pod comes loose", () => {
  const s = setTask(MAKE.tree(12));
  go(s, { type: "split", tree: 0, node: 0, a: 3, b: 4 });
  for (const v of [3, 4]) nestPod(s, v);
  go(s, { type: "close" });
  const e = turn(s).find((x) => x.type === "outcome");
  assert.equal(e.ok, false);
  assert.equal(e.key, "noSeam");
  assert.equal(e.misconception, "factorization-stopped-early");
  go(s, { type: "retry" });
  assert.deepEqual(
    R.leaves(s.world).map((l) => [l.v, l.nest]),
    [
      [3, 0],
      [4, -1],
    ],
  );
  splitAll(s);
  for (const l of R.leaves(s.world).filter((x) => x.nest < 0))
    go(s, { type: "nest", tree: l.tree, node: l.node, nest: 0 });
  go(s, { type: "close" });
  turn(s);
  assert.equal(s.world.ok, 1);
});

test("known wrong ideas get their tag, and others get none", () => {
  const tag = (k, v) => answer(setTask(k), v).misconception;
  assert.equal(tag(MAKE.trio(12), [24, 36, 48]), "factors-multiples-confused");
  assert.equal(tag(MAKE.trio(12), [5, 7, 8]), undefined);
  assert.equal(tag(MAKE.feast([6, 8]), 2), "factors-multiples-confused");
  assert.equal(tag(MAKE.feast([6, 8]), 14), "op-added-instead-of-multiplied");
  assert.equal(tag(MAKE.feast([6, 8]), 48), undefined);
  assert.equal(tag(MAKE.open([2, 5]), 7), "op-added-instead-of-multiplied");
  assert.equal(tag(MAKE.stack([2, 3]), 6), "exponent-as-multiplication");
  const s = setTask(MAKE.short(72));
  const e = go(s, { type: "commit", v: [6, 2] }).find((x) => x.type === "outcome");
  assert.equal(e.misconception, "exponent-as-multiplication");
});

test("the wheel stays locked until numbers are in, and never runs past the year chosen", () => {
  for (const k of all.filter((_, i) => i % 9 === 0)) {
    const s = setTask(k);
    for (let i = 0; i < 400; i++) s.step(i % 3 ? IN.RIGHT : 0);
    go(s, { type: "travel" });
    if (k.kind !== "free") assert.equal(s.world.year, 0, JSON.stringify(k));
  }
  const s = setTask(MAKE.feast([6, 8]));
  answer(s, 10);
  for (let i = 0; i < 300; i++) s.step(IN.RIGHT);
  assert.equal(s.world.year, 10);
});

test("the target year arrives within seconds for the longest wait", () => {
  const s = setTask(MAKE.feast([7, 9]));
  go(s, { type: "commit", v: [999] });
  const t0 = s.tick;
  turn(s);
  assert.ok(s.tick - t0 < 60 * 14, `${(s.tick - t0) / 60} s`);
  const q = setTask(MAKE.trio(12));
  go(q, { type: "commit", v: [2, 3, 4] });
  const t1 = q.tick;
  turn(q);
  assert.ok(q.tick - t1 < 60 * 6);
});

test("a wrong answer never sticks: go back twice, then meet new numbers", () => {
  for (const k of all.filter((_, i) => i % 5 === 0)) {
    if (!["sleeps", "partner", "hide"].includes(k.kind)) continue;
    const bad = NUM.find(
      (s) => !accepted(k).includes(s) && !R.refuse(k, k.broods === 3 ? [s, 98, 97] : [s]),
    );
    const s = setTask(k);
    for (let n = 0; n < 2; n++) {
      answer(s, k.broods === 3 ? [bad, 98, 97] : bad);
      assert.equal(s.world.ok, 0);
      go(s, { type: "retry" });
      assert.equal(s.world.phase, "set");
      assert.equal(s.world.year, 0);
    }
    assert.notDeepEqual(task(s.world), k, "two misses bring other numbers");
    assert.ok(solve(s));
  }
});

test("an answer that was seen on the wheel is not asked again", () => {
  const s = setTask(MAKE.feast([4, 6]));
  const e = answer(s, 24);
  assert.equal(e.vars.shown, 1);
  go(s, { type: "retry" });
  assert.notDeepEqual(task(s.world), MAKE.feast([4, 6]));
});

test("hints: a method, then one step; never an accepted answer; two short sentences", () => {
  for (const lang of ["en", "es"]) {
    const say = (key, v = {}) => {
      const line = STRINGS[lang][key];
      assert.ok(line, `${lang}.${key}`);
      const out = line.replace(/\{(\w+)\}/g, (_, x) => {
        assert.notEqual(v[x], undefined, `${key} needs ${x}`);
        return v[x];
      });
      return out;
    };
    for (const k of all) {
      if (k.kind === "free") continue;
      const good = accepted(k);
      const misses = [];
      if (["sleeps", "partner", "hide"].includes(k.kind))
        for (const s of NUM.slice(0, 60))
          if (!good.includes(s)) misses.push(k.broods === 3 ? [s, 98, 97] : [s]);
      if (["feast", "open"].includes(k.kind))
        for (let y = 1; y < 130; y++) if (!good.includes(y)) misses.push([y]);
      const look = (w, last) => {
        const lines = H.hintLines(w, last, say);
        assert.equal(lines.length, 2);
        for (const line of lines) {
          assert.ok((line.match(/[.?!]/g) || []).length <= 2, line);
          for (const n of line.match(/\d+/g) || [])
            if (good.includes(Number(n)))
              assert.ok(
                printed(k).includes(Number(n)),
                `${n} in "${line}" for ${JSON.stringify(k)}`,
              );
        }
      };
      for (const v of misses) {
        if (R.refuse(k, v)) continue;
        const w = { ...createWorld(0, 1), tasks: [k], at: 0 };
        L.setUp(w);
        R.rules.apply(w, { type: "commit", v }, []);
        const ev = [];
        R.rules.apply(w, { type: "travel" }, ev);
        const e = ev.find((x) => x.type === "outcome");
        say(e.key, e.vars);
        look(w, e);
      }
      if (k.roots || k.kind === "short")
        for (const key of [
          "noSeam",
          "noShare",
          "noShort",
          "noQueenSoon",
          "noQueenSeam",
          "noQueenTwice",
        ])
          look(setTask(k).world, { key, vars: { s: k.a, v: k.n || k.a } });
    }
  }
});

test("a hint about nests and trees names no prime of the answer", () => {
  for (const lang of ["en", "es"])
    for (const key of ["hSeam", "hRing", "hQueen", "hLarger", "hShareStep", "hShort"])
      assert.doesNotMatch(
        STRINGS[lang][key].replace("mayores que 1", "").replace("greater than 1", ""),
        /\d/,
      );
});

test("words: both languages have the same keys and slots, and stay short", () => {
  assert.deepEqual(Object.keys(STRINGS.en).sort(), Object.keys(STRINGS.es).sort());
  for (const key of Object.keys(STRINGS.en)) {
    const slots = (s) => [...new Set(s.match(/\{\w+\}/g) || [])].sort();
    assert.deepEqual(slots(STRINGS.en[key]), slots(STRINGS.es[key]), key);
    for (const lang of ["en", "es"])
      assert.ok((STRINGS[lang][key].match(/[.?!…](\s|$)/g) || []).length <= 2, `${lang}.${key}`);
  }
  assert.equal(CATALOG.length, LEVELS.length);
  for (const c of CATALOG) for (const lang of ["en", "es"]) assert.ok(c.title[lang]);
});

for (let i = 0; i < LEVELS.length; i++)
  test(`level ${i + 1}, ${LEVELS[i].id}: the authored numbers and 500 seeds play to the end`, () => {
    const seen = new Set();
    for (let seed = 0; seed <= 500; seed++) {
      const s = new Simulation(R.rules, createWorld(i, seed + 1, seed));
      const plan = JSON.stringify(s.world.tasks);
      assert.equal(
        plan,
        JSON.stringify(createWorld(i, seed + 1, seed).tasks),
        "a seed always makes the same level",
      );
      seen.add(plan);
      const n = s.world.tasks.length;
      assert.equal(n, LEVELS[i].first.length);
      // Playing is slower than checking: count years on a jump for most seeds.
      const jump = seed % 25 !== 0;
      const ev = [];
      for (let t = 0; t < n; t++) {
        if (jump && ["feast", "sleeps", "partner", "hide", "open"].includes(task(s.world).kind)) {
          const k = task(s.world);
          ev.push(
            ...go(s, {
              type: "commit",
              v: k.broods ? accepted(k).slice(-k.broods) : [accepted(k)[0]],
            }),
            ...go(s, { type: "travel" }),
          );
        } else solve(s, seed % 2 === 1);
        assert.equal(s.world.ok, 1, `seed ${seed}: ${JSON.stringify(task(s.world))}`);
        ev.push(...go(s, { type: "next" }));
      }
      assert.ok(
        ev.some((e) => e.type === "complete"),
        `seed ${seed} completes`,
      );
      assert.equal(s.world.solved, n);
    }
    if (i !== 6) assert.ok(seen.size > 7, `${seen.size} different levels`);
  });

test("rewinding and replaying give the very same world", () => {
  const s = new Simulation(R.rules, createWorld(3, 9, 4));
  const tl = new Timeline(s);
  const start = JSON.stringify(s.world);
  const id = tl.mark("commit", { en: "x", es: "x" }, { type: "commit", v: [5] });
  for (let i = 0; i < 260; i++) tl.step(i % 50 < 40 ? IN.RIGHT : IN.LEFT);
  const later = JSON.stringify(s.world);
  tl.rewindTo(id);
  assert.equal(JSON.stringify(s.world), start);
  tl.mark("commit", { en: "x", es: "x" }, { type: "commit", v: [5] });
  for (let i = 0; i < 260; i++) tl.step(i % 50 < 40 ? IN.RIGHT : IN.LEFT);
  assert.equal(JSON.stringify(s.world), later);
});

test("turning the wheel back shows the same years again", () => {
  const s = setTask(MAKE.trio(24));
  go(s, { type: "commit", v: [2, 3, 5] });
  while (s.world.year < 9) s.step(IN.RIGHT);
  while (s.world.year > 4) s.step(IN.LEFT);
  assert.deepEqual(
    R.sleepsOf(s.world).map((x) => R.awakeAt(task(s.world), x, 4)),
    [true, false, false],
  );
  assert.equal(turn(s).find((e) => e.type === "outcome").vars.at, 0);
});

const count = (list, f) => list.filter(f).length / list.length;
const oddUp = (n) => (n % 2 ? n : n + 1);

test("simple rules without the mathematics are right less than half of the time", () => {
  const owls = POOLS.OWLS.map((p) => MAKE.owl(p));
  const range = (k) => NUM.filter((n) => n >= k.lo && n <= k.hi);
  const odd = (k) => range(k).filter((n) => n % 2);
  // Every place in the range, and in its odd numbers: about a quarter at most.
  const places = {
    lowest: (l) => l[0],
    second: (l) => l[1],
    "middle, down": (l) => l[(l.length - 1) >> 1],
    "middle, up": (l) => l[l.length >> 1],
    "last but one": (l) => l.at(-2),
    highest: (l) => l.at(-1),
  };
  for (const [name, f] of Object.entries(places))
    for (const [of, list] of [
      ["all", range],
      ["odd", odd],
    ]) {
      const rate = count(owls, (k) => accepted(k).includes(f(list(k))));
      assert.ok(rate < 0.3, `${name} of ${of}: ${rate}`);
    }
  for (const n of [5, 7, 11]) assert.ok(count(owls, (k) => accepted(k).includes(n)) < 0.3, `${n}`);
  assert.ok(owls.some((k) => k.owl % 2) && owls.some((k) => k.owl % 2 === 0));
  // Honey: the second year divided by the pots, rounded any way, never gives the sleep.
  for (const [a, b] of POOLS.TWO_FLOWERS.concat(POOLS.SAME_PAIR)) {
    assert.ok(L.potChoices(a, b).length, `${a}, ${b}`);
    for (const pots of L.potChoices(a, b))
      for (const f of [Math.ceil, Math.floor, Math.round])
        for (const p of [pots - 1, pots, pots + 1])
          assert.ok(
            !accepted(MAKE.flowers([a, b], pots)).includes(f(b / p)),
            `${a}, ${b}, ${pots}`,
          );
    assert.ok(!accepted(MAKE.flowers([a, b], L.potsFor(a, b))).includes(b - a), `${a}, ${b}`);
  }
  for (const pool of [POOLS.TWO_FLOWERS, POOLS.SAME_PAIR]) {
    // The smallest divisor of the second year that the honey allows, without a look at the first.
    const rate = count(pool, ([a, b]) => {
      const [good] = accepted(MAKE.flowers([a, b], L.potsFor(a, b)));
      return NUM.find((n) => b % n === 0 && b / n <= L.potsFor(a, b)) === good;
    });
    assert.ok(rate < 0.35, `bump ${rate}`);
    assert.ok(
      count(pool, ([a, b]) => accepted(MAKE.flowers([a, b], L.potsFor(a, b)))[0] === a / 2) < 0.45,
    );
  }
  for (const f of [
    (_, b) => 2 * b,
    (a, b) => (a * b) / 2,
    (_, b) => 3 * b,
    (a, b) => a * b,
    (a, b) => a + b,
  ])
    for (const pool of [POOLS.DUET, POOLS.SAME_PAIR])
      assert.ok(count(pool, ([a, b]) => firstShared(a, b) === f(a, b)) < 0.5, String(f));
  for (const [a, d] of POOLS.PARTNER)
    assert.ok(!accepted(MAKE.partner([a, d])).includes(d / a), `${a}, ${d}`);
  for (const [n, limit] of POOLS.BIG) {
    const deal = [1, 1];
    strip(n).forEach((p, i) => {
      deal[i % 2] *= p;
    });
    assert.ok(Math.max(...deal) > limit, `${n} up to ${limit}`);
  }
  // The authored nights fail them too: the first owl is not beaten by the first odd number.
  for (const f of [
    (k) => 2 * k.c,
    (k) => (k.a * k.b * k.c) / 2,
    (k) => k.a * k.b * k.c,
    (k) => firstShared(k.b, k.c),
  ])
    assert.ok(
      count(POOLS.TRIOS, ([a, b, c]) => accepted(MAKE.table3([a, b, c]))[0] === f({ a, b, c })) <
        0.4,
      String(f),
    );
  const [, one, two] = LEVELS[4].first;
  assert.ok(![one, two].every((k) => accepted(k).includes(oddUp(k.lo))));
});

test("a sleep of 1, and a sleep of the whole year, are no way around the trio", () => {
  assert.equal(R.refuse(MAKE.trio(12), [1, 2, 12]), "badOne");
  assert.equal(R.refuse(MAKE.fussy(20), [2, 4, 20]), "badFussy");
  assert.equal(R.refuse(MAKE.trio(12), [2, 4, 12]), "");
});

test("the wheel past an answer uses the numbers up, and used numbers do not come back", () => {
  for (const k of [MAKE.feast([4, 6]), MAKE.feast([9, 15]), MAKE.open([2, 5])]) {
    const s = setTask(k);
    const [good] = accepted(k);
    go(s, { type: "commit", v: [999] });
    while (s.world.year < good - 1) s.step(IN.RIGHT);
    assert.equal(R.revealed(s.world), false);
    while (s.world.year < good) s.step(IN.RIGHT);
    assert.equal(R.revealed(s.world), true);
  }
  for (let i = 0; i < LEVELS.length; i++)
    LEVELS[i].first.forEach((_, at) => {
      const t = createWorld(i, 1).tasks[at];
      if (t.kind === "free" || t.kind === "short") return;
      const avoid = [JSON.stringify(t)];
      for (let run = 0; run < 60; run++) {
        const w = createWorld(i, run + 1);
        w.at = at;
        L.setUp(w);
        L.renumber(w, run, avoid);
        const now = JSON.stringify(task(w));
        assert.ok(!avoid.includes(now), now);
        if (avoid.length < 4) avoid.push(now);
        assert.equal(w.misses + w.tries + w.shown, 0);
        assert.equal(w.again, 1, "the method stays on offer after new numbers");
      }
    });
});

test("the queen's miss stops at the first song, says why, and keeps the finished tree", () => {
  const s = setTask(MAKE.queen([24, 36]));
  s.world.level = 8;
  s.world.tasks = [MAKE.queen([24, 36])];
  go(s, { type: "nest", tree: 0, node: 0, nest: 0 });
  assert.equal(
    go(s, { type: "nest", tree: 1, node: 0, nest: 0 }).some((e) => e.type === "nest"),
    true,
  );
  splitAll(s);
  go(s, { type: "close" });
  for (let i = 0; i < 400 && s.world.phase === "frost"; i++) s.step(0);
  const seam = s.world.phase === "judged" && s.world.last.key === "noSeam";
  if (seam) {
    assert.equal(s.world.tries, 0, "frost is no guess at the answer");
    go(s, { type: "retry" });
    assert.deepEqual(task(s.world), MAKE.queen([24, 36]));
  }
  // Every prime from both trees: 24 x 36 years.
  const t = setTask(MAKE.queen([24, 36]));
  t.world.level = 8;
  t.world.tasks = [MAKE.queen([24, 36])];
  splitAll(t);
  for (const l of R.leaves(t.world)) go(t, { type: "nest", tree: l.tree, node: l.node, nest: 0 });
  go(t, { type: "close" });
  const e = turn(t).find((x) => x.type === "outcome");
  assert.equal(t.world.year, 72, "the wheel stops where the nest failed");
  assert.equal(e.key, "noQueenTwice");
  assert.equal(e.vars.n, 864);
  go(t, { type: "retry" });
  const k = task(t.world);
  assert.notDeepEqual(k, MAKE.queen([24, 36]));
  assert.ok(k.a === 24 || k.b === 36, "one number stays");
  const kept = k.a === 24 ? 0 : 1;
  assert.ok(
    R.leaves(t.world)
      .filter((l) => l.tree === kept)
      .every((l) => prime(l.v)),
    "with its splits",
  );
  assert.notEqual(firstShared(k.a, k.b), 72);
  for (const l of R.leaves(t.world).filter((x) => x.nest >= 0))
    go(t, { type: "nest", tree: l.tree, node: l.node, nest: -1 });
  assert.ok(solve(t), "and the new pair can be finished");
});

test("after a reload Toad says what is true there and what to do, never that the numbers are new", () => {
  for (const lang of ["en", "es"]) {
    const say = (key, v = {}) => {
      assert.ok(STRINGS[lang][key], `${lang}.${key}`);
      return STRINGS[lang][key].replace(/\{(\w+)\}/g, (_, x) => {
        assert.notEqual(v[x], undefined, `${key} needs ${x}`);
        return v[x];
      });
    };
    for (let i = 0; i < LEVELS.length; i++)
      for (let at = 0; at < LEVELS[i].first.length; at++) {
        const w = createWorld(i, 5);
        w.at = at;
        L.setUp(w);
        const check = (what) => {
          const back = JSON.parse(JSON.stringify(w));
          for (const touch of [false, true]) {
            const line = H.greeting(back, { resumed: true, touch }, say);
            const at_ = `${lang} ${i + 1}.${at + 1} ${what}: ${line}`;
            assert.doesNotMatch(
              line,
              /other numbers|otros números|\bnew\b|nuev|different|another|otro |again,|otra noche/i,
              at_,
            );
            assert.ok((line.match(/[.?!…](\s|$)/g) || []).length <= 2, at_);
            if (what !== "judged")
              assert.match(line, new RegExp(say(H.doNow(back)).slice(0, 12)), at_);
          }
          H.greeting(back, { resumed: false }, say);
        };
        check(w.phase);
        const k = task(w);
        if (k.kind === "free") {
          R.rules.apply(w, { type: "travel" }, []);
          check("judged");
        }
        if (["sleeps", "feast", "partner", "hide", "open"].includes(k.kind)) {
          const v =
            k.broods === 3
              ? [7, 11, 13]
              : k.kind === "hide"
                ? [k.lo]
                : [k.kind === "feast" || k.kind === "open" ? 1 : 2];
          R.rules.apply(w, { type: "commit", v }, []);
          check("wheel");
          R.rules.apply(w, { type: "travel" }, []);
          check("judged");
        }
      }
  }
});

test("the table for three, and the two tables of level 6 in either order", () => {
  const miss = (y) => answer(setTask(MAKE.table3([4, 6, 10])), y);
  assert.equal(miss(60).ok, true);
  assert.equal(miss(12).key, "noFeastTwo");
  assert.equal(miss(20).key, "noFeastTwo");
  assert.equal(miss(18).key, "noFeastOne");
  assert.equal(miss(2).key, "noFeastAsleep");
  assert.equal(miss(120).key, "noFeastLate");
  for (let seed = 1; seed <= 50; seed++)
    assert.deepEqual(
      createWorld(5, seed).tasks,
      LEVELS[5].first,
      "the first play goes from easy to hard",
    );
  let first = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const w = createWorld(5, seed, seed);
    const [a, b] = w.tasks.map((k) => k.a * k.b === firstShared(k.a, k.b));
    assert.notEqual(a, b, "multiplying is right for exactly one of them");
    if (a) first++;
    const n = JSON.parse(JSON.stringify(w));
    L.renumber(n, seed % 7);
    assert.equal(task(n).a * task(n).b === accepted(task(n))[0], a, "new numbers keep the idea");
  }
  assert.ok(first > 140 && first < 260, `${first} of 400`);
});

test("the table for three: over many seeds no one year is the answer more than 15% of the time", () => {
  const N = 4000;
  const drawn = {};
  const fresh = {};
  for (let seed = 1; seed <= N; seed++) {
    const w = createWorld(3, seed, seed);
    const k = w.tasks[1];
    const all = [k.a, k.b, k.c];
    assert.ok(
      all.every((s, i) => s >= 3 && all.every((o, j) => i === j || o % s)),
      `${all}`,
    );
    const [y] = accepted(k);
    assert.ok(y <= 90, `${all} meet in ${y}`);
    drawn[y] = (drawn[y] || 0) + 1;
    // The numbers that come after a miss, too.
    w.at = 1;
    L.setUp(w);
    L.renumber(w, seed % 97, [JSON.stringify(k)]);
    const [z] = accepted(task(w));
    fresh[z] = (fresh[z] || 0) + 1;
  }
  for (const [what, seen] of Object.entries({ drawn, fresh }))
    for (const [y, n] of Object.entries(seen))
      assert.ok(n / N <= 0.15, `${what}: ${y} wins ${n / N}`);
  const top = Math.max(...Object.values(drawn)) / N;
  assert.ok(Object.keys(drawn).length >= 8, `highest ${top}`);
});

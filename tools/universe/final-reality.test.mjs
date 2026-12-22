// The Final Reality: every wheel's task solved again from what is printed on it, with
// arithmetic that is not the game's own; common mistakes played out; a bot that finishes
// all six levels through the real rules, and a guesser that does not.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const at = (p) => fileURLToPath(new URL(`../../math/games/universe/${p}`, import.meta.url));
const game = (p) => import(at(`games/final-reality/${p}`));
const { Simulation } = await import(at("runtime/sim.js"));
const { Timeline } = await import(at("runtime/timeline.js"));
const { createWorld, LEVELS, MAKE, generate } = await game("levels.js");
const M = await game("math.js");
const R = await game("rules.js");
const H = await game("hints.js");
const { machineOf, pulled, starting } = await game("machines.js");
const { STRINGS } = await game("strings.js");
const { CATALOG } = await game("catalog.js");
const known = readFileSync(
  fileURLToPath(new URL("../../data/misconception-labels.json", import.meta.url)),
  "utf8",
);

// ---------- an independent judge: it builds the thing and looks, in whole units ----------
const add = (list) => {
  let n = 0;
  for (const x of list) n += x;
  return n;
};
/** The top train as x-rods and beads, counted car by car, for one value of x. */
const topLength = (k, x) => {
  let n = 0;
  if (k.kind === "packs") for (let i = 0; i < k.k; i++) n += x + k.c;
  else if (k.kind === "split") n = k.A * x + k.B;
  else for (const [r, b] of k.parts) n += r * x + b;
  return n;
};
const works = {
  // Blocks above the beam must fill the gaps under it exactly.
  mean: (k, [v]) => add(k.h.map((h) => h - v)) === 0,
  tower: (k, [v]) => add([...k.h, v].map((h) => h - k.m)) === 0,
  // Same ratio by cross products, gold : teal.
  gear: (k, [v]) => (k.know ? v * k.p[1] === k.n * k.p[0] : k.n * k.p[1] === v * k.p[0]),
  fill: (k, [v]) => 100 * (k.empty ? k.W - v : v) === k.p * k.W,
  mark: (k, [v]) => v * k.W === 100 * k.g,
  box: (k, [h]) => {
    let halves = 0;
    for (let i = 0; i < h; i++) for (let j = 0; j < k.l; j++) halves += k.w2;
    return halves === 2 * k.V;
  },
  sail: (k, [h]) => k.b * h - k.A === k.A,
  // Equal for many values of x, not only one.
  train: (k, [a, b]) =>
    [1, 2, 3, 7, 10].every((x) => topLength(k, x) === (k.kind === "split" ? k.k : 1) * (a * x + b)),
  // The fold line is halfway, and the other number does not change.
  fold: (k, [x, y]) =>
    (k.axis === "x" ? x === k.x : x + k.x === 0) && (k.axis === "y" ? y === k.y : y + k.y === 0),
  chain: (k, [v]) => {
    let n = 0;
    for (let x = Math.min(k.x1, k.x2); x < Math.max(k.x1, k.x2); x++) n++;
    return n === v;
  },
  weigh: (k, [x]) => k.a * x === k.c - k.b,
  rule: (k, v) => k.xs.every((x) => v[0] * x + (k.two ? v[1] : 0) === k.m * x + k.b),
};
const holds = (k, v) => (works[k.kind] || works.train)(k, v);
/** Every setting the dials allow. */
const settings = (k) =>
  M.dials(k).reduce(
    (list, d) => {
      const out = [];
      for (const head of list) for (let n = d.lo; n <= d.hi; n += d.step) out.push([...head, n]);
      return out;
    },
    [[]],
  );
const seeded = (seed) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const fillIn = (lang, key, vars = {}) => {
  const text = STRINGS[lang][key];
  assert.ok(text, `${lang}: no "${key}"`);
  return text.replace(/\{(\w+)\}/g, (_, n) => {
    assert.notEqual(vars[n], undefined, `${lang}.${key}: {${n}} has no value`);
    return String(vars[n]);
  });
};
/** Every word a task can lead to, in both languages. */
const read = (k) => {
  for (const lang of ["en", "es"]) {
    const ask = fillIn(lang, `ask_${H.form(k)}`, H.facts(k));
    assert.ok(ask.split(/\s+/).length <= 13, `too long: ${ask}`);
    for (const key of H.hintKeys(k)) fillIn(lang, key, H.facts(k));
    for (const d of M.dials(k)) fillIn(lang, `d_${d.id}`);
    machineOf(k).labels(k, (key, vars) => fillIn(lang, key, vars));
  }
};

function checkTask(k) {
  const all = settings(k);
  const right = all.filter((v) => holds(k, v));
  assert.equal(right.length, 1, `${JSON.stringify(k)} has ${right.length} answers on its dials`);
  assert.deepEqual(M.answer(k), right[0]);
  assert.notDeepEqual(starting(k), right[0], "a wheel starts on its answer");
  for (const v of all) {
    const j = M.judge(k, v);
    const say = `${JSON.stringify(k)} with ${v}`;
    assert.equal(j.ok, holds(k, v), say);
    for (const lang of ["en", "es"]) fillIn(lang, j.key, j.vars);
    if (j.ok) assert.equal(j.f, 1);
    else {
      assert.ok(Math.abs(j.f - 1) >= 0.119 && j.f >= 0 && j.f <= 1.9, `${say}: turned ${j.f}`);
      assert.notEqual(j.off, 0, `${say}: a miss of nothing`);
      assert.ok(!j.key.endsWith("Ok"), say);
    }
    if (j.tag) assert.ok(known.includes(`"${j.tag}"`), `unknown tag ${j.tag}`);
  }
  read(k);
}

test("the authored wheels have one answer each, and every setting is judged true", () => {
  LEVELS.forEach((_, i) => createWorld(i, 1).tasks.forEach(checkTask));
});

test("300 fresh sets of numbers for each level are solvable and never start solved", () => {
  LEVELS.forEach((lv, i) => {
    const seen = new Set();
    for (let s = 1; s <= 300; s++) {
      const tasks = generate(i, seeded(s * 31 + i));
      assert.equal(tasks.length, 4);
      tasks.forEach((k, q) => {
        assert.equal(M.KINDS[k.kind].unit, lv.units[q]);
        const key = JSON.stringify(k);
        if (!seen.has(key)) checkTask(k);
        seen.add(key);
      });
    }
    assert.ok(seen.size > 60, `${lv.id}: only ${seen.size} different wheels`);
  });
});

test("the tempting mistakes fail in their own way", () => {
  const cases = [
    [MAKE.mean([9, 0, 7, 8]), [8], "meanEmpty"],
    [MAKE.tower([7, 3, 6], 6), [6], "towerSame"],
    [MAKE.gear([4, 6], 0, 8), [10], "gearAdded", "ratio-scaled-additively"],
    [MAKE.gear([6, 4], 1, 12), [14], "gearAdded", "ratio-scaled-additively"],
    [MAKE.fill(40, 30), [30], "fillHigh", "percent-used-as-whole-number"],
    [MAKE.fill(60, 25, 1), [15], "fillFlip"],
    [MAKE.mark(40, 20), [20], "markSame", "percent-used-as-whole-number"],
    [MAKE.sail(6, 8), [4], "sailHalf", "geom-triangle-area-no-half"],
    [MAKE.packs(3, 4), [3, 4], "packsPartial", "algebra-distributive-partial"],
    [MAKE.split(3, 2, 4), [2, 12], "splitPartial", "algebra-distributive-partial"],
    [
      MAKE.mixed([
        [2, 0],
        [0, 5],
        [3, 0],
        [0, 2],
      ]),
      [7, 5],
      "trainOnce",
    ],
    [MAKE.fold(-3, 4, "y"), [-3, 4], "foldStay", "sign-dropped"],
    [MAKE.fold(-3, 4, "y"), [3, -4], "foldSign", "sign-dropped"],
    [MAKE.fold(-3, 4, "y"), [4, 3], "foldSwap", "coord-xy-swapped"],
    [MAKE.chain(-3, 5, 2), [2], "chainSub"],
    [MAKE.weigh(3, -6, 12), [2], "weighLight", "equation-not-inverse-operation"],
    [MAKE.rule(1, 4, [2, 3, 6], 1), [3, 0], "ruleSome"],
  ];
  for (const [k, v, key, tag] of cases) {
    const j = M.judge(k, v);
    assert.equal(j.ok, false);
    assert.equal(j.key, key, `${k.kind} ${v}`);
    assert.equal(j.tag, tag, `${k.kind} ${v}`);
  }
  // Too much turns past the notch, too little stops before it, and a worse miss shows more.
  const f = (n) => M.judge(MAKE.weigh(4, 0, 28), [n]).f;
  assert.ok(f(2) < f(5) && f(5) < 1 && f(8) > 1 && f(10) > f(8));
});

test("a finger on a knob gives back the value it stands for", () => {
  LEVELS.forEach((_, i) => {
    for (const k of createWorld(i, 1).tasks) {
      const m = machineOf(k);
      for (const v of settings(k)) {
        const spots = m.spots(k, v, []);
        spots.forEach((s, q) => {
          // A steep rail leaves its grid early; there the +/- buttons are exact and the knob is near.
          if (k.kind === "rule" && v[0] * 6 + (k.two ? v[1] : 0) > 30) return;
          assert.deepEqual(pulled(k, v, q, s.x + s.w / 2, s.y + s.h / 2), v, `${k.kind} ${v}`);
        });
      }
    }
  });
});

// ---------- bots, through the real rules ----------
const play = (sim, line, choose, limit = 400) => {
  const ev = [];
  const log = [];
  const pump = () => {
    sim.drain(ev);
    log.push(...ev.splice(0));
  };
  for (let n = 0; n < limit && !sim.world.over; n++) {
    const w = sim.world;
    if (w.phase === "hall")
      line.mark("travel", { en: "", es: "" }, { type: "open", i: w.done.lastIndexOf(0) });
    else if (w.phase === "won") line.mark("travel", { en: "", es: "" }, { type: "leave" });
    else if (R.free(w))
      line.mark("commit", { en: "", es: "" }, { type: "commit", v: choose(R.task(w), w) });
    pump();
    for (
      let i = 0;
      i < R.WHOLE && !["hall", "set", "won", "miss"].includes(sim.world.phase) && !sim.world.over;
      i++
    )
      line.step(0);
    pump();
    if (sim.world.phase === "miss" && choose.once) break;
  }
  return log;
};
const start = (index, run = 0) => {
  const sim = new Simulation(R.rules, createWorld(index, 7, run));
  return [sim, new Timeline(sim)];
};
/** Finds the right setting by the independent judge only. */
const solve = (k) => settings(k).find((v) => holds(k, v));

test("a bot finishes every level, in any order of wheels, with authored and new numbers", () => {
  LEVELS.forEach((lv, i) => {
    for (const run of [0, 5, 99]) {
      const [sim, line] = start(i, run);
      const log = play(sim, line, solve);
      assert.ok(
        log.some((e) => e.type === "complete"),
        `${lv.id} did not finish`,
      );
      assert.equal(log.filter((e) => e.type === "outcome" && e.ok).length, 4);
      assert.equal(sim.world.t, R.endAt(sim.world));
      const before = JSON.stringify(sim.world);
      assert.equal(before, JSON.stringify(JSON.parse(before)));
    }
  });
});

test("a miss costs nothing: the same wheel, the same numbers, and the lever is free at once", () => {
  LEVELS.forEach((_, i) => {
    const [sim, line] = start(i);
    const tasks = JSON.stringify(sim.world.tasks);
    let turn = 0;
    const log = play(sim, line, (k) => (turn++ % 2 ? solve(k) : starting(k)));
    assert.equal(sim.world.over, 1);
    assert.equal(log.filter((e) => e.type === "outcome" && !e.ok).length, 4);
    assert.deepEqual(sim.world.misses, [1, 1, 1, 1]);
    assert.equal(JSON.stringify(sim.world.tasks), tasks);
  });
});

test("illegal acts do nothing", () => {
  const [sim] = start(0);
  const w = sim.world;
  const before = JSON.stringify(w);
  for (const v of [[-1], [99], [2.5], [], ["5"], [5, 5], null])
    R.rules.apply(w, { type: "commit", v }, []);
  R.rules.apply(w, { type: "open", i: 9 }, []);
  R.rules.apply(w, { type: "skip" }, []);
  assert.equal(JSON.stringify(w), before);
  R.rules.apply(w, { type: "commit", v: [5] }, []);
  const running = JSON.stringify(w);
  R.rules.apply(w, { type: "commit", v: [6] }, []);
  R.rules.apply(w, { type: "leave" }, []);
  assert.equal(JSON.stringify(w), running, "the machine can be changed while it runs");
});

test("guessing rarely gets four wheels", () => {
  const r = seeded(12);
  let first = 0;
  let clean = 0;
  const tries = 3000;
  for (let n = 0; n < tries; n++) {
    const tasks = createWorld(n % 6, 7, n + 1).tasks;
    const hits = tasks.filter((k) => {
      const all = settings(k);
      return holds(k, all[Math.floor(r() * all.length)]);
    }).length;
    first += hits;
    if (hits === 4) clean++;
  }
  assert.ok(
    first / (tries * 4) < 0.12,
    `a guess is right ${((100 * first) / tries / 4).toFixed(1)}% of the time`,
  );
  assert.equal(clean, 0);
});

// ---------- words, levels, colours ----------
test("both languages say everything, with the same blanks", () => {
  const blanks = (s) => [...new Set(s.match(/\{\w+\}/g) || [])].sort().join();
  assert.deepEqual(Object.keys(STRINGS.en).sort(), Object.keys(STRINGS.es).sort());
  for (const key of Object.keys(STRINGS.en))
    assert.equal(blanks(STRINGS.en[key]), blanks(STRINGS.es[key]), key);
});

test("the two core levels keep their ids, and the rest are extra", () => {
  assert.deepEqual(
    CATALOG.map((l) => l.id),
    LEVELS.map((l) => l.id),
  );
  assert.deepEqual(
    CATALOG.filter((l) => !l.extra).map((l) => l.id),
    ["the-unraveling", "encore"],
  );
  CATALOG.forEach((l, i) => assert.equal(!!l.extra, !!LEVELS[i].extra));
  const kinds = new Map();
  LEVELS.forEach((l) =>
    l.units.forEach((u, q) => kinds.set(u, (kinds.get(u) || new Set()).add(l.slots[q]))),
  );
  for (let u = 2; u <= 9; u++) assert.ok(kinds.get(u).size >= 2, `unit ${u} has one kind of fault`);
});

test("no violet, indigo or purple in the game's own colours, and no leftovers of the old game", () => {
  const dir = at("games/final-reality/");
  for (const f of readdirSync(dir)) {
    const src = readFileSync(dir + f, "utf8");
    assert.ok(src.split("\n").length <= 750, `${f} is too long`);
    for (const [hex] of src.matchAll(/#[0-9a-f]{6}\b/gi)) {
      const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
      const [hi, lo] = [Math.max(r, g, b), Math.min(r, g, b)];
      if (hi - lo < 28) continue;
      const hue =
        (60 *
          (hi === r
            ? ((g - b) / (hi - lo) + 6) % 6
            : hi === g
              ? (b - r) / (hi - lo) + 2
              : (r - g) / (hi - lo) + 4)) %
        360;
      assert.ok(hue < 235 || hue > 335, `${f}: ${hex} is hue ${hue.toFixed(0)}`);
    }
    assert.ok(!/Engine|FLOOR|shield/.test(src), `${f} still speaks of the old game`);
  }
});

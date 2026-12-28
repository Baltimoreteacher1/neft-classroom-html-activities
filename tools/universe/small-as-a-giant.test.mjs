// Small as a Giant: every level recomputed from its published numbers alone,
// wrong ideas checked against the house, and a bot that plays all fifteen levels.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const at = (p) => fileURLToPath(new URL(`../../math/games/universe/${p}`, import.meta.url));
const { IN, Simulation } = await import(at("runtime/sim.js"));
const { Timeline } = await import(at("runtime/timeline.js"));
const { createWorld, LEVELS, HOME, setTarget, U } = await import(
  at("games/small-as-a-giant/levels.js")
);
const M = await import(at("games/small-as-a-giant/math.js"));
const R = await import(at("games/small-as-a-giant/rules.js"));
const { STRINGS } = await import(at("games/small-as-a-giant/strings.js"));
const H = await import(at("games/small-as-a-giant/hints.js"));
const labels = (
  await import(fileURLToPath(new URL("../../data/misconception-labels.json", import.meta.url)), {
    with: { type: "json" },
  })
).default;

const { num } = M;
const sim = (level, seed = 1) => new Simulation(R.rules, createWorld(level, seed));
const idle = (s, n, mask = 0) => {
  const ev = [];
  for (let i = 0; i < n; i++) {
    s.step(mask);
    s.drain(ev);
  }
  return ev;
};
const range = (pick) => (Array.isArray(pick) ? pick : [pick, pick]);

// ---------- an independent solver: whole hundredths only, no game math ----------
// Percents are typed with at most two decimals; a size is kept as a BigInt fraction.
const B = (x) => BigInt(Math.round(x * 100)); // a number in hundredths
const mul = (p, [n, d]) => {
  const N = B(p) * n;
  const D = 10000n * d;
  return [N, D]; // p% of n/d, in cm
};
const inside = ([n, d], lo, hi) => n * 100n >= B(lo) * d && n * 100n <= B(hi) * d;
const cm = (x) => [B(x), 100n];

test("exact entry: equivalents are one value, and junk is refused", () => {
  for (const [a, b] of [
    ["30", "30%"],
    ["30", "30.0"],
    ["30", "30,00"],
    ["30", " 30 "],
    ["22.5", "22,50"],
    [".5", "0.5"],
    ["70", "070"],
    ["70", "70 cm"],
  ])
    assert.deepEqual(M.parseEntry(a), M.parseEntry(b), `${a} and ${b}`);
  for (const bad of ["", "0", "0.00", "-5", "1/2", "abc", "1e3", "1.234", "5.5.5", "999999"])
    assert.equal(M.parseEntry(bad), null, bad);
});

test("a part of one whole can be a fraction or a decimal, point or comma", () => {
  for (const [a, b] of [
    ["3/8", "0.375"],
    ["6/16", "3/8"],
    ["0,35", ".35"],
    [" 5 / 4 ", "1.25"],
    ["0.350", "7/20"],
  ])
    assert.deepEqual(M.parsePart(a), M.parsePart(b), `${a} and ${b}`);
  assert.equal(num(M.parsePart("3/8")), 37.5);
  for (const bad of ["", "0", "3/0", "0/4", "1/2/3", "3/", "abc", "-1/2"])
    assert.equal(M.parsePart(bad), null, bad);
  assert.equal(M.parseEntry("3/8"), null, "a percent dial does not read fractions");
});

// ---------- every level, every pool entry ----------
/** The published numbers of a room for pool entry k, straight from the level data. */
function asked(spec, k) {
  const pick = spec.pool[k];
  const g = spec.gate;
  const cmOf = (kind) => spec.things.find((t) => t.kind === kind).cm;
  if (g.type === "plank") {
    const [n, d] = pick.f || [B(pick.d ? pick.d * 100 : pick.p), 10000];
    return { exact: [BigInt(n) * B(cmOf(g.of)), BigInt(d) * 100n] };
  }
  if (g.rungOf)
    return {
      exact: [
        BigInt(pick) * B(cmOf(g.rungOf)),
        BigInt(spec.things.find((t) => t.kind === g.rungOf).rungs) * 100n,
      ],
    };
  const [lo, hi] = range(pick);
  return { lo, hi };
}
const hits = (size, q) =>
  q.exact ? size[0] * q.exact[1] === q.exact[0] * size[1] : inside(size, q.lo, q.hi);
const accepted = [];

test("levels recomputed independently: every number in every pool can be reached by a typed value", () => {
  assert.equal(LEVELS.length, 15);
  LEVELS.forEach((L) => {
    L.rooms.forEach((spec, i) => {
      const next = L.rooms[i + 1];
      const glass = spec.gate.type === "mirror" ? spec.gate.pct : 0;
      const from = glass ? next : spec;
      if (spec.gate.type === "bar") return;
      from.pool.forEach((_, k) => {
        const q = asked(from, k);
        const name = `${L.id} room ${i + 1} entry ${k + 1}`;
        const home = [BigInt(HOME), 1n];
        const things = spec.things.filter((t) => t.kind !== "mirror");
        for (const t of things) {
          const finals = [];
          const inOne = t.dial === "one";
          for (let v = 1; v <= 99999; v++) {
            const x = v / 100;
            if (t.kind === "pot" ? x > 420 : (x * t.cm) / 100 > 420) break;
            let size = t.kind === "pot" ? mul(t.pct, cm(x)) : mul(x, cm(t.cm));
            if (glass) size = mul(glass, size);
            if (hits(size, q)) finals.push(inOne ? x / 100 : x);
          }
          assert.ok(finals.length, `${name}: ${t.kind} offers no answer`);
          if (from.gate.type !== "span") assert.equal(finals.length, 1, `${name}: one exact value`);
          if (k === 0)
            accepted.push(
              `${L.id} room ${i + 1} ${t.kind}: ${finals.length > 1 ? `${finals[0]}..${finals.at(-1)}` : finals[0]}`,
            );
        }
        if (things.length) assert.ok(!hits(home, q), `${name}: the doormat size is an answer`);
      });
      if (spec.linked && spec.things.every((t) => t.kind === "mirror")) {
        const before = L.rooms[i - 1];
        spec.pool.forEach((to, k) => {
          const p = (to / before.pool[k]) * 100;
          assert.ok(
            Math.abs(p * 100 - Math.round(p * 100)) < 1e-6,
            `${L.id} room ${i + 1}: ${before.pool[k]} to ${to} needs ${p}%`,
          );
          if (k === 0) accepted.push(`${L.id} room ${i + 1} mirror: ${p}`);
        });
      }
    });
  });
});

test("door bars: the part is a number a student can type, and the beam or handle settles the choice", () => {
  let compared = 0;
  LEVELS.forEach((L) =>
    L.rooms.forEach((spec, i) => {
      if (spec.gate.type !== "bar" || spec.things[0].kind === "mirror") return;
      const bigger = new Set();
      spec.pool.forEach((e, k) => {
        const parts = spec.things.map((t, j) => (B(e.pcts[j]) * B(t.cm)) / 10000n); // in hundredths of a cm
        spec.things.forEach((t, j) =>
          assert.equal((B(e.pcts[j]) * B(t.cm)) % 10000n, 0n, `${L.id} room ${i + 1}: ${t.kind}`),
        );
        const ok = parts.filter((v) => (!e.hi || v <= B(e.hi)) && (!e.lo || v >= B(e.lo)));
        if (e.hi || e.lo) {
          compared++;
          assert.equal(ok.length, 1, `${L.id} room ${i + 1} entry ${k + 1}: exactly one fits`);
          bigger.add(e.pcts[parts.indexOf(ok[0])] === Math.max(...e.pcts));
        } else assert.equal(ok.length, parts.length);
        if (k === 0)
          accepted.push(
            `${L.id} room ${i + 1}: ${parts.map((v, j) => `${spec.things[j].kind} ${Number(v) / 100}`).join(", ")}${e.hi || e.lo ? ` (fits: ${Number(ok[0]) / 100})` : ""}`,
          );
      });
      if (bigger.size)
        assert.equal(
          bigger.size,
          2,
          `${L.id} room ${i + 1}: always the bigger, or always the smaller, percent`,
        );
    }),
  );
  assert.ok(compared >= 8);
  console.log(`accepted at the authored numbers:\n  ${accepted.join("\n  ")}`);
});

// ---------- a bot that plays with the keys ----------
function walk(s, to, feet = 0, limit = 6000) {
  const ev = [];
  for (let i = 0; i < limit; i++) {
    const w = s.world;
    const x = R.centerCm(w);
    const f = R.feetCm(w);
    const h = R.tall(w);
    const tol = Math.max(1.2, h * 0.06);
    if (w.done) return ev;
    if (
      !w.morph &&
      !w.dive &&
      !w.hold &&
      w.climb < 0 &&
      w.p.ground &&
      Math.abs(x - to) < tol &&
      Math.abs(f - feet) < 1
    )
      return ev;
    let m = 0;
    if (Math.abs(x - to) >= tol * 0.6) m = x < to ? IN.RIGHT : IN.LEFT;
    if (f < feet - 1 && Math.abs(x - to) < 34 && i % 40 < 26) m |= IN.JUMP;
    if (f > feet + 1 && w.p.ground) m |= IN.DOWN;
    s.step(m);
    s.drain(ev);
  }
  throw new Error(
    `bot stuck at ${R.centerCm(s.world).toFixed(1)}, ${R.feetCm(s.world).toFixed(1)} on the way to ${to}, ${feet}`,
  );
}
/** Walk to a thing, wait until landed, borrow. */
function borrow(s, room, thing, value) {
  const t = s.world.rooms[room].things[thing];
  walk(s, t.x, t.up);
  s.apply({ type: "borrow", room, thing, value: String(value), claim: "" });
  return idle(s, 250);
}
/** Push right through the arch, or into it. */
function pushOn(s, room) {
  const ev = [];
  const g = s.world.rooms[room].gate;
  for (let i = 0; i < 9000; i++) {
    const w = s.world;
    if (w.done || (w.rooms[room].solved && R.centerCm(w) > g.x + g.thick + 1 && !w.morph))
      return ev;
    if (ev.some((e) => e.type === "outcome" && !e.ok)) return ev;
    s.step(IN.RIGHT);
    s.drain(ev);
  }
  throw new Error(
    `never through the arch of room ${room}: at ${R.centerCm(s.world).toFixed(1)} of ${g.x}`,
  );
}
const outcome = (ev) => ev.find((e) => e.type === "outcome");

const PLAYS = {
  "4-1-meet": [
    [0, "60"],
    [0, "70"],
    [0, "30"],
  ],
  "4-1-stretch": [
    [1, "13"],
    [0, "300"],
    [1, "120"],
  ],
  "4-1-catch": [
    [0, "70"],
    [1, "120"],
    [1, "36"],
  ],
  "4-2-meet": [
    [0, "75"],
    [1, "84"],
    [0, "37.5"],
  ],
  "4-2-stretch": [
    [0, "9/20"],
    [0, "28"],
    [1, "0,48"],
  ],
  "4-2-catch": [
    [0, "60"],
    [1, "2.4"],
    [1, "3/5"],
  ],
  "4-3-meet": [
    [0, "74"],
    [1, "69"],
    [0, "16"],
  ],
  "4-3-mirror": [
    [0, "27"],
    [0, "42"],
    [0, "17"],
    [0, "200"],
  ],
  "4-3-catch": [
    [0, "75"],
    [0, "80"],
    [1, "125"],
  ],
  "4-4-meet": [
    [0, "28"],
    [1, "36"],
    [0, "60"],
  ],
  "4-4-stretch": [
    [1, "56"],
    [1, "55"],
    [0, "50"],
    [0, "60"],
  ],
  "4-4-catch": [
    [0, "24"],
    [1, "30"],
    [0, "6"],
  ],
  "4-5-meet": [
    [0, "120"],
    [1, "270"],
    [1, "96"],
  ],
  "4-5-stretch": [
    [0, "60"],
    [1, "24"],
    [0, "150"],
    [0, "120"],
  ],
  "4-5-catch": [
    [0, "70"],
    [1, "200"],
    [0, "150"],
    [-1, ""],
  ],
};
const LV = Object.fromEntries(LEVELS.map((l, i) => [l.id, i]));
LEVELS.forEach((L, level) => {
  test(`bot finishes ${L.id}`, () => {
    const plan = PLAYS[L.id];
    assert.equal(plan.length, L.rooms.length);
    const s = sim(level);
    const all = [];
    for (const [room, [thing, value]] of plan.entries()) {
      if (thing >= 0) all.push(...borrow(s, room, thing, value));
      const ev = pushOn(s, room);
      all.push(...ev);
      assert.ok(
        s.world.rooms[room].solved,
        `room ${room} with ${value}: ${JSON.stringify(outcome(ev))}`,
      );
    }
    all.push(...walk(s, s.world.exit + 4), ...idle(s, 300));
    assert.equal(s.world.done, 1);
    assert.equal(all.filter((e) => e.type === "complete").length, 1);
    assert.ok(all.some((e) => e.type === "outcome" && e.ok));
  });
});

test("the second choice in every two-thing room works as well", () => {
  const s = sim(1);
  borrow(s, 0, 0, "4"); // 6.4 cm: rings the bell and still small enough for the thread
  pushOn(s, 0);
  walk(s, s.world.ropes[0].x);
  idle(s, 900, IN.UP);
  assert.ok(R.feetCm(s.world) >= 43.9, "the thread takes a small Tuck up");
  s.apply({ type: "borrow", room: 1, thing: 1, value: "120" });
  idle(s, 230);
  pushOn(s, 1);
  assert.equal(s.world.rooms[1].solved, 1);
  borrow(s, 2, 0, "75");
  pushOn(s, 2);
  assert.equal(s.world.rooms[2].solved, 1);
});

// ---------- wrong ideas ----------
const tryOne = (level, room, thing, value, before) => {
  const s = sim(level);
  for (const b of before || []) {
    borrow(s, ...b);
    pushOn(s, b[0]);
  }
  const ev = borrow(s, room, thing, value);
  return { s, out: outcome(ev) || outcome(pushOn(s, room)) };
};
test("each lesson's mistakes are met by the house and named", () => {
  const Z = "percent-scale-off-by-100";
  const N = "percent-used-as-whole-number";
  const A = "ratio-scaled-additively";
  const D = "decimal-place-value";
  const mug = [[0, 0, "60"]];
  const cases = [
    ["0.7 for 70%", "4-1-meet", 1, 0, "0.7", "whyHundred", Z, mug],
    ["the height typed as a percent", "4-1-meet", 1, 0, "35", "whyCm", N, mug],
    ["7 out of 10 read as 7%", "4-1-meet", 1, 0, "7", "whyTenth", undefined, mug],
    ["added instead of scaled", "4-1-meet", 1, 0, "85", "whyAdd", A, mug],
    ["no idea in particular, too tall", "4-1-meet", 0, 0, "93", "tall", undefined],
    ["no idea in particular, too short", "4-1-meet", 1, 0, "61", "short", undefined, mug],
    [
      "past the ceiling",
      "4-1-meet",
      2,
      0,
      "300",
      "roof",
      undefined,
      [
        [0, 0, "60"],
        [1, 0, "70"],
      ],
    ],
    ["10 typed without a thought", "4-1-stretch", 0, 0, "10", "tall", undefined],
    [
      "only the extra part",
      "4-1-stretch",
      2,
      1,
      "20",
      "whyExtra",
      undefined,
      [
        [0, 0, "4"],
        [1, 0, "300"],
      ],
    ],
    ["rung 7 read as 7%", "4-1-catch", 0, 0, "7", "whyRung", undefined],
    [
      "rung 3 of 5 read as 30%",
      "4-1-catch",
      2,
      0,
      "30",
      "whyRungTen",
      undefined,
      [
        [0, 0, "70"],
        [1, 0, "30"],
      ],
    ],
    ["0.35 read as 3.5%", "4-2-meet", 1, 0, "3.5", "whyPlace", D, [[0, 0, "75"]]],
    [
      "the right part of the wrong thing",
      "4-2-meet",
      1,
      1,
      "35",
      "whyOtherWhole",
      undefined,
      [[0, 0, "75"]],
    ],
    ["45 on a dial that reads parts of 1", "4-2-stretch", 0, 0, "45", "whyWholes", Z],
    ["4.5 on a dial that reads parts of 1", "4-2-stretch", 0, 0, "4.5", "whyPlaceOne", D],
    ["3/5 read as 35%", "4-2-catch", 0, 0, "35", "whyDigits", undefined],
    ["0.6 read as 6%", "4-2-catch", 1, 0, "6", "whyPlace", D, [[0, 0, "60"]]],
    ["taller than Bo, no idea in particular", "4-2-catch", 0, 0, "71", "tiltBo", undefined],
    ["shorter than Bo, no idea in particular", "4-2-catch", 0, 0, "52", "tiltTuck", undefined],
    [
      "mirror read as the last thing",
      "4-3-mirror",
      1,
      0,
      "11.3",
      "whyOldWhole",
      undefined,
      [[0, 0, "27"]],
    ],
    [
      "still measuring from the broom",
      "4-3-catch",
      1,
      0,
      "60",
      "whyOldWhole",
      undefined,
      [[0, 0, "75"]],
    ],
    [
      "put 20% back on",
      "4-3-catch",
      2,
      0,
      "120",
      "whyBack",
      undefined,
      [
        [0, 0, "75"],
        [1, 0, "80"],
      ],
    ],
    ["30 times 80", "4-4-catch", 0, 0, "2400", "whyBarHundred", Z],
    ["percent as centimeters", "4-4-catch", 0, 0, "30", "whyBarCm", N],
    ["take 40 from 150", "4-4-catch", 1, 0, "110", "whyBarMinus", A, [[0, 0, "24"]]],
    ["the part left over", "4-4-catch", 0, 0, "56", "whyBarRest", undefined],
    [
      "4% as 4 tenths",
      "4-4-catch",
      2,
      0,
      "60",
      "whyBarTen",
      D,
      [
        [0, 0, "24"],
        [1, 0, "60"],
      ],
    ],
    ["the whole thing", "4-4-meet", 0, 0, "80", "whyBarWhole", undefined],
    ["a bar too low, no idea in particular", "4-4-meet", 0, 0, "20", "barLow", undefined],
    ["a bar too high, no idea in particular", "4-4-meet", 0, 0, "33", "barHigh", undefined],
    ["right bar, wrong choice: the beam", "4-4-stretch", 0, 0, "60", "beam", undefined],
    [
      "right bar, wrong choice: the handle",
      "4-4-stretch",
      1,
      0,
      "50",
      "handle",
      undefined,
      [[0, 1, "56"]],
    ],
    ["part times percent", "4-5-catch", 0, 0, "25.2", "whyTimes", undefined],
    [
      "part times percent, over 100",
      "4-5-catch",
      1,
      0,
      "108",
      "whyTimesOver",
      undefined,
      [[0, 0, "70"]],
    ],
    ["part divided by the bare percent", "4-5-catch", 0, 0, "0.7", "whyHundredPot", Z],
    ["the whole is the part", "4-5-catch", 0, 0, "42", "whySame", undefined],
    ["a stalk past the ceiling", "4-5-catch", 0, 0, "4200", "stalkRoof", undefined],
  ];
  for (const [name, id, room, thing, value, key, tag, before] of cases) {
    const { s, out } = tryOne(LV[id], room, thing, value, before);
    assert.ok(out && !out.ok, `${name}: no failure`);
    assert.equal(out.key, key, name);
    assert.equal(out.misconception, tag, name);
    for (const lang of ["en", "es"]) assert.ok(STRINGS[lang][key], `${key} in ${lang}`);
    if (tag) assert.ok(JSON.stringify(labels).includes(`"${tag}"`), `${tag} is a site label`);
    // Recovery: the doormat gives everything back.
    const group = s.world.rooms[room].group;
    s.apply({ type: "doormat", room });
    assert.equal(num(s.world.size), HOME);
    for (const r of s.world.rooms)
      if (r.group === group)
        assert.ok(!r.solved && !r.gate.bar && r.things.every((t) => !t.spent), name);
  }
});

test("a linked chain keeps exact numbers when it is renumbered, even halfway", () => {
  const level = LV["4-3-catch"];
  for (let salt = 1; salt < 12; salt++) {
    const s = sim(level, salt * 77);
    s.apply({ type: "renumber", salt, all: 1 });
    const t = s.world.rooms.map((r) => num(r.gate.hi));
    assert.deepEqual(
      t,
      LEVELS[level].rooms.map((r) => r.pool[s.world.rooms[0].pick]),
    );
    borrow(s, 0, 0, String((t[0] / 80) * 100));
    pushOn(s, 0);
    assert.equal(s.world.rooms[0].solved, 1);
    s.apply({ type: "renumber", salt, room: 1 });
    const to = num(s.world.rooms[1].gate.hi);
    assert.notEqual(to, t[1]);
    const p = (to / t[0]) * 100;
    borrow(s, 1, 0, String(Math.round(p * 100) / 100));
    pushOn(s, 1);
    assert.equal(s.world.rooms[1].solved, 1, `${t[0]} to ${to} with ${p}%`);
  }
});

test("a bar left by the last try does not open the door, and a bar through the roof leaves a window", () => {
  const s = sim(LV["4-4-meet"]);
  borrow(s, 0, 0, "2800");
  assert.equal(s.world.rooms[0].hole, 1);
  assert.equal(s.world.rooms[0].gate.bar, null);
  assert.equal(num(s.world.size), HOME, "Tuck did not change");
  assert.ok(!idle(s, 900, IN.RIGHT).some((e) => e.type === "opened"));
});

test("round numbers typed without thought rarely open anything", () => {
  const round = [
    "10",
    "20",
    "25",
    "30",
    "40",
    "50",
    "60",
    "75",
    "80",
    "90",
    "100",
    "120",
    "150",
    "200",
  ];
  LEVELS.forEach((L, level) => {
    let n = 0;
    let hit = 0;
    L.rooms[0].things.forEach((_t, j) => {
      for (const v of round) {
        const s = sim(level);
        n++;
        s.apply({ type: "borrow", room: 0, thing: j, value: v });
        if (!idle(s, 260).some((e) => e.type === "outcome" && !e.ok)) pushOn(s, 0);
        if (s.world.rooms[0].solved) hit++;
      }
    });
    assert.ok(hit / n <= 0.1, `${L.id}: ${hit} of ${n} round numbers open the first arch`);
    const s = sim(level);
    s.apply({ type: "borrow", room: 0, thing: 0, value: "10" });
    if (!idle(s, 260).some((e) => e.type === "outcome" && !e.ok)) pushOn(s, 0);
    assert.equal(s.world.rooms[0].solved, 0, `${L.id}: 10 opens the first arch`);
  });
});

test("the number on the first arch is never itself the answer", () => {
  for (const L of LEVELS) {
    const spec = L.rooms[0];
    if (spec.gate.type === "bar" || spec.gate.type === "plank" || spec.gate.rungOf) continue;
    spec.pool.forEach((pick, k) => {
      const [lo, hi] = range(pick);
      for (const t of spec.things)
        for (const v of [lo, hi, Math.round((lo + hi) / 2)])
          assert.ok(
            !hits(t.kind === "pot" ? mul(t.pct, cm(v)) : mul(v, cm(t.cm)), asked(spec, k)),
            `${L.id} ${t.kind}: typing ${v} opens it`,
          );
    });
  }
});

test("a wrong first size really spoils the second, and the draft leads back", () => {
  const s = sim(1);
  borrow(s, 0, 0, "4");
  pushOn(s, 0);
  borrow(s, 1, 0, "250"); // 50 cm: short of 60
  assert.equal(outcome(pushOn(s, 1)).ok, false);
  s.apply({ type: "doormat", room: 1 });
  assert.equal(s.world.at, 0);
  assert.equal(s.world.rooms[0].solved, 0);
  borrow(s, 0, 0, "4");
  pushOn(s, 0);
  borrow(s, 1, 0, "300");
  pushOn(s, 1);
  assert.equal(s.world.rooms[1].solved, 1);
});

test("no arch opens for doormat size or a size left over", () => {
  LEVELS.forEach((L, level) => {
    const s = sim(level);
    const ev = idle(s, 1500, IN.RIGHT);
    assert.ok(
      !ev.some((e) => e.type === "opened"),
      `${L.id} opens for a Tuck who borrowed nothing`,
    );
  });
  const s = sim(0);
  borrow(s, 0, 0, "60");
  pushOn(s, 0);
  const ev = idle(s, 1500, IN.RIGHT);
  assert.ok(!ev.some((e) => e.type === "opened"));
  assert.ok(ev.some((e) => e.type === "say" && e.key === "needSize"));
});

test("two trips to the doormat change the numbers and keep the idea", () => {
  const s = sim(0);
  borrow(s, 0, 0, "60");
  pushOn(s, 0);
  const before = num(s.world.rooms[1].gate.hi);
  for (let i = 0; i < 2; i++) {
    borrow(s, 1, 0, "10");
    s.apply({ type: "doormat", room: 1 });
  }
  const after = num(s.world.rooms[1].gate.hi);
  assert.notEqual(after, before);
  assert.ok(LEVELS[0].rooms[1].pool.includes(after));
  const lintel = s.world.solids[s.world.rooms[1].gate.lintel];
  assert.equal(-(lintel.y + lintel.h) / U, after, "the wall is drawn and solid at the new height");
});

test("handling really changes with size", () => {
  assert.ok(
    R.jumpHeight(3) / 3 > 2.5 && R.jumpHeight(300) / 300 < 0.6,
    "fluff leaps, furniture hops",
  );
  const f3 = { ...R.feelFor(3) };
  const f300 = { ...R.feelFor(300) };
  assert.ok(f300.friction > f3.friction && f300.accel / f300.run < f3.accel / f3.run);
});

test("a mirror chain stays exact", () => {
  const a = M.percentOf(M.frac(44), M.percentOf(M.frac(27), M.frac(198)));
  assert.deepEqual([a.n, a.d], [29403, 1250]); // 198 x 0.27 x 0.44 = 23.5224
});

test("rewind, branch and replay reproduce the same world", () => {
  const s = sim(0);
  const tl = new Timeline(s);
  const play = (n, m) => {
    for (let i = 0; i < n; i++) tl.step(m);
  };
  play(70, IN.RIGHT);
  tl.mark("thing", { en: "a", es: "a" }, { type: "borrow", room: 0, thing: 0, value: "90" });
  play(300, 0);
  play(200, IN.RIGHT);
  const first = tl.head;
  const hash = s.hash();
  tl.rewindTo(first);
  tl.mark("thing", { en: "b", es: "b" }, { type: "borrow", room: 0, thing: 0, value: "60" });
  play(700, IN.RIGHT);
  assert.equal(s.world.rooms[0].solved, 1);
  const r = tl.replay(first);
  while (r.pump());
  assert.equal(s.hash(), hash);
  assert.ok(r.verify());
  r.end();
  assert.equal(typeof JSON.stringify(s.world), "string");
});

test("both languages say the same things, in two sentences at most", () => {
  const { en, es } = STRINGS;
  assert.deepEqual(Object.keys(en).sort(), Object.keys(es).sort());
  const vars = (t) => (t.match(/\{\w+\}/g) || []).map((x) => x.toLowerCase()).sort();
  for (const k of Object.keys(en)) {
    if (!/^h1Thing/.test(k) && k !== "useHint")
      assert.deepEqual([...new Set(vars(en[k]))], [...new Set(vars(es[k]))], k);
    if (k === "moveHint") continue;
    for (const t of [en[k], es[k]])
      assert.ok((t.match(/[.!?]+(\s|$)/g) || []).length <= 2, `${k}: ${t}`);
    assert.ok(!/[—]/.test(en[k] + es[k]), k);
  }
});

// ---------- what the independent tester found ----------
const speak =
  (lang) =>
  (key, v = {}) => {
    assert.ok(STRINGS[lang][key], `${key} in ${lang}`);
    const t = STRINGS[lang][key].replace(/\{(\w+)\}/g, (_, k) => {
      assert.ok(
        v[k] !== undefined && !/NaN|undefined/.test(String(v[k])),
        `${key} in ${lang} has no ${k}`,
      );
      return v[k];
    });
    return t;
  };
const kindOf = (t) =>
  t.carved ? "part" : t.kind === "pot" ? "pot" : t.kind === "mirror" ? "mirror" : "thing";
/** Every way to stand in front of a console: each pool entry, each thing, and how Tuck got here. */
function* consoles() {
  for (const [level, L] of LEVELS.entries())
    for (const [i, spec] of L.rooms.entries()) {
      const glass = spec.gate.type === "mirror" ? spec.gate.pct : 0;
      const from = glass ? L.rooms[i + 1] : spec;
      const before = L.rooms[i - 1];
      for (const k of from.pool.keys())
        for (const j of spec.things.keys())
          for (const kb of before && spec.things[j].kind === "mirror"
            ? spec.linked
              ? [k]
              : before.pool.keys()
            : [0])
            for (const jb of before && spec.things[j].kind === "mirror"
              ? before.things.keys()
              : [0]) {
              const w = createWorld(level, 1);
              setTarget(w, w.rooms[glass ? i + 1 : i], k);
              const r = w.rooms[i];
              const t = r.things[j];
              const g = R.goalGate(w, r);
              const T = num(g.hi);
              let last = null;
              let whole = t.cm ? num(t.cm) : 0;
              if (t.kind === "mirror") {
                setTarget(w, w.rooms[i - 1], kb);
                const b = w.rooms[i - 1].things[jb];
                const from2 = num(w.rooms[i - 1].gate.hi);
                whole =
                  spec.gate.type === "bar"
                    ? (before.pool[kb].pcts[jb] * before.things[jb].cm) / 100
                    : from2;
                const w0 = b.cm ? num(b.cm) : b.kind === "pot" ? (from2 * 100) / num(b.pct) : 60;
                last = {
                  kind: kindOf(b) === "part" ? "thing" : kindOf(b),
                  p: M.frac(Math.round((whole / w0) * 10000), 100),
                  whole: M.frac(Math.round(w0 * 100), 100),
                  vars: { what: b.kind },
                };
              }
              const kind = kindOf(t);
              const p = t.pct ? num(t.pct) : 0;
              const near = (a, b) => Math.abs(a - b) < 1e-6;
              /** Would the number v, typed here, be right? */
              const right = (v) => {
                if (kind === "part") return near(v, (p * whole) / 100);
                const size =
                  kind === "pot"
                    ? (((v * p) / 100) * (glass || 100)) / 100
                    : (v * (t.dial === "one" ? 100 : 1) * whole) / 100;
                return size >= num(g.lo) - 1e-6 && size <= T + 1e-6;
              };
              yield {
                name: `${L.id} room ${i + 1} ${t.kind} entry ${k + 1}`,
                spec,
                w,
                r,
                t,
                g,
                kind,
                last,
                T,
                right,
              };
            }
    }
}
const numbers = (text) =>
  (text.match(/\d+(?:[.,]\d+)?(?:\/\d+)?/g) || [])
    .filter((x) => !x.includes("/"))
    .map((x) => Number(x.replace(",", ".")));
const sentences = (t) => (t.match(/[.!?]+(\s|$)/g) || []).length;

test("no hint contains its own answer, for every number in every pool, in both languages", () => {
  let n = 0;
  for (const c of consoles())
    for (const lang of ["en", "es"]) {
      const lines = H.hintLines({ ...c, lang, say: speak(lang) });
      assert.equal(lines.length, 2, c.name);
      for (const line of lines) {
        n++;
        assert.ok(sentences(line) <= 2, `${c.name}: ${line}`);
        for (const x of numbers(line))
          assert.ok(!c.right(x), `${c.name} (${lang}) gives ${x} away: ${line}`);
        // A height the student has to find first is never told either.
        if (c.kind === "thing" && (c.g.rung || c.g.tag))
          assert.ok(
            !numbers((line.match(/[\d.,]+ cm/g) || []).join(" ")).includes(c.T),
            `${c.name} (${lang}) tells the height ${c.T}: ${line}`,
          );
      }
    }
  assert.ok(n > 1000, `${n} lines read`);
});

test("the mouse's note is a real mix-up in two short sentences, with no question left open", () => {
  const seen = new Set();
  for (const c of consoles())
    for (const lang of ["en", "es"]) {
      const say = speak(lang);
      const note = H.mouseNote({ ...c, key: c.spec.note, lang, say });
      if (!note) continue;
      seen.add(c.spec.note);
      const text = say("noteAsk", { note });
      assert.ok(sentences(text) <= 2 && !/[?¿]/.test(text), `${c.name}: ${text}`);
      assert.ok(text.length <= 125, `${c.name}: ${text.length} letters: ${text}`);
      const told = numbers(note).at(-1);
      assert.ok(!c.right(told), `${c.name}: the note is right: ${note}`);
    }
  assert.deepEqual(
    [...seen].sort(),
    [...new Set(LEVELS.flatMap((L) => L.rooms.map((r) => r.note).filter(Boolean)))].sort(),
  );
});

test("no thing is 100 cm tall, and the centimeters on show are never the percent to type", () => {
  for (const L of LEVELS)
    for (const r of L.rooms)
      for (const t of r.things)
        assert.notEqual(t.cm, 100, `${L.id}: percent and centimeters would be the same number`);
  for (const c of consoles())
    if (c.kind === "thing" && c.g.tag?.form === "p")
      assert.ok(
        c.t.kind === c.g.of || !c.right(c.g.tag.a),
        `${c.name}: Bo's percent works on the other thing`,
      );
});

test("roomy bells still need the math: no multiple of 5, no third, no printed number fits", () => {
  for (const id of ["4-3-meet", "4-3-mirror"])
    for (const spec of LEVELS[LV[id]].rooms)
      for (const t of spec.things)
        if (t.cm)
          for (const [lo, hi] of spec.pool) {
            const loose = [
              33,
              66,
              67,
              lo,
              hi,
              Math.round((lo + hi) / 2),
              ...spec.things.filter((x) => x.cm).map((x) => x.cm),
            ];
            for (let v = 5; v <= 400; v += 5) loose.push(v);
            for (const v of loose)
              assert.ok(
                !inside(mul(v, cm(t.cm)), lo, hi),
                `${id} ${t.kind} ${lo} to ${hi}: ${v} is a loose guess`,
              );
            let whole = 0;
            for (let v = 1; v < 900; v++) whole += inside(mul(v, cm(t.cm)), lo, hi) ? 1 : 0;
            assert.ok(whole >= 1, `${id} ${t.kind} ${lo} to ${hi}: no whole percent fits`);
          }
});

test("the looking-glass doorway waits for a size chosen in its own room, and never strands Tuck", () => {
  const level = LV["4-5-catch"];
  const s = sim(level);
  borrow(s, 0, 0, "70");
  pushOn(s, 0);
  borrow(s, 1, 1, "200");
  pushOn(s, 1);
  const size = num(s.world.size);
  const ev = idle(s, 3000, IN.RIGHT);
  assert.equal(s.world.rooms[2].solved, 0, "walked through without a choice");
  assert.equal(num(s.world.size), size, "changed size without a choice");
  assert.ok(!ev.some((e) => e.type === "outcome"), "no miss for walking");
  assert.equal(ev.filter((e) => e.type === "say" && e.key === "needSize").length, 1);
  assert.equal(R.currentRoom(s.world).i, 2);
  // A wrong stalk may go through; the last room then leads back, and the right one still works.
  for (const wrong of ["80", "300"]) {
    borrow(s, 2, 0, wrong);
    const out = idle(s, 6000, IN.RIGHT);
    assert.equal(out.filter((e) => e.type === "outcome" && !e.ok).length, 1, `${wrong}: one miss`);
    assert.equal(s.world.done, 0);
    s.apply({ type: "doormat", room: R.currentRoom(s.world).i });
    assert.ok(
      s.world.rooms[2].things.every((t) => !t.spent) && !s.world.rooms[2].solved,
      `${wrong}: everything is back`,
    );
  }
  const to = num(s.world.rooms[3].gate.hi);
  borrow(s, 2, 0, String(Math.round((to / 0.8 / 0.3) * 100) / 100));
  idle(s, 9000, IN.RIGHT);
  assert.equal(s.world.done, 1);
});

test("one thing borrowed is one miss at most, wherever Tuck walks next", () => {
  const cases = [
    ["4-2-meet", 0, "1"], // half a centimeter: too small to see
    ["4-1-meet", 0, "9999"], // through the roof
    ["4-4-meet", 0, "2800"],
    ["4-5-catch", 0, "4200"],
    ["4-1-meet", 0, "93"],
    ["4-1-meet", 0, "11"],
  ];
  for (const [id, thing, value] of cases) {
    const s = sim(LV[id]);
    const ev = borrow(s, 0, thing, value);
    ev.push(...idle(s, 1500, IN.RIGHT), ...idle(s, 500, IN.LEFT), ...idle(s, 1500, IN.RIGHT));
    assert.equal(ev.filter((e) => e.type === "outcome" && !e.ok).length, 1, `${id} with ${value}`);
    assert.equal(s.world.rooms[0].misses, 1, `${id} with ${value}`);
    assert.equal(s.world.rooms[0].solved, 0);
    s.apply({ type: "doormat", room: 0 });
    assert.ok(s.world.rooms[0].things.every((t) => !t.spent));
  }
});

test("walking back out of a room and in again keeps the size chosen there", () => {
  const s = sim(LV["4-2-catch"]);
  borrow(s, 0, 0, "60");
  pushOn(s, 0);
  borrow(s, 1, 1, "2.4");
  pushOn(s, 1);
  borrow(s, 2, 1, "3/5");
  walk(s, s.world.rooms[2].x0 - 12);
  assert.equal(s.world.at, 1);
  pushOn(s, 2);
  assert.equal(s.world.rooms[2].solved, 1);
});

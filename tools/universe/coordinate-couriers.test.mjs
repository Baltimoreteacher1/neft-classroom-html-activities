// Coordinate Couriers — mathematics, the numbers dealt (many seeds), every job
// played through the real rules, misses that deal new numbers and never name the
// answer, deterministic replay, and what a guesser wins.
import assert from "node:assert/strict";
import { BOARD, LEVELS } from "../../math/games/universe/games/coordinate-couriers/levels.js";
import {
  absDifference,
  axisLabels,
  bareRects,
  firstStep,
  gridDistance,
  measures,
  pointText,
  quadrant,
  reflect,
  reflectAll,
  slipOf,
} from "../../math/games/universe/games/coordinate-couriers/math.js";
import {
  cellsOf,
  covered,
  createWorld,
  judge,
  ready,
  rules,
  SHOW,
} from "../../math/games/universe/games/coordinate-couriers/rules.js";
import { STRINGS } from "../../math/games/universe/games/coordinate-couriers/strings.js";
import { IN, Simulation } from "../../math/games/universe/runtime/sim.js";
import { Timeline } from "../../math/games/universe/runtime/timeline.js";

const P = (x, y) => ({ x, y });
const same = (a, b) => a.x === b.x && a.y === b.y;
const SEEDS = 600;

// ---------- mathematics ----------
assert.deepEqual([P(3, 2), P(-3, 2), P(-3, -2), P(3, -2), P(0, 4)].map(quadrant), [1, 2, 3, 4, 0]);
assert.equal(gridDistance(P(-3, 2), P(-3, -4)), 6);
assert.equal(absDifference(P(-3, 2), P(-3, -4)), 2);
assert.equal(gridDistance(P(1, 2), P(3, 4)), null);
assert.deepEqual(reflect(P(4, -3), "y"), P(-4, -3));
assert.deepEqual(reflect(P(4, -3), "x"), P(4, 3));
assert.deepEqual(reflectAll(P(4, -3), "xy"), P(-4, 3));
assert.ok(Object.is(reflect(P(2, 0), "x").y, 0), "no −0");
assert.equal(pointText(P(-1.5, 3)), "(−1.5, 3)");
assert.equal(slipOf(P(-3, 4), P(4, -3)), "coord-xy-swapped");
assert.equal(slipOf(P(-3, 4), P(3, -4)), "sign-dropped");
assert.deepEqual(measures([P(0, 0), P(4, 0), P(4, 2), P(2, 2), P(2, 5), P(0, 5)]), {
  perimeter: 18,
  area: 14,
});
assert.deepEqual(firstStep(P(-2, 5)), { key: "left", n: 2 });

// The level ids of saved games and reports: the first three as before, new ones at the end.
assert.deepEqual(
  LEVELS.map((l) => l.id),
  ["four-quadrants", "cable-cars", "mirror-district", "park-plots"],
);
assert.deepEqual(
  LEVELS.map((l) => l.lesson),
  ["7-8", "7-6", "7-9", "7-7"],
);

// ---------- the right answer, worked out here from the job alone ----------
const mirrorsFor = (j) => {
  for (const s of j.pads)
    for (const m of ["x", "y", "xy"]) if (same(reflectAll(s, m), j.q)) return [s, m];
  return null;
};
/** The actions that do the job: `good` false gives a believable wrong try. */
function answer(w, good = true) {
  const j = w.job;
  const at = (p) => ({ type: "at", x: p.x, y: p.y });
  const dial = (f, d) => ({ type: "dial", f, d });
  const act = { type: "act" };
  switch (j.kind) {
    case "drop":
      return [at(good ? j.p : P(j.p.y, j.p.x))];
    case "read": {
      const p = good ? j.p : P(j.p.y, j.p.x);
      return [dial("nx", p.x), dial("ny", p.y)];
    }
    case "wind":
      return [dial("n", gridDistance(j.a, j.b) + (good ? 0 : 1))];
    case "far":
      return [
        at(
          good
            ? j.goal
            : j.lock === "x"
              ? P(j.a.x, j.a.y + Math.sign(j.goal.y - j.a.y))
              : P(j.a.x + Math.sign(j.goal.x - j.a.x), j.a.y),
        ),
      ];
    case "choose": {
      const pairs = [];
      j.towers.forEach((a, i) => j.towers.forEach((b, k) => i < k && pairs.push([a, b])));
      const pair = pairs.find(([a, b]) => (gridDistance(a, b) === j.L) === good);
      return pair.flatMap((p) => [at(p), act]);
    }
    case "mirror":
      return [at(good ? reflectAll(j.q, j.axes) : j.q)];
    case "predict":
      return [at(good ? reflectAll(j.from, j.axes) : j.from)];
    case "pad": {
      const [s, m] = good ? mirrorsFor(j) : [j.pads.find((p) => !same(reflect(p, "x"), j.q)), "x"];
      return [...w.mir, ...m].map((axis) => ({ type: "mirror", axis })).concat(at(s));
    }
    case "rect":
      return (good ? j.goal : [j.goal[0], P(j.goal[1].x, 0)]).flatMap((p) => [at(p), act]);
    case "shape":
      return (good ? j.v : [j.v[1], j.v[0], ...j.v.slice(2)]).flatMap((p) => [at(p), act]);
    case "build":
      return [at(good ? j.goal : P(j.goal.x, j.goal.y - j.up))];
    case "sod": {
      // Two rectangles: the full column, and the half column beside it.
      const whole = 1 - j.cut[0];
      const part = j.cut[0];
      const [a, b] = [1 - j.cut[1], 2 - j.cut[1]];
      return [
        at(P(j.xs[whole], j.ys[0])),
        act,
        at(P(j.xs[whole + 1], j.ys[2])),
        act,
        at(P(j.xs[part], j.ys[a])),
        act,
        at(P(j.xs[part + 1], j.ys[b])),
        act,
        dial(
          "n",
          good ? j.area : measures(j.v).perimeter === j.area ? j.area + 1 : measures(j.v).perimeter,
        ),
      ];
    }
  }
  throw new Error(j.kind);
}

const run = (w, actions) => {
  const ev = [];
  for (const a of actions) rules.apply(w, a, ev);
  return ev;
};
const settle = (w, ev = []) => {
  for (let i = 0; i < SHOW; i++) rules.step(w, 0, 0, ev);
  return ev;
};
const say = (lang, key, vars) =>
  STRINGS[lang][key].replace(/\{(\w+)\}/g, (_, k) => vars?.[k] ?? `{${k}}`);

// ---------- every level, many seeds: right answers win, wrong ones deal new numbers ----------
for (let level = 0; level < LEVELS.length; level++)
  for (let seed = 1; seed <= SEEDS; seed++) {
    const w = createWorld(level, seed * 977, seed % 2 === 0 && level === 0);
    for (let i = 0; i < LEVELS[level].jobs.length; i++) {
      assert.equal(w.i, i);
      const j = w.job;
      const R = BOARD[j.kind].R;
      for (const p of [
        j.p,
        j.q,
        j.a,
        j.b,
        j.goal,
        j.from,
        ...(j.towers || []),
        ...(j.pads || []),
        ...(j.v || []),
      ]
        .flat()
        .filter(Boolean))
        assert.ok(
          Math.abs(p.x) <= R && Math.abs(p.y) <= R,
          `${j.kind} ${pointText(p)} is on the map`,
        );
      if (j.kind === "choose") {
        const hits = [];
        j.towers.forEach((a, x) =>
          j.towers.forEach((b, y) => x < y && gridDistance(a, b) === j.L && hits.push(1)),
        );
        assert.equal(hits.length, 1, "exactly one pair fits the spool");
      }
      if (j.kind === "sod") {
        assert.equal(cellsOf(j, P(j.xs[0], j.ys[0]), P(j.xs[2], j.ys[2])).length, 4);
        assert.equal(j.v.length, 6);
      }
      if (w.rat && (j.kind === "drop" || j.kind === "read"))
        assert.ok(
          !Number.isInteger(j.p.x) || !Number.isInteger(j.p.y),
          "7-5 deals rational coordinates",
        );

      // A wrong try.
      const before = JSON.stringify(j);
      const ev = run(w, [...answer(w, false), { type: "go" }]);
      const o = ev.find((e) => e.type === "outcome");
      assert.ok(o && !o.ok, `${j.kind} seed ${seed}: the wrong try misses (${before})`);
      for (const lang of ["en", "es"]) {
        const text = say(lang, o.key, o.vars);
        assert.ok(!text.includes("{"), `${lang} ${o.key}: every placeholder is filled`);
        const goal =
          j.kind === "mirror"
            ? reflectAll(j.q, j.axes)
            : j.kind === "predict"
              ? reflectAll(j.from, j.axes)
              : j.goal && j.kind !== "rect"
                ? j.goal
                : null;
        if (goal) assert.ok(!text.includes(pointText(goal)), `${o.key} does not print the answer`);
      }
      settle(w);
      assert.equal(w.i, i, "a miss stays on the job");
      assert.notEqual(JSON.stringify(w.job), before, "and deals new numbers");

      // The right one.
      const e2 = run(w, [...answer(w, true), { type: "go" }]);
      const o2 = e2.find((e) => e.type === "outcome");
      assert.ok(
        o2?.ok,
        `${w.job.kind} seed ${seed}: the right try wins ${JSON.stringify(w.job)} ${o2?.key}`,
      );
      if (level === 0)
        assert.equal(
          o2.lesson,
          w.rat || !Number.isInteger(w.job.p.x) || !Number.isInteger(w.job.p.y) ? "7-5" : "7-8",
        );
      else assert.equal(o2.lesson, LEVELS[level].lesson);
      settle(w);
    }
    assert.equal(w.done, 1);
  }

// ---------- every answer that satisfies what the screen says is accepted, and no other ----------
// Each predicate is written from the words and drawings on screen, not from the job's own goal,
// and is run over every answer the map or the dial can express.
{
  const grid = (kind) => {
    const { R, step } = BOARD[kind];
    const out = [];
    for (let x = -R; x <= R; x += step) for (let y = -R; y <= R; y += step) out.push(P(x, y));
    return out;
  };
  const street = (a, b) => a.x === b.x || a.y === b.y;
  const far = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  const mirrored = (p, axes) => P(axes.includes("y") ? -p.x : p.x, axes.includes("x") ? -p.y : p.y);
  const axisNamed = (lang, j) => STRINGS[lang][j.lock === "x" ? "axisX" : "axisY"];
  const check = (w, patches, says, label) => {
    let good = 0;
    for (const patch of patches) {
      const ok = judge({ ...w, ...patch }).ok;
      assert.equal(ok, says(patch), `${label}: ${JSON.stringify(w.job)} ${JSON.stringify(patch)}`);
      if (ok) good++;
    }
    assert.ok(good > 0, `${label}: some answer on the map is right`);
  };
  assert.ok(
    STRINGS.en.obj_far.includes("crosses the {axis}") &&
      axisNamed("en", { lock: "x" }) === "x-axis",
  );
  assert.ok(STRINGS.en.obj_build.includes("across the x-axis from A and B"));
  assert.ok(STRINGS.en.obj_rect.includes("sides follow the streets"));
  assert.ok(STRINGS.en.obj_choose.includes("straight across or up"));
  for (let level = 0; level < LEVELS.length; level++)
    for (let seed = 1; seed <= 120; seed++) {
      const w = createWorld(level, seed * 613, level === 0 && seed % 2 === 0);
      for (let i = 0; i < LEVELS[level].jobs.length; i++) {
        const j = w.job;
        const at = () => grid(j.kind).map((cur) => ({ cur }));
        if (j.kind === "drop") check(w, at(), ({ cur }) => same(cur, j.p), "drop");
        if (j.kind === "read")
          check(
            w,
            grid("read").map((p) => ({ nx: p.x, ny: p.y })),
            (a) => a.nx === j.p.x && a.ny === j.p.y,
            "read",
          );
        if (j.kind === "wind")
          check(
            w,
            Array.from({ length: 1999 }, (_, k) => ({ n: k / 2 })),
            ({ n }) => n === far(j.a, j.b),
            "wind",
          );
        if (j.kind === "far")
          check(
            w,
            at(),
            // A straight cable of that length whose two ends lie on opposite sides of the named axis.
            ({ cur }) =>
              street(j.a, cur) &&
              far(j.a, cur) === j.L &&
              (j.lock === "x" ? cur.y * j.a.y < 0 : cur.x * j.a.x < 0),
            "far",
          );
        if (j.kind === "choose") {
          const pairs = [];
          for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) pairs.push({ sel: [a, b] });
          check(
            w,
            pairs,
            ({ sel: [a, b] }) =>
              street(j.towers[a], j.towers[b]) && far(j.towers[a], j.towers[b]) === j.L,
            "choose",
          );
        }
        if (j.kind === "mirror")
          check(w, at(), ({ cur }) => same(mirrored(cur, j.axes), j.q), "mirror");
        if (j.kind === "predict")
          check(w, at(), ({ cur }) => same(mirrored(j.from, j.axes), cur), "predict");
        if (j.kind === "pad") {
          const all = j.pads.flatMap((cur) => ["x", "y", "xy"].map((mir) => ({ cur, mir })));
          check(w, all, ({ cur, mir }) => same(mirrored(cur, mir), j.q), "pad");
        }
        if (j.kind === "rect") {
          const pts = grid("rect").filter((p) => !j.given.some((g) => same(g, p)));
          const [g, h] = j.given;
          const xs = [g.x, h.x];
          const ys = [g.y, h.y];
          // Sides along the streets: each new corner takes its x from one staked corner and its y from the other.
          const corner = (p) => xs.includes(p.x) && ys.includes(p.y);
          const some = pts.filter((_, k) => k % 7 === 0).concat(pts.filter(corner));
          const pairs = some.flatMap((a) =>
            pts.filter((b) => !same(a, b)).map((b) => ({ stakes: [a, b] })),
          );
          check(w, pairs, ({ stakes: [a, b] }) => corner(a) && corner(b), "rect");
        }
        if (j.kind === "shape")
          j.v.forEach((v, k) =>
            check(
              w,
              grid("shape").map((p) => ({ stakes: j.v.map((q, n) => (n === k ? p : q)) })),
              ({ stakes }) => same(stakes[k], v),
              "shape",
            ),
          );
        if (j.kind === "build")
          check(
            w,
            at(),
            // ABC of a rectangle (BC square to AB), that much fence round it, C across the x-axis.
            ({ cur }) =>
              cur.x === j.b.x &&
              2 * (Math.abs(j.b.x - j.a.x) + Math.abs(cur.y - j.b.y)) === j.F &&
              cur.y * j.a.y < 0,
            "build",
          );
        if (j.kind === "sod") {
          let area = 0;
          for (let x = -15; x < 15; x++)
            for (let y = -15; y < 15; y++) {
              let inside = false;
              j.v.forEach((a, k) => {
                const b = j.v[(k + 1) % j.v.length];
                if (
                  a.x === b.x &&
                  a.x > x + 0.5 &&
                  y + 0.5 > Math.min(a.y, b.y) &&
                  y + 0.5 < Math.max(a.y, b.y)
                )
                  inside = !inside;
              });
              if (inside) area++;
            }
          check(
            w,
            Array.from({ length: 1000 }, (_, n) => ({ n })),
            ({ n }) => n === area,
            "sod",
          );
          // What a short order leaves bare is exactly as large as the shortfall, inside the park.
          for (const bare of [1, Math.floor(area / 2), area - 1]) {
            const sum = bareRects(j, bare).reduce((t, r) => t + (r.x1 - r.x0) * (r.y1 - r.y0), 0);
            assert.ok(Math.abs(sum - bare) < 1e-9, `bare ${sum} of ${bare}`);
          }
        }
        // ---------- no number covers a marked point or another number ----------
        for (const s of [400, 444, 496, 528]) {
          const { R, every } = BOARD[j.kind];
          const U = (s - 52) / (2 * R);
          const px = (p) => ({ x: s / 2 + p.x * U, y: s / 2 - p.y * U });
          const points = [
            j.p,
            j.q,
            j.a,
            j.b,
            j.goal,
            j.from,
            ...(j.towers || []),
            ...(j.pads || []),
            ...(j.v || []),
            ...(j.given || []),
          ]
            .flat()
            .filter(Boolean);
          const marks = points.map(px);
          const labels = axisLabels(s, R, every, marks, (t, size) => t.length * size * 0.6);
          const hit = (a, b) =>
            a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
          labels.forEach((a, n) => {
            for (const b of labels.slice(n + 1))
              assert.ok(
                !hit(a, b),
                `${j.kind} s=${s}: ${a.text} at ${a.x.toFixed()},${a.y.toFixed()} covers ${b.text}`,
              );
            for (const m of marks)
              assert.ok(
                !hit(a, { x: m.x - 8, y: m.y - 8, w: 16, h: 16 }),
                `${j.kind} s=${s}: ${a.text} covers a marker ${JSON.stringify(j)}`,
              );
          });
          assert.ok(labels.length >= 4 * Math.floor(R / every), "every axis number is drawn");
        }
        run(w, [...answer(w), { type: "go" }]);
        settle(w);
      }
    }
}

// ---------- legal moves only ----------
{
  const w = createWorld(3, 5);
  for (let i = 0; i < 3; i++) {
    run(w, [...answer(w), { type: "go" }]);
    settle(w);
  }
  const j = w.job;
  const cut = P(j.xs[j.cut[0] * 2], j.ys[j.cut[1] * 2]);
  const ev = run(w, [
    { type: "at", x: P(j.xs[1], 0).x, y: j.ys[1] },
    { type: "act" },
    { type: "at", ...cut },
    { type: "act" },
  ]);
  assert.ok(
    ev.some((e) => e.type === "refuse" && e.key === "refuseSpill"),
    "sod never goes on the street",
  );
  assert.ok(!covered(w) && !ready(w), "no order before the park is covered");
  assert.ok(!run(w, [{ type: "go" }]).length, "and no judgement");
}
{
  // Arrow keys: one step a press, repeating when held.
  const sim = new Simulation(rules, createWorld(0, 3));
  sim.step(IN.RIGHT);
  assert.equal(sim.world.cur.x, 0.5);
  sim.step(0);
  for (let i = 0; i < 40; i++) sim.step(IN.UP);
  assert.ok(sim.world.cur.y >= 2);
}

// ---------- the read jobs without sight: walk from (0, 0), count, and tag the address ----------
for (let seed = 1; seed <= 200; seed++) {
  const w = createWorld(0, seed * 71, seed % 2 === 0);
  while (!w.done) {
    if (w.job.kind === "read") {
      const { p } = w.job;
      const heard = [];
      const press = (bit) => {
        const ev = [];
        rules.step(w, bit, 0, ev);
        heard.push(...ev.filter((e) => e.step));
        rules.step(w, 0, bit, ev);
      };
      assert.ok(same(w.cur, P(0, 0)));
      for (let n = 0; n < Math.abs(p.x) * 2; n++) press(p.x < 0 ? IN.LEFT : IN.RIGHT);
      for (let n = 0; n < Math.abs(p.y) * 2; n++) press(p.y < 0 ? IN.DOWN : IN.UP);
      assert.deepEqual(
        heard.map((e) => e.here),
        heard.map((_, n) => n === heard.length - 1),
        "arrival, once",
      );
      assert.equal(w.nx, 0, "walking fills in nothing");
      assert.equal(w.ny, 0);
      // The tag from the steps heard alone.
      const count = (d) => heard.filter((e) => e.step === d).length / 2;
      run(w, [
        { type: "dial", f: "nx", d: count("Right") - count("Left") },
        { type: "dial", f: "ny", d: count("Up") - count("Down") },
      ]);
      assert.ok(judge(w).ok);
    }
    run(w, [...(w.job.kind === "read" ? [] : answer(w)), { type: "go" }]);
    settle(w);
  }
}
for (const lang of ["en", "es"])
  for (const k of ["sLantern", "walkLeft", "walkRight", "walkUp", "walkDown", "walkHere"])
    assert.ok(!/\{|[1-9]/.test(STRINGS[lang][k]), `${lang}.${k} carries no address`);

// ---------- replay ----------
{
  const sim = new Simulation(rules, createWorld(2, 41));
  const tl = new Timeline(sim);
  for (const good of [false, true, true]) {
    for (const a of [...answer(sim.world, good), { type: "go" }])
      tl.mark("travel", { en: a.type, es: a.type }, a);
    for (let i = 0; i < SHOW; i++) tl.step(0);
  }
  assert.equal(sim.world.i, 2);
  const r = tl.replay(tl.head);
  while (r.pump());
  assert.ok(r.verify());
  r.end();
}

// ---------- what a guesser wins (first try on a job, over many seeds) ----------
const rates = {};
{
  let n = 1;
  const rnd = (k) => {
    n = (n * 48271) % 2147483647;
    return n % k;
  };
  const tally = (name, ok) => {
    rates[name] ||= [0, 0];
    rates[name][0] += ok ? 1 : 0;
    rates[name][1]++;
  };
  for (let level = 0; level < LEVELS.length; level++)
    for (let seed = 1; seed <= 3000; seed++) {
      const w = createWorld(level, seed * 131);
      for (let i = 0; i < LEVELS[level].jobs.length; i++) {
        const j = w.job;
        const variants = (p) => [p, reflect(p, "x"), reflect(p, "y"), reflectAll(p, "xy")];
        const tryIt = (patch) => judge({ ...w, ...patch }).ok;
        if (j.kind === "drop")
          tally("drop: any sign of the two numbers", tryIt({ cur: variants(j.p)[rnd(4)] }));
        if (j.kind === "read") tally("read: constant (3, 2)", tryIt({ nx: 3, ny: 2 }));
        if (j.kind === "wind") {
          tally("wind: constant 16", tryIt({ n: 16 }));
          tally(
            "wind: always add the two",
            tryIt({
              n:
                j.a.x === j.b.x
                  ? Math.abs(j.a.y) + Math.abs(j.b.y)
                  : Math.abs(j.a.x) + Math.abs(j.b.x),
            }),
          );
        }
        if (j.kind === "far")
          tally(
            "far: tower at the mirror of A",
            tryIt({ cur: j.lock === "x" ? reflect(j.a, "x") : reflect(j.a, "y") }),
          );
        if (j.kind === "choose") {
          const a = rnd(6);
          tally("choose: any two towers", tryIt({ sel: [a, (a + 1 + rnd(5)) % 6] }));
        }
        if (j.kind === "mirror")
          tally("mirror: stand at any sign variant", tryIt({ cur: variants(j.q)[rnd(4)] }));
        if (j.kind === "predict")
          tally("predict: any sign variant", tryIt({ cur: variants(j.from)[rnd(4)] }));
        if (j.kind === "pad")
          tally(
            "pad: any pad, any mirrors",
            tryIt({ cur: j.pads[rnd(3)], mir: ["x", "y", "xy"][rnd(3)] }),
          );
        if (j.kind === "build")
          tally("build: constant depth 8", tryIt({ cur: P(j.b.x, j.b.y + j.up * 8) }));
        if (j.kind === "sod")
          tally(
            "sod: order the bounding box",
            tryIt({ n: (j.xs[2] - j.xs[0]) * (j.ys[2] - j.ys[0]) }),
          );
        run(w, [...answer(w), { type: "go" }]);
        settle(w);
      }
    }
  for (const [name, [won, all]] of Object.entries(rates)) {
    const rate = won / all;
    // "Always add" is right whenever the towers straddle the axis: it must fail the same-side job.
    assert.ok(
      rate < (name === "wind: always add the two" ? 0.7 : 0.4),
      `${name}: ${(rate * 100).toFixed(1)}%`,
    );
  }
}

assert.deepEqual(
  Object.keys(STRINGS.es).sort(),
  Object.keys(STRINGS.en).sort(),
  "both languages, same strings",
);
for (const [lang, table] of Object.entries(STRINGS))
  for (const [k, v] of Object.entries(table))
    if (
      k.startsWith("obj") ||
      k.startsWith("hello") ||
      k.startsWith("miss") ||
      k.startsWith("step")
    )
      assert.ok(
        v.split(/(?<![0-9])[.?!](\s|$)/).filter((s) => s?.trim()).length <= 2,
        `${lang}.${k} is at most two sentences`,
      );

console.log(`PASS coordinate couriers: ${LEVELS.length} levels over ${SEEDS} seeds`);
console.log(
  "guess rates:",
  Object.entries(rates)
    .map(([k, [a, b]]) => `${k} ${((a / b) * 100).toFixed(1)}%`)
    .join("; "),
);

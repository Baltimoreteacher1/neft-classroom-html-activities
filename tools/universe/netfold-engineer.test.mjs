// NetFold Engineer — the folding engine proved on the whole space of cube nets
// (all 35 hexominoes fold, and exactly the 11 known cube nets close), every
// bench's answer recomputed, and every level built through the rules.
import assert from "node:assert/strict";
import { ABOUT } from "../../math/games/universe/games/netfold-engineer/about.js";
import { parseNumber } from "../../math/games/universe/games/netfold-engineer/field.js";
import {
  closes,
  fold,
  prismSA,
  prismV,
  pyramidSA,
  squareNet,
} from "../../math/games/universe/games/netfold-engineer/geo3d.js";
import {
  createWorld,
  FACES,
  GRID,
  LEVELS,
} from "../../math/games/universe/games/netfold-engineer/levels.js";
import {
  answerOf,
  canReorder,
  JOB_TICKS,
  leastCardboard,
  oneSheet,
  REORDER_AFTER,
  refusal,
  rules,
} from "../../math/games/universe/games/netfold-engineer/rules.js";
import { STRINGS } from "../../math/games/universe/games/netfold-engineer/strings.js";
import { Simulation } from "../../math/games/universe/runtime/sim.js";
import { Timeline } from "../../math/games/universe/runtime/timeline.js";

// ---------- all hexominoes: exactly 11 of the 35 fold into a cube ----------
const norm = (cells) => {
  const mx = Math.min(...cells.map((c) => c[0]));
  const my = Math.min(...cells.map((c) => c[1]));
  return cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
};
const canon = (cells) => {
  const forms = [];
  let cur = cells;
  for (let r = 0; r < 4; r++) {
    cur = cur.map(([x, y]) => [y, -x]);
    forms.push(JSON.stringify(norm(cur)), JSON.stringify(norm(cur.map(([x, y]) => [-x, y]))));
  }
  return forms.sort()[0];
};
let shapes = new Set([JSON.stringify([[0, 0]])]);
for (let n = 1; n < 6; n++) {
  const next = new Set();
  for (const s of shapes) {
    const cells = JSON.parse(s);
    const has = new Set(cells.map((c) => c.join()));
    for (const [x, y] of cells)
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const c = [x + dx, y + dy];
        if (!has.has(c.join())) next.add(canon([...cells, c]));
      }
  }
  shapes = next;
}
assert.equal(shapes.size, 35, "there are 35 free hexominoes");
const valid = [...shapes].filter((s) => closes(fold(squareNet(JSON.parse(s)), 1)).ok);
assert.equal(valid.length, 11, "exactly 11 hexominoes fold into a cube");
// Folding is a rigid motion: every face keeps its side length.
for (const s of shapes)
  for (const f of fold(squareNet(JSON.parse(s)), 0.6)) {
    const [a, b] = f.p3;
    assert.ok(Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) - 1) < 1e-9);
  }

// ---------- formulas ----------
assert.equal(prismSA(4, 3, 2), 52);
assert.equal(prismV(1.5, 2, 3), 9);
assert.equal(pyramidSA(6, 5), 96, "slant height 5, not vertical height 4");

// ---------- every net bench can be finished, in more than one way, and can go wrong ----------
/** Every way to finish a bench's start with squares that keep one sheet. */
const finishes = (start) => {
  const out = new Map();
  const grow = (cells) => {
    if (cells.length === FACES) {
      out.set(JSON.stringify([...cells].sort((a, b) => a[0] - b[0] || a[1] - b[1])), cells);
      return;
    }
    for (let x = 0; x < GRID; x++)
      for (let y = 0; y < GRID; y++)
        if (!cells.some((c) => c[0] === x && c[1] === y) && oneSheet([...cells, [x, y]]))
          grow([...cells, [x, y]]);
  };
  grow(start);
  return [...out.values()];
};
const closing = (cells) => closes(fold(squareNet(cells), 1)).ok;
for (const r of LEVELS[0].rooms) {
  const all = finishes(r.start);
  const good = all.filter(closing).length;
  assert.ok(good >= 5, "several nets are right");
  assert.ok(good < all.length / 2, "most ways to finish it fail");
}

// Least cardboard, by brute force over every whole-number box.
{
  let least = Infinity;
  for (let l = 1; l <= 24; l++)
    for (let w = 1; w <= 24; w++)
      for (let h = 1; h <= 24; h++)
        if (l * w * h === 24) least = Math.min(least, 2 * (l * w + l * h + w * h));
  assert.equal(leastCardboard(24), least);
  assert.equal(least, 52);
}

// Typed numbers: the same value in any usual form.
for (const [raw, want] of [
  ["52", 52],
  [" 12.5 ", 12.5],
  ["12,5", 12.5],
  ["25/2", 12.5],
  ["12 1/2", 12.5],
  ["", null],
  ["abc", null],
  ["1/0", null],
  ["-3", null],
])
  assert.equal(parseNumber(raw), want, `parseNumber("${raw}")`);

// ---------- play through the rules ----------
function play(index) {
  const sim = new Simulation(rules, createWorld(index, 6));
  const tl = new Timeline(sim);
  const log = [];
  const build = (room, a) => {
    tl.mark("build", { en: "b", es: "b" }, { type: "build", room, ...a });
    sim.drain(log);
    for (let i = 0; i < JOB_TICKS + 5; i++) {
      tl.step(0);
      sim.drain(log);
    }
    return log.filter((e) => e.type === "outcome").at(-1);
  };
  return { sim, tl, log, build, w: () => sim.world };
}
/** A build that cannot be made: refused, and never counted as a try. */
const refused = (g, room, a) => {
  const tries = g.w().rooms[room].tries;
  const n = g.log.filter((e) => e.type === "outcome").length;
  g.build(room, a);
  assert.equal(g.w().rooms[room].tries, tries, "a refusal is not a try");
  assert.equal(g.log.filter((e) => e.type === "outcome").length, n);
  return g.log.filter((e) => e.type === "refuse").at(-1).key;
};
/** Regression: no miss may carry a number the student did not type. */
const tellsNothing = (o) => {
  assert.equal(o.ok, false);
  for (const lang of ["en", "es"])
    assert.ok(!/\{(diff|answer|value)\}/.test(STRINGS[lang][o.key]), `${lang} ${o.key}`);
  assert.ok(!("diff" in o.vars) && !("answer" in o.vars), "no distance to the answer, no answer");
};
{
  const g = play(0);
  const [a] = LEVELS[0].rooms;
  const strip = [...a.start, [4, 2]];
  assert.equal(refused(g, 0, { cells: strip }), "needSix");
  assert.equal(refused(g, 0, { cells: [...strip, [0, 0]] }), "needJoined");
  assert.equal(refused(g, 0, { cells: [...strip, [4, 2]] }), "needSix", "no square twice");
  const o = g.build(0, { cells: [...strip, [0, 1]] });
  assert.deepEqual([o.ok, o.key], [false, "netOverlap"], "five in a row overlaps itself");
  tellsNothing(o);
}
// Every net that closes is accepted on every bench, not one stored answer.
for (const [i, r] of LEVELS[0].rooms.entries())
  for (const cells of finishes(r.start)) {
    const g = play(0);
    assert.equal(g.build(i, { cells }).ok, closing(cells), JSON.stringify(cells));
  }
{
  const g = play(0);
  for (const [i, r] of LEVELS[0].rooms.entries())
    assert.equal(g.build(i, { cells: finishes(r.start).find(closing) }).ok, true);
}
{
  const g = play(1);
  tellsNothing(g.build(0, { value: 20 }));
  tellsNothing(g.build(0, { value: 60 }));
  let o = g.build(0, { value: 24 });
  assert.deepEqual(
    [o.ok, o.misconception],
    [false, "geom-surface-area-as-volume"],
    "the volume is not the paper",
  );
  o = g.build(0, { value: 26 });
  assert.deepEqual(
    [o.ok, o.key, o.misconception],
    [false, "wrapShort", "geom-surface-area-as-volume"],
    "half the faces",
  );
  assert.equal(g.build(0, { value: 52 }).ok, true);
  assert.equal(g.build(1, { value: 90 }).ok, true);
  o = g.build(2, { value: 156 });
  assert.deepEqual([o.ok, o.misconception], [false, "geom-triangle-area-no-half"]);
  o = g.build(2, { value: 84 });
  assert.equal(o.ok, false, "vertical height 4 in place of slant height 5");
  assert.equal(g.build(2, { value: 96 }).ok, true);
}
{
  const g = play(2);
  let o = g.build(0, { value: 9 });
  assert.deepEqual([o.ok, o.misconception], [false, "geom-volume-added-dimensions"]);
  assert.equal(g.build(0, { value: 24 }).ok, true);
  assert.equal(refused(g, 1, { value: 8.95 }), "needCubes", "half-unit cubes cannot be cut");
  tellsNothing(g.build(1, { value: 8.5 }));
  assert.equal(g.build(1, { value: 9 }).ok, true);
  assert.equal(refused(g, 2, { dims: [2, 3, null] }), "needSides");
  assert.equal(refused(g, 2, { dims: [1.5, 4, 4] }), "needSides");
  o = g.build(2, { dims: [2, 3, 3] });
  assert.deepEqual([o.ok, o.key], [false, "designSmall"]);
  o = g.build(2, { dims: [3, 3, 3] });
  assert.deepEqual([o.ok, o.key], [false, "designBig"]);
  o = g.build(2, { dims: [2, 2, 6] });
  assert.deepEqual([o.ok, o.key], [false, "designMore"]);
  o = g.build(2, { dims: [4, 2, 3] });
  assert.equal(o.ok, true, "the best box in any order");
  // Regression: the success line printed the option's index as the cube count.
  for (const lang of ["en", "es"]) {
    const line = STRINGS[lang][o.key].replace(/\{(\w+)\}/g, (_, k) => o.vars[k]);
    assert.match(line, /\b24 (cubes|cubos)\b/);
  }
  const r = g.tl.replay(g.tl.head);
  while (r.pump());
  assert.ok(r.verify());
  r.end();
}

// A checkpoint saved before the benches changed (options and choices stored in it) still plays.
{
  const w = createWorld(2, 6);
  w.rooms[2].options = [
    [1, 4, 6],
    [2, 3, 4],
  ];
  w.rooms[2].job = { t: JOB_TICKS, k: 1, choice: 0, value: null, result: { ok: false } };
  const sim = new Simulation(rules, w);
  const log = [];
  sim.apply({ type: "build", room: 2, dims: [2, 3, 4] });
  for (let i = 0; i < JOB_TICKS; i++) sim.step(0);
  sim.drain(log);
  assert.equal(log.find((e) => e.type === "outcome").ok, true);
}

// ---------- fifteen levels: three to a lesson, the original three the only core ----------
const LESSONS = ["5-5", "5-6", "5-7", "5-8", "5-10"];
assert.deepEqual(
  ABOUT.map((l) => [l.id, l.lesson]),
  LEVELS.map((l) => [l.id, l.lesson]),
  "the level list and the benches agree",
);
assert.deepEqual(
  ABOUT.slice(0, 3).map((l) => l.id),
  ["net-lab", "wrap-lab", "packing"],
  "saves keep their places",
);
assert.deepEqual(
  ABOUT.map((l) => !!l.extra),
  ABOUT.map((_, i) => i >= 3),
);
for (const lesson of LESSONS)
  assert.equal(ABOUT.filter((l) => l.lesson === lesson).length, 3, lesson);
for (const l of ABOUT)
  for (const k of ["title", "discovery", "hello"])
    for (const lang of ["en", "es"]) assert.ok(l[k][lang], `${l.id} ${k} ${lang}`);
assert.deepEqual(
  Object.keys(STRINGS.en).sort(),
  Object.keys(STRINGS.es).sort(),
  "both languages say the same things",
);
for (const k of Object.keys(STRINGS.en)) {
  const slots = (x) => [...x.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
  assert.deepEqual(slots(STRINGS.es[k]), slots(STRINGS.en[k]), k);
}

// ---------- every bench solved again from scratch (nothing from math.js) ----------
/** The cube nets in every orientation, taken from the hexomino proof above. */
const ORIENTED = [];
{
  const seen = new Set();
  for (const s of valid) {
    let cur = JSON.parse(s);
    for (let turn = 0; turn < 4; turn++) {
      cur = cur.map(([x, y]) => [y, -x]);
      for (const shape of [cur, cur.map(([x, y]) => [-x, y])]) {
        const n = norm(shape);
        if (!seen.has(JSON.stringify(n))) ORIENTED.push(n);
        seen.add(JSON.stringify(n));
      }
    }
  }
}
const has = (cells, c) => cells.some((p) => p[0] === c[0] && p[1] === c[1]);
function netsFor(r) {
  const [cols, rows] = r.sheet ?? [GRID, GRID];
  const out = [];
  for (const shape of ORIENTED)
    for (let x = 0; x < cols; x++)
      for (let y = 0; y < rows; y++) {
        const at = shape.map(([a, b]) => [a + x, b + y]);
        if (
          at.every(([a, b]) => a < cols && b < rows) &&
          r.start.every((c) => has(at, c)) &&
          !(r.holes ?? []).some((h) => has(at, h))
        )
          out.push(at);
      }
  return out;
}
const rect = (a, b) => a * b;
const boxArea = (l, w, h, lid = true) =>
  rect(l, w) * (lid ? 2 : 1) + rect(l, h) * 2 + rect(w, h) * 2;
const tentArea = (b, s, floor = true) => (floor ? rect(b, b) : 0) + 4 * (rect(b, s) / 2);
/** Every answer a bench accepts, found by trying them all. */
function solve(r) {
  if (r.kind === "net") return netsFor(r).map((cells) => ({ cells }));
  if (r.kind === "netarea") return [{ value: boxArea(r.l, r.w, r.h) }];
  if (r.kind === "wrap") {
    const value =
      r.solid === "prism"
        ? boxArea(r.l, r.w, r.h)
        : r.solid === "open"
          ? boxArea(r.l, r.w, r.h, false)
          : r.solid === "tri"
            ? 2 * (rect(r.a, r.b) / 2) + (r.a + r.b + r.c) * r.len
            : tentArea(r.b, r.s, r.solid === "pyramid");
    return [{ value }];
  }
  // Volume by counting cubes.
  if (r.kind === "fill")
    return [{ value: (r.l / r.cube) * (r.w / r.cube) * (r.h / r.cube) * r.cube ** 3 }];
  if (r.kind === "edge") {
    let h = r.cube;
    while (h <= 12 && Math.abs(r.l * r.w * h - r.vol) > 1e-9) h += r.cube;
    return h <= 12 ? [{ value: h }] : [];
  }
  const out = [];
  if (r.kind === "tent") {
    for (let b = 1; b <= 24; b++)
      for (let s = 1; s <= 40; s++)
        if (2 * s > b && tentArea(b, s) === r.area) out.push({ dims: [b, s] });
    return out;
  }
  const step = r.kind === "shelf" ? r.step : 1;
  const top = r.kind === "shelf" ? r.max : 24;
  const sides = [];
  for (let k = 1; k * step <= top; k++) sides.push(k * step);
  for (const a of sides)
    for (const b of sides.filter((n) => n >= a))
      for (const c of sides.filter((n) => n >= b)) {
        const ok =
          r.kind === "paper"
            ? boxArea(a, b, c) === r.area
            : Math.abs(a * b * c - (r.kind === "shelf" ? r.vol : r.cubes)) < 1e-9;
        if (ok) out.push({ dims: [a, b, c] });
      }
  if (r.kind !== "design") return out;
  const least = Math.min(...out.map((x) => boxArea(...x.dims)));
  return out.filter((x) => boxArea(...x.dims) === least);
}
/** Would the bench accept this? Asked of the rules themselves, on a clean bench. */
function accepts(w, r, a) {
  assert.equal(refusal(w, r, a), null, `${r.kind} ${JSON.stringify(a)}`);
  Object.assign(r, { job: null, done: 0 });
  const ev = [];
  rules.apply(w, { type: "build", room: r.i, ...a }, ev);
  return r.job.result.ok;
}
const shapeOf = (a) =>
  a.cells ? JSON.stringify(canon(a.cells)) : JSON.stringify([...a.dims].sort());
const MANY = new Set(["net", "shelf", "paper", "tent"]);
const two = new Set();
for (const [i, level] of LEVELS.entries()) {
  const w = createWorld(i, 6);
  for (const r of w.rooms) {
    const answers = solve(r);
    assert.ok(answers.length, `${level.id} bench ${r.i} can be done`);
    for (const a of answers) assert.ok(accepts(w, r, a), `${level.id} ${JSON.stringify(a)}`);
    if (MANY.has(r.kind)) {
      assert.ok(new Set(answers.map(shapeOf)).size >= 2, `${level.id} takes different answers`);
      two.add(level.lesson);
    } else if (r.value === undefined && answers[0].value !== undefined) {
      const near = answers[0].value + (r.cube ?? 1);
      assert.equal(accepts(w, r, { value: near }), false, `${level.id} one cube off`);
    }
  }
}
for (const lesson of LESSONS) assert.ok(two.has(lesson), `${lesson} has a bench with two answers`);

// ---------- 500 fresh orders of every level: the same seed, the same benches, all solvable ----------
const orders = (w) => JSON.stringify(w.rooms.map(({ x0, bench, gate, i, ...rest }) => rest));
for (const [i, level] of LEVELS.entries()) {
  const authored = orders(createWorld(i, 6));
  const seen = new Set();
  for (let run = 1; run <= 500; run++) {
    const w = createWorld(i, 6, run);
    const text = orders(w);
    assert.equal(orders(createWorld(i, 99, run)), text, "a run is its own seed");
    assert.notEqual(text, authored, `${level.id} run ${run}`);
    seen.add(text);
    for (const [k, r] of w.rooms.entries()) {
      assert.equal(r.kind, level.rooms[k].kind);
      assert.equal(r.lesson, level.rooms[k].lesson);
      const answers = solve(r);
      assert.ok(answers.length, `${level.id} run ${run} bench ${k}: ${JSON.stringify(r)}`);
      if (MANY.has(r.kind))
        assert.ok(
          new Set(answers.map(shapeOf)).size >= 2,
          `${level.id} run ${run} bench ${k} two answers`,
        );
      // The first and last of the accepted answers go through the rules.
      assert.ok(accepts(w, r, answers[0]), `${level.id} run ${run} ${JSON.stringify(r)}`);
      assert.ok(accepts(w, r, answers.at(-1)), `${level.id} run ${run} ${JSON.stringify(r)}`);
    }
  }
  assert.ok(seen.size >= 5, `${level.id} has variety: ${seen.size}`);
}

// ---------- guessing one number after another: the order changes, and it replays ----------
{
  const g = play(1);
  for (let k = 0; k < REORDER_AFTER; k++) {
    assert.equal(canReorder(g.w().rooms[0]), false);
    g.build(0, { value: 100 + k });
  }
  assert.ok(canReorder(g.w().rooms[0]));
  const before = JSON.stringify([g.w().rooms[0].l, g.w().rooms[0].w, g.w().rooms[0].h]);
  g.tl.mark("travel", { en: "n", es: "n" }, { type: "reorder", room: 0 });
  g.sim.drain(g.log);
  const r = g.w().rooms[0];
  assert.notEqual(JSON.stringify([r.l, r.w, r.h]), before);
  assert.deepEqual([r.misses, r.tries, r.job], [0, 0, null]);
  assert.ok(g.build(0, solve(r)[0]).ok);
  const again = g.tl.replay(g.tl.head);
  while (again.pump());
  assert.ok(again.verify());
  again.end();
}

console.log(
  "PASS netfold engineer: 11 of 35 hexominoes close, 15 levels re-solved, 500 fresh orders each",
);

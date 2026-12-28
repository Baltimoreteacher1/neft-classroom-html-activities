// NetFold Engineer — the folding engine proved on the whole space of cube nets
// (all 35 hexominoes fold, and exactly the 11 known cube nets close), every
// bench's answer recomputed, and every level built through the rules.
import assert from "node:assert/strict";
import { ABOUT } from "../../math/games/universe/games/netfold-engineer/about.js";
import { parseNumber } from "../../math/games/universe/games/netfold-engineer/field.js";
import { ENDING_SECONDS } from "../../math/games/universe/games/netfold-engineer/finale.js";
import {
  closes,
  crateNet,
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
  startOf,
} from "../../math/games/universe/games/netfold-engineer/levels.js";
import {
  longestRow,
  netAnswers,
  orderFor,
  signature,
} from "../../math/games/universe/games/netfold-engineer/math.js";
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
import { faceShown, View } from "../../math/games/universe/games/netfold-engineer/solid.js";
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

// ---------- a second folder, sharing no code: roll a cube over the shape ----------
/** The side of the cube each square covers, as outward normals. */
function sidesOf(cells, floor = cells[0]) {
  const at = new Map(cells.map((c) => [c.join(), c]));
  const neg = (v) => v.map((x) => -x);
  const out = new Map([[floor.join(), { n: [0, 0, -1], u: [1, 0, 0], v: [0, 1, 0] }]]);
  const queue = [floor];
  while (queue.length) {
    const [x, y] = queue.shift();
    const { n, u, v } = out.get([x, y].join());
    for (const [dx, dy, next] of [
      [1, 0, { n: u, u: neg(n), v }],
      [-1, 0, { n: neg(u), u: n, v }],
      [0, 1, { n: v, u, v: neg(n) }],
      [0, -1, { n: neg(v), u, v: n }],
    ]) {
      const k = [x + dx, y + dy].join();
      if (at.has(k) && !out.has(k)) {
        out.set(k, next);
        queue.push(at.get(k));
      }
    }
  }
  return cells.map((c) => String(out.get(c.join()).n.map((x) => x + 0)));
}
const hasBlockHere = (cells) => {
  const all = new Set(cells.map((c) => c.join()));
  return cells.some(([x, y]) =>
    [
      [x + 1, y],
      [x, y + 1],
      [x + 1, y + 1],
    ].every((c) => all.has(c.join())),
  );
};
const sidesOpen = (cells, floor) => 6 - new Set(sidesOf(cells, floor)).size;
const facing = (a, b) =>
  a
    .split(",")
    .map((x) => -Number(x) + 0)
    .join() === b;
/** The lid and one facing pair of a net that closes, read off the rolled cube. */
function namesFor(cells, floor) {
  const side = sidesOf(cells, floor);
  const f = cells.findIndex((c) => c.join() === floor.join());
  const lid = side.findIndex((n) => facing(side[f], n));
  const rest = cells.map((_, i) => i).filter((i) => i !== f && i !== lid);
  const a = rest[0];
  const b = rest.find((i) => facing(side[a], side[i]));
  return { lid: cells[lid], pair: [cells[a], cells[b]] };
}
/** Any three squares that are not the floor: what a net that cannot close is folded with. */
const anyNames = (cells, floor) => {
  const rest = cells.filter((c) => c.join() !== floor.join());
  return { lid: rest[0], pair: [rest[1], rest[2]] };
};
const netBuild = (cells, floor) => ({
  cells,
  ...(!hasBlockHere(cells) && !sidesOpen(cells, floor)
    ? namesFor(cells, floor)
    : anyNames(cells, floor)),
});

// ---------- the crate on screen: ★ underneath, ▲ on top, hidden marks hidden ----------
{
  const view = new View();
  view.set(0.6, 0.58); // the finished crate's resting view
  let checked = 0;
  for (const shape of valid)
    for (let turn = 0; turn < 4; turn++) {
      let base = JSON.parse(shape);
      for (let t = 0; t < turn; t++) base = base.map(([x, y]) => [y, -x]);
      // Every square in turn as the ★ bottom.
      for (let f = 0; f < 6; f++) {
        const cells = [base[f], ...base.filter((_, i) => i !== f)];
        const faces = fold(crateNet(cells), 1).map((x) => ({ q: x.p3.flat() }));
        const mid = faces.map((x) => [0, 1, 2].map((k) => (x.q[k] + x.q[6 + k]) / 2));
        const c = [0, 1, 2].map(
          (k) => (Math.min(...mid.map((p) => p[k])) + Math.max(...mid.map((p) => p[k]))) / 2,
        );
        const { lid, pair } = namesFor(cells, cells[0]);
        const at = (cell) => cells.findIndex((x) => x.join() === cell.join());
        const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
        near(mid[0][2], c[2] - 0.5); // bottom
        near(mid[at(lid)][2], c[2] + 0.5); // top
        const [a, b] = pair.map(at);
        for (let k = 0; k < 3; k++) near(mid[a][k] + mid[b][k], 2 * c[k]); // facing
        assert.ok(faceShown(view, faces[at(lid)].q, c), "the lid's mark is seen");
        assert.ok(!faceShown(view, faces[0].q, c), "the bottom's mark is hidden");
        assert.equal(
          faceShown(view, faces[a].q, c) + faceShown(view, faces[b].q, c),
          1,
          "one of a facing pair",
        );
        assert.equal(faces.filter((x) => faceShown(view, x.q, c)).length, 3);
        checked++;
      }
    }
  assert.ok(checked >= 250, `${checked} crates checked`);
}
// The ending is over before the runtime's card opens.
assert.ok(ENDING_SECONDS <= 6.5);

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
  assert.equal(refused(g, 0, { cells: [...strip, [0, 1]] }), "needPairs", "commit before folding");
  const floor = a.start[0];
  const five = [...strip, [0, 1]];
  const names = anyNames(five, floor);
  assert.equal(
    refused(g, 0, { cells: five, ...names, lid: floor }),
    "needPairs",
    "the floor is not the lid",
  );
  assert.equal(
    refused(g, 0, { cells: five, lid: names.lid, pair: [names.lid, names.pair[0]] }),
    "needPairs",
  );
  const o = g.build(0, netBuild(five, floor));
  assert.deepEqual([o.ok, o.key], [false, "netOverlap"], "five in a row overlaps itself");
  tellsNothing(o);
}
// Every net that closes is accepted on every bench, not one stored answer.
for (const [i, r] of LEVELS[0].rooms.entries())
  for (const cells of finishes(r.start)) {
    const g = play(0);
    const floor = r.start[0];
    assert.equal(g.build(i, netBuild(cells, floor)).ok, closing(cells), JSON.stringify(cells));
    if (!closing(cells)) continue;
    // Naming the wrong faces fails even though the crate closes.
    const good = namesFor(cells, floor);
    assert.equal(
      play(0).build(i, { cells, lid: good.pair[0], pair: [good.lid, good.pair[1]] }).key,
      "netLid",
    );
  }
{
  const g = play(0);
  for (const [i, r] of LEVELS[0].rooms.entries())
    assert.equal(g.build(i, netBuild(finishes(r.start).find(closing), r.start[0])).ok, true);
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
  if (r.kind === "net")
    return netsFor(r).map((cells) => ({ cells, ...namesFor(cells, r.start[0]) }));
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
  if (r.kind === "fill") {
    // One little cube at a time: not the post, not what rounding down already packed.
    let cubes = 0;
    for (let x = 0; x < r.l; x += r.cube)
      for (let y = 0; y < r.w; y += r.cube)
        for (let z = 0; z < r.h; z += r.cube) {
          const post = r.block && x < r.block[0] && y < r.block[1] && z < r.block[2];
          const core = r.core && x < Math.floor(r.l) && y < Math.floor(r.w) && z < Math.floor(r.h);
          if (!post && !core) cubes++;
        }
    const value = cubes * r.cube ** 3;
    return [r.count ? { value, cubes } : { value }];
  }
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
      const near = answers[0].value + (r.cube ?? 1) ** (r.kind === "fill" ? 3 : 1);
      assert.equal(
        accepts(w, r, { ...answers[0], value: near }),
        false,
        `${level.id} one cube off`,
      );
      if (r.count)
        assert.equal(
          accepts(w, r, { ...answers[0], cubes: answers[0].cubes + 1 }),
          false,
          "one cube too many",
        );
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

// ---------- one miss spends the order: the next is new, as hard, and the same after a reload ----------
assert.equal(REORDER_AFTER, 1);
const size = (r) => {
  if (r.kind === "net") return r.holes?.length ?? 0;
  if (r.kind === "shelf") return r.vol;
  if (r.kind === "design") return r.cubes;
  if (r.kind === "paper" || r.kind === "tent") return r.area;
  return solve(r)[0].value;
};
for (const [i, level] of LEVELS.entries())
  for (const run of [0, 7])
    for (let k = 0; k < level.rooms.length; k++) {
      const first = createWorld(i, 6, run).rooms[k];
      const seen = new Set([signature(first), signature(level.rooms[k])]);
      let last = signature(first);
      for (let n = 1; n <= 60; n++) {
        const w = createWorld(
          i,
          6,
          run,
          level.rooms.map((_, j) => (j === k ? n : 0)),
        );
        const r = w.rooms[k];
        const at = `${level.id} run ${run} bench ${k} order ${n}`;
        assert.notEqual(signature(r), last, `${at}: the order just missed came back`);
        assert.equal(
          signature(r),
          signature(orderFor(level.rooms, i, run, k, n)),
          "a reload agrees",
        );
        if (n <= 4) assert.ok(!seen.has(signature(r)), `${at}: an old order came back`);
        seen.add(signature(r));
        last = signature(r);
        const answers = solve(r);
        assert.ok(answers.length && accepts(w, r, answers[0]), at);
        if (r.kind !== "net" && r.kind !== "edge") {
          const ratio = size(r) / size(level.rooms[k]);
          assert.ok(ratio >= 0.35 && ratio <= 2.6, `${at}: ${ratio} times as big a job`);
        }
      }
    }

// ---------- every line after a miss is true of the real fold, in both languages ----------
/** Every six squares of one piece, holding the given ones. */
function sheetsOf(r) {
  const [cols, rows] = r.sheet ?? [GRID, GRID];
  const out = new Map();
  const tried = new Set();
  const grow = (cells) => {
    const key = cells
      .map((c) => c[1] * 10 + c[0])
      .sort((a, b) => a - b)
      .join();
    if (tried.has(key)) return;
    tried.add(key);
    if (cells.length === FACES) return void out.set(key, cells);
    for (const [x, y] of cells)
      for (const [a, b] of [
        [x + 1, y],
        [x - 1, y],
        [x, y + 1],
        [x, y - 1],
      ]) {
        if (
          a < 0 ||
          b < 0 ||
          a >= cols ||
          b >= rows ||
          has(cells, [a, b]) ||
          has(r.holes ?? [], [a, b])
        )
          continue;
        grow([...cells, [a, b]]);
      }
  };
  grow(r.start);
  return [...out.values()];
}
const line = (lang, o) => STRINGS[lang][o.key].replace(/\{(\w+)\}/g, (_, k) => o.vars[k]);
let lines = 0;
const netLevels = LEVELS.map((l, i) => [l, i]).filter(([l]) =>
  l.rooms.some((r) => r.kind === "net"),
);
for (const [level, i] of netLevels)
  for (let seed = 0; seed <= 12; seed++) {
    const w = createWorld(i, 6, seed);
    for (const r of w.rooms.filter((x) => x.kind === "net")) {
      const floor = startOf(w, r)[0];
      for (const cells of sheetsOf(r)) {
        const flat = hasBlockHere(cells);
        const open = flat ? 0 : sidesOpen(cells, floor);
        const names = flat || open ? anyNames(cells, floor) : namesFor(cells, floor);
        const tries = [{ cells, ...names }];
        if (!flat && !open) {
          const { lid, pair } = names;
          tries.push({ cells, lid: pair[0], pair: [lid, pair[1]] });
          const other = cells.find(
            (c) => ![floor, lid, ...pair].some((p) => p.join() === c.join()),
          );
          tries.push({ cells, lid, pair: [pair[0], other] });
        }
        for (const [n, a] of tries.entries()) {
          accepts(w, r, a);
          const { result } = r.job;
          const want = flat
            ? "netTear"
            : open
              ? open > 1
                ? "netOverlapMany"
                : "netOverlap"
              : ["netOk", "netLid", "netPair"][n];
          assert.equal(result.key, want, `${level.id} ${seed} ${JSON.stringify(a)}`);
          if (result.open > 1) {
            assert.equal(result.open, open);
            for (const lang of ["en", "es"])
              assert.ok(
                line(lang, { key: result.key, vars: { n: result.open } }).includes(` ${open} `),
              );
          }
          if (result.open === 1)
            assert.match(line("en", { key: result.key, vars: {} }), /one side stays open/);
          lines++;
        }
      }
    }
  }
assert.ok(lines > 5000, `${lines} net lines checked`);
// The number benches: "more", "less", "bare" and "left over" agree with the sum.
for (const [i, level] of LEVELS.entries())
  for (let seed = 0; seed <= 120; seed++) {
    const w = createWorld(i, 6, seed);
    for (const r of w.rooms.filter((x) => ["netarea", "wrap", "fill", "edge"].includes(x.kind))) {
      const right = solve(r)[0];
      const step = r.kind === "edge" ? r.cube : r.kind === "fill" ? r.cube ** 3 : 1;
      for (const d of [-3, -1, 1, 3]) {
        const value = right.value + d * step;
        if (value <= 0 || (r.kind === "edge" && value > 12)) continue;
        accepts(w, r, { ...right, value });
        const { key } = r.job.result;
        const low = /Short|countLow/.test(key);
        const high = /Over|Tall|countHigh/.test(key);
        assert.ok(low !== high, `${level.id} ${key}`);
        assert.equal(
          low,
          d < 0,
          `${level.id} ${seed} said ${key} for ${value}, answer ${right.value}`,
        );
      }
    }
  }

// The sheet hint says nothing that any shape which fits could contradict.
for (const [level, i] of netLevels)
  for (let seed = 0; seed <= 200; seed++)
    for (const r of createWorld(i, 6, seed).rooms.filter((x) => x.holes)) {
      const n = Math.min(...netAnswers(r).map((p) => longestRow(p.cells)));
      for (const a of solve(r))
        assert.ok(longestRow(a.cells) >= n && n >= 2, `${level.id} ${seed} hint`);
    }

// ---------- lucky bots: four folds each, a new sheet after every miss ----------
let rng = 12345;
const rnd = (n) => {
  rng = (Math.imul(rng, 1103515245) + 12345) >>> 0;
  return (rng >>> 8) % n;
};
const rates = [];
for (const [level, i] of netLevels)
  for (const [k, base] of level.rooms.entries()) {
    if (base.kind !== "net") continue;
    let wins = 0;
    const PLAYERS = 1500;
    const cache = new Map();
    for (let p = 0; p < PLAYERS; p++) {
      for (let t = 0; t < 4; t++) {
        const spent = level.rooms.map((_, j) => (j === k ? t : 0));
        const id = `${p % 50}.${t}`;
        let at = cache.get(id);
        if (!at) {
          const w = createWorld(i, 6, p % 50, spent);
          at = { w, r: w.rooms[k], sheets: sheetsOf(w.rooms[k]) };
          cache.set(id, at);
        }
        const floor = startOf(at.w, at.r)[0];
        const cells = at.sheets[rnd(at.sheets.length)];
        const rest = cells.filter((c) => c.join() !== floor.join());
        const take = () => rest.splice(rnd(rest.length), 1)[0];
        const a = { cells, lid: take(), pair: [take(), take()] };
        if (accepts(at.w, at.r, a)) {
          wins++;
          break;
        }
      }
    }
    rates.push(wins / PLAYERS);
    assert.ok(wins / PLAYERS < 0.1, `${level.id} bench ${k}: lucky in ${(100 * wins) / PLAYERS}%`);
  }
console.log(
  `net lines checked: ${lines}; lucky-bot win rates in 4 folds: ${rates.map((x) => (100 * x).toFixed(1) + "%").join(" ")}`,
);

console.log(
  "PASS netfold engineer: 11 of 35 hexominoes close, 15 levels re-solved, 500 fresh orders each",
);

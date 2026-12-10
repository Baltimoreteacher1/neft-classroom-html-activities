// Math Fluency Lab manipulative library, Grades 1-4 (math/fluency-lab/manip/).
//   node tools/manip-g1-4.test.mjs
// For every model, every level and 300 seeds: the answer is recomputed here with independent arithmetic, the model
// is driven to that answer through its own public moves, check() accepts the right answer and rejects wrong ones
// (naming the misconception where one is planted), hints and feedback never state the answer, the drawing stays
// inside its frame, and random play never breaks an invariant or mutates its input.
import assert from "node:assert/strict";
import { en, rngFrom } from "../math/fluency-lab/manip/core.js";
import { valueOf } from "../math/fluency-lab/manip/placevalue.model.js";
import { MODELS, modelById } from "../math/fluency-lab/manip/registry.js";

const SEEDS = 300;
let checks = 0;
const failures = [];
const expect = (cond, msg) => {
  checks += 1;
  if (!cond) failures.push(msg);
};

// Independent answers: plain arithmetic on the parameters, never the model's own solve().
const ORACLE = {
  counting: (p) => ({ count: p.n }),
  "ten-frame": (p) => ({ more: p.frames * 10 - p.n }),
  "number-bond": (p) => ({ other: p.whole - p.part }),
  "number-path": (p) => ({ land: p.dir > 0 ? p.start + p.hop : p.start - p.hop }),
  story: (p) => ({ n: { join: p.a + p.b, separate: p.a - p.b, change: p.c - p.a }[p.type] }),
  "make-ten": (p) => ({ sum: p.a + p.b }),
  compare: (p) => ({
    rel: p.a === p.b ? "same" : p.a > p.b ? "more" : "fewer",
    diff: Math.abs(p.a - p.b),
  }),
  bundling: (p) =>
    p.mode === "ungroup" ? { tens: p.t - 1, ones: p.o + 10 } : { n: 100 * p.h + 10 * p.t + p.o },
  multidigit: (p) => ({ n: p.op === "+" ? p.a + p.b : p.a - p.b }),
  "equal-groups": (p) => ({ total: p.g * p.s }),
  array: (p) => ({ total: p.r * p.c }),
  sharing: (p) => ({ each: (p.n - (p.n % p.k)) / p.k, left: p.n % p.k }),
  area: (p) => ({ product: p.a * p.b }),
  "fraction-strips": (p) => ({ num: (p.fa * p.td) / p.fb }),
  "fraction-line": (p) => ({ spaces: p.b, pos: p.a }),
};

const run = (model, p, s, actions) => actions.reduce((state, a) => model.act(p, state, a), s);
const times = (n, a) => Array.from({ length: n }, () => a);
const place = (n) => ({ h: Math.floor(n / 100) % 10, t: Math.floor(n / 10) % 10, o: n % 10 });

// Drive each model to the state that shows the answer, using only its public moves, and assert the state.
const DRIVE = {
  counting: (m, p) =>
    run(m, p, m.init(p), times(p.n + 2, { type: "move", from: "loose", to: "tray" })),
  "ten-frame": (m, p) =>
    run(m, p, m.init(p), times(p.n, { type: "move", from: "tray", to: "frame" })),
  "number-bond": (m, p) =>
    run(m, p, m.init(p), [
      ...times(p.part, { type: "move", from: "whole", to: "partA" }),
      ...times(p.whole - p.part, { type: "move", from: "whole", to: "partB" }),
    ]),
  "number-path": (m, p) =>
    run(m, p, m.init(p), times(p.hop, { type: p.dir > 0 ? "hop-on" : "hop-back" })),
  story: (m, p) =>
    run(
      m,
      p,
      m.init(p),
      p.type === "separate"
        ? times(p.b, { type: "move", from: "group", to: "away" })
        : times(p.type === "join" ? p.b : p.c - p.a, { type: "move", from: "tray", to: "group" }),
    ),
  "make-ten": (m, p) =>
    run(m, p, m.init(p), times(12, { type: "move", from: "frameB", to: "frameA" })),
  compare: (m, p) => run(m, p, m.init(p), [{ type: "pair-all" }]),
  bundling: (m, p) =>
    run(
      m,
      p,
      m.init(p),
      p.mode === "ungroup"
        ? [{ type: "unbundle-ten" }]
        : [
            ...times(3, { type: "move", from: "ones", to: "tens" }),
            ...times(3, { type: "bundle-tens" }),
          ],
    ),
  multidigit(m, p) {
    if (p.op === "+")
      return run(m, p, m.init(p), [
        { type: "combine" },
        ...times(2, { type: "bundle-ones" }),
        ...times(2, { type: "bundle-tens" }),
      ]);
    const b = place(p.b);
    let s = m.init(p);
    for (const [key, take, next] of [
      ["o", "take-ones", "t"],
      ["t", "take-tens", "h"],
      ["h", "take-hundreds", null],
    ]) {
      if (s[key] < b[key] && next === "t" && s.t === 0)
        s = m.act(p, s, { type: "unbundle-hundred" });
      if (s[key] < b[key])
        s = m.act(p, s, { type: next === "t" ? "unbundle-ten" : "unbundle-hundred" });
      s = m.act(p, s, { type: take });
    }
    return s;
  },
  "equal-groups": (m, p) =>
    run(
      m,
      p,
      m.init(p),
      Array.from({ length: p.g }, (_, i) =>
        times(p.s, { type: "move", from: "tray", to: `plate${i}` }),
      ).flat(),
    ),
  array: (m, p) =>
    run(m, p, m.init(p), [
      { type: "slide", id: "cols", value: p.c },
      { type: "slide", id: "rows", value: p.r },
    ]),
  sharing: (m, p) => run(m, p, m.init(p), times(20, { type: "deal" })),
  area(m, p) {
    let s = run(
      m,
      p,
      m.init(p),
      p.b >= 10 ? [{ type: "split-a" }, { type: "split-b" }] : [{ type: "split-a" }],
    );
    for (const w of m.work(p, s)) {
      const [x, y] = w.label.replace(" =", "").split(" × ").map(Number);
      s = m.act(p, s, { type: "field", key: w.key, value: String(x * y) });
    }
    return s;
  },
  "fraction-strips": (m, p) => {
    const s = m.act(p, m.init(p), { type: "slide", id: "pieces", value: p.td });
    return run(
      m,
      p,
      s,
      Array.from({ length: (p.fa * p.td) / p.fb }, (_, i) => ({ type: "toggle", id: `piece${i}` })),
    );
  },
  "fraction-line": (m, p) =>
    run(m, p, m.init(p), [
      ...times(p.b - 1, { type: "more-spaces" }),
      { type: "slide", id: "marker", value: p.a },
    ]),
};

// What the driven state must show (checked against the oracle, not the model).
const SHOWS = {
  counting: (p, s) => s.counted === p.n,
  "ten-frame": (p, s) => s.filled === p.n,
  "number-bond": (p, s, o) => s.whole === 0 && s.partA === p.part && s.partB === o.other,
  "number-path": (_p, s, o) => s.pos === o.land,
  story: (p, s, o) => (p.type === "change" ? s.added === o.n : p.a + s.added - s.away === o.n),
  "make-ten": (_p, s, o) => s.fa === 10 && s.fa + s.fb === o.sum,
  compare: (p, s) => s.pairs === Math.min(p.a, p.b),
  bundling: (p, s, o) =>
    p.mode === "ungroup"
      ? s.t === o.tens && s.o === o.ones
      : s.o < 10 && s.t < 10 && valueOf(s) === o.n,
  multidigit: (_p, s, o) => s.o < 10 && s.t < 10 && valueOf(s) === o.n,
  "equal-groups": (p, s, o) =>
    s.plates.length === p.g && s.plates.reduce((x, y) => x + y, 0) === o.total,
  array: (_p, s, o) => s.rows * s.cols === o.total,
  sharing: (_p, s, o) => s.friends.every((n) => n === o.each) && s.pool === o.left,
  area: (p, s, o) => {
    const work = modelById("area").work(p, s);
    return (
      work.every((w) => w.status === "ok") &&
      work.reduce((sum, w) => sum + Number(w.value), 0) === o.product
    );
  },
  "fraction-strips": (p, s) => modelById("fraction-strips").explain(p, s).includes("lines up"),
  "fraction-line": (p, s) => s.pos * p.b === p.a * s.spaces,
};

// Wrong answers each model must reject, with the misconception code it should name (null: any miss is fine).
const WRONG = {
  counting: (_p, o) => [
    [{ count: o.count + 1 }, "one-to-one"],
    [{ count: o.count + 5 }, null],
  ],
  "ten-frame": (p, o) => [
    ...(p.n === o.more ? [] : [[{ more: p.n }, "gave-count"]]),
    [{ more: o.more + 1 }, null],
  ],
  "number-bond": (p, o) => [
    [{ other: p.whole + p.part }, "added"],
    [{ other: p.whole }, "gave-whole"],
    [{ other: o.other + 1 }, null],
  ],
  "number-path": (p, o) => [
    [{ land: o.land - p.dir }, "counted-start"],
    [{ land: p.start - p.dir * p.hop }, p.start - p.dir * p.hop >= 0 ? "wrong-way" : null],
  ],
  story: (p, o) => [
    [{ n: o.n + 1 }, null],
    ...(p.type === "join" && p.a > p.b ? [[{ n: p.a - p.b }, "wrong-operation"]] : []),
    ...(p.type === "separate" ? [[{ n: p.a + p.b }, "wrong-operation"]] : []),
    ...(p.type === "change" ? [[{ n: p.c }, "gave-total"]] : []),
  ],
  "make-ten": (p, o) => [
    [{ sum: 10 + p.b }, "forgot-moved"],
    [{ sum: o.sum - 1 }, null],
  ],
  compare: (_p, o) => [
    [{ rel: o.rel, diff: o.diff + 1 }, null],
    ...(o.rel !== "same"
      ? [[{ rel: o.rel === "more" ? "fewer" : "more", diff: o.diff }, "reversed"]]
      : [[{ rel: "more", diff: 0 }, "not-matched"]]),
  ],
  bundling: (p, o) =>
    p.mode === "ungroup"
      ? [
          [{ tens: p.t, ones: p.o + 10 }, "forgot-decrease"],
          [{ tens: p.t - 1, ones: p.o }, "lost-ten"],
        ]
      : [
          [{ n: Number(`${p.h || ""}${p.t}${p.o}`) }, "joined-digits"],
          [{ n: o.n + 1 }, null],
        ],
  multidigit: (p, o) => {
    const a = place(p.a);
    const b = place(p.b);
    if (p.op === "+")
      return [
        [
          { n: ((a.h + b.h) % 10) * 100 + ((a.t + b.t) % 10) * 10 + ((a.o + b.o) % 10) },
          "no-regroup",
        ],
        [{ n: o.n + 10 }, null],
      ];
    return [
      [
        { n: Math.abs(a.h - b.h) * 100 + Math.abs(a.t - b.t) * 10 + Math.abs(a.o - b.o) },
        "smaller-from-larger",
      ],
      [{ n: p.a + p.b }, "wrong-operation"],
    ];
  },
  "equal-groups": (p, o) => [
    ...(p.g + p.s === o.total ? [] : [[{ total: p.g + p.s }, "added"]]),
    [{ total: o.total + p.s }, "group-off"],
  ],
  array: (p, o) => [
    ...(p.r + p.c === o.total ? [] : [[{ total: p.r + p.c }, "added"]]),
    [{ total: o.total + p.c }, "row-off"],
  ],
  sharing: (p, o) => [
    ...(o.left > 0 ? [[{ each: o.each, left: 0 }, "ignored-left"]] : []),
    ...(o.each > 0 ? [[{ each: o.each - 1, left: o.left + p.k }, "keep-sharing"]] : []),
    [{ each: o.each + 1, left: o.left }, null],
  ],
  area: (p, o) => {
    const tens = Math.floor(p.a / 10) * 10;
    return [
      [{ product: o.product + 10 }, null],
      ...(p.a < 100 && p.b < 10
        ? [[{ product: Number(`${tens * p.b}${(p.a % 10) * p.b}`) }, "joined-partials"]]
        : []),
      ...(p.b >= 10
        ? [
            [
              { product: tens * Math.floor(p.b / 10) * 10 + (p.a % 10) * (p.b % 10) },
              "missing-parts",
            ],
          ]
        : []),
    ];
  },
  "fraction-strips": (p, o) => [
    [{ num: o.num + 1 }, null],
    ...(p.dir === "up"
      ? [[{ num: p.fa + (p.td - p.fb) }, p.fa + (p.td - p.fb) === o.num ? null : "added-same"]]
      : []),
  ],
  "fraction-line": () => [],
};

// A number may appear in a hint or feedback line only if the prompt already shows it.
const leaks = (text, answer, prompt) => {
  // 1, 5, 10 and 100 are the place-value and frame facts every line may name (a full row is 5, a ten is 10 ones).
  const shown = new Set([...(prompt.match(/\d+/g) ?? []), "0", "1", "5", "10", "100"]);
  return Object.values(answer).some(
    (v) =>
      typeof v === "number" &&
      !shown.has(String(v)) &&
      new RegExp(`(^|[^\\d/])${v}([^\\d/]|$)`).test(text),
  );
};

function sceneOk(scene) {
  if (!(scene.w > 0 && scene.h > 0)) return false;
  for (const it of scene.items) {
    for (const key of ["x", "y", "w", "h", "x1", "y1", "x2", "y2"])
      if (key in it && !Number.isFinite(it[key])) return false;
    if (it.kind === "token" && (it.x < 0 || it.x > scene.w || it.y < 0 || it.y > scene.h))
      return false;
    if (
      it.kind === "slider" &&
      (!it.points.length || !it.points.some((pt) => pt.value === it.value))
    )
      return false;
  }
  return true;
}
const deepFreeze = (o) => {
  if (o && typeof o === "object") {
    Object.freeze(o);
    for (const v of Object.values(o)) deepFreeze(v);
  }
  return o;
};

assert.equal(MODELS.length, 15, "15 manipulatives");
assert.equal(new Set(MODELS.map((m) => m.id)).size, MODELS.length, "unique ids");
const { findSkill } = await import("../math/fluency-lab/tutor-engine.js").catch(() => ({
  findSkill: null,
}));

for (const model of MODELS) {
  const oracle = ORACLE[model.id];
  assert.ok(
    oracle && DRIVE[model.id] && SHOWS[model.id] && WRONG[model.id],
    `${model.id}: test tables`,
  );
  assert.equal(model.skills.length, model.levels, `${model.id}: one skill per level`);
  expect(
    model.grades.every((g) => g >= 1 && g <= 4),
    `${model.id}: grades stay in 1-4`,
  );
  if (findSkill)
    for (const key of model.skills)
      expect(Boolean(findSkill(key)), `${model.id}: unknown skill ${key}`);
  for (let level = 1; level <= model.levels; level += 1) {
    const distinct = new Set();
    for (let seed = 1; seed <= SEEDS; seed += 1) {
      const tag = `${model.id} L${level} seed ${seed}`;
      const p = deepFreeze(model.generate(rngFrom(seed * 7919 + level), level));
      expect(
        JSON.stringify(model.generate(rngFrom(seed * 7919 + level), level)) === JSON.stringify(p),
        `${tag}: not deterministic`,
      );
      expect(
        JSON.stringify(JSON.parse(JSON.stringify(p))) === JSON.stringify(p),
        `${tag}: params not JSON-safe`,
      );
      distinct.add(JSON.stringify(p));
      const o = oracle(p);
      for (const v of Object.values(o))
        expect(
          Number.isInteger(v) ? v >= 0 : typeof v === "string",
          `${tag}: oracle answer not a whole number (${JSON.stringify(o)})`,
        );
      expect(
        JSON.stringify(model.solve(p)) === JSON.stringify(o),
        `${tag}: solve ${JSON.stringify(model.solve(p))} != oracle ${JSON.stringify(o)}`,
      );

      const start = deepFreeze(model.init(p));
      const driven = DRIVE[model.id](model, p, start);
      expect(
        SHOWS[model.id](p, driven, o),
        `${tag}: driven model does not show the answer ${JSON.stringify(driven)}`,
      );
      const right = model.check(p, driven, o);
      expect(right.ok === true, `${tag}: check rejected the right answer (${right.code})`);
      if (model.id === "fraction-line") {
        const wrong = model.check(
          p,
          model.act(p, driven, { type: "slide", id: "marker", value: driven.pos + 1 }),
          {},
        );
        expect(!wrong.ok && wrong.message, `${tag}: a marker one space off was accepted`);
        const marks = run(model, p, model.init(p), [
          ...times(p.b, { type: "more-spaces" }),
          { type: "slide", id: "marker", value: p.a },
        ]);
        if (marks.pos * p.b !== p.a * marks.spaces)
          expect(
            model.check(p, marks, {}).code === "counted-marks",
            `${tag}: b+1 spaces not named counted-marks`,
          );
      }
      const prompt = model.prompt(p);
      for (const [answer, code] of WRONG[model.id](p, o)) {
        const res = model.check(p, driven, answer);
        expect(res.ok === false, `${tag}: accepted wrong ${JSON.stringify(answer)}`);
        expect(
          typeof res.message === "string" && res.message.length > 10,
          `${tag}: no feedback for ${JSON.stringify(answer)}`,
        );
        if (code)
          expect(
            res.code === code,
            `${tag}: ${JSON.stringify(answer)} named ${res.code}, expected ${code}`,
          );
        expect(
          !leaks(res.message, o, prompt),
          `${tag}: feedback states the answer: ${res.message}`,
        );
      }
      expect(
        model.check(p, driven, Object.fromEntries(Object.keys(o).map((k) => [k, ""]))).ok ===
          (model.id === "fraction-line"),
        `${tag}: empty answer accepted`,
      );
      const hints = model.hints(p);
      expect(
        hints.length === 3 && hints.every((h) => h.length > 8 && !h.includes("{")),
        `${tag}: hint ladder`,
      );
      for (const h of hints) expect(!leaks(h, o, prompt), `${tag}: hint states the answer: ${h}`);
      for (const text of [
        prompt,
        model.explain(p, start),
        model.explain(p, driven),
        model.frame(p).stem,
      ])
        expect(
          typeof text === "string" && text.length > 5 && !text.includes("{"),
          `${tag}: unfilled text "${text}"`,
        );
      // Counting is the one model where the picture's own number is the answer, so its description must not say it.
      if (model.id === "counting")
        expect(
          !leaks(model.explain(p, start), o, prompt),
          `${tag}: the starting description states the answer`,
        );
      expect(
        sceneOk(model.scene(p, start)) && sceneOk(model.scene(p, driven)),
        `${tag}: scene out of bounds`,
      );

      // Random play: every listed action and every zone-to-zone move keeps the state drawable, never negative,
      // and never mutates the state it was given.
      const rng = rngFrom(seed);
      let s = start;
      for (let step = 0; step < 30; step += 1) {
        const scene = model.scene(p, s);
        const zones = scene.items.filter((it) => it.kind === "zone").map((it) => it.id);
        const sliders = scene.items.filter((it) => it.kind === "slider");
        const toggles = scene.items.filter((it) => it.kind === "toggle");
        const options = [
          ...model
            .actions(p, s)
            .filter((a) => !a.disabled)
            .map((a) => ({ type: a.id })),
          ...zones.flatMap((from) =>
            zones.filter((to) => to !== from).map((to) => ({ type: "move", from, to })),
          ),
          ...sliders.map((sl) => ({
            type: "slide",
            id: sl.id,
            value: sl.points[Math.floor(rng() * sl.points.length)].value,
          })),
          ...toggles.map((tg) => ({ type: "toggle", id: tg.id })),
        ];
        if (!options.length) break;
        s = deepFreeze(model.act(p, s, options[Math.floor(rng() * options.length)]));
        const numbers = JSON.stringify(s).match(/-?\d+(\.\d+)?/g) ?? [];
        if (model.id !== "area")
          expect(
            numbers.every((n) => Number(n) >= 0 && Number.isInteger(Number(n))),
            `${tag}: state went negative or fractional ${JSON.stringify(s)}`,
          );
        if (model.id === "bundling")
          expect(valueOf(s) === 100 * p.h + 10 * p.t + p.o, `${tag}: bundling changed the value`);
        if (model.id === "sharing")
          expect(
            s.pool + s.friends.reduce((x, y) => x + y, 0) === p.n,
            `${tag}: sharing lost counters`,
          );
        if (model.id === "compare")
          expect(s.pairs <= Math.min(p.a, p.b), `${tag}: more pairs than cubes`);
        if (model.id === "number-bond")
          expect(s.whole + s.partA + s.partB === p.whole, `${tag}: bond lost counters`);
        if (model.id === "make-ten")
          expect(
            s.fa + s.fb === p.a + p.b && s.fa <= 10 && s.fb <= 10,
            `${tag}: make-ten lost counters`,
          );
        expect(sceneOk(model.scene(p, s)), `${tag}: scene broke after random play`);
        expect(model.explain(p, s).length > 5, `${tag}: explain empty after random play`);
      }
    }
    expect(distinct.size >= 5, `${model.id} L${level}: only ${distinct.size} distinct problems`);
  }
}

// Grade-level shape of the problems (what each level promises), checked on the parameters themselves.
for (let seed = 1; seed <= SEEDS; seed += 1) {
  const g = (id, level) => modelById(id).generate(rngFrom(seed * 7919 + level), level);
  const tf = g("ten-frame", 1);
  expect(tf.n >= 1 && tf.n <= 9, "ten-frame L1 within 1-9");
  const tf2 = g("ten-frame", 2);
  expect(tf2.n >= 11 && tf2.n <= 19 && tf2.frames === 2, "ten-frame L2 double frame 11-19");
  for (const level of [1, 2]) {
    const mt = g("make-ten", level);
    expect(mt.a + mt.b > 10 && mt.a < 10 && mt.b < 10, "make-ten crosses ten");
  }
  const add = g("multidigit", 1);
  expect(
    add.op === "+" && (add.a % 10) + (add.b % 10) >= 10 && add.a + add.b < 100,
    `multidigit L1 regroups ones within 100 (${add.a}+${add.b})`,
  );
  const sub = g("multidigit", 2);
  expect(
    sub.op === "-" &&
      sub.a > sub.b &&
      (sub.a % 10 < sub.b % 10 || Math.floor(sub.a / 10) % 10 < Math.floor(sub.b / 10) % 10),
    `multidigit L2 needs regrouping (${sub.a}-${sub.b})`,
  );
  const big = g("multidigit", 3);
  expect(
    big.a >= 100 && big.b >= 100 && (big.op === "-" ? big.a > big.b : big.a + big.b <= 999),
    "multidigit L3 three-digit",
  );
  expect(g("sharing", 1).n % g("sharing", 1).k === 0, "sharing L1 divides evenly");
  expect(g("sharing", 2).n % g("sharing", 2).k > 0, "sharing L2 has a remainder");
  for (const level of [1, 2, 3]) {
    const ar = g("area", level);
    expect(ar.a % 10 !== 0 && (level < 3 || ar.b % 10 !== 0), "area factors are not round");
    expect(level === 2 ? ar.a >= 100 && ar.a <= 999 : ar.a <= 99, "area size by level");
  }
  for (const level of [1, 2]) {
    const st = g("fraction-strips", level);
    expect(
      st.td <= 12 && (st.fa * st.td) % st.fb === 0 && st.fa < st.fb,
      "fraction strips equivalent within twelfths",
    );
    const nl = g("fraction-line", level);
    expect(
      nl.a > 0 && nl.a < nl.b * nl.wholes && (level === 1 || nl.a > nl.b),
      "fraction line in range",
    );
  }
}

// The English formatter used as the default t() fills placeholders and leaves unknown ones alone.
expect(en("{a} and {b}", { a: 1, b: 2 }) === "1 and 2" && en("{x}", {}) === "{x}", "en formatter");

if (failures.length) {
  console.error(`${failures.length} failure(s) of ${checks} checks. First 25:`);
  // One line per kind of failure (seed numbers folded), so a broken rule is not drowned by its 300 seeds.
  const kinds = new Map();
  for (const f of failures)
    kinds.set(f.replace(/seed \d+/, "seed *").replace(/\{.*\}|"[^"]*"/g, "…"), f);
  for (const [, f] of [...kinds].slice(0, 25)) console.error(`  FAIL ${f}`);
  process.exit(1);
}
console.log(`PASS manip-g1-4: ${MODELS.length} models, ${SEEDS} seeds per level, ${checks} checks`);

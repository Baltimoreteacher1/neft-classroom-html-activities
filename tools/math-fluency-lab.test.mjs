#!/usr/bin/env node
/** Math Fluency Lab page (/math-fluency-lab/): every fraction it can draw, its words, feedback, goals and ratio tables. */
import assert from "node:assert/strict";
import { RationalNumber } from "../math-fluency-lab/src/engine/RationalNumber.js";
import {
  checkAnswer,
  checkRatioCell,
  conclude,
  GOALS,
  gcd,
  limitReason,
  makeSet,
  makeTable,
  mixed,
  OPS,
  RATIOS,
  rawResult,
  solve,
  validTable,
  WALL,
  wallMatches,
} from "../math-fluency-lab/src/lab/lab-math.js";
import * as stage from "../math-fluency-lab/src/lab/stage-model.js";
import { TEXT } from "../math-fluency-lab/src/lab/text.js";
import { TRY, walkFraction, walkRatio, whyEqual } from "../math-fluency-lab/src/lab/walk.js";

const { en, es } = TEXT;
const clean = (s) =>
  typeof s === "string" && s.length > 0 && !/NaN|undefined|null|Infinity|\[object/.test(s);

// Both languages have the same keys, kinds and lengths.
const shape = (x) =>
  Array.isArray(x)
    ? x.map(shape)
    : typeof x === "object"
      ? Object.fromEntries(
          Object.keys(x)
            .sort()
            .map((k) => [k, shape(x[k])]),
        )
      : typeof x;
assert.deepEqual(shape(es), shape(en));
assert.equal(en.stories.length, RATIOS.length);

const all = [];
for (let d = 2; d <= 12; d += 1) for (let n = 0; n <= 2 * d; n += 1) all.push({ n, d });

// Every pair and operation agrees with the independent BigInt engine, and is explained in both languages.
const METHOD = { "+": "add", "−": "sub", "×": "mul", "÷": "div" };
const goalHits = Object.fromEntries(GOALS.map((g) => [g.id, 0]));
let checked = 0;
for (const a of all)
  for (const b of all)
    for (const op of OPS) {
      const got = solve(a, op, b);
      if (op === "÷" && b.n === 0) assert.equal(got, null);
      else {
        const want = new RationalNumber(a.n, a.d)[METHOD[op]](new RationalNumber(b.n, b.d));
        assert.ok(
          BigInt(got.n) === want.n && BigInt(got.d) === want.d,
          `${a.n}/${a.d} ${op} ${b.n}/${b.d}`,
        );
      }
      for (const t of [en, es]) assert.ok(conclude(a, op, b, t).every(clean));
      for (const g of GOALS) if (g.met(a, op, b)) goalHits[g.id] += 1;
      checked += 1;
    }
assert.ok(checked > 100000);
for (const g of GOALS) {
  assert.ok(goalHits[g.id] > 0, `goal ${g.id} can be reached`);
  assert.ok(
    !g.met({ n: 3, d: 4 }, "+", { n: 1, d: 6 }),
    `goal ${g.id} is not already met at the start`,
  );
  assert.ok(en.goals[g.id] && es.goals[g.id]);
}

assert.deepEqual(rawResult({ n: 3, d: 4 }, "+", { n: 1, d: 6 }), { n: 11, d: 12 });
assert.equal(mixed({ n: 9, d: 2 }), "4 {1/2}");
assert.equal(mixed({ n: -7, d: 12 }), "−{7/12}");
assert.equal(mixed({ n: 6, d: 3 }), "2");
assert.match(conclude({ n: 1, d: 6 }, "−", { n: 3, d: 4 }, en)[1], /less than 0: −\{7\/12\}/);
assert.match(conclude({ n: 1, d: 2 }, "÷", { n: 0, d: 4 }, en)[1], /no answer/);
// Rewriting is explained, and simplifying is not confused with writing a mixed number.
const ending = (a, op, b) => conclude(a, op, b, en)[1];
const [half, third] = [
  { n: 1, d: 2 },
  { n: 1, d: 3 },
];
assert.match(ending({ n: 2, d: 3 }, "×", half), /by 2: \{2\/6\} = \{1\/3\}\.$/);
assert.match(
  ending({ n: 5, d: 6 }, "+", half),
  /by 2: \{8\/6\} = \{4\/3\}\. That is the same as 1 \{1\/3\}\.$/,
);
assert.match(ending(half, "+", half), /The answer is \{2\/2\}\. That is the same as 1\.$/);
assert.match(ending(half, "+", third), /The answer is \{5\/6\}\.$/);
assert.equal(limitReason({ n: 8, d: 4 }), "");
for (const bad of [
  { n: 9, d: 4 },
  { n: -1, d: 4 },
  { n: 1, d: 1 },
  { n: 1, d: 13 },
])
  assert.ok(clean(en[limitReason(bad)]) && clean(es[limitReason(bad)]));

assert.deepEqual(
  wallMatches({ n: 1, d: 2 }).map((x) => `${x.n}/${x.d}`),
  ["1/2", "2/4", "3/6", "4/8", "5/10", "6/12"],
);
for (const d of WALL)
  for (let n = 1; n <= d; n += 1)
    for (const m of wallMatches({ n, d })) assert.equal(m.n * d, n * m.d);

// Feedback: right answers in any form, and each known mix-up is named.
const sum = { a: { n: 1, d: 2 }, op: "+", b: { n: 1, d: 3 } };
const tip = (p, n, d) => checkAnswer(p, { n, d }, en);
assert.deepEqual(tip(sum, 5, 6), { ok: true, tip: "" });
assert.match(tip(sum, 10, 12).tip, /also write/);
assert.match(tip(sum, 2, 5).tip, /different sizes/);
assert.match(tip(sum, 2, 6).tip, /top numbers too/);
assert.match(tip(sum, 4, 6).tip, /pieces are right.*3 \+ 2/);
assert.match(tip({ ...sum, op: "×" }, 3, 6).tip, /bottom number is right/);
assert.match(tip({ ...sum, op: "×" }, 1, 5).tip, /top number is right/);
assert.match(tip(sum, 5, 0).tip, /cannot be 0/);
assert.match(tip({ ...sum, op: "÷" }, 1, 6).tip, /how many groups/);
assert.match(tip({ ...sum, op: "÷" }, 2, 3).tip, /Check the order/);
assert.match(tip({ ...sum, op: "×" }, 5, 6).tip, /That is .* \+ /);

// Generated sets: right level, simplified, unlike denominators, above zero, no repeats.
let seed = 7;
const rand = () => {
  seed = (seed * 48271) % 2147483647;
  return seed / 2147483647;
};
for (const kind of [...OPS, "mix"])
  for (const level of [1, 2, 3])
    for (let i = 0; i < 60; i += 1) {
      const set = makeSet(kind, level, 8, rand);
      assert.equal(new Set(set.map((p) => JSON.stringify(p))).size, 8);
      for (const p of set) {
        const { a, op, b } = p;
        assert.ok(
          a.d !== b.d &&
            gcd(a.n, a.d) === 1 &&
            gcd(b.n, b.d) === 1 &&
            !limitReason(a) &&
            !limitReason(b),
        );
        const related = a.d % b.d === 0 || b.d % a.d === 0;
        if (level < 3) assert.ok(related === (level === 1) && a.n < a.d && b.n < b.d);
        else assert.ok(a.n > a.d || b.n > b.d);
        const ans = solve(a, op, b);
        assert.ok(ans.n > 0);
        for (const t of [en, es]) {
          assert.ok(checkAnswer(p, ans, t).ok);
          for (const [n, d] of [
            [a.n + b.n, a.d + b.d],
            [a.n * b.n, a.d * b.d],
            [ans.d, ans.n],
            [97, 89],
          ]) {
            const r = checkAnswer(p, { n, d }, t);
            assert.ok(r.ok || clean(r.tip));
          }
        }
      }
    }

// Interactive explanations: every question has a whole-number answer that agrees with the engine, and clean words.
const plain = (s) => clean(s.replace(/<[^>]+>/g, " "));
/** Does a step on the picture the way a student would: one allowed action at a time. */
const perform = (p, from, to) => {
  let now = from;
  const run = (what, v) => {
    const r = stage.act(p, now, what, v);
    assert.equal(r.no, "", `${what} is allowed`);
    now = r.s;
  };
  for (const k of ["cols", "rows", "ka", "kb"]) if (k in to && to[k] !== now[k]) run(k, to[k]);
  for (const [k, what] of [
    ["inA", "a"],
    ["inB", "b"],
  ])
    if (to[k] && !now[k]) run(what);
  while ((to.groups ?? 0) > (now.groups ?? 0)) run("group");
  if (to.over && !now.over) run("group");
  return now;
};
const sound = (scenes, p) => {
  const end = scenes.at(-1);
  assert.ok(end.end.length && end.end.every(clean) && !end.ask && !end.task);
  let now = p && stage.fresh(p);
  for (const s of scenes) {
    assert.ok(
      clean(s.title) &&
        (!s.work || plain(s.work)) &&
        (!s.intro || clean(s.intro)) &&
        (!s.after || clean(s.after)),
    );
    // A fraction step starts from a picture the workspace can really show.
    if (p && s.from) assert.deepEqual(stage.clean(p, s.from), s.from);
    if (s.from) now = s.from;
    if (!s.task) continue;
    assert.ok(
      clean(s.task.say(now)) &&
        s.task.target(now) !== undefined &&
        (!s.task.tip || clean(s.task.tip)),
    );
    const to = s.task.apply(now);
    now = p ? perform(p, now, to) : to;
    assert.ok(s.task.done(now), `${s.title} can be finished`);
  }
  for (const s of scenes.slice(0, -1)) {
    assert.ok(s.ask || s.task, "every step asks for something");
    if (!s.ask) continue;
    assert.ok(Number.isInteger(s.answer) && s.answer >= 0 && clean(s.ask) && clean(s.fact), s.ask);
    for (const v of [null, 0, s.answer * 2, 999]) assert.ok(clean(s.hint(v)));
  }
};
for (const a of all.filter((x) => x.n % 3 === 1))
  for (const b of all.filter((x) => x.n % 2 === 0))
    for (const op of OPS) {
      for (const t of [en, es]) sound(walkFraction(a, op, b, t), { a, op, b });
      const raw = rawResult(a, op, b);
      if (!raw) continue;
      const scenes = walkFraction(a, op, b, en);
      const over = op === "÷" && raw.n % raw.d;
      // Dividing with pieces left over asks what part of a group they are.
      if (over)
        assert.ok(
          scenes.at(-2).answer === raw.d && scenes.at(-2).fact.includes(`{${over}/${raw.d}}`),
        );
      // Multiplying asks for the dark pieces, then the pieces in one whole.
      if (op === "×") assert.deepEqual([scenes[1].answer, scenes[2].answer], [raw.n, raw.d]);
      else
        assert.equal(
          scenes.at(over ? -3 : -2).answer,
          op === "÷" ? Math.floor(raw.n / raw.d) : Math.abs(raw.n),
        );
    }

// The workspace: every reachable picture has a sentence, saves and reopens unchanged, and agrees with the engine.
const speaks = (key, rest, t) => {
  assert.ok(t[key] !== undefined, key);
  return clean(typeof t[key] === "function" ? t[key](...rest) : t[key]);
};
let pictures = 0;
for (const a of all.filter((x) => x.n % 3 === 1))
  for (const b of all.filter((x) => x.n % 2 === 0))
    for (const op of OPS) {
      const p = { a, op, b };
      const see = (s) => {
        assert.deepEqual(stage.clean(p, JSON.parse(JSON.stringify(s))), s);
        const [key, ...rest] = stage.status(p, s);
        for (const t of [en, es]) assert.ok(speaks(key, rest, t));
        pictures += 1;
      };
      const moves =
        op === "×"
          ? [
              ["cols", 1],
              ["rows", 1],
              ["cols", 99],
              ["rows", -3],
            ]
          : op === "÷"
            ? [["group"], ["group"], ["ka", 2], ["ungroup"]]
            : [["b"], ["a"], ["b"], ["kb", 3], ["a"]];
      let s = stage.fresh(p);
      see(s);
      for (const [what, v] of moves) {
        const r = stage.act(p, s, what, v);
        if (r.no) for (const t of [en, es]) assert.ok(speaks(r.no, [a], t));
        s = r.s;
        see(s);
      }
      const done = stage.solved(p);
      see(done);
      const raw = rawResult(a, op, b);
      if (op === "×") assert.deepEqual([done.cols * done.rows, a.d * b.d], [raw.n, raw.d]);
      else {
        assert.ok(stage.cutsMatch(p, done) && done.ka <= stage.MAX_CUT && done.kb <= stage.MAX_CUT);
        const [na, nb] = [a.n * done.ka, b.n * done.kb];
        if (op === "÷") assert.equal(done.groups, nb ? Math.floor(na / nb) : 0);
        else assert.deepEqual({ n: op === "+" ? na + nb : na - nb, d: a.d * done.ka }, raw);
      }
      // A right answer is never called the wrong size.
      if (raw && raw.n >= 0) assert.equal(stage.sense(p, raw), null);
      // Later steps name one piece size, so larger cuts that also match do not finish them.
      const larger = stage.matched(p);
      if (larger.ka * 2 <= stage.MAX_CUT && larger.kb * 2 <= stage.MAX_CUT && op !== "×") {
        const extra = { ...stage.solved(p), ka: larger.ka * 2, kb: larger.kb * 2 };
        for (const s of walkFraction(a, op, b, en))
          if (s.task) assert.equal(s.task.done(extra), false, s.title);
      }
      // The cutting step is finished only by the fewest cuts that match.
      const first = walkFraction(a, op, b, en)[0];
      if (first.task && (op === "+" || op === "−") && a.d !== b.d) {
        assert.equal(first.task.done(stage.fresh(p)), false);
        assert.ok(first.task.done({ ...stage.fresh(p), ...stage.matched(p) }));
      }
    }
assert.ok(pictures > 50000);
{
  const p = { a: { n: 3, d: 4 }, op: "−", b: { n: 1, d: 6 } };
  assert.equal(stage.act(p, stage.fresh(p), "b").no, "firstA");
  assert.equal(stage.act(p, stage.fresh(p), "ka", 0).no, "cutLow");
  assert.equal(stage.act(p, stage.fresh(p), "ka", 13).no, "cutHigh");
  for (const bad of [null, 5, "x", { ka: 99 }, { ka: 1, kb: "2" }, { cols: 1, rows: 1 }])
    assert.deepEqual(stage.clean(p, bad), stage.fresh(p));
  // Nothing to pick up: zero is already in place. Nothing to divide by: no false "nothing is left".
  const zero = { n: 0, d: 4 };
  const run = (q, ...moves) =>
    stage.status(
      q,
      moves.reduce((s, m) => stage.act(q, s, ...m).s, stage.fresh(q)),
    )[0];
  assert.equal(run({ a: zero, op: "+", b: p.b }, ["ka", 3], ["kb", 2], ["b"]), "stCount");
  assert.equal(run({ a: zero, op: "−", b: p.b }, ["ka", 3], ["kb", 2], ["b"]), "stNotEnough");
  assert.equal(run({ a: p.a, op: "−", b: zero }, ["a"]), "stCountLeft");
  const byZero = { a: p.a, op: "÷", b: zero };
  assert.equal(stage.act(byZero, stage.fresh(byZero), "group").no, "divZero");
  const say = (op, n, d) => stage.sense({ ...p, op }, { n, d })?.[0];
  assert.deepEqual(
    [say("+", 4, 10), say("−", 5, 6), say("×", 5, 6), say("÷", 1, 2)],
    ["senseAdd", "senseSub", "senseMul", "senseDiv"],
  );
}

for (const d of WALL)
  for (let n = 1; n <= d; n += 1)
    for (const m of wallMatches({ n, d }))
      for (const t of [en, es]) assert.ok(clean(whyEqual({ n, d }, m, t)));
for (const [low, high, start, show] of Object.values(TRY)) {
  assert.ok(low <= start && start <= high);
  for (let v = low; v <= high; v += 1) for (const t of [en, es]) assert.ok(show(v, t).every(clean));
}

for (let i = 0; i < 2000; i += 1) {
  const table = makeTable(i % RATIOS.length, rand);
  assert.ok(validTable(table));
  const base = RATIOS[table.story];
  for (const c of [1, 2, 3]) {
    const r = table.blank[c];
    for (const t of [en, es]) {
      assert.ok(checkRatioCell(table, r, c, base[r] * table.times[c], t).ok);
      const additive = checkRatioCell(table, r, c, base[r] + base[1 - r] * (table.times[c] - 1), t);
      assert.ok(additive.additive && clean(additive.tip));
      assert.ok(clean(checkRatioCell(table, r, c, 999, t).tip));
      const walk = walkRatio(table, c, t);
      sound(walk);
      assert.equal(walk[1].answer, base[r] * table.times[c]);
    }
  }
}
for (const bad of [
  null,
  {},
  { story: "length", times: [1, 2, 3, 4], blank: [null, 0, 1, 0] },
  { story: 99, times: [1, 2, 3, 4], blank: [null, 0, 1, 0] },
  { story: 0, times: [1, 3, 2, 4], blank: [null, 0, 1, 0] },
])
  assert.equal(validTable(bad), false);
console.log(
  `math-fluency-lab: ${checked} fraction results in 2 languages, 7200 problems and 2000 ratio tables and ${pictures} workspace pictures passed`,
);

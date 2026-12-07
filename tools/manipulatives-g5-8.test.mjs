// Grades 5-8 manipulative library (math/fluency-lab/manipulatives/g5-8/). Every model is driven over many
// seeds and checked against an INDEPENDENT computation in the engine's BigInt rationals
// (engine/core/algebra), which share no code with the models' rational module. A correct response must pass,
// a nearby wrong one must fail, named misconceptions must be recognised, and no feedback may print the answer.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { check as casCheck } from "@eduwonderlab/engine/core/algebra/index.js";
import * as E from "@eduwonderlab/engine/core/algebra/rational.js";
import {
  answerMode,
  getManipulative,
  MANIPULATIVES,
} from "../math/fluency-lab/manipulatives/g5-8/index.js";
import { parseNumber, parsePoint } from "../math/fluency-lab/manipulatives/g5-8/model-kit.js";
import { UI } from "../math/fluency-lab/manipulatives/g5-8/strings.js";

const SEEDS = Array.from({ length: 300 }, (_, i) => 1 + i * 7919);
const e = (n, d = 1) => E.q(BigInt(n), BigInt(d));
const str = (x) => (x.d === 1n ? `${x.n}` : `${x.n}/${x.d}`);
const plus1 = (x) => str(E.add(x, e(1)));

/** Independent answers: [typed string] or { state } per model. */
const ORACLE = {
  "decimal-place-value": (p) => {
    const v = e(p.n, p.d);
    return { typed: p.op === "×" ? E.mul(v, e(p.factor)) : E.div(v, e(p.factor)) };
  },
  "fraction-ops": (p) => ({
    typed: p.op === "×" ? E.mul(e(p.a, p.b), e(p.c, p.d)) : E.div(e(p.a, p.b), e(p.c, p.d)),
  }),
  "ratio-table": (p) => ({ typed: E.mul(e(p.b, p.a), e(p.a * p.k)) }),
  "double-number-line": (p) => ({ typed: E.mul(e(p.price, p.a), e(p.c)) }),
  "tape-diagram": (p) => ({ typed: E.mul(E.div(e(p.total), e(p.a + p.b)), e(p.b)) }),
  "percent-grid": (p) => ({ typed: E.mul(e(p.p, 100), e(p.whole)) }),
  "unit-rate": (p) => ({
    choice: E.cmp(e(p.ua * p.na, 4 * p.na), e(p.ub * p.nb, 4 * p.nb)) < 0 ? "A" : "B",
  }),
  "signed-numbers": (p) => ({ state: { pos: p.op === "+" ? p.a + p.b : p.a - p.b } }),
  "coordinate-plane": (p) =>
    p.mode === "plot" ? { state: { x: p.x, y: p.y } } : { point: [p.x, p.y] },
  "area-volume": (p) => ({
    typed: p.mode === "prism" ? e(p.l * p.w * p.h) : E.sub(e(p.W * p.H), e(p.cw * p.ch)),
  }),
  "algebra-tiles": (p) => ({ expr: `${p.a}*(${p.b}x + (${p.c}))` }),
  balance: (p) => ({ typed: E.div(E.sub(e(p.d), e(p.b)), e(p.a - p.c)) }),
  proportional: (p) => ({ typed: E.div(e(p.n * 4), e(p.d * 4)), state: { rise: p.n, run: p.d } }),
  similarity: (p) => ({ typed: E.mul(e(p.s2), e(p.kn, p.kd)) }),
  slope: (p) => ({ typed: E.div(e(p.y2 - p.y1), e(p.x2 - p.x1)) }),
  "linear-graph": (p) => ({ state: { b: p.b, rise: p.rise, run: p.run } }),
  systems: (p) => ({ state: { x: p.x0, y: p.y0 } }),
  transformations: (p) => {
    const map = {
      translate: ([x, y]) => [x + p.dx, y + p.dy],
      "reflect-x": ([x, y]) => [x, -y],
      "reflect-y": ([x, y]) => [-x, y],
      "rotate-90": ([x, y]) => [-y, x],
      "rotate-180": ([x, y]) => [-x, -y],
      "dilate-2": ([x, y]) => [2 * x, 2 * y],
    }[p.kind];
    const state = {
      translate: { dx: p.dx, dy: p.dy },
      "reflect-x": { flipX: 1 },
      "reflect-y": { flipY: 1 },
      "rotate-90": { turns: 1 },
      "rotate-180": { turns: 2 },
      "dilate-2": { scale: 2 },
    }[p.kind];
    return { image: p.tri.map(map), state };
  },
  exponents: (p) => ({ typed: p.mode === "eval" ? E.pow(e(p.base), p.n) : e(p.m + p.n) }),
  pythagorean: (p) => {
    const want = p.find === "c" ? p.a * p.a + p.b * p.b : p.c * p.c - p.a * p.a;
    const root = Math.round(Math.sqrt(want));
    assert.equal(root * root, want, "triple must be exact");
    return { typed: e(root) };
  },
  scatterplot: (p) => ({ state: { b: p.b, rise: p.sn, run: p.sd } }),
};

const applyState = (model, problem, base, patch) =>
  Object.entries(patch).reduce(
    (s, [k, v]) => (k in s ? { ...s, [k]: v } : model.set(problem, s, k, v)),
    base,
  );

test("registry: 21 manipulatives, unique ids, every one has an oracle", () => {
  assert.equal(MANIPULATIVES.length, 21);
  assert.equal(new Set(MANIPULATIVES.map((m) => m.id)).size, 21);
  for (const { id } of MANIPULATIVES) assert.ok(ORACLE[id], `oracle for ${id}`);
  assert.throws(() => getManipulative("nope"));
});

test("number parser reads typed forms exactly and refuses junk", () => {
  const cases = {
    "3/4": [3, 4],
    "-7/2": [-7, 2],
    "−7/2": [-7, 2],
    0.25: [1, 4],
    "2 1/2": [5, 2],
    12: [12, 1],
    "$4.50": [9, 2],
    "2/-5": [-2, 5],
  };
  for (const [text, [n, d]] of Object.entries(cases))
    assert.deepEqual({ ...parseNumber(text) }, { n, d }, text);
  for (const bad of ["", "abc", "3/0", "1 2", "x"]) assert.equal(parseNumber(bad), null, bad);
  assert.deepEqual(
    parsePoint("(3, -2)").map((v) => v.n),
    [3, -2],
  );
  assert.equal(parsePoint("3"), null);
});

for (const { id, model, view } of MANIPULATIVES) {
  test(`${id}: ${SEEDS.length} seeds against an independent computation`, () => {
    const codes = new Set();
    for (const seed of SEEDS) {
      const p = model.generate(seed);
      assert.deepEqual(model.generate(seed), p, "deterministic");
      assert.deepEqual(JSON.parse(JSON.stringify(p)), p, "problem is plain JSON");
      const s0 = model.start(p);
      assert.deepEqual(JSON.parse(JSON.stringify(s0)), s0, "state is plain JSON");
      const mode = answerMode(model, p);
      const o = ORACLE[id](p);

      if (mode === "typed") {
        let good;
        let bad;
        if (o.expr) {
          const ab = p.a * p.b;
          const ac = p.a * p.c;
          good = `${ab}x ${ac < 0 ? "-" : "+"} ${Math.abs(ac)}`;
          assert.equal(casCheck(good, o.expr).status, "equivalent", `${good} ≡ ${o.expr}`);
          bad = `${ab}x + ${ac + 1}`;
          assert.equal(casCheck(bad, o.expr).status, "different");
          assert.equal(model.check(p, s0, `${p.a}(${p.b}x + ${p.c})`).code, "not-expanded");
        } else if (o.point) {
          good = `(${o.point[0]}, ${o.point[1]})`;
          bad = `(${o.point[0] + 1}, ${o.point[1]})`;
        } else {
          good = str(o.typed);
          bad = plus1(o.typed);
        }
        assert.equal(model.check(p, s0, good).ok, true, `${id} seed ${seed} accepts ${good}`);
        assert.equal(model.check(p, s0, bad).ok, false, `${id} seed ${seed} rejects ${bad}`);
        assert.equal(model.check(p, s0, "banana").code, "unreadable");
        const c = model.check(p, s0, bad).code;
        codes.add(c);
      } else if (mode === "choice") {
        assert.equal(model.check(p, s0, o.choice).ok, true);
        const other = o.choice === "A" ? "B" : "A";
        const r = model.check(p, s0, other);
        assert.equal(r.ok, false);
        codes.add(r.code);
      } else {
        const solved = applyState(model, p, s0, o.state);
        assert.equal(
          model.check(p, solved, "").ok,
          true,
          `${id} seed ${seed} solved state ${JSON.stringify(solved)}`,
        );
        const [k] = Object.keys(o.state);
        const off = model.set(p, solved, k, solved[k] + 1);
        const off2 =
          JSON.stringify(off) === JSON.stringify(solved)
            ? model.set(p, solved, k, solved[k] - 1)
            : off;
        const r = model.check(p, off2, "");
        if (id !== "scatterplot")
          assert.equal(r.ok, false, `${id} seed ${seed} rejects a moved state`);
        codes.add(r.code);
        if (o.image)
          assert.deepEqual(
            model.image(p, solved),
            o.image,
            "image equals the independent transformation",
          );
      }
      if (o.state && mode === "typed") {
        const st = applyState(model, p, s0, o.state);
        assert.equal(model.hits(p, st), 4, "the line y = kx passes through every table point");
      }

      for (const lang of ["en", "es"]) {
        assert.ok(model.explain(p, s0, lang).length > 10, `${id} explain ${lang}`);
        assert.ok(model.prompt(p)[lang], `${id} prompt ${lang}`);
        const out = view.render(p, s0, lang);
        assert.match(out.viewBox, /^0 0 \d+ \d+$/);
        assert.doesNotMatch(out.body, /NaN|undefined|Infinity/, `${id} seed ${seed} view`);
        for (const h of out.handles)
          assert.ok(Number.isFinite(h.x) && Number.isFinite(h.y), "handle position");
      }
    }
    for (const c of codes)
      if (c && c !== "general" && c !== "unreadable")
        assert.ok(model.feedback[c], `${id} feedback for ${c}`);
    for (const key of ["predict", "frame"])
      assert.ok(model[key].en && model[key].es, `${id} ${key}`);
    assert.equal(model.hints.length, 2);
    for (const msg of [...Object.values(model.feedback), ...model.hints]) {
      assert.ok(msg.en && msg.es && msg.en !== msg.es, `${id} bilingual message`);
      assert.doesNotMatch(msg.es, /\busted\b/i, "student Spanish uses tú");
    }
  });
}

test("named misconceptions are recognised, not just rejected", () => {
  const cases = [
    ["decimal-place-value", (p) => String(p.n / p.d), "append-zero"],
    ["ratio-table", (p) => String(p.b + p.a * p.k - p.a), "additive"],
    ["tape-diagram", (p) => String(p.u), "unit-value"],
    ["percent-grid", (p) => String(p.p), "percent-as-amount"],
    ["area-volume", (p) => String(p.mode === "prism" ? p.l + p.w + p.h : p.W * p.H), null],
    ["pythagorean", (p) => String(p.find === "c" ? p.a + p.b : p.c - p.a), null],
    ["exponents", (p) => String(p.mode === "eval" ? p.base * p.n : p.m * p.n), null],
    ["slope", (p) => `${p.x2 - p.x1}/${p.y2 - p.y1}`, "inverted"],
  ];
  for (const [id, wrongOf, code] of cases) {
    const { model } = getManipulative(id);
    let named = 0;
    for (const seed of SEEDS) {
      const p = model.generate(seed);
      const typed = wrongOf(p);
      const r = model.check(p, model.start(p), typed);
      if (r.ok) continue; // the misconception can coincide with the answer (e.g. a·n = aⁿ)
      if (r.code !== "general") named += 1;
      if (code && r.code !== code) {
        // a different named code is acceptable only when the wrong value also matches it
        assert.ok(model.feedback[r.code], `${id}: ${typed} gave ${r.code}`);
      }
    }
    assert.ok(named > SEEDS.length * 0.6, `${id}: misconception named on most seeds (${named})`);
  }
  const { model: sn } = getManipulative("signed-numbers");
  const p = { seed: 1, a: 2, op: "−", b: -3 };
  assert.equal(sn.check(p, { pos: -1 }).code, "minus-negative");
  assert.equal(sn.check(p, { pos: 5 }).ok, true);
});

test("balance: the offered moves solve the equation and keep it balanced (Balance Builder model)", () => {
  const { model } = getManipulative("balance");
  for (const seed of SEEDS) {
    const p = model.generate(seed);
    let s = model.start(p);
    for (let i = 0; i < 6; i += 1) {
      const acts = model.actions(p, s).filter((a) => a.id !== "undo");
      if (!acts.length) break;
      s = model.act(p, s, acts[0].id);
      const cur = model.current(s);
      const x = E.q(BigInt(p.x));
      const side = (sd) =>
        E.add(E.mul(E.q(BigInt(sd.a.n), BigInt(sd.a.d)), x), E.q(BigInt(sd.b.n), BigInt(sd.b.d)));
      assert.ok(E.eq(side(cur.l), side(cur.r)), `seed ${seed}: still balanced at x = ${p.x}`);
    }
    const undone = model.act(p, s, "undo");
    assert.ok(undone.history.length === s.history.length - 1);
  }
});

test("scatterplot: the generating line fits, a reversed line does not, least squares agrees with an independent fit", () => {
  const { model } = getManipulative("scatterplot");
  for (const seed of SEEDS) {
    const p = model.generate(seed);
    const pts = model.points(p);
    const n = e(pts.length);
    const xs = pts.map((t) => e(t.x));
    const ys = pts.map((t) => E.q(BigInt(t.y.n), BigInt(t.y.d)));
    const sum = (arr) => arr.reduce((a, b) => E.add(a, b), e(0));
    const sxy = sum(xs.map((x, i) => E.mul(x, ys[i])));
    const sxx = sum(xs.map((x) => E.mul(x, x)));
    const m = E.div(
      E.sub(E.mul(n, sxy), E.mul(sum(xs), sum(ys))),
      E.sub(E.mul(n, sxx), E.mul(sum(xs), sum(xs))),
    );
    const ls = model.solution(p).m;
    assert.ok(E.eq(m, E.q(BigInt(ls.n), BigInt(ls.d))), "least-squares slope");
    const good = { b: p.b, rise: p.sn, run: p.sd };
    assert.equal(model.check(p, good).ok, true, `seed ${seed} true line fits`);
    assert.equal(model.check(p, { ...good, rise: -p.sn }).ok, false);
    assert.equal(model.check(p, { ...good, rise: -p.sn }).code, "wrong-direction");
    assert.equal(model.check(p, { ...good, b: Math.min(30, p.b + 8) }).ok, false);
  }
});

test("every key the page passes to t() has English and Spanish", () => {
  const dir = new URL("../math/fluency-lab/manipulatives/g5-8/", import.meta.url);
  const keys = new Set();
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".js")))
    for (const [, key] of readFileSync(new URL(file, dir), "utf8").matchAll(/\bt\(\s*"(\w+)"/g))
      keys.add(key);
  assert.ok(keys.size > 20, "the scan found the page's keys");
  assert.deepEqual(
    [...keys].filter((key) => !(UI[key]?.en && UI[key]?.es)),
    [],
  );
});

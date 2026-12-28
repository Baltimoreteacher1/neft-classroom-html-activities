// The second picture must state the same mathematics as the model's readout, at every setting a
// student can reach: each rule of the inequality menu, both solids, and the ends of every control.
import assert from "node:assert/strict";
import { lensFor } from "../curriculum/learning-labs/shared/lens.mjs";
import { esc } from "../curriculum/learning-labs/shared/lens-kit.mjs";
import * as M from "../curriculum/learning-labs/shared/lens-math.mjs";
import { SECOND } from "../curriculum/learning-labs/shared/lens-second.mjs";
import { controls, evaluate } from "../curriculum/learning-labs/shared/math.mjs";
import { blueprints } from "./learning-labs/blueprints.mjs";

const labs = Object.keys(SECOND)
  .concat("inequality:budget")
  .map((key) => {
    const b = blueprints.find((x) => `${x.model.kind}:${x.model.mode}` === key);
    assert.ok(b, `no lab uses ${key}`);
    return b.model;
  });
const draw = (model, values, options = {}, view = {}, lang = "en") => {
  const result = evaluate(model, values, options);
  const html = lensFor(model).render({
    values,
    result,
    view,
    t: (en, es) => (lang === "es" ? es : en),
  });
  assert.ok(
    !/NaN|undefined|Infinity|\[object/.test(html),
    `${model.kind}:${model.mode} ${values} printed a bad token`,
  );
  return { result, html };
};
/** The starting values, then each control alone at its two ends. */
const reach = (model) => [
  model.values,
  ...controls(model).flatMap((c, i) =>
    [c.min, c.max].map((v) => model.values.map((x, j) => (i === j ? v : x))),
  ),
];
const of = (mode) => labs.find((m) => m.mode === mode);
const SIGN = { ">=": "≥", ">": ">", "<=": "≤", "<": "<" };
const number = (mixedText) =>
  mixedText.split(" ").reduce(
    (sum, part) =>
      sum +
      part
        .split("/")
        .map(Number)
        .reduce((a, b) => a / b),
    0,
  );

for (const model of labs)
  for (const values of reach(model))
    for (const lang of ["en", "es"]) draw(model, values, {}, {}, lang);

for (const [symbol, sign] of Object.entries(SIGN)) {
  for (const values of reach(of("entry"))) {
    const [bound, test] = values,
      { html, result } = draw(of("entry"), values, { symbol });
    assert.ok(html.includes(esc(`make x ${sign} ${bound} true`)), `entry table must use ${sign}`);
    const row = html.match(
      new RegExp(
        `<th scope="row">${test} \\([^)]*your test\\)</th><td>[^<]*</td><td[^>]*>(Yes|No)</td>`,
      ),
    );
    assert.equal(
      row?.[1],
      result.pass ? "Yes" : "No",
      `entry ${symbol} ${values}: table and readout disagree`,
    );
  }
  for (const values of reach(of("budget"))) {
    const bound = values[0],
      math = draw(of("budget"), values, { symbol }, { layer: "math" }).html;
    assert.ok(math.includes(`<li>${esc(`x ${sign} ${bound}:`)}`), `budget lens must use ${sign}`);
    assert.equal(
      math.includes('class="point-open"'),
      !symbol.includes("="),
      `budget ${symbol}: circle`,
    );
    assert.equal(
      math.includes("<polygon"),
      symbol.startsWith(">"),
      `budget ${symbol}: arrow only when it does not stop`,
    );
    const whole = draw(of("budget"), values, { symbol }, { layer: "real" }).html;
    const dots = [...whole.matchAll(/<circle cx="([\d.]+)"/g)].map((m) => (Number(m[1]) - 40) / 17);
    assert.deepEqual(
      dots,
      Array.from({ length: 31 }, (_, n) => n).filter((n) => M.holds(n, symbol, bound)),
      `budget ${symbol} ${bound}: whole choices`,
    );
  }
}

for (const values of reach(of("surface")))
  for (const shape of ["prism", "pyramid"]) {
    const { html, result } = draw(of("surface"), values, { shape });
    if (shape === "pyramid" && !result.validShape) {
      assert.match(html, /do not make a pyramid/);
      continue;
    }
    assert.equal(
      html.match(/Total: [^=]+ = ([\d.]+) square units/)[1],
      String(result.value),
      `${shape} ${values}: tape total`,
    );
  }

// Jumps: exact fractions, over every supply and serving size the controls allow.
for (const mode of ["ribbon", "field"]) {
  const [s, p, q] = controls(of(mode));
  for (let a = s.min; a <= s.max; a += s.step)
    for (let b = p.min; b <= p.max; b++)
      for (let c = q.min; c <= q.max; c++) {
        const j = M.jumps(a, b, c);
        assert.ok(
          Math.abs(number(j.quotient) - evaluate(of(mode), [a, b, c]).value) < 1e-9,
          `jumps ${a} ÷ ${b}/${c}: ${j.quotient}`,
        );
        assert.ok(
          Math.abs(number(j.reached) + number(j.leftUnits) - a) < 1e-9,
          `jumps ${a} ÷ ${b}/${c}: reached + left`,
        );
        assert.ok(
          Math.abs(number(j.leftOfJump) * (b / c) - number(j.leftUnits)) < 1e-9,
          `jumps ${a} ÷ ${b}/${c}: part of a jump`,
        );
      }
}

for (const values of reach(of("polygon"))) {
  const { html, result } = draw(of("polygon"), values);
  const last = html.match(/\(whole shape\)<\/th><td>[^=≈]+[=≈] ([\d.,]+)</)[1];
  assert.ok(
    Math.abs(Number(last.replace(/,/g, "")) - result.value) < 1e-3,
    `polygon ${values}: ${last} vs ${result.value}`,
  );
}
for (const values of reach(of("absolute")))
  assert.ok(
    draw(of("absolute"), values).html.includes(
      `= ${evaluate(of("absolute"), values).value} units.`,
    ),
    `distance on the line ${values}`,
  );
for (const values of reach(of("distance")))
  assert.ok(
    draw(of("distance"), values).html.includes(
      `= ${evaluate(of("distance"), values).value} units.`,
    ),
    `street distance ${values}`,
  );
for (const values of reach(of("reflect"))) {
  const { html, result } = draw(of("reflect"), values),
    show = ([x, y]) => `(${x}, ${y})`.replace(/-/g, "−").replace(/−0\b/g, "0");
  assert.ok(
    html.includes(show(result.reflectedX)) && html.includes(show(result.reflectedY)),
    `reflections ${values}`,
  );
}
{
  const { html } = draw(of("spread"), [0, 1, 14, 6, 20, 22, 24, 26]);
  for (const [measure, value] of [
    ["Q1", "3.5"],
    ["Median", "17"],
    ["Q3", "23"],
    ["Range", "26"],
    ["IQR", "19.5"],
  ])
    assert.ok(
      html.includes(`<th scope="row">${measure}</th><td>${value}</td>`),
      `${measure} = ${value}`,
    );
}

assert.equal(M.mixed(22, 3), "7 1/3");
assert.equal(M.mixed(3, 4), "3/4");
assert.equal(M.mixed(10, 2), "5");
// Rounded numbers are marked in the older lenses too.
{
  const spec = (key) =>
    lensFor(blueprints.find((b) => `${b.model.kind}:${b.model.mode}` === key).model);
  const out = (key, values, view = {}) =>
    spec(key).render({ values, result: {}, view, t: (en) => en });
  assert.match(out("percent:whole", [30, 50], { s: 30 }), /1% ≈ 1\.6667/);
  assert.match(out("percent:whole", [20, 8], { s: 20 }), /1% = 0\.4 /);
  assert.match(
    out("percent:discount", [100, 40], { second: 10 }),
    /cannot go down by more than 100%/,
  );
  assert.match(out("percent:discount", [33, 47], { second: 15 }), /≈ \$26\.77/);
}
console.log("learning-labs-sync: second pictures agree with the readouts");

// The main picture marks rounding the same way: a rounded value is never printed as exact.
{
  const { visual } = await import("../curriculum/learning-labs/shared/model.mjs");
  const picture = (key, values) => {
    const model = blueprints.find((x) => `${x.model.kind}:${x.model.mode}` === key)?.model;
    assert.ok(model, `no lab uses ${key}`);
    return visual(model, values, evaluate(model, values, {}));
  };
  assert.match(picture("area:polygon", [4, 6, 0]), /apothem = 3</, "a square's apothem is exact");
  assert.match(picture("area:polygon", [5, 6, 0]), /apothem ≈ 4\.1291</);
  assert.match(picture("fraction:field", [4.5, 2, 3]), /\(≈ 0\.6667 units\)/);
  assert.match(picture("percent:whole", [30, 50]), /Recovered whole: ≈ 166\.6667</);
}
console.log("learning-labs-sync: picture labels mark rounded values");

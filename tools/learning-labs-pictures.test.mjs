// The lab pictures for quantity relationships, and the honesty of the printed equation.
// Each expectation is derived here from the settings, not read back from the renderer.
// The pictures are SVG strings, so they are read as strings: no DOM, and the sweep stays fast.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { predictItem } from "../assets/math-studio/core.mjs";
import { controls, evaluate, fmt } from "../curriculum/learning-labs/shared/math.mjs";
import { visual } from "../curriculum/learning-labs/shared/model.mjs";

const read = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url)));
const labs = read("data/learning-labs.json").labs.map((l) => ({
  id: l.id,
  model: read(`curriculum/learning-labs/${l.id}/content.json`).model,
}));
const byKind = (kind) => labs.filter((l) => l.model.kind === kind);

const CAP = 300;
/** Every setting when the space is small, otherwise a fixed spread plus the corners. */
function settings(model) {
  const fields = controls(model),
    steps = fields.map((f) => Math.round((f.max - f.min) / f.step) + 1);
  const space = steps.reduce((a, b) => a * b, 1),
    at = (i, k) => Number((fields[i].min + k * fields[i].step).toFixed(6));
  if (space <= CAP) {
    return Array.from({ length: space }, (_, n) => {
      let m = n;
      return steps.map((s, i) => {
        const k = m % s;
        m = Math.floor(m / s);
        return at(i, k);
      });
    });
  }
  let seed = 11;
  const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const spread = Array.from({ length: CAP }, () =>
    steps.map((s, i) => at(i, Math.floor(rnd() * s))),
  );
  for (let mask = 0; mask < 1 << fields.length; mask++)
    spread.push(steps.map((s, i) => at(i, (mask >> i) & 1 ? s - 1 : 0)));
  return spread;
}
const draw = (model, values) => visual(model, values, evaluate(model, values));
const printed = (n) => Number(fmt(n).replace(/,/g, ""));

// 1. A rounded result is written with ≈, never with =.
for (const kind of ["division", "rate", "percent", "fraction", "conversion"]) {
  for (const { id, model } of byKind(kind)) {
    for (const v of settings(model)) {
      let r;
      try {
        r = evaluate(model, v);
      } catch {
        continue;
      }
      if (Math.abs(printed(r.value) - r.value) < 1e-9) continue;
      for (const sentence of [r.equation, r.note]) {
        assert.ok(
          !sentence.includes(`= ${fmt(r.value)}`) && !sentence.includes(`= $${fmt(r.value)}`),
          `${id} ${v}: "${sentence}" claims a rounded value is exact`,
        );
      }
      assert.ok(r.equation.includes("≈"), `${id} ${v}: "${r.equation}" needs ≈`);
    }
  }
}
// 10/6 in the unit-price reference is rounded too.
assert.ok(
  !/= \$1\.66/.test(evaluate({ kind: "rate", mode: "shopping", values: [12, 8] }, [12, 8]).note),
);
// An exact result keeps "=".
assert.equal(
  evaluate({ kind: "division", mode: "shipments", values: [12, 2.4] }, [12, 2.4]).equation,
  "12 ÷ 2.4 = 5",
);

// 2. Every picture stays inside its frame at every setting and width.
const attrs = (source) =>
  Object.fromEntries([...source.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
const elements = (html, name) =>
  [...html.matchAll(new RegExp(`<${name}\\b([^>]*)>`, "g"))].map((m) => attrs(m[1]));
for (const kind of ["decimal", "division", "rate", "conversion"]) {
  for (const { id, model } of byKind(kind)) {
    for (const v of settings(model))
      for (const [lang, width] of [
        ["en", 300],
        ["es", 300],
        ["en", 480],
      ]) {
        const html = visual(model, v, evaluate(model, v), lang, width),
          where = `${id} ${v} ${lang} ${width}px`;
        const [, , w, h] = html
          .match(/viewBox="([^"]+)"/)[1]
          .split(/\s+/)
          .map(Number);
        const fits = (x, y) =>
          Number.isFinite(x) &&
          Number.isFinite(y) &&
          x >= -2 &&
          x <= w + 2 &&
          y >= -2 &&
          y <= h + 2;
        const n = (el, a) => Number(el[a] || 0);
        for (const el of elements(html, "rect")) {
          if (String(el.width).includes("%")) continue; // the white page behind the drawing
          assert.ok(
            n(el, "width") >= 0 &&
              fits(n(el, "x"), n(el, "y")) &&
              fits(n(el, "x") + n(el, "width"), n(el, "y") + n(el, "height")),
            `${where}: rect leaves the frame`,
          );
        }
        for (const el of elements(html, "line"))
          assert.ok(
            fits(n(el, "x1"), n(el, "y1")) && fits(n(el, "x2"), n(el, "y2")),
            `${where}: line leaves the frame`,
          );
        for (const el of elements(html, "circle"))
          assert.ok(fits(n(el, "cx"), n(el, "cy")), `${where}: point leaves the frame`);
        for (const el of elements(html, "text"))
          assert.ok(fits(n(el, "x"), n(el, "y")), `${where}: label leaves the frame`);
        for (const el of elements(html, "path")) {
          const [x1, y1, , cy, x2, y2] = el.d.match(/-?[\d.]+/g).map(Number);
          assert.ok(
            fits(x1, y1) && fits(x2, y2) && fits((x1 + x2) / 2, (y1 + cy) / 2),
            `${where}: arc leaves the frame`,
          );
        }
        assert.doesNotMatch(html, /NaN|Infinity|undefined/, where);
      }
  }
}

// 3. The picture shows the relationship: it has to change with the numbers in the right way.
const count = (html, role) => html.split(`data-role="${role}"`).length - 1;
const label = (html) => html.match(/aria-label="([^"]*)"/)[1];
const texts = (html) => [...html.matchAll(/<text\b[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
const receipt = { kind: "decimal", mode: "receipt", values: [2.5, 6] };
assert.equal(count(draw(receipt, [2.5, 6]), "jump"), 6, "one jump per item");
assert.equal(count(draw(receipt, [2.5, 9]), "jump"), 9);
assert.ok(texts(draw(receipt, [2.5, 6])).includes("$15.00"), "the last jump lands on the total");
assert.match(label(draw(receipt, [2.5, 6])), /6 equal jumps of \$2\.50/);

const ship = { kind: "division", mode: "shipments", values: [12, 2.4] };
assert.equal(count(draw(ship, [12, 2.4]), "piece"), 5);
assert.equal(count(draw(ship, [12, 2.4]), "leftover"), 0);
assert.equal(count(draw(ship, [12, 1.8]), "piece"), 6, "12 ÷ 1.8 has six whole shipments");
assert.equal(count(draw(ship, [12, 1.8]), "leftover"), 1, "…and 1.2 left over");
assert.match(label(draw(ship, [12, 1.8])), /6 full shipments of 1\.8 and 1\.2 left over/);
// Float residue must not invent a sliver piece: 7.2 ÷ 0.6 is exactly 12.
assert.equal(count(draw(ship, [7.2, 0.6]), "leftover"), 0);
assert.equal(count(draw(ship, [7.2, 0.6]), "piece"), 12);
// Very many shipments are grouped in tens instead of drawn as hairlines.
assert.ok(count(draw(ship, [180, 0.6]), "piece") <= 30);
assert.ok(texts(draw(ship, [180, 0.6])).some((t) => t.includes("each block is 10 shipments")));

const shop = { kind: "rate", mode: "shopping", values: [12, 8] };
assert.equal(count(draw(shop, [12, 8]), "part"), 8, "the pack price is cut into one part per item");
assert.ok(texts(draw(shop, [12, 8])).includes("1 item: $1.50"), "the price of one item is marked");
assert.match(label(draw(shop, [12, 8])), /1 item matches \$1\.50/);
// The price card is the price alone: "$12 for 8 items ÷ 8 items" would divide by the count twice.
assert.ok(texts(draw(shop, [12, 8])).includes("$12 total"), "the price card shows the price");
assert.ok(
  !texts(draw(shop, [12, 8])).some((t) => t.includes("for 8 items")),
  "the item count appears on its own card only",
);
assert.ok(texts(draw(shop, [12.5, 5])).includes("$12.50 total"), "cents are written as money");
// A price rounded to the cent says so, including one that is exact to more places (13 ÷ 8 = 1.625).
for (const [values, shown] of [
  [[1, 3], "≈$0.33"],
  [[13, 8], "≈$1.63"],
]) {
  const html = draw(shop, values);
  assert.ok(texts(html).includes(`1 item: ${shown}`), `${values}: ${shown}`);
  assert.ok(texts(html).includes(`your pack: ${shown} each`), `${values}: comparison label`);
  assert.match(label(html), /1 item matches about \$/);
}

const feet = { kind: "conversion", mode: "scale", values: [3, 12] };
assert.equal(count(draw(feet, [3, 12]), "unit"), 3, "one equal piece per foot");
assert.ok(texts(draw(feet, [3, 12])).includes("3 ft = 36 in"));
assert.ok(texts(draw(feet, [3, 12])).includes("1 ft = 12 in"));
assert.match(label(draw(feet, [3, 12])), /3 feet matches 36 inches/);
const inches = { kind: "conversion", mode: "expedition", values: [5, 2.54] };
assert.match(label(draw(inches, [5, 2.54])), /5 inches matches 12\.7 centimeters/);

// The Unit 1 lab keeps its earlier two-box picture (Units 1 and 10 are Joel's call).
const budget = draw({ kind: "decimal", mode: "budget", values: [3.5, 12] }, [3.5, 12]);
assert.equal(budget.split('width="210" height="115"').length - 1, 2);
assert.equal(count(budget, "jump"), 0);

// 4. A studio hint built from a rounded equation must not give the answer away.
const item = predictItem(
  { kind: "division", mode: "shipments", values: [12, 1.8] },
  [12, 1.8],
  "2-1",
);
assert.ok(
  !item.hints.join(" ").includes(fmt(12 / 1.8)),
  `hint leaks the answer: ${item.hints.join(" | ")}`,
);

// A data readout has no "=", so the hint must not fall back to printing the whole readout (it holds the answer).
for (const { id, model } of byKind("data")) {
  const asked = predictItem(model, model.values, "2-1");
  if (!asked) continue;
  const said = asked.hints.join(" ");
  assert.ok(!/(Mean|Median|Range) -?\d/.test(said), `${id}: hint prints the readout: ${said}`);
  assert.ok(
    said.includes(
      [...model.values]
        .sort((a, b) => a - b)
        .map(fmt)
        .join(", "),
    ),
    `${id}: hint lists the values in order`,
  );
}

// The $50 marker must not run through the total written just under the number line (y = 150).
const marker = draw(receipt, [5.5, 10]).match(/<line [^>]*class="dashed"[^>]*>/)[0];
assert.ok(
  Math.max(+marker.match(/y1="([\d.]+)"/)[1], +marker.match(/y2="([\d.]+)"/)[1]) <= 159,
  `marker crosses the total: ${marker}`,
);

// A last block that is not ten shipments says how many it is.
assert.ok(
  texts(draw(ship, [37.2, 1.2])).includes("the short block is 1 shipment"),
  "the short block is named",
);
assert.ok(texts(draw(ship, [39.6, 1.2])).includes("the short block is 3 shipments"));
assert.ok(
  !texts(draw(ship, [36, 1.2])).some((t) => t.startsWith("the short block")),
  "no short block at exactly 30",
);

// One of something is singular.
assert.match(label(draw(receipt, [2, 1])), /1 equal jump of \$2\.00 reaches/);
assert.match(
  label(visual(receipt, [2, 1], evaluate(receipt, [2, 1]), "es")),
  /1 salto igual de \$2\.00 llega a/,
);
assert.match(label(visual(shop, [3, 1], evaluate(shop, [3, 1]), "es")), /en 1 parte igual;/);

// A rounded leftover is marked too.
assert.ok(
  evaluate({ kind: "fraction", mode: "portions", values: [0.5, 1, 3] }, [0.5, 1, 3]).note.includes(
    "≈ 0.1667 units remain",
  ),
);

console.log(
  "PASS learning-lab pictures: exact/≈ wording, frames, jumps, shipments and equal-part tapes.",
);

// A price is written to the cent in the equation too: "$1.50", never "$1.5".
{
  const { evaluate: run } = await import("../curriculum/learning-labs/shared/math.mjs");
  assert.equal(run(shop, [12, 8]).equation, "$12 ÷ 8 = $1.50 per item");
  assert.equal(run(shop, [12.5, 5]).equation, "$12.50 ÷ 5 = $2.50 per item");
  assert.equal(run(shop, [10, 6]).equation, "$10 ÷ 6 ≈ $1.6667 per item");
}

// Rounded readouts say so; exact ones do not.
const partition = JSON.parse(JSON.stringify({ kind: "line", mode: "partition", values: [3, -5] }));
assert.match(evaluate(partition).equation, /= −5\/3 ≈ −1\.6667$/);
assert.match(evaluate(partition, [4, -5]).equation, /= −5\/4 = −1\.25$/);
assert.match(evaluate({ kind: "area", mode: "polygon", values: [4, 6, 3] }).equation, /÷ 2 = 36$/);
assert.match(evaluate({ kind: "area", mode: "polygon", values: [6, 4, 3] }).equation, /÷ 2 ≈ /);
assert.match(
  evaluate({ kind: "data", mode: "mean-mad", values: [48, 48, 39, 3, 13, 6, 20, 24] }).note,
  /MAD ≈ 14\.9063\./,
);
assert.match(
  evaluate({ kind: "data", mode: "mean-mad", values: [2, 2, 2, 2, 4, 4, 4, 4] }).note,
  /MAD 1\./,
);
console.log("PASS rounded-readout markers");

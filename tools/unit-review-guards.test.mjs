#!/usr/bin/env node
// Faults found in review of the unit Skill Review: what is read aloud, which lesson a
// question counts for, what a hint points to, and which typed answers are accepted.
import assert from "node:assert/strict";
import { loadUnit, make, UNITS } from "./lib/review-page-loader.mjs";

const SEEDS = 200;
const units = new Map(UNITS.map((u) => [u, loadUnit(u, { externals: true })]));

// Read aloud: 3/4 must never be spoken as 34, nor 3 squared as 32.
for (const [u, ctx] of units) {
  const { speechHtml, catalog } = ctx.RX.Review;
  const said = (html) =>
    speechHtml(html)
      .replace(/<[^>]+>/g, "")
      .replace(/\s+/g, " ");
  const frac = ctx.RX.V.frac(3, 4);
  assert.equal(said(`uses ${frac} meter`), "uses 3/4 meter", `unit ${u} fraction`);
  assert.equal(said("3<sup>2</sup> + 5<sup>4</sup>"), "3 squared + 5 to the power of 4 ");

  assert.equal(said("<table><tr><th>eggs</th><td>8</td><td>44</td></tr></table>"), "eggs, 8, 44, ");

  // A question counts for the lesson it is listed under, at every seed and level.
  for (const [lesson, keys] of Object.entries(catalog(u)))
    for (const key of keys)
      for (let seed = 1; seed <= SEEDS; seed++)
        for (const opts of [{}, { hard: true }])
          assert.equal(make(ctx, key, seed, opts).lesson, lesson, `${key} seed ${seed}`);
}

const u2 = units.get(2);
const number = (text) => Number(String(text).replace(/<[^>]+>/g, ""));
for (let seed = 1; seed <= 3000; seed++)
  for (const opts of [{}, { hard: true }]) {
    // The estimate in the hint is closest to the right choice.
    const q = make(u2, "sr2_placePoint", seed, opts);
    const [, a, b] = q.hints[0].match(/about ([\d.]+), and [\d.]+ is about ([\d.]+)\./);
    const estimate = Number(a) * Number(b);
    assert.ok(estimate > 0, `seed ${seed}: estimate is 0`);
    const gaps = q.options.map((o) => Math.abs(number(o.html) - estimate));
    assert.equal(gaps.indexOf(Math.min(...gaps)), q.answer, `seed ${seed}: ${q.hints[0]}`);

    // A product that is one thousandth off is wrong.
    const p = make(u2, "sr2_decimalProduct", seed, opts);
    assert.equal(u2.RX.check(p, String(p.answer)).correct, true, `seed ${seed} right answer`);
    const near = String(Math.round((p.answer + 0.001) * 1000) / 1000);
    assert.equal(u2.RX.check(p, near).correct, false, `seed ${seed}: ${near} accepted`);
  }

console.log(`PASS unit-review-guards: ${UNITS.length} units, read-aloud, lessons, hints, decimals`);

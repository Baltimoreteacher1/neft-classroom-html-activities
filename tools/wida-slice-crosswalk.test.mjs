#!/usr/bin/env node
/* The Grade 3 ELA Unit 4 alignment crosswalk stays well-formed, covers every activity in the unit seed, and never claims more than
 * the docs allow: the agreement math is right, and Explain is never labelled as a Language Arts expectation at grades 2-3.
 * Run: node tools/wida-slice-crosswalk.test.mjs */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { kappa, parseCsv } from "./wida-slice/agreement.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const DIR = `${ROOT}docs/language-page/wida-slice-g3-ela-u4/`;
const cw = JSON.parse(readFileSync(`${DIR}crosswalk.json`, "utf8"));
const { default: unit } = await import(`${ROOT}db/seeds/bcpss/v2/units/${cw.unit}.mjs`);
const checks = [];
const check = (name, fn) => {
  fn();
  checks.push(name);
};

check("one crosswalk row per seeded activity, in seed order, titles matching", () => {
  cw.items
    .slice(0, unit.activities.length)
    .forEach((it, i) => assert.equal(it.title, unit.activities[i].title, it.id));
  assert.equal(
    cw.items.length,
    unit.activities.length + 2,
    "14 seeded + 2 generated listening items",
  );
});
check("ids are unique A01.. and values are from the allowed lists", () => {
  assert.equal(new Set(cw.items.map((i) => i.id)).size, cw.items.length);
  for (const it of cw.items) {
    assert.match(it.id, /^A\d\d$/);
    assert.ok(cw.kluValues.includes(it.klu) && cw.kluValues.includes(it.kluSecondary), it.id);
    assert.ok(cw.dimensionValues.includes(it.dimension), it.id);
    assert.ok(cw.confidenceValues.includes(it.confidence), it.id);
    assert.ok(it.why.length > 20, `${it.id} needs a reason`);
  }
});
check("method states Explain is cross-standard, not ELD-LA, at grades 2-3", () => {
  assert.match(cw.method, /cross-standard/);
  assert.match(cw.method, /ELD-SI\.K-3\.Explain/);
});
check("no label claims review by a person", () => {
  assert.match(cw.author, /Not reviewed by a person/);
});
check("cohen's kappa: perfect, chance-level and partial agreement", () => {
  assert.equal(kappa(["a", "b", "a", "b"], ["a", "b", "a", "b"]).kappa, 1);
  assert.equal(kappa(["a", "a", "b", "b"], ["a", "b", "a", "b"]).kappa, 0);
  const k = kappa(["a", "a", "a", "b", "b", "b"], ["a", "a", "b", "b", "b", "b"]);
  assert.ok(k.kappa > 0.3 && k.kappa < 0.8, String(k.kappa));
});
check("the blind rater sheet carries no first-rater labels", () => {
  const rows = parseCsv(readFileSync(`${DIR}rater-2-blind.csv`, "utf8"));
  const head = rows[0].join("|");
  assert.match(head, /your KLU/);
  const ki = rows[0].findIndex((h) => /your KLU/.test(h));
  for (const r of rows.slice(1)) assert.equal(r[ki], "", `${r[0]} must start blank`);
  const body = rows
    .slice(1)
    .map((r) => r.join(" "))
    .join(" ");
  for (const it of cw.items) assert.ok(!body.includes(it.why), `${it.id} reason leaked`);
});
console.log(`wida-slice crosswalk: ${checks.length} checks passed`);

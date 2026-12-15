// The activity finder's rules: every question leads somewhere, every result is real, both views agree.
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import {
  DOMAIN,
  ENDS,
  GRADE_RANGE,
  matches,
  NODES,
  nodeFor,
  paths,
  readChoices,
  relax,
  stepBack,
  writeChoices,
} from "../../../lp/assets/strategies/flow.js";
import { nextMove } from "../../../lp/assets/strategies/week-review.js";

const catalog = JSON.parse(fs.readFileSync("lp/assets/strategies/catalog.json", "utf8"));
const unitIds = new Set(catalog.map((r) => r.id));
const pages = new Set(
  JSON.parse(fs.readFileSync("lp/routes.json", "utf8")).routes.map((r) => r.path),
);

test("every answer leads to another question or an end", () => {
  for (const [id, n] of Object.entries(NODES)) {
    assert.ok(n.options.length, id);
    for (const o of n.options) assert.ok(NODES[o.next] || ENDS.includes(o.next), `${id}.${o.id}`);
  }
});
test("every path ends with real activities, or says what to change", () => {
  for (const p of paths()) {
    if (p.end === "access") continue;
    const rows = matches(catalog, p.choices);
    for (const r of rows) {
      assert.ok(unitIds.has(r.id));
      if (/^\/(practice|content)\//.test(r.u)) assert.ok(pages.has(r.u.split(/[?#]/)[0]), r.u);
      const [lo, hi] = GRADE_RANGE[p.choices.grade];
      assert.ok(r.g[0] <= hi && r.g[1] >= lo, `${r.id} is outside the grade`);
      if (DOMAIN[p.choices.do]) assert.ok(r.dom.includes(DOMAIN[p.choices.do]), r.id);
    }
  }
});
test("with filters that exclude everything, dropping the named ones always opens something", () => {
  for (const p of paths().filter((x) => x.end === "results"))
    for (const support of ["pictures", "independent"]) {
      const c = { ...p.choices, support, time: "5", format: "print" };
      if (matches(catalog, c).length || !matches(catalog, p.choices).length) continue;
      const ways = relax(catalog, c);
      assert.ok(ways.length, JSON.stringify(c));
      for (const w of ways)
        assert.equal(
          matches(catalog, { ...c, ...Object.fromEntries(w.drop.map((k) => [k, ""])) }).length,
          w.n,
        );
    }
});
test("choices survive the address, and unknown values are dropped", () => {
  const c = readChoices("?grade=6-8&do=subject&subject=math&support=frames&lesson=cur-1.les-2");
  assert.deepEqual(readChoices(writeChoices(c)), c);
  assert.equal(readChoices("?grade=5&do=Speaking").grade, "4-5");
  assert.equal(readChoices("?grade=5&do=Speaking").do, "discuss");
  assert.equal(readChoices("?grade=K").grade, "K");
  const bad = readChoices("?grade=99&do=__proto__&subject=<b>&lesson=../x");
  assert.ok(Object.values(bad).every((v) => v === ""));
  assert.equal(nodeFor(stepBack(c)), "subject");
});
test("a next move needs at least three students and never comes from a skipped activity", () => {
  assert.equal(nextMove({ outcome: "stuck", n: "2" }), "look");
  assert.equal(nextMove({ outcome: "stuck", n: "" }), "reteach");
  assert.equal(nextMove({ outcome: "skipped", n: "20" }), "");
  assert.equal(nextMove(null), "");
});

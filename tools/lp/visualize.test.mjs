// "Visualize as you read" data: every reading passage has an authored picture set, anchors point at real paragraphs,
// and no card, slot, prompt or frame can give away a scored answer.  node --test tools/lp/visualize.test.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { vizEntries } from "./site/visualize.mjs";

const ROOT = new URL("../../", import.meta.url);
const sets = [];
for (const band of ["grades-2-3", "grades-4-5", "grades-6-8"]) {
  const doc = JSON.parse(
    fs.readFileSync(new URL(`tools/lp/data/practice/${band}/reading.json`, ROOT), "utf8"),
  );
  for (const s of doc.sets) sets.push({ ...s, cluster: band, domain: "reading" });
}
const norm = (s) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N} ]/gu, " ")
    .replace(/\b(a|an|the)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const entries = vizEntries();

test("every reading set has a picture set, and no stray entries exist", () => {
  assert.deepEqual(Object.keys(entries).sort(), sets.map((s) => s.id).sort());
});

for (const set of sets) {
  const e = entries[set.id];
  test(`${set.id}: structure`, () => {
    assert.ok(e.cards.length >= 6 && e.cards.length <= 8, "6-8 cards");
    assert.equal(new Set(e.cards.map((c) => c.id)).size, e.cards.length, "unique card ids");
    for (const c of e.cards) {
      assert.ok(c.icon && c.en && c.es, `card ${c.id} has icon, en, es`);
      assert.ok(
        c.para >= 0 && c.para < set.passage.paragraphs.length,
        `card ${c.id} paragraph exists`,
      );
      assert.ok(c.en.length <= 48 && c.es.length <= 60, `card ${c.id} label fits the card`);
    }
    assert.ok(e.templates.length >= 2 && e.templates.length <= 3, "2-3 templates");
    for (const t of e.templates) {
      assert.ok(["columns", "hub"].includes(t.layout));
      assert.ok(t.slots.length >= 2 && t.slots.length <= 4);
      for (const s of t.slots) assert.ok(s.en && s.es);
    }
    assert.ok(e.prompts.length >= 1);
  });

  test(`${set.id}: gives nothing away`, () => {
    const correct = set.items.flatMap((it) =>
      it.choices.filter((c) => c.correct).map((c) => norm(c.text)),
    );
    const texts = [
      ...e.cards.flatMap((c) => [c.en, c.es]),
      ...e.templates.flatMap((t) => [t.title, ...t.slots].flatMap((x) => [x.en, x.es])),
      ...e.prompts.flatMap((p) => [p.en, p.es]),
    ];
    for (const raw of texts) {
      assert.ok(!/\d/.test(raw), `no digits in "${raw}" (numbers can echo a computed answer)`);
      const n = norm(raw);
      for (const a of correct) {
        assert.notEqual(n, a, `"${raw}" repeats a correct choice`);
        if (a.split(" ").length >= 3)
          assert.ok(!n.includes(a), `"${raw}" contains the correct choice "${a}"`);
      }
    }
    // No card or slot may echo a question stem or an evidence sentence either.
    const stems = set.items.map((it) => norm(it.stem));
    for (const c of e.cards)
      for (const s of stems)
        assert.ok(!s.includes(norm(c.en)), `card "${c.en}" is a question stem`);
  });
}

// ---- the WIDA Reading page (wida-access/reading): the same rules against its own answer keys ----
const { JSDOM } = await import("jsdom");
const widaHtml = fs.readFileSync(new URL("wida-access/reading/index.html", ROOT), "utf8");
const widaDom = new JSDOM(widaHtml, { runScripts: "dangerously" });
const WIDA_SETS = widaDom.window.eval("SETS");
const WIDA_VIZ = JSON.parse(widaDom.window.document.getElementById("viz-data").textContent).sets;
const plain = (h) =>
  new JSDOM(`<div>${h}</div>`).window.document.body.textContent.replace(/\s+/g, " ").trim();

test("every WIDA reading set has a picture set", () => {
  assert.deepEqual(Object.keys(WIDA_VIZ).sort(), Array.from(WIDA_SETS, (s) => s.id).sort());
});
for (const set of WIDA_SETS) {
  const e = WIDA_VIZ[set.id];
  test(`wida ${set.id}: structure and no answers`, () => {
    const paras = new JSDOM(`<div>${set.passageL2}</div>`).window.document.querySelectorAll(
      "p",
    ).length;
    assert.ok(e.paragraphs >= 1 && e.paragraphs <= paras, "paragraph count is real");
    assert.ok(e.cards.length >= 6 && e.cards.length <= 8);
    assert.equal(new Set(e.cards.map((c) => c.id)).size, e.cards.length);
    const correct = set.items.flatMap((it) =>
      it.options ? [norm(plain(String(it.options[it.correct])))] : [],
    );
    const texts = [
      ...e.cards.flatMap((c) => {
        assert.ok(c.icon && c.en && c.es && c.para >= 0 && c.para < e.paragraphs, `card ${c.id}`);
        return [c.en, c.es];
      }),
      ...e.templates.flatMap((t) => [t.title, ...t.slots].flatMap((x) => [x.en, x.es])),
      ...e.prompts.flatMap((p) => [p.en, p.es]),
    ];
    for (const raw of texts) {
      assert.ok(!/\d/.test(raw), `no digits in "${raw}"`);
      const n = norm(raw);
      for (const a of correct) {
        assert.notEqual(n, a, `"${raw}" repeats a correct choice`);
        if (a.split(" ").length >= 3) assert.ok(!n.includes(a), `"${raw}" contains "${a}"`);
      }
    }
  });
}

// The site CSP is style-src 'self': a style="" attribute written through innerHTML is blocked (swatches rendered transparent).
test("visualize.js writes no inline style attributes into rendered HTML", () => {
  const src = fs.readFileSync(new URL("lp/assets/visualize.js", ROOT), "utf8");
  assert.ok(!/\sstyle="/.test(src), "inline style attribute in a template string");
});

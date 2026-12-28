/**
 * Mission settings and design changes (curriculum/projects/studio/settings.mjs).
 *
 * Defects this pins, all live until 2026-12-21: about twenty missions had three settings that differed
 * by one digit under the same template sentence, three identical "Twist" buttons, setting text that
 * contradicted the numbers it loaded, setting text that stated a check's answer, and a fallback
 * standards badge (6.NS.B.3, 6.EE.A.2) on missions that assess something else.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { FAMILY, fieldsFor, format, model } from "../curriculum/projects/studio/math.mjs";
import { PROJECTS } from "../curriculum/projects/studio/projects.mjs";
import { applyChange, MISSION_SETTINGS } from "../curriculum/projects/studio/settings.mjs";
import { oracle } from "./lib/project-studio-oracle.mjs";

const numbersIn = (text) =>
  (text.replaceAll("−", "-").match(/(?<![\d.])-?\d+(?:\.\d+)?/g) || []).map(Number);
const close = (a, b) => Math.abs(a - b) < 1e-9;
const inputsOf = (design) =>
  Object.values(design).flatMap((v) => (typeof v === "string" ? v.split(",").map(Number) : [v]));
/** Numbers the text may state although they are not inputs. Each entry says why. */
const EXTRA = {
  "unit-1-b": [5, 8], // 5/8 m is the 0.625 m input
  "unit-1-c": [5, 8],
  "unit-3-b": [1], // an assist counts as 1 point
  "statistics-a": [10], // the scoring scale
  "unit-6-a": [2], // the exponent
};
const answersOf = (p, design) => model(p, design).checks.map((q) => q.answer);

test("every mission has three settings and three changes, in English and Spanish", () => {
  assert.deepEqual(Object.keys(MISSION_SETTINGS).sort(), PROJECTS.map((p) => p.id).sort());
  for (const p of PROJECTS) {
    const { settings, changes } = MISSION_SETTINGS[p.id];
    assert.equal(settings.length, 3, p.id);
    assert.equal(changes.length, 3, p.id);
    const texts = [
      ...settings.flatMap(([, story, goal]) => [story, goal]),
      ...changes.map(([, , text]) => text),
    ];
    for (const pair of texts) {
      assert.equal(pair.length, 2, p.id);
      for (const t of pair) assert.ok(t.length > 12 && /[.?»”]$/.test(t), `${p.id}: "${t}"`);
      assert.notEqual(pair[0], pair[1], `${p.id}: not translated`);
      assert.deepEqual(
        numbersIn(pair[0]).sort((a, b) => a - b),
        numbersIn(pair[1]).sort((a, b) => a - b),
        `${p.id}: English and Spanish state different numbers: ${pair[0]}`,
      );
    }
    for (const lang of [0, 1])
      assert.equal(new Set(texts.map((t) => t[lang])).size, texts.length, `${p.id}: repeated text`);
  }
});

test("the first setting is the mission default, and every setting has its own math", () => {
  for (const p of PROJECTS) {
    assert.deepEqual(p.contextDesigns[0], p.defaults, p.id);
    for (const design of p.contextDesigns) {
      assert.deepEqual(model(p, design).errors, [], p.id);
      const want = oracle(p, design);
      model(p, design).checks.forEach((q, i) =>
        assert.ok(Math.abs(q.answer - want[i].answer.toNumber()) < 1e-8, `${p.id}/${q.id}`),
      );
    }
    for (const [i, j] of [
      [0, 1],
      [0, 2],
      [1, 2],
    ]) {
      const [x, y] = [answersOf(p, p.contextDesigns[i]), answersOf(p, p.contextDesigns[j])];
      const moved = x.filter((v, k) => !close(v, y[k])).length;
      assert.ok(moved >= 3, `${p.id}: settings ${i} and ${j} share ${6 - moved} of 6 answers`);
    }
  }
});

test("setting text states only its own inputs, never an answer", () => {
  for (const p of PROJECTS) {
    MISSION_SETTINGS[p.id].settings.forEach(([, story, goal], i) => {
      const design = p.contextDesigns[i];
      const allowed = [...inputsOf(design), ...(EXTRA[p.id] || [])];
      for (const text of [...story, ...goal])
        for (const n of numbersIn(text)) {
          assert.ok(
            allowed.some((v) => close(v, n)),
            `${p.id} setting ${i} says ${n}, which is not an input: ${text}`,
          );
          // The locks hide the input `a`, so naming it would hand over the solution.
          if (p.family === "equations") assert.notEqual(n, design.a, `${p.id}: names the secret`);
        }
    });
  }
});

test("each change moves exactly one input to the value it names, from every setting", () => {
  for (const p of PROJECTS) {
    for (const change of MISSION_SETTINGS[p.id].changes) {
      const [key, value, text] = change;
      for (const design of p.contextDesigns) {
        const next = applyChange(design, change);
        const moved = fieldsFor(p).filter((f) => String(next[f.key]) !== String(design[f.key]));
        assert.equal(moved.length, 1, `${p.id}: "${text[0]}" moves ${moved.length} inputs`);
        assert.deepEqual(model(p, next).errors, [], `${p.id}: ${text[0]}`);
        const [x, y] = [answersOf(p, design), answersOf(p, next)];
        assert.ok(
          x.some((v, k) => !close(v, y[k])),
          `${p.id}: "${text[0]}" changes no answer`,
        );
      }
      // A new secret is announced without its value; every other change names the new number.
      const named = numbersIn(text[0]);
      if (p.family === "equations" && key === "a") assert.deepEqual(named, [], p.id);
      else assert.ok(named.includes(value), `${p.id}: "${text[0]}" does not say ${format(value)}`);
    }
  }
});

test("data changes keep a legal data set and are safe to repeat", () => {
  const twelve = { data: "1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12" };
  assert.equal(applyChange(twelve, ["add", 40]).data.split(",").length, 12);
  assert.equal(applyChange({ data: "5, 9, 9, 1" }, ["max", 40]).data, "5, 40, 9, 1");
  assert.equal(applyChange({ data: "5, 9, 9, 1" }, ["min", 7]).data, "5, 9, 9, 7");
});

test("the national standards match the course standards each mission assesses", () => {
  const registry = JSON.parse(readFileSync("data/ccss-standards.json", "utf8")).standards;
  // 6.NS.A.1 -> 6.NS.1, 6.RP.A.3c -> 6.RP.3
  const plain = (code) => code.replace(/^(6\.[A-Z]+)\.[A-D]\.(\d+).*$/, "$1.$2");
  for (const p of PROJECTS) {
    if (p.id === "unit-6-b") {
      assert.deepEqual(p.crosswalk.ccss, ["6.EE.A.2", "6.EE.A.3", "6.NS.B.4"]);
      continue;
    }
    const shown = new Set(p.crosswalk.ccss.map(plain));
    for (const code of FAMILY[p.family].standards) {
      const old = registry[code]?.oldId;
      if (old)
        assert.ok(shown.has(old.replace(/[a-z]$/, "")), `${p.id}: ${code} (${old}) is not shown`);
    }
  }
});

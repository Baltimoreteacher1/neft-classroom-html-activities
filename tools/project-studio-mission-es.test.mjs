#!/usr/bin/env node
/** Spanish Test step: every guided mission has it, with the same numbers as the English; one-tap facts are whole. */
import assert from "node:assert/strict";
import { changeSentences, isEased } from "../curriculum/projects/studio/easy-finish.mjs";
import { model } from "../curriculum/projects/studio/math.mjs";
import { askEs, evidenceEs, unitEs } from "../curriculum/projects/studio/mission-es.mjs";
import { PROJECTS } from "../curriculum/projects/studio/projects.mjs";

const numbers = (s) => [...new Set(s.match(/\d+(?:\.\d+)?/g) || [])].sort().join(" ");
let asked = 0;
for (const project of PROJECTS) {
  const m = model(project, project.defaults);
  if (!isEased(project)) {
    for (const q of m.checks)
      assert.equal(askEs(project, q.id, m.values), "", `${project.id} is left alone`);
    continue;
  }
  for (const q of m.checks) {
    const es = askEs(project, q.id, m.values);
    assert.ok(es && !/undefined|NaN|\[object/.test(es), `${project.id} ${q.id} has Spanish`);
    // "1 semana" and "UNA taza" aside, both languages must show the same quantities.
    assert.equal(numbers(es), numbers(q.prompt), `${project.id} ${q.id}: ${q.prompt} / ${es}`);
    assert.ok(
      !/^[a-z ]*(dollar|point|cup|square|cubic)/i.test(unitEs(q.unit, { a: "mango", b: "yogur" })),
      `${project.id} ${q.unit} is translated`,
    );
    asked++;
  }
  project.evidence.forEach((_, i) =>
    assert.ok(evidenceEs(project, i), `${project.id} evidence ${i}`),
  );
}

const project = PROJECTS.find((p) => p.id === "unit-2-a");
const before = model(project, project.defaults);
const design = { ...project.defaults, data: "10,20,30,40,50,90" };
const after = model(project, design);
const state = {
  lang: "en",
  design,
  baseline: { design: project.defaults },
  answers: Object.fromEntries(after.checks.map((q) => [q.id, String(q.answer)])),
  checked: Object.fromEntries(after.checks.map((q) => [q.id, true])),
};
const facts = changeSentences(project, state);
assert.ok(facts.length >= 3 && facts.length <= before.checks.length);
for (const lang of ["en", "es"])
  for (const line of changeSentences(project, { ...state, lang }))
    assert.ok(/\.$/.test(line) && !/___|undefined/.test(line), line);
assert.deepEqual(changeSentences(project, { ...state, baseline: null }), []);
console.log(`PASS project-studio-mission-es: ${asked} Spanish questions.`);

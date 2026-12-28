// A missed counting question must survive a correct answer to the same sentence about a different picture.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { itemKey, itemSignature, signatureOf } from "./mastery-model.js";
import { ALL_SKILLS, generateProblem, seededRandom } from "./problem-bank.js";
import { generateVariant, variantsFor } from "./problem-types-4.js";

const sentence = "How many dots are shown?";
const dots = (count) => ({ question: sentence, model: { type: "dotpattern", dots: Array.from({ length: count }, (_, i) => [i, i]) } });

test("the picture is part of a counting question, and only of a counting question", () => {
  assert.notEqual(signatureOf(dots(9)), signatureOf(dots(3)));
  assert.equal(signatureOf(dots(9)), signatureOf(dots(9)));
  const counters = (filled) => ({ question: sentence, model: { type: "counters", layout: "line", total: 10, filled } });
  assert.notEqual(signatureOf(counters(9)), signatureOf(counters(3)));
  // Signatures already saved on learners' devices for every other question must not change.
  assert.equal(signatureOf({ question: "7 × 8 = ?", model: { type: "array", a: 7, b: 8 } }), itemSignature("7 × 8 = ?"));
  assert.equal(itemSignature("7 × 8 = ?"), "1wgos1r");
  // Addition problems draw counters too. They have no layout and are still their sentence alone.
  const sum = { question: "6 + 3 = ?", model: { type: "counters", total: 10, filled: 6 } };
  assert.equal(signatureOf(sum), itemSignature("6 + 3 = ?"));
});

test("no generator gives two different answers under one signature", () => {
  const answers = new Map();
  const clashes = new Set();
  const see = (skill, item) => {
    if (!item?.question || !item.model || !/^(dotpattern|counters)$/.test(item.model.type)) return;
    const id = `${skill.grade}:${skill.id} ${signatureOf(item)}`;
    const answer = String(item.answers?.[0]);
    if (answers.has(id) && answers.get(id) !== answer) clashes.add(`${skill.grade}:${skill.id} ${itemKey(item)}`);
    answers.set(id, answer);
  };
  for (const skill of ALL_SKILLS)
    for (let seed = 1; seed <= 300; seed += 1) {
      see(skill, generateProblem(skill, seededRandom(seed)));
      for (const level of [1, 3, 5])
        for (const type of variantsFor(skill, level)) if (seed <= 60) see(skill, generateVariant(skill, seededRandom(seed), { level, type }));
    }
  assert.deepEqual([...clashes], []);
  assert.ok(answers.size > 20, `only ${answers.size} counting questions were generated`);
});

test("a saved missed counting question keeps its picture, and a second picture is a second miss", async () => {
  const { emptyTutor, rememberMistake, sanitizeTutor } = await import("./tutor-engine.js");
  const skill = ALL_SKILLS.find((entry) => entry.grade === 0 && entry.id === "subitize");
  const tutor = emptyTutor();
  const item = (count) => ({ ...dots(count), answers: [String(count)] });
  rememberMistake(tutor, skill, item(9), "2");
  rememberMistake(tutor, skill, item(3), "2");
  rememberMistake(tutor, skill, item(3), "1");
  assert.equal(tutor.mistakes.length, 2);
  const saved = sanitizeTutor(JSON.parse(JSON.stringify(tutor))).mistakes;
  assert.deepEqual(saved.map((entry) => entry.original.model.dots.length), [3, 9]);
});

test("missing the same addition problem twice saves one mistake, before and after a reload", async () => {
  const { emptyTutor, rememberMistake, sanitizeTutor } = await import("./tutor-engine.js");
  const skill = ALL_SKILLS.find((entry) => entry.grade === 1 && entry.id === "add-10");
  const item = { question: "6 + 3 = ?", answers: ["9"], model: { type: "counters", total: 10, filled: 6 } };
  const tutor = emptyTutor();
  rememberMistake(tutor, skill, item, "8");
  const saved = sanitizeTutor(JSON.parse(JSON.stringify(tutor)));
  rememberMistake(saved, skill, item, "7");
  assert.equal(saved.mistakes.length, 1);
  assert.equal(saved.mistakes[0].original.model, undefined);
});

test("Repair Studio hands the saved picture to the repair", () => {
  const source = readFileSync(new URL("./e8/adaptive-ui.js", import.meta.url), "utf8");
  assert.match(source, /new RepairStudio\(\{\s*original: \{[^}]*model: m\.original\.model/);
});

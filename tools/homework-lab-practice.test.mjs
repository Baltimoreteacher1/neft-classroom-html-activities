import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { LAB_URL, labFiles } from "../scripts/lib/homework-lab.mjs";

const src = readFileSync(
  new URL("../scripts/lib/homework-lab.practice.js", import.meta.url),
  "utf8",
);
const bundle = Object.values(labFiles())[0];

test("the practice stage ships in the one homework lab bundle", () => {
  for (const mark of ["hw-trail__dot", "hw-sure-reply", "data-lab-fold"])
    assert.ok(bundle.includes(mark), `${mark} is missing from ${LAB_URL}`);
});

test("the confidence tap is never stored or sent", () => {
  assert.doesNotMatch(src, /setItem|fetch\(|sendBeacon|XMLHttpRequest/);
});

test("every confidence reply has English and Spanish, and none says wrong", () => {
  const block = src.match(/SURE_REPLY = (\{[\s\S]*?\n\});/)[1];
  const replies = Function(`return ${block}`)();
  assert.deepEqual(Object.keys(replies).sort(), ["no-right", "no-wrong", "yes-right", "yes-wrong"]);
  for (const [en, es] of Object.values(replies)) {
    assert.ok(en && es && en !== es);
    assert.doesNotMatch(en, /\bwrong\b|incorrect/i);
  }
});

test("the next step and the grown-up's turn ship in the bundle, bilingual, with nothing stored", () => {
  for (const mark of ["hw-turn", "hw-sure-next", "data-talked", "data-open-idea", "data-open-"])
    assert.ok(bundle.includes(mark), `${mark} is missing from ${LAB_URL}`);
  const turn = Function(`${src.match(/var TURN = (\[[\s\S]*?\n\]);/)[0]}; return TURN;`)();
  assert.ok(turn.length >= 6);
  for (const row of turn) {
    assert.equal(row.length, 4);
    assert.ok(row.every((t) => t.trim().length > 8));
    assert.doesNotMatch(row.join(" "), /\d/, "a grown-up prompt must not need or carry numbers");
  }
  const why = Function(`${src.match(/var WHY = (\[[\s\S]*?\n\]);/)[0]}; return WHY;`)();
  assert.equal(why.length, 4);
  assert.ok(why.every((r) => r.length === 4 && r[0] !== r[1]));
});

test("cards made for one state are swept when the problem changes state", () => {
  assert.match(src, /function sweepCards/);
  assert.match(src, /querySelectorAll\("\.problem-section"\), sweepCards/);
});

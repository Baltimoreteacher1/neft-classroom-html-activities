import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { JSDOM } from "jsdom";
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

test("an idle practice page stops drawing: unchanged counters are not rewritten", async () => {
  const source = readFileSync(
    new URL("../scripts/lib/homework-lab.practice.js", import.meta.url),
    "utf8",
  );
  const section = (n, cls) =>
    `<section class="problem-section ${cls}" id="problem_${n}"></section>`;
  const { window: w } = new JSDOM(
    `<!doctype html><html data-unit="6"><body><div id="hw_panel_check">
    <div id="fp_sets_nav"><p id="fp_step_indicator"><span id="fp_curr_prob_num_es">1</span> <span id="fp_total_prob_num_es">2</span></p></div>
    <div id="problems">${section(1, "is-active-problem")}${section(2, "")}</div></div></body></html>`,
    { runScripts: "outside-only", pretendToBeVisual: true },
  );
  const frames = async (n) => {
    for (let i = 0; i < n; i++) await new Promise((done) => w.requestAnimationFrame(() => done()));
  };
  w.eval(source);
  await frames(4);
  assert.ok(w.document.querySelector("[data-trail]"), "the trail was drawn");
  let changes = 0;
  new w.MutationObserver((list) => {
    changes += list.length;
  }).observe(w.document.body, { childList: true, subtree: true, attributes: true });
  await frames(4);
  w.close(); /* a redraw loop would otherwise keep the test run alive */
  assert.equal(changes, 0);
});

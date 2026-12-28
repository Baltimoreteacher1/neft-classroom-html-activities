// Factory Run (the 3D runner for Lesson 6-5): the questions and the rules, played
// without a browser. Every stage finishes by stamping answers; a wrong stamp keeps
// the gate shut and deals other numbers; Wren waits as long as it takes; numbers
// already tried never return; guessing does not pay; nothing ends the run.
import assert from "node:assert/strict";
import {
  check,
  KINDS,
  makeItem,
  STAGE_KINDS,
  solutionOf,
} from "../../math/games/universe/games/expression-factory/run/questions.js";
import { STRINGS } from "../../math/games/universe/games/expression-factory/run/strings.js";
import {
  input,
  newRun,
  nextGate,
  STAGES,
  stars,
  tick,
} from "../../math/games/universe/games/expression-factory/run/track.js";

const DT = 1 / 60;
assert.deepEqual(
  STAGES.map((s) => s.id),
  ["words-add", "words-mul", "substitute", "two-step", "boss"],
);
assert.deepEqual(Object.keys(STRINGS.en).sort(), Object.keys(STRINGS.es).sort());

/** The independent evaluator. */
const js = (text) =>
  Function(`return ${text.replaceAll("×", "*").replaceAll("÷", "/").replaceAll("−", "-")}`)();

for (const [key, kind] of Object.entries(KINDS))
  for (const choice of kind.pick) {
    const item = { key, deal: 0, ...kind.make(choice) };
    item.steps.forEach((ask, step) => {
      const said = solutionOf(item, step);
      const r = check(item, step, said);
      assert.ok(r.ok, `${key} ${choice} ${ask}: ${said} refused (${r.refuse})`);
      if (ask !== "expr") assert.equal(js(said), item.value, `${key} ${ask} ${said}`);
    });
    if (item.kind === "eval") {
      assert.ok(Number.isInteger(item.value) && item.value >= 0, `${key} ${choice}`);
      assert.equal(js(item.sub.replace(/\*/g, "×")), item.value);
    }
  }
// A new deal is always new numbers.
for (let seed = 1; seed <= 200; seed++)
  STAGE_KINDS.forEach((kinds, stage) =>
    kinds.forEach((_, at) => {
      for (let d = 0; d < 5; d++)
        assert.notDeepEqual(
          { ...makeItem(stage, at, seed, d), deal: 0 },
          { ...makeItem(stage, at, seed, d + 1), deal: 0 },
        );
    }),
  );
// Slips and unreadable stamps.
const fewer = { key: "fewer", ...KINDS.fewer.make([4, "w"]) };
assert.equal(check(fewer, 0, "w−24").misconception, "op-reversed-subtraction");
const two = { key: "twoPlus", ...KINDS.twoPlus.make([4, [3, 2]]) };
assert.equal(check(two, 2, "18").misconception, "order-of-operations-left-to-right");
assert.ok(!check(two, 0, "34+2").ok);
assert.equal(check(two, 0, "14").refuse, "showSteps");
assert.equal(check(two, 1, "3×4+2").refuse, "doProduct");
assert.ok(!check(two, 1, "14+0").ok);

// Step 2: the product's number or the new line both pass; a refusal says what to do.
for (const [key, choice, good, undone] of [
  ["twoPlus", [8, [4, 4]], ["32", "32+4", "4+32"], "4×8"],
  ["twoMinus", [8, [4, 3]], ["32", "32−3"], "4×8−3"],
  ["twoShare", [6, [3, 4]], ["6", "4+6", "6+4"], "18÷3"],
]) {
  const item = { key, deal: 0, ...KINDS[key].make(choice) };
  for (const said of good) assert.ok(check(item, 1, said).ok, `${key} step 2 refused ${said}`);
  assert.equal(check(item, 1, undone).refuse, "doProduct");
  assert.equal(check(item, 1, "99").ok, false);
  assert.equal(check(item, 1, "99").refuse, undefined);
}
for (const lang of ["en", "es"]) {
  for (const k of ["needAll", "badNumber", "badExpr", "putNumber", "showSteps", "doProduct"])
    assert.ok(STRINGS[lang][k], k);
  assert.match(STRINGS[lang].askMult, /\{op\}/);
}

/** Run a stage, steering round nothing, stamping what `say` returns at each gate. */
function play(s, say, wait = 0) {
  const log = [];
  let idle = wait;
  for (let guard = 0; guard < 300000 && !s.done; guard++) {
    if (s.held) {
      if (idle > 0) idle--;
      else {
        const gate = nextGate(s);
        assert.ok(gate.z - s.dist >= 3.9, "Wren ran into a shut gate");
        input(s, { answer: say(s) });
        idle = wait;
      }
    }
    log.push(...tick(s, DT));
  }
  return log;
}
const right = (s) => solutionOf(s.item, s.step);

for (let seed = 1; seed <= 20; seed++)
  STAGES.forEach((_, stage) => {
    const s = newRun(stage, { seed });
    const log = play(s, right);
    assert.ok(s.done, `stage ${stage} seed ${seed} did not finish`);
    assert.equal(s.firstTry, s.total);
    assert.equal(stars(s.firstTry, s.total), 3);
    assert.equal(log.filter((e) => e.type === "crate").length, s.total);
  });

// A wrong stamp keeps the gate shut and deals again; a long wait changes nothing.
{
  const deals = {};
  const s = newRun(0, { seed: 5, deals });
  play(Object.assign(s, {}), () => "", 0);
  assert.ok(!s.done && s.at === 0, "an empty stamp is not an answer");
  const first = { ...s.item };
  const before = s.dist;
  for (let i = 0; i < 6000; i++) tick(s, DT);
  assert.equal(s.dist, before);
  input(s, { answer: `${s.item.letter}+999` });
  const ev = tick(s, DT);
  assert.ok(ev.some((e) => e.type === "gate" && !e.ok));
  assert.equal(s.at, 0);
  assert.ok(nextGate(s) && s.hint);
  assert.notDeepEqual(s.item.phrase, first.phrase);
  // A restart with the saved deals does not bring the tried numbers back.
  const again = newRun(0, { seed: 9, numbers: 5, deals });
  assert.notDeepEqual(again.item.phrase, first.phrase);
}

// Constant and copying guesses.
let best = 0;
for (const guess of [(i) => `${i.letter}+5`, (i) => `5${i.letter}`, () => "12", () => "6+6"]) {
  let won = 0;
  let all = 0;
  for (let seed = 1; seed <= 200; seed++)
    STAGE_KINDS.forEach((kinds, stage) =>
      kinds.forEach((_, at) => {
        const item = makeItem(stage, at, seed);
        all++;
        if (check(item, 0, guess(item)).ok) won++;
      }),
    );
  best = Math.max(best, won / all);
}
assert.ok(best < 0.03, `a constant guess lifts ${best} of gates`);
// The numbers copied in reading order with one sign.
let copy = 0;
let words = 0;
for (let seed = 1; seed <= 500; seed++)
  [0, 1].forEach((stage) =>
    STAGE_KINDS[stage].forEach((_, at) => {
      const item = makeItem(stage, at, seed);
      words++;
      const n = item.phrase.en.match(/\d+/)?.[0] ?? "2";
      if (check(item, 0, `${item.letter}+${n}`).ok) copy++;
    }),
  );
console.log(
  `run shortcuts: best constant ${(best * 100).toFixed(1)}%, "letter + the number" ${((100 * copy) / words).toFixed(1)}% of word gates`,
);
console.log("PASS factory run");

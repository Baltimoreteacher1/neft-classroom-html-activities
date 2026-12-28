// Games must not mark a right answer wrong, offer two right answers, or draw something that cannot be read.
// Each block below is one defect that shipped.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { drawBins } from "../curriculum/axiom-legends/engine/world.js";
import { buildQuestion, QUESTION_BANK } from "../curriculum/class-boss/questions.js";
import { addressedIds, evaluateTurns, PERSONAS } from "../curriculum/teach-the-machine/personas.js";
import { REPO_ROOT } from "./lib/curriculum-source.mjs";

const read = (f) => readFileSync(join(REPO_ROOT, f), "utf8");

/** The source of one function declared inside a page's inline script. */
function inline(file, name, scope = {}) {
  const src = read(file);
  const at = src.indexOf(`function ${name}(`);
  assert.ok(at >= 0, `${file} has no function ${name}`);
  for (let end = src.indexOf("}", at); end >= 0; end = src.indexOf("}", end + 1)) {
    try {
      return new Function(...Object.keys(scope), `return (${src.slice(at, end + 1)});`)(
        ...Object.values(scope),
      );
    } catch {}
  }
  throw new Error(`${file}: cannot read ${name}`);
}

test("Class Boss factor and multiple questions have exactly one right choice", () => {
  const tag = "factors-multiples-confused";
  const rules = {
    "fm-factor-of": (values, c) => values.n % c === 0,
    "fm-multiple-of": (values, c) => c % values.n === 0,
  };
  for (const [id, right] of Object.entries(rules)) {
    const index = QUESTION_BANK[tag].findIndex((t) => t.id === id);
    assert.ok(index >= 0, id);
    for (let seed = 0; seed < 2000; seed++) {
      const q = buildQuestion(tag, index, seed);
      assert.equal(new Set(q.choices.map(String)).size, 4, `${id} seed ${seed}: ${q.choices}`);
      const rightOnes = q.choices.filter((c) => right(q.values, Number(c)));
      assert.deepEqual(
        rightOnes.map(String),
        [String(q.correct)],
        `${id} seed ${seed}: ${q.choices}`,
      );
    }
  }
});

test("Review Arcade student-made remix never repeats a choice", () => {
  const choices = inline("math/review-arcade/index.html", "remixChoices");
  for (let a = 1; a <= 12; a++)
    for (let b = 1; b <= 12; b++)
      for (let k = 2; k <= 10; k++) {
        const list = choices(a, b, k);
        assert.equal(list[0], String(a * k));
        assert.equal(new Set(list).size, 4, `${a}:${b} ×${k}: ${list}`);
        assert.ok(
          list.every((c) => Number(c) > 0),
          `${a}:${b} ×${k}: ${list}`,
        );
      }
});

test("Practice Arcade keeps a 'Which…' question as a pick-from-list", () => {
  const synthesize = inline("math/games/practice-arcade/index.html", "synthesizeMechanic", {
    normTokens: (s) => String(s).split(/[×*·]/),
    shuffle: (a) => a,
    parseNumeric: (s) => ({ value: Number.parseFloat(String(s)), unit: "|" }),
    precisionStep: () => 1,
  });
  const choose = (prompt, choices) => ({ kind: "choose", prompt, choices, correctIndex: 0 });
  const which = choose("Which percent means MORE than the whole?", ["120", "80", "100", "25"]);
  for (let salt = 0; salt < 6; salt++) assert.equal(synthesize(which, salt), which, `salt ${salt}`);
  // A relative "which" inside a computation is not a choose-among-these question.
  const relative = choose("The tower is 5/6 of one, which is 540 meters. How many meters is it?", [
    "450",
    "90",
  ]);
  assert.equal(synthesize(relative, 1).kind, "entry");
  // A product answer is still built, whatever the stem asks.
  const product = choose("Which is the prime factorization of 36?", ["2 × 2 × 3 × 3", "6 × 6"]);
  assert.equal(synthesize(product, 0).kind, "build");
});

test("Ratio Rush draws the ratio line through the point it plots, however steep", () => {
  const end = inline("math/games/u3-ratio-rush/index.html", "rrLineEnd");
  for (let a = 1; a <= 10; a++)
    for (let b = 1; b <= 10; b++) {
      const { x, y } = end(a, b);
      // The point (top, bottom) is drawn at (30 + 18·top, 120 − 9·bottom), so the ray's screen slope is b / 2a.
      assert.ok(Math.abs((120 - y) / (x - 30) - b / (2 * a)) < 1e-9, `${a}:${b} → (${x}, ${y})`);
      assert.ok(
        x > 30 && x <= 210 && y >= 30 && y < 120,
        `${a}:${b} leaves the graph: (${x}, ${y})`,
      );
    }
});

test("Axiom Legends histogram has a whole-number count axis that the bars line up with", () => {
  const bins = [3, 6, 2].map((freq, i) => ({ label: `${i * 10}–${i * 10 + 9}`, freq }));
  const texts = [];
  const rects = [];
  const ctx = {
    save() {},
    restore() {},
    scale() {},
    fillRect: (x, y, w, h) => rects.push({ x, y, w, h }),
    fillText: (text, x, y) => texts.push({ text: String(text), x, y }),
  };
  drawBins(ctx, bins, 300, 1);
  const bars = rects.filter((r) => r.w === 48);
  assert.equal(bars.length, 3);
  const ticks = texts.filter((t) => /^\d+$/.test(t.text));
  assert.deepEqual(
    ticks.map((t) => Number(t.text)),
    [0, 1, 2, 3, 4, 5, 6],
  );
  bars.forEach((bar, i) => {
    const tick = ticks.find((t) => Number(t.text) === bins[i].freq);
    assert.ok(
      Math.abs(bar.y - tick.y) < 1e-9,
      `bar ${i} top does not meet the ${bins[i].freq} line`,
    );
  });
});

test("Teach the Machine does not ask students to say a false rule about dividing straight across", () => {
  // (a/b) ÷ (c/d) = (a÷c)/(b÷d) for every non-zero c and d, so the shortcut never "breaks"; it only gets messy.
  for (const [a, b, c, d] of [
    [5, 6, 2, 3],
    [7, 8, 3, 5],
    [1, 2, 3, 7],
  ])
    assert.ok(Math.abs(a / c / (b / d) - a / b / (c / d)) < 1e-12);
  const tag = "fraction-straight-across-division";
  const persona = PERSONAS[tag];
  assert.doesNotMatch(JSON.stringify(persona.mustAddress), /shortcut breaks|falla en cuanto/);

  // The learner's own idea has to be false, or the seal question offers two true choices.
  // "Bigger by smaller" turns 2/4 ÷ 6/8 into 3/2; the quotient is 2/3.
  assert.match(persona.wrongIdea, /bigger number by the smaller/);
  assert.match(persona.wrongIdeaEs, /mayor entre el menor/);
  assert.notEqual(6 / 2 / (8 / 4), 2 / 4 / (6 / 8));

  // Agreeing with the learner must not win: one item has to correct the order.
  const agrees =
    "Yes, always divide the bigger number by the smaller one. It asks how many fit, and it still works when they do not divide evenly, you can draw a picture of it.";
  assert.equal(evaluateTurns(tag, [{ role: "student", text: agrees }]).convinced, false);
  const corrects =
    "Division asks how many of the second amount fit in the first. The order matters, so divide the first fraction by the second even if it is smaller. Draw a bar model to see it.";
  assert.equal(evaluateTurns(tag, [{ role: "student", text: corrects }]).convinced, true);

  const ticks = (text) => addressedIds(tag, text).includes("order-matters");
  assert.equal(ticks("The order does not matter, it is just like multiplying across."), false);
  assert.equal(ticks("El orden no importa, igual que en la multiplicación."), false);
  assert.equal(ticks("No, el orden importa: la primera entre la segunda."), true);
});

test("the decimal cup hint names the exact amount to pour", () => {
  const file = "math/unit-1/6-ns-b-3game/index.html";
  const cuToStr = inline(file, "cuToStr");
  let cuAmount;
  try {
    cuAmount = inline(file, "cuAmount");
  } catch {}
  for (const type of ["add", "sub"])
    for (let b = 1; b <= 300; b++) {
      let said = "";
      inline(file, "showHint", {
        S: { cur: { type, a: 365, b } },
        SFX: { init() {} },
        cuToStr,
        cuAmount,
        flash: (message) => {
          said = message;
        },
      })();
      const named = (unit) => Number(said.match(new RegExp(`(\\d+) ${unit}s?\\b`))?.[1] ?? 0);
      assert.equal(named("tenth") * 10 + named("hundredth"), b, `${type} b=${b}: ${said}`);
    }
});

test("Monster Math matching compares what the two cards say, not which pair dealt them", () => {
  const dir = "curriculum/monster-math-academy";
  const script = read(`${dir}/index.html`).match(/src="\.\/(assets\/index-[^"]+\.js)"/)?.[1];
  assert.ok(script, "the page names its bundle");
  // The behaviour is tested in the source repo; this only stops an older build coming back.
  assert.doesNotMatch(read(`${dir}/${script}`), /card\.pairId===/);
});

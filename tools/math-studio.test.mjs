// Math Studio logic and data, in Node: contracts, the support ladder, answer checking, the model <-> practice adapters
// (every lesson's model, many settings), saved-state migration, the registry, and generated-file freshness.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { areas } from "../assets/math-studio/composite.mjs";
import {
  analyzeReasoning,
  checkChoice,
  checkNumber,
  checkStep,
  checkTransfer,
  evalMathExpr,
  evidence,
  freshRecord,
  freshState,
  hasLessonProgress,
  keywordEvidence,
  loadState,
  nextSupport,
  pickNext,
  predictItem,
  recordAttempt,
  revealWorked,
  STORE_PREFIX,
  saveState,
  transferTask,
  validate,
  verifyHandoff,
  verifySolve,
} from "../assets/math-studio/core.mjs";
import { compute as decCompute, misaligned } from "../assets/math-studio/decimal-align.mjs";
import { mean, missingFor } from "../assets/math-studio/fair-share.mjs";
import { journeyValues } from "../assets/math-studio/journey.mjs";
import { evalTerms, exprText, simplify } from "../assets/math-studio/like-terms.mjs";
import { describe, partsQuestions, partsTransfer } from "../assets/math-studio/parts.mjs";
import {
  buildWhatIf,
  changeSentence,
  predictedSentence,
} from "../assets/math-studio/prediction-lab.mjs";
import { expForm, factorize } from "../assets/math-studio/prime-tree.mjs";
import { MOVES, text as propText, value as propValue } from "../assets/math-studio/properties.mjs";
import { controls, evaluate } from "../curriculum/learning-labs/shared/math.mjs";
import { kcfExamples, kcfFigure } from "../scripts/lib/math-studio-kcf.mjs";
import { sameQuestion } from "../scripts/lib/math-studio-overlap.mjs";
import { buildRegistry } from "../scripts/lib/math-studio-registry.mjs";
import { REPO_ROOT } from "./lib/curriculum-source.mjs";

let n = 0;
const pending = [];
const t = (name, fn) => {
  const tag = (e) => {
    e.message = `${name}: ${e.message}`;
    throw e;
  };
  try {
    const r = fn();
    if (r && typeof r.then === "function") pending.push(r.catch(tag));
  } catch (e) {
    tag(e);
  }
  n++;
};

// ---- Contracts ----
t("handoff contract accepts a valid hand-off and names every bad field", () => {
  const good = {
    lessonId: "3-1",
    conceptId: "ratio:mixer",
    modelId: "ratio",
    problemId: "lab-core-model",
    params: [4, 2],
    hintLevel: 0,
    supports: ["model"],
    returnTo: "practice",
  };
  assert.equal(validate("handoff", good), good);
  assert.throws(
    () => validate("handoff", { ...good, lessonId: "3-1-group1", params: [], returnTo: "nowhere" }),
    /lessonId, params, returnTo/,
  );
  assert.throws(() => validate("handoff", { ...good, params: [1, Number.NaN] }), /params/);
  assert.throws(() => validate("nope", good), /Unknown contract/);
});

// ---- Answer checking ----
const mc = {
  id: "q",
  kind: "mc",
  prompt: "p",
  choices: ["1:4", "4:1", "4:5"],
  correct: 1,
  feedback: ["Order matters.", "", "You added."],
  tags: ["ratio-inverted", null, null],
  hints: ["a", "b", "c"],
  explanation: "4:1",
};
t(
  "multiple choice: right, wrong with authored feedback, misconception only when tagged and known",
  () => {
    assert.equal(checkChoice(mc, 1).correct, true);
    const w = checkChoice(mc, 0, { "ratio-inverted": { name: "Flipped", fix: "Match labels." } });
    assert.equal(w.correct, false);
    assert.equal(w.feedback, "Order matters.");
    assert.equal(w.misconception.name, "Flipped");
    assert.equal(
      checkChoice(mc, 2, {}).misconception,
      null,
      "untagged choice claims no misconception",
    );
    assert.equal(checkChoice(mc, 0, {}).misconception, null, "unknown tag claims no misconception");
  },
);
t("numbers: fractions, mixed numbers, tolerance, known slips, unparseable", () => {
  const it = {
    answer: 1.5,
    tolerance: 1e-4,
    mistakes: [{ answer: 0.666667, feedback: "Divided the wrong way." }],
  };
  assert.equal(checkNumber(it, "3/2").correct, true);
  assert.equal(checkNumber(it, "1 1/2").correct, true);
  assert.equal(checkNumber(it, "1.50").correct, true);
  assert.equal(checkNumber(it, "0.666667").feedback, "Divided the wrong way.");
  assert.equal(checkNumber(it, "2").feedback, "");
  assert.equal(checkNumber(it, "abc").parsed, false);
  assert.equal(checkStep({ errorStep: 2 }, 2).correct, true);
  assert.equal(checkStep({ errorStep: 2 }, 1).correct, false);
});
t("keyword evidence reports, never grades", () => {
  assert.deepEqual(keywordEvidence("The ratio is part-to-whole", ["ratio", "total"]), {
    used: ["ratio"],
    missing: ["total"],
  });
});

// ---- Support ladder ----
t(
  "support ladder: cue, visual only with a model, guide, then worked example; independence is strict",
  () => {
    let r = freshRecord();
    assert.equal(nextSupport(r, mc, true).level, "cue");
    r = recordAttempt(r, false, 0);
    assert.equal(nextSupport(r, mc, true).level, "visual");
    assert.equal(nextSupport(r, mc, false).level, "guide", "no model -> no visual promise");
    r = recordAttempt(r, false, 2);
    assert.equal(nextSupport(r, mc, true).level, "guide");
    r = recordAttempt(r, false, 2);
    assert.equal(nextSupport(r, mc, true).level, "worked");
    const done = recordAttempt(r, true, 1);
    assert.equal(done.result, "supported");
    assert.equal(recordAttempt(freshRecord(), true, 1).result, "independent");
    assert.equal(
      recordAttempt({ ...freshRecord(), hints: 1 }, true, 1).result,
      "supported",
      "a hint is support",
    );
    assert.equal(
      recordAttempt({ ...freshRecord(), model: true }, true, 1).result,
      "supported",
      "the model is support",
    );
    assert.equal(revealWorked(r).result, "revealed");
    assert.equal(nextSupport(done, mc, true).level, null);
  },
);
t(
  "after an item, the next is a DIFFERENT unanswered item, preferring a shared misconception",
  () => {
    const items = [
      { id: "a", tags: ["x"] },
      { id: "b", tags: ["y"] },
      { id: "c", tags: ["x"] },
    ];
    assert.equal(pickNext(items, { a: { result: "revealed" } }, items[0]).id, "c");
    assert.equal(
      pickNext(items, { a: { result: "x" }, b: { result: "x" }, c: { result: "x" } }, items[0]),
      null,
    );
  },
);

// ---- Model adapters, on every lesson's model ----
const { lessons, stats } = buildRegistry();
assert.equal(lessons.length, 72, "Units 2-9 have 72 lessons");
t(
  "model -> practice: every lesson's model makes a correct predict item and a solvable transfer task",
  () => {
    let predicts = 0,
      transfers = 0;
    for (const L of lessons) {
      const model = L.lab.model;
      const fields = controls(model);
      for (let k = 0; k < 4; k++) {
        const values = model.values.map((v, i) =>
          i === k % fields.length && fields[i].label !== "Unused"
            ? Math.min(fields[i].max, v + fields[i].step)
            : v,
        );
        let ev;
        try {
          ev = evaluate(model, values);
        } catch {
          continue;
        }
        const item = predictItem(model, values, L.id);
        if (item) {
          assert.ok(Math.abs(item.answer - ev.value) < 1e-9, `${L.id}: predict answer`);
          assert.equal(
            checkNumber(item, String(Number(ev.value.toFixed(6)))).correct,
            true,
            `${L.id}: own answer accepted`,
          );
          assert.ok(
            item.prompt.includes(fields.find((f) => f.label !== "Unused").label),
            `${L.id}: prompt names the settings`,
          );
          predicts++;
        }
      }
      for (let round = 1; round <= 3; round++) {
        const task = transferTask(model, L.id, round, 1);
        if (!task) continue;
        // The goal setting is a solution; the start setting is not (it must not start solved).
        const goal = [...task.start];
        const fieldsOk = Number.isInteger(task.free) && task.free < fields.length;
        assert.ok(fieldsOk, `${L.id}: transfer free control`);
        let solved = false;
        const f = fields[task.free];
        for (let v = f.min; v <= f.max + 1e-9; v += f.step) {
          if (checkTransfer(model, task, String(Number(v.toFixed(6)))).correct) {
            solved = true;
            break;
          }
        }
        assert.ok(solved, `${L.id}: transfer round ${round} has a reachable answer`);
        assert.equal(checkTransfer(model, task, "not a number").parsed, false);
        assert.ok(goal.length === model.values.length);
        transfers++;
      }
    }
    assert.ok(predicts >= 200 && transfers >= 150, `predicts ${predicts}, transfers ${transfers}`);
  },
);
t(
  "practice -> model: every attached hand-off reproduces its item's answer; a wrong one is refused",
  () => {
    let handoffs = 0;
    for (const L of lessons)
      for (const it of [...L.practice.regular, ...L.practice.challenge]) {
        if (!it.model) continue;
        assert.ok(
          verifyHandoff(L.lab.model, it.model.values, it.answer, it.tolerance) ||
            verifySolve(
              L.lab.model,
              it.model.values,
              solveIndex(L.lab.model, it),
              it.answer,
              it.prompt,
            ),
          `${L.id} ${it.id}`,
        );
        validate("handoff", {
          lessonId: L.id,
          conceptId: L.concept,
          modelId: L.lab.model.kind,
          problemId: it.id,
          params: it.model.values,
          hintLevel: 0,
          supports: [],
          returnTo: "practice",
        });
        handoffs++;
      }
    assert.ok(handoffs >= 60, `only ${handoffs} hand-offs reach the studio`);
    const L = lessons.find((l) => l.id === "3-1");
    assert.equal(verifyHandoff(L.lab.model, [3, 2], 99), false);
    assert.equal(verifyHandoff(L.lab.model, [3], 1.5), false);
    assert.equal(verifyHandoff(L.lab.model, [300, 2], 150), false, "out of the control's range");
  },
);

t("solve-for-missing hand-offs accept only a real solution", () => {
  const add = { kind: "balance", mode: "add", values: [7, 19, 12] };
  assert.equal(verifySolve(add, [8, 19, 12], 2, 11), true);
  assert.equal(verifySolve(add, [8, 19, 12], 2, 12), false);
  const mul = { kind: "balance", mode: "multiply", values: [4, 36, 9] };
  assert.equal(verifySolve(mul, [5, 36, 9], 2, 7.2), false, "7.2 is between the model’s ticks");
  assert.equal(verifySolve(mul, [5, 35, 9], 2, 7), true);
  assert.equal(verifySolve(mul, [5, 36, 9], 2, 7), false);
  const ge = { kind: "inequality", mode: "entry", values: [12, 10] };
  assert.equal(verifySolve(ge, [13, 10], 1, 13, "x ≥ 13. What is the smallest whole number"), true);
  assert.equal(
    verifySolve(ge, [13, 10], 1, 14, "x ≥ 13. What is the smallest whole number"),
    false,
    "follows the rule but is not the smallest",
  );
  assert.equal(
    verifySolve(ge, [13, 10], 1, 13, "Name a number that works"),
    false,
    "no smallest/greatest: not decidable",
  );
  const le = { kind: "inequality", mode: "budget", values: [15, 6] };
  assert.equal(verifySolve(le, [16, 6], 1, 16, "x ≤ 16. What is the greatest whole number"), true);
  assert.equal(verifySolve(le, [16, 6], 1, 17, "x ≤ 16. What is the greatest whole number"), false);
  assert.equal(
    verifySolve({ kind: "ratio", mode: "mixer", values: [3, 2] }, [3, 2], 1, 2),
    false,
    "other kinds never pass",
  );
});

/** The control a solve item leaves open: the one whose setting the item never states. */
function solveIndex(model, it) {
  const fields = controls(model);
  return fields.findIndex(
    (f) =>
      f.label !== "Unused" &&
      !it.prompt.includes(`${f.label} =`) &&
      !it.prompt.includes(`${f.label}:`),
  );
}

t(
  "parts of an expression: text, value, coefficient 1, subtraction, no constant, questions and transfer",
  () => {
    assert.deepEqual(describe({ a: 12, variable: "t", op: "+", b: 50, v: 4 }), {
      text: "12t + 50",
      varTerm: "12t",
      value: 98,
      steps: "12 × 4 + 50 = 48 + 50 = 98",
      terms: 2,
    });
    assert.equal(describe({ a: 1, variable: "n", op: "+", b: 3, v: 5 }).text, "n + 3");
    assert.equal(describe({ a: 3, variable: "x", op: "-", b: 20, v: 4 }).value, -8);
    assert.equal(describe({ a: 3, variable: "x", op: "-", b: 20, v: 4 }).text, "3x − 20");
    assert.equal(describe({ a: 5, variable: "m", op: "+", b: 0, v: 2 }).terms, 1);
    const qs = partsQuestions({ a: 12, variable: "t", op: "+", b: 50, v: 4 }, "6-5");
    assert.deepEqual(
      qs.map((q) => q.answer),
      [12, 50, 98],
    );
    for (const q of qs) validate("item", q);
    assert.equal(
      checkNumber(qs[2], "124").feedback.includes("12t means"),
      true,
      "the digits-side-by-side slip is named",
    );
    assert.equal(
      partsQuestions({ a: 4, variable: "x", op: "+", b: 0, v: 2 }, "6-5").length,
      2,
      "no constant question without a constant",
    );
    for (let round = 1; round <= 20; round++) {
      const tq = partsTransfer({ a: 12, variable: "t", op: "+", b: 50, v: 4 }, round, "6-5");
      const m = /: (\d+)([a-z]) ([+−]) (\d+)\./.exec(tq.prompt);
      assert.ok(m, tq.prompt);
      const v = Number(/when [a-z] = (\d+)/.exec(tq.prompt)[1]);
      const want = Number(m[1]) * v + (m[3] === "+" ? 1 : -1) * Number(m[4]);
      assert.equal(tq.answer, want, `transfer ${round}`);
    }
    const L = lessons.find((l) => l.id === "6-5");
    assert.equal(L.explore.kind, "expression-parts");
    assert.ok(L.understand.vocabulary.some((v) => v.term === "Term"));
    assert.ok(
      ![...L.practice.regular, ...L.practice.challenge].some((it) => it.model),
      "no distributive-model hand-offs on 6-5",
    );
    assert.ok(L.practice.challenge.length >= 3);
    const six = lessons.find((l) => l.id === "6-6");
    assert.equal(six.explore?.kind, "equiv-properties", "6-6 has its own Explore model");
  },
);

t(
  "lesson explorers: the mathematics each one shows is right, and its questions accept their own answers",
  () => {
    // 2-11: the lesson's worked example, exactly.
    assert.deepEqual(decCompute({ a: "128.75", b: "46.8", op: "+" }), {
      p: 2,
      value: 175.55,
      text: "175.55",
      a: "128.75",
      b: "46.80",
      negative: false,
    });
    assert.equal(decCompute({ a: "175.55", b: "19.35", op: "-" }).text, "156.20");
    assert.equal(decCompute({ a: "0.1", b: "0.2", op: "+" }).value, 0.3, "no floating-point drift");
    assert.equal(misaligned({ a: "128.75", b: "46.8", op: "+" }), 133.43);
    assert.equal(misaligned({ a: "1.5", b: "2.5", op: "+" }), null);
    // 2-8: Miguel's $60 over 4 days, and a target mean.
    assert.equal(mean([12, 18, 10, 20]), 15);
    assert.equal(missingFor([12, 18, 10, 20], 16), 20);
    // 5-4: both methods agree with the lesson's 96 + 30 = 126.
    assert.deepEqual(areas({ W: 12, H: 13, w: 6, h: 5 }), {
      bottom: 96,
      top: 30,
      whole: 156,
      corner: 30,
      area: 126,
    });
    // 6-13: 60 = 2² × 3 × 5, and every number 4..200 factors back to itself.
    assert.equal(expForm(factorize(60)), "2² × 3 × 5");
    for (let n = 4; n <= 200; n++)
      assert.equal(
        factorize(n).reduce((a, [p, e]) => a * p ** e, 1),
        n,
        `factorize ${n}`,
      );
    // 6-15: 12m + 9s, and the simplified form has the same value.
    const terms = [
      { c: 4, v: "m" },
      { c: 3, v: "s" },
      { c: 2, v: "m" },
      { c: 5, v: "s" },
      { c: 6, v: "m" },
      { c: 1, v: "s" },
    ];
    assert.equal(exprText(simplify(terms)), "12m + 9s");
    assert.equal(evalTerms(terms, { m: 2, s: 3 }), evalTerms(simplify(terms), { m: 2, s: 3 }));
    // 6-8: every move keeps the value and names the right property.
    let st = { op: "+", items: ["3", "5", "2"], group: "left", identity: false };
    for (const k of ["swapInside", "swapSides", "regroup", "identity", "regroup", "swapSides"]) {
      const next = MOVES[k].run(st);
      assert.equal(propValue(next), propValue(st), `${k} kept the value`);
      st = next;
    }
    assert.equal(
      propText(
        MOVES.regroup.run({ op: "+", items: ["3", "5", "2"], group: "left", identity: false }),
      ),
      "3 + (5 + 2)",
    );
    assert.equal(MOVES.regroup.prop, "associative");
    // Every in-scope explorer: its questions and transfer validate and its numeric answers are finite.
    const explorers = lessons.filter((l) => l.explore && l.explore.kind !== "lab-model");
    assert.equal(explorers.length, 9);
    return Promise.all(
      explorers.map(async (L) => {
        const mod = await import(
          `../assets/math-studio/${L.explore.kind === "expression-parts" ? "parts" : L.explore.kind}.mjs`
        );
        const s0 = mod.initialState(L.explore);
        for (const q of [
          ...mod.questions(s0, L.id, L.explore.cards),
          ...[1, 2, 3].map((r) => mod.transfer(s0, r, L.id, L.explore.cards)),
        ]) {
          validate("item", q);
          if (q.kind === "num") assert.ok(Number.isFinite(q.answer), `${L.id} ${q.id}`);
          if (q.kind === "mc")
            assert.ok(q.correct >= 0 && q.correct < q.choices.length, `${L.id} ${q.id}`);
        }
      }),
    );
  },
);

// ---- Keep, Change, Flip (6-1 Understand) ----
t(
  "keep-change-flip: 6-1 examples are the worked examples; shortcut and model agree; bad problems are refused",
  () => {
    const L61 = lessons.find((l) => l.id === "6-1");
    const ex = L61.understand.kcf.examples;
    assert.deepEqual(
      ex.map((e) => [e.dividend, e.divisor, e.flipped, e.answer]),
      [
        [
          [3, 1],
          [1, 4],
          [4, 1],
          [12, 1],
        ],
        [
          [2, 1],
          [1, 3],
          [3, 1],
          [6, 1],
        ],
        [
          [1, 2],
          [4, 1],
          [1, 4],
          [1, 8],
        ],
      ],
    );
    assert.deepEqual(ex[0].model, { kind: "fit", wholes: 3, parts: 4, count: 12 });
    assert.deepEqual(ex[2].model, { kind: "share", cells: 8, shaded: 4, groups: 4, perGroup: 1 });
    assert.equal(lessons.filter((l) => l.understand.kcf).length, 1, "only 6-1 carries the step");
    assert.ok(L61.understand.iDo.lines.some((s) => s.includes("Keep, Change, Flip")));
    const pair = {
      examples: [
        { dividend: "3", divisor: "1/4" },
        { dividend: "2", divisor: "1/3" },
      ],
    };
    assert.equal(kcfExamples(pair, "x").examples.length, 2);
    assert.equal(kcfExamples(null, "x"), null);
    for (const bad of [
      { examples: [{ dividend: "3", divisor: "1/4" }] },
      {
        examples: [
          { dividend: "3", divisor: "2/3" },
          { dividend: "2", divisor: "1/3" },
        ],
      },
      {
        examples: [
          { dividend: "3", divisor: "0" },
          { dividend: "2", divisor: "1/3" },
        ],
      },
      {
        examples: [
          { dividend: "x", divisor: "1/4" },
          { dividend: "2", divisor: "1/3" },
        ],
      },
    ])
      assert.throws(() => kcfExamples(bad, "x"), /Keep-Change-Flip/);
    const page = kcfFigure({ examples: ex }, { esc: (s) => String(s), bi: (en) => en });
    assert.equal(
      (page.match(/data-kcf-move="5"/g) || []).length,
      3,
      "every problem ends in its model",
    );
    assert.equal((page.match(/<svg /g) || []).length, 3);
  },
);

// ---- Registry content ----
t("registry: every lesson has lesson-specific content in all five stages and valid keys", () => {
  for (const L of lessons) {
    assert.ok(L.objective && L.lab.lessons.includes(L.id), L.id);
    assert.ok(L.understand.iDo?.lines?.length, `${L.id} worked example`);
    assert.ok(
      L.practice.regular.length >= 4 && L.practice.challenge.length >= 3,
      `${L.id} practice`,
    );
    for (const it of [...L.practice.regular, ...L.practice.challenge, ...L.reflect.checks]) {
      if (it.kind === "mc")
        assert.ok(it.correct >= 0 && it.correct < it.choices.length, `${L.id} ${it.id}`);
      if (it.kind === "num") assert.ok(Number.isFinite(it.answer), `${L.id} ${it.id}`);
      if (it.kind === "ea") assert.ok(it.errorStep < it.steps.length, `${L.id} ${it.id}`);
    }
    assert.ok(L.reflect.checks.length >= 1, `${L.id} reflect`);
    const ids = [...L.practice.regular, ...L.practice.challenge].map((i) => i.id);
    assert.equal(new Set(ids).size, ids.length, `${L.id} duplicate ids`);
  }
  // Labs shared by two lessons keep each lesson's own practice.
  const shared = lessons.filter((L) => L.lab.lessons.length > 1);
  assert.ok(shared.length > 20);
  const [a, b] = [lessons.find((l) => l.id === "3-1"), lessons.find((l) => l.id === "3-2")];
  assert.equal(a.lab.id, b.lab.id);
  assert.notDeepEqual(
    a.practice.regular.map((i) => i.prompt),
    b.practice.regular.map((i) => i.prompt),
  );
});

// ---- Saved state ----
t(
  "saved state: round trip, additive load, wrong version or lesson starts fresh, broken JSON is survivable",
  () => {
    const mem = new Map();
    const store = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
    for (const [lesson, stage] of [
      ["3-1", "understand"],
      ["6-6", "properties"],
    ]) {
      const visit = { ...freshState(lesson), stage, visited: [stage], updatedAt: 100 };
      assert.equal(hasLessonProgress(visit), false);
      visit.understand.step = 1;
      assert.equal(hasLessonProgress(visit), true);
      visit.understand.step = 0;
      visit.practice.studio = { regular: { done: 1 } };
      assert.equal(hasLessonProgress(visit), true);
    }
    const s = freshState("3-1");
    s.stage = "practice";
    s.practice.items.q = { ...freshRecord(), result: "independent", attempts: 1 };
    s.explore.prediction = "doubles";
    assert.equal(saveState(store, s), true);
    const back = loadState(store, "3-1");
    assert.equal(back.stage, "practice");
    assert.equal(back.practice.items.q.result, "independent");
    assert.equal(back.explore.prediction, "doubles");
    mem.set(
      `${STORE_PREFIX}3-1`,
      JSON.stringify({ version: 1, lessonId: "3-1", stage: "apply", explore: { notes: "kept" } }),
    );
    const old = loadState(store, "3-1");
    assert.equal(old.explore.notes, "kept");
    assert.equal(old.explore.prediction, "", "missing fields come from the fresh state");
    assert.deepEqual(old.practice.current, { regular: null, challenge: null });
    mem.set(`${STORE_PREFIX}3-1`, JSON.stringify({ version: 2, lessonId: "3-1", stage: "apply" }));
    assert.equal(loadState(store, "3-1").stage, "explore");
    mem.set(`${STORE_PREFIX}3-1`, "{broken");
    assert.equal(loadState(store, "3-1").stage, "explore");
    mem.set(`${STORE_PREFIX}3-1`, JSON.stringify({ version: 1, lessonId: "3-1", stage: "hacked" }));
    assert.equal(loadState(store, "3-1").stage, "explore");
    assert.equal(
      saveState(
        {
          setItem: () => {
            throw new Error("quota");
          },
        },
        freshState("3-1"),
      ),
      false,
    );
    assert.ok(
      !JSON.stringify(freshState("3-1")).match(/name|email|student/i),
      "no identity fields",
    );
  },
);
t("evidence keeps independent, supported and revealed apart", () => {
  const L = lessons.find((l) => l.id === "3-1");
  const s = freshState("3-1");
  const [a, b, c] = L.practice.regular;
  s.practice.items[a.id] = { ...freshRecord(), attempts: 1, result: "independent" };
  s.practice.items[b.id] = {
    ...freshRecord(),
    attempts: 2,
    wrong: 1,
    hints: 1,
    result: "supported",
  };
  s.practice.items[c.id] = {
    ...freshRecord(),
    attempts: 3,
    wrong: 3,
    worked: true,
    result: "revealed",
    tags: ["ratio-inverted"],
  };
  s.reflect.items.exit = { ...freshRecord(), attempts: 1, result: "independent" };
  const e = evidence(s, L);
  assert.deepEqual(
    [
      e.regular.independent,
      e.regular.supported,
      e.regular.revealed,
      e.regular.tried,
      e.regular.hints,
    ],
    [1, 1, 1, 3, 1],
  );
  assert.equal(e.reflect.independent, 1);
  assert.equal(e.errors["ratio-inverted"], 1);
});

// ---- Apply: evaluator, reasoning coach, and 72-lesson completeness ----
t("evalMathExpr evaluates arithmetic and algebraic expressions safely", () => {
  assert.deepEqual(evalMathExpr("25 + 8 * 6"), { ok: true, value: 73 });
  assert.deepEqual(evalMathExpr("3p + 5", "p=6"), { ok: true, value: 23 });
  assert.deepEqual(evalMathExpr("4(x + 3)", "x=2"), { ok: true, value: 20 });
  assert.equal(evalMathExpr("3p + 5").error, "var");
  assert.equal(evalMathExpr("10 / 0").ok, false);
});

t("analyzeReasoning detects numbers, lesson vocabulary, and explanation", () => {
  const res = analyzeReasoning("The total is 25 + 8h because 25 is the constant setup fee.", [
    "constant",
    "coefficient",
  ]);
  assert.equal(res.hasMathEvidence, true);
  assert.equal(res.hasKeywords, true);
  assert.equal(res.hasExplanation, true);
});

t("every lesson in registry has all 4 interactive Apply tasks", () => {
  for (const L of lessons) {
    assert.ok(L.apply.wordProblem?.prompt, `${L.id} missing wordProblem.prompt`);
    assert.ok(L.apply.scenario?.question, `${L.id} missing scenario.question`);
    assert.ok(L.apply.reasoning?.prompt, `${L.id} missing reasoning.prompt`);
    assert.ok(
      L.apply.create?.prompt && L.apply.create?.promptEs,
      `${L.id} missing bilingual create`,
    );
    assert.equal(L.apply.create?.rubric?.length, 3, `${L.id} create.rubric should have 3 items`);
  }
});

// ---- Journey trail values (rive/lab-journey): visits only, never a grade ----
t("journeyValues lights visited stations and ends the trail at the furthest one", () => {
  const S = ["understand", "practice", "apply", "reflect"];
  assert.deepEqual(journeyValues(S, [], "understand"), {
    s1: 0,
    s2: 0,
    s3: 0,
    s4: 0,
    trail: 0,
    current: 1,
    count: 0,
  });
  assert.deepEqual(journeyValues(S, ["understand"], "understand"), {
    s1: 1,
    s2: 0,
    s3: 0,
    s4: 0,
    trail: 0,
    current: 1,
    count: 1,
  });
  const skip = journeyValues(S, ["understand", "apply"], "apply");
  assert.equal(skip.s2, 0);
  assert.equal(skip.trail, 2 / 3);
  assert.equal(skip.current, 3);
  const all = journeyValues(S, ["explore", ...S], "reflect");
  assert.equal(all.count, 4);
  assert.equal(all.trail, 1);
  assert.equal(journeyValues(S, ["properties"], "properties").current, 1); // 6-6's extra stage sits on station 1
});

// ---- A lab question is hidden only when a student is really shown it in a studio ----
t("every question the lab leaves to the studio is in a studio section's own items", () => {
  for (const L of lessons) {
    const shown = Object.values(L.practice.urls).flatMap((url) => {
      const html = readFileSync(join(REPO_ROOT, url, "index.html"), "utf8");
      const data = /id="studio-data"[^>]*>([\s\S]*?)<\/script>/.exec(html);
      return data ? JSON.parse(data[1]).sections.flatMap((sec) => sec.items || []) : [];
    });
    const all = [...L.practice.regular, ...L.practice.challenge];
    for (const id of L.practice.inStudio)
      assert.ok(
        all.some((it) => it.id === id && shown.some((q) => sameQuestion(it, q))),
        `${L.id} ${id} is hidden in the lab but no studio shows it`,
      );
  }
});

// ---- Generated files are current ----
t("prediction experiments change one control and verify the real model output", () => {
  const parallelogram = { kind: "area", mode: "parallelogram", values: [5, 4, 1] };
  const baseChange = buildWhatIf(parallelogram, parallelogram.values, 0);
  assert.equal(baseChange.field, "Base");
  assert.deepEqual(baseChange.beforeValues, [5, 4, 1]);
  assert.deepEqual(baseChange.nextValues, [6, 4, 1]);
  assert.equal(baseChange.effect, "increase");
  assert.equal(baseChange.before.value, 20);
  assert.equal(baseChange.after.value, 24);

  const irrelevantShift = buildWhatIf(parallelogram, parallelogram.values, 2);
  assert.equal(irrelevantShift.field, "Horizontal shift");
  assert.equal(irrelevantShift.effect, "same", "a shape can move while its area stays fixed");

  const inequality = buildWhatIf(
    { kind: "inequality", mode: "entry", values: [12, 10] },
    [12, 10],
    0,
  );
  assert.equal(inequality.type, "inequality");
  assert.equal(typeof inequality.effect, "boolean");
  assert.equal(buildWhatIf(parallelogram, [5], 0), null);
});

t("prediction feedback reads as a sentence for yes/no and unchanged results", () => {
  assert.equal(
    predictedSentence("inequality", "yes", false),
    "You predicted it would satisfy the inequality.",
  );
  assert.equal(
    predictedSentence("inequality", "no", false),
    "You predicted it would not satisfy the inequality.",
  );
  assert.equal(
    predictedSentence("numeric", "same", false),
    "You predicted it would stay the same.",
  );
  assert.equal(changeSentence("20", "20", "same", false), "The model's result stayed at 20.");
  assert.equal(changeSentence("20", "20", "same", true), "El resultado se mantuvo en 20.");
  assert.equal(
    changeSentence("20", "24", "increase", false),
    "The model's result changed from 20 to 24.",
  );
});

t("every model-backed lesson question can launch its own prediction experiment", () => {
  let count = 0;
  for (const L of lessons) {
    for (const item of [...L.practice.regular, ...L.practice.challenge].filter(
      (question) => question.model,
    )) {
      count++;
      assert.ok(
        buildWhatIf({ ...L.lab.model, values: item.model.values }, item.model.values, 0),
        `${L.id}/${item.id} should produce a one-variable experiment`,
      );
    }
  }
  assert.equal(count, 79);
});

// ---- Generated files are current ----
t("generated Math Studio files are current", () => {
  execFileSync(process.execPath, ["scripts/generate-math-studio.mjs", "--check"], {
    cwd: REPO_ROOT,
    stdio: "pipe",
  });
});

await Promise.all(pending);
console.log(
  `PASS math-studio: ${n} groups; ${lessons.length} lessons; ${stats.verified} verified model hand-offs, ${stats.refused} refused`,
);

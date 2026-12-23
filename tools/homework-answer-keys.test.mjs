// Family homework grading: a correct answer is never marked wrong, and copying the
// prompt is never an answer. The sweep covers every machine-graded table cell in
// every lesson config; the page tests drive the real checkProblem.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { cellMatches, renderFillTable } from "@eduwonderlab/engine/components/fill-table.js";
import { JSDOM, VirtualConsole } from "jsdom";
import { ANSWER_MATCH_JS } from "../scripts/homework-answer-match.mjs";
import { tableModel } from "../scripts/lib/homework-problems.mjs";
import { inlineSharedFromDisk } from "../scripts/lib/homework-shared-assets.mjs";
import {
  lessonPath,
  listLessonDirs,
  loadLessonConfig,
  REPO_ROOT,
} from "./lib/curriculum-source.mjs";

// The matcher exactly as a homework page runs it once the lazy algebra check has loaded.
const ALG_EQ = /window\.__hwAlgEq = function[\s\S]*?\n};\n/.exec(
  readFileSync(join(REPO_ROOT, "assets/homework/studio-plus.mjs"), "utf8"),
)[0];
const matcher = runInNewContext(`${ALG_EQ}\n${ANSWER_MATCH_JS}\nNTAnswerMatch;`, { window: {} });
const spanish = JSON.parse(
  readFileSync(join(REPO_ROOT, "data/homework-table-spanish.json"), "utf8"),
);

function gradedCells() {
  const cells = [];
  for (const id of listLessonDirs()) {
    const walk = (node) => {
      if (Array.isArray(node)) return node.forEach(walk);
      if (!node || typeof node !== "object") return;
      if (node.type !== "fill-table") return Object.values(node).forEach(walk);
      const model = tableModel(node);
      for (const row of model.rows) {
        const givens = row
          .filter((c) => !c.isEditable)
          .flatMap((c) => [c.val, c.valEs || spanish[c.val] || ""])
          .filter(Boolean);
        row.forEach((c, i) => {
          if (!c.isEditable || c.selfReview) return;
          cells.push({
            id,
            header: model.headers[i],
            key: c.correctValue,
            keyEs: c.valEs || spanish[c.correctValue] || "",
            accept: c.accept || [],
            givens,
          });
        });
      }
    };
    walk(loadLessonConfig(id));
  }
  return cells;
}

const CELLS = gradedCells();
const grade = (typed, cell) =>
  matcher.isRight(typed, [cell.key, cell.keyEs], { accept: cell.accept, givens: cell.givens });
const tight = (value) => matcher.norm(value).replace(/\s+/g, "");

/** The key as a family might type it. */
function equivalents({ key, keyEs }) {
  const out = [key, ` ${key} `, `${key}.`, key.replace(/−/g, "-")];
  out.push(key.replace(/\s*([+\-−×÷=<>≤≥])\s*/g, "$1"));
  if (keyEs) out.push(keyEs);
  const sum = /^(\d*[a-z]) \+ (\d+|\d*[a-z])$/i.exec(key);
  if (sum) out.push(`${sum[2]} + ${sum[1]}`);
  return out;
}

test("every graded table cell accepts its own key and obvious equivalents", () => {
  assert.ok(CELLS.length > 1500, `sweep only found ${CELLS.length} cells`);
  const failures = [];
  for (const cell of CELLS) {
    for (const typed of [...equivalents(cell), ...cell.accept]) {
      // "5 + n" is not an answer when the row prints it: that one is the prompt.
      if (tight(typed) !== tight(cell.key) && cell.givens.some((g) => tight(g) === tight(typed)))
        continue;
      if (!grade(typed, cell)) failures.push(`${cell.id} [${cell.header}] ${cell.key}: ${typed}`);
    }
  }
  assert.deepEqual([...new Set(failures)], []);
});

test("no graded table cell accepts a copy of what its row already prints", () => {
  const failures = [];
  for (const cell of CELLS) {
    const answers = [cell.key, cell.keyEs, ...cell.accept].map(tight);
    for (const given of cell.givens) {
      if (answers.includes(tight(given))) continue;
      if (grade(given, cell)) failures.push(`${cell.id} [${cell.header}] ${cell.key} <- ${given}`);
    }
  }
  assert.deepEqual([...new Set(failures)], []);
});

test("a rewrite task rejects the prompt reshuffled, and keeps real equivalents", () => {
  const cases = [
    {
      key: "2x + 10",
      given: "2(x + 5)",
      yes: ["2x+10", "10 + 2x", "2*x + 10"],
      no: ["2(x + 5)", "2(x+5)", "(x+5)*2", "2*(5 + x)", "(2x+10)"],
    },
    {
      key: "6(x + 3)",
      given: "6x + 18",
      yes: ["6(x+3)", "6(3 + x)", "6*(x+3)", "(x+3)6", "(x+3)*6"],
      no: ["6x+18", "18 + 6x", "(6x+18)"],
    },
    {
      key: "8x + 11",
      given: "6x + 4 + 2x + 7",
      yes: ["11 + 8x", "8x+11"],
      no: ["2x + 4 + 6x + 7", "7 + 2x + 4 + 6x", "8x + 4 + 7"],
    },
    // Not a rewrite task: the row prints words, so any equal expression counts.
    {
      key: "2(y + 4)",
      given: "Four more than a number, doubled",
      yes: ["2y + 8", "2(4+y)"],
      no: [],
    },
  ];
  for (const { key, given, yes, no } of cases) {
    const cell = { key, keyEs: "", accept: [], givens: [given] };
    for (const typed of yes) assert.ok(grade(typed, cell), `${key}: ${typed} should count`);
    for (const typed of no) assert.ok(!grade(typed, cell), `${key}: ${typed} should not count`);
  }
});

test("a word answer is not matched by the same letters in another order", () => {
  const failures = [];
  for (const cell of CELLS) {
    if (!/[a-z]{2}/i.test(cell.key)) continue;
    const scrambled = [...cell.key].reverse().join("");
    if (tight(scrambled) !== tight(cell.key) && grade(scrambled, cell))
      failures.push(`${cell.id} ${cell.key} <- ${scrambled}`);
  }
  assert.deepEqual([...new Set(failures)], []);
  for (const [key, typed] of [
    ["IV", "VI"],
    ["Equal", "quale"],
    ["Left", "felt"],
    ["No", "on"],
  ]) {
    assert.ok(!grade(typed, { key, keyEs: "", accept: [], givens: [] }), `${key} <- ${typed}`);
  }
});

const PLAIN = [
  ["2-10", "No", ["no", "No."], ["Yes"]],
  ["2-10", "Yes (72)", ["Yes", "yes, 72", "72", "Sí"], ["No", "27.6", "Yes (27)"]],
  [
    "2-10",
    "Mean (no outlier, data is clustered)",
    ["Mean", "the mean", "Media"],
    ["Median", "mode"],
  ],
  [
    "2-10",
    "Median (72 pulls the mean to 27.6, higher than 4 of 5 values)",
    ["Median", "the median", "Mediana"],
    ["Mean", "72"],
  ],
  [
    "5-5",
    "Volume doubled",
    ["doubled", "Double", "it doubled", "The volume doubled", "x2", "2 times", "se duplicó"],
    ["2", "x3", "tripled", "halved", "it stayed the same"],
  ],
  ["6-5", "3n + 2n or 5n", ["5n", "3n + 2n", "3n+2n", "2n+3n", "5 n"], ["5", "6n", "3n", "3n + 2"]],
  ["3-2", "Fountain B", ["B", "b", "Fuente B"], ["A", "Fountain A"]],
  ["6-3", "Equal", ["equal", "They are equal", "same", "neither", "=", "Son iguales"], ["2⁵", ">"]],
  [
    "7-2",
    "0 and 1",
    ["0, 1", "1 and 0", "between 0 and 1", "0 y 1"],
    ["0", "1", "1 and 2", "0.1", "01"],
  ],
  [
    "7-2",
    "-4 and -3",
    ["-4, -3", "-3 and -4", "between -4 and -3"],
    ["3 and 4", "-3 and -2", "-7", "-43", "-4"],
  ],
  ["7-8", "IV", ["Quadrant IV", "quadrant 4", "4", "Cuadrante IV"], ["VI", "III", "1"]],
  ["7-8", "y-axis", ["y axis", "the y-axis", "y", "el eje y"], ["x-axis", "x"]],
  ["8-5", "Open", ["open circle", "an open dot", "círculo abierto"], ["closed circle", "circle"]],
  ["8-5", "Closed", ["closed circle", "filled circle", "punto cerrado"], ["open circle"]],
  ["8-5", "Left", ["to the left", "a la izquierda"], ["to the right"]],
  ["8-5", "Right", ["to the right", "a la derecha"], ["left"]],
];

test("a like-terms work cell takes the ways to show it, and never the copied prompt", () => {
  const cases = [
    {
      key: "6x + 2x = 8x, 4 + 7 = 11",
      prompt: "6x + 4 + 2x + 7",
      yes: [
        "6x+2x=8x",
        "2x + 6x = 8x",
        "6x + 2x = 8x and 4 + 7 = 11",
        "8x, 11",
        "8x and 11",
        "8x",
        "8x + 11",
        "11 + 8x",
      ],
      no: ["6x + 4 + 2x + 7", "2x + 4 + 6x + 7", "7 + 2x + 4 + 6x", "6x + 2x = 12x", "11", "19x"],
    },
    {
      key: "4y + y = 5y, 3 + 9 = 12",
      prompt: "4y + 3 + y + 9",
      yes: [
        "4y+y=5y",
        "y + 4y = 5y",
        "4y + y = 5y and 3 + 9 = 12",
        "5y, 12",
        "5y and 12",
        "5y",
        "5y + 12",
        "12 + 5y",
      ],
      no: ["4y + 3 + y + 9", "y + 3 + 4y + 9", "9 + y + 3 + 4y", "4y + y = 4y", "12", "17y"],
    },
  ];
  for (const id of ["6-15", "6-15-catchup", "6-15-group1", "6-15-group2"]) {
    for (const { key, prompt, yes, no } of cases) {
      const cell = CELLS.find((c) => c.id === id && c.key === key);
      assert.ok(cell, `${id} has no machine-graded cell keyed ${key}`);
      assert.ok(cell.givens.includes(prompt), `${id} row does not print ${prompt}`);
      for (const typed of yes) assert.ok(grade(typed, cell), `${id} ${key}: ${typed} should count`);
      for (const typed of no) assert.ok(!grade(typed, cell), `${id} ${key}: ${typed} is wrong`);
    }
  }
});

test("the plain correct choice counts, and a wrong one still does not", () => {
  for (const [lesson, key, yes, no] of PLAIN) {
    const ids = lesson === "2-10" ? ["2-10", "2-10-group1", "2-10-group2"] : [lesson];
    for (const id of ids) {
      const cell = CELLS.find((c) => c.id === id && c.key === key);
      assert.ok(cell, `${id} has no cell keyed ${key}`);
      for (const typed of yes) assert.ok(grade(typed, cell), `${id} ${key}: ${typed} should count`);
      for (const typed of no) assert.ok(!grade(typed, cell), `${id} ${key}: ${typed} is wrong`);
    }
  }
});

test("2-3 'which is better and why' cells are compared by the family, not string matched", () => {
  const item = loadLessonConfig("2-3").practice.extending[2];
  const why = tableModel(item).rows.map((row) => row[3]);
  assert.equal(why.length, 2);
  for (const cell of why) assert.equal(cell.selfReview, true, cell.correctValue);
});

const pages = new Map();
function page(id) {
  if (!pages.has(id)) {
    const virtualConsole = new VirtualConsole();
    const { window } = new JSDOM(
      inlineSharedFromDisk(REPO_ROOT, readFileSync(lessonPath(id, "homework.html"), "utf8")),
      {
        url: `https://eduwonderlab.com/lessons/${id}/homework?route=full&lang=en`,
        runScripts: "dangerously",
        pretendToBeVisual: true,
        virtualConsole,
        beforeParse(w) {
          w.HTMLElement.prototype.scrollIntoView = () => {};
          w.scrollTo = () => {};
          w.HTMLMediaElement.prototype.play = () => Promise.resolve();
          w.HTMLMediaElement.prototype.pause = () => {};
          w.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, { get: () => () => {} });
        },
      },
    );
    window.eval(ALG_EQ);
    pages.set(id, window);
  }
  return pages.get(id);
}

function gradeOnPage(id, key, typed) {
  const w = page(id);
  const input = [...w.document.querySelectorAll("input.table-input")].find(
    (i) => i.dataset.correct === key,
  );
  assert.ok(input, `${id} homework has no cell keyed ${key}`);
  input.value = typed;
  w.checkProblem(Number(input.closest(".problem-section").id.replace("problem_", "")), {
    silent: true,
  });
  return input.classList.contains("is-correct");
}

test("the generated homework page grades the same way", () => {
  const cases = [
    ["2-3", "Both work — no outlier, data is symmetric", "Both", true],
    ["2-10", "Yes (72)", "Yes", true],
    ["5-5", "Volume doubled", "doubled", true],
    ["6-5", "3n + 2n or 5n", "5n", true],
    ["6-5", "3n + 2n or 5n", "5", false],
    ["6-6", "7x + 1", "2x + 5x + 1", false],
    ["6-14", "2x + 10", "2(x + 5)", false],
    ["6-14", "2x + 10", "2x+10", true],
    ["6-15", "8x + 11", "6x + 4 + 2x + 7", false],
    ["6-15", "6x + 2x = 8x, 4 + 7 = 11", "6x + 4 + 2x + 7", false],
    ["6-15", "6x + 2x = 8x, 4 + 7 = 11", "6x + 2x = 8x", true],
    ["3-2", "Fountain B", "B", true],
    ["7-2", "0 and 1", "0, 1", true],
    ["7-8", "IV", "Quadrant IV", true],
    ["8-5", "Open", "open circle", true],
    ["8-5", "Open", "closed circle", false],
  ];
  for (const [id, key, typed, expected] of cases) {
    assert.equal(gradeOnPage(id, key, typed), expected, `${id} ${key} <- ${typed}`);
  }
});

test("a 'which and why' cell never confirms a wrong choice or red-boxes a family's own words", () => {
  const median =
    "Median — the outlier 50 pulls the mean to 19.2, which is higher than 4 of the 5 values";
  const both = "Both work — no outlier, data is symmetric";
  const marks = (key, typed) => {
    gradeOnPage("2-3", key, typed);
    const input = [...page("2-3").document.querySelectorAll("input.table-input")].find(
      (i) => i.dataset.correct === key,
    );
    return ["is-correct", "is-incorrect"].filter((name) => input.classList.contains(name)).join();
  };
  for (const typed of ["Median", "la mediana"])
    assert.equal(marks(median, typed), "is-correct", typed);
  assert.equal(marks(both, "Both"), "is-correct");
  // Not checkable by string: no check, no red box, and the example is shown beside it.
  for (const typed of ["Mean", "Both", "banana", "median, because 50 is far from the others"])
    assert.equal(marks(median, typed), "", typed);
  assert.equal(marks(both, "the mean, nothing is far away"), "");
  assert.equal(marks(median, ""), "is-incorrect", "an empty cell still asks for an answer");
});

test("an unconfirmed choice never counts the whole problem as correct", () => {
  const median =
    "Median — the outlier 50 pulls the mean to 19.2, which is higher than 4 of the 5 values";
  const w = page("2-3");
  const section = [...w.document.querySelectorAll("input.table-input")]
    .find((input) => input.dataset.correct === median)
    .closest(".problem-section");
  const idx = Number(section.id.replace("problem_", ""));
  const inputs = [...section.querySelectorAll("input.table-input")];
  const check = (choice) => {
    for (const input of inputs)
      input.value = input.dataset.correct === median ? choice : input.dataset.correct;
    const result = w.checkProblem(idx, { silent: true });
    const card = w.document.getElementById(`problem_result_${idx}`);
    return { result, card, classes: section.classList };
  };

  const right = check("Median");
  assert.equal(right.result.correct, true);
  assert.ok(right.classes.contains("correct"));

  const wrong = check("Mean");
  assert.equal(wrong.result.correct, false);
  assert.ok(!wrong.classes.contains("correct"), "card must not turn correct");
  assert.ok(!wrong.classes.contains("incorrect"), "and nothing is marked wrong");
  assert.ok(!wrong.card.classList.contains("is-correct"), wrong.card.textContent);
  assert.match(wrong.card.textContent, /not marked right or wrong/i);
  assert.equal(section.querySelectorAll(".table-input.is-incorrect").length, 0);
});

/** Every lesson-page table cell, as renderFillTable receives it. */
function lessonCells() {
  const cells = [];
  for (const id of listLessonDirs()) {
    const walk = (node) => {
      if (Array.isArray(node)) return node.forEach(walk);
      if (!node || typeof node !== "object") return;
      if (node.type !== "fill-table") return Object.values(node).forEach(walk);
      for (const cell of node.editableCells || []) {
        const givens = (node.rows?.[cell.row] || [])
          .filter((_, col) => !node.editableCells.some((e) => e.row === cell.row && e.col === col))
          .map((value) => String(value?.val ?? value));
        cells.push({
          id,
          key: String(cell.answer),
          keyEs: "",
          accept: [...(cell.accept || []), ...(cell.acceptEs || [])],
          givens,
        });
      }
    };
    walk(loadLessonConfig(id));
  }
  return cells;
}

const LESSON_CELLS = lessonCells();
const SURFACES = [
  ["homework", CELLS, grade],
  [
    "lesson page",
    LESSON_CELLS,
    (typed, cell) => cellMatches(typed, cell.key, cell.accept, cell.givens),
  ],
];
const MIXED = /(\d) +(\d+\s*\/\s*\d+)/g;

test("a mixed number never matches the fraction its digits run into", () => {
  for (const [surface, cells, check] of SURFACES) {
    const failures = [];
    let checked = 0;
    for (const cell of cells) {
      for (const written of [cell.key, cell.keyEs, ...cell.accept]) {
        if (!new RegExp(MIXED.source).test(written)) continue;
        checked++;
        const joined = written.replace(MIXED, "$1$2");
        if (!check(written, cell)) failures.push(`${cell.id} own key ${written}`);
        if (check(joined, cell)) failures.push(`${cell.id} ${written} <- ${joined}`);
      }
    }
    // The lesson-page tables author only the two "-1 1/4" keys.
    assert.ok(checked >= 2, `${surface}: ${checked} mixed numbers`);
    assert.deepEqual(failures, [], surface);
  }
  const cell = (key) => ({ key, keyEs: "", accept: [], givens: [] });
  for (const [surface, , check] of SURFACES) {
    for (const [key, yes, no] of [
      ["2 1/2", ["2 1/2", "2  1/2", "5/2", "2.5"], ["21/2", "10.5"]],
      ["3 1/2", ["3 1/2", "7/2", "3.5"], ["31/2", "15.5"]],
      ["-1 1/4", ["-1 1/4", "-5/4", "-1.25", "−1 1/4"], ["-11/4", "-2.75"]],
      ["5/2 = 2 1/2", ["5/2 = 2 1/2", "5/2=2 1/2", "2 1/2"], ["5/2 = 21/2", "21/2"]],
      ["7/4 = 1 3/4", ["7/4 = 1 3/4", "1 3/4"], ["7/4 = 13/4", "13/4"]],
    ]) {
      for (const typed of yes)
        assert.ok(check(typed, cell(key)), `${surface} ${key}: ${typed} should count`);
      for (const typed of no)
        assert.ok(!check(typed, cell(key)), `${surface} ${key}: ${typed} is wrong`);
    }
  }
});

test("a lesson table still reads a thousands number typed with a space", () => {
  for (const [key, yes, no] of [
    ["1000", ["1 000", "1,000", "1000"], ["1 00", "10 00", "1 0"]],
    ["12000", ["12 000"], ["1 2000", "120 00"]],
  ]) {
    for (const typed of yes) assert.ok(cellMatches(typed, key, [], []), `${key}: ${typed}`);
    for (const typed of no) assert.ok(!cellMatches(typed, key, [], []), `${key}: ${typed}`);
  }
});

test("adding a negative is the same subtraction, however it is bracketed", () => {
  for (const [given, key, yes, no] of [
    [
      "5(6 − y)",
      "30 - 5y",
      ["30 + -5y", "30 + (-5y)", "30+(−5y)", "30 - 5y"],
      ["5(6 + -y)", "5(6 - y)", "30 + 5y"],
    ],
    ["6(n − 2)", "6n - 12", ["6n + -12", "6n + (-12)", "-12 + 6n"], ["6(n + -2)", "6n + 12"]],
    ["30 − 5y", "5(6 - y)", ["5(6 - y)", "5(6 + -y)"], ["30 + -5y", "30 - 5y"]],
  ]) {
    const cell = { key, keyEs: "", accept: [], givens: [given] };
    for (const typed of yes) assert.ok(grade(typed, cell), `${key}: ${typed} should count`);
    for (const typed of no) assert.ok(!grade(typed, cell), `${key}: ${typed} should not count`);
  }
  const failures = [];
  let checked = 0;
  for (const cell of CELLS) {
    const terms = /^(\d*[a-z]?) [-−] (\d*[a-z]?)$/i.exec(cell.key);
    if (!terms || !/[a-z]/i.test(cell.key)) continue;
    checked++;
    for (const typed of [`${terms[1]} + -${terms[2]}`, `${terms[1]} + (-${terms[2]})`])
      if (!grade(typed, cell)) failures.push(`${cell.id} ${cell.key}: ${typed}`);
  }
  assert.ok(checked > 0);
  assert.deepEqual([...new Set(failures)], []);
});

test("a bare number or another letter never passes for a key with a variable", () => {
  for (const [surface, cells, check] of SURFACES) {
    const failures = [];
    let checked = 0;
    for (const cell of cells) {
      const key = /^(\d+)([a-z])$/i.exec(cell.key);
      if (!key) continue;
      checked++;
      const [, number, letter] = key;
      const other = letter === "q" ? "p" : "q";
      // Only the family page reads a written-out "×"; the lesson table never has.
      const written = [cell.key, `${number} ${letter}`];
      if (surface === "homework") written.push(`${number} × ${letter}`);
      for (const typed of written)
        if (!check(typed, cell)) failures.push(`${cell.id} ${cell.key}: ${typed} should count`);
      for (const typed of [number, `${number}${other}`, `${number} tickets`])
        if (check(typed, cell)) failures.push(`${cell.id} ${cell.key} <- ${typed}`);
    }
    assert.ok(checked >= 2, `${surface}: ${checked} variable keys`);
    assert.deepEqual([...new Set(failures)], [], surface);
    // A unit is not a variable: it stays optional.
    const unit = { key: "0.946 L", keyEs: "", accept: [], givens: ["1 qt"] };
    assert.ok(check("0.946", unit), `${surface}: a unit is optional`);
  }
});

test("the lesson-page table takes the same accepted forms", () => {
  const { window } = new JSDOM("<div id='host'></div>");
  globalThis.window = window;
  globalThis.document = window.document;
  const items = [
    [
      loadLessonConfig("2-10").practice.onLevel[1],
      { "0-4": "Mean", "1-3": "Yes", "1-4": "Median" },
    ],
    [loadLessonConfig("6-5").practice.onLevel[3], { "2-2": "5n" }],
    [loadLessonConfig("2-3").practice.extending[2], { "0-3": "Both", "1-3": "Median" }],
  ];
  for (const [item, plain] of items) {
    const host = window.document.createElement("div");
    renderFillTable(host, item);
    for (const input of host.querySelectorAll("input")) {
      const [row, col] = input.dataset.key.split("-").map(Number);
      const keyed = item.editableCells.find((c) => c.row === row && c.col === col);
      input.value = plain[input.dataset.key] ?? String(keyed.answer);
      input.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Enter" }));
      assert.ok(
        input.classList.contains("ft-cell-correct"),
        `${input.dataset.key}: ${input.value}`,
      );
    }
  }
});

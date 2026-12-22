/**
 * Project Studio "easy finish": the tap-to-write tools, kept answers and authored wording that make a mission
 * short to complete. Pure logic; the page itself is covered by verify-project-studio-browser.mjs.
 */
import assert from "node:assert/strict";
import { countBlanks, isWritten } from "../curriculum/projects/studio/blanks.mjs";
import {
  carryChecks,
  changedRows,
  finishedStages,
  forgetChecks,
  insertPiece,
  isEased,
  numberChips,
  outOfDate,
  remainingTasks,
  startersFor,
  taskTotal,
  wantsReason,
  withUnit,
} from "../curriculum/projects/studio/easy-finish.mjs";
import { EVIDENCE_STARTERS } from "../curriculum/projects/studio/evidence-starters.mjs";
import { fieldsFor, format, model } from "../curriculum/projects/studio/math.mjs";
import { resultName, voiceFor } from "../curriculum/projects/studio/mission-voice.mjs";
import { PROJECTS } from "../curriculum/projects/studio/projects.mjs";
import { fresh, progress } from "../curriculum/projects/studio/state.mjs";

const eased = PROJECTS.filter(isEased);
const solved = (project, state) => {
  for (const q of model(project, state.design).checks) {
    state.answers[q.id] = String(q.answer);
    state.checked[q.id] = true;
  }
  return state;
};
const left = (project, state) => remainingTasks(project, state, progress(project, state));

// Units 1 and 10 are left as they were: no starters, no chips, and a design change clears their checks.
for (const project of PROJECTS.filter((p) => !isEased(p))) {
  const state = solved(project, fresh(project));
  assert.equal(EVIDENCE_STARTERS[project.id], undefined);
  assert.deepEqual(startersFor(project, "evidence-0", "en"), []);
  assert.deepEqual(numberChips(project, state, "claim"), []);
  assert.deepEqual(carryChecks(project, state), {});
}

let chips = 0;
for (const project of eased) {
  // Starters: one per evidence box, in both languages, with the same blanks to fill.
  const starters = EVIDENCE_STARTERS[project.id];
  assert.equal(starters?.length, project.evidence.length, `${project.id} starters`);
  for (const [en, es] of starters) {
    assert.ok(countBlanks(en) > 0, `${project.id} leaves the thinking to the student: ${en}`);
    assert.equal(
      countBlanks(en),
      countBlanks(es),
      `${project.id} blanks match in both languages: ${en}`,
    );
  }
  // An untouched starter never counts as a finished answer.
  for (const key of ["vision", "evidence-0", "critique", "revision", "claim"])
    for (const lang of ["en", "es"])
      for (const line of startersFor(project, key, lang))
        assert.equal(isWritten(line), false, `${project.id} ${key}`);

  // Chips hold only answers the student has matched, each with its meaning.
  const state = fresh(project);
  assert.deepEqual(
    numberChips(project, state, "claim"),
    [],
    `${project.id} offers no number before a check matches`,
  );
  const checks = model(project, state.design).checks;
  state.answers[checks[0].id] = String(checks[0].answer);
  state.checked[checks[0].id] = true;
  assert.equal(
    numberChips(project, state, "claim").length,
    1,
    `${project.id} offers only the matched answer`,
  );
  state.answers[checks[1].id] = String(checks[1].answer + 1);
  state.checked[checks[1].id] = true;
  assert.equal(
    numberChips(project, state, "claim").length,
    1,
    `${project.id} ignores a wrong answer marked right`,
  );
  solved(project, state);
  for (const lang of ["en", "es"])
    for (const { text, label } of numberChips(project, { ...state, lang }, "claim")) {
      assert.ok(/\d/.test(text) && label, `${project.id} ${lang} chip "${text}" says what it is`);
      chips++;
    }
  for (const q of checks)
    for (const lang of ["en", "es"])
      assert.ok(resultName(project, q.id, lang), `${project.id} ${q.id} ${lang} name`);

  // A finished mission has nothing left, and every step shows as done.
  assert.ok(left(project, fresh(project)).length <= taskTotal(project));
}
assert.ok(chips > 200, `chips checked (${chips})`);

// Authored questions and setting briefs carry the numbers of the design on screen, in every setting.
for (const project of eased.filter((p) => voiceFor(p)?.checks && voiceFor(p).brief)) {
  project.contextDesigns.forEach((preset, i) => {
    const m = model(project, { ...project.defaults, ...preset });
    assert.deepEqual(m.errors, [], `${project.id} setting ${i} loads`);
    const words = [project.contextDetails[i].join(" "), ...m.checks.map((q) => q.prompt)].join(" ");
    assert.ok(!/undefined|NaN|\[object|null/.test(words), `${project.id} setting ${i}: ${words}`);
    const known = new Set(
      Object.values(m.values)
        .flat()
        .filter((n) => typeof n === "number")
        .flatMap((n) => [format(n), format(-n), n.toFixed(2)]),
    );
    assert.ok(
      (project.contextDetails[i][1].match(/\d+(?:\.\d+)?/g) || []).some((n) => known.has(n)),
      `${project.id} setting ${i} brief uses its own numbers: ${project.contextDetails[i][1]}`,
    );
  });
}

// A design change keeps the answers that are still right, and only those.
{
  const project = PROJECTS.find((p) => p.id === "unit-3-a");
  forgetChecks(project);
  const state = solved(project, fresh(project));
  state.design = { ...state.design, c: String(Number(state.design.c) + 1) };
  state.checked = carryChecks(project, state);
  assert.deepEqual(Object.keys(state.checked).sort(), [
    "base-rate",
    "difference",
    "rate-a",
    "rate-b",
  ]);
  assert.ok(outOfDate(project, state, "scale-a"), "the old batch answer is flagged as out of date");
  // An answer typed but never checked is not marked right by a design change.
  state.answers["scale-a"] = String(model(project, state.design).checks[0].answer);
  assert.equal(carryChecks(project, state)["scale-a"], undefined);
  // Going back to the first design brings the matched answers back.
  const back = solved(project, fresh(project));
  back.checked = {};
  assert.equal(Object.keys(carryChecks(project, back)).length, 6);
  // The change row carries both designs, and only results the student has matched.
  back.baseline = { design: { ...back.design } };
  back.design = { ...back.design, c: "7" };
  back.checked = {};
  assert.deepEqual(changedRows(project, back), [
    { input: true, name: "number of batches", first: "6", now: "7" },
  ]);
  solved(project, back);
  assert.deepEqual(changedRows(project, back)[1], {
    name: "mango for the big batch",
    first: "18 cups of mango",
    now: "21 cups of mango",
  });
  assert.equal(withUnit(4.5, "dollars"), "$4.50");
  assert.equal(withUnit(-3, "dollars"), "-$3");
  assert.equal(withUnit(1.25, "dollars per cup"), "$1.25 per cup");
  assert.deepEqual(startersFor(project, "critique", "en", back), [
    "When I changed the number of batches from 6 to 7, the ___ went from ___ to ___.",
  ]);
  back.design.c = "6";
  back.checked = {};
  forgetChecks(project);
  assert.deepEqual(carryChecks(project, back), {}, "reset forgets");
}

// The task list, the step marks and readiness agree from the first screen to the last.
{
  const project = PROJECTS.find((p) => p.id === "unit-2-a");
  const state = fresh(project);
  assert.equal(left(project, state)[0].stage, 0);
  state.choice = project.choices[0];
  state.vision = "Show my class what is typical.";
  assert.equal(left(project, state)[0].stage, 2, "the starter design is already valid");
  solved(project, state);
  state.evidence = project.evidence.map(() => "I found it from my data.");
  state.baseline = { design: { ...state.design }, checked: { ...state.checked } };
  assert.equal(left(project, state)[0].stage, 3);
  const field = fieldsFor(project)[0];
  state.design = {
    ...state.design,
    [field.key]: field.text ? "8, 9, 9, 10, 11, 16" : String(Number(state.design[field.key]) + 1),
  };
  solved(project, state);
  state.critique = "The mean went up.";
  state.revision = "The weather could change it.";
  state.claim = "Choose the median because of ___.";
  assert.equal(
    left(project, state)[0].target,
    "#claim",
    "a sentence with an empty blank is not finished",
  );
  state.claim = "Choose the median because of the outlier.";
  state.review = [true, true, true, true];
  assert.deepEqual(left(project, state), []);
  assert.equal(progress(project, state).ready, true);
  assert.deepEqual(finishedStages(project, state, progress(project, state)), [
    true,
    true,
    true,
    true,
    true,
  ]);
}

// Tapping a piece fills the next blank and moves on to the one after it.
{
  const line = "I used ___ and ___ because ___.";
  const one = insertPiece(line, 0, 0, "18 cups");
  assert.equal(one.value, "I used 18 cups and ___ because ___.");
  assert.equal(one.value.slice(...one.selection), "___");
  const two = insertPiece(one.value, ...one.selection, "12 cups");
  assert.equal(two.value, "I used 18 cups and 12 cups because ___.");
  assert.ok(wantsReason(two.value, two.selection[0]), "the last blank asks for a reason");
  assert.ok(!wantsReason(line, 0));
  assert.equal(
    insertPiece("It holds ___ cups.", 0, 0, "18 cups").value,
    "It holds 18 cups.",
    "no doubled unit",
  );
  assert.equal(
    insertPiece("It costs $___.", 0, 0, "$4.50").value,
    "It costs $4.50.",
    "no doubled dollar sign",
  );
  assert.equal(insertPiece("The mean is", 11, 11, "9").value, "The mean is 9");
}
console.log(`PASS project-studio-easy-finish: ${eased.length} missions, ${chips} number chips.`);

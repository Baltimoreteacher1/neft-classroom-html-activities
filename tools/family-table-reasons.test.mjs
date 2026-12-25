// A family table answer shows why, not only the values: on screen and on the printed answer sheet, in both languages.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { answerKeyLines, familyCoachLevels } from "../scripts/lib/homework-problems.mjs";
import { lessonPath, listLessonDirs } from "./lib/curriculum-source.mjs";

// Units 1 and 10 are held until Joel releases them.
const pages = listLessonDirs()
  .filter((id) => !/^(1|10)-/.test(id))
  .filter((id) => existsSync(lessonPath(id, "homework.html")));

const filled = (el, lang) => Boolean(el?.querySelector(`.lang-${lang}`)?.textContent.trim());

test("every table answer gives a reason in English and Spanish", () => {
  const missing = [];
  let tables = 0;
  for (const id of pages) {
    const html = readFileSync(lessonPath(id, "homework.html"), "utf8");
    if (!html.includes('data-problem-type="fill-table"')) continue;
    const { document } = new JSDOM(html).window;
    for (const problem of document.querySelectorAll('[data-problem-type="fill-table"]')) {
      const key = problem.querySelector(".hw-answer-key");
      if (!key) continue;
      tables += 1;
      const note = key.querySelector(".hw-answer-key-note");
      // The label and the reason are separate language pairs; the reason is the last.
      const reason = note && [...note.querySelectorAll(".lang-es")].at(-1)?.textContent.trim();
      if (!filled(note, "en") || !reason || reason === "Por qué:")
        missing.push(`${id} ${problem.id}`);
    }
    for (const row of document.querySelectorAll(".hw-answer-sheet li:has(> ul)")) {
      const isTable = [...row.querySelectorAll("li")].some((li) => li.textContent.includes(" · "));
      if (isTable && !filled(row.querySelector(":scope > p"), "es"))
        missing.push(`${id} print: ${row.querySelector("strong").textContent.trim()}`);
    }
  }
  assert.ok(tables > 10, `only ${tables} tables were compared`);
  assert.deepEqual(missing, []);
});

test("a family reason wins over the lesson's explanation, each language from the same source", () => {
  const item = {
    type: "multiple-choice",
    choices: ["4"],
    explanation: "lesson",
    explanationEs: "lección",
    familyReason: "home",
    familyReasonEs: "casa",
  };
  assert.deepEqual(answerKeyLines(item).note, { en: "home", es: "casa" });
  assert.deepEqual(familyCoachLevels(item).explain, { en: "home", es: "casa" });
});

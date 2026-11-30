import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";

test("lesson finder searches sequence, title, language function, and KLU accessibly", async () => {
  const dom = new JSDOM("<!doctype html><div id='host'></div>");
  const previousDocument = globalThis.document;
  globalThis.document = dom.window.document;
  try {
    const { renderLessonNavigator } = await import("../bcpss-teachers/lesson-navigator.js");
    const host = document.querySelector("#host");
    const lessons = [
      {
        id: "u-l1",
        sequence: 1,
        title: "Describe a ratio",
        function: "describe a ratio",
        klu: "Inform",
      },
      {
        id: "u-l3",
        sequence: 3,
        title: "Compare unit rates",
        function: "compare rates",
        klu: "Explain",
      },
      {
        id: "u-l13",
        sequence: 13,
        title: "Use a ratio table",
        function: "justify an answer",
        klu: "Argue",
      },
    ];
    const selected = [];
    renderLessonNavigator(host, {
      lessons,
      selectedId: "u-l1",
      onSelect: (id) => selected.push(id),
    });

    const disclosure = host.querySelector("details");
    assert.equal(disclosure.open, false, "finder stays collapsed until a teacher opens it");
    disclosure.open = true;
    assert.equal(host.querySelectorAll(".bh-lesson-search__result").length, 3);
    assert.equal(
      host.querySelector(".bh-lesson-search__result[aria-pressed='true']").dataset.lessonId,
      "u-l1",
    );
    assert.equal(
      host.querySelector(".bh-lesson-search__label").htmlFor,
      host.querySelector("input[type=search]").id,
    );

    const input = host.querySelector("input[type=search]");
    input.value = "3";
    input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
    assert.deepEqual(
      [...host.querySelectorAll(".bh-lesson-search__result")].map(
        (button) => button.dataset.lessonId,
      ),
      ["u-l3"],
    );
    assert.match(host.querySelector("[role=status]").textContent, /1 of 3 lessons/);

    input.value = "compare explain";
    input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
    assert.equal(
      host.querySelectorAll(".bh-lesson-search__result").length,
      1,
      "matches title/function and KLU terms",
    );
    input.value = "impossible";
    input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
    assert.match(host.textContent, /No lessons match that search/);

    input.value = "ratio";
    input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
    host
      .querySelector("[data-lesson-id='u-l1']")
      .dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));
    assert.deepEqual(selected, ["u-l1"]);
    assert.equal(
      disclosure.open,
      false,
      "selecting a result closes the disclosure before the parent updates context",
    );

    const empty = document.createElement("div");
    renderLessonNavigator(empty, { lessons: [] });
    assert.match(empty.textContent, /No lesson records are available/);
  } finally {
    globalThis.document = previousDocument;
    dom.window.close();
  }
});

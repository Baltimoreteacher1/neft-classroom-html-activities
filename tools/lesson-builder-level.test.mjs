/**
 * Lesson Builder reading-level check (access-practice-lab/src/lesson-builder/level-check.js): the collapsed panel,
 * the three buttons, and the rules around them, driven in jsdom with the real level engine. Covers a text that fits,
 * one that does not, a rule-based rewrite that the teacher chooses to use, empty input, hostile text that must stay
 * text, and bilingual mode. Nothing here sends or stores anything; there is no network call to stub.
 */
import assert from "node:assert/strict";
import { join } from "node:path";
import test from "node:test";
import { JSDOM } from "jsdom";
import { REPO_ROOT } from "./lib/access-lab-content.mjs";

const LAB = join(REPO_ROOT, "access-practice-lab");
const { makeI18n } = await import(join(LAB, "src/i18n.js"));
const { levelCheckClick, levelCheckHTML } = await import(
  join(LAB, "src/lesson-builder/level-check.js")
);
const { toHtml } = await import(join(LAB, "src/util.js"));

function setup(text, mode = "en") {
  const I = makeI18n(mode);
  const dom = new JSDOM(
    `<!doctype html><html lang="en"><head></head><body><main>
      <textarea data-lb-text="0:student">${text.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</textarea>
      ${toHtml(levelCheckHTML(I, 0))}
    </main></body></html>`,
    { pretendToBeVisual: true },
  );
  globalThis.document = dom.window.document;
  globalThis.window = dom.window;
  const phases = [{ student: text, edited: false }];
  const click = async (attr) => {
    const t = dom.window.document.querySelector(`[${attr}]`);
    assert.ok(t, `button ${attr} is present`);
    return levelCheckClick(t, I, phases);
  };
  return { dom, I, phases, click, doc: dom.window.document };
}

const EASY = "The cat sat on the mat. It was warm.";
const HARD =
  "Notwithstanding the considerable variability observed throughout the experimental investigation, the researchers subsequently demonstrated that photosynthetic efficiency fluctuates significantly in response to environmental conditions.";

test("the panel is collapsed, labelled, and offers levels 1 to 6", () => {
  const { doc } = setup(EASY);
  assert.equal(doc.querySelector("details.lb-level").open, false);
  assert.equal(doc.querySelectorAll("[data-lb-level-target] option").length, 6);
  assert.match(doc.querySelector("summary").textContent, /reading level/i);
  assert.ok(doc.querySelector("[data-lb-level-out]").getAttribute("aria-live"));
});

test("a text that fits shows the chip, a verdict and the notice, and no rewrite button", async () => {
  const { doc, click } = setup(EASY);
  doc.querySelector("[data-lb-level-target]").value = "4";
  assert.equal(await click("data-lb-level-check"), true);
  const out = doc.querySelector("[data-lb-level-out]");
  assert.match(out.textContent, /fits level 4/);
  assert.ok(out.querySelector(".lp-level-chip"), "level chip rendered");
  assert.match(out.textContent, /not an assessment/);
  assert.equal(out.querySelector("[data-lb-level-simpler]"), null);
  assert.doesNotMatch(out.textContent, /score of|your students scored/i);
});

test("a text above the target names why and offers a rewrite the teacher can read first", async () => {
  const { doc, click, phases } = setup(HARD);
  doc.querySelector("[data-lb-level-target]").value = "1";
  await click("data-lb-level-check");
  const out = doc.querySelector("[data-lb-level-out]");
  assert.match(out.textContent, /reads (closer to|above)/);
  assert.ok(out.querySelectorAll("li").length >= 1, "at least one reason is listed");
  assert.ok(out.querySelector("[data-lb-level-simpler]"));
  await click("data-lb-level-simpler");
  const alt = doc.querySelector("[data-lb-level-alt]");
  assert.ok(alt.textContent.length > 0);
  assert.equal(phases[0].student, HARD, "nothing is written until the teacher chooses to");
});

test("Use this text copies a rewrite into the field and the phase, and marks it edited", async () => {
  const text =
    "The researchers demonstrated that the plants require sunlight. They utilize water too.";
  const { doc, click, phases } = setup(text);
  doc.querySelector("[data-lb-level-target]").value = "2";
  await click("data-lb-level-check");
  await click("data-lb-level-simpler");
  assert.ok(
    doc.querySelector("[data-lb-level-use]"),
    "a rule-based rewrite is offered for this wording",
  );
  await click("data-lb-level-use");
  const box = doc.querySelector("[data-lb-text]");
  assert.equal(box.value, phases[0].student);
  assert.notEqual(phases[0].student, text);
  assert.match(phases[0].student, /showed that the plants need sunlight/);
  assert.equal(phases[0].edited, true);
});

test("empty text asks for text and never reports a level", async () => {
  const { doc, click } = setup("   ");
  await click("data-lb-level-check");
  const out = doc.querySelector("[data-lb-level-out]");
  assert.match(out.textContent, /first/i);
  assert.doesNotMatch(out.textContent, /reads closer|fits level/);
});

test("markup typed into the text stays text", async () => {
  const hostile = '<img src=x onerror="window.__pwn=1"> The big dog ran.';
  const { doc, dom, click } = setup(hostile);
  doc.querySelector("[data-lb-level-target]").value = "1";
  await click("data-lb-level-check");
  await click("data-lb-level-simpler").catch(() => {});
  assert.equal(doc.querySelector("[data-lb-level-out] img"), null);
  assert.equal(dom.window.__pwn, undefined);
});

test("bilingual mode shows both languages, and an unrelated click is not handled", async () => {
  const { doc, dom, click, I } = setup(HARD, "bi");
  assert.match(doc.querySelector("summary").textContent, /Revisar el nivel de lectura/);
  doc.querySelector("[data-lb-level-target]").value = "1";
  await click("data-lb-level-check");
  assert.match(doc.querySelector("[data-lb-level-out]").textContent, /Este texto|nivel/);
  const other = dom.window.document.createElement("button");
  assert.equal(await levelCheckClick(other, I, []), false);
});

/**
 * What a family's saved work is keyed by, read off a generated page.
 *
 * Homework saves answers by field name (q_7, work_12) and word cards by position
 * (vocab_card_<i>). The notes pages save blanks and checkboxes by position in one
 * combined list (f<i> / c<i>). Reordering any of these moves saved answers onto a
 * different question without any error.
 */
import { createHash } from "node:crypto";
import { JSDOM, VirtualConsole } from "jsdom";

const squash = (text) =>
  String(text || "")
    .replace(/\s+/g, " ")
    .trim();
const digest = (text) => createHash("sha256").update(text).digest("hex").slice(0, 12);
// A detached parse: stylesheet @import warnings are noise here.
const parse = (html) => new JSDOM(html, { virtualConsole: new VirtualConsole() }).window.document;

/** `loadShared` reads a file from assets/homework; the word cards load from one. */
export function homeworkSignature(html, loadShared) {
  const document = parse(html);
  const problems = [...document.querySelectorAll("section.problem-section")].map((section) => {
    const fields = [...section.querySelectorAll("input[name], select[name], textarea[name]")].map(
      (field) => (field.type === "radio" ? `${field.name}=${field.value}` : field.name),
    );
    const cards = [...section.querySelectorAll(".drag-card[id]")].map((card) => card.id);
    const question = section.querySelector(".problem-question, .problem-stem, p");
    return `${section.id} ${fields.join(",")} ${cards.join(",")} ${digest(squash(question?.textContent))}`;
  });
  const panel = /data-src="\/assets\/homework\/(homework-words-[^"]+\.html)"/.exec(html)?.[1];
  const cards = panel ? parse(loadShared(panel)) : document;
  const words = [...cards.querySelectorAll(".vocab-card")].map(
    (card) => `${card.id} ${squash(card.querySelector(".vocab-term .lang-en")?.textContent)}`,
  );
  return { problems, words };
}

/** Same field list, in the same order, as autoSaveScript's collectFields(). */
export function notesSignature(html) {
  const document = parse(html);
  const fields = [
    ...document.querySelectorAll("[data-nt-field]"),
    ...document.querySelectorAll("main input[type=checkbox]"),
  ];
  return fields.map((field, i) => {
    // The field's own line. A wrapping <div> would pull in unrelated page text.
    const line = field.closest("li, label, p, td");
    const name = ["data-nt-key", "aria-label", "placeholder", "class"]
      .map((attribute) => field.getAttribute(attribute) || "")
      .join("|");
    return `${i} ${field.tagName} ${name} ${digest(squash(line?.textContent))}`;
  });
}

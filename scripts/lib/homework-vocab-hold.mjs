/**
 * A word popup must not answer the question it was opened from. "What is the median of 3, 5, 9?" used to open
 * "3, 5, 9: the median is 5".
 *
 * For each practice problem this lists the glossary entries whose example or picture contains that problem's answer.
 * The page keeps those back until the problem is solved; the definition always shows. It is computed from the finished
 * page, so a new lesson, example or picture is covered without anyone writing a rule for it.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const HOLD_EXAMPLE = 1;
export const HOLD_PICTURE = 2;

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: " " };
const plain = (html) =>
  String(html || "")
    .replace(/<[^>]+>/g, "")
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, name) => ENTITIES[name])
    .replace(/−/g, "-")
    .replace(/\s+/g, " ")
    .trim();
const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const pictures = new Map();
function pictureText(src) {
  if (!src?.endsWith(".svg")) return "";
  if (!pictures.has(src)) {
    const file = join(ROOT, src);
    const svg = existsSync(file) ? readFileSync(file, "utf8") : "";
    pictures.set(
      src,
      plain([...svg.matchAll(/<text[^>]*>([\s\S]*?)<\/text>/g)].map((m) => m[1]).join(" ")),
    );
  }
  return pictures.get(src);
}

/** The answers a problem accepts, as text: the right choice, or every value an input or a row expects. */
export function problemAnswers(section) {
  const answers = [];
  const choice = /class="mc-options" data-correct="(\d+)"/.exec(section);
  if (choice) {
    const label = new RegExp(
      `value="${choice[1]}"(?:(?!</label>)[\\s\\S])*?class="choice-text">([\\s\\S]*?)</label>`,
    ).exec(section);
    if (label) answers.push(plain(label[1].split('<span class="lang-es"')[0]));
  } else {
    for (const m of section.matchAll(/data-correct="([^"]+)"/g)) answers.push(plain(m[1]));
  }
  // "5 units" is also given away by a bare 5.
  for (const a of [...answers]) {
    const number = /^([$-]*[\d.,/]+) ?[a-z][a-z² ]*$/i.exec(a);
    if (number) answers.push(number[1]);
  }
  return answers.filter(Boolean);
}

export function showsAnswer(text, answers) {
  const t = plain(text);
  return answers.some((a) =>
    new RegExp(`(?<![\\w.,/])${escapeRegExp(a)}(?![\\w/]|[.,]\\d)`, "i").test(t),
  );
}

/** { [problem id]: { [entry index]: HOLD_EXAMPLE | HOLD_PICTURE } } */
export function vocabHolds(html, entries) {
  const holds = {};
  for (const section of html.split(/(?=<section class="problem-section)/)) {
    const id = /id="(problem_\d+)"/.exec(section)?.[1];
    const answers = problemAnswers(section);
    if (!id || !answers.length) continue;
    const words = plain(section.replace(/></g, "> <")).toLowerCase();
    const held = {};
    entries.forEach((entry, i) => {
      // Cheap first: most of the ~350 shared entries are not in the problem at all.
      if (!words.includes(entry.term.toLowerCase().replace(/(y|s)$/, ""))) return;
      const flags =
        (showsAnswer(entry.example, answers) || showsAnswer(entry.exampleEs, answers)
          ? HOLD_EXAMPLE
          : 0) | (showsAnswer(pictureText(entry.img), answers) ? HOLD_PICTURE : 0);
      if (flags) held[i] = flags;
    });
    if (Object.keys(held).length) holds[id] = held;
  }
  return holds;
}

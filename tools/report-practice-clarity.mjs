#!/usr/bin/env node
/**
 * List the words students read in the Practice Studios, hardest first, so they can be rewritten in
 * data/practice-studio/clear/<lesson>.json (scripts/lib/practice-clear.mjs applies and checks those files).
 *
 *   node tools/report-practice-clarity.mjs 7-4            the 25 hardest strings, for people
 *   node tools/report-practice-clarity.mjs 7-4 --json     every string, as JSON on stdout
 *   node tools/report-practice-clarity.mjs --json         all lessons
 *   node tools/report-practice-clarity.mjs 7-4 --check    only check the lesson's clear file (exit 1 when refused)
 *
 * Each row: lesson, en, es, where[], words, longest (words in the longest sentence), grade, flags[], overridable, and
 * `now` when a clear file already replaces it. Rows with overridable:false are sample questions written by a generator
 * (assets/studio-gen, assets/studio-act): change the template there, not a clear file.
 *
 * `grade` is the Flesch-Kincaid grade with a number, an equation or a single letter counted as one short word. It is a
 * way to sort, not a verdict: a short question can still be confusing, and a needed math word raises the grade.
 */
import { outputs } from "../scripts/generate-practice-studios.mjs";
import { clearProblems, studioStrings } from "../scripts/lib/practice-clear.mjs";
import { stemPairs } from "../scripts/lib/practice-studio-language.mjs";

const args = process.argv.slice(2);
const only = args.filter((a) => /^\d+-\d+$/.test(a));
const asJson = args.includes("--json");

const text = (/** @type {string} */ s) =>
  s
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const sentences = (/** @type {string} */ s) =>
  text(s)
    .split(/(?<=[.?!])["”)]?\s+/)
    .filter((x) => /[\p{L}\d]/u.test(x));
const wordsOf = (/** @type {string} */ s) => s.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w));
function syllables(/** @type {string} */ word) {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (w.length < 4 || /\d/.test(word)) return 1;
  const groups = w.replace(/(?:[^laeiouy]es|[^td]ed|[^l]e)$/, "x").match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups?.length || 1);
}
export function clarity(/** @type {string} */ s) {
  const list = sentences(s);
  const all = wordsOf(text(s));
  const n = Math.max(1, all.length);
  const longest = Math.max(0, ...list.map((x) => wordsOf(x).length));
  const syl = all.reduce((a, w) => a + syllables(w), 0);
  const grade = 0.39 * (n / Math.max(1, list.length)) + 11.8 * (syl / n) - 15.59;
  const flags = [];
  if (longest > 14) flags.push("long sentence");
  if (list.filter((x) => /\?["”)]?$/.test(x)).length > 1) flags.push("more than one question");
  if (/\b(?:is|are|was|were|be|been|being)\s+(?:\w+ly\s+)?\w+(?:ed|own|ten|ven)\b/i.test(text(s)))
    flags.push("passive");
  if (
    /\b(?:utilize|determine|refer to|the following|respectively|thus|hence|in order to|given that)\b/i.test(
      s,
    )
  )
    flags.push("test language");
  if (/^(?:It|This|That|They)\b/.test(text(s))) flags.push("starts with a vague word");
  if (/—/.test(s)) flags.push("dash");
  return { words: all.length, longest, grade: Math.max(0, Math.round(grade * 10) / 10), flags };
}

function main() {
  /** @type {any[]} */
  const rows = [];
  /** @type {string[]} */
  const seen = [];
  outputs({
    only: only.length ? only : undefined,
    onText: ({ id, original, built, terms, wording }) => {
      seen.push(id);
      const strings = studioStrings(original);
      const known = new Set(strings.map((s) => s.en));
      const refused = wording ? clearProblems(id, wording, strings, terms) : [];
      if (refused.length) throw new Error(refused.join("\n"));
      for (const s of strings) {
        const now = wording?.text?.[s.en];
        rows.push({
          lesson: id,
          ...s,
          ...clarity(now?.en || s.en),
          overridable: true,
          ...(now ? { now } : {}),
        });
      }
      for (const s of stemPairs(built))
        if (!known.has(s.en))
          rows.push({
            lesson: id,
            en: s.en,
            es: s.es,
            where: [`generator ${s.id} (sample)`],
            ...clarity(s.en),
            overridable: false,
          });
    },
  });
  for (const id of only)
    if (!seen.includes(id))
      throw new Error(`${id}: no generated Practice Studio (Unit 4 is hand-built)`);
  if (args.includes("--check")) {
    console.log(`Clear files are fine: ${seen.length} lesson(s) read.`);
    return;
  }
  const score = (/** @type {any} */ r) =>
    r.grade + 1.5 * r.flags.length + Math.max(0, r.longest - 14) / 2;
  rows.sort((a, b) => score(b) - score(a) || a.en.localeCompare(b.en));
  if (asJson) {
    process.stdout.write(`${JSON.stringify(rows, null, 1)}\n`);
    return;
  }
  const mine = rows.filter((r) => r.overridable);
  console.log(
    `${mine.length} strings in ${seen.length} lesson(s); ${mine.filter((r) => r.longest > 14).length} have a sentence over 14 words; ${mine.filter((r) => r.now).length} already rewritten.\n`,
  );
  for (const r of rows.slice(0, 25))
    console.log(
      `${r.lesson}  grade ${r.grade}  longest ${r.longest}  ${r.flags.join(", ")}${r.overridable ? "" : "  [generator]"}\n  ${r.now?.en || r.en}\n  ${r.where[0]}${r.where.length > 1 ? ` (+${r.where.length - 1})` : ""}\n`,
    );
}

if (process.argv[1]?.endsWith("report-practice-clarity.mjs")) {
  try {
    main();
  } catch (e) {
    console.error(/** @type {Error} */ (e).message);
    process.exitCode = 1;
  }
}

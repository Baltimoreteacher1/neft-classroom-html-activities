// Misconception investigations: schema, coverage, bilingual fidelity and INDEPENDENT mathematics.
//   node tools/math-investigations.test.mjs            every unit, plus lesson coverage
//   node tools/math-investigations.test.mjs 3 8        only those units (while authoring)
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { numericAnswer } from "../curriculum/learning-labs/shared/math.mjs";
import { REPO_ROOT } from "./lib/curriculum-source.mjs";
import {
  evaluate,
  falseClaims,
  isTrue,
  numbersIn,
  same,
} from "./lib/math-investigations-check.mjs";
import { loadStudio } from "./lib/studio-vm.mjs";

export const UNITS = [2, 3, 4, 5, 6, 7, 8, 9];
export const PER_LESSON = 2;
// Invented names only, so a fictional mistake never lands on a real classmate.
export const NAMES = [
  "Zorin",
  "Pixel",
  "Nova",
  "Quill",
  "Tavi",
  "Juno",
  "Bex",
  "Orla",
  "Kip",
  "Moss",
  "Rio",
  "Vee",
  "Lumo",
  "Fenn",
  "Sable",
  "Wren",
];
const LABELS =
  /\b(careless|lazy|stupid|dumb|silly|obviously|not paying attention|descuidad[oa]|perezos[oa]|tont[oa])\b/i;

const json = (p) => JSON.parse(readFileSync(join(REPO_ROOT, p), "utf8"));
export const dataPath = (unit) => `data/math-investigations/unit-${unit}.json`;

export function context() {
  const matrix = json("data/curriculum/matrix.json");
  const lessons = new Map();
  for (const unit of Object.values(matrix.units))
    for (const l of Object.values(unit.lessons)) {
      const id = l.lesson ?? l.id;
      lessons.set(id, Number(String(id).split("-")[0]));
    }
  const viz = loadStudio({ gen: false, viz: true }).StudioViz;
  return { lessons, traps: json("data/practice-studio/misconceptions.json").traps, viz };
}

const skeleton = (s) =>
  String(s)
    .toLowerCase()
    .replace(/\d+([.,/]\d+)?/g, "#")
    .replace(/\s+/g, " ")
    .trim();

/** Every problem with one item, as sentences. */
export function problemsWith(item, unit, ctx) {
  const p = [];
  const bad = (m) => p.push(`${item.id ?? "?"}: ${m}`);
  const str = (v) => typeof v === "string" && v.trim().length > 0;
  /** A required English field with its Spanish twin, carrying the same numbers. */
  const both = (obj, key, where = "") => {
    if (!str(obj?.[key])) return bad(`${where}${key} is missing`);
    if (!str(obj[`${key}Es`])) return bad(`${where}${key}Es is missing`);
    if (numbersIn(obj[key]) !== numbersIn(obj[`${key}Es`]))
      bad(`${where}${key}: English and Spanish carry different numbers`);
    if (LABELS.test(obj[key]) || LABELS.test(obj[`${key}Es`]))
      bad(`${where}${key} labels the learner`);
  };
  const bothList = (obj, key, where, min) => {
    const en = obj?.[key];
    const es = obj?.[`${key}Es`];
    if (!Array.isArray(en) || en.length < min || !en.every(str))
      return bad(`${where}${key} needs ${min}+ strings`);
    if (!Array.isArray(es) || es.length !== en.length || !es.every(str))
      return bad(`${where}${key}Es must match ${key}`);
    en.forEach((t, i) => {
      if (numbersIn(t) !== numbersIn(es[i]))
        bad(`${where}${key}[${i}]: English and Spanish carry different numbers`);
    });
  };
  /** Correct text may not contain false arithmetic. */
  const trueText = (text, where) => {
    for (const claim of falseClaims(text)) bad(`${where} states a false relation: ${claim}`);
  };
  const answerAgrees = (obj, where) => {
    try {
      if (!str(obj.verify)) return bad(`${where}verify is missing`);
      if (!Number.isFinite(numericAnswer(obj.answer)))
        return bad(
          `${where}answer "${obj.answer}" is not something a student can type (number, 3/4 or 2 1/3)`,
        );
      if (!same(evaluate(obj.answer), evaluate(obj.verify)))
        bad(`${where}answer ${obj.answer} disagrees with verify (${obj.verify})`);
    } catch (e) {
      bad(`${where}${e.message}`);
    }
  };
  const figure = (spec, where) => {
    if (spec === undefined) return;
    const svg = ctx.viz.render(spec);
    const error = svg.match(/data-viz-error="([^"]*)"/);
    if (error) bad(`${where} figure does not render: ${error[1]}`);
  };
  /** A typed answer or a multiple choice. */
  const question = (q, where) => {
    if (!q) return bad(`${where.slice(0, -1)} is missing`);
    both(q, "prompt", where);
    bothList(q, "hints", where, 2);
    both(q, "explanation", where);
    trueText(q.explanation, `${where}explanation`);
    trueText(q.explanationEs, `${where}explanationEs`);
    for (const h of [...(q.hints || []), ...(q.hintsEs || [])]) trueText(h, `${where}hint`);
    figure(q.figure, where);
    if (q.choices) {
      bothList(q, "choices", where, 3);
      if (q.choices.length > 4) bad(`${where}use 3 or 4 choices`);
      if (new Set(q.choices.map((c) => c.trim().toLowerCase())).size !== q.choices.length)
        bad(`${where}choices repeat`);
      if (!Number.isInteger(q.correct) || q.correct < 0 || q.correct >= q.choices.length)
        bad(`${where}correct must be a choice index`);
      if (q.feedback)
        bothList(
          {
            feedback: q.feedback.map((f) => f || "ok"),
            feedbackEs: (q.feedbackEs || []).map((f) => f || "ok"),
          },
          "feedback",
          where,
          3,
        );
      if (q.verify) answerAgrees({ answer: q.choices[q.correct], verify: q.verify }, where);
    } else {
      if (!str(q.answer)) return bad(`${where}answer is missing`);
      answerAgrees(q, where);
    }
  };

  if (!new RegExp(`^${unit}-\\d+-[a-c]$`).test(item.id || "")) bad(`id must look like ${unit}-1-a`);
  if (ctx.lessons.get(item.lesson) !== unit) bad(`lesson ${item.lesson} is not in unit ${unit}`);
  if (!String(item.id).startsWith(`${item.lesson}-`)) bad("id must start with its lesson");
  if (!ctx.traps[item.trap])
    bad(`trap "${item.trap}" is not in data/practice-studio/misconceptions.json`);
  if (![1, 2].includes(item.level)) bad("level must be 1 or 2");
  if (!NAMES.includes(item.who)) bad(`who must be one of: ${NAMES.join(", ")}`);
  both(item, "title");
  both(item, "problem");
  trueText(item.problem, "problem");
  figure(item.figure, "problem");
  if (item.answer !== undefined) {
    answerAgrees(item, "");
    try {
      if (str(item.studentAnswer) && same(evaluate(item.studentAnswer), evaluate(item.answer)))
        bad("studentAnswer equals the correct answer");
    } catch {
      /* a studentAnswer in words is allowed */
    }
  }
  if (!str(item.studentAnswer))
    bad("studentAnswer (what the fictional student concluded) is missing");
  // words in the student's conclusion are read aloud to Spanish readers too; bare units (cm², ft, in) are not words
  else if (/(?!(?:cm|mm|km|ft|in|yd|mi)(?![a-z]))\b[a-z]{2,}/i.test(item.studentAnswer)) {
    if (!str(item.studentAnswerEs))
      bad("studentAnswerEs is missing for an answer written in words");
    else if (numbersIn(item.studentAnswer) !== numbersIn(item.studentAnswerEs))
      bad("studentAnswerEs carries different numbers");
  }
  if (!Array.isArray(item.checks) || !item.checks.length)
    bad("checks needs at least one true relation");
  else
    for (const c of item.checks) {
      try {
        if (!isTrue(c)) bad(`checks: "${c}" is false`);
      } catch (e) {
        bad(`checks: ${e.message}`);
      }
    }

  const steps = item.steps;
  if (!Array.isArray(steps) || steps.length < 3 || steps.length > 5)
    bad("steps needs 3 to 5 entries");
  else {
    const e = item.errorStep;
    if (!Number.isInteger(e) || e < 0 || e >= steps.length) bad("errorStep must index a step");
    steps.forEach((s, i) => {
      both(s, "work", `steps[${i}].`);
      if (i < e) {
        trueText(s.work, `steps[${i}] (before the error)`);
        trueText(s.workEs, `steps[${i}] (before the error)`);
      }
    });
    const help = item.stepHelp;
    const helpEs = item.stepHelpEs;
    if (
      !Array.isArray(help) ||
      help.length !== steps.length ||
      !Array.isArray(helpEs) ||
      helpEs.length !== steps.length
    )
      bad("stepHelp and stepHelpEs need one entry per step (null at errorStep)");
    else
      help.forEach((h, i) => {
        if (i === e) return;
        if (!str(h) || !str(helpEs[i])) return bad(`stepHelp[${i}] is missing`);
        if (numbersIn(h) !== numbersIn(helpEs[i]))
          bad(`stepHelp[${i}]: English and Spanish carry different numbers`);
        trueText(h, `stepHelp[${i}]`);
      });
  }
  for (const key of ["why", "fixed", "modelNote"]) {
    both(item, key);
    trueText(item[key], key);
    trueText(item[`${key}Es`], `${key}Es`);
  }
  if (!item.model) bad("model (a correct picture) is missing");
  figure(item.model, "model");
  question(item.repair, "repair.");
  question(item.transfer, "transfer.");
  if (item.transfer?.prompt && skeleton(item.transfer.prompt) === skeleton(item.problem))
    bad("transfer repeats the problem with new numbers; change the situation");
  const slip = item.transfer?.mistake;
  if (slip) {
    both(slip, "feedback", "transfer.mistake.");
    try {
      if (same(evaluate(slip.answer), evaluate(item.transfer.answer)))
        bad("transfer.mistake equals the answer");
    } catch (e) {
      bad(`transfer.mistake: ${e.message}`);
    }
  }
  if (!item.transfer?.choices && !slip)
    bad("transfer.mistake (the same slip on new numbers) is missing");
  both(item.explain, "prompt", "explain.");
  both(item.explain, "frame", "explain.");
  bothList(item.explain, "words", "explain.", 3);
  return p;
}

/** Problems across a set of files: duplicates, spread of answer positions, and (optionally) lesson coverage. */
export function problemsAcross(files, ctx, { coverage }) {
  const p = [];
  const ids = new Set();
  const stems = new Map();
  const perLesson = new Map();
  for (const { unit, items } of files) {
    const errorAt = new Map();
    const choiceAt = new Map();
    let mc = 0;
    for (const item of items) {
      if (ids.has(item.id)) p.push(`${item.id}: id is used twice`);
      ids.add(item.id);
      for (const stem of [item.problem, item.transfer?.prompt].filter(Boolean).map(skeleton)) {
        if (stems.has(stem) && stems.get(stem) !== item.id)
          p.push(`${item.id}: wording repeats ${stems.get(stem)} with only the numbers changed`);
        stems.set(stem, item.id);
      }
      errorAt.set(item.errorStep, (errorAt.get(item.errorStep) || 0) + 1);
      for (const q of [item.repair, item.transfer])
        if (q?.choices) {
          mc++;
          choiceAt.set(q.correct, (choiceAt.get(q.correct) || 0) + 1);
        }
      const seen = perLesson.get(item.lesson) || [];
      if (seen.includes(item.trap))
        p.push(`${item.id}: lesson ${item.lesson} already investigates "${item.trap}"`);
      perLesson.set(item.lesson, [...seen, item.trap]);
    }
    for (const [step, n] of errorAt)
      if (items.length >= 6 && n / items.length > 0.6)
        p.push(
          `unit ${unit}: the error is step ${step + 1} in ${n} of ${items.length} items; vary it`,
        );
    for (const [index, n] of choiceAt)
      if (mc >= 6 && n / mc > 0.6)
        p.push(`unit ${unit}: choice ${index + 1} is correct in ${n} of ${mc}; vary it`);
  }
  if (coverage)
    for (const [lesson, unit] of ctx.lessons)
      if (UNITS.includes(unit) && (perLesson.get(lesson)?.length || 0) < PER_LESSON)
        p.push(
          `lesson ${lesson} has ${perLesson.get(lesson)?.length || 0} of ${PER_LESSON} investigations`,
        );
  return p;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const asked = process.argv.slice(2).map(Number);
  const units = asked.length ? asked : UNITS;
  const ctx = context();
  const problems = [];
  const files = [];
  for (const unit of units) {
    if (!existsSync(join(REPO_ROOT, dataPath(unit)))) {
      problems.push(`${dataPath(unit)} is missing`);
      continue;
    }
    const file = json(dataPath(unit));
    if (file.unit !== unit) problems.push(`${dataPath(unit)}: unit must be ${unit}`);
    files.push(file);
    for (const item of file.items) problems.push(...problemsWith(item, unit, ctx));
  }
  problems.push(...problemsAcross(files, ctx, { coverage: false }));
  // How many per lesson is an authoring target, not a correctness rule, so it is reported and never fails the check.
  const gaps = asked.length
    ? []
    : problemsAcross(files, ctx, { coverage: true }).filter((m) => m.startsWith("lesson "));
  if (gaps.length)
    console.log(
      `note: ${gaps.length} lesson(s) under ${PER_LESSON} investigations\n${gaps.join("\n")}`,
    );
  const count = files.reduce((n, f) => n + f.items.length, 0);
  if (problems.length) {
    console.error(problems.slice(0, 80).join("\n"));
    console.error(`\n✗ math-investigations: ${problems.length} problem(s) in ${count} items`);
    process.exit(1);
  }
  console.log(
    `✓ math-investigations: ${count} items, answers recomputed, arithmetic in prose checked`,
  );
}

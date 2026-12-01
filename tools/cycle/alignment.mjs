// Alignment and instructional-integrity checks for a Learning Cycle lesson record. Pure: the caller supplies the
// files it should be checked against. Errors block a release; flags are things a person still has to look at.
import { analyzeProduction } from "../../access-practice-lab/src/cycle/feedback.js";
import {
  DISCIPLINES,
  KLU_BY_STANDARD_68,
  LESSON_IDS,
  LESSON_NAMES,
  produceTasks,
} from "../../access-practice-lab/src/cycle/model.js";

export const TEACHER_SETTINGS = [
  "whole-group",
  "small-group",
  "push-in",
  "pull-out",
  "co-teaching",
  "intervention",
  "independent",
  "family",
];
const TEACHER_ONLY_KEYS = [
  "expected",
  "talkMoves",
  "nextSteps",
  "settings",
  "exemplar",
  "answerKey",
];

function walk(value, visit, path = "") {
  visit(value, path);
  if (Array.isArray(value)) value.forEach((v, i) => walk(v, visit, `${path}[${i}]`));
  else if (value && typeof value === "object")
    for (const [k, v] of Object.entries(value)) walk(v, visit, path ? `${path}.${k}` : k);
}

const words = (s) =>
  new Set(
    String(s)
      .toLowerCase()
      .match(/[a-z0-9]+/g) || [],
  );
export const overlap = (a, b) => {
  const x = words(a);
  const y = words(b);
  const both = [...x].filter((w) => y.has(w)).length;
  return both / (x.size + y.size - both || 1);
};

/**
 * @param {object} lesson
 * @param {{ lessonConfig?: object, seedUnitIds?: Set<string>, mathStandards?: object, fileExists?: (p:string)=>boolean, basis?: object }} ctx
 */
export function alignmentCheck(lesson, ctx = {}) {
  const errors = [];
  const flags = [];
  const fail = (m) => errors.push(`${lesson.id}: ${m}`);
  const flag = (m) => flags.push(`${lesson.id}: ${m}`);

  if (!LESSON_IDS.includes(lesson.id)) fail("is not listed in model.js LESSON_IDS");

  if (
    LESSON_NAMES[lesson.id]?.en !== lesson.title.en ||
    LESSON_NAMES[lesson.id]?.es !== lesson.title.es
  )
    fail("title differs from LESSON_NAMES in model.js");

  // language standard ↔ discipline ↔ key language uses
  const eld = DISCIPLINES[lesson.discipline]?.eld;
  if (lesson.eld.standard !== eld)
    fail(`ELD standard ${lesson.eld.standard} does not belong to ${lesson.discipline} (${eld})`);
  const uses = new Set();
  for (const code of lesson.eld.expectations) {
    const [standard, band, use] = code.split(".");
    uses.add(use);
    if (standard !== lesson.eld.standard)
      fail(`expectation ${code} is not from ${lesson.eld.standard}`);
    if (band !== lesson.gradeBand)
      fail(`expectation ${code} is not for grade band ${lesson.gradeBand}`);
    if (lesson.gradeBand === "6-8" && !KLU_BY_STANDARD_68[standard]?.includes(use))
      fail(`${standard} has no grades 6-8 Language Expectation for ${use}`);
  }
  for (const use of lesson.eld.keyUses)
    if (!uses.has(use)) fail(`Key Language Use ${use} has no Language Expectation`);
  for (const use of uses)
    if (!lesson.eld.keyUses.includes(use)) fail(`expectation use ${use} is missing from keyUses`);
  for (const { task } of produceTasks(lesson))
    if (!lesson.eld.keyUses.includes(task.klu))
      fail(`task ${task.id} uses ${task.klu}, which the lesson does not declare`);
  if (lesson.eld.status !== "wida-reviewed")
    flag("WIDA mapping is authored and awaits review by a WIDA-trained educator");

  // curriculum evidence
  const c = lesson.curriculum;
  for (const file of c.evidence)
    if (ctx.fileExists && !ctx.fileExists(file)) fail(`curriculum evidence ${file} does not exist`);
  if (c.mapping === "lesson") {
    if (!c.lesson) fail("claims a lesson mapping without a lesson");
    const config = ctx.lessonConfig;
    if (config && c.lesson) {
      if (String(config.lessonId) !== c.lesson.id)
        fail(`evidence config is lesson ${config.lessonId}, not ${c.lesson.id}`);
      if (config.title !== c.lesson.title)
        fail(`lesson title "${c.lesson.title}" differs from the config "${config.title}"`);
      if (!lesson.contentStandards.some((s) => s.code === config.standard))
        fail(`lesson config standard ${config.standard} is not listed`);
    }
  } else {
    if (c.lesson) fail("unit-only mapping must not name a lesson");
    if (ctx.seedUnitIds && !ctx.seedUnitIds.has(c.unit.id))
      fail(`unit ${c.unit.id} is not in the curriculum seed`);
    if (c.mapping === "unmapped-needs-review") flag("no curriculum mapping yet");
  }
  if (lesson.discipline === "math" && ctx.mathStandards)
    for (const s of lesson.contentStandards)
      if (!ctx.mathStandards[s.code])
        fail(`math standard ${s.code} is not in data/ccss-standards.json`);

  // checks and misconceptions
  const known = new Set(lesson.misconceptions.map((m) => m.id));
  const used = new Set();
  const ids = new Set();
  for (const [stage, data] of Object.entries(lesson.stages)) {
    for (const item of data.checks || []) {
      if (ids.has(item.id)) fail(`duplicate item id ${item.id}`);
      ids.add(item.id);
      const right = item.choices.filter((x) => x.correct).length;
      if (right !== 1) fail(`${item.id} has ${right} correct choices`);
      for (const choice of item.choices) {
        if (choice.misconception) {
          used.add(choice.misconception);
          if (!known.has(choice.misconception))
            fail(`${item.id} names unknown misconception ${choice.misconception}`);
          if (choice.correct) fail(`${item.id}: the correct choice carries a misconception`);
        }
      }
    }
    if (data.model?.type === "source" && data.model.compare)
      for (const law of data.model.laws)
        for (const q of data.model.compare)
          if (!q.options.some((o) => o.id === law.answers?.[q.id]))
            fail(`${stage}: law ${law.number} has no valid answer for ${q.id}`);
    if (data.model?.annotate)
      for (const label of data.model.labels)
        if (!data.model.sentences.some((s) => s.shows === label.id))
          fail(`${stage}: no sentence shows ${label.id}`);
  }

  // production tasks: demand is kept, help fades, new tasks are new
  const tasks = produceTasks(lesson);
  if (tasks.length !== 3) fail("needs an express, a transfer and an independent task");
  for (const { stage, task } of tasks) {
    for (const kind of ["content", "reasoning"])
      if (!task.ideas.some((i) => i.kind === kind && i.required !== false))
        fail(`${task.id} requires no ${kind} idea`);
    for (const idea of task.ideas)
      if (!(idea.any?.length || idea.all?.length))
        fail(`${task.id}.${idea.id} has nothing to match`);
    for (const m of task.misconceptions) {
      used.add(m.id);
      if (!known.has(m.id)) fail(`${task.id} names unknown misconception ${m.id}`);
    }
    for (const level of ["substantial", "light"])
      for (const f of task.frames[level])
        if (!f.includes("___"))
          fail(`${task.id}: the frame "${f}" has no blank, so it hands over the answer`);
    if (task.example) {
      const copied = analyzeProduction({
        task,
        lesson,
        text: task.example.en,
        level: "substantial",
      });
      if (copied.contentOk && copied.reasoningOk)
        fail(`${task.id}: copying the example would satisfy the task`);
    }
    for (const level of ["substantial", "light"]) {
      for (const frame of task.frames[level]) {
        const only = analyzeProduction({ task, lesson, text: frame, level });
        if (only.contentOk && only.reasoningOk)
          fail(`${task.id}: an unfilled frame satisfies the task`);
      }
      const bankOnly = analyzeProduction({
        task,
        lesson,
        text: task.wordBank[level].join(" "),
        level,
      });
      if (bankOnly.contentOk && bankOnly.reasoningOk && bankOnly.languageOk)
        fail(`${task.id}: the word bank alone satisfies the task`);
    }
    if (stage === "independent") {
      if (
        ["substantial", "light"].some((l) => task.frames[l].length || task.wordBank[l].length) ||
        task.example
      )
        fail("the independent task offers language supports");
    }
  }
  const [express, transfer, independent] = ["express", "transfer", "independent"].map(
    (s) => `${lesson.stages[s].prompt?.en || ""} ${lesson.stages[s].task.prompt.en}`,
  );
  for (const [a, b, name] of [
    [express, transfer, "transfer"],
    [express, independent, "independent"],
    [transfer, independent, "independent/transfer"],
  ])
    if (overlap(a, b) > 0.6) fail(`the ${name} task repeats an earlier task`);
  for (const m of lesson.misconceptions)
    if (!used.has(m.id)) flag(`misconception ${m.id} is never detected`);

  // supports: language help fades, content and access support do not
  const by = (kind) => lesson.supports.filter((s) => s.kind === kind);
  for (const kind of ["language", "content", "access"])
    if (!by(kind).length) fail(`declares no ${kind} support`);
  for (const s of by("language"))
    if (s.levels.includes("independent"))
      fail(`language support ${s.id} is offered on independent work`);
  for (const s of [...by("content"), ...by("access")])
    if (!s.levels.includes("independent"))
      fail(`${s.kind} support ${s.id} is removed on independent work`);
  for (const id of ["read-aloud", "spanish"])
    if (!by("access").some((s) => s.id === id)) fail(`access support ${id} is missing`);

  // bilingual completeness and student-file hygiene
  walk(lesson, (v, path) => {
    if (v && typeof v === "object" && !Array.isArray(v) && "en" in v) {
      if (!v.es?.trim()) fail(`${path} has no Spanish`);
      else if (v.es === v.en && words(v.en).size > 2)
        fail(`${path} Spanish is a copy of the English`);
    }
    const key = path.split(".").at(-1);
    if (TEACHER_ONLY_KEYS.includes(key)) fail(`${path}: teacher-only field in the student record`);
    if (typeof v === "string" && /\b(WIDA level|proficiency level|mastery score)\b/i.test(v))
      fail(`${path} uses level or score wording on a student surface`);
  });
  if (ctx.basis)
    for (const key of lesson.provenance.researchBasis)
      if (!ctx.basis[key]?.length) fail(`research basis "${key}" has no source in the registry`);
  if (lesson.review.status !== "automated-checks-only" && !lesson.review.reviewers.length)
    fail("claims review without a named reviewer");
  if (lesson.review.status === "automated-checks-only") flag("no human content review recorded");
  if (lesson.review.spanish?.includes("needs-review")) flag("Spanish awaits bilingual review");
  return { errors, flags };
}

export function teacherCheck(plan, lesson) {
  const errors = [];
  const fail = (m) => errors.push(`teacher/${plan.id}: ${m}`);
  if (plan.id !== lesson.id) fail("id does not match its lesson");
  const got = plan.settings.map((s) => s.id);
  for (const id of TEACHER_SETTINGS) if (!got.includes(id)) fail(`missing setting ${id}`);
  for (const s of plan.settings) {
    if (s.steps.length < 3) fail(`${s.id} has fewer than three steps`);
    if (!s.roles.length) fail(`${s.id} has no roles`);
  }
  for (const key of ["expected", "talkMoves", "checks", "nextSteps"])
    if (!plan[key]?.length) fail(`missing ${key}`);
  if (!plan.revision?.en) fail("missing revision move");
  return errors;
}

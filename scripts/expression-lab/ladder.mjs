// The feedback ladder and problem sequencing (pure, no DOM).
// miss -> name the misconception when the evidence supports it -> worked example with other numbers
// -> a noticing question -> the student revises the SAME problem -> one like it -> a transfer check.
import { otherSeed } from "./common.mjs";
import { LESSONS } from "./lessons.mjs";
import { makeDistribute, makeEquivalent } from "./model-equiv.mjs";
import { makeOrder } from "./model-order.mjs";
import { makeEvaluate, makeParts } from "./model-parts.mjs";
import { makeEquation, makeInequality } from "./model-solve.mjs";

const MAKERS = {
  parts: makeParts,
  evaluate: makeEvaluate,
  order: makeOrder,
  distribute: makeDistribute,
  equivalent: makeEquivalent,
  balance: makeEquation,
  inequality: makeInequality,
};

/** Build a problem for a mode entry; params from a lesson example override the generator. */
export function build(entry, seed, params = {}) {
  const base = {
    ...(entry.kind ? { kind: entry.kind } : {}),
    ...(entry.templates ? { templates: entry.templates } : {}),
  };
  return MAKERS[entry.mode](seed, { ...base, ...params });
}

export function newRun(lessonId, modeIndex = 0, seed = 1) {
  return {
    lessonId,
    modeIndex,
    seed,
    stage: "practice",
    exampleIndex: 0,
    solved: 0,
    misses: 0,
    hintLevel: 0,
  };
}

/** The current problem for a run state. Deterministic: the state alone rebuilds it. */
export function currentProblem(state) {
  const lesson = LESSONS[state.lessonId];
  const entry = lesson.modes[state.modeIndex] ?? lesson.modes[0];
  if (state.stage === "transfer") {
    const { context, source, mode, ...params } = lesson.transfer;
    return { ...build({ mode, kind: params.kind }, state.seed, params), context, fromLesson: true };
  }
  if (state.stage === "practice" && state.exampleIndex < entry.examples.length) {
    const { source, ...params } = entry.examples[state.exampleIndex];
    return { ...build(entry, state.seed, params), fromLesson: true };
  }
  return build(entry, state.seed);
}

/** Record a miss; returns the new state and what to show. */
export function onMiss(state, tag) {
  const misses = state.misses + 1;
  return {
    state: { ...state, misses },
    show: { diagnose: !!tag, tag: tag ?? null, notice: true, model: misses >= 1, revise: true },
  };
}

export function onHint(state) {
  return { ...state, hintLevel: Math.min(3, state.hintLevel + 1) };
}

/** After a solved problem, decide the next stage and seed. Returns { state, message }. */
export function onSolved(state) {
  const missed = state.misses > 0;
  const seed = otherSeed(state.seed, state.solved + 101);
  const next = { ...state, seed, misses: 0, hintLevel: 0, solved: state.solved + 1 };
  if (state.stage === "practice") {
    next.exampleIndex = state.exampleIndex + 1;
    if (missed) return { state: { ...next, stage: "analog" }, message: "correctAfter" };
    if (next.solved % 3 === 0) return { state: { ...next, stage: "transfer" }, message: "correct" };
    return { state: next, message: "correct" };
  }
  if (state.stage === "analog") {
    if (missed) return { state: next, message: "correctAfter" };
    return { state: { ...next, stage: "transfer" }, message: "correctAnalog" };
  }
  return { state: { ...next, stage: "practice" }, message: "correct" };
}

/** A parallel problem for the worked example: same mode and kind, different numbers. */
export function parallel(problem, entry) {
  let seed = otherSeed(problem.seed, 4243);
  for (let i = 0; i < 20; i++) {
    const p = build(
      { mode: problem.mode, kind: problem.kind ?? entry?.kind, templates: entry?.templates },
      seed,
    );
    if (JSON.stringify(strip(p)) !== JSON.stringify(strip(problem))) return p;
    seed = otherSeed(seed, i + 1);
  }
  return null;
}
const strip = ({ seed, context, fromLesson, v, ...rest }) => rest;

// What happens after a student responds. Pure rules over the student copy: evaluate() reads one response, next() picks
// the next scene, outcome codes feed the evidence summary. The player, the projector and the sample learners all call
// these, so a route a teacher previews is the route a student takes.
import { act, parseNumber, reasoning, same } from "./ratio.js";
import { runOf } from "./remix.js";
import { readClaim, signalOf } from "./say.js";
import { mark } from "./schema.js";
import { setIdOf } from "../../../../shared/assign-receipt/set.js";
import { encodeReceipt, RESULT } from "../../../../shared/assign-receipt/code.js";

/** Which cards sit where they belong. null when the teacher left the cards unsorted: then there is nothing to check. */
export function placed(lesson, scene, where) {
  if (!scene.marks?.length) return null;
  const ok = new Set(scene.marks);
  return Object.fromEntries(Object.entries(where).map(([card, slot]) => [card, ok.has(mark(lesson.id, scene.id, card, slot))]));
}

/**
 * Read one response. Returns {done, signal, ...detail}. `signal` is one of ROUTES and is all that routing ever sees.
 * `tries` counts checks made before this one.
 */
export function evaluate(lesson, scene, response = {}) {
  const r = response;
  switch (scene.kind) {
    case "predict":
      return { done: Boolean(r.choice), signal: "done" };
    case "model": {
      const base = lesson.world.base;
      const kept = [];
      for (const p of r.pairs || [])
        if (same(p, base) && !kept.some((k) => k[0] === p[0] && k[1] === p[1]) && p[0] !== base[0]) kept.push(p);
      const added = (r.pairs || []).filter((p) => reasoning(p, base) === "add").length;
      const done = kept.length >= scene.find;
      return { done, kept, added, signal: done ? "multiply" : added ? "add" : "notyet" };
    }
    case "claim": {
      const read = readClaim(r.text, lesson.world);
      const result = read.ok ? act(read.claim, lesson.world.base) : null;
      const signal = signalOf(read, result);
      return { done: Boolean(read.ok && result), read, result, signal };
    }
    case "groups": {
      const ok = scene.marks?.length ? scene.marks.includes(mark(lesson.id, scene.id, r.choice || "")) : Boolean(r.choice);
      return { done: ok, signal: ok ? "right" : "notyet" };
    }
    case "sort": {
      const where = r.where || {};
      const all = scene.cards.every((c) => where[c.id]);
      const on = placed(lesson, scene, where);
      const ok = on && Object.values(on).every(Boolean);
      if (!on) return { done: all, placed: null, signal: all ? "done" : "notyet" };
      return { done: Boolean(all && ok), placed: on, signal: all && ok ? "right" : "notyet" };
    }
    case "sequence": {
      const order = r.order || [];
      const on = placed(lesson, scene, Object.fromEntries(order.map((id, i) => [id, i]))) || {};
      const ok = order.length === scene.cards.length && Object.values(on).every(Boolean);
      return { done: ok, placed: on, signal: ok ? "right" : "notyet" };
    }
    case "explain": {
      const wrote = (s) => String(s || "").trim().split(/\s+/).filter(Boolean).length >= 4;
      const first = wrote(r.first) || r.aloud === true;
      const second = wrote(r.second) || r.aloudAgain === true;
      return { done: first && second, first, second, signal: "done" };
    }
    case "apply": {
      if (scene.open) return { done: String(r.text || "").trim().length > 3 || r.aloud === true, signal: "done" };
      const n = parseNumber(r.value);
      const give = parseNumber(scene.give);
      if (n == null || !(n > 0)) return { done: false, signal: "notyet", reason: "number" };
      const pair = scene.ask === "b" ? [give, n] : [n, give];
      const how = reasoning(pair, scene.world.base);
      const ok = same(pair, scene.world.base);
      return { done: ok, pair, how, signal: ok ? "right" : how === "add" ? "add" : "notyet" };
    }
    case "remix": {
      // Only the structured choices are read. The student's own notes are kept with the work and never decide anything.
      const run = runOf(scene.remix, r);
      return { done: run.done, signal: "done", one: run.one.reaction?.id || "", two: run.two.reaction?.id || "" };
    }
    default:
      return { done: r.seen === true, signal: "done" };
  }
}

/** The scene after this one. Linear mode ignores every branch; a teacher's choice wins over both. */
export function next(lesson, sceneId, signal, { override = "", tries = 1 } = {}) {
  const at = lesson.scenes.findIndex((s) => s.id === sceneId);
  if (at < 0) return lesson.scenes[0]?.id || "end";
  if (override && (override === "end" || lesson.scenes.some((s) => s.id === override))) return override;
  const scene = lesson.scenes[at];
  if (lesson.mode === "linear") {
    const line = mainLine(lesson);
    const i = line.indexOf(sceneId);
    return i >= 0 ? line[i + 1] || "end" : scene.route.next || lesson.scenes[at + 1]?.id || "end";
  }
  // Right, but only after another try: a lesson may offer a short second look before moving on.
  const helped = signal === "right" && tries > 1 ? scene.route.helped : "";
  return helped || scene.route[signal] || scene.route.next || afterMain(lesson, at);
}
/** Scenes only a branch leads to. The main line steps over them. */
export const sideScenes = (lesson) => new Set(lesson.scenes.filter((s) => s.side).map((s) => s.id));
export function mainLine(lesson) {
  const side = sideScenes(lesson);
  const main = lesson.scenes.filter((s) => !side.has(s.id)).map((s) => s.id);
  return main.length ? main : lesson.scenes.map((s) => s.id);
}
function afterMain(lesson, at) {
  const side = sideScenes(lesson);
  return lesson.scenes.slice(at + 1).find((s) => !side.has(s.id))?.id || "end";
}

/* ---------- a student's run ---------- */

export const runKey = (lesson) => `lesson:${lesson.id}`;
export const startRun = (lesson) => ({ id: lesson.id, rev: lesson.rev, at: lesson.scenes[0]?.id || "end", path: [], answers: {} });
/** A saved run that still fits this lesson, or a fresh one. A scene that is gone sends the student to the nearest kept one. */
export function resumeRun(lesson, saved) {
  const fresh = startRun(lesson);
  if (!saved || saved.id !== lesson.id || typeof saved.answers !== "object" || !saved.answers) return { run: fresh, changed: false };
  const ids = new Set(lesson.scenes.map((s) => s.id));
  const path = (Array.isArray(saved.path) ? saved.path : []).filter((x) => ids.has(x));
  const answers = Object.fromEntries(Object.entries(saved.answers).filter(([k, v]) => ids.has(k) && v && typeof v === "object"));
  const changed = saved.rev !== lesson.rev;
  const at = ids.has(saved.at) || saved.at === "end" ? saved.at : path.at(-1) || fresh.at;
  return { run: { id: lesson.id, rev: lesson.rev, at, path, answers }, changed };
}

/** One scene's result for the evidence summary. First-try and after-support are kept apart; open work is only "finished". */
export function resultOf(answer) {
  if (!answer) return RESULT.NOT_FINISHED;
  if (!answer.done) return answer.tries ? RESULT.GETTING_STARTED : RESULT.NOT_FINISHED;
  if (answer.open) return RESULT.FINISHED;
  return answer.tries > 1 || answer.hint ? RESULT.ALMOST_THERE : RESULT.STRONG;
}
export const lessonSetId = (lesson) => setIdOf([`${lesson.id}@${lesson.rev}`, ...lesson.scenes.map((s) => s.id)]);
/** The completion code: which scenes were finished and how. No name, no writing, no time. */
export const codeFor = (lesson, run, tag = "") =>
  encodeReceipt({ setId: lessonSetId(lesson), results: lesson.scenes.map((s) => resultOf(run.answers[s.id])), tag });

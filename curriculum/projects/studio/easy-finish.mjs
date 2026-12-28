/**
 * Easy finish: the logic that keeps a mission short to complete. Pure; no DOM, no storage.
 *
 *  - remainingTasks: the one list of what is left, in order. The "Do this next" bar, the step checkmarks and
 *    the final checklist all read it, so they cannot disagree.
 *  - carryChecks: after a design change, an answer the student already matched stays matched when it is still
 *    the right answer. Only the answers that changed need a new look.
 *  - startersFor / numberChips / insertPiece: tap-to-write help. Numbers offered are only the student's own
 *    matched answers and design inputs, so a chip can never reveal a result that has not been worked out.
 *
 * Units 1 and 10 (discovery, synthesis) are left exactly as the Studio had them.
 */
import { fieldsFor, format, matches, model } from "./math.mjs";
import { OPEN_CHOICE_PROJECTS } from "./brainstorm.mjs";
import { WRITING_SUPPORT } from "./writing-support.mjs";
import { EVIDENCE_STARTERS } from "./evidence-starters.mjs";
import { resultName } from "./mission-voice.mjs";
import { BLANK, firstBlank, isWritten } from "./blanks.mjs";

export const isEased = (project) => project.unit !== 1 && project.unit !== 10;

/** What is left, in the order a student should do it. `p` is state.mjs progress(). */
export function remainingTasks(project, state, p) {
  const todo = [];
  const add = (needed, stage, label, target = "") => {
    if (needed) todo.push({ stage, label, target });
  };
  const open = OPEN_CHOICE_PROJECTS.has(project.id);
  add(!state.choice || !isWritten(state.vision), 0, "Choose a setting and goal", state.choice ? "#vision" : open ? "#bs-idea-0" : '[name="context"]');
  add(Boolean(p.m.errors.length), 1, "Fix the design inputs");
  const pending = p.m.checks.filter((q) => !(state.checked[q.id] === true && matches(state.answers[q.id], q.answer)));
  if (!p.m.errors.length && pending.length)
    add(true, 2,
      p.changed && p.passed ? `Recheck ${pending.length} ${pending.length === 1 ? "answer" : "answers"} for your new design` : "Finish the math checks",
      `[id="answer-${pending[0].id}"]`);
  const evidence = state.evidence.findIndex((value) => !isWritten(value));
  add(evidence >= 0, 2, "Explain your evidence", `#evidence-${evidence}`);
  if (!open) {
    add(!p.changed, 3, "Save and change your design", state.baseline ? "#trial-input" : '[data-action="baseline"]');
    add(!isWritten(state.critique) || !isWritten(state.revision), 3, "Explain the change and limitation",
      isWritten(state.critique) ? "#revision" : "#critique");
  }
  add(!isWritten(state.claim), 4, "Write your recommendation", "#claim");
  const review = state.review.slice(0, open ? 3 : 4);
  add(!review.every(Boolean), 4, "Complete your self-review", `[data-review="${review.findIndex((v) => !v)}"]`);
  return todo;
}

/** Jobs in a whole mission: goal, checks, evidence, (change, compare,) recommendation, self-review. */
export const taskTotal = (project) => (OPEN_CHOICE_PROJECTS.has(project.id) ? 5 : 7);

/** Which of the five steps are finished. Build counts once a check matches, because it starts with a working design. */
export function finishedStages(project, state, p) {
  const left = new Set(remainingTasks(project, state, p).map((task) => task.stage));
  return [0, 1, 2, 3, 4].map((stage) => (stage === 1 ? !left.has(1) && p.passed > 0 : !left.has(stage)));
}

// Answers this student has matched while the page is open: project id -> { check id: answer text }.
const matchedBefore = new Map();
const memory = (project) => {
  if (!matchedBefore.has(project.id)) matchedBefore.set(project.id, {});
  return matchedBefore.get(project.id);
};
/**
 * The `checked` map after a design change. Call it with the state still holding the old `checked` and the NEW
 * design. An answer is kept only if the student matched it, has not edited it since, and it is right for the new design.
 */
export function carryChecks(project, state) {
  if (!isEased(project)) return {};
  const known = memory(project);
  for (const [id, good] of Object.entries(state.checked || {})) if (good === true) known[id] = state.answers[id];
  const m = model(project, state.design);
  if (m.errors.length) return {};
  return Object.fromEntries(
    m.checks
      .filter((q) => known[q.id] !== undefined && known[q.id] === state.answers[q.id] && matches(state.answers[q.id], q.answer))
      .map((q) => [q.id, true]),
  );
}
/** True when this answer matched an earlier design and the design change made it out of date. */
export const outOfDate = (project, state, id) =>
  isEased(project) && state.checked[id] !== true && !!state.answers[id] && memory(project)[id] === state.answers[id];
export const forgetChecks = (project) => matchedBefore.delete(project.id);

/** Tap-to-use starters for one writing box. */
export function startersFor(project, key, lang, state = null) {
  if (!isEased(project)) return [];
  const es = lang === "es";
  if (key.startsWith("evidence-")) {
    const pair = EVIDENCE_STARTERS[project.id]?.[Number(key.split("-")[1])];
    return pair ? [pair[es ? 1 : 0]] : [];
  }
  const lines = (task) => WRITING_SUPPORT[task][es ? "es" : "en"];
  if (key === "vision") return [lines("plan")[1]];
  if (key === "critique") {
    // The Studio already knows which number the student changed, so the sentence starts with it filled in.
    const changed = state ? changedRows(project, state).filter((row) => row.input) : [];
    if (changed.length === 1 && !es) return [`When I changed the ${changed[0].name} from ${changed[0].first} to ${changed[0].now}, the ___ went from ___ to ___.`];
    if (changed.length === 1) return [`Cuando cambié un número de ${changed[0].first} a ${changed[0].now}, ___ pasó de ___ a ___.`];
  }
  if (key === "critique") return [es ? "Cuando cambié ___, ___ pasó de ___ a ___." : "When I changed ___, ___ went from ___ to ___."];
  if (key === "revision") return [es ? "En la vida real, ___ podría cambiar el resultado porque ___." : "In real life, ___ could change the result because ___."];
  if (key === "claim") return [lines("claim")[2]];
  return [];
}

/** A result as a student would write it: "$4.50", "$1.25 per cup", "18 cups of mango". */
export function withUnit(value, unit) {
  const dollars = /^dollars\b\s*(.*)$/.exec(unit || "");
  if (!dollars) return `${format(value)}${unit ? ` ${unit}` : ""}`;
  const size = Math.abs(value);
  // Whole dollars stay short; other amounts get cents, unless more places are really there.
  const amount = Number.isInteger(size) || Math.abs(size * 100 - Math.round(size * 100)) > 1e-6 ? format(size) : size.toFixed(2);
  return `${value < 0 ? "-" : ""}$${amount}${dollars[1] ? ` ${dollars[1]}` : ""}`;
}
const lower = (s) => String(s).charAt(0).toLowerCase() + String(s).slice(1);
/** One chip per piece of text: { text: what is written, label: what the number means }. */
const unique = (list) => [...new Map(list.map((chip) => [`${chip.text}|${chip.label}`, chip])).values()];
/** The student's own matched results with their meaning, ready to tap in. */
export function numberChips(project, state, key) {
  if (!isEased(project) || key === "vision" || key === "critique") return [];
  const m = model(project, state.design);
  if (m.errors.length) return [];
  return unique(
    m.checks
      .filter((q) => state.checked[q.id] === true && matches(state.answers[q.id], q.answer))
      .map((q) => ({ text: withUnit(q.answer, q.unit), label: resultName(project, q.id, state.lang) })),
  );
}
/** What changed between the two designs, for "When I changed ___, ___ went from ___ to ___." */
export function changedRows(project, state) {
  if (!isEased(project) || !state.baseline) return [];
  const m = model(project, state.design), before = model(project, state.baseline.design);
  if (m.errors.length || before.errors.length) return [];
  const inputs = fieldsFor(project)
    .filter((f) => !f.text && String(state.baseline.design[f.key]) !== String(state.design[f.key]))
    .map((f) => ({ input: true, name: lower(f.label).replace(/\s*\([^)]*\)/g, ""), first: String(state.baseline.design[f.key]), now: String(state.design[f.key]) }));
  const results = m.checks.flatMap((q, i) => {
    const old = before.checks[i];
    const matched = state.checked[q.id] === true && matches(state.answers[q.id], q.answer);
    return matched && !matches(format(old.answer), q.answer)
      ? [{ name: resultName(project, q.id, state.lang), first: withUnit(old.answer, old.unit), now: withUnit(q.answer, q.unit) }]
      : [];
  });
  return [...inputs, ...results];
}

/**
 * Whole "what changed" sentences, one per result that moved. Every word and number comes from the student's two
 * designs, so one tap cannot write something false or jumbled. The reason stays theirs to write.
 */
export function changeSentences(project, state) {
  const rows = changedRows(project, state);
  const inputs = rows.filter((row) => row.input);
  const one = inputs.length === 1 ? inputs[0] : null;
  return rows
    .filter((row) => !row.input)
    .map((row) =>
      state.lang === "es"
        ? `Cuando cambié ${one ? `un número de ${one.first} a ${one.now}` : "mi diseño"}, mi resultado de ${row.name} pasó de ${row.first} a ${row.now}.`
        : `When I changed ${one ? `the ${one.name} from ${one.first} to ${one.now}` : "my design"}, my result for ${row.name} went from ${row.first} to ${row.now}.`,
    );
}

/** Drop the part of a number the sentence already says: "$" before the blank, or the unit after it. */
function fitPiece(piece, left, right) {
  const text = left.endsWith("$") ? piece.replace(/^\$/, "") : piece;
  const parts = /^(-?\$?[\d.,/]+)\s+(\S+)/.exec(text);
  const following = /^\s*([^\s.,;:]+)/.exec(right)?.[1];
  return parts && following && following.toLowerCase() === parts[2].toLowerCase() ? parts[1] : text;
}
/** True when the next blank asks for a reason, which only the student can write. */
export const wantsReason = (text, from = 0) => {
  const spot = firstBlank(text, from) || firstBlank(text, 0);
  return !!spot && /\b(because|porque)\s*$/i.test(text.slice(0, spot[0]));
};

/**
 * Put `piece` into `text`: in the selected or next blank if there is one, otherwise at the caret with sensible
 * spaces. Returns the new text and the selection to set (the next blank, so the student can keep tapping).
 */
export function insertPiece(text, start, end, piece) {
  const selected = BLANK.test(text.slice(start, end));
  const blank = selected ? null : firstBlank(text, 0);
  const [from, to] = selected ? [start, end] : blank || [start, end];
  const left = text.slice(0, from);
  const right = text.slice(to);
  const inBlank = selected || !!blank;
  const body = `${!inBlank && left && !/\s$/.test(left) ? " " : ""}${inBlank ? fitPiece(piece, left, right) : piece}${!inBlank && right && !/^\s/.test(right) ? " " : ""}`;
  const value = left + body + right;
  const caret = left.length + body.length;
  return { value, selection: firstBlank(value, inBlank ? caret : left.length) || firstBlank(value, 0) || [caret, caret] };
}

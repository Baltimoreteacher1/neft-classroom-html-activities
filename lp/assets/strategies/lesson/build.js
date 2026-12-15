// Source in, playable lesson out. Picks the strongest thing the source supports (a ratio to manipulate, an order to
// rebuild, or facts to weigh), fills a teaching template with it, and marks what a teacher still has to settle.
import { findExit, findFacts, findGoals, findGrade, findMistake, findPart, findQuestion, findRatio, findSteps, findSubject, isRatioTopic } from "./facts.js";
import { cleanLesson, LESSON_VERSION, mark } from "./schema.js";
import { evidenceScenes, ratioScenes, sequenceScenes } from "./templates.js";

/** The importer's source, cut down to what a lesson keeps: text lines and what was skipped. No files, no pictures. */
export const partsOf = (source, range = null) =>
  source.parts
    .filter((p) => !range || (p.n >= range[0] && p.n <= range[1]))
    .map((p) => ({
      n: p.n, label: p.label, title: p.title || "",
      lines: [...p.text, ...p.tables.flatMap((t) => t.slice(0, 8).map((r) => r.join(" | ")))].slice(0, 20),
      tables: p.tables, notes: p.notes || [], skipped: p.skipped || [],
    }));

const SAMPLE = { kind: "ratio", look: "drink", a: { name: { en: "concentrate", es: "concentrado" }, unit: { en: "cups", es: "tazas" } }, b: { name: { en: "water", es: "agua" }, unit: { en: "cups", es: "tazas" } }, base: [2, 3], whole: { en: "fruit punch", es: "ponche de frutas" }, sense: { en: "taste", es: "sabor" } };
const tables = (parts) => parts.map((p) => ({ ...p, tables: p.tables || (p.lines || []).some((l) => l.includes(" | ")) ? p.tables || [(p.lines || []).filter((l) => l.includes(" | ")).map((l) => l.split(" | "))] : [] }));

/** What this source can become, strongest first, with the reason in plain terms for the editor. */
export function choose(parts) {
  const ratio = findRatio(parts);
  if (ratio) return { kind: "ratio", ...ratio, flags: ratio.named ? [] : ["nameAmounts"] };
  if (isRatioTopic(parts)) return { kind: "ratio", world: SAMPLE, source: null, flags: ["sampleNumbers"] };
  const steps = findSteps(parts);
  if (steps) return { kind: "sequence", ...steps, flags: [] };
  return { kind: "evidence", facts: findFacts(parts), flags: [] };
}

/**
 * @param {{parts: object[], title?: string, grade?: number|null, subject?: string, goal?: string, words?: string[],
 *   source?: object, from?: object, now?: string, id?: string}} input
 * @returns a complete lesson. It always runs or says which scene stops it (schema.problems).
 */
export function buildLesson({ parts, title = "", grade = null, subject = "", goal = "", words = [], source = null, from = null, now = new Date().toISOString(), id = "" }) {
  const ready = tables(parts);
  const goals = findGoals(ready);
  const pick = choose(ready);
  const mistake = findMistake(ready);
  const question = findQuestion(ready);
  const first = ready.find((p) => p.title)?.title || "";
  const passageFrom = (facts) => facts.map((f) => f.text);
  let made;
  if (pick.kind === "ratio") {
    made = ratioScenes(pick.world, {
      ratio: pick.source, misconception: mistake?.source || null, table: (() => { const p = ready.find((x) => x.tables?.length); return p ? { part: p.n, label: p.label, quote: p.title } : null; })(), explain: findPart(ready, /explain|explica/i),
      ...(pick.source && !pick.flags.length ? findExit(ready, pick.world) : {}),
    });
  } else if (pick.kind === "sequence") {
    made = sequenceScenes({ passage: pick.steps.map((s) => s.text), steps: pick.steps, question: question && { en: question.text }, source: pick.source });
  } else {
    const facts = pick.facts;
    const ask = question ? { en: question.text } : goals.goal ? { en: `What did you learn that helps you do this: ${goals.goal.text.replace(/\.$/, "")}?` } : { en: "What is the most important idea here, and how do you know?", es: "¿Cuál es la idea más importante y cómo lo sabes?" };
    made = evidenceScenes({ passage: passageFrom(facts), facts, question: ask, source: facts[0]?.source || null });
  }
  for (const s of made.scenes) {
    const t = s.teacher;
    t.flags = [...(t.flags || []), ...(pick.flags.length && ["model", "predict", "claim", "groups"].includes(s.role) ? pick.flags : [])];
    t.origin ||= t.source ? "source" : "template";
  }
  // The role "transfer" quotes the source's own problem when there is one; its wording has no Spanish yet.
  const known = new Set((made.words || []).map((w) => w.term));
  const extra = words.map((w) => String(w).trim()).filter((w) => w && !known.has(w.toLowerCase())).map((term) => ({ term, definition: "", es: "" }));
  return cleanLesson({
    v: LESSON_VERSION,
    id: id || `l-${mark(now, title || first, source?.id || "", from?.ref || "")}`,
    rev: 1,
    title: title || first || source?.name || "New lesson",
    grade: grade ?? findGrade(ready, source?.name),
    subject: subject || (pick.kind === "ratio" ? "math" : findSubject(ready)),
    goal: goal || goals.goal?.text || "",
    language: goals.language?.text || "",
    world: pick.kind === "ratio" ? pick.world : { kind: "none" },
    words: [...(made.words || []), ...extra],
    mode: "adaptive",
    scenes: made.scenes,
    family: familyFor(pick),
    teacher: {
      misconception: mistake?.text || made.misconception,
      sources: source ? [{ id: source.id, name: source.name, kind: source.kind, at: now }] : [],
      parts: ready,
      from,
    },
    updated: now,
  });
}
const familyFor = (pick) =>
  pick.kind === "ratio"
    ? { en: "Cook or mix something small together. Ask: “How could we make twice as much and keep it the same?” Talk in the language you use at home.", es: "Cocinen o mezclen algo pequeño en familia. Pregunten: «¿Cómo podemos hacer el doble y que quede igual?». Hablen en el idioma que usan en casa." }
    : { en: "Ask your child to tell you what happened in this lesson and why. Talk in the language you use at home.", es: "Pídale a su hijo o hija que le cuente qué pasó en esta lección y por qué. Hablen en el idioma que usan en casa." };

/** Rebuild one scene from the saved source. Every other scene, and every edit in it, stays exactly as it is. */
export function regenerate(lesson, sceneId) {
  const old = lesson.scenes.find((s) => s.id === sceneId);
  if (!old) return lesson;
  const fresh = buildLesson({ parts: lesson.teacher.parts, title: lesson.title.en, grade: lesson.grade, subject: lesson.subject, goal: lesson.goal.en, now: lesson.updated, id: lesson.id });
  const match = fresh.scenes.find((s) => s.role === old.role);
  if (!match) return lesson;
  const scene = { ...match, id: old.id, side: old.side, route: old.route };
  return cleanLesson({ ...lesson, scenes: lesson.scenes.map((s) => (s.id === sceneId ? scene : s)) });
}

/* ---------- reusing a teaching pattern on the next lesson ---------- */

/** The editable teaching moves of an approved lesson: which steps, how long, what help. No source facts. */
export const patternOf = (lesson) => ({
  from: lesson.id,
  title: lesson.title.en,
  mode: lesson.mode,
  steps: lesson.scenes.filter((s) => s.kind !== "activity").map((s) => ({ role: s.role, kind: s.kind, minutes: s.minutes, support: s.support, ...(s.teacher.edited && s.hint.en ? { hint: s.hint } : {}) })),
});
/** Lay a pattern over a freshly built lesson. Steps the teacher had removed stay out, unless a kept step needs them. */
export function applyPattern(pattern, lesson) {
  const want = new Map(pattern.steps.map((s) => [s.role, s]));
  const kept = lesson.scenes.filter((s) => want.get(s.role)?.kind === s.kind);
  if (!kept.length) return { lesson, fits: false };
  const scenes = kept.map((s) => {
    const p = want.get(s.role);
    return { ...s, minutes: p.minutes, support: p.support, ...(p.hint ? { hint: p.hint, teacher: { ...s.teacher, flags: [...s.teacher.flags, "checkHint"] } } : {}) };
  });
  return { lesson: cleanLesson({ ...lesson, mode: pattern.mode, scenes }), fits: true };
}
/** What changes between two lessons that share a pattern: [{what, before, after}] for the preview. */
export function changes(before, after) {
  const find = (l, role) => l.scenes.find((s) => s.role === role);
  const world = (l) => (l.world.kind === "ratio" ? `${l.world.base.join(" : ")} (${l.world.a.name.en}, ${l.world.b.name.en})` : find(l, "model")?.cards?.map((c) => c.text.en).join("; ") || "");
  return [
    { what: "goal", before: before.goal.en, after: after.goal.en },
    { what: "model", before: world(before), after: world(after) },
    { what: "explain", before: find(before, "explain")?.prompt.en || "", after: find(after, "explain")?.prompt.en || "" },
    { what: "transfer", before: find(before, "transfer")?.prompt.en || "", after: find(after, "transfer")?.prompt.en || "" },
  ];
}
/** Scenes that depend on source lines a new version of the source no longer has. */
export function staleScenes(lesson, newParts) {
  const flat = (v) => v.replace(/\s+/g, " ").trim();
  const now = newParts.map((p) => flat([p.title, ...(p.lines || p.text || [])].join(" ")));
  const gone = new Set(lesson.scenes.filter((s) => s.teacher.source?.quote && !now.some((v) => v.includes(flat(s.teacher.source.quote)))).map((s) => s.id));
  // Every scene about the recipe depends on the line the recipe came from, not only the one that points at it.
  if (lesson.world.kind === "ratio" && lesson.scenes.some((s) => s.role === "model" && gone.has(s.id)))
    for (const s of lesson.scenes) if (["predict", "claim", "groups", "explain"].includes(s.role)) gone.add(s.id);
  return lesson.scenes.filter((s) => gone.has(s.id)).map((s) => s.id);
}

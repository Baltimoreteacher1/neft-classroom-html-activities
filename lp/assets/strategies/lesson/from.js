// Lessons that start somewhere other than a file: a curriculum map row, an activity on this site, a lesson already
// taught. Each keeps where it came from and the way back to that exact place.
import { value, words } from "../curriculum/facts.js";
import { buildLesson } from "./build.js";
import { activityScene } from "./edit.js";
import { cleanLesson } from "./schema.js";
import { otherWorld, ratioScenes } from "./templates.js";
import { mark } from "./schema.js";

const b = (en, es) => ({ en, es });
const row = (n, en, es, title, lines) => ({ n, label: b(en, es), title, lines: lines.filter(Boolean), tables: [], notes: [], skipped: [] });

/** One row of a teacher's curriculum map as source text, labelled by field so a scene can point at the field it used. */
export function partsFromRow(lesson) {
  const v = (f) => value(lesson, f);
  return [
    row(1, "Lesson", "Lección", v("title"), []),
    row(2, "Objective", "Objetivo", "", [v("objective") && `Objective: ${v("objective")}`, v("standards")]),
    row(3, "Language objective", "Objetivo de lenguaje", "", [(lesson.map?.lang || v("language")) && `Language objective: ${lesson.map?.lang || v("language")}`]),
    row(4, "Words", "Palabras", "", [words(lesson).join(", ")]),
  ].filter((p) => p.title || p.lines.length);
}
const num = (v) => (/^k/i.test(v) ? 0 : Number.parseInt(v, 10));
export function lessonFromRow(curriculum, lesson, now) {
  const grade = num(value(lesson, "grade"));
  return buildLesson({
    parts: partsFromRow(lesson), title: value(lesson, "title"), grade: Number.isInteger(grade) ? grade : null,
    goal: value(lesson, "objective"), words: words(lesson), now,
    source: { id: curriculum.id, name: curriculum.title || curriculum.source?.name || "", kind: "map" },
    from: { kind: "map", ref: `${curriculum.id}.${lesson.id}`, back: `/strategies/curriculum/#map=${curriculum.id}.${lesson.id}` },
  });
}
/** The lesson after this one in the same unit, or the first of the next unit. Null at the end of the file. */
export function nextInUnit(curriculum, lessonId) {
  const all = curriculum.units.flatMap((u) => u.lessons);
  const i = all.findIndex((l) => l.id === lessonId);
  return i < 0 ? null : all[i + 1] || null;
}

/** A lesson around one activity: get ready, do it, explain it, use it. The activity stays a link to the original. */
export function lessonFromActivity(r, { back = "", now = new Date().toISOString() } = {}) {
  const base = cleanLesson({ v: 1, id: `l-${mark(now, r.id)}`, scenes: [], teacher: {} });
  const t = (purpose, evidence, flags = []) => ({ purpose, evidence, flags, origin: "template" });
  return cleanLesson({
    ...base, title: { en: r.t, es: r.es }, grade: r.g ? r.g[0] : null, subject: r.subj || "", mode: "linear", updated: now,
    goal: "", language: "",
    scenes: [
      { id: "s1-predict", role: "predict", kind: "predict", minutes: 2, title: b("Before you start", "Antes de empezar"), prompt: b(`You will work on “${r.t}”. How much do you know about this already?`, `Vas a trabajar en «${r.es || r.t}». ¿Cuánto sabes ya de esto?`), choices: [{ id: "new", text: b("This is new to me", "Esto es nuevo para mí") }, { id: "some", text: b("I know a little", "Sé un poco") }, { id: "tell", text: b("I can tell someone about it", "Puedo contárselo a alguien") }], teacher: t("Students think about what they know.", "Who is new to the topic.") },
      activityScene(r, "s2-activity"),
      { id: "s3-explain", role: "explain", kind: "explain", minutes: 8, title: b("Explain it, then make it better", "Explícalo y mejóralo"), prompt: b("What was the most important idea? How do you know?", "¿Cuál fue la idea más importante? ¿Cómo lo sabes?"), frames: [b("The most important idea is ___.", "La idea más importante es ___."), b("I know this because ___.", "Lo sé porque ___.")], checks: [b("I name one idea.", "Digo una idea."), b("I use something from the activity.", "Uso algo de la actividad."), b("I say why, with because.", "Digo por qué, con «porque».")], teacher: t("Students put the idea into words, then improve the words.", "The reason they give and what they add.") },
      { id: "s4-transfer", role: "transfer", kind: "apply", open: true, minutes: 5, title: b("Use the idea somewhere new", "Usa la idea en otra situación"), prompt: b("[Teacher: write a new example for students to explain with the same idea]", "[Docente: escriba un ejemplo nuevo para explicar con la misma idea]"), frames: [b("This is like ___ because ___.", "Esto se parece a ___ porque ___.")], teacher: t("Students use the idea in a new example.", "Whether they carry the reason over.", ["needsExample"]) },
    ],
    teacher: { from: { kind: "activity", ref: r.id, back }, parts: [row(1, "Activity", "Actividad", r.t, [r.kw])] },
  });
}

/** A lesson around a weekly pack: the pack's student page is the activity, and the pack page is the way back. */
export const lessonFromPack = (p, now) =>
  lessonFromActivity({ id: `pack:${p.id}`, t: p.t.en, es: p.t.es, u: p.s, g: p.g, subj: p.subj, min: p.sessions[0]?.min, kw: "" }, { back: p.u, now });

/** The same idea again in a new place: shorter, starting from equal groups, so it is not the same lesson twice. */
export function reteachLesson(old, now = new Date().toISOString()) {
  const meta = { id: `l-${mark(now, old.id, "again")}`, rev: 1, updated: now, title: { en: `${old.title.en}: another way`, ...(old.title.es ? { es: `${old.title.es}: de otra manera` } : {}) } };
  const from = { kind: "reteach", ref: old.id, back: `/strategies/lesson/#edit=${old.id}` };
  const teacher = { ...old.teacher, from, approvals: {}, approvedRev: 0 };
  if (old.world.kind !== "ratio") {
    const scenes = old.scenes.filter((s) => !["predict", "activity"].includes(s.role)).map((s) => ({ ...s, side: false, route: {}, support: { words: old.words.map((w) => w.term), frames: s.support.frames }, teacher: { ...s.teacher, ok: false } }));
    return cleanLesson({ ...old, ...meta, mode: "linear", scenes, teacher });
  }
  const world = otherWorld(old.world.base, 1);
  const made = ratioScenes(world);
  const by = Object.fromEntries(made.scenes.map((s) => [s.role, s]));
  const scenes = [{ ...by.groups, side: false }, { ...by.model, find: 2 }, by.claim, by.explain, by.transfer].map((s) => ({ ...s, route: {}, teacher: { ...s.teacher, origin: "template" } }));
  return cleanLesson({ ...old, ...meta, world, mode: "linear", scenes, teacher });
}

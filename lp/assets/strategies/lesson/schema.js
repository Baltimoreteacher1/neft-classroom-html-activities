// The living lesson: its shape, its limits, and the one function that decides what a student's copy contains.
// A teacher's lesson holds sources, answers and notes. compile() builds the student copy from an allowlist of fields, so
// a field added to the teacher's lesson later stays private until someone lists it here.
import { parseNumber, same } from "./ratio.js";
import { cleanRemix, flagsOf, studentRemix } from "./remix.js";

// 2 adds the remix scene. A lesson without one is still written as 1, so every earlier link and file keeps its meaning.
export const LESSON_VERSION = 2;
export const MAX_SCENES = 12; // a completion code carries at most 12 results
export const KINDS = [
  "read", "predict", "model", "claim", "groups", "sort", "sequence", "explain", "apply", "activity", "remix",
];
/** What each kind of scene asks a student to do: shown in the editor beside its purpose. */
export const ROUTES = ["add", "multiply", "noticed", "other", "unclear", "right", "helped", "notyet", "done"];
export const ORIGINS = ["source", "teacher", "template", "activity"];
export const APPROVALS = ["facts", "answers", "alignment", "translation", "assets"];

const isObj = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
const ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/;
export const okId = (v) => typeof v === "string" && ID.test(v);
// Control characters and bidirectional overrides never belong in lesson text and can hide what a line says.
export const clean = (v, max) =>
  String(v ?? "")
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, "")
    .slice(0, max);
/** Bilingual text: {en, es?}. A plain string is English. */
export function text(v, max = 600) {
  if (isObj(v)) {
    const en = clean(v.en, max);
    const es = clean(v.es, max);
    return es ? { en, es } : { en };
  }
  return { en: clean(v, max) };
}
const list = (v, max, fn) => (Array.isArray(v) ? v.slice(0, max).map(fn).filter(Boolean) : []);
const pair = (v) =>
  Array.isArray(v) && v.length === 2 && v.every((n) => Number.isFinite(n) && n > 0 && n <= 1000)
    ? [v[0], v[1]]
    : null;

/** Only links this site serves, or nothing. A lesson from a link or a file can never send a student elsewhere. */
export function safeHref(v) {
  const s = String(v ?? "");
  return /^\/(?!\/)[A-Za-z0-9/_.?=&%,:#~-]{0,300}$/.test(s) && !s.includes("..") ? s : "";
}
/** Pictures travel inside the lesson as small raster data, never as an address to fetch. */
export const safeImage = (v) =>
  typeof v === "string" && v.length < 400_000 && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v) ? v : "";

const quantity = (p, fallback) => ({
  name: text(p?.name || fallback, 40),
  unit: text(p?.unit || "", 24),
});
const LOOKS = ["drink", "paint", "counts"];
export function cleanWorld(w) {
  if (w?.kind === "ratio" && pair(w.base))
    return {
      kind: "ratio",
      look: LOOKS.includes(w.look) ? w.look : "counts",
      a: quantity(w.a, "first amount"),
      b: quantity(w.b, "second amount"),
      base: pair(w.base),
      whole: text(w.whole || "mix", 40),
      sense: text(w.sense || "", 40),
    };
  if (w?.kind === "story") return { kind: "story", art: w.art === "puddle" ? "puddle" : "cards" };
  return { kind: "none" };
}

const supports = (v) => ({
  words: list(v?.words, 12, (x) => clean(x, 60) || null),
  frames: list(v?.frames, 6, (x) => (x ? text(x, 200) : null)),
});

/** One scene, typed and bounded. `teacher` is kept apart so compile() can leave it behind whole. */
function cleanScene(s) {
  if (!isObj(s) || !okId(s.id) || !KINDS.includes(s.kind)) return null;
  const base = {
    id: s.id,
    role: okId(s.role) ? s.role : s.kind,
    kind: s.kind,
    title: text(s.title, 90),
    prompt: text(s.prompt, 600),
    hint: text(s.hint || "", 400),
    minutes: Math.min(45, Math.max(1, Math.round(Number(s.minutes) || 4))),
    support: supports(s.support),
    side: s.side === true, // reached only by a branch
    route: isObj(s.route)
      ? Object.fromEntries(Object.entries(s.route).filter(([k, v]) => (ROUTES.includes(k) || k === "next") && (okId(v) || v === "end")))
      : {},
  };
  const body = {
    read: () => ({
      passage: list(s.passage, 12, (p) => (p ? text(p, 900) : null)),
      listen: s.listen === true,
      image: safeImage(s.image),
      alt: text(s.alt || "", 300),
    }),
    predict: () => ({
      choices: list(s.choices, 4, (c) => (isObj(c) ? { id: okId(c.id) ? c.id : "", text: text(c.text, 160) } : null)).filter((c) => c.id),
      claim: clean(s.claim, 160),
    }),
    model: () => ({ find: Math.min(5, Math.max(1, Math.round(Number(s.find) || 3))) }),
    claim: () => ({ frames: list(s.frames, 4, (f) => (f ? text(f, 200) : null)) }),
    groups: () => ({ choices: choices(s), answer: okId(s.answer) ? s.answer : "", add: Math.min(12, Math.max(1, Math.round(Number(s.add) || 2))) }),
    sort: () => ({
      bins: list(s.bins, 3, (b) => (isObj(b) && okId(b.id) ? { id: b.id, name: text(b.name, 60) } : null)),
      cards: list(s.cards, 10, (c) =>
        isObj(c) && okId(c.id) ? { id: c.id, text: text(c.text, 260), bin: okId(c.bin) ? c.bin : "" } : null),
    }),
    sequence: () => ({
      cards: list(s.cards, 6, (c) =>
        isObj(c) && okId(c.id) ? { id: c.id, text: text(c.text, 200), state: Number.isInteger(c.state) ? c.state : -1 } : null),
    }),
    explain: () => ({
      frames: list(s.frames, 6, (f) => (f ? text(f, 200) : null)),
      checks: list(s.checks, 6, (c) => (c ? text(c, 160) : null)),
      example: text(s.example || "", 600),
      acts: s.acts === true,
    }),
    apply: () => ({
      world: cleanWorld(s.world),
      give: clean(s.give, 12),
      ask: s.ask === "a" ? "a" : "b",
      open: s.open === true,
      frames: list(s.frames, 4, (f) => (f ? text(f, 200) : null)),
    }),
    remix: () => ({ remix: cleanRemix(s.remix) }),
    activity: () => ({ ref: okId(s.ref) ? s.ref : "", href: safeHref(s.href), name: text(s.name || "", 120) }),
  }[s.kind]();
  const t = isObj(s.teacher) ? s.teacher : {};
  return {
    ...base,
    ...body,
    teacher: {
      purpose: clean(t.purpose, 300),
      evidence: clean(t.evidence, 300),
      notes: clean(t.notes, 800),
      origin: ORIGINS.includes(t.origin) ? t.origin : "template",
      edited: t.edited === true,
      source: isObj(t.source)
        ? { part: Number(t.source.part) || 0, label: text(t.source.label || "", 60), quote: clean(t.source.quote, 240) }
        : null,
      flags: list(t.flags, 8, (f) => clean(f, 40) || null),
      ok: t.ok === true,
    },
  };
}
const choices = (s) =>
  list(s.choices, 4, (c) => (isObj(c) && okId(c.id) ? { id: c.id, text: text(c.text, 200) } : null));

/** A lesson with every field typed and bounded, or null when it is not one. Safe on anything: files, links, storage. */
export function cleanLesson(raw) {
  if (!isObj(raw) || !okId(raw.id) || Number(raw.v) > LESSON_VERSION) return null;
  const seen = new Set();
  const scenes = list(raw.scenes, MAX_SCENES, cleanScene).filter((s) => !seen.has(s.id) && seen.add(s.id));
  // A step may only lead forward, so no file or link can make a lesson that never ends.
  const at = new Map(scenes.map((s, i) => [s.id, i]));
  for (const s of scenes)
    for (const [k, v] of Object.entries(s.route)) if (v !== "end" && !(at.get(v) > at.get(s.id))) delete s.route[k];
  const t = isObj(raw.teacher) ? raw.teacher : {};
  return {
    v: scenes.some((s) => s.kind === "remix") ? 2 : 1,
    id: raw.id,
    rev: Math.max(1, Math.round(Number(raw.rev) || 1)),
    title: text(raw.title || "Untitled lesson", 90),
    grade: Number.isInteger(raw.grade) && raw.grade >= 0 && raw.grade <= 12 ? raw.grade : null,
    subject: ["math", "science", "ela", "social-studies"].includes(raw.subject) ? raw.subject : "",
    goal: text(raw.goal || "", 300),
    language: text(raw.language || "", 300),
    world: cleanWorld(raw.world),
    words: list(raw.words, 10, (w) =>
      isObj(w) && w.term ? { term: clean(w.term, 40), definition: clean(w.definition, 200), es: clean(w.es, 60) } : null),
    mode: raw.mode === "linear" ? "linear" : "adaptive",
    scenes,
    family: text(raw.family || "", 400),
    teacher: {
      misconception: clean(t.misconception, 300),
      sources: list(t.sources, 6, (s) => (isObj(s) ? { id: clean(s.id, 80), name: clean(s.name, 120), kind: clean(s.kind, 12), at: clean(s.at, 30) } : null)),
      parts: list(t.parts, 80, (p) =>
        isObj(p)
          ? { n: Number(p.n) || 0, label: text(p.label || "", 60), title: clean(p.title, 160), lines: list(p.lines, 20, (x) => clean(x, 300)), notes: list(p.notes, 8, (x) => clean(x, 400)), skipped: list(p.skipped, 8, (k) => (isObj(k) ? { kind: clean(k.kind, 20), count: Number(k.count) || 1 } : null)), given: clean(p.given, 400) }
          : null),
      from: isObj(t.from) ? { kind: clean(t.from.kind, 12), ref: clean(t.from.ref, 170), back: safeHref(t.from.back) } : null,
      approvals: Object.fromEntries(APPROVALS.map((k) => [k, t.approvals?.[k] === true])),
      approvedRev: Number(t.approvedRev) || 0,
      review: list(t.review, 20, (r) => clean(r, 200) || null),
    },
    updated: clean(raw.updated, 30),
  };
}

/* ---------- the student copy ---------- */

/** FNV-1a, 32 bits. Keeps an arrangement from being readable in the page source. It is separation, not security. */
export function mark(...parts) {
  let h = 0x811c9dc5;
  for (const ch of parts.join("|")) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}
/** The same shuffle every time for one lesson and scene, so a resumed lesson looks as the student left it. */
function shuffled(items, seed) {
  const key = (x) => mark(seed, x.id);
  const out = [...items].sort((a, b) => key(a).localeCompare(key(b)));
  return out.length > 1 && out.every((x, i) => x === items[i]) ? [...out.slice(1), out[0]] : out;
}

/** The student copy: what the player, the offline file, the link and the student preview all run. No teacher field. */
export function compile(input) {
  const lesson = cleanLesson(input);
  if (!lesson) return null;
  const { v, id, rev, title, grade, subject, goal, language, world, words, mode, family } = lesson;
  const scenes = lesson.scenes.map((s) => {
    const { teacher, ...open } = s;
    if (s.kind === "remix") open.remix = studentRemix(s.remix);
    if (s.kind === "sort") {
      const tell = s.cards.every((c) => c.bin);
      open.cards = shuffled(s.cards, `${id}|${s.id}`).map((c) => ({ id: c.id, text: c.text }));
      if (tell) open.marks = s.cards.map((c) => mark(id, s.id, c.id, c.bin)).sort();
    }
    if (s.kind === "sequence") {
      open.cards = shuffled(s.cards, `${id}|${s.id}`);
      open.marks = s.cards.map((c, i) => mark(id, s.id, c.id, i)).sort();
    }
    if (s.kind === "groups") {
      delete open.answer;
      if (s.answer) open.marks = [mark(id, s.id, s.answer)];
    }
    return open;
  });
  return { v, id, rev, student: true, title, grade, subject, goal, language, world, words, mode, family, scenes };
}

/** Typed check of a student copy that arrives in a link or a file. Accepts only what compile() could have written. */
export function cleanStudent(raw) {
  if (!isObj(raw) || raw.student !== true) return null;
  const lesson = cleanLesson(raw);
  if (!lesson?.scenes.length) return null;
  const marks = new Map(
    (raw.scenes || []).map((s) => [s?.id, list(s?.marks, 12, (m) => (/^[0-9a-z]{1,8}$/.test(m) ? m : null))]),
  );
  const out = compile(lesson);
  for (const s of out.scenes) {
    const given = raw.scenes.find((x) => x?.id === s.id);
    if (["sort", "sequence"].includes(s.kind)) {
      const order = (given.cards || []).map((c) => c?.id);
      s.cards.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    }
    const m = marks.get(s.id);
    if (m?.length) s.marks = m;
    else delete s.marks;
  }
  return out;
}

/* ---------- what still needs a teacher ---------- */

const filled = (t) => Boolean(t?.en?.trim());
/** Problems that stop a lesson from running, then questions a teacher should settle before students see it. */
export function problems(lesson) {
  const stop = [];
  const ask = [];
  if (!lesson.scenes.length) stop.push({ code: "noScenes" });
  for (const s of lesson.scenes) {
    const at = { scene: s.id };
    if (!filled(s.prompt) && s.kind !== "activity") stop.push({ code: "noPrompt", ...at });
    if (["model", "claim", "groups"].includes(s.kind) && lesson.world.kind !== "ratio") stop.push({ code: "noWorld", ...at });
    if (["sort", "sequence"].includes(s.kind) && s.cards.filter((c) => filled(c.text)).length < 2) stop.push({ code: "fewCards", ...at });
    if (s.kind === "apply" && !s.open && (s.world.kind !== "ratio" || !(parseNumber(s.give) > 0))) stop.push({ code: "noProblem", ...at });
    if (s.kind === "apply" && !s.open && s.world.kind === "ratio" && lesson.world.kind === "ratio" && s.teacher.origin === "template" && same(s.world.base, lesson.world.base)) ask.push({ code: "sameRatio", ...at });
    if (s.kind === "activity" && !s.href) stop.push({ code: "noActivity", ...at });
    if (s.kind === "read" && s.image && !filled(s.alt)) stop.push({ code: "noAlt", ...at });
    if (s.kind === "predict" && s.choices.length < 2) stop.push({ code: "fewChoices", ...at });
    if (s.kind === "sort" && s.cards.some((c) => !c.bin)) ask.push({ code: "unsorted", ...at });
    for (const f of s.teacher.flags) if (!s.teacher.ok) ask.push({ code: f, ...at });
  }
  for (const s of lesson.scenes.filter((x) => x.kind === "remix")) {
    const once = new Set();
    for (const f of flagsOf(s.remix)) {
      const code = `rmx${f.code[0].toUpperCase()}${f.code.slice(1)}`;
      if (!once.has(code) && once.add(code)) (f.sev === "stop" ? stop : ask).push({ code, scene: s.id });
    }
  }
  const links = Object.values(Object.fromEntries(lesson.scenes.map((s) => [s.id, s])));
  if (lesson.mode === "adaptive" && !links.some((s) => Object.keys(s.route).some((k) => k !== "next"))) ask.push({ code: "noBranch" });
  return { stop, ask };
}

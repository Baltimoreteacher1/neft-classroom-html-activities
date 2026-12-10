// English Essentials engine: pure rules shared by the page (src/views/essentials.js) and the tests. No DOM.
//   - progress record (one per device) and its migration-safe reader
//   - seeded tile and choice order, so a reload shows the same screen
//   - answer checks for every item kind
//   - stars: 3 with no misses, 2 with one or two, 1 otherwise (speaking and writing never cost a star)
import { LESSONS, LESSON_BY_ID, TOPICS } from "../content/essentials.js";
import { mulberry32, shuffle } from "../vocab-sets/model.js";

export const STORE_KEY = "accessPracticeLab:v1:essentials";
export const SCORED = new Set([
  "hear",
  "pic",
  "pairs",
  "frame",
  "label",
  "chunks",
  "build",
  "card",
  "dialog",
  "dictate",
]);

const seedOf = (s) =>
  [...String(s)].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);
/** A stable shuffle for one item: same order on every render and reload. */
export const seeded = (list, ...parts) => shuffle(list, mulberry32(seedOf(parts.join("|"))));

/** Shuffled tiles that are never already in the answer order (a solved-looking start teaches nothing). */
export function tileOrder(tiles, key) {
  if (tiles.length < 2) return tiles.map((t, i) => ({ t, i }));
  const indexed = tiles.map((t, i) => ({ t, i }));
  for (let n = 0; n < 8; n++) {
    const out = seeded(indexed, key, n);
    if (out.map((x) => x.t).join(" ") !== tiles.join(" ")) return out;
  }
  return [...indexed.slice(1), indexed[0]];
}

/** The words of a sentence as tiles; the final punctuation stays on the last word. */
export const sentenceTiles = (sentence) => sentence.trim().split(/\s+/);

/** Typed answers: case, spacing, curly quotes and end punctuation do not matter. */
export const norm = (s) =>
  String(s ?? "")
    .replace(/[‘’]/g, "'")
    .replace(/[.!?,]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

/** Is this response right for the item? `value` shape depends on the kind (see the view). */
export function isRight(item, value) {
  switch (item.kind) {
    case "hear":
    case "pic":
    case "frame":
    case "card":
    case "dialog":
      return Number(value) === item.answer;
    case "chunks":
      return Array.isArray(value) && value.join("") === item.tiles.join("");
    case "build":
      return Array.isArray(value) && value.join(" ") === sentenceTiles(item.sentence).join(" ");
    case "dictate":
      return norm(value) === norm(item.answer);
    case "pairs":
    case "label":
      return value === true;
    default:
      return true;
  }
}

export const starsFor = (misses) => (misses <= 0 ? 3 : misses <= 2 ? 2 : 1);

/** Writing checklist: deterministic, kind feedback a newcomer can act on. Never a grade. */
export function writingChecks(text, { min = 3, words = [] } = {}) {
  const clean = String(text || "").trim();
  const sentences = clean
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.split(/\s+/).filter(Boolean).length >= 2);
  const lower = clean.toLowerCase();
  const used = words.filter((w) =>
    new RegExp(`\\b${w.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(lower),
  );
  return {
    count: sentences.length,
    enough: sentences.length >= min,
    capitals: sentences.length > 0 && sentences.every((s) => /^[A-Z0-9"']/.test(s)),
    endMarks: sentences.length > 0 && sentences.every((s) => /[.!?]["']?$/.test(s)),
    used,
    missing: words.filter((w) => !used.includes(w)),
    iCapital: !/\bi\b/.test(clean),
  };
}

// ---- progress -------------------------------------------------------------------------------------------------

const blank = () => ({ v: 1, lessons: {} });

/** The record, repaired: unknown lessons dropped, numbers coerced, never throws. */
export function readRecord(rawText) {
  let data;
  try {
    data = JSON.parse(rawText || "null");
  } catch {
    data = null;
  }
  if (!data || typeof data !== "object" || typeof data.lessons !== "object") return blank();
  const out = blank();
  for (const [id, l] of Object.entries(data.lessons)) {
    const lesson = LESSON_BY_ID[id];
    if (!lesson || !l || typeof l !== "object") continue;
    out.lessons[id] = {
      at: Math.min(Math.max(0, Number(l.at) || 0), lesson.items.length),
      misses: Math.max(0, Number(l.misses) || 0),
      missed: Array.isArray(l.missed)
        ? l.missed.filter((n) => Number.isInteger(n) && n >= 0 && n < lesson.items.length)
        : [],
      done: Boolean(l.done),
      stars: Math.min(3, Math.max(0, Number(l.stars) || 0)),
      best: Math.min(3, Math.max(0, Number(l.best) || Number(l.stars) || 0)),
      doneAt: typeof l.doneAt === "string" ? l.doneAt : "",
    };
  }
  return out;
}

export const lessonState = (rec, id) =>
  rec.lessons[id] || { at: 0, misses: 0, missed: [], done: false, stars: 0, best: 0, doneAt: "" };

/** Record one finished item. `missesHere` is how many wrong tries this item took. Returns a new record. */
export function finishItem(rec, id, index, missesHere = 0) {
  const lesson = LESSON_BY_ID[id];
  const prev = lessonState(rec, id);
  const misses = prev.misses + missesHere;
  const missed = missesHere > 0 && !prev.missed.includes(index) ? [...prev.missed, index] : prev.missed;
  const at = Math.max(prev.at, index + 1);
  const finished = at >= lesson.items.length;
  const stars = finished ? starsFor(misses) : prev.stars;
  const next = {
    at,
    misses,
    missed,
    done: prev.done || finished,
    stars,
    best: Math.max(prev.best, finished ? stars : 0),
    doneAt: finished ? new Date().toISOString() : prev.doneAt,
  };
  return { ...rec, lessons: { ...rec.lessons, [id]: next } };
}

/** Play a lesson again from the start. A finished lesson stays finished and keeps its best stars. */
export function restartLesson(rec, id) {
  const prev = lessonState(rec, id);
  return { ...rec, lessons: { ...rec.lessons, [id]: { ...prev, at: 0, misses: 0, missed: [], stars: 0 } } };
}

export const topicDone = (rec, topic) => topic.lessons.every((l) => lessonState(rec, l.id).done);
export const topicStars = (rec, topic) =>
  topic.lessons.reduce((n, l) => n + lessonState(rec, l.id).best, 0);
export const courseDone = (rec) => TOPICS.every((t) => topicDone(rec, t));
export const totalStars = (rec) => LESSONS.reduce((n, l) => n + lessonState(rec, l.id).best, 0);

/** The lesson to open next: the first one not done (optionally the first that practices `skill`). */
export function nextLesson(rec, skill = "") {
  const pool = skill ? LESSONS.filter((l) => l.skills.includes(skill)) : LESSONS;
  return pool.find((l) => !lessonState(rec, l.id).done) || null;
}

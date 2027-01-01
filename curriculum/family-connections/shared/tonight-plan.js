/* =============================================================================
 * shared/tonight-plan.js — decides what the family hub offers right now.
 * -----------------------------------------------------------------------------
 * The hub used to have an answer only on a lesson night. On a break, review or
 * test day "Start here" fell through to the classroom lesson catalogue, and on
 * a weekend it named the coming Monday "tonight". This module always returns a
 * real lesson a family can open:
 *
 *   lesson    a lesson is on the calendar today (Session 2 on its second night)
 *   lookback  no lesson today: a recent one to look back at, plus two others
 *   ahead     nothing has been taught yet: the first lesson that is coming
 *
 * Pure functions over the week calendar (weekly-sheet/weeks.json) and an
 * injected storage. No DOM, no fetch.
 * ========================================================================== */
import { SESSION_TWO_LESSONS } from "./hub-routes.js";
import { gameUnderWay } from "./try-first.js";

export const LAST_LESSON_KEY = "hw_family_last_v1";
const LESSON_ID = /^\d{1,2}-\d{1,2}(?:-part\d)?$/;
const SESSION_TWO = new Set(SESSION_TWO_LESSONS);
const RECENT = 3;
const RESUME_DAYS = 14;
const DAY_MS = 86400000;

const at = (iso) => new Date(`${iso}T12:00:00Z`).getTime();
const isWeekend = (iso) => [0, 6].includes(new Date(at(iso)).getUTCDay());
export const baseLesson = (id) => String(id || "").replace(/-part\d$/, "");
export const hasSessionTwo = (id) => SESSION_TWO.has(baseLesson(id));

/** The page a family opens. `-part2` is only ever in the address, never on screen. */
export function lessonPage(id, { session = 1, lang = "en" } = {}) {
  const base = baseLesson(id);
  const page = session === 2 && hasSessionTwo(base) ? `${base}-part2` : base;
  return `/lessons/${encodeURIComponent(page)}/homework.html${lang === "es" ? "?lang=es" : ""}`;
}

/** A family link contains only the public lesson, session and display language. */
export function familyLessonLink(id, { session = 1, lang = "en" } = {}) {
  const params = new URLSearchParams({ lesson: baseLesson(id), lang: lang === "es" ? "es" : "en" });
  if (session === 2 && hasSessionTwo(id)) params.set("session", "2");
  return `/curriculum/family-connections/?${params}`;
}

export function sharedLesson(units, params) {
  const id = params.get("lesson");
  if (!id || !/^\d{1,2}-\d{1,2}$/.test(id)) return null;
  const lesson = units.get(Number(id.split("-")[0]))?.find((entry) => entry.id === id);
  if (!lesson) return null;
  return {
    lessonId: id,
    title: lesson.title,
    session: params.get("session") === "2" && hasSessionTwo(id) ? 2 : 1,
  };
}

const allDays = (weeks) =>
  (weeks || [])
    .flatMap((week) => week.days || [])
    .filter((day) => day?.date)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
const isLesson = (day) => day.status === "lesson" && LESSON_ID.test(day.lessonId || "");

/** First night on a lesson is Session 1; a later night on the same lesson is Session 2 when that page exists. */
export function sessionOn(days, date) {
  const index = days.findIndex((day) => day.date === date);
  if (index < 0 || !hasSessionTwo(days[index].lessonId)) return 1;
  return days.slice(0, index).some((day) => isLesson(day) && day.lessonId === days[index].lessonId) ? 2 : 1;
}

const pickOf = (day) => ({ lessonId: baseLesson(day.lessonId), title: day.title || null });

export function planTonight(weeks, today) {
  const days = allDays(weeks);
  const now = days.find((day) => day.date === today);
  if (now && isLesson(now))
    return { kind: "lesson", date: today, ...pickOf(now), session: sessionOn(days, today), note: null, others: [] };

  const recent = [];
  let last = null;
  for (const day of days.filter((item) => item.date < today && isLesson(item)).reverse()) {
    last ||= day.date;
    if (!recent.some((item) => item.lessonId === baseLesson(day.lessonId))) recent.push(pickOf(day));
    if (recent.length === RECENT) break;
  }
  const note = now?.note?.en ? now.note : null;
  const reason = isWeekend(today) ? "weekend" : now?.status || "no-class";
  if (recent.length) {
    // A new one each night, newest first, so a two-week break is not the same page fourteen times.
    const turn = Math.max(0, Math.round((at(today) - at(last)) / DAY_MS) - 1) % recent.length;
    return {
      kind: "lookback",
      date: today,
      reason,
      note,
      ...recent[turn],
      session: 1,
      others: recent.filter((_, index) => index !== turn),
    };
  }
  const next = days.find((day) => day.date > today && isLesson(day));
  return next ? { kind: "ahead", date: today, reason, note, ...pickOf(next), session: 1, others: [] } : null;
}

/** Every lesson on this year's calendar, once each, grouped by unit in course order. */
export function lessonCatalog(weeks) {
  const seen = new Map();
  for (const day of allDays(weeks)) {
    const id = baseLesson(day.lessonId);
    if (isLesson(day) && !seen.has(id) && day.title?.en) seen.set(id, { id, unit: Number(id.split("-")[0]), title: day.title });
  }
  const order = (id) => Number(id.split("-")[1]);
  const units = new Map();
  for (const lesson of [...seen.values()].sort((a, b) => a.unit - b.unit || order(a.id) - order(b.id))) {
    if (!units.has(lesson.unit)) units.set(lesson.unit, []);
    units.get(lesson.unit).push(lesson);
  }
  return units;
}

const plain = (text) =>
  String(text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** "4-3", "4.3", "lesson 4 3" or any word of the title, in either language and without accents. */
export function searchLessons(units, query) {
  const text = plain(query).trim();
  if (!text) return [];
  const all = [...units.values()].flat();
  const number = text.match(/^(?:lesson|leccion|l)?\s*(\d{1,2})\s*[-.\s]\s*(\d{1,2})$/);
  if (number) return all.filter((lesson) => lesson.id === `${Number(number[1])}-${Number(number[2])}`);
  const unit = text.match(/^(?:unit|unidad)?\s*(\d{1,2})[-.]?$/);
  if (unit) return all.filter((lesson) => lesson.unit === Number(unit[1]));
  const words = text.split(/\s+/);
  return all.filter((lesson) => {
    const hay = plain(`${lesson.title.en} ${lesson.title.es || ""}`);
    return words.every((word) => hay.includes(word));
  });
}

/** One saved record. One that cannot be read counts as empty and never hides the others. */
const saved = (storage, key) => {
  try {
    return JSON.parse(storage.getItem(key) || "{}") || {};
  } catch {
    return {};
  }
};

/** What this device has seen on a lesson page: problems solved, a game begun, and whether tonight's practice is done
 *  (the problem goal was reached or Tonight's Game was finished). */
export function lessonProgress(id, storage) {
  try {
    const solved = Object.keys(saved(storage, `hw_exp_${id}_solved`)).length;
    const game = saved(storage, `fs_game_${id}`);
    return {
      solved,
      playing: game.done !== true && gameUnderWay(game),
      done: storage.getItem(`hw_exp_${id}_goal_met`) === "1" || game.done === true,
    };
  } catch {
    return { solved: 0, playing: false, done: false };
  }
}

/** Remember which lesson page a family last worked on: its id and the time, on this device only. */
export function rememberLesson(id, storage, now = Date.now()) {
  if (!LESSON_ID.test(id || "")) return;
  try {
    storage.setItem(LAST_LESSON_KEY, JSON.stringify({ id, at: now }));
  } catch {
    /* storage is optional */
  }
}

/** A lesson started here recently and not finished, or null. */
export function unfinishedLesson(storage, now = Date.now()) {
  try {
    const last = JSON.parse(storage.getItem(LAST_LESSON_KEY) || "null");
    if (!last || !LESSON_ID.test(last.id || "") || !(now - last.at < RESUME_DAYS * DAY_MS) || last.at > now + DAY_MS) return null;
    const { solved, playing, done } = lessonProgress(last.id, storage);
    return (solved > 0 || playing) && !done ? { id: last.id, solved, ...(playing && { playing }) } : null;
  } catch {
    return null;
  }
}

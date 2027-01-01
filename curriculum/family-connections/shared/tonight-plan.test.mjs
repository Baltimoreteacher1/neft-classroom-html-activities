import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { UNIT_NAMES } from "./lesson-finder.js";
import { refresherCards } from "./refresher.js";
import {
  familyLessonLink,
  hasSessionTwo,
  LAST_LESSON_KEY,
  lessonCatalog,
  lessonPage,
  planTonight,
  rememberLesson,
  searchLessons,
  sharedLesson,
  unfinishedLesson,
} from "./tonight-plan.js";

const root = new URL("../../../", import.meta.url);
const json = (path) => JSON.parse(readFileSync(new URL(path, root), "utf8"));
const { weeks } = json("curriculum/family-connections/weekly-sheet/weeks.json");
const units = lessonCatalog(weeks);
const page = (href) => existsSync(new URL(href.replace(/^\//, "").split("?")[0], root));
const store = (seed = {}) => {
  const map = new Map(Object.entries(seed));
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)) };
};

test("every day of the school year, weekends and breaks included, opens a real lesson page in both languages", () => {
  const day = new Date(`${weeks[0].start}T12:00:00Z`);
  const end = new Date(`${weeks.at(-1).days.at(-1).date}T12:00:00Z`);
  const kinds = {};
  for (; day <= end; day.setUTCDate(day.getUTCDate() + 1)) {
    const date = day.toISOString().slice(0, 10);
    const plan = planTonight(weeks, date);
    assert.ok(plan?.title?.en && plan.title.es, `${date} has a title in both languages`);
    assert.equal(plan.date, date, "the card is about today, never another day");
    for (const lang of ["en", "es"]) assert.ok(page(lessonPage(plan.lessonId, { session: plan.session, lang })), `${date} ${plan.lessonId}`);
    for (const other of plan.others) assert.ok(page(lessonPage(other.lessonId)) && other.lessonId !== plan.lessonId);
    kinds[plan.kind] = (kinds[plan.kind] || 0) + 1;
  }
  assert.ok(kinds.lesson > 90 && kinds.lookback > 90, JSON.stringify(kinds));
});

test("winter break looks back at recent lessons and changes from night to night", () => {
  const picks = ["2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26"].map((date) => planTonight(weeks, date));
  assert.ok(picks.every((p) => p.kind === "lookback" && p.others.length === 2));
  assert.equal(picks[0].lessonId, "7-5", "the newest lesson comes first");
  assert.equal(new Set(picks.slice(0, 3).map((p) => p.lessonId)).size, 3);
  assert.equal(picks[3].reason, "weekend");
});

test("the second night on a lesson is Session 2", () => {
  assert.equal(planTonight(weeks, "2026-12-21").session, 1);
  const second = planTonight(weeks, "2026-12-22");
  assert.deepEqual([second.lessonId, second.session], ["7-5", 2]);
  assert.equal(lessonPage("7-5", { session: 2 }), "/lessons/7-5-part2/homework.html");
  assert.equal(hasSessionTwo("10-2"), false);
  assert.equal(lessonPage("10-2", { session: 2 }), "/lessons/10-2/homework.html");
});

test("before the first day it looks ahead; an empty calendar offers nothing rather than a wrong page", () => {
  assert.equal(planTonight(weeks, "2026-08-01").kind, "ahead");
  assert.equal(planTonight([], "2026-12-21"), null);
});

test("the finder understands numbers, units and words in both languages, without accents", () => {
  const ids = (q) => searchLessons(units, q).map((l) => l.id);
  for (const q of ["4-3", "4.3", "lesson 4 3", "Lección 4-3", " 4–3 ".replace("–", "-")]) assert.deepEqual(ids(q), ["4-3"], q);
  assert.deepEqual(ids("unit 4"), units.get(4).map((l) => l.id));
  assert.deepEqual(ids("unidad 4"), ids("4"));
  assert.ok(ids("porcentaje").includes("4-3") && ids("percent").includes("4-3"));
  assert.deepEqual(ids("LÓGICA zzz"), []);
  assert.deepEqual(ids(""), []);
  for (const lesson of [...units.values()].flat()) assert.ok(page(lessonPage(lesson.id)), lesson.id);
});

test("unit names are the course's own", () => {
  const landing = json("data/family-landing-units.json").units;
  const toc = JSON.stringify(json("data/reveal-toc-2025.json"));
  for (const [number, name] of Object.entries(UNIT_NAMES)) {
    assert.equal(name.es, landing[number].nameEs);
    assert.ok(toc.includes(JSON.stringify(name.en)), name.en);
  }
  assert.deepEqual([...units.keys()].map(String), Object.keys(UNIT_NAMES));
});

test("a lesson started here is offered again until its goal is met, for two weeks", () => {
  const now = Date.UTC(2026, 11, 21);
  const s = store({ "hw_exp_4-3_solved": '{"p1":1,"p2":1}' });
  assert.equal(unfinishedLesson(s, now), null, "nothing remembered yet");
  rememberLesson("4-3", s, now);
  assert.deepEqual(unfinishedLesson(s, now + 1000), { id: "4-3", solved: 2 });
  assert.equal(unfinishedLesson(s, now + 15 * 86400000), null);
  s.setItem("hw_exp_4-3_goal_met", "1");
  assert.equal(unfinishedLesson(s, now), null);
  rememberLesson("../x", s, now);
  assert.equal(JSON.parse(s.getItem(LAST_LESSON_KEY)).id, "4-3");
  for (const bad of ["{", "null", '{"id":"4-3"}', '{"id":"<b>","at":1}']) assert.equal(unfinishedLesson(store({ [LAST_LESSON_KEY]: bad }), now), null);
  assert.equal(unfinishedLesson({ getItem() { throw new Error("blocked"); } }, now), null);
});

test("every lesson's notes make a complete refresher in English and Spanish", () => {
  for (const file of readdirSync(new URL("data/family-homework-notes/", root)).filter((f) => f.endsWith(".json"))) {
    const cards = refresherCards(json(`data/family-homework-notes/${file}`));
    assert.ok(cards.length >= 4, file);
    assert.deepEqual([cards[0].kind, cards.at(-1).kind], ["idea", "ask"], file);
    for (const line of cards.flatMap((card) => card.lines)) assert.ok(line.en.trim() && line.es.trim() && !/[<>]\w|\$\$|\*\*/.test(line.en + line.es), file);
  }
  assert.deepEqual(refresherCards({ learningTonight: { en: "x" } }), [], "English-only notes are not shown half translated");
});

test("a shared lesson link carries the public session and language only", () => {
  const href = familyLessonLink("4-3", { session: 2, lang: "es" });
  const params = new URL(href, "https://eduwonderlab.com").searchParams;
  assert.deepEqual(Object.fromEntries(params), { lesson: "4-3", lang: "es", session: "2" });
  const choice = sharedLesson(units, params);
  assert.deepEqual([choice.lessonId, choice.session], ["4-3", 2]);
  assert.equal(lessonPage(choice.lessonId, { session: choice.session, lang: params.get("lang") }), "/lessons/4-3-part2/homework.html?lang=es");
  assert.equal(sharedLesson(units, new URLSearchParams("lesson=10-2&session=2")).session, 1);
  assert.equal(sharedLesson(units, new URLSearchParams("lesson=99-99")), null);
  assert.equal(sharedLesson(units, new URLSearchParams("lesson=4-3-part2")), null);
});

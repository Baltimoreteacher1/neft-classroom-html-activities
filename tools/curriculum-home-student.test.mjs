// The student hub's quick actions link to three pages per lesson. Every lesson in
// the pacing plan must have all three, or a "Get ready" tap would 404.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { routePfa } from "../functions/_lib/pfa/render.js";
import { gameForLesson, launchHref } from "../math/games/universe/registry.js";
import { learningLabFor } from "../scripts/lib/learning-lab-card.mjs";
import { REPO_ROOT } from "./lib/curriculum-source.mjs";

const window = {};
new Function("window", readFileSync(`${REPO_ROOT}/assets/pacing-days.generated.js`, "utf8"))(
  window,
);
const plan = window.__NT_PACING_CALENDAR;
const bases = new Set(plan.days.filter((d) => d[3]).map((d) => d[3].replace(/-catchup$/, "")));
assert.ok(bases.size > 50, "pacing plan lists lessons");

// The hub loads both calendars; neither may overwrite the other, or readers of the dated rows get the
// object-shaped plan instead.
const both = {};
for (const file of ["assets/pacing-unit-dates.generated.js", "assets/pacing-days.generated.js"])
  new Function("window", readFileSync(`${REPO_ROOT}/${file}`, "utf8"))(both);
assert.ok(Array.isArray(both.__NT_PACING_DAYS), "the dated rows survive the hub's calendar");

const pages = ["readiness/index.html", "worksheet.html", "student-help/index.html"];
for (const base of bases)
  for (const page of pages)
    assert.ok(existsSync(`${REPO_ROOT}/lessons/${base}/${page}`), `lessons/${base}/${page} exists`);

const source = readFileSync(`${REPO_ROOT}/assets/curriculum-home.js`, "utf8");
for (const route of ["/readiness/", "/worksheet.html", "/student-help/"])
  assert.ok(source.includes(route), `curriculum-home.js links ${route}`);
assert.ok(source.includes("/^\\/(?!\\/)/"), "resume card only links same-site paths");
// Lesson finder: markup ships hidden (no script = no dead search box) and every
// lesson in the plan has a bilingual title for it to match.
const hub = readFileSync(`${REPO_ROOT}/curriculum/index.html`, "utf8");
assert.match(hub, /<div class="hub-find" data-hub-find hidden>/, "finder ships hidden");
assert.match(
  hub,
  /<label class="hub-find__label" for="hub-find-input"/,
  "finder input is labelled",
);
for (const base of bases) {
  const [title, titleEs] = plan.lessons[base] || [];
  assert.ok(title && titleEs, `lesson ${base} has English and Spanish titles for the finder`);
}
// Vocabulary search reads the launch manifest: every lesson needs a vocabulary array.
const manifest = JSON.parse(
  readFileSync(`${REPO_ROOT}/data/curriculum-launch-manifest.json`, "utf8"),
);
for (const base of bases) {
  const entry = manifest.lessons.find((l) => l.id === base);
  assert.ok(
    entry && Array.isArray(entry.vocabulary),
    `lesson ${base} has vocabulary for the finder`,
  );
}
// Teacher home → Teach today links seven pages per lesson; every lesson in the
// plan must have them, and the panel must stay out of the student and family views.
const teachPages = [
  "index.html",
  "slides.html",
  "teacher-notes/index.html",
  "worksheet.html",
  "homework.html",
  "family/index.html",
];
for (const base of bases) {
  for (const page of teachPages)
    assert.ok(existsSync(`${REPO_ROOT}/lessons/${base}/${page}`), `lessons/${base}/${page} exists`);
  assert.ok(
    existsSync(`${REPO_ROOT}/lessons/${base}-group1/index.html`),
    `lessons/${base}-group1 exists`,
  );
}
for (const route of [
  "/slides.html",
  "/teacher-notes/",
  "-group1/",
  "/homework.html",
  "student-launch/?lesson=",
])
  assert.ok(source.includes(route), `curriculum-home.js links ${route}`);
assert.match(
  hub,
  /<section id="hub-home-organize" class="hub-home-organize hub-teacher-only"/,
  "Teacher home is teacher-only",
);
const teachBlock = hub.slice(
  hub.indexOf("<div data-hub-teach>"),
  hub.indexOf("</details>", hub.indexOf("<div data-hub-teach>")),
);
assert.ok(teachBlock.length > 20, "Teach today fallback markup present");
assert.doesNotMatch(teachBlock, /\/lessons\/\d/, "Teach today names no hard-coded lesson");

// The first lesson card also carries Homework, Play and Lab. The real script runs
// against every day of the plan, and each expected link comes from the file that
// owns it (the lesson folders, the game registry, the lab list), never from the
// generated pacing file.
const baseOf = (day) => day[3].replace(/-catchup$/, "");
function fileFor(href) {
  const path = href.split(/[?#]/)[0];
  return `${REPO_ROOT}${path}${path.endsWith("/") ? "index.html" : ""}`;
}
const calendar = readFileSync(`${REPO_ROOT}/assets/pacing-days.generated.js`, "utf8");
function hubCards(iso) {
  const { window: page } = new JSDOM(
    '<!doctype html><body class="curriculum-home"><section id="hub-now"><div data-hub-now></div></section></body>',
    { runScripts: "outside-only", url: "https://example.test/curriculum/" },
  );
  page.eval(`Date = class extends Date {
    constructor(...args) { super(...(args.length ? args : ["${iso}T12:00:00"])); }
    static now() { return new Date().getTime(); }
  };`);
  page.eval(calendar);
  page.eval(source);
  const cards = [...page.document.querySelectorAll("[data-hub-now] .hub-now__card")].map((card) =>
    [...card.querySelectorAll(".hub-now__actions a")].map((a) => ({
      href: a.getAttribute("href"),
      text: a.textContent,
    })),
  );
  page.close();
  return cards.filter((links) => links.length);
}
const STEPS = 3; // Get ready, Practice, Get help
function expected(day) {
  const base = baseOf(day);
  const part2 = day[4] === 2 && existsSync(`${REPO_ROOT}/lessons/${base}-part2/homework.html`);
  const game = gameForLesson(base);
  const lab = learningLabFor(base);
  return [
    {
      href: `/lessons/${part2 ? `${base}-part2` : base}/homework.html`,
      text: "Homework · Tarea",
    },
    ...(game ? [{ href: launchHref(game, base), text: `Play: ${game.title.en} · Jugar` }] : []),
    ...(lab ? [{ href: lab.href, text: "Lab · Laboratorio" }] : []),
  ];
}
function checkCard(links, day, when) {
  const base = baseOf(day);
  assert.deepEqual(links.slice(STEPS), expected(day), `${when}: links for lesson ${base}`);
  for (const { href } of links) assert.ok(existsSync(fileFor(href)), `${when}: ${href} exists`);
}
const rendered = new Set();
const seen = { part2: 0, day2NoPart2: 0, noGame: 0, catchUp: 0, onNext: 0 };
// Every pacing date, plus the day before the first one (no class, so Next leads).
for (const iso of ["2026-08-23", ...plan.days.map((d) => d[0])]) {
  const lessonCards = [
    plan.days.find((d) => d[0] === iso),
    plan.days.find((d) => d[0] > iso),
  ].filter((d) => d?.[3]);
  const cards = hubCards(iso);
  assert.equal(cards.length, lessonCards.length, `${iso}: one action row per lesson card`);
  if (!lessonCards.length) continue;
  const [first] = lessonCards;
  checkCard(cards[0], first, iso);
  if (cards[1]) assert.equal(cards[1].length, STEPS, `${iso}: only the first lesson card has more`);
  rendered.add(baseOf(first));
  const homework = cards[0][STEPS].href;
  if (homework.includes("-part2/")) seen.part2++;
  else if (first[4] === 2) seen.day2NoPart2++;
  if (!gameForLesson(baseOf(first))) seen.noGame++;
  if (first[3].endsWith("-catchup")) seen.catchUp++;
  if (first[0] !== iso) seen.onNext++;
}
assert.deepEqual([...rendered].sort(), [...bases].sort(), "every pacing lesson was rendered");
for (const [name, count] of Object.entries(seen)) assert.ok(count > 0, `plan covers ${name}`);

// Words: hub workbook links name the sheets, and no link into the practice hub
// offers students an answer key.
assert.doesNotMatch(hub, />\s*Practice workbooks\s*</, "hub workbook links say Practice sheets");
// The navigator adds its own workbook link to the hub at runtime.
const navigator = readFileSync(`${REPO_ROOT}/assets/curriculum-navigator.js`, "utf8");
assert.doesNotMatch(
  navigator,
  /"Practice workbooks"/,
  "the injected hub link says Practice sheets",
);
const unitsPage = readFileSync(`${REPO_ROOT}/curriculum/units/index.html`, "utf8");
for (const [name, html] of [
  ["hub", hub],
  ["units", unitsPage],
]) {
  const line = html.split("\n").find((l) => l.includes('<a href="/practice-hub/">'));
  assert.ok(line, `${name} still links the practice hub`);
  assert.doesNotMatch(line, /answer key|clave/i, `${name} practice hub link names no answer key`);
}
const badges = routePfa("/practice-hub/").body.match(
  /<span class="teacher-only">.*?<\/span><\/span>/g,
);
assert.ok(badges?.length > 50, "practice hub rows carry a badge");
for (const badge of badges)
  assert.match(badge, /Teacher sign-in/, "badge asks for teacher sign-in");
console.log(
  `curriculum-home-student: ${bases.size} lessons x ${pages.length} pages ok; extra links on ${rendered.size} lessons`,
);

#!/usr/bin/env node
// validate:lesson-game-buttons — a student on a lesson can see that lesson's game
// and it opens on that lesson's own level, in English and Spanish.
//
//  1. HUB: on /curriculum/units/, every one of the 84 lessons is selected. A
//     lesson in math/games/universe/registry.js shows a visible game button with
//     the registry's launch URL; every other lesson shows none.
//  2. LEVEL: every button is opened. The game's own level list (not the
//     registry) must say the opening level belongs to that lesson, and the page
//     must be in the hub's language.
//  3. ARCADE: /curriculum/arcade/ links every game and lesson level, before the
//     unit list, and every screenshot loads.
//  4. SELF-TEST: the same check runs with one lesson mapped to the wrong game
//     and must fail, so a pass means something.
//
// Usage: node tools/validate-lesson-game-buttons.mjs [--root=dist]
// A missing browser is a SKIP (exit 3 locally, 1 in CI).
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { GAMES, launchHref } from "../math/games/universe/registry.js";
import { launchBrowser, startStaticServer } from "./lib/lesson-gate-kit.mjs";
import { exitSkipped } from "./lib/skip-exit.mjs";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const serveRoot = resolve(ROOT, process.argv.find((a) => a.startsWith("--root="))?.slice(7) || ".");
const LANGS = ["en", "es"];
const WORKERS = 6;

const browser = await launchBrowser();
if (!browser) exitSkipped("no Chromium available", "Set PW_CHROMIUM_PATH to a system Chromium");
const server = await startStaticServer(serveRoot);

/** Select every lesson on the hub; return { lessonId: href | null } for visible buttons. */
async function hubButtons(lang, registrySource, only = "") {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await context.addInitScript((l) => localStorage.setItem("edu_lang", l), lang);
  const page = await context.newPage();
  if (registrySource)
    await page.route("**/math/games/universe/registry.js", (r) =>
      r.fulfill({ contentType: "text/javascript", body: registrySource }),
    );
  await page.goto(`${server.base}/curriculum/units/`, { waitUntil: "load" });
  // Some lesson has a button once the registry has arrived.
  await page
    .waitForSelector(".units-play-game", { state: "attached", timeout: 20000 })
    .catch(() => {});
  const found = await page.evaluate(async (only) => {
    const out = {};
    const units = window.CurriculumHub.unitsData;
    const picker = document.getElementById("units-browser-select");
    for (const unit of units) {
      picker.value = String(unit.unitIndex);
      picker.dispatchEvent(new Event("change", { bubbles: true }));
      const card = document.getElementById(`unit-${unit.unitIndex}`);
      for (const [i, lesson] of unit.lessons.entries()) {
        if (!/^\d+-\d+$/.test(lesson.lessonId || "")) continue;
        if (only && lesson.lessonId !== only) continue;
        const select = card.querySelector(".lesson-select");
        select.value = String(i);
        select.dispatchEvent(new Event("change", { bubbles: true }));
        await new Promise((r) => setTimeout(r, 0));
        const links = [...card.querySelectorAll(".units-lesson-actions .units-play-game")];
        const seen = links.filter(
          (a) => a.checkVisibility() && a.getBoundingClientRect().height >= 44,
        );
        out[lesson.lessonId] =
          seen.length === 1 ? seen[0].getAttribute("href") : links.length ? "hidden" : null;
      }
    }
    return out;
  }, only);
  await context.close();
  return found;
}

/** Open each link and ask the game itself which lesson its opening level teaches. */
async function openLevels(jobs) {
  const failures = [];
  const queue = [...jobs];
  const worker = async () => {
    const context = await browser.newContext();
    const page = await context.newPage();
    for (let job = queue.shift(); job; job = queue.shift()) {
      const { href, lesson, lang } = job;
      const res = await page.goto(server.base + href, { waitUntil: "domcontentloaded" });
      const at = res?.ok()
        ? await page
            .waitForFunction(
              () => {
                // Lesson 6-5 opens Factory Run, a stand-alone game built for that one lesson.
                const run = window.__factoryRun && document.title.match(/Lesson (\d+-\d+)/);
                if (run) return { lessons: [run[1]], lang: document.documentElement.lang };
                const g = window.__universe;
                const level = g?.def?.levels?.[g.levelIndex];
                return (
                  level &&
                  g.mode && {
                    lessons: [level.lesson, ...(level.lessons || [])],
                    lang: document.documentElement.lang,
                  }
                );
              },
              null,
              { timeout: 20000 },
            )
            .then((h) => h.jsonValue())
            .catch(() => null)
        : null;
      if (!at) failures.push(`${lang} ${lesson}: ${href} did not open a game`);
      else {
        if (!at.lessons.includes(lesson))
          failures.push(`${lang} ${lesson}: ${href} opens the level for ${at.lessons[0]}`);
        if (at.lang !== lang) failures.push(`${lang} ${lesson}: ${href} opens in "${at.lang}"`);
      }
    }
    await context.close();
  };
  await Promise.all(Array.from({ length: Math.min(WORKERS, jobs.length) }, worker));
  return failures;
}

// Self-test, run beside the real check: give one lesson to the wrong game; the
// level check must notice.
const wrongLesson = GAMES[0].lessons[0];
async function selfTest() {
  const source = readFileSync(join(ROOT, "math/games/universe/registry.js"), "utf8");
  const wrong = source
    .replace(`"${wrongLesson}", `, "")
    .replace(`"${GAMES[1].lessons[0]}"`, `"${wrongLesson}", "${GAMES[1].lessons[0]}"`);
  const href = (await hubButtons("en", wrong, wrongLesson))[wrongLesson];
  return wrong !== source && href && !href.startsWith(GAMES[0].href)
    ? openLevels([{ href, lesson: wrongLesson, lang: "en" }])
    : [];
}

const failures = [];
const caughtSoon = selfTest();
const expected = new Map(GAMES.flatMap((g) => g.lessons.map((l) => [l, launchHref(g, l)])));
const jobs = [];
await Promise.all(
  LANGS.map(async (lang) => {
    const found = await hubButtons(lang);
    if (Object.keys(found).length !== 84)
      failures.push(`${lang}: the hub offered ${Object.keys(found).length} lessons, not 84`);
    for (const [lesson, href] of Object.entries(found)) {
      const want = expected.has(lesson)
        ? expected.get(lesson) + (lang === "es" ? "&lang=es" : "")
        : null;
      if (href !== want) failures.push(`${lang} ${lesson}: button is ${href}, expected ${want}`);
      if (href && href !== "hidden") jobs.push({ href, lesson, lang });
    }
    for (const lesson of expected.keys())
      if (!(lesson in found)) failures.push(`${lang} ${lesson}: in the registry, not on the hub`);
  }),
);
failures.push(...(await openLevels(jobs)));

const arcade = await browser.newPage({ viewport: { width: 390, height: 844 } });
await arcade.goto(`${server.base}/curriculum/arcade/`, { waitUntil: "load" });
const shown = await arcade.evaluate(async () => {
  const imgs = [...document.querySelectorAll("#lesson-games img")];
  await Promise.all(imgs.map((i) => ((i.loading = "eager"), i.decode().catch(() => {}))));
  return {
    hrefs: [...document.querySelectorAll("#lesson-games a")].map((a) => a.getAttribute("href")),
    broken: imgs.filter((i) => !i.naturalWidth).map((i) => i.getAttribute("src")),
    overflow: document.documentElement.scrollWidth - innerWidth,
  };
});
for (const g of GAMES)
  for (const href of [g.href, ...g.lessons.map((l) => launchHref(g, l))])
    if (!shown.hrefs.includes(href)) failures.push(`arcade: no link to ${href}`);
for (const src of shown.broken) failures.push(`arcade: screenshot ${src} does not load`);
if (shown.overflow > 1) failures.push(`arcade: ${shown.overflow}px sideways scroll at 390px`);

const caught = await caughtSoon;
if (!caught.length)
  failures.push(`SELF-TEST: lesson ${wrongLesson} mapped to the wrong game was not detected`);

await browser.close();
server.close?.();
if (failures.length) {
  console.error(`FAIL validate:lesson-game-buttons (${failures.length})`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(
  `PASS validate:lesson-game-buttons — ${expected.size} lessons open their own level in ${LANGS.length} languages, ${84 - expected.size} show no button; arcade links all present; self-test caught: ${caught[0]}`,
);
process.exit(0);

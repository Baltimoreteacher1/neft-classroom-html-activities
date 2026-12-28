#!/usr/bin/env node
// Gate: no page may show a stringified value ("[object Object]", "undefined", "NaN") where text belongs.
//
// Why it exists: the curriculum manifest titles became {en, es} objects and five pages kept concatenating them,
// so every option in the arcade lesson menu read "3-1 — [object Object]" on the live site (2026-12-22).
// Static tests could not see it. This loads each page, walks every <select>, and reads what a person would read.
//
// Usage: node tools/verify-rendered-text.mjs [path ...]      (no paths = the pages listed in PAGES)
// Exit: 0 pass, 1 fail, 3 skipped (no browser). Nothing leaves the machine: /api is stubbed, writes are aborted.
import { readFileSync } from "node:fs";
import { serveAccess } from "./lib/access-serve.mjs";
import { skipExit } from "./lib/skip-exit.mjs";

// press: controls to press first, so text that only exists after a tap is read too.
// act: steps a click list cannot express (open a closed list, a keyboard shortcut, a dialog).
// titles: the fewest distinct lesson titles that must appear. A page whose list never loaded shows no bad
// text either, so a clean read counts only when the titles are really on screen.
const picker = ["#pa-open-topics, #pa-phone-topics"];
const PAGES = {
  "/curriculum/arcade/": { titles: 80 },
  "/math/games/practice-arcade/": { press: picker, titles: 8 },
  // This game reads the saved language setting, not the query string.
  "/math/games/practice-arcade/?lang=es": { press: picker, titles: 8, lang: "es" },
  "/math/games/practice-arcade/map.html": { titles: 80 },
  "/today/": {
    titles: 80,
    act: async (page) => page.evaluate(() => (document.getElementById("all-lessons").open = true)),
  },
  "/teacher-tools/sub-plans/": { press: ["#btnSample"], titles: 80 },
  "/teacher-tools/standards-shift-studio/": { press: ["[role=tab]"], titles: 80 },
  // The picker button only shows in edit mode; calling it directly opens the same dialog.
  "/math/student-board/": {
    titles: 80,
    act: async (page, settle, read) => {
      await page.evaluate(() => document.getElementById("setLessonBtn").click());
      await page.locator(".lesson-row").first().waitFor({ timeout: 8000 });
      await read();
      await page.evaluate(() => document.querySelector('.lesson-row[data-lid="3-1"]').click());
      await settle();
    },
  },
  // A board saved while the titles were objects: the lesson number shows, the stored names stay as they are.
  "/math/student-board/?saved": {
    stubs: { "/api/board/get": { ok: true, updatedAt: 9999999999999, state: savedBoard() } },
    storage: {
      "nt-board-mycodes": JSON.stringify({ "main::lesson 3-1 — [object object]": "SAMPLE1" }),
    },
    expect: ["Today: 3-1", "Lesson 3-1"],
    act: async (page, settle, read) => {
      await page.evaluate(() => document.getElementById("myWorkBtn").click());
      await page.locator(".cw-name").first().waitFor({ timeout: 8000 });
      await settle();
      await read();
    },
  },
  // Titles are counted only inside the search results, so text elsewhere on the hub cannot stand in for them.
  "/curriculum/": {
    titles: 3,
    within: ".cpu-result",
    act: async (page, settle) => {
      await page.keyboard.press("Control+k");
      await page.locator(".cpu-palette-input").fill("ratio", { timeout: 8000 });
      await settle();
    },
  },
};

const MANIFEST = JSON.parse(
  readFileSync(new URL("../data/curriculum-manifest.json", import.meta.url), "utf8"),
);

// "undefined slope" is real mathematics; it is the only allowed use of the word.
const BAD = /\[object [A-Za-z]+\]|\bundefined\b(?!\s+(slope|term|value))|\bNaN\b/;

/** The board's own starter state, holding the text an old page saved into it. */
function savedBoard() {
  const html = readFileSync(new URL("../math/student-board/index.html", import.meta.url), "utf8");
  const start = html.indexOf("function seed()");
  let end = html.indexOf("{", start);
  for (let depth = 0; end < html.length; end += 1) {
    if (html[end] === "{") depth += 1;
    if (html[end] === "}" && --depth === 0) break;
  }
  const state = new Function(`${html.slice(start, end + 1)}; return seed();`)();
  const name = "Lesson 3-1 — [object Object]";
  state.currentLesson = { id: "3-1", title: "[object Object]", path: "/lessons/3-1/" };
  state.assignments = { items: [{ name, link: "/lessons/3-1/", due: "", fromLesson: "3-1" }] };
  return state;
}

const STUBS = {
  "/api/roster/get": { ok: true, section: "601", students: [{ name: "Sample Student" }] },
  // A plan saved by the old page stored the stringified object; the page must not repeat it.
  "/api/settings/today": { ok: true, plan: { "*": { lessonId: "3-1", title: "[object Object]" } } },
  "/api/progress/mine": { ok: true, resume: null, recent: [], done: [] },
};

async function launch() {
  try {
    const { chromium } = await import("@playwright/test");
    return await chromium.launch();
  } catch (error) {
    console.error(`rendered-text: no browser (${error.message.split("\n")[0]})`);
    return null;
  }
}

/** Read what a person would read on the page now, and remember every line of it. */
async function readText(page, seen) {
  const text = await page.evaluate(() => {
    const options = [...document.querySelectorAll("option, optgroup")].map(
      (el) => el.label || el.textContent,
    );
    return [document.title, document.body.innerText, ...options].join("\n");
  });
  for (const line of text.split("\n")) seen.add(line.trim());
}

function titlesShown(seen, lang) {
  const all = [...seen].join("\n");
  const titles = new Set(MANIFEST.lessons.map((lesson) => lesson.title[lang] || lesson.title.en));
  return [...titles].filter((title) => all.includes(title)).length;
}

/** Wait until the page has had no request in flight for 500ms, so late-loading lists are on screen. */
function watchRequests(page) {
  let inFlight = 0;
  page.on("request", () => (inFlight += 1));
  page.on("requestfinished", () => (inFlight -= 1));
  page.on("requestfailed", () => (inFlight -= 1));
  return async function settle() {
    let quiet = 0;
    for (let waited = 0; waited < 8000 && quiet < 5; waited += 100) {
      await page.waitForTimeout(100);
      quiet = inFlight > 0 ? 0 : quiet + 1;
    }
  };
}

/** Press each listed control, reading the page after each press. A control that never becomes visible is
 *  a failure: text that never rendered was not checked. The press is dispatched, not clicked, so an
 *  entrance animation cannot make the run flaky; this gate reads text, it does not judge reachability. */
async function pressControls(page, settle, selectors, found, seen) {
  for (const selector of selectors) {
    const visible = page.locator(selector).locator("visible=true");
    await visible
      .first()
      .waitFor({ timeout: 5000 })
      .catch(() => {});
    const controls = await visible.all();
    if (!controls.length) found.add(`could not press ${selector}`);
    for (const control of controls) {
      await control.dispatchEvent("click");
      await settle();
      await readText(page, seen);
    }
  }
}

/** Choose every option of every visible select, reading the page after each choice. */
async function walkSelects(page, seen) {
  const selects = await page.locator("select:visible").all();
  for (const select of selects) {
    const values = await select.locator("option").evaluateAll((all) => all.map((o) => o.value));
    for (const value of values) {
      try {
        await select.selectOption(value, { timeout: 1000 });
      } catch {
        continue; // the list was rebuilt by an earlier choice
      }
      await page.waitForTimeout(30);
      await readText(page, seen);
    }
  }
}

async function checkPage(browser, origin, path, options) {
  const { press = [], titles = 0, lang = "en", act, within, expect = [] } = options;
  const context = await browser.newContext({ serviceWorkers: "block" });
  await context.addInitScript((saved) => {
    localStorage.setItem("nt-lang", saved);
    localStorage.setItem("nt-class-code", "SAMPLE1");
    localStorage.setItem(
      "nt-today-student",
      JSON.stringify({ id: "sample", name: "Sample Student", section: "601" }),
    );
    localStorage.setItem("nt-teacher-mode", "1");
  }, lang);
  await context.addInitScript((entries) => {
    for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
  }, options.storage ?? {});
  await context.route("**/*", (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== origin || request.method() !== "GET") return route.abort();
    if (url.pathname.startsWith("/api/")) {
      const body = options.stubs?.[url.pathname] ?? STUBS[url.pathname];
      return body ? route.fulfill({ json: body }) : route.fulfill({ status: 404, body: "" });
    }
    return route.continue();
  });
  const page = await context.newPage();
  const found = new Set();
  const seen = new Set();
  // Vite bundles the bare "web-vitals" import; this source-tree server cannot, so that one error is the harness.
  page.on("pageerror", (error) => {
    if (!error.message.includes('"web-vitals"')) found.add(`page error: ${error.message}`);
  });
  const settle = watchRequests(page);
  const response = await page.goto(origin + path, { waitUntil: "networkidle" });
  if (!response?.ok()) found.add(`HTTP ${response?.status()} for ${path}`);
  await settle();
  await readText(page, seen);
  if (act) {
    try {
      await act(page, settle, () => readText(page, seen));
    } catch (error) {
      found.add(`could not finish the page steps: ${error.message.split("\n")[0]}`);
    }
    await readText(page, seen);
  }
  const counted = within ? new Set(await page.locator(within).allInnerTexts()) : seen;
  await pressControls(page, settle, press, found, seen);
  await walkSelects(page, seen);
  await context.close();
  for (const line of seen) if (BAD.test(line)) found.add(line);
  const all = [...seen].join("\n");
  for (const text of expect)
    if (!all.includes(text)) found.add(`expected text is not on screen: ${text}`);
  const shown = titlesShown(counted, lang);
  if (shown < titles)
    found.add(`only ${shown} lesson titles on screen (expected at least ${titles})`);
  if (process.env.RENDERED_TEXT_DEBUG) console.log(`     ${path}: ${shown} titles`);
  return [...found];
}

const browser = await launch();
if (!browser) process.exit(skipExit("rendered-text"));

const { server, base: origin } = await serveAccess();
const paths = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(PAGES);
let failed = 0;
for (const path of paths) {
  const found = await checkPage(browser, origin, path, PAGES[path] ?? {});
  if (!found.length) {
    console.log(`PASS ${path}`);
    continue;
  }
  failed += 1;
  console.log(`FAIL ${path} (${found.length} distinct lines)`);
  for (const line of found.slice(0, 5)) console.log(`     ${line.slice(0, 140)}`);
}
await browser.close();
server.close();
console.log(`rendered-text: ${paths.length - failed}/${paths.length} pages clean`);
process.exit(failed ? 1 : 0);

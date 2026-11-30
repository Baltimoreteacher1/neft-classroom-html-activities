// The Tonight flow on the family homework page, driven the way a parent drives it: one phone, one thumb.
// Usage: node tools/verify-tonight-flow-browser.mjs [--lesson=6-6,2-1] [--all] [--base=https://eduwonderlab.com]
//
// Proves in Chromium (390x844, touch) what the source gate cannot: the flag off leaves the page alone and downloads
// nothing; `?tonight=on` shows ONE problem at a time with a progress ring; Next sits where a thumb rests and a full
// 5-minute session finishes with nothing but answer taps and Next taps; the 3 / 5 / 10 chooser selects the lesson's own
// authored problems; the language is a true toggle (English, Español, side by side on request), the choice survives a
// reload, and tapping a phrase peeks at the other language in place (also by keyboard, announced); everything else is
// under one More entry; axe, reduced motion, print, no-JS fallback, and no request leaves the origin. A missing
// browser is a SKIP, never a pass. `--all` repeats the one-card sweep on every homework page; `--base` checks a
// deployed site read-only, e.g. right after a ship.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, resolve } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";
import { REPO_ROOT } from "./lib/curriculum-source.mjs";
import { skipExit } from "./lib/skip-exit.mjs";

const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const liveBase = arg("base")?.replace(/\/$/, "");
const all = process.argv.includes("--all");
const everyLesson = () =>
  readdirSync(join(REPO_ROOT, "data/family-homework-notes"))
    .filter((f) => f.endsWith(".json"))
    .map((f) => f.slice(0, -5))
    .sort();
const lessons = arg("lesson")
  ? arg("lesson").split(",")
  : all
    ? everyLesson()
    : ["6-6", "2-1", "4-3"];
const MAIN = lessons[0];

const ROOT = resolve(REPO_ROOT);
const TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
};
const server = createServer((req, res) => {
  let path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  if (path.endsWith("/")) path += "index.html";
  const file = [path, `${path}.html`, join("public", path)]
    .map((p) => resolve(ROOT, `.${p.startsWith("/") ? p : `/${p}`}`))
    .find((f) => f.startsWith(`${ROOT}/`) && existsSync(f) && statSync(f).isFile());
  if (!file) return void res.writeHead(404).end("Not found");
  res.writeHead(200, {
    "Content-Type": TYPES[extname(file)] || "application/octet-stream",
    "Cache-Control": "no-store",
  });
  res.end(readFileSync(file));
});
if (!liveBase) await new Promise((r) => server.listen(0, "127.0.0.1", r));
const origin = liveBase || `http://127.0.0.1:${server.address().port}`;

let browser;
try {
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
} catch (error) {
  server.close();
  process.exit(
    skipExit(
      `Chromium could not be launched (${error.message})`,
      "Install a browser (npx playwright install chromium) or set PW_CHROMIUM_PATH.",
    ),
  );
}

const problems = [];
const fail = (where, message) => problems.push(`${where}: ${message}`);
const check = (where, cond, message) => cond || fail(where, message);
// Build-time resolutions the source tree cannot do (Vite bare specifiers, built bundles) and the static server's 404s.
const IGNORED = liveBase
  ? []
  : [/web-vitals/, /Failed to load resource/, /module script/, /homework-lesson-models/];

const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
const url = (lesson, query = "") => `${origin}/lessons/${lesson}/homework.html${query}`;

async function open(context, lesson, query = "?tonight=on", { wait = true } = {}) {
  const page = await context.newPage();
  const errors = [];
  const foreign = [];
  const bundles = [];
  page.on("pageerror", (e) => errors.push(String(e.message)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("request", (r) => {
    const u = r.url();
    if (u.startsWith("data:") || u.startsWith("blob:")) return;
    // The Cloudflare Web Analytics beacon is injected by the production zone, not by the page.
    if (
      !u.startsWith(origin) &&
      !(liveBase && /^https:\/\/static\.cloudflareinsights\.com\//.test(u))
    )
      foreign.push(u);
    if (/homework-tonight-/.test(u)) bundles.push(u);
  });
  await page.goto(url(lesson, query), { waitUntil: "load" });
  await page.waitForFunction(
    "typeof hwRenderGoal === 'function' && document.body.dataset.homeworkRoute",
  );
  if (wait) await page.waitForFunction("window.EWLTonight", null, { timeout: 10000 });
  return { page, errors, foreign, bundles };
}
const realErrors = (errors) => errors.filter((e) => !IGNORED.some((re) => re.test(e)));

const view = (page) => page.evaluate(() => window.EWLTonight.view());
const visibleProblems = (page) =>
  page.evaluate(
    () =>
      [...document.querySelectorAll(".problem-section")].filter(
        (p) => p.getClientRects().length > 0 && getComputedStyle(p).visibility !== "hidden",
      ).length,
  );
const box = (page, sel) => page.locator(sel).first().boundingBox();

/** Answer the card in front of the family, only with taps. Returns what it tapped. */
async function answerCard(page, where) {
  const card = page.locator(".problem-section.is-active-problem");
  const type = await card.getAttribute("data-problem-type");
  if (type !== "multiple-choice") return type;
  const right = await card.locator(".mc-options").getAttribute("data-correct");
  await card.locator(`.mc-option-label:has(input[value="${right}"])`).tap();
  await card.locator(".btn-check-one").tap();
  await page
    .waitForFunction(
      () =>
        document.querySelector(".problem-section.is-active-problem")?.classList.contains("correct"),
      null,
      { timeout: 4000 },
    )
    .catch(() => fail(where, "the right answer did not register on the card"));
  return type;
}

/** Start, then walk every card with Next taps to the finished card. */
async function walk(page, where, { answer = true } = {}) {
  await page.locator("#hw_start_button").tap();
  await page
    .waitForFunction("window.EWLTonight.view() === 'flow'", null, { timeout: 5000 })
    .catch(() => {});
  const total = await page.evaluate(() => window.EWLTonight.total());
  check(
    where,
    (await view(page)) === "flow",
    `Start did not open the flow (view: ${await view(page)})`,
  );
  const types = [];
  for (let i = 0; i < total; i++) {
    check(
      where,
      (await visibleProblems(page)) === 1,
      `card ${i + 1} shows ${await visibleProblems(page)} problems at once`,
    );
    if (answer) types.push(await answerCard(page, `${where} card ${i + 1}`));
    await page.locator(".hw-tn-next").tap();
  }
  return { total, types };
}

// ---------------------------------------------------------------- 1. flag off: the page is the page it was
async function flagOff() {
  const where = `${MAIN} flag off`;
  const context = await browser.newContext(PHONE);
  const { page, errors, foreign, bundles } = await open(context, MAIN, "", { wait: false });
  await page.waitForTimeout(1200);
  const state = await page.evaluate(() => ({
    ui: document.querySelectorAll(".hw-tn-ui").length,
    style: Boolean(document.getElementById("hw-tonight-style")),
    cls: document.body.className,
    api: Boolean(window.EWLTonight),
  }));
  check(
    where,
    state.ui === 0 && !state.style && !state.api,
    "the flow is present with the flag off",
  );
  check(where, !/hw-tn/.test(state.cls), "body carries a Tonight class with the flag off");
  check(where, bundles.length === 0, `the runtime was downloaded with the flag off: ${bundles}`);
  check(where, realErrors(errors).length === 0, `console: ${realErrors(errors).join(" | ")}`);
  check(where, foreign.length === 0, `request left the origin: ${foreign}`);
  await context.close();

  // ?tonight=off beats the flag and is remembered; the flag alone switches it on without any query.
  const on = await browser.newContext(PHONE);
  await on.route("**/api/flags", (r) =>
    r.fulfill({
      contentType: "application/json",
      body: JSON.stringify({ ok: true, flags: { family_tonight_flow: true } }),
    }),
  );
  const a = await open(on, MAIN, "");
  check(
    `${MAIN} flag on`,
    (await view(a.page)) === "home",
    "the server flag did not turn the flow on",
  );
  await a.page.close();
  const b = await open(on, MAIN, "?tonight=off", { wait: false });
  await b.page.waitForTimeout(800);
  check(
    `${MAIN} ?tonight=off`,
    !(await b.page.evaluate(() => Boolean(window.EWLTonight))),
    "?tonight=off did not switch it off",
  );
  await b.page.close();
  const c = await open(on, MAIN, "", { wait: false });
  await c.page.waitForTimeout(800);
  check(
    `${MAIN} remembered off`,
    !(await c.page.evaluate(() => Boolean(window.EWLTonight))),
    "the device's off choice was not remembered over the flag",
  );
  await on.close();
}

// ---------------------------------------------------------------- 2. one card, one thumb, a whole 5-minute session
async function fiveMinuteSession() {
  const where = `${MAIN} @390`;
  const context = await browser.newContext(PHONE);
  const { page, errors, foreign } = await open(context, MAIN);
  check(where, (await view(page)) === "home", "first view is not the Tonight start");
  check(
    where,
    (await page.locator(".homework-tabs-shell").isVisible()) === false,
    "the long page is still showing under the start",
  );
  const startBox = await box(page, "#hw_start_button");
  check(where, startBox && startBox.y + startBox.height <= 844, "Start is below the first screen");
  check(
    where,
    (await page.locator('[data-family-time="5"]').getAttribute("aria-pressed")) === "true",
    "5 minutes is not the default",
  );

  await page.locator("#hw_start_button").tap();
  await page.waitForFunction("window.EWLTonight.view() === 'flow'");
  const total = await page.evaluate(() => window.EWLTonight.total());
  const expected = await page.evaluate(() => {
    const limit = Number(
      window.FAMILY_PRACTICE_TIME_LIMITS?.[document.body.dataset.familyPracticeMinutes || "5"],
    );
    const core = [...document.querySelectorAll("#hw_panel_check .problem-section")].filter(
      (p) => !p.closest(".more-practice"),
    ).length;
    return Math.min(limit, core);
  });
  check(
    where,
    total === expected,
    `5 minutes assembled ${total} problems, the page's own selection is ${expected}`,
  );

  // One focus: a single problem, nothing else of the long page.
  check(where, (await visibleProblems(page)) === 1, "more than one problem is visible");
  const leaked = await page.evaluate(() =>
    [
      ".hw-hero",
      ".homework-tabs-shell nav",
      ".homework-tab-btn",
      ".fp-sets-nav",
      ".fp-problem-dock",
      "nav.family-shell",
    ].filter((s) => [...document.querySelectorAll(s)].some((n) => n.getClientRects().length > 0)),
  );
  check(where, leaked.length === 0, `page chrome still visible in the flow: ${leaked}`);
  check(
    where,
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    "horizontal scroll in the flow",
  );

  // The ring: an image with a name, filling as cards are passed, still when motion is reduced.
  const ring = page.locator(".hw-tn-ring");
  check(where, (await ring.getAttribute("role")) === "img", "the ring is not an image");
  check(
    where,
    new RegExp(`^Problem 1 of ${total}$`).test((await ring.getAttribute("aria-label")) || ""),
    `ring name is "${await ring.getAttribute("aria-label")}"`,
  );
  const off0 = Number(await page.locator(".hw-tn-ring__arc").getAttribute("stroke-dashoffset"));

  // One thumb: Next is in the bottom reach zone, big, uncovered; Back and the rest of the bar too.
  const vh = 844;
  for (const sel of [".hw-tn-next", ".hw-tn-back"]) {
    const b = await box(page, sel);
    check(
      where,
      b && b.y >= vh * 0.75 && b.y + b.height <= vh,
      `${sel} is not in the bottom reach zone (y ${b?.y})`,
    );
    check(
      where,
      b && b.width >= 44 && b.height >= 44,
      `${sel} is smaller than 44px (${b?.width}x${b?.height})`,
    );
  }
  const nb = await box(page, ".hw-tn-next");
  check(where, nb.width >= 140, `Next is only ${Math.round(nb.width)}px wide`);
  const covered = await page.evaluate(() => {
    const r = document.querySelector(".hw-tn-next").getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return !hit || !hit.closest(".hw-tn-next");
  });
  check(where, !covered, "something covers the Next button");
  const small = await page.evaluate(() =>
    [...document.querySelectorAll(".hw-tn-ui button")]
      .filter((b) => b.getClientRects().length > 0)
      .map((b) => [b.className || b.dataset.tn, b.getBoundingClientRect()])
      .filter(([, r]) => r.width < 44 || r.height < 44)
      .map(([n, r]) => `${n} ${Math.round(r.width)}x${Math.round(r.height)}`),
  );
  check(where, small.length === 0, `controls under 44px: ${small}`);
  const tiny = await page.evaluate(() =>
    [...document.querySelectorAll(".hw-tn-ui *")]
      .filter(
        (n) =>
          n.getClientRects().length > 0 &&
          !n.closest("svg") &&
          [...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()),
      )
      .filter((n) => parseFloat(getComputedStyle(n).fontSize) < 12.99)
      .map((n) => n.className),
  );
  check(where, tiny.length === 0, `text under 13px in the flow bar: ${tiny}`);

  // A whole 5-minute session with nothing but answer taps and Next taps.
  const types = [];
  for (let i = 0; i < total; i++) {
    check(
      where,
      (await visibleProblems(page)) === 1,
      `card ${i + 1} shows ${await visibleProblems(page)} problems`,
    );
    check(
      where,
      (await page.locator(".hw-tn-ring").getAttribute("aria-label")).includes(
        `Problem ${i + 1} of ${total}`,
      ),
      `ring name wrong on card ${i + 1}`,
    );
    types.push(await answerCard(page, `${where} card ${i + 1}`));
    await page.locator(".hw-tn-next").tap();
  }
  check(
    where,
    (await view(page)) === "done",
    `after ${total} Next taps the flow is on "${await view(page)}"`,
  );
  check(
    where,
    /finished/i.test((await page.locator(".hw-tn-ring").getAttribute("aria-label")) || ""),
    "the ring does not say the practice is finished",
  );
  const offDone = Number(await page.locator(".hw-tn-ring__arc").getAttribute("stroke-dashoffset"));
  check(where, off0 > 0 && offDone === 0, `the ring did not fill (${off0} -> ${offDone})`);
  const doneText = await page.locator(".hw-tn-done").innerText();
  check(
    where,
    !/\b(score|grade|points?|streak|wrong|late|behind)\b/i.test(doneText),
    `the finished card has grading or guilt language: ${doneText}`,
  );
  check(
    where,
    await page.locator('[data-tn="home"]').isVisible(),
    "no way back to the start from the finished card",
  );
  check(
    where,
    await page.locator('[data-tn="keep"]').isVisible(),
    "no way to keep practicing from the finished card",
  );

  // Back from the finished card returns to the last problem; Back on the first returns to the start.
  await page.locator(".hw-tn-back").tap();
  check(
    where,
    (await view(page)) === "flow" &&
      (await page.evaluate(() => window.EWLTonight.index())) === total - 1,
    "Back from done did not return to the last problem",
  );
  check(where, realErrors(errors).length === 0, `console: ${realErrors(errors).join(" | ")}`);
  check(where, foreign.length === 0, `request left the origin: ${foreign}`);
  check(
    where,
    types.some((t) => t === "multiple-choice"),
    "the session answered no multiple-choice item",
  );
  await context.close();
}

// ---------------------------------------------------------------- 3. 3 / 5 / 10 pick the lesson's own problems
async function timeChooser() {
  const context = await browser.newContext(PHONE);
  const { page } = await open(context, MAIN);
  const core = await page.evaluate(() =>
    [...document.querySelectorAll("#hw_panel_check .problem-section")]
      .filter((p) => !p.closest(".more-practice"))
      .map((p) => p.id),
  );
  for (const [minutes, limit] of [
    ["3", 1],
    ["5", 5],
    ["10", 10],
  ]) {
    const where = `${MAIN} ${minutes} min`;
    await page.locator(`[data-family-time="${minutes}"]`).tap();
    await page.locator("#hw_start_button").tap();
    await page.waitForFunction("window.EWLTonight.view() === 'flow'");
    const ids = await page.evaluate(() => {
      const out = [];
      for (let i = 0; i < window.EWLTonight.total(); i++) out.push(i);
      return [...document.querySelectorAll(".problem-section")]
        .filter((p) => p.closest("#hw_panel_check") && !p.hidden && !p.closest(".more-practice"))
        .map((p) => p.id);
    });
    check(
      where,
      ids.length === Math.min(limit, core.length),
      `chose ${ids.length} problems, expected ${Math.min(limit, core.length)}`,
    );
    check(
      where,
      JSON.stringify(ids) === JSON.stringify(core.slice(0, ids.length)),
      "the selection is not the lesson's authored problems in their authored order",
    );
    check(
      where,
      (await page.evaluate(() => window.EWLTonight.total())) === ids.length,
      "the flow's card count differs from the page's selection",
    );
    check(
      where,
      await page.evaluate(
        (m) => localStorage.getItem(`hw_practice_minutes_${window.LESSON_ID}`) === m,
        minutes,
      ),
      "the time choice was not remembered",
    );
    await page.locator(".hw-tn-back").tap();
    await page.waitForFunction("window.EWLTonight.view() === 'home'");
  }
  // The same chooser from More, in the flow.
  await page.locator('[data-family-time="3"]').tap();
  await page.locator("#hw_start_button").tap();
  await page.waitForFunction("window.EWLTonight.view() === 'flow'");
  await page.locator('.hw-tn-top [data-tn="more"]').tap();
  await page.locator('[data-tn="time"][data-tn-min="10"]').tap();
  await page.waitForFunction("window.EWLTonight.index() === 0 && window.EWLTonight.total() > 1");
  check(
    `${MAIN} More time`,
    (await page.evaluate(() => window.EWLTonight.total())) === Math.min(10, core.length),
    "changing the time from More did not reassemble the problems",
  );
  // "Keep practicing" on the finished card asks for the next longer set and lands on its first new problem.
  await page
    .locator('.hw-tn-top [data-tn="more"]')
    .tap()
    .catch(() => {});
  await page.keyboard.press("Escape");
  await page
    .locator('[data-tn="time"]')
    .first()
    .evaluate(() => {});
  await page.evaluate(() => window.selectFamilyPracticeTime("3"));
  await page.evaluate(() => document.querySelector('.hw-tn-top [data-tn="more"]').blur());
  await page.locator('.hw-tn-top [data-tn="more"]').tap();
  await page.locator('[data-tn="time"][data-tn-min="3"]').tap();
  await page.waitForFunction("window.EWLTonight.total() === 1");
  await page.locator(".hw-tn-next").tap();
  check(
    `${MAIN} keep`,
    (await view(page)) === "done",
    "one problem did not end on the finished card",
  );
  await page.locator('[data-tn="keep"]').tap();
  await page.waitForFunction("window.EWLTonight.view() === 'flow'");
  const kept = await page.evaluate(() => [window.EWLTonight.total(), window.EWLTonight.index()]);
  check(
    `${MAIN} keep`,
    kept[0] === Math.min(5, core.length) && kept[1] === 1,
    `Keep practicing landed on ${kept}, expected the next unseen problem of a 5-minute set`,
  );
  await context.close();
}

// ---------------------------------------------------------------- 4. language: toggle, peek, remembered
async function language() {
  const where = `${MAIN} language`;
  const context = await browser.newContext({ ...PHONE, locale: "en-US" });
  const { page } = await open(context, MAIN);
  await page.locator("#hw_start_button").tap();
  await page.waitForFunction("window.EWLTonight.view() === 'flow'");
  const shown = (lang) =>
    page.evaluate((l) => {
      const s = document.querySelector(".problem-section.is-active-problem .problem-stem");
      const el = s.querySelector(`.lang-${l}`);
      return (
        Boolean(el) && el.getClientRects().length > 0 && getComputedStyle(el).display !== "none"
      );
    }, lang);
  check(
    where,
    (await page.locator("body").getAttribute("class")).includes("lang-mode-en"),
    "default is not English on an English device",
  );
  check(
    where,
    (await shown("en")) && !(await shown("es")),
    "the default view does not show one language at a time",
  );
  const buttons = await page
    .locator('.hw-tn-lang [data-tn="lang"]')
    .evaluateAll((els) =>
      els.map((e) => [
        e.dataset.tnMode,
        e.getAttribute("aria-pressed"),
        e.getAttribute("aria-label"),
      ]),
    );
  check(
    where,
    JSON.stringify(buttons.map((b) => b[0])) === JSON.stringify(["en", "es", "bilingual"]),
    `toggle is not English / Español / side by side: ${buttons}`,
  );
  check(
    where,
    buttons[0][1] === "true" && buttons[1][1] === "false" && buttons[2][1] === "false",
    "toggle state is wrong",
  );

  // Peek: tap the phrase, see the other language right there, announced; tap again to put it away.
  const stem = page.locator(".problem-section.is-active-problem .problem-stem .lang-en");
  check(
    where,
    (await stem.getAttribute("role")) === "button" && (await stem.getAttribute("tabindex")) === "0",
    "the phrase is not keyboard reachable",
  );
  const otherText = (
    await page.locator(".problem-section.is-active-problem .problem-stem .lang-es").textContent()
  ).trim();
  await stem.tap();
  check(where, await shown("es"), "tapping a phrase did not show the other language");
  check(
    where,
    (await stem.getAttribute("aria-expanded")) === "true",
    "aria-expanded did not follow the peek",
  );
  await page.waitForTimeout(150);
  const live = await page
    .locator('.hw-tn-ui[role="status"]')
    .evaluate((n) => [n.textContent, n.getAttribute("lang")]);
  check(
    where,
    live[0].includes(otherText) && live[1] === "es" && /^Español/.test(live[0]),
    `peek was not announced in Spanish: ${live}`,
  );
  const layout = await page.evaluate(() => {
    const p = document.querySelector(".problem-section.is-active-problem .problem-stem");
    const [a, b] = [p.querySelector(".lang-en"), p.querySelector(".lang-es")].map((n) =>
      n.getBoundingClientRect(),
    );
    return {
      overlap: !(a.bottom <= b.top + 1 || b.bottom <= a.top + 1),
      inside: b.right <= window.innerWidth,
    };
  });
  check(
    where,
    !layout.overlap && layout.inside,
    "the peek overlaps the phrase or leaves the screen",
  );
  await stem.tap();
  check(where, !(await shown("es")), "tapping again did not put the peek away");
  await stem.focus();
  await page.keyboard.press("Enter");
  check(where, await shown("es"), "Enter on a focused phrase did not peek");
  await page.keyboard.press("Space");
  check(where, !(await shown("es")), "Space on a focused phrase did not close the peek");
  // The whole-card peek button, in the bar.
  await page.locator(".hw-tn-peekbtn").tap();
  check(
    where,
    (await shown("es")) &&
      (await page.locator(".hw-tn-peekbtn").getAttribute("aria-pressed")) === "true",
    "the bar's peek button did not show Spanish",
  );
  const choiceText = await page
    .locator(".problem-section.is-active-problem .mc-option-label")
    .first()
    .isVisible();
  check(where, choiceText, "the answer choices vanished during a peek");
  await page.locator(".hw-tn-peekbtn").tap();
  await page.locator(".hw-tn-next").tap();
  check(where, !(await shown("es")), "a peek stayed open on the next card");
  await page.locator(".hw-tn-back").tap();

  // Espanol, then side by side, then back; remembered across a reload.
  await page.locator('[data-tn-mode="es"]').tap();
  {
    const cls = await page.locator("body").getAttribute("class");
    const flags = [await shown("es"), await shown("en")];
    check(
      where,
      cls.includes("lang-mode-es") && flags[0] && !flags[1],
      `Español did not show Spanish alone (${cls}; es ${flags[0]}, en ${flags[1]}) ${await page.evaluate(
        () => {
          const c = document.querySelector(".problem-section.is-active-problem");
          return JSON.stringify([
            c.id,
            c.outerHTML.slice(0, 50),
            [...document.querySelectorAll("[data-tn-peek],[data-tn-peek-all]")].map(
              (n) => n.className,
            ),
          ]);
        },
      )}`,
    );
  }
  check(
    where,
    (await page.locator("html").getAttribute("lang")) === "es",
    "<html lang> did not follow",
  );
  check(
    where,
    (await page.locator(".hw-tn-next").innerText()).trim() === "Siguiente",
    "the bar did not switch to Spanish",
  );
  await page.locator('[data-tn-mode="bilingual"]').tap();
  check(
    where,
    (await shown("en")) && (await shown("es")),
    "side by side did not show both languages",
  );
  check(
    where,
    (await page.locator(".hw-tn-peekbtn").isVisible()) === false,
    "peek is offered while both languages are already showing",
  );
  const bi = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  check(where, bi, "side by side scrolls sideways on a phone");
  await page.locator('[data-tn-mode="es"]').tap();
  await page.reload({ waitUntil: "load" });
  await page.waitForFunction("window.EWLTonight");
  check(
    where,
    (await page.locator("body").getAttribute("class")).includes("lang-mode-es"),
    "Español was not remembered after a reload",
  );
  check(
    where,
    (await page.evaluate(() => localStorage.getItem("hw_lang_mode"))) === "es",
    "the choice is not stored on this device",
  );
  await page.locator("#hw_start_button").tap();
  await page.waitForFunction("window.EWLTonight.view() === 'flow'");
  check(where, await shown("es"), "the flow did not open in the remembered language");
  // Spanish phone, first visit, no stored choice: Spanish on its own.
  await context.close();
  const es = await browser.newContext({ ...PHONE, locale: "es-MX" });
  const p2 = await open(es, MAIN);
  check(
    where,
    (await p2.page.locator("body").getAttribute("class")).includes("lang-mode-es"),
    "a Spanish phone did not open in Spanish",
  );
  await es.close();
}

// ---------------------------------------------------------------- 5. everything else lives under More
async function more() {
  const where = `${MAIN} More`;
  const context = await browser.newContext(PHONE);
  const { page } = await open(context, MAIN);
  check(
    where,
    await page.locator('.hw-tn-homerow [data-tn="more"]').isVisible(),
    "no More entry on the start view",
  );
  await page.locator("#hw_start_button").tap();
  await page.waitForFunction("window.EWLTonight.view() === 'flow'");
  const mores = await page.locator('[data-tn="more"]:visible').count();
  check(where, mores === 1, `${mores} More entries visible in the flow, expected one`);
  await page.locator('.hw-tn-top [data-tn="more"]').tap();
  const names = await page.locator(".hw-tn-more-list button").allInnerTexts();
  const want = [
    "Words",
    "Games",
    "Print",
    "Help for grown-ups",
    "More practice",
    "Reading and sharing options",
    "See the whole page",
  ];
  check(
    where,
    JSON.stringify(names.map((n) => n.trim())) === JSON.stringify(want),
    `More lists ${JSON.stringify(names)}`,
  );
  check(
    where,
    await page.locator(".hw-tn-more").evaluate((d) => d.open),
    "More is not a modal dialog",
  );
  await page.keyboard.press("Escape");
  check(
    where,
    !(await page.locator(".hw-tn-more").evaluate((d) => d.open)),
    "Escape did not close More",
  );
  // Words: out of the flow into the page's own Words stop, with a way back.
  await page.locator('.hw-tn-top [data-tn="more"]').tap();
  await page.locator('[data-tn-to="words"]').tap();
  check(where, (await view(page)) === "whole", "Words did not leave the flow");
  check(where, await page.locator("#hw_panel_words").isVisible(), "the Words stop is not showing");
  check(where, await page.locator(".hw-tn-return").isVisible(), "no way back to the Tonight view");
  await page.locator(".hw-tn-return").tap();
  check(where, (await view(page)) === "home", "the way back did not return to the start");
  // Help opens the page's own help drawer in place.
  await page.locator("#hw_start_button").tap();
  await page.waitForFunction("window.EWLTonight.view() === 'flow'");
  await page.locator('.hw-tn-top [data-tn="more"]').tap();
  await page.locator('[data-tn-to="help"]').tap();
  check(
    where,
    await page.locator("#hw_help_drawer").isVisible(),
    "Help did not open the help drawer",
  );
  await context.close();
}

// ---------------------------------------------------------------- 6. axe, reduced motion, print, no JS
async function quality() {
  const where = `${MAIN} quality`;
  const context = await browser.newContext(PHONE);
  const { page } = await open(context, MAIN);
  const axe = async (label) => {
    const r = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    const bad = r.violations.filter((v) => ["serious", "critical"].includes(v.impact));
    check(
      where,
      bad.length === 0,
      `axe on ${label}: ${bad
        .map(
          (v) =>
            `${v.id} (${v.nodes
              .map((n) => n.target.join(" "))
              .slice(0, 2)
              .join("; ")})`,
        )
        .join(", ")}`,
    );
  };
  await axe("the start view");
  await page.locator("#hw_start_button").tap();
  await page.waitForFunction("window.EWLTonight.view() === 'flow'");
  await axe("a card, English");
  await page.locator(".problem-section.is-active-problem .problem-stem .lang-en").tap();
  await axe("a card with a peek open");
  await page.locator('[data-tn-mode="es"]').tap();
  await axe("a card, Español");
  await page.locator('[data-tn-mode="bilingual"]').tap();
  await axe("a card, side by side");
  await page.locator('[data-tn-mode="en"]').tap();
  await page.locator('.hw-tn-top [data-tn="more"]').tap();
  await page.waitForTimeout(500); // the sheet slides in; contrast is measured once it has settled
  await axe("the More sheet");
  await page.keyboard.press("Escape");
  const total = await page.evaluate(() => window.EWLTonight.total());
  for (let i = 0; i < total; i++) await page.locator(".hw-tn-next").tap();
  await axe("the finished card");

  // Print: the flow's own chrome never prints.
  await page.emulateMedia({ media: "print" });
  const printed = await page.evaluate(
    () =>
      [...document.querySelectorAll(".hw-tn-ui")].filter(
        (n) => getComputedStyle(n).display !== "none",
      ).length,
  );
  check(where, printed === 0, `${printed} flow elements would print`);
  await page.emulateMedia({ media: "screen" });

  // Reduced motion: the ring does not animate; otherwise it eases.
  const anim = async (reduce) => {
    const c = await browser.newContext({
      ...PHONE,
      reducedMotion: reduce ? "reduce" : "no-preference",
    });
    const p = (await open(c, MAIN)).page;
    await p.locator("#hw_start_button").tap();
    await p.waitForFunction("window.EWLTonight.view() === 'flow'");
    const d = await p
      .locator(".hw-tn-ring__arc")
      .evaluate((n) => getComputedStyle(n).transitionDuration);
    const running = await p.evaluate(
      () =>
        document
          .getAnimations()
          .filter((a) => a.playState === "running" && a.effect?.target?.closest?.(".hw-tn-ui"))
          .length,
    );
    await c.close();
    return { d, running };
  };
  const reduced = await anim(true);
  check(
    where,
    parseFloat(reduced.d) <= 0.001 && reduced.running === 0,
    `the ring animates under reduced motion (${JSON.stringify(reduced)})`,
  );
  const normal = await anim(false);
  check(where, normal.d !== "0s", "the ring never eases when motion is allowed");
  await context.close();

  // No JavaScript: the existing page still reads top to bottom, and the flow adds nothing.
  const nojs = await browser.newContext({ ...PHONE, javaScriptEnabled: false });
  const np = await nojs.newPage();
  await np.goto(url(MAIN, "?tonight=on"), { waitUntil: "load" });
  const text = await np.evaluate(() => ({
    len: document.body.innerText.length,
    problems: document.querySelectorAll(".problem-section").length,
    stem: document.querySelector(".problem-stem")?.textContent.trim().length > 10,
    ui: document.querySelectorAll(".hw-tn-ui").length,
    hero: document.querySelector(".hw-hero")?.getClientRects().length > 0,
    noscript: document.querySelectorAll("noscript").length,
  }));
  check(
    where,
    text.len > 300 && text.problems > 0 && text.stem && text.hero,
    `the no-JS page does not read: ${JSON.stringify(text)}`,
  );
  check(where, text.ui === 0, "the flow left markup on a page with no JavaScript");
  await nojs.close();
}

// ---------------------------------------------------------------- 7. a card on every page
async function sweep(lesson) {
  const where = `${lesson} @390`;
  const context = await browser.newContext(PHONE);
  try {
    const { page, errors, foreign } = await open(context, lesson);
    check(where, (await view(page)) === "home", "no Tonight start");
    const { total } = await walk(page, where, { answer: lesson === MAIN });
    check(where, total > 0, "no cards");
    check(where, (await view(page)) === "done", `ended on "${await view(page)}"`);
    check(
      where,
      realErrors(errors).length === 0,
      `console: ${realErrors(errors).slice(0, 2).join(" | ")}`,
    );
    check(where, foreign.length === 0, `request left the origin: ${foreign}`);
  } catch (e) {
    fail(where, String(e.message).split("\n")[0]);
  } finally {
    await context.close();
  }
}

try {
  await flagOff();
  await fiveMinuteSession();
  await timeChooser();
  await language();
  await more();
  await quality();
  for (const lesson of lessons) await sweep(lesson);
} finally {
  await browser.close();
  server.close();
}

if (problems.length) {
  console.error(`FAIL verify-tonight-flow-browser: ${problems.length} problem(s)`);
  for (const p of problems.slice(0, 60)) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(
  `PASS verify-tonight-flow-browser: flag off/on, one card + ring, one-thumb 5-minute session, 3/5/10, EN/ES/side-by-side + peek + remembered, More, axe, reduced motion, print, no-JS, ${lessons.length} page(s) swept, no request left the origin`,
);

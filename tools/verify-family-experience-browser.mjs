// The family homework experience, driven the way a family drives it.
// Usage: node tools/verify-family-experience-browser.mjs [--all] [--lesson=4-3,6-5] [--base=https://eduwonderlab.com]
//   --base checks a deployed site instead of the source tree (read-only), e.g. right after a ship.
//
// A source gate can prove the markup exists; only a browser can see that the language
// picker is on the first screen, that no control sits on top of another, that nothing
// a family must read is tiny, and that a wrong answer does not celebrate. Written after
// the shipped page announced "That's tonight's goal — done!" after a single WRONG answer
// (its goal was the route's problemLimit, which is 0 on two of three routes).

import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, resolve } from "node:path";
import { chromium } from "playwright";
import { MISSION_PRACTICE_COUNT as N, ROUTE_TIMES } from "../scripts/lib/homework-mission.mjs";
import { REPO_ROOT } from "./lib/curriculum-source.mjs";
import { openAllTools } from "./lib/family-table-page.mjs";
import { skipExit } from "./lib/skip-exit.mjs";

const SAMPLE = ["1-1", "2-1", "3-3", "4-3", "4-3-part2", "5-2", "6-5", "6-review", "8-2", "9-1"];
const all = process.argv.includes("--all");
const gameOnly = process.argv.includes("--game-only");
const only = process.argv.find((a) => a.startsWith("--lesson="))?.slice(9);
const liveBase = process.argv
  .find((a) => a.startsWith("--base="))
  ?.slice(7)
  ?.replace(/\/$/, "");
const everyLesson = () =>
  readdirSync(join(REPO_ROOT, "data/family-homework-notes"))
    .filter((f) => f.endsWith(".json"))
    .map((f) => f.slice(0, -5))
    .sort();
const lessons = only ? only.split(",") : all ? everyLesson() : SAMPLE;

const ROOT = resolve(REPO_ROOT);
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".wasm": "application/wasm",
};
const server = createServer((req, res) => {
  let path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  if (path.endsWith("/")) path += "index.html";
  const candidates = [path, `${path}.html`, join("public", path)].map((p) =>
    resolve(ROOT, `.${p.startsWith("/") ? p : `/${p}`}`),
  );
  const file = candidates.find(
    (f) => f.startsWith(`${ROOT}/`) && existsSync(f) && statSync(f).isFile(),
  );
  if (!file) return void res.writeHead(404).end("Not found");
  res.writeHead(200, {
    "Content-Type": types[extname(file)] || "application/octet-stream",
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
// Build-time resolutions the source tree cannot do (Vite bare specifiers, built bundles).
const IGNORED_CONSOLE = liveBase
  ? []
  : [/web-vitals/, /Failed to load resource/, /homework-lesson-models/];

/** Visible text nodes smaller than the floor. Icons and screen-reader text are not text. */
const SMALL_TEXT = `() => {
  const bad = [];
  for (const el of document.querySelectorAll("body *")) {
    if (!el.offsetParent && getComputedStyle(el).position !== "fixed") continue;
    if (el.closest("[aria-hidden='true'], .hw-sr-only, .tab-step, .nsr-launcher-ico")) continue;
    const own = [...el.childNodes].filter((n) => n.nodeType === 3 && /[A-Za-zÀ-ÿ0-9]{2}/.test(n.textContent));
    if (!own.length) continue;
    const size = parseFloat(getComputedStyle(el).fontSize);
    if (size > 0 && size < 12.99) bad.push(\`\${el.tagName.toLowerCase()}.\${String(el.className).split(" ")[0]} in .\${String(el.parentElement.className).split(" ")[0]}/.\${String(el.parentElement.parentElement?.className).split(" ")[0]} \${size}px "\${el.textContent.trim().slice(0, 24)}"\`);
  }
  return [...new Set(bad)].slice(0, 6);
}`;

const TARGETS =
  ".hw-conf-btn:visible, .hw-mystery-open:visible, .hw-share-win:visible, .hw-route-option:visible, .lang-toggle-btn:visible, .homework-tab-btn:visible, .hw-grownup > summary:visible";

/** The Start a family can see: the table's on a "Math at the table" page, the lesson's own everywhere else. */
const startBox = (page) =>
  page.evaluate(() => {
    const starts = document.querySelectorAll("#family_table [data-ft-start], [data-lab=start]");
    const shown = [...starts].find((b) => b.getClientRects().length);
    if (!shown) return null;
    const box = shown.getBoundingClientRect();
    return { top: box.top + scrollY, bottom: box.bottom + scrollY };
  });

/** The page as a family first sees it: a "Math at the table" page still shows only its front door. */
async function arrive(context, lesson, query = "") {
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e.message)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto(`${origin}/lessons/${lesson}/homework.html${query}`, { waitUntil: "load" });
  await page.waitForFunction(
    liveBase
      ? "typeof hwRenderGoal === 'function'"
      : "typeof hwRenderGoal === 'function' && document.body.dataset.homeworkRoute",
  );
  return { page, errors };
}

/** The page with the whole lesson open, which is what most checks drive. */
async function openPage(context, lesson, query = "") {
  const opened = await arrive(context, lesson, query);
  await openAllTools(opened.page);
  return opened;
}

async function sweepPhone(browser, lesson) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const { page, errors } = await openPage(context, lesson);
  const where = `${lesson} @390`;

  assert.match(await page.title(), /^Family Math Studio — /, `${where}: title`);
  // One language at a time: a first visit is English (Spanish on a Spanish phone), never both.
  const firstClass = await page.locator("body").getAttribute("class");
  if (!firstClass.includes("lang-mode-en") && !firstClass.includes("lang-mode-es"))
    fail(where, "first visit has no single language mode");
  if (firstClass.includes("lang-mode-bilingual")) fail(where, "bilingual mode is still offered");

  // Tonight Mode changes only how many authored practice problems are in the short path.
  // The Learning Lab keeps the time choice inside the Practice stage, so open it first.
  await page.evaluate(() => window.switchHomeworkTab("check"));
  const timePicker = page.locator("[data-family-time-picker]");
  if (!(await timePicker.isVisible())) fail(where, "Tonight Mode time choices are not visible");
  const timeChoices = await page
    .locator("[data-family-time]")
    .evaluateAll((els) =>
      els.map((el) => [el.dataset.familyTime, el.getAttribute("aria-pressed")]),
    );
  if (
    JSON.stringify(timeChoices) !==
    JSON.stringify([
      ["3", "false"],
      ["5", "true"],
      ["10", "false"],
    ])
  )
    fail(where, `time choices or default selection are wrong: ${JSON.stringify(timeChoices)}`);
  const availablePractice = await page
    .locator(
      ".practice-tier .problem-section, .practice-tier-basic .problem-section, .practice-tier-warmup .problem-section, .practice-tier-challenge .problem-section",
    )
    .evaluateAll((els) => els.filter((el) => !el.closest(".more-practice")).length);
  await page.locator('[data-family-time="3"]').click();
  let visiblePractice = await page
    .locator(
      ".practice-tier .problem-section:not([hidden]), .practice-tier-basic .problem-section:not([hidden]), .practice-tier-warmup .problem-section:not([hidden]), .practice-tier-challenge .problem-section:not([hidden])",
    )
    .count();
  if (visiblePractice !== Math.min(1, availablePractice))
    fail(where, `3-minute choice shows ${visiblePractice} problems`);
  if (
    !(await page.evaluate(
      () => localStorage.getItem("hw_practice_minutes_" + window.LESSON_ID) === "3",
    ))
  )
    fail(where, "time choice did not save on this device");
  await page.reload({ waitUntil: "load" });
  await page.waitForFunction(
    "typeof hwRenderGoal === 'function' && document.body.dataset.homeworkRoute",
  );
  await openAllTools(page);
  if ((await page.locator('[data-family-time="3"]').getAttribute("aria-pressed")) !== "true")
    fail(where, "3-minute choice did not restore after reload");
  visiblePractice = await page
    .locator(
      ".practice-tier .problem-section:not([hidden]), .practice-tier-basic .problem-section:not([hidden]), .practice-tier-warmup .problem-section:not([hidden]), .practice-tier-challenge .problem-section:not([hidden])",
    )
    .count();
  if (visiblePractice !== Math.min(1, availablePractice))
    fail(where, `restored 3-minute set shows ${visiblePractice} problems`);
  await page.locator('[data-family-time="5"]').click();
  visiblePractice = await page
    .locator(
      ".practice-tier .problem-section:not([hidden]), .practice-tier-basic .problem-section:not([hidden]), .practice-tier-warmup .problem-section:not([hidden]), .practice-tier-challenge .problem-section:not([hidden])",
    )
    .count();
  if (visiblePractice !== Math.min(N, availablePractice))
    fail(where, `5-minute choice shows ${visiblePractice} problems`);
  await page.locator('[data-family-time="10"]').click();
  visiblePractice = await page
    .locator(
      ".practice-tier .problem-section:not([hidden]), .practice-tier-basic .problem-section:not([hidden]), .practice-tier-warmup .problem-section:not([hidden]), .practice-tier-challenge .problem-section:not([hidden])",
    )
    .count();
  if (visiblePractice !== Math.min(10, availablePractice))
    fail(where, `10-minute choice shows ${visiblePractice} problems`);
  await page.locator('[data-family-time="5"]').click();

  // Language first: the picker precedes the big idea in the page and sits on the first screen.
  const order = await page.evaluate(() => {
    const lang = document.querySelector(".hw-hero .lang-toggle-btn");
    const idea = document.querySelector(".hw-hero-bigidea");
    const domFirst = !!(
      lang &&
      idea &&
      lang.compareDocumentPosition(idea) & Node.DOCUMENT_POSITION_FOLLOWING
    );
    const visualFirst = !!(
      lang &&
      idea &&
      lang.getBoundingClientRect().top < idea.getBoundingClientRect().top
    );
    return {
      before: domFirst && visualFirst,
      top: lang ? lang.getBoundingClientRect().top + scrollY : 9999,
    };
  });
  if (!order.before) fail(where, "language picker does not come before the big idea");

  // Every language button must show its whole label: a clipped "Bilingü…" is a family's only way to switch.
  const clipped = await page.evaluate(() =>
    [...document.querySelectorAll(".hw-hero .lang-toggle-btn")]
      .filter(
        (b) =>
          b.scrollWidth > b.clientWidth + 1 || b.getBoundingClientRect().right > innerWidth + 1,
      )
      .map((b) => b.innerText.trim() || b.getAttribute("data-lang-mode")),
  );
  if (clipped.length) fail(where, `language button text clipped: ${clipped.join(", ")}`);
  if (order.top > 360)
    fail(
      where,
      `language picker starts ${Math.round(order.top)}px down; must be on the first screen`,
    );

  // Start state: the goal is the problems the route shows (3 in today's mission), never a celebration before work.
  const start = await page.evaluate(() => ({
    snap: window.hwGoalSnapshot(),
    banner: !document.getElementById("goal_reached_banner").hidden,
    mystery: !!document.getElementById("hw_mystery"),
    time: document.querySelector("[data-hw-tonight-time]")?.textContent,
  }));
  // Today's mission (the default) shows three problems, and the goal is exactly what is on screen.
  if (start.snap.goal !== Math.min(N, start.snap.available))
    fail(
      where,
      `goal is ${start.snap.goal}, not the ${Math.min(N, start.snap.available)} on screen`,
    );
  if (start.banner) fail(where, "goal banner is showing before any work");
  if (!start.mystery) fail(where, "no mystery challenge card");
  const startTop = (await startBox(page))?.top;
  if (!(startTop <= 1500))
    fail(where, `the Start button is ${Math.round(startTop)}px down; keep it within two screens`);
  // The default route is today's mission (15–20 min). Extended practice is 25–35 min.
  if (start.time !== ROUTE_TIMES.quick) fail(where, `default route time reads ${start.time}`);

  for (const tab of ["connect", "explore", "check", "talk", "apply", "done", "words", "play"]) {
    await page.evaluate((t) => window.switchHomeworkTab(t), tab);
    await page.waitForTimeout(120);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (overflow > 1) fail(`${where} ${tab}`, `horizontal scroll by ${overflow}px`);
    const small = await page.evaluate(`(${SMALL_TEXT})()`);
    if (small.length) fail(`${where} ${tab}`, `text under 13px: ${small.join("; ")}`);
    for (const target of await page.locator(TARGETS).all()) {
      const box = await target.boundingBox();
      if (box && Math.min(box.width, box.height) < 43.5)
        fail(
          `${where} ${tab}`,
          `tap target ${Math.round(box.width)}x${Math.round(box.height)}: ${(await target.innerText()).trim().slice(0, 24)}`,
        );
    }
    // Fixed controls may not sit on top of each other. (In-flow content scrolls out from under the
    // Learning-supports button; another fixed control never does, so that is the overlap that matters.)
    const overlap = await page.evaluate(() => {
      const fab = document.querySelector(".ls-launcher");
      if (!fab) return null;
      const f = fab.getBoundingClientRect();
      for (const el of document.querySelectorAll("body *")) {
        if (
          el === fab ||
          fab.contains(el) ||
          el.contains(fab) ||
          el.closest(".ls-panel, .hw-toast, dialog")
        )
          continue;
        if (
          getComputedStyle(el).position !== "fixed" ||
          (!el.offsetParent && el.tagName !== "BUTTON")
        )
          continue;
        const r = el.getBoundingClientRect();
        if (r.width < 8 || r.height < 8) continue;
        if (f.left < r.right && f.right > r.left && f.top < r.bottom && f.bottom > r.top)
          return String(el.className).split(" ")[0] || el.tagName;
      }
      return null;
    });
    if (overlap) fail(`${where} ${tab}`, `Learning supports button covers fixed .${overlap}`);
  }

  // Behavior on the Check stop: a wrong answer is not progress; four right answers open the mystery.
  await page.evaluate(() => window.switchHomeworkTab("check"));
  const run = await page.evaluate(async () => {
    const sections = window
      .activeCoreProblems()
      .filter((s) => s.dataset.problemType === "multiple-choice");
    if (!sections.length) return { noMultipleChoice: true };
    const idx = (s) => parseInt(s.id.replace("problem_", ""), 10);
    const wrong = sections[0].querySelector(
      "input[type='radio']:not([value='" +
        sections[0].querySelector(".mc-options").dataset.correct +
        "'])",
    );
    wrong.click();
    window.checkProblem(idx(sections[0]));
    await new Promise((resolve) => setTimeout(resolve, 150));
    // The card arrives folded (calmer mistakes): open it the way a family does before reading what it says.
    document.querySelector("#problem_intelligence_" + idx(sections[0]) + " > .hw-fold")?.click();
    const afterWrong = {
      goal: window.hwGoalSnapshot().goal,
      text: document.getElementById("progress_text").textContent,
      banner: !document.getElementById("goal_reached_banner").hidden,
      intelligenceVisible: !document.getElementById("problem_intelligence_" + idx(sections[0]))
        .hidden,
      intelligenceText: document.getElementById("problem_intelligence_" + idx(sections[0]))
        .innerText,
      evidence: window.__HW_INSTRUCTIONAL_EVIDENCE__,
    };
    const languageButton = document.querySelector(
      "#problem_intelligence_" +
        idx(sections[0]) +
        " [data-act=hwChooseHelp][data-args*=language-access]",
    );
    if (languageButton) languageButton.click();
    const spanishGuidance =
      document.querySelector(
        "#problem_intelligence_" + idx(sections[0]) + " [data-intelligence-guidance] .lang-es",
      )?.textContent || "";
    const steps = [];
    for (let i = 0; i < window.hwGoalSnapshot().goal && i < sections.length; i++) {
      const s = sections[i];
      s.querySelector(
        "input[type='radio'][value='" + s.querySelector(".mc-options").dataset.correct + "']",
      ).click();
      window.checkProblem(idx(s));
      steps.push(document.getElementById("progress_text").textContent);
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    return {
      afterWrong,
      spanishGuidance,
      spanishMode: document.body.classList.contains("lang-mode-es"),
      steps,
      transferText: sections[1]?.querySelector("[data-intelligence-guidance]")?.innerText || "",
      banner: !document.getElementById("goal_reached_banner").hidden,
      unlocked: document.getElementById("hw_mystery").classList.contains("is-unlocked"),
      available: sections.length,
    };
  });
  if (run.noMultipleChoice) {
    fail(
      where,
      "Check stop has no multiple-choice problem, so the wrong-answer behavior cannot be tested",
    );
    return;
  }
  if (run.afterWrong.banner) fail(where, "a wrong answer showed the goal banner");
  // The goal is four on Keep Going and two on Quick Practice (the default), so read it from the route in effect.
  // Before any solved problem the progress reads "Not started" (a wrong answer is not progress).
  const expectedText = "Not started";
  if (run.afterWrong.text !== expectedText)
    fail(
      where,
      `after one wrong answer progress reads ${run.afterWrong.text}, not ${expectedText}`,
    );
  if (!run.afterWrong.intelligenceVisible)
    fail(where, "a checked answer did not open the shared math feedback card");
  if (!/strategy yet/i.test(run.afterWrong.intelligenceText))
    fail(where, "an unclassified wrong answer did not receive uncertainty-aware guidance");
  if (run.afterWrong.evidence?.events?.at(-1)?.kind !== "unclear")
    fail(where, "a wrong answer without specific evidence was assigned a diagnosis");
  if (run.afterWrong.evidence?.events?.at(-1)?.condition !== "independent")
    fail(where, "the first unsupported answer was incorrectly marked as supported");
  if (!run.spanishGuidance)
    fail(where, "the language-access action did not expose the Spanish guidance");
  if (!run.spanishMode)
    fail(where, "the language-access action did not switch the existing language picker");
  if (run.available >= N) {
    if (run.steps.at(-1) !== `${N} / ${N}`)
      fail(where, `${N} right answers read ${run.steps.at(-1)}`);
    if (!run.banner) fail(where, "goal banner did not appear at the goal");
    if (!run.unlocked) fail(where, "mystery challenge did not unlock");
    // It survives a reload and does not celebrate twice.
    await page.reload({ waitUntil: "load" });
    await page.waitForFunction("typeof hwRenderGoal === 'function'");
    await openAllTools(page);
    await page.waitForTimeout(900);
    const again = await page.evaluate(() => ({
      text: document.getElementById("progress_text").textContent,
      toast: !document.getElementById("hw_toast").hidden,
      evidenceCount: window.__HW_INSTRUCTIONAL_EVIDENCE__?.events?.length || 0,
    }));
    if (again.text !== `${N} / ${N}`) fail(where, `after reload progress reads ${again.text}`);
    if (again.toast) fail(where, "goal celebrated again after reload");
    if (again.evidenceCount < 4)
      fail(where, "categorical math evidence did not survive save/resume");
    if (!/new problem/i.test(run.transferText))
      fail(where, "an independent success after support did not route to transfer feedback");
  }

  // Reset is an in-page bilingual dialog, never a native one.
  let nativeDialog = false;
  page.on("dialog", (d) => {
    nativeDialog = true;
    d.dismiss();
  });
  await page.evaluate(() => window.resetWorksheet());
  await page.waitForTimeout(150);
  if (nativeDialog) fail(where, "reset opened a native dialog");
  if (!(await page.locator("#hw_dialog[open]").count()))
    fail(where, "reset did not open the in-page dialog");

  for (const e of errors.filter((m) => !IGNORED_CONSOLE.some((re) => re.test(m))))
    fail(where, `console error: ${e.slice(0, 120)}`);
  await context.close();
}

async function sweepLanguages(browser, lesson) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const { page } = await openPage(context, lesson, "?lang=es");
  if ((await page.evaluate(() => document.documentElement.lang)) !== "es")
    fail(`${lesson} ?lang=es`, "page did not open in Spanish");
  await page.evaluate(() => window.switchHomeworkTab("connect"));
  const small = await page.evaluate(`(${SMALL_TEXT})()`);
  if (small.length) fail(`${lesson} es`, `text under 13px: ${small.join("; ")}`);
  const quick = await openPage(context, lesson, "?route=quick");
  const goal = await quick.page.evaluate(() => window.hwGoalSnapshot().goal);
  if (goal !== N) fail(`${lesson} quick`, `Today's mission goal is ${goal}, not ${N}`);
  await context.close();
}

/** The shared family game offers two complete routes and resumes the selected route. */
async function sweepGameModes(browser) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  try {
    const { page, errors } = await arrive(context, "6-1", "?play=1");
    const dialog = page.locator("#fg_game[open]");
    await page.waitForTimeout(1500);
    if (!(await dialog.isVisible())) {
      const state = await page.evaluate(() => ({
        url: location.href,
        hero: !!document.querySelector(".hw-hero .hw-lab-start"),
        launcher: !!document.querySelector("[data-fg-open]"),
        studio: !!document.querySelector("#fg_game"),
        modules: performance
          .getEntriesByType("resource")
          .map((entry) => entry.name)
          .filter((name) => name.includes("family-studio")),
      }));
      throw new Error(`family game did not open: ${JSON.stringify({ state, errors })}`);
    }
    await dialog.waitFor();
    const quick = dialog.getByRole("button", { name: /Quick game/ });
    const full = dialog.getByRole("button", { name: /Full game/ });
    const progress = dialog.getByRole("progressbar");
    await quick.waitFor();
    const modeAndActions = await page.evaluate(() => {
      const modeEl = document.querySelector('.fg-mode[data-quick="false"]');
      const mode = modeEl?.getBoundingClientRect();
      const actions = document.querySelector("#fg_game .fg-actions")?.getBoundingClientRect();
      return {
        modeBottom: mode?.bottom,
        actionsTop: actions?.top,
        actionsBottom: actions?.bottom,
        inDecisionPanel: !!modeEl?.closest(".fg-actions"),
        viewport: innerHeight,
      };
    });
    assert.ok(
      modeAndActions.inDecisionPanel &&
        modeAndActions.modeBottom <= modeAndActions.actionsBottom &&
        modeAndActions.actionsBottom <= modeAndActions.viewport,
      `game length choice is outside the fixed decision panel: ${JSON.stringify(modeAndActions)}`,
    );
    await page.setViewportSize({ width: 1280, height: 768 });
    const desktopMode = await page.evaluate(() => {
      const modeEl = document.querySelector('.fg-mode[data-quick="false"]');
      const mode = modeEl?.getBoundingClientRect();
      const actions = document.querySelector("#fg_game .fg-actions")?.getBoundingClientRect();
      return {
        modeBottom: mode?.bottom,
        actionsBottom: actions?.bottom,
        inDecisionPanel: !!modeEl?.closest(".fg-actions"),
        viewport: innerHeight,
      };
    });
    assert.ok(
      desktopMode.inDecisionPanel &&
        desktopMode.modeBottom <= desktopMode.actionsBottom &&
        desktopMode.actionsBottom <= desktopMode.viewport,
      `desktop game length choice is outside the fixed decision panel: ${JSON.stringify(desktopMode)}`,
    );
    await page.setViewportSize({ width: 390, height: 844 });
    assert.equal(await progress.getAttribute("aria-valuemax"), "6");
    await quick.click();
    assert.equal(await quick.getAttribute("aria-pressed"), "true");
    assert.equal(await progress.getAttribute("aria-valuemax"), "5");
    await full.click();
    assert.equal(await full.getAttribute("aria-pressed"), "true");
    assert.equal(await progress.getAttribute("aria-valuemax"), "6");
    await dialog.locator('.fg-lang__b[data-mode="es"]').click();
    assert.equal(
      await dialog.locator(".fg-mode-picker").getAttribute("aria-label"),
      "Elige la duración del juego",
    );
    assert.equal(await dialog.getByRole("button", { name: /^Juego corto/ }).count(), 1);
    assert.equal(await progress.getAttribute("aria-label"), "Progreso del juego");
    await dialog.locator('.fg-lang__b[data-mode="en"]').click();
    await quick.click();
    await dialog.getByRole("button", { name: "Just me tonight" }).click();
    assert.equal(await progress.getAttribute("aria-valuenow"), "2");
    const width = await page.evaluate(() => ({
      client: document.documentElement.clientWidth,
      scroll: document.documentElement.scrollWidth,
    }));
    assert.equal(width.scroll, width.client, `mobile game overflowed: ${JSON.stringify(width)}`);
    await dialog.getByRole("button", { name: /Close the game/ }).click();
    await page.goto(`${origin}/lessons/6-1/homework.html?play=1`, { waitUntil: "load" });
    await page.waitForFunction(
      liveBase
        ? "typeof hwRenderGoal === 'function'"
        : "typeof hwRenderGoal === 'function' && document.body.dataset.homeworkRoute",
    );
    await dialog.waitFor();
    assert.equal(await progress.getAttribute("aria-valuemax"), "5");
    assert.equal(await progress.getAttribute("aria-valuenow"), "2");
    assert.equal(
      await page.evaluate(() =>
        document.querySelector("#fg_game .fg-bar").getAttribute("aria-label").includes("<span"),
      ),
      false,
    );
    for (const error of errors.filter((message) => !IGNORED_CONSOLE.some((re) => re.test(message))))
      fail("6-1 game flow", `console error: ${error.slice(0, 120)}`);
  } finally {
    await context.close();
  }
}

// The mission is one path: every stage has one next action, and Continue moves exactly one stage.
async function sweepStops(browser, lesson) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const { page } = await openPage(context, lesson);
  const where = `${lesson} @390 stops`;
  const order = ["connect", "explore", "check", "improve", "done"];
  const tabs = await page.evaluate(() =>
    [...document.querySelectorAll(".homework-tab-btn")].map((b) => b.dataset.tab),
  );
  if (tabs.join() !== order.join()) fail(where, `stage rail reads ${tabs.join()}`);
  await page.evaluate(() => window.switchHomeworkTab("connect"));
  for (const id of ["connect", "explore"]) {
    const here = await page.evaluate(() => document.body.dataset.activeTab);
    if (here !== id) fail(where, `expected ${id}, on ${here}`);
    const shown = await page.evaluate(
      () => [...document.querySelectorAll("[data-tab-panel]")].filter((p) => !p.hidden).length,
    );
    if (shown !== 1) fail(where, `${shown} stages show at once on ${id}`);
    // The Learning Lab's Continue button walks the steps of a stage, then moves to the next stage.
    for (
      let i = 0;
      i < 14 && (await page.evaluate(() => document.body.dataset.activeTab)) === id;
      i++
    )
      await page
        .locator(
          ".homework-panel:not([hidden]) .hw-lab-nav [data-lab=next]:visible, [data-tab-panel]:not([hidden]) .hw-lab-nav [data-lab=next]:visible",
        )
        .first()
        .click();
  }
  const stop = await page.evaluate(() => document.body.dataset.activeTab);
  if (stop !== "check") fail(where, `Next from Try Together landed on ${stop}, not check`);
  // Later stops have Back; it returns, and the progress reads Not started before any attempt.
  await page
    .locator("[data-tab-panel]:not([hidden]) .hw-lab-nav [data-lab=back]")
    .first()
    .waitFor({ state: "attached" });
  await page.evaluate(() => window.switchHomeworkTab("check"));
  const progress = await page.locator("#progress_text").textContent();
  if (progress.trim() !== "Not started")
    fail(where, `progress reads "${progress}" before any attempt`);
  for (
    let i = 0;
    i < 14 && (await page.evaluate(() => document.body.dataset.activeTab)) === "check";
    i++
  )
    await page
      .locator("[data-tab-panel]:not([hidden]) .hw-lab-nav [data-lab=back]:visible")
      .first()
      .click();
  if ((await page.evaluate(() => document.body.dataset.activeTab)) === "check")
    fail(where, "Back did not leave the Practice stop");
  // The Learning-supports icon lives in the tracker row, not floating over the page.
  const launcher = await page.evaluate(() => {
    const el = document.querySelector(".ls-launcher");
    return el ? getComputedStyle(el).position : "missing";
  });
  if (launcher === "fixed") fail(where, "the Learning-supports icon is still a fixed overlay");
  await context.close();
}

/** EN·ES prints every line twice, so its first screen is measured on its own. */
async function checkBilingualStart(context, lesson) {
  const { page } = await arrive(context, lesson, "?lang=bilingual");
  // A wrong ?lang value falls back to English, which would pass without testing anything.
  if (!(await page.locator("body.lang-mode-bilingual").count()))
    fail(`${lesson} EN·ES`, "the page did not open in both languages");
  for (const [width, height] of [
    [1280, 800],
    [1366, 650],
    [390, 664],
  ]) {
    await page.setViewportSize({ width, height });
    const bottom = (await startBox(page))?.bottom;
    if (!(bottom <= height))
      fail(
        `${lesson} EN·ES @${width}x${height}`,
        `the Start button ends ${Math.round(bottom)}px down`,
      );
  }
  // What the first screen leaves out comes back with the lesson tools.
  const left = page.locator(".hw-hero .fm-eyebrow, .hw-session-banner");
  await openAllTools(page);
  for (const part of await left.all())
    if (!(await part.isVisible()))
      fail(`${lesson} EN·ES`, "a heading row stays hidden under All lesson tools");
  await page.close();
}

async function sweepDesktop(browser, lesson) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const { page } = await arrive(context, lesson);
  // Laptops and Chromebooks: the route choice and Start are on the first screen (button bottom <= 700px).
  const startBottom = (await startBox(page))?.bottom;
  if (!(startBottom <= 700))
    fail(
      `${lesson} @1280`,
      `the Start button ends ${Math.round(startBottom)}px down; keep it within 700px`,
    );
  // A "Math at the table" page must also fit the shorter windows families really have:
  // a Chromebook inside the browser, and a phone with its bars showing.
  if (await page.locator("#family_table").count()) {
    for (const [width, height] of [
      [1366, 650],
      [390, 664],
    ]) {
      await page.setViewportSize({ width, height });
      const bottom = (await startBox(page))?.bottom;
      if (!(bottom <= height))
        fail(`${lesson} @${width}x${height}`, `the Start button ends ${Math.round(bottom)}px down`);
    }
    await page.setViewportSize({ width: 1280, height: 800 });
    await checkBilingualStart(context, lesson);
  }
  await openAllTools(page);
  for (const tab of ["connect", "check", "done"]) {
    await page.evaluate((t) => window.switchHomeworkTab(t), tab);
    await page.waitForTimeout(100);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (overflow > 1) fail(`${lesson} @1280 ${tab}`, `horizontal scroll by ${overflow}px`);
  }

  // Case File: spans both columns of the stop and uses both sides of its own card.
  await page.evaluate(() => window.switchHomeworkTab("connect"));
  await page.waitForTimeout(100);
  // The Learning Lab shows one step at a time; measure the Case File with every step shown.
  await page.evaluate(() =>
    document.querySelectorAll("[data-lab-off]").forEach((el) => el.removeAttribute("data-lab-off")),
  );
  const cf = await page.evaluate(() => {
    const card = document.getElementById("hw_case");
    if (!card) return null;
    const disclosure = card.closest("details");
    if (disclosure) disclosure.open = true;
    const box = (el) => el.getBoundingClientRect();
    const left = card.querySelector(".cf-left");
    const right = card.querySelector(".cf-right");
    const panel = document.getElementById("hw_panel_connect");
    return {
      span: box(card).width / box(panel).width,
      sideBySide: box(right).left > box(left).left + 120,
      rightText: right.textContent.trim().length,
      leftText: left.textContent.trim().length,
    };
  });
  if (!cf) fail(`${lesson} @1280`, "Connect stop has no Case File");
  else {
    if (cf.span < 0.85)
      fail(`${lesson} @1280`, `Case File spans only ${Math.round(cf.span * 100)}% of the stop`);
    if (!cf.sideBySide) fail(`${lesson} @1280`, "Case File columns are not side by side");
    if (!cf.rightText || !cf.leftText) fail(`${lesson} @1280`, "Case File has an empty side");
  }

  // The sidebar is the six-stage mission: no second list of sections under Connect.
  const railStages = await page.locator(".homework-tab-bar .homework-tab-btn").count();
  if (railStages !== 5) fail(`${lesson} @1280`, `sidebar lists ${railStages} steps, not 5`);
  if (await page.locator("#hw_sub_connect, #hw_sub_learn").count())
    fail(`${lesson} @1280`, "a second section list competes with the stage rail");

  // Click-to-enlarge: a graphic opens in the lightbox; Escape closes it and focus returns.
  await page.evaluate(() => {
    for (const d of document.querySelectorAll("#hw_panel_connect details.fp-optional"))
      d.open = true;
  });
  const caseGfx = page.locator("#hw_case svg.cf-tag, #hw_case svg.cf-line").first();
  // The older big-idea picture sits in the optional "More ways to see it" fold; a family opens it first.
  await page.evaluate(() => {
    for (const d of document.querySelectorAll("#hw_panel_explore details.fp-optional"))
      d.open = true;
  });
  const exploreGfx = page.locator("#hw_panel_explore .concept-visual-wrap svg").first();
  const inCase = (await caseGfx.count()) > 0;
  const gfx = inCase ? caseGfx : exploreGfx;
  if (await gfx.count()) {
    await page.evaluate((id) => window.switchHomeworkTab(id), inCase ? "connect" : "explore");
    // The Learning Lab shows one step of a stage at a time; show them all so the graphic can be reached.
    await page.evaluate(() =>
      document
        .querySelectorAll("[data-lab-off]")
        .forEach((el) => el.removeAttribute("data-lab-off")),
    );
    await gfx.scrollIntoViewIfNeeded();
    await gfx.click();
    const opened = await page.locator(".hw-lightbox-dialog[open]").count();
    if (!opened) fail(`${lesson} @1280`, "clicking a graphic did not open the lightbox");
    else {
      await page.keyboard.press("Escape");
      await page.waitForTimeout(50);
      if (await page.locator(".hw-lightbox-dialog[open]").count())
        fail(`${lesson} @1280`, "Escape did not close the lightbox");
    }
  }
  await context.close();
}

const investigationFixtures = [
  {
    lesson: "3-8",
    lang: "en",
    world: "example",
    amount: "8",
    observation: /Pack B \$1.125/,
    inputs: ["3/2", "2"],
    choices: [0, 2],
  },
  {
    lesson: "4-4-part2",
    lang: "es",
    world: "household",
    amount: "45",
    observation: /ahorras \$9 y pagas \$36/,
    inputs: ["34", "15", "6", "5"],
    choices: [],
  },
  {
    lesson: "6-6",
    lang: "es",
    world: "example",
    amount: "4",
    observation: /dan 14/,
    inputs: [],
    choices: [1],
  },
];

async function sweepFamilyInvestigation(browser, fixture) {
  const { lesson, lang, world, amount, observation, inputs, choices } = fixture;
  const touch = world === "household";
  const context = await browser.newContext({
    viewport: touch ? { width: 390, height: 844 } : { width: 1280, height: 800 },
    isMobile: touch,
    hasTouch: touch,
    permissions: ["clipboard-read", "clipboard-write"],
  });
  try {
    const { page: homework } = await openPage(context, lesson, `?lang=${lang}`);
    await homework.evaluate(() => window.switchHomeworkTab("done"));
    const before = await homework.evaluate(() => window.hwGoalSnapshot());
    await homework.locator(".fp-more > summary").click();
    const link = homework.locator(
      `[data-family-investigation] [data-family-world="${world}"].lang-${lang}`,
    );
    assert.equal(await link.getAttribute("target"), "_blank");
    const [studio] = await Promise.all([
      context.waitForEvent("page"),
      touch ? link.tap() : link.press("Enter"),
    ]);
    await studio.locator("#family-return").waitFor();
    assert.deepEqual(
      [...new URL(studio.url()).searchParams],
      [
        ["lesson", lesson],
        ["world", world],
        ["lang", lang],
      ],
    );
    assert.equal(await studio.locator("html").getAttribute("lang"), lang);
    assert.equal(
      await studio.locator(`[data-world="${world}"]`).getAttribute("aria-pressed"),
      "true",
    );
    assert.equal(
      await studio.locator("#family-return").getAttribute("href"),
      `/lessons/${lesson}/homework.html?lang=${lang}`,
    );
    assert.equal(await studio.evaluate(() => window.opener), null);
    assert.ok(await studio.locator("#result").isHidden());
    assert.ok(await studio.locator("#family-transfer").isHidden());
    await studio.evaluate(() => {
      window.investigationEvents = [];
      for (const name of ["family-math-complete", "lesson-complete", "activity-complete"]) {
        document.addEventListener(name, () => window.investigationEvents.push(name));
      }
    });
    const assignmentStorage = () =>
      studio.evaluate(() =>
        Object.entries(localStorage).filter(([k]) => !k.startsWith("ewl-family-investigation-v1:")),
      );
    const beforeStorage = await assignmentStorage();
    if (!liveBase) await context.setOffline(true);

    const prediction = studio.locator("#prediction-options input").nth(touch ? 0 : 1);
    if (touch) await prediction.locator("..").tap();
    else await prediction.press("Space");
    const amountField = studio.locator("#family-amount");
    await amountField.fill("");
    await studio.locator("#test").press("Enter");
    assert.equal(await amountField.getAttribute("aria-invalid"), "true");
    assert.ok(await studio.locator("#result").isHidden());
    assert.ok(await amountField.evaluate((el) => document.activeElement === el));
    await studio.locator("#family-reset-amount").press("Enter");
    assert.equal(await amountField.getAttribute("aria-invalid"), null);
    await studio.locator("#test").press("Enter");
    assert.ok(await studio.locator("#family-model-current table").isVisible());
    if (touch)
      assert.match(await studio.locator("#test-status").innerText(), /mismo precio original/);
    if (lesson === "6-6") {
      assert.equal(
        await studio.locator("#family-model-current .curiosity-tile-groups > li").count(),
        2,
      );
      assert.match(
        await studio.locator("#family-reasoning").innerText(),
        /demuestra la equivalencia/,
      );
    }
    await amountField.fill(amount);
    assert.match(await studio.locator("#family-observation").textContent(), observation);
    assert.ok(await studio.locator("#family-model-before table").isVisible());
    assert.ok(await studio.locator("#family-model-current table").isVisible());
    assert.ok(await studio.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));

    // The studio shows one step at a time: go on to Explain, then Replay, the way a family does.
    await studio.locator("#step-next").press("Enter");
    const transfer = studio.locator("#family-transfer-task");
    for (const [i, value] of inputs.entries())
      await transfer.locator("input:not([type=radio])").nth(i).fill(value);
    for (const i of choices) await transfer.locator("input[type=radio]").nth(i).press("Space");
    await transfer.locator("button[type=submit]").press("Enter");
    if (touch) {
      assert.match(await transfer.innerText(), /Mira otra vez/);
      assert.match(await transfer.innerText(), /precio original/i);
      assert.equal(await transfer.getByRole("button", { name: /otros números/ }).count(), 0);
    } else {
      assert.match(
        await transfer.innerText(),
        lang === "es" ? /comprobación coincide/ : /check matches/,
      );
    }

    await studio.locator("#say").fill("PRIVATE SYNTHETIC MARKER");
    await studio.locator("#step-next").press("Enter");
    await studio.locator("#make-replay").press("Enter");
    assert.match(await studio.locator("#replay-card").innerText(), /PRIVATE SYNTHETIC MARKER/);
    await studio.locator("#make-family-recap").press("Enter");
    assert.ok(
      await studio.locator("#family-recap-title").evaluate((el) => document.activeElement === el),
    );
    const recap = studio.locator("#family-recap");
    assert.match(await recap.innerText(), lang === "es" ? /sin pantalla/ : /away from the screen/);
    assert.ok((await recap.innerText()).includes(`→ ${amount}`));
    assert.doesNotMatch(await recap.innerText(), /PRIVATE|score\s*:\s*|calificación\s*:\s*/i);
    await studio.locator("#family-recap-copy").press("Enter");
    const copied = await studio.evaluate(() => navigator.clipboard.readText());
    assert.match(
      copied,
      lang === "es" ? /Resumen para conversar en familia/ : /Family conversation recap/,
    );
    assert.doesNotMatch(copied, /PRIVATE|score\s*:\s*|calificación\s*:\s*/i);

    // Capture the explicit family-only print surface in Chromium.
    await studio.evaluate(() => {
      window.print = () => {};
    });
    await studio.locator("#family-recap-print").press("Enter");
    await studio.emulateMedia({ media: "print" });
    assert.ok(await recap.isVisible());
    assert.ok(await studio.locator("#replay-card").isHidden());
    assert.ok(await studio.locator("#family-recap-print").isHidden());
    const pdf = await studio.pdf();
    assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
    assert.equal(await studio.evaluate(() => window.investigationEvents.length), 0);
    assert.deepEqual(await homework.evaluate(() => window.hwGoalSnapshot()), before);
    assert.deepEqual(await assignmentStorage(), beforeStorage);
    assert.doesNotMatch(
      await studio.evaluate(() => JSON.stringify(localStorage)),
      /PRIVATE SYNTHETIC MARKER/,
    );

    if (!liveBase) await context.setOffline(false);
    await studio.emulateMedia({ media: "screen" });
    await studio.reload();
    await studio.locator("#family-return").waitFor();
    assert.equal(await studio.locator("#family-amount").inputValue(), amount);
    assert.match(await studio.locator("#family-observation").textContent(), observation);
    assert.equal(await studio.locator("#say").inputValue(), "");
    await studio.locator("#reset").press("Enter");
    await studio.locator("#reset").press("Enter");
    assert.ok(await studio.locator("#choose").isVisible());
    await studio.locator('.steps a[href="#predict"]').press("Enter");
    assert.ok(await studio.locator("#result").isHidden());
    await studio.locator('.steps a[href="#replay"]').press("Enter");
    await studio.locator("#make-family-recap").press("Enter");
    assert.match(
      await studio.locator("#family-recap").innerText(),
      lang === "es" ? /estrategia para probar/ : /strategy to try/,
    );
    await studio.close();

    // A malformed local snapshot does not stop a valid direct launch.
    const broken = await context.newPage();
    await broken.addInitScript(
      ({ lesson, world }) => {
        const canonical = lesson.replace(/-part2$/, "");
        window.localStorage.setItem(`ewl-family-investigation-v1:${canonical}:${world}`, "{]");
      },
      { lesson, world },
    );
    await broken.goto(await link.evaluate((a) => a.href));
    await broken.locator("#family-return").waitFor();
    assert.ok(await broken.locator("#result").isHidden());
    await broken.close();

    if (touch) {
      const blocked = await context.newPage();
      await blocked.addInitScript(() => {
        for (const method of ["getItem", "setItem", "removeItem"]) {
          const original = Storage.prototype[method];
          Storage.prototype[method] = function (key, ...args) {
            if (String(key).startsWith("ewl-family-investigation-v1:")) {
              throw new DOMException("Storage blocked", "SecurityError");
            }
            return original.call(this, key, ...args);
          };
        }
      });
      await blocked.goto(await link.evaluate((a) => a.href));
      await blocked.locator("#family-return").waitFor();
      await blocked.locator("#prediction-options input").nth(1).press("Space");
      await blocked.locator("#test").press("Enter");
      assert.ok(await blocked.locator("#family-model-current table").isVisible());
      await blocked.close();
    }
  } finally {
    await context.close();
  }
}

async function sweepFamilyInvestigationFallback(browser) {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await page.goto(`${origin}/curriculum/family-connections/math-studio/?lesson=5-4&lang=es`);
    await page.locator('[data-world="garden"][aria-pressed="true"]').waitFor();
    assert.ok(await page.locator("#family-return").isHidden());
    await page.locator("#step-next").press("Enter");
    await page.locator('#prediction-options input[value="more"]').press("Space");
    await page.locator("#amount").press("ArrowRight");
    await page.locator("#test").press("Enter");
    assert.match(await page.locator("#equation").innerText(), /4 m × 4 m = 16 m²/);
  } finally {
    await context.close();
  }
}

try {
  for (const lesson of gameOnly ? [] : lessons) {
    await sweepPhone(browser, lesson);
    await sweepLanguages(browser, lesson);
    await sweepStops(browser, lesson);
    await sweepDesktop(browser, lesson);
    process.stdout.write(`  ${lesson} ✓\n`);
  }
  await sweepGameModes(browser);
  process.stdout.write("  family game modes + resume ✓\n");
  for (const fixture of gameOnly ? [] : investigationFixtures) {
    if (only && !lessons.includes(fixture.lesson)) continue;
    await sweepFamilyInvestigation(browser, fixture);
    process.stdout.write(`  ${fixture.lesson} family investigation ✓\n`);
  }
  if (!gameOnly) await sweepFamilyInvestigationFallback(browser);
} finally {
  await browser.close();
  server.close();
}

if (problems.length) {
  console.error(`\nFAIL verify-family-experience-browser: ${problems.length} problem(s)`);
  for (const p of problems.slice(0, 200)) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(
  gameOnly
    ? "\nPASS verify-family-experience-browser: family game modes + saved resume"
    : `\nPASS verify-family-experience-browser: ${lessons.length} lesson(s), phone + Spanish + mission + desktop`,
);

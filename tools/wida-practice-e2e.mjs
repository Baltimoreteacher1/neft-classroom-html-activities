#!/usr/bin/env node
// WIDA Practice Tests in a real browser, driven the way a student drives them (src/wida/, WIDA-PRACTICE.md).
// Serves the source tree. Checks: the Student Hub card, the hub, a full Listening and Reading run through the
// adaptive route (Next stays off until Play/answer, no Back), Speaking with a fake microphone (mic check, model
// student, one recording per task), Writing (type, review, submit), the report (levels, ratings), the K
// one-to-one practice, axe (serious/critical) on each surface, 390px overflow, and console errors.
// Usage: node tools/wida-practice-e2e.mjs [cluster]   (default 6-8; SHOTS=<dir> saves screenshots)
import { createReadStream, existsSync, mkdirSync, statSync } from "node:fs";
import http from "node:http";
import { extname, join } from "node:path";
import { REPO_ROOT } from "./lib/access-lab-content.mjs";

let chromium;
let AxeBuilder;
try {
  ({ chromium } = await import("playwright"));
  AxeBuilder = (await import("@axe-core/playwright")).default;
} catch {
  console.warn("wida-practice-e2e: SKIP — playwright or axe is not installed.");
  process.exit(process.env.CI ? 1 : 3);
}

const CLUSTER = process.argv[2] || "6-8";
const SHOTS = process.env.SHOTS || "";
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".mp3": "audio/mpeg",
  ".wasm": "application/wasm",
};

function serve() {
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    let file = join(REPO_ROOT, p.endsWith("/") ? `${p}index.html` : p);
    if (!existsSync(file) || statSync(file).isDirectory()) {
      if (p.startsWith("/access-practice-lab/") && !/\.[a-z0-9]+$/i.test(p))
        file = join(REPO_ROOT, "access-practice-lab/index.html");
      else {
        res.writeHead(404);
        return res.end();
      }
    }
    res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
    createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, () => resolve(server)));
}

const failures = [];
const ok = (cond, msg) => {
  if (!cond) failures.push(msg);
  console.log(`${cond ? "PASS" : "FAIL"} ${msg}`);
};

// Headless speech never ends on its own: make every utterance finish quickly, so Play works as on a device.
const SPEECH_STUB = () => {
  const synth = {
    speaking: false,
    pending: false,
    paused: false,
    getVoices: () => [],
    addEventListener() {},
    removeEventListener() {},
    cancel() {},
    pause() {},
    resume() {},
    speak(u) {
      setTimeout(() => u.onstart?.({}), 5);
      setTimeout(() => u.onend?.({}), 40);
    },
  };
  Object.defineProperty(window, "speechSynthesis", { value: synth, configurable: true });
  localStorage.setItem("accessPracticeLab:v1:prefs", JSON.stringify({ voiceURI: "device" }));
};

async function axe(page, label) {
  const r = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  const bad = r.violations.filter((v) => ["serious", "critical"].includes(v.impact));
  ok(
    !bad.length,
    `${label}: axe serious/critical = ${bad.length}${bad.length ? ` (${bad.map((v) => `${v.id}×${v.nodes.length}`).join(", ")})` : ""}`,
  );
}
async function noOverflow(page, label) {
  const w = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  ok(w <= 1, `${label}: no horizontal overflow at ${page.viewportSize().width}px (${w}px)`);
}
async function shot(page, name) {
  if (SHOTS) await page.screenshot({ path: join(SHOTS, `${name}.png`) });
}

/** Drive a routed domain to its done screen. Returns { items, sawLockedNext, routeLevels }. */
async function runRouted(page, pickRight) {
  let items = 0;
  let sawLockedNext = 0;
  for (let guard = 0; guard < 220; guard += 1) {
    if (await page.locator(".wt-done").count()) return { items, sawLockedNext };
    const next = page.locator("[data-wt-next]");
    await next.waitFor({ state: "attached" });
    const play = page.locator("[data-wt-play]:not([disabled])");
    if (await play.count()) {
      if (await next.isDisabled()) sawLockedNext += 1;
      await play.first().click();
      await page.waitForFunction(() => !document.querySelector(".wt-play.is-playing"), null, {
        timeout: 15000,
      });
    }
    const choices = page.locator(".wt-choice input");
    if (await choices.count()) {
      if (await next.isDisabled()) sawLockedNext += 1;
      const n = await choices.count();
      const idx = pickRight ? 0 : n - 1;
      await page.locator(".wt-choice").nth(idx).click();
      items += 1;
    }
    await page.waitForFunction(() => !document.querySelector("[data-wt-next]")?.disabled, null, {
      timeout: 10000,
    });
    if (guard === 4) await shot(page, `${CLUSTER}-routed-item`);
    const before = await page.locator(".wt-stage").innerHTML();
    await next.click();
    await page.waitForFunction(
      (b) => document.querySelector(".wt-stage")?.innerHTML !== b,
      before,
      { timeout: 10000 },
    );
  }
  return { items, sawLockedNext };
}

let server = null;
let BASE = process.env.BASE;
if (!BASE) {
  server = await serve();
  BASE = `http://localhost:${server.address().port}`;
}
const LAB = `${BASE}/access-practice-lab`;
let browser;
try {
  browser = await chromium.launch({
    ...(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {}),
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
      "--autoplay-policy=no-user-gesture-required",
    ],
  });
  const context = await browser.newContext({
    viewport: { width: 1366, height: 900 },
    permissions: ["microphone"],
  });
  await context.addInitScript(SPEECH_STUB);
  // Recorded clips play in real time (a script runs a minute or more); the e2e drives the flow with the fast
  // speech stub instead. Real clip playback is checked separately against production.
  await context.route(/\/audio\/[0-9a-f]{32}\.(mp3|marks\.json|dialogue\.json)/, (r) => r.abort());
  const page = await context.newPage();
  const errors = [];
  // web-vitals is a bare specifier Vite resolves at build time; the source tree cannot load it (not a WIDA error).
  page.on(
    "pageerror",
    (e) => /web-vitals/.test(e.message) || errors.push(`pageerror: ${e.message}`),
  );
  page.on("console", (m) => {
    if (m.type() === "error" && !/favicon|Failed to load resource.*(404|net::ERR)/i.test(m.text()))
      errors.push(m.text());
  });

  // 1. Student Hub card
  const band = CLUSTER === "4-5" ? "4-5" : CLUSTER;
  await page.goto(`${LAB}/students?pick=${band}`);
  const card = page.locator("[data-student-door='wida-tests']");
  await card.waitFor({ timeout: 15000 });
  ok(
    (await card.getAttribute("href")).includes(`/wida-tests?cluster=${CLUSTER}`),
    "Student Hub shows the WIDA Practice Tests card for the grade",
  );
  await shot(page, `${CLUSTER}-student-hub`);

  // 2. Hub
  await page.goto(`${LAB}/wida-tests?cluster=${CLUSTER}`);
  await page.locator(".wh-domain").first().waitFor();
  ok((await page.locator(".wh-domain").count()) === 4, "hub lists the four tests in order");
  await axe(page, "hub");
  await shot(page, `${CLUSTER}-hub`);

  // 3. Listening (strong) and Reading (weak) through the adaptive route
  await page.goto(`${LAB}/wida-test/${CLUSTER}/listening`);
  await page.locator(".wt-app").waitFor();
  ok(!(await page.locator("[data-wt-back]").isVisible()), "Listening has no Back button");
  await axe(page, "listening directions");
  const L = await runRouted(page, true);
  ok(L.items >= 18, `Listening answered ${L.items} questions (route 18–24 + practice)`);
  ok(L.sawLockedNext > 3, `Next stayed off until Play/answer on ${L.sawLockedNext} screens`);
  await page.goto(`${LAB}/wida-test/${CLUSTER}/reading`);
  await page.locator(".wt-app").waitFor();
  await page.locator("[data-wt-next]").click();
  await page.locator(".wt-choice").first().waitFor();
  await axe(page, "reading practice item");
  const R = await runRouted(page, false);
  ok(R.items >= 20, `Reading answered ${R.items} questions`);

  // 4. Report after L and R: levels and the tier they imply
  await page.goto(`${LAB}/wida-test/${CLUSTER}/report`);
  await page.locator(".wr-card").first().waitFor();
  const levels = await page.locator(".wr-level strong").allTextContents();
  ok(levels.length >= 2, `report shows practice levels (${levels.join(", ")})`);
  await axe(page, "report");

  // 5. Speaking with the fake microphone
  await page.goto(`${LAB}/wida-test/${CLUSTER}/speaking`);
  await page.locator(".wt-app").waitFor();
  await page.locator("[data-wt-next]").click();
  await page.locator("[data-mic-record]").click();
  await page.waitForTimeout(3500);
  await page
    .locator("[data-mic-record]")
    .click()
    .catch(() => {});
  await page
    .locator("[data-mic-ok], [data-wt-next]:not([disabled])")
    .first()
    .waitFor({ timeout: 15000 });
  const micOk = page.locator("[data-mic-ok]:not([disabled])");
  ok((await micOk.count()) > 0, "microphone check filled stars and offered I Heard My Recording");
  if (await micOk.count()) await micOk.click();
  await page.locator(".wt-speak").first().waitFor({ timeout: 10000 });
  let tasks = 0;
  for (let guard = 0; guard < 60; guard += 1) {
    if (await page.locator(".wt-done").count()) break;
    const play = page.locator("[data-wt-play]:not([disabled])");
    if (await play.count()) {
      await play.first().click();
      await page.waitForFunction(() => !document.querySelector(".wt-play.is-playing"), null, {
        timeout: 15000,
      });
    }
    const rec = page.locator("[data-rec-btn]");
    if (await rec.count()) {
      await page.waitForFunction(() => !document.querySelector("[data-rec-btn]")?.disabled, null, {
        timeout: 10000,
      });
      if (tasks === 0) await shot(page, `${CLUSTER}-speaking-turn`);
      await rec.click();
      await page.waitForTimeout(1200);
      await rec.click();
      await page.locator(".wt-rec-finished").waitFor();
      ok(
        !(await page.locator("[data-rec-btn]").count()),
        "a finished recording cannot be re-recorded",
      );
      tasks += 1;
    }
    await page.waitForFunction(() => !document.querySelector("[data-wt-next]")?.disabled, null, {
      timeout: 10000,
    });
    const before = await page.locator(".wt-stage").innerHTML();
    await page.locator("[data-wt-next]").click();
    await page.waitForFunction(
      (b) => document.querySelector(".wt-stage")?.innerHTML !== b,
      before,
      { timeout: 10000 },
    );
  }
  ok(tasks === 6 || tasks === 3, `Speaking recorded ${tasks} tasks for its tier`);

  // 6. Writing: type, review, submit
  await page.goto(`${LAB}/wida-test/${CLUSTER}/writing`);
  await page.locator(".wt-app").waitFor();
  const taskTotal = Number(
    (await page.locator(".wt-app").innerText()).match(/· (\d+) tasks/)?.[1] || 2,
  );
  ok(taskTotal >= 2, `Writing announces its task count (${taskTotal})`);
  await page.locator("[data-wt-next]").click();
  for (let t = 0; t < taskTotal; t += 1) {
    const ed = page.locator("[data-wt-editor]");
    await ed.click();
    await page.keyboard.type(
      "First, the class made a plan. Then they tested it because they wanted to know.",
    );
    if (t === 0) {
      await page.locator("[data-wt-tool='notepad']").first().click();
      ok(await page.locator(".wt-notepad").isVisible(), "Writing shows the Notepad");
      await shot(page, `${CLUSTER}-writing`);
      await axe(page, "writing task");
      await page.locator(".wt-notepad [data-wt-tool='notepad']").click();
    }
    await page.locator("[data-wt-next]").click();
  }
  ok(
    await page
      .locator(".wt-review")
      .waitFor({ timeout: 10000 })
      .then(
        () => true,
        () => false,
      ),
    "Writing review lists the tasks",
  );
  ok(await page.locator("[data-wt-back]").isVisible(), "Writing allows Back");
  await page.locator("[data-wt-next]").click();
  await page.locator(".wt-done").waitFor();

  // 7. Report: all four domains, Key Language Uses, Next Practice Moves, Writing X-Ray, and rating controls
  await page.goto(`${LAB}/wida-test/${CLUSTER}/report`);
  await page.locator(".wr-card").first().waitFor();
  ok(
    (await page.locator(".wr-klu-list li").count()) > 0,
    "report shows Key Language Uses breakdown",
  );
  ok((await page.locator(".wr-moves-grid li").count()) > 0, "report shows Next Practice Moves");
  ok((await page.locator(".wr-xray").count()) > 0, "report shows Writing Linguistic X-Ray");
  ok(
    (await page.locator("[data-wr-rate]").count()) > 0,
    "report offers Speaking and Writing ratings",
  );
  await page.locator("[data-wr-rate='writing']").first().check();
  await page.waitForTimeout(400);
  await axe(page, "full report");
  await shot(page, `${CLUSTER}-report`);

  // 7b. Hub: mode picker & interactive 2-minute tool sandbox
  await page.goto(`${LAB}/wida-tests?cluster=${CLUSTER}`);
  await page.locator("[data-wida-mode='coach']").click();
  ok(
    (await page.locator("[data-wida-mode='coach']").getAttribute("aria-pressed")) === "true",
    "hub switches cleanly to Coach Mode",
  );
  await page.locator("[data-wida-sandbox]").click();
  await page.locator(".wt-sandbox[open]").waitFor();
  await page.locator("[data-sb-hl]").first().click();
  ok(
    (await page.locator("[data-sb-progress]").innerText()).includes("1 / 4"),
    "Tool Sandbox tracks interactive try-it progress",
  );
  await page
    .locator(".wt-sandbox [value='close'], .wt-sandbox button[type='submit']")
    .first()
    .click();
  await page.locator("[data-wida-mode='test']").click();

  // 8. Tools: magnifier, line guide, options, highlighter
  await page.goto(`${LAB}/wida-test/${CLUSTER}/reading`);
  await page.locator(".wt-app").waitFor();
  await page.locator("[data-wt-tool='zoom']").click();
  ok(
    (await page.locator(".wt-app").getAttribute("style"))?.includes("1.5"),
    "Magnifier steps to x1.5",
  );
  await page.locator("[data-wt-tool='line']").click();
  ok(await page.locator(".wt-lineguide").isVisible(), "Line Guide shows");
  await page.locator("[data-wt-tool='options']").click();
  await page.locator("[data-swatch='yellow-blue'] input").check();
  ok(
    (await page.locator(".wt-app").getAttribute("data-contrast")) === "yellow-blue",
    "Color Preferences apply",
  );
  await page.locator("[data-wt-setting='volume']").fill("0.5");
  const savedVolume = await page.evaluate(
    () => JSON.parse(localStorage.getItem("accessPracticeLab:v1:wida:settings") || "{}").volume,
  );
  ok(savedVolume === 0.5, `Volume slider is saved as a number (${savedVolume})`);
  await page.locator(".wt-options [value='close']").click();

  // 8b. Cross Off, Answer Masking and Pause on a real Reading question (Reading is reset to start over).
  await page.evaluate((c) => {
    const key = `accessPracticeLab:v1:wida:${c}`;
    const rec = JSON.parse(localStorage.getItem(key) || "{}");
    if (rec.domains) delete rec.domains.reading;
    localStorage.setItem(key, JSON.stringify(rec));
  }, CLUSTER);
  await page.goto(`${LAB}/wida-test/${CLUSTER}/reading`);
  await page.locator(".wt-app").waitFor();
  for (let i = 0; i < 6 && !(await page.locator(".wt-choice").count()); i += 1) {
    await page.waitForFunction(() => !document.querySelector("[data-wt-next]")?.disabled, null, {
      timeout: 10000,
    });
    await page.locator("[data-wt-next]").click();
    await page.waitForTimeout(300);
  }
  ok((await page.locator(".wt-choice").count()) > 1, "Reading reaches a question with choices");
  await page.locator("[data-wt-tool='cross']").click();
  await page.locator(".wt-choice").first().click();
  await page.keyboard.press("b");
  ok(
    (await page.locator(".wt-choice.is-crossed").count()) === 2,
    "Cross Off marks A (click) and B (key)",
  );
  ok(
    !(await page.locator(".wt-choice input:checked").count()),
    "Crossing off does not choose an answer",
  );
  await page.locator("[data-wt-tool='cross']").click();
  await page.locator("[data-wt-tool='mask']").click();
  await page.mouse.move(2, 2);
  ok(
    (await page
      .locator(".wt-choice-text")
      .first()
      .evaluate((el) => getComputedStyle(el).color)) === "rgba(0, 0, 0, 0)",
    "Answer Masking hides the choices until pointed at",
  );
  await page.locator("[data-wt-tool='mask']").click();
  await page.locator("[data-wt-tool='pause']").click();
  ok(await page.locator(".wt-pause").isVisible(), "Pause covers the test");
  ok(
    await page.locator(".wt-stage").evaluate((el) => Boolean(el.closest("[inert]"))),
    "The covered test is inert while paused",
  );
  await page.keyboard.press("Escape");
  ok(
    !(await page.locator(".wt-pause").isVisible()) &&
      !(await page.locator(".wt-stage").evaluate((el) => Boolean(el.closest("[inert]")))),
    "Escape resumes the test",
  );
  ok(
    (await page.locator(".wt-choice.is-crossed").count()) === 2,
    "Crossed-off answers survive the pause",
  );

  // 9. Phone width
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of [
    `students?pick=${band}`,
    `wida-tests?cluster=${CLUSTER}`,
    `wida-test/${CLUSTER}/report`,
  ]) {
    await page.goto(`${LAB}/${path}`);
    await page.waitForTimeout(800);
    await noOverflow(page, path);
  }
  await page.goto(`${LAB}/wida-test/${CLUSTER}/listening`);
  await page.locator(".wt-app").waitFor();
  await shot(page, `${CLUSTER}-listening-390`);
  await noOverflow(page, "player");

  // 10. Kindergarten one-to-one practice (when its form exists)
  if (existsSync(join(REPO_ROOT, "access-practice-lab/content/wida/K/kinder.json"))) {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(`${LAB}/wida-test/K/kinder`);
    await page.locator(".wk-app").waitFor();
    await axe(page, "kindergarten start");
    let steps = 0;
    for (let guard = 0; guard < 120; guard += 1) {
      const pick = page.locator(".wk-choice");
      if (await pick.count()) await pick.first().click();
      const mark = page.locator("[data-k-mark][data-v='meets']");
      if (await mark.count()) await mark.first().click();
      const ext = page.locator("[data-k-ext]");
      if (await ext.count()) await ext.nth(3).check();
      const next = page.locator("[data-k-next]");
      if ((await page.locator(".wk-levels").count()) > 0) break;
      await next.click();
      steps += 1;
      if (steps === 12) await shot(page, "K-item");
    }
    ok(
      await page.locator(".wk-levels").isVisible(),
      `Kindergarten practice reaches its summary (${steps} steps)`,
    );
  }

  ok(
    !errors.length,
    `no console or page errors${errors.length ? `: ${errors.slice(0, 4).join(" | ")}` : ""}`,
  );
} finally {
  await browser?.close();
  server?.close();
}
console.log(
  failures.length
    ? `\nwida-practice-e2e: ${failures.length} failure(s)`
    : "\nwida-practice-e2e: all checks passed",
);
process.exit(failures.length ? 1 : 0);

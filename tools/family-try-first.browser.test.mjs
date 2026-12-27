// The brief's family target: the first math is at most two taps from the family hub, with the question and an answer
// choice on screen on a small phone. A link without ?start=problem opens the lesson page as it always has.
import assert from "node:assert/strict";
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { chromium } from "playwright";
import { skipExit } from "./lib/skip-exit.mjs";

const ROOT = new URL("../", import.meta.url).pathname;
const MIME = {
  ".css": "text/css",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};
const server = createServer((request, response) => {
  let file = normalize(join(ROOT, decodeURIComponent(new URL(request.url, "http://x").pathname)));
  if (file.startsWith(ROOT) && existsSync(file) && statSync(file).isDirectory())
    file = join(file, "index.html");
  if (!file.startsWith(ROOT) || !existsSync(file)) return response.writeHead(404).end();
  response.setHeader("content-type", MIME[extname(file)] || "application/octet-stream");
  createReadStream(file).pipe(response);
});

let browser;
try {
  browser = await chromium.launch();
} catch (error) {
  skipExit(`no browser: ${error.message.split("\n")[0]}`);
}
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const origin = `http://127.0.0.1:${server.address().port}`;

/** The question in view, and how many of its answer controls are wholly on screen. */
const inView = () => {
  const whole = (el) => {
    const r = el.getBoundingClientRect();
    return r.height > 0 && r.top >= 0 && r.bottom <= window.innerHeight;
  };
  const stem = [...document.querySelectorAll(".problem-section .problem-stem")].find(whole);
  const problem = stem?.closest(".problem-section");
  return {
    problem: problem?.id || null,
    answers: problem
      ? [...problem.querySelectorAll(".mc-option-label, textarea, input[type=text]")].filter(whole)
          .length
      : 0,
    focused: document.activeElement === stem,
  };
};

async function open(path, { width = 375, height = 667, time } = {}) {
  const context = await browser.newContext({
    viewport: { width, height },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  const errors = [];
  // The source tree has no bundler, so a bare `web-vitals` import (Vite resolves it in production) is not a page fault.
  page.on("pageerror", (error) => !/web-vitals/.test(error.message) && errors.push(error.message));
  if (time) await page.clock.setFixedTime(new Date(time));
  await page.goto(`${origin}${path}`, { waitUntil: "load" });
  return { context, page, errors };
}
const settle = (page) =>
  page.waitForFunction(() => document.documentElement.dataset.hwLabRelease !== undefined);

try {
  // 2-1 and 9-1 sit at the ends of the eligible units; 6-8 and 6-10-part2 have the tallest first problems.
  for (const lesson of ["2-1", "6-6", "6-8", "6-10-part2", "9-1"])
    for (const lang of ["en", "es"]) {
      const { context, page, errors } = await open(
        `/lessons/${lesson}/homework.html?lang=${lang}&start=problem`,
      );
      await settle(page);
      await page.waitForTimeout(1500);
      const seen = await page.evaluate(inView);
      assert.equal(seen.problem, "problem_0", `${lesson} ${lang}: problem 1 not on screen`);
      assert.ok(seen.answers >= 1, `${lesson} ${lang}: no answer control on screen`);
      assert.deepEqual(errors, [], `${lesson} ${lang}`);
      await context.close();
    }

  // Optional practice stays outside the lesson's attempts, including after a retry.
  {
    const { context, page, errors } = await open("/lessons/6-8-part4/homework.html");
    await settle(page);
    const card = page.locator("#fs-mstar");
    const choices = card.locator(".ms-choices button");
    const check = card.locator(".ms-body > button");
    await card.locator("summary").click();
    await choices.first().click();
    await check.click();
    assert.ok(await card.locator(".ms-note").innerText());
    await choices.getByText("8", { exact: true }).click();
    await check.click();
    await choices.last().click();
    await check.click();
    assert.ok(await card.locator(".ms-result").isVisible());
    await check.click();
    assert.equal(await page.locator("#hw_panel_check input:checked").count(), 0);
    await page.locator(".hw-lab-start [data-act=startFamilyPath]").click();
    const problem = page.locator("#problem_0");
    await problem.locator(".fs-eliminate summary").press("Enter");
    await problem.locator(".fs-marks button").first().press("Space");
    assert.equal(await problem.locator("[data-crossed]").count(), 1);
    assert.equal(await problem.locator("input:checked").count(), 0);
    await problem.locator(".mc-option-label").first().click();
    assert.equal(await problem.locator("[data-crossed]").count(), 0);
    await problem.locator(".mc-option-label").getByText("50", { exact: true }).click();
    await problem.locator(".btn-check-one").click();
    await problem.locator(".mc-option-label").getByText("5", { exact: true }).click();
    await problem.locator(".btn-check-one").click();
    await page.locator("#hw_tab_improve").click();
    await page.locator(".fs-recall summary").click();
    const reason = page.locator(".fs-reason");
    assert.equal(await reason.textContent(), "");
    await page.locator(".fs-recall button:visible").click();
    assert.match(await reason.innerText(), /GCF is 5/);
    assert.deepEqual(errors, []);
    await context.close();
  }

  // From the hub: the first link plays tonight's game (family-game.browser.test.mjs); the problems are one tap too.
  for (const lang of ["en", "es"]) {
    const { context, page } = await open(`/curriculum/family-connections/?lang=${lang}`, {
      time: "2026-11-13T18:00:00",
    });
    await page.locator('.tonight-actions a[href*="start=problem"]').click();
    await page.waitForURL(/\/homework\.html/);
    await settle(page);
    await page.waitForTimeout(1500);
    const seen = await page.evaluate(inView);
    assert.equal(seen.problem, "problem_0", `hub ${lang}: not on problem 1`);
    assert.ok(seen.answers >= 1, `hub ${lang}: no answer control on screen`);
    await context.close();
  }

  // The second night starts at the first problem not yet solved.
  {
    const { context, page } = await open("/lessons/6-6/homework.html?start=problem");
    await settle(page);
    await page.evaluate(() => {
      const box = document.querySelector("#problem_0 .mc-options[data-correct]");
      box.querySelector(`input[value="${box.dataset.correct}"]`).click();
      document.querySelector("#problem_0 button.btn-check-one").click();
    });
    await page.goto(`${origin}/lessons/6-6/homework.html?start=problem`, { waitUntil: "load" });
    await settle(page);
    await page.waitForTimeout(1500);
    assert.equal((await page.evaluate(inView)).problem, "problem_1", "did not move on");
    await context.close();
  }

  // A slow connection shows the page before the landing script arrives. A family who has already chosen a stop keeps it.
  {
    const context = await browser.newContext({
      viewport: { width: 375, height: 667 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await context.newPage();
    await page.route("**/assets/homework/homework-try-*.js", async (route) => {
      await new Promise((done) => setTimeout(done, 3500));
      await route.continue();
    });
    await page.goto(`${origin}/lessons/6-6/homework.html?start=problem`, { waitUntil: "commit" });
    await page.locator("#hw_tab_explore").tap();
    await page.waitForLoadState("load");
    await page.waitForTimeout(1500);
    assert.equal(
      await page.evaluate(() => document.body.dataset.activeTab),
      "explore",
      "landing overrode a tap",
    );
    assert.equal(
      new URL(page.url()).searchParams.get("start"),
      null,
      "an early tap left the problem-1 link in place",
    );
    await page.reload({ waitUntil: "load" });
    await page.waitForTimeout(1500);
    assert.equal(
      await page.evaluate(() => document.body.dataset.activeTab),
      "explore",
      "a reload undid the early tap",
    );
    await context.close();
  }

  // The page shows before its scripts have all arrived. A family already reading further down is left there.
  {
    const context = await browser.newContext({ viewport: { width: 375, height: 667 } });
    const page = await context.newPage();
    await page.route("**/assets/homework/homework-core-*.js", async (route) => {
      await new Promise((done) => setTimeout(done, 4500));
      await route.continue();
    });
    await page.goto(`${origin}/lessons/6-6/homework.html?start=problem`, { waitUntil: "commit" });
    await page.waitForFunction(() => document.documentElement?.dataset.hwLabRelease !== undefined);
    await page.mouse.move(180, 400);
    await page.mouse.wheel(0, 500);
    await page.waitForLoadState("load");
    await page.waitForTimeout(1500);
    assert.notEqual(
      await page.evaluate(() => document.body.dataset.activeTab),
      "check",
      "landing overrode a scroll",
    );
    await context.close();
  }

  // Landing is not a visit to Discover, and once a family leaves Practice a reload keeps their place.
  {
    const { context, page } = await open("/lessons/6-6/homework.html?lang=es&start=problem");
    await settle(page);
    await page.waitForTimeout(1500);
    assert.equal(
      await page.evaluate(() =>
        document.getElementById("hw_tab_connect").classList.contains("is-done"),
      ),
      false,
      "Discover shows as done though nobody opened it",
    );
    assert.equal(new URL(page.url()).search, "?lang=es", "the address still asks for problem 1");
    await page.locator(".hw-try-back").click();
    await page.waitForFunction(() => document.body.dataset.activeTab === "connect");
    await page.reload({ waitUntil: "load" });
    await settle(page);
    await page.waitForTimeout(1500);
    assert.equal(
      await page.evaluate(() => document.body.dataset.activeTab),
      "connect",
      "reload lost the place",
    );
    await context.close();
  }

  // Without ?start=problem the page opens as before, and a held page never loads the script.
  for (const path of ["/lessons/6-6/homework.html", "/lessons/1-1/homework.html?start=problem"]) {
    const { context, page } = await open(path);
    await settle(page);
    assert.equal(
      (await page.getByRole("button", { name: /Quick practice/ }).count()) > 0,
      true,
      path,
    );
    assert.equal(await page.locator(".hw-try-adult, .hw-try-back").count(), 0, path);
    await context.close();
  }
  console.log("family problem 1 first: OK (hub one tap, 375x667 EN/ES, plain links unchanged)");
} finally {
  await browser.close();
  server.close();
}

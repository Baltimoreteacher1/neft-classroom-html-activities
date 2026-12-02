#!/usr/bin/env node
import { serveAccess } from "./lib/access-serve.mjs";
/* Activity signals in a real browser (front-layer server with the production routing and headers).
 * Asserts: a normal visit sends one start and one complete as small [id, event, step] batches and sets no cookie and no
 * storage; the footer switch turns counting off, persists, and then NOTHING is sent for a whole practice set; Global
 * Privacy Control sends nothing and disables the switch; no console errors; the switch is keyboard operable and at
 * least 44px tall at 390px. A missing browser is a SKIP (exit 0 locally, 1 in CI), never a pass.
 * The Practice Lab (served from source) is checked too: an activity sends start, help, step and complete; a writing
 * activity, the family page and the teacher hub send nothing; the lab's privacy page carries a working switch.
 *   node tools/signals-e2e.mjs
 */
import { startServer } from "./lp/server.mjs";

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.warn("signals-e2e: SKIP: playwright is not installed.");
  process.exit(process.env.CI ? 1 : 0);
}
const { server, base } = await startServer({ port: 4871 });
let browser;
try {
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
} catch (error) {
  console.warn(`signals-e2e: SKIP: no browser (${error.message.split("\n")[0]}).`);
  server.close();
  process.exit(process.env.CI ? 1 : 0);
}

const lab = await serveAccess();
const LAB = lab.base.replace(/\/access-practice-lab.*$/, "").replace(/\/$/, "");
const SET = `${base}/practice/grades-2-3/reading/how-seeds-travel/`;
const PRIVACY = `${base}/about/privacy/`;
let failures = 0;
const check = (ok, message) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${message}`);
  if (!ok) failures++;
};

async function open(context, url, sent, errors) {
  const page = await context.newPage();
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/api/signals/event", async (route) => {
    sent.push(route.request().postData());
    await route.fulfill({ status: 204 });
  });
  // The source-served lab has no Pages Functions; answer the review-status call the way production does with no records,
  // so the lab's "pending review" marks stay pending and no 404 reaches the console.
  await page.route("**/api/review/lp/status", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: '{"ok":true,"blocks":{}}',
    }),
  );
  await page.goto(url, { waitUntil: "networkidle" });
  return page;
}
async function finishSet(page) {
  for (let i = 0; i < 12 && (await page.locator(".done-card").isHidden()); i++) {
    await page.locator("[data-next]").click();
    await page.waitForTimeout(60);
  }
  return page.locator(".done-card").isVisible();
}
// Playwright does not report a beacon sent while the page is unloading, so the page-hide handler is fired by hand while
// the page is still alive. That is the same code path the browser runs on a real navigation.
const leave = async (page) => {
  await page.evaluate(() => dispatchEvent(new Event("pagehide")));
  await page.waitForTimeout(200);
};
const events = (sent) => sent.flatMap((body) => JSON.parse(body).events);

try {
  // 1. A normal visit.
  {
    const ctx = await browser.newContext();
    const sent = [];
    const errors = [];
    const page = await open(ctx, SET, sent, errors);
    await page.waitForTimeout(200);
    check(await finishSet(page), "practice set can be finished");
    await leave(page);
    const got = events(sent);
    check(
      got.some((e) => e[0] === "lp:grades-2-3-reading-1" && e[1] === "start" && e[2] === 0),
      "start sent",
    );
    check(
      got.some((e) => e[1] === "step" && e[2] >= 1 && e[2] <= 8),
      "step sent with a tenth-of-the-way bucket",
    );
    check(
      got.some((e) => e[1] === "complete" && e[2] === 9),
      "complete sent",
    );
    check(!got.some((e) => e[1] === "quit"), "no quit after finishing");
    check(
      sent.every((b) => Object.keys(JSON.parse(b)).join() === "events"),
      "request bodies hold only events",
    );
    check((await ctx.cookies()).length === 0, "no cookie set");
    const keys = await page.evaluate(() => Object.keys(localStorage)).catch(() => []);
    check(!keys.some((k) => k.includes("signals")), "no signals storage key without a choice");
    check(errors.length === 0, `no console errors${errors.length ? `: ${errors[0]}` : ""}`);
    await ctx.close();
  }
  // 2. Leaving mid-set counts a quit.
  {
    const ctx = await browser.newContext();
    const sent = [];
    const page = await open(ctx, SET, sent, []);
    await page.locator("[data-next]").click();
    await page.locator("[data-next]").click();
    await leave(page);
    check(
      events(sent).some((e) => e[1] === "quit" && e[2] >= 1),
      "leaving mid-set sends a quit",
    );
    await ctx.close();
  }
  // 3. The footer switch: off persists and sends nothing.
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } });
    const sent = [];
    const errors = [];
    const page = await open(ctx, PRIVACY, sent, errors);
    const toggle = page.locator("[data-signals-toggle]").first();
    check((await toggle.getAttribute("aria-pressed")) === "true", "switch starts on");
    check((await toggle.boundingBox()).height >= 44, "switch is at least 44px tall");
    await toggle.focus();
    await page.keyboard.press("Enter");
    check(
      (await toggle.getAttribute("aria-pressed")) === "false",
      "keyboard press turns counting off",
    );
    check(
      (await page.evaluate(() => localStorage.getItem("ewl.signals.off"))) === "1",
      "the choice is stored on the device",
    );
    check(
      await page.locator("#signals-status-page [data-show=off]").isVisible(),
      "status line says nothing is counted",
    );
    await page.goto(SET, { waitUntil: "networkidle" });
    check(await finishSet(page), "practice set can be finished with counting off");
    await leave(page);
    await page.waitForTimeout(4500); // longer than the client's batch timer
    check(sent.length === 0, "opted out: no request at all across a whole set");
    const reqs = [];
    page.on("request", (r) => r.url().includes("/api/signals") && reqs.push(r.url()));
    await page.goto(SET, { waitUntil: "networkidle" });
    await page.locator("[data-next]").click();
    await leave(page);
    await page.waitForTimeout(4500);
    check(reqs.length === 0, "opted out: no network request to /api/signals (sendBeacon included)");
    check(errors.length === 0, `no console errors${errors.length ? `: ${errors[0]}` : ""}`);
    await ctx.close();
  }
  // 4. Global Privacy Control.
  {
    const ctx = await browser.newContext();
    await ctx.addInitScript(() =>
      Object.defineProperty(Navigator.prototype, "globalPrivacyControl", { get: () => true }),
    );
    const sent = [];
    const page = await open(ctx, SET, sent, []);
    await finishSet(page);
    await leave(page);
    await page.waitForTimeout(4500);
    await page.goto(PRIVACY, { waitUntil: "networkidle" });
    check(sent.length === 0, "Global Privacy Control: nothing sent");
    const toggle = page.locator("[data-signals-toggle]").first();
    check(
      (await toggle.isDisabled()) && (await toggle.getAttribute("data-state")) === "browser",
      "switch shows the browser's choice and cannot override it",
    );
    await ctx.close();
  }
  // 5. Do Not Track.
  {
    const ctx = await browser.newContext();
    await ctx.addInitScript(() =>
      Object.defineProperty(Navigator.prototype, "doNotTrack", { get: () => "1" }),
    );
    const sent = [];
    const page = await open(ctx, SET, sent, []);
    await finishSet(page);
    await leave(page);
    await page.waitForTimeout(4500);
    check(sent.length === 0, "Do Not Track: nothing sent");
    await ctx.close();
  }
  // 6. The Practice Lab.
  {
    const ctx = await browser.newContext();
    const sent = [];
    const errors = [];
    const page = await open(
      ctx,
      `${LAB}/access-practice-lab/Reading/A/g35-r-a-garden?grades=3-5`,
      sent,
      errors,
    );
    await page.waitForTimeout(500);
    const labUrl = `${LAB}/access-practice-lab/Reading/A/g35-r-a-garden?grades=3-5`;
    for (const value of ["a", "b", "c", "d"]) {
      if (events(sent).some((e) => e[1] === "complete")) break;
      await page.goto(labUrl, { waitUntil: "networkidle" });
      if (value === "a")
        await page.evaluate(() => {
          const d = document.querySelector(
            ".helpers, .strategy, .ladder, .transcript, .writing-starters",
          );
          if (d) d.open = true;
        });
      await page.waitForTimeout(100);
      await page.locator(`[data-ans-choice][value=${value}]`).evaluate((el) => el.click());
      await page
        .locator("[data-check]")
        .first()
        .evaluate((el) => el.click());
      await leave(page);
    }
    const got = events(sent);
    check(
      got.some((e) => e[0] === "lab:g35-r-a-garden" && e[1] === "start"),
      "lab: start sent",
    );
    check(
      got.some((e) => e[1] === "hint"),
      "lab: opening a help panel sends a hint",
    );
    check(
      got.some((e) => e[1] === "step" && e[2] === 5),
      "lab: first check sends a step",
    );
    check(
      got.some((e) => e[1] === "complete" && e[2] === 9),
      "lab: finishing sends complete",
    );
    check((await ctx.cookies()).length === 0, "lab: no cookie set");
    // The source-served lab has no bundler, so its bare "web-vitals" import cannot resolve; the built site bundles it.
    const real = errors.filter((m) => !/favicon|manifest|web-vitals/i.test(m));
    check(
      real.length === 0,
      `lab: no console errors${real[0] ? `: ${real[0].slice(0, 120)}` : ""}`,
    );
    await ctx.close();
  }
  {
    // Nothing from a writing activity, the family page or the teacher hub.
    const ctx = await browser.newContext();
    const sent = [];
    for (const path of [
      "/access-practice-lab/Writing/A/g35-w-a-park-scene?grades=3-5",
      "/access-practice-lab/family-start",
      "/access-practice-lab/class",
    ]) {
      const page = await open(ctx, `${LAB}${path}`, sent, []);
      await page.waitForTimeout(400);
      await leave(page);
      await page.close();
    }
    check(sent.length === 0, "lab: writing, family and class pages send nothing");
    await ctx.close();
  }
  {
    // The Learning Cycle counts the visit and the stage reached, never what was written.
    const ctx = await browser.newContext();
    const sent = [];
    const page = await open(
      ctx,
      `${LAB}/access-practice-lab/learn-cycle/m6-equivalent-expressions`,
      sent,
      [],
    );
    await page.waitForTimeout(800);
    await leave(page);
    const got = events(sent);
    check(
      got.some((e) => e[0] === "cycle:m6-equivalent-expressions" && e[1] === "start"),
      "cycle: start sent",
    );
    check(
      got.some((e) => e[1] === "quit"),
      "cycle: leaving sends a quit",
    );
    check(
      sent.every((b) => b.length < 300),
      "cycle: requests stay tiny (no text)",
    );
    await ctx.close();
  }
  {
    // The lab's own privacy page: the switch works there too.
    const ctx = await browser.newContext();
    const page = await open(ctx, `${LAB}/access-practice-lab/privacy`, [], []);
    const toggle = page.locator("[data-signals-toggle]").first();
    await toggle.waitFor();
    check((await toggle.getAttribute("aria-pressed")) === "true", "lab privacy: switch starts on");
    await toggle.click();
    check(
      (await page.evaluate(() => localStorage.getItem("ewl.signals.off"))) === "1",
      "lab privacy: switch stores the choice",
    );
    await ctx.close();
  }
} finally {
  await browser.close();
  server.close();
  lab.server.close();
}
if (failures) {
  console.error(`signals-e2e: ${failures} check(s) failed`);
  process.exit(1);
}
console.log("signals-e2e: PASS");

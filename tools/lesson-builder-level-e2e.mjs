#!/usr/bin/env node
/**
 * Lesson Builder reading-level check, driven in a real browser: build a lesson from a quick start, open the panel on
 * a phase, check a hard text against level 1, read the reasons, take the rule-based rewrite, and confirm the field
 * and the printed plan use it. Also asserts: nothing leaves the device (no request after the page loads except the
 * lab's own files), no console errors, no horizontal overflow at 375px, axe clean on the panel.
 * A missing browser is a SKIP locally and a FAIL in CI.
 */
import { serveAccess } from "./lib/access-serve.mjs";

let chromium;
let AxeBuilder;
try {
  ({ chromium } = await import("playwright"));
  AxeBuilder = (await import("@axe-core/playwright")).default;
} catch {
  console.warn("lesson-builder-level-e2e: SKIP — playwright or axe is not installed.");
  process.exit(process.env.CI ? 1 : 0);
}
const failures = [];
const ok = (cond, msg) => {
  if (!cond) failures.push(msg);
  console.log(`${cond ? "PASS" : "FAIL"} ${msg}`);
};

const { server, base } = await serveAccess();
let browser;
try {
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
} catch (error) {
  console.warn(`lesson-builder-level-e2e: SKIP — no browser (${error.message.split("\n")[0]})`);
  server.close();
  process.exit(process.env.CI ? 1 : 0);
}
const page = await (await browser.newContext({ viewport: { width: 1200, height: 900 } })).newPage();
const errors = [];
const foreign = [];
// The source tree has no /api and no build step: those two messages are the harness, not the page.
const HARNESS = /web-vitals|Failed to load resource/;
page.on("console", (m) => m.type() === "error" && !HARNESS.test(m.text()) && errors.push(m.text()));
page.on("response", (r) => {
  if (r.status() === 404 && !new URL(r.url()).pathname.startsWith("/api/"))
    errors.push(`404 ${r.url()}`);
});
page.on("pageerror", (e) => !HARNESS.test(e.message) && errors.push(e.message));
page.on("request", (r) => {
  const u = new URL(r.url());
  if (u.origin !== base && !u.protocol.startsWith("data")) foreign.push(r.url());
  if (r.method() !== "GET") foreign.push(`${r.method()} ${r.url()}`);
});

const HARD =
  "The researchers demonstrated that the plants require sunlight. They utilize water too, notwithstanding considerable environmental variability.";
try {
  await page.goto(`${base}/access-practice-lab/lesson-builder`, { waitUntil: "networkidle" });
  await page.locator("[data-lb-quick]").first().click();
  const panel = page.locator("details.lb-level").first();
  await panel.waitFor();
  ok((await panel.getAttribute("open")) === null, "the panel starts collapsed");
  await panel.locator("summary").click();
  const box = page.locator('[data-lb-text$=":student"]').first();
  await box.fill(HARD);
  await panel.locator("[data-lb-level-target]").selectOption("1");
  await panel.locator("[data-lb-level-check]").click();
  const out = panel.locator("[data-lb-level-out]");
  await out.locator(".lp-level-chip").waitFor();
  ok(
    /reads (closer to|above) /.test(await out.innerText()),
    "a hard text is reported above the target",
  );
  ok((await out.locator("li").count()) >= 1, "reasons are listed");
  ok(
    !/\bscore\b/i.test(
      (await out.innerText()).replace(
        /not an assessment[^.]*\.|not a score|never shown to students as a score/gi,
        "",
      ),
    ),
    "no score language outside the notice",
  );
  const axe = await new AxeBuilder({ page }).include("details.lb-level").analyze();
  ok(axe.violations.length === 0, `axe: ${axe.violations.map((v) => v.id).join(", ") || "clean"}`);
  await out.locator("[data-lb-level-simpler]").click();
  const alt = panel.locator(".lb-level-alt");
  await alt.waitFor();
  ok(
    /showed that the plants need sunlight/.test(await alt.innerText()),
    "the rewrite uses authored word swaps",
  );
  ok((await box.inputValue()) === HARD, "the field is unchanged until the teacher chooses");
  await panel.locator("[data-lb-level-use]").click();
  await page
    .waitForFunction(
      () =>
        /showed that the plants need sunlight/.test(
          document.querySelector('[data-lb-text$=":student"]')?.value ?? "",
        ),
      null,
      { timeout: 5000 },
    )
    .then(
      () => ok(true, "Use this text fills the field"),
      () => ok(false, "Use this text fills the field"),
    );
  await page.setViewportSize({ width: 375, height: 800 });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  ok(!overflow, "no horizontal overflow at 375px");
  ok(
    foreign.length === 0,
    `nothing leaves the page (${foreign.slice(0, 3).join(" | ") || "none"})`,
  );
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(" | ") || "none"})`);
} catch (error) {
  failures.push(String(error.message || error).split("\n")[0]);
  console.log(`FAIL ${failures.at(-1)}`);
} finally {
  await browser.close();
  server.close();
}
process.exit(failures.length ? 1 : 0);

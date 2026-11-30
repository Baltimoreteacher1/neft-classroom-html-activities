#!/usr/bin/env node
// Checks the Writing Lab reader-and-purpose step, local save/resume, publication cue, and mobile layout.
import assert from "node:assert/strict";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { startStudioServer } from "./lib/bcpss-studio-serve.mjs";
import { skipExit } from "./lib/skip-exit.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
let browser;
try {
  const { chromium } = await import("playwright");
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
} catch (error) {
  process.exit(
    skipExit(
      `Chromium unavailable (${String(error.message).split("\n")[0]})`,
      "Install Playwright Chromium or set PW_CHROMIUM_PATH.",
    ),
  );
}
const server = await startStudioServer(ROOT);
const errors = [];
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const page = await context.newPage();
  page.on("pageerror", (error) => {
    if (!/web-vitals/.test(error.message)) errors.push(error.message);
  });
  await page.goto(`${server.origin}/bcpss-teachers/writing-lab/?unit=g5-ela-u1&level=l3_4`);
  await page.getByRole("button", { name: "Start writing →" }).click();
  await page.locator("#wlStepTitle").waitFor({ state: "visible" });
  assert.match(await page.locator("#wlStepTitle").innerText(), /Choose Your Reader/);

  const audience = page.getByRole("button", { name: /A younger student/ });
  await audience.click();
  assert.equal(await audience.getAttribute("aria-pressed"), "true");
  await page
    .getByLabel("What is one important idea you want your reader to understand?")
    .fill("How two groups saw the valley differently.");
  await page.waitForFunction(() =>
    Boolean(JSON.parse(localStorage.getItem("bcpss-writing:g5-ela-u1") || "{}").pub),
  );
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("bcpss-writing:g5-ela-u1")),
  );
  assert.equal(saved.pub.reader, "younger");
  assert.equal(saved.pub.purpose, "How two groups saw the valley differently.");

  await page.getByRole("button", { name: /Next: Read & Take Notes/ }).click();
  await page.waitForFunction(() => new URL(location.href).searchParams.get("step") === "notes");
  await page.goto(`${server.origin}/bcpss-teachers/writing-lab/?unit=g5-ela-u1&level=l3_4`);
  assert.equal(
    (await page.locator(".wl-reader-chip").innerText()).replace(/\s+/g, " ").trim(),
    "↗ Writing for: A younger student",
  );

  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    ),
    false,
    "mobile writing experience has no horizontal overflow",
  );
  assert.deepEqual(errors, [], "no unhandled browser errors");
  console.log(
    "PASS Writing Lab audience: choice, purpose, local save/resume, overview context, mobile layout, browser errors",
  );
  await context.close();
} finally {
  await browser.close();
  await server.close();
}

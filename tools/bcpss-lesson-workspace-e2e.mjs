#!/usr/bin/env node
// Representative teacher workflow for the lesson-aware BCPSS workspace.
import assert from "node:assert/strict";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { startStudioServer } from "./lib/bcpss-studio-serve.mjs";
import { skipExit } from "./lib/skip-exit.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const UNIT = "g6-math-u2";
const FIRST = `${UNIT}-l01`;
const SECOND = `${UNIT}-l02`;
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
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  const page = await context.newPage();
  page.on("pageerror", (error) => {
    if (!/web-vitals/.test(error.message)) errors.push(error.message);
  });
  await page.goto(
    `${server.origin}/bcpss-teachers/?grade=6&subject=Math&unit=${UNIT}&lesson=${FIRST}&wida=3_4&tab=studio`,
    { waitUntil: "domcontentloaded" },
  );
  await page.locator("#lessonContextSelect").waitFor({ state: "visible", timeout: 15000 });
  assert.equal(
    await page.locator("#lessonContextSelect").inputValue(),
    FIRST,
    "deep link restores the selected companion",
  );
  assert.match(
    await page.locator(".stt-related .stt-provenance").innerText(),
    /extra support/,
    "the lesson card says these lessons are extra support",
  );
  assert.match(await page.locator("#sttRelatedH").innerText(), /Describe a ratio/);
  assert.ok(
    (await page.locator(".stt-grid--related .stt-card").count()) > 0,
    "lesson-specific supplemental connections render",
  );
  await page.locator(".stt-all > summary").click();
  const mappedActivity = page
    .locator(".stt-grid:not(.stt-grid--related) .stt-card")
    .filter({ hasText: "Mural Paint Mix" })
    .first();
  await mappedActivity.locator(".stt-activity-links summary").click();
  const activityMap = mappedActivity.locator(".stt-activity-map");
  assert.match(
    await activityMap.innerText(),
    /Lesson 2 · Explain why two ratios are equivalent[\s\S]*Lesson skill: explain why two ratios are equivalent with a because sentence[\s\S]*Matched concept terms: equivalent ratio, both, because, ratio[\s\S]*Standard: 6\.RP\.A\.3, 6\.RP\.A\.3a[\s\S]*Supplemental link · Shared lesson vocabulary/,
    "the activity library shows the linked lesson, its skill, concepts, standard, and relationship signal",
  );
  assert.match(
    await activityMap.locator("a").first().getAttribute("href"),
    /lesson=g6-math-u2-l02/,
    "activity relationship opens its linked lesson context",
  );
  const activityAccessibility = await new AxeBuilder({ page })
    .include(".stt-activity-map")
    .analyze();
  assert.deepEqual(
    activityAccessibility.violations,
    [],
    "activity lesson, skill, and concept links have no axe violations",
  );
  await activityMap.locator("a").first().click();
  await page.waitForFunction(
    (lesson) =>
      new URL(location.href).searchParams.get("lesson") === lesson &&
      document.querySelector("#lessonContextSelect")?.value === lesson,
    SECOND,
  );
  assert.equal(
    await page.locator("#lessonContextSelect").inputValue(),
    SECOND,
    "opening an activity's lesson link selects that lesson",
  );
  await page.locator("#previousLessonBtn").click();
  await page.waitForFunction(
    (lesson) => new URL(location.href).searchParams.get("lesson") === lesson,
    FIRST,
  );
  const accessibility = await new AxeBuilder({ page }).include("#lessonContextBar").analyze();
  assert.deepEqual(
    accessibility.violations,
    [],
    "lesson navigator has no axe accessibility violations",
  );
  assert.equal(new URL(page.url()).searchParams.get("lesson"), FIRST);

  await page.locator("#nextLessonBtn").click();
  await page.waitForFunction(
    (lesson) => new URL(location.href).searchParams.get("lesson") === lesson,
    SECOND,
  );
  assert.equal(
    await page.locator("#lessonContextSelect").inputValue(),
    SECOND,
    "next navigation updates the active companion",
  );
  assert.equal(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("bcpssTeachers:v1:lastLessonContext")).lessonId,
    ),
    SECOND,
    "resume state stays local",
  );

  // The Lesson dropdown: a unit opens on Lesson 1, and the whole unit is one choice that survives a reload.
  await page.goto(`${server.origin}/bcpss-teachers/?grade=6&subject=Math&unit=${UNIT}`, {
    waitUntil: "domcontentloaded",
  });
  await page.locator(".stt-lesson").waitFor();
  assert.equal(
    await page.locator("#lessonContextSelect").inputValue(),
    FIRST,
    "a unit opens on its first lesson",
  );
  assert.match(
    await page.locator(".stt-lesson__facts").innerText(),
    /Words/,
    "the lesson names its words",
  );
  await page.locator("#lessonContextSelect").selectOption("all");
  assert.equal(await page.locator(".stt-lesson").count(), 0);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator(".stt-card").first().waitFor();
  assert.equal(await page.locator("#lessonContextSelect").inputValue(), "all");
  await page.locator("#unitContextSelect").selectOption("g6-math-u3");
  await page.waitForFunction(
    () => document.querySelector("#lessonContextSelect")?.value === "g6-math-u3-l01",
  );
  await page.goBack();
  await page.waitForFunction(
    (unit) => new URL(location.href).searchParams.get("unit") === unit,
    UNIT,
  );
  await page.goto(
    `${server.origin}/bcpss-teachers/?grade=6&subject=Math&unit=${UNIT}&lesson=${SECOND}`,
    { waitUntil: "domcontentloaded" },
  );
  await page.locator(".stt-lesson").waitFor();

  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    ),
    false,
    "mobile workspace has no horizontal overflow",
  );

  await page.goto(`${server.origin}/bcpss-teachers/?wida=3_4&tab=studio`, {
    waitUntil: "domcontentloaded",
  });
  await page.locator("#quickResumeBtn").waitFor({ state: "visible" });
  await page.locator("#quickResumeBtn").click();
  await page.waitForFunction(
    (lesson) => new URL(location.href).searchParams.get("lesson") === lesson,
    SECOND,
  );
  assert.deepEqual(errors, [], "no unhandled browser errors");
  console.log(
    "PASS BCPSS lesson workspace: deep link, supplemental resources, next lesson, local resume, mobile layout, browser errors",
  );
  await context.close();
} finally {
  await browser.close();
  await server.close();
}

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";
import { availableResources } from "../assets/curriculum-studio/studio-navigation.mjs";

const catalog = JSON.parse(
  readFileSync(new URL("../data/lesson-resource-catalog.json", import.meta.url)),
);
const base = process.env.STUDIO_TEST_URL || "http://127.0.0.1:4179";
const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({
    viewport: { width: 1366, height: 900 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(base + "/curriculum/lesson-materials/?lesson=3-2&phase=all&session=all");
  await page.locator("#studio-lesson-select").waitFor();
  assert.equal(await page.locator("#studio-lesson-select").inputValue(), "3-2");
  const lesson = catalog.lessons.find((l) => l.id === "3-2");
  const hrefs = await page
    .locator(".studio-res-card a")
    .evaluateAll((links) => links.map((a) => a.getAttribute("href")));
  assert.deepEqual(new Set(hrefs), new Set(availableResources(lesson).map((r) => r.href)));
  await page.screenshot({ path: "/tmp/ewl-studio-desktop.png" });
  await page.locator("#studio-session-select").selectOption("2");
  assert.equal(new URL(page.url()).searchParams.get("session"), "2");
  await page.getByRole("button", { name: "View all resources" }).click();
  assert.equal(await page.locator("#studio-session-select").inputValue(), "all");
  assert.equal(new URL(page.url()).searchParams.get("phase"), "all");
  assert.equal(
    await page.locator('[data-phase-filter="all"]').evaluate((el) => el === document.activeElement),
    true,
  );
  await page.locator("#studio-session-select").selectOption("2");
  assert.ok(await page.locator('.studio-res-card a[href="/lessons/3-2-part2/"]').count());
  await page.getByRole("button", { name: /^Assess \(/ }).click();
  await page.getByRole("button", { name: "Show all sessions" }).click();
  assert.equal(await page.locator("#studio-session-select").inputValue(), "all");
  await page.locator("#studio-session-select").selectOption("2");
  await page.getByRole("button", { name: /^Practice \(/ }).click();
  assert.equal(await page.locator(".studio-phase-section:visible").count(), 1);
  const preview = page.getByRole("button", { name: /^Preview / }).first();
  await preview.click();
  assert.equal(await page.locator("dialog[open]").count(), 1);
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("dialog[open]").count(), 0);
  assert.equal(await preview.evaluate((e) => e === document.activeElement), true);
  await page.locator(".studio-res-card a:visible").first().click();
  await page.goBack();
  await page.locator("#studio-lesson-select").waitFor();
  assert.equal(new URL(page.url()).searchParams.get("phase"), "practice");
  await page.locator("#studio-lesson-select").selectOption("3-3");
  assert.equal(await page.locator("#studio-session-select").inputValue(), "all");
  await page.goBack();
  assert.equal(await page.locator("#studio-lesson-select").inputValue(), "3-2");
  await page.goForward();
  assert.equal(await page.locator("#studio-lesson-select").inputValue(), "3-3");
  await page.getByRole("button", { name: "District presentation" }).click();
  assert.equal(await page.locator(".studio-presenting").count(), 1);
  await page.getByRole("button", { name: "Next phase" }).click();
  assert.equal(new URL(page.url()).searchParams.get("phase"), "teach");
  await page.getByRole("button", { name: "Exit presentation" }).click();
  await page.getByText("Language and accessibility options").click();
  await page.locator("#studio-language").click();
  assert.equal(
    await page.locator("#studio-language").evaluate((e) => e === document.activeElement),
    true,
  );
  await page.locator("#studio-language").click();
  await page.getByRole("button", { name: "Copy lesson link" }).click();
  assert.ok((await page.evaluate(() => navigator.clipboard.readText())).includes("lesson=3-3"));
  await page.locator("#studio-unit-select").selectOption("6");
  assert.ok((await page.locator("#studio-lesson-select").inputValue()).startsWith("6-"));
  await page.goto(base + "/curriculum/lesson-materials/?lesson=6-5&phase=all");
  await page.getByText("Explore the lesson teaching tools").click();
  await page.locator(".studio-flagship-stack").waitFor();
  assert.deepEqual(errors, []);
  await context.close();
  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  await mobile.goto(base + "/curriculum/lesson-materials/?lesson=3-2&phase=practice");
  await mobile.locator("#studio-lesson-select").waitFor();
  assert.equal(
    await mobile.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    true,
  );
  await mobile.screenshot({ path: "/tmp/ewl-studio-mobile.png" });
  await mobile
    .getByRole("button", { name: /^Preview / })
    .first()
    .click();
  assert.equal(await mobile.locator("dialog[open]").count(), 1);
  await mobile.keyboard.press("Escape");
  await mobile.close();
  console.log("Lesson Studio browser walkthrough passed at desktop and mobile widths.");
} finally {
  await browser.close();
}

// Synthetic sample class only; no real student stores or production telemetry.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";
import { serveAccess } from "./lib/access-serve.mjs";

const { server, base } = await serveAccess();
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1366, height: 900 },
  reducedMotion: "reduce",
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
try {
  await page.goto(`${base}/access-teacher/predictive/?demo=1&tab=analysis`);
  const panel = page.locator("[data-learning-path-panel]");
  await panel.waitFor();
  assert.equal(
    await panel.getByRole("heading", { name: "Turn the data into a learning path" }).count(),
    1,
  );
  await panel.getByText("Change the starting point or help", { exact: true }).click();
  await panel.getByLabel("Practice emphasis", { exact: true }).selectOption("Listening");
  await panel.getByLabel("Current grade", { exact: true }).selectOption("4-5");
  await panel.getByLabel("Start with this unit", { exact: true }).selectOption("evidence");
  await panel.getByLabel("Week in the unit", { exact: true }).selectOption("3");
  const href = await panel.locator("[data-sequence-student]").getAttribute("href");
  const query = new URL(href, base).searchParams;
  assert.equal(query.get("focus"), "Listening");
  assert.equal(query.get("grades"), "4-5");
  assert.equal(query.get("unit"), "evidence");
  assert.equal(query.get("week"), "3");
  assert.deepEqual([...query.keys()].sort(), ["focus", "for", "grades", "support", "unit", "week"]);
  for (const width of [1366, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      `no overflow at ${width}`,
    );
    const result = await new AxeBuilder({ page })
      .include("[data-learning-path-panel]")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    assert.deepEqual(
      result.violations.map((v) => v.id),
      [],
      `axe at ${width}`,
    );
  }
  await panel.locator("[data-sequence-open]").focus();
  await page.keyboard.press("Tab");
  assert.ok(
    await panel.locator("[data-sequence-student]").evaluate((n) => n === document.activeElement),
    "keyboard order reaches student preview",
  );
  mkdirSync("output/playwright/sequence-qa", { recursive: true });
  await page.screenshot({
    path: "output/playwright/sequence-qa/access-tailoring-mobile.png",
    fullPage: true,
  });
  await page.goto(`${base}/access-teacher/predictive/?demo=1&tab=students`);
  await panel.waitFor();
  assert.equal(await panel.count(), 1, "student profile shows one action card");
  assert.deepEqual(errors, [], "no page errors");
  console.log(
    "PASS ACCESS path integration: analysis and student-profile entry points, synthetic-only data, overrides, URL privacy, keyboard order, 320/390/768/1366 reflow and axe (zero violations in new panel).",
  );
} finally {
  await context.close();
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}

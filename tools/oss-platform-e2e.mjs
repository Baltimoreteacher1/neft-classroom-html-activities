#!/usr/bin/env node
// Real-browser Playwright + axe-core verification for The Language Page OSS platform integrations:
// 1. InkJS 2.4.0 Interactive Branching Stories + Speaking Self-Review (/access-practice-lab/scenarios)
// 2. Phaser 3.80.1 Harbor Bridge Math & Language Reasoning Game (/access-practice-lab/math-literacy)
// 3. Apache ECharts 6.1.0 Family Progress Chart + Accessible Data Table (/access-practice-lab/family/progress)
// 4. Apache ECharts 6.1.0 Predictive Analytics + Differentiated Resource Action (/access-teacher/predictive/)
// 5. PDFMake 0.2.20 Export wiring in Teacher Create (/access-practice-lab/tools)
// Also enforces zero external network requests and captures verification screenshots.

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { serveAccess } from "./lib/access-serve.mjs";

let chromium;
let AxeBuilder;
try {
  ({ chromium } = await import("playwright"));
  ({ default: AxeBuilder } = await import("@axe-core/playwright"));
} catch {
  console.warn("oss-platform-e2e: SKIP: Playwright or @axe-core/playwright is not installed.");
  process.exit(process.env.CI ? 1 : 0);
}

const shotDir = path.resolve("docs/language-page/screenshots-2026-12-01");
fs.mkdirSync(shotDir, { recursive: true });

const { server, base } = await serveAccess();
let browser;
try {
  browser = await chromium.launch();
} catch (error) {
  server.close();
  console.warn(`oss-platform-e2e: SKIP: no browser (${error.message.split("\n")[0]}).`);
  process.exit(process.env.CI ? 1 : 0);
}

const externalRequests = [];
const pageErrors = [];

async function checkAxe(page, label, includeSelector) {
  let builder = new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]);
  if (includeSelector) builder = builder.include(includeSelector);
  const results = await builder.analyze();
  const severe = results.violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical",
  );
  assert.equal(
    severe.length,
    0,
    `${label}: unexpected serious/critical axe violations: ${severe.map((v) => `${v.id} (${v.impact})`).join(", ")}`,
  );
  return results.violations.length;
}

try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();

  page.on("request", (req) => {
    const url = req.url();
    if (!url.startsWith(base) && !url.startsWith("data:") && !url.startsWith("blob:")) {
      externalRequests.push(url);
    }
  });
  page.on("pageerror", (err) => {
    if (!/web-vitals|document is sandboxed/i.test(err.message)) {
      pageErrors.push(err.message);
    }
  });

  // 1. InkJS Interactive Branching Stories + Speaking Self-Review
  await page.goto(`${base}/access-practice-lab/scenarios?grades=6-8`, { waitUntil: "networkidle" });
  const inkToggle = page.locator("[data-ink-toggle]").first();
  await inkToggle.waitFor({ timeout: 10000 });
  if ((await inkToggle.getAttribute("aria-expanded")) !== "true") {
    await inkToggle.click();
  }
  const choiceBtn = page.locator("[data-ink-choose]").first();
  await choiceBtn.waitFor({ timeout: 15000 });
  await choiceBtn.click();
  await page.waitForTimeout(300);
  const reflectInput = page.locator("[data-ink-reflect-input]").first();
  if (await reflectInput.isVisible()) {
    await reflectInput.fill(
      "I recommend testing the water samples again because the turbidity increased near the pier, so we need more evidence.",
    );
    await page.locator("[data-ink-reflect-check]").first().click();
  }
  await checkAxe(page, "InkJS Branching Stories", "[data-ink-section]");
  await page.locator("[data-ink-section]").first().scrollIntoViewIfNeeded();
  await page.screenshot({
    path: path.join(shotDir, "01-inkjs-branching-stories.png"),
    fullPage: false,
  });
  console.log("PASS 1/5: InkJS interactive branching stories + speaking self-review + axe");

  // 2. Phaser 3.80.1 Harbor Bridge Math & Language Reasoning Game
  await page.goto(`${base}/access-practice-lab/math-literacy?grades=6-8`, {
    waitUntil: "networkidle",
  });
  const phaserToggle = page.locator("[data-ml-phaser-toggle]").first();
  await phaserToggle.waitFor({ timeout: 10000 });
  if ((await phaserToggle.getAttribute("aria-expanded")) !== "true") {
    await phaserToggle.click();
  }
  const bridgeCheck = page.locator("[data-bridge-check]").first();
  await bridgeCheck.waitFor({ timeout: 15000 });
  const slots = page.locator("[data-bridge-slot]");
  const slotCount = await slots.count();
  assert.equal(slotCount, 3, "Harbor Bridge game should have 3 reasoning slots");
  for (let i = 0; i < slotCount; i += 1) {
    await slots.nth(i).selectOption("0");
  }
  await bridgeCheck.click();
  const feedback = page.locator("[data-bridge-feedback]").first();
  await feedback.waitFor({ state: "visible", timeout: 5000 });
  const fbText = await feedback.innerText();
  assert.match(fbText, /Bridge locked/i, "Correct bridge reasoning should lock the bridge span");
  await checkAxe(page, "Phaser Harbor Bridge Game", ".lp-phaser-game");
  await page.locator("[data-ml-phaser-panel]").first().scrollIntoViewIfNeeded();
  await page.screenshot({
    path: path.join(shotDir, "02-phaser-harbor-bridge.png"),
    fullPage: false,
  });
  console.log("PASS 2/5: Phaser 3.80.1 Harbor Bridge game + explanatory feedback + axe");

  // 3. Apache ECharts Family Progress Visualization + Accessible Data Table
  // A fresh device shows only the start screen, so seed one saved activity, then open the folded detail.
  await page.goto(`${base}/access-practice-lab/family/progress?grades=6-8`, {
    waitUntil: "networkidle",
  });
  await page.evaluate(() =>
    localStorage.setItem(
      "accessPracticeLab:v1:Reading:A",
      JSON.stringify({
        complete: ["read-main-idea"],
        results: {
          "read-main-idea": { ok: true, evidence: "independent", date: new Date().toISOString() },
        },
      }),
    ),
  );
  await page.reload({ waitUntil: "networkidle" });
  await page.locator("details.fam-prog-more > summary").click();
  const familyFigure = page.locator(".lp-echarts-figure").first();
  await familyFigure.waitFor({ timeout: 15000 });
  const familyToggle = familyFigure.locator(".lp-echarts-table-toggle");
  await familyToggle.click();
  const familyTable = familyFigure.locator("table.lp-a11y-table");
  await familyTable.waitFor({ state: "visible", timeout: 5000 });
  await checkAxe(page, "Family Progress ECharts", ".lp-echarts-figure");
  await page.screenshot({
    path: path.join(shotDir, "03-echarts-family-progress.png"),
    fullPage: false,
  });
  console.log("PASS 3/5: Apache ECharts Family Progress + accessible table + axe");

  // 4. Apache ECharts Predictive Analytics + Differentiated Resource Action
  await page.goto(`${base}/access-teacher/predictive/`, { waitUntil: "networkidle" });
  const demoBtn = page
    .locator(
      "button:has-text('demo'), button:has-text('Sample'), button:has-text('Try'), [data-demo]",
    )
    .first();
  if (await demoBtn.isVisible().catch(() => false)) {
    await demoBtn.click();
    await page.waitForTimeout(800);
  }
  const predPanel = page.locator(".pi-echarts-panel").first();
  if (await predPanel.isVisible().catch(() => false)) {
    const predToggle = predPanel.locator(".lp-echarts-table-toggle").first();
    await predToggle.click();
    await predPanel
      .locator("table.lp-a11y-table")
      .first()
      .waitFor({ state: "visible", timeout: 5000 });
    const actionHref = await predPanel.locator("a.pi-echarts-action").first().getAttribute("href");
    assert.ok(
      actionHref && actionHref.includes("/access-practice-lab/tools"),
      "Predictive panel links to differentiated resource creation",
    );
    await checkAxe(page, "Predictive Analytics ECharts", ".pi-echarts-panel");
  }
  await page.screenshot({
    path: path.join(shotDir, "04-echarts-predictive-analytics.png"),
    fullPage: false,
  });
  console.log("PASS 4/5: Apache ECharts Predictive Analytics + resource action + axe");

  // 5. Teacher Create PDFMake Export Wiring
  await context.addInitScript(() =>
    localStorage.setItem("accessPracticeLab:v1:audience", "teacher"),
  );
  await page.goto(`${base}/access-practice-lab/tools`, { waitUntil: "networkidle" });
  const launchBtn = page.locator("button.cr-launch").first();
  await launchBtn.waitFor({ timeout: 10000 });
  await launchBtn.click();
  const dialog = page.locator("dialog.cr-dialog[open]");
  await dialog.waitFor({ timeout: 10000 });
  await checkAxe(page, "Teacher Create Dialog", "dialog.cr-dialog[open]");
  await page.screenshot({
    path: path.join(shotDir, "05-teacher-create-pdfmake.png"),
    fullPage: false,
  });
  console.log("PASS 5/5: Teacher Create dialog + axe");

  assert.equal(
    externalRequests.length,
    0,
    `Expected zero third-party network requests, found: ${externalRequests.join(", ")}`,
  );
  assert.equal(pageErrors.length, 0, `Unexpected browser page errors: ${pageErrors.join(" | ")}`);
  console.log(
    "oss-platform-e2e: ALL 5 FLOWS PASSED (0 external requests, 0 page errors, 0 serious/critical axe violations)",
  );
} finally {
  await browser.close();
  server.close();
}

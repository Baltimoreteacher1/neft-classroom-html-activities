#!/usr/bin/env node
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { serveRepo } from "./lib/family-design-browser.mjs";

const server = await serveRepo();
const browser = await chromium.launch(
  process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
);

try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on("pageerror", (error) => {
    if (!/web-vitals/.test(error.message)) errors.push(error.message);
  });
  await page.goto(`${server.origin}/math/statistics/data-studio/`, {
    waitUntil: "domcontentloaded",
  });
  await page.getByRole("button", { name: "Load Demo Data" }).click();

  const histogram = page.locator("#overviewHistogram");
  assert.equal(await histogram.getAttribute("role"), "img");
  assert.match(await histogram.getAttribute("aria-label"), /Score Distribution/);
  const overviewTable = page.locator("#overviewHistogram-accessible-data");
  await overviewTable.locator("summary").focus();
  await page.keyboard.press("Enter");
  assert.equal(await overviewTable.locator("tbody tr").count(), 6);
  assert.equal(await overviewTable.locator("thead th").count(), 2);
  assert.match(await overviewTable.locator("caption").innerText(), /Data for Score Distribution/);

  await page.getByRole("button", { name: /Growth Trends/ }).click();
  const trendTable = page.locator("#trendLine-accessible-data");
  assert.ok((await trendTable.locator("tbody tr").count()) > 0);

  await page.getByRole("button", { name: /Advanced Analysis/ }).click();
  await page.getByRole("button", { name: "Run Selected Analyses" }).click();
  const distributionTable = page.locator("#analysisDistributionChart-accessible-data");
  assert.equal(await distributionTable.locator("tbody tr").count(), 6);

  await page.evaluate(() => {
    document.documentElement.lang = "es";
    window.switchTab("overview");
  });
  assert.equal(
    await page.locator("#overviewHistogram-accessible-data summary").innerText(),
    "Ver datos del gráfico en una tabla",
  );
  assert.deepEqual(errors, []);
  console.log(
    "data-studio-chart-accessibility-e2e: passed (overview, trends, analysis, Spanish labels)",
  );
} finally {
  await browser.close();
  await server.close();
}

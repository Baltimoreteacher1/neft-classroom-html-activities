#!/usr/bin/env node
import assert from "node:assert/strict";
import { createReadStream, existsSync, statSync } from "node:fs";
import http from "node:http";
import { extname, join } from "node:path";
import { REPO_ROOT } from "./lib/access-lab-content.mjs";

const { chromium } = await import("playwright");
const AxeBuilder = (await import("@axe-core/playwright")).default;
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
};
const server = http.createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://local").pathname);
  let file = join(REPO_ROOT, path.endsWith("/") ? `${path}index.html` : path);
  if (!existsSync(file) || statSync(file).isDirectory()) {
    if (path.startsWith("/access-practice-lab/") && !/\.[a-z0-9]+$/i.test(path))
      file = join(REPO_ROOT, "access-practice-lab/index.html");
    else {
      res.writeHead(404);
      return res.end();
    }
  }
  res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
  createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, resolve));
const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({ viewport: { width: 1200, height: 900 } });
  const page = await context.newPage();
  await page.goto(
    `http://localhost:${server.address().port}/access-practice-lab/twr/because-but-so?grades=6-8`,
    { waitUntil: "networkidle" },
  );
  await page.getByRole("heading", { name: "Try this TWR strategy with a lesson" }).waitFor();
  const link = page.locator('a[href*="energy-inventions%3A2"]');
  assert.equal(
    await link.count(),
    1,
    "the cause-and-effect lesson is offered under Because · But · So",
  );
  const axe = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  assert.deepEqual(
    axe.violations.map(({ id }) => id),
    [],
    "TWR lesson choices pass WCAG 2.2 AA checks",
  );
  await link.click();
  await page.getByRole("heading", { name: "My writing desk" }).waitFor();
  assert.equal(await page.locator("#wd-source-choice").inputValue(), "lesson:energy-inventions:2");
  assert.equal(await page.locator("#wd-move-choice").inputValue(), "because");
  assert.match(await page.locator("body").innerText(), /Putting Nature to Work/);
  await page.setViewportSize({ width: 375, height: 812 });
  const width = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  assert.ok(
    width.scroll <= width.client,
    `no horizontal overflow on mobile: ${JSON.stringify(width)}`,
  );

  await page.goto(
    `http://localhost:${server.address().port}/access-practice-lab/units/energy-inventions/2?grades=6-8`,
    { waitUntil: "networkidle" },
  );
  await page.getByRole("heading", { name: "Connect this lesson to TWR" }).waitFor();
  const lessonChoice = page.locator('a[href*="energy-inventions%3A2"][href*="move=because"]');
  assert.ok(await lessonChoice.count(), "a course lesson offers a related TWR writing move");
  await lessonChoice.first().click();
  await page.getByRole("heading", { name: "My writing desk" }).waitFor();
  assert.equal(await page.locator("#wd-source-choice").inputValue(), "lesson:energy-inventions:2");
  assert.equal(await page.locator("#wd-move-choice").inputValue(), "because");

  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto(
    `http://localhost:${server.address().port}/access-practice-lab/twr/transitions?grades=3-5`,
    { waitUntil: "networkidle" },
  );
  await page.getByRole("heading", { name: "Try this TWR strategy with a lesson" }).waitFor();
  const sequenceLink = page.locator('a[href*="water-on-our-planet%3A2"]');
  assert.equal(
    await sequenceLink.count(),
    1,
    "the water-cycle lesson is offered under Transitions",
  );
  await sequenceLink.click();
  await page.getByRole("heading", { name: "My writing desk" }).waitFor();
  assert.equal(
    await page.locator("#wd-source-choice").inputValue(),
    "lesson:water-on-our-planet:2",
  );
  assert.equal(await page.locator("#wd-move-choice").inputValue(), "transitions");
  await page.locator("#wd-first").fill("the class traced the water through the cycle");
  await page.locator("#wd-result").fill("water returned to the ground");
  await page.getByRole("button", { name: "Add my plan to the draft" }).click();
  assert.match(
    await page.locator("#wd-draft").inputValue(),
    /First, the class traced[\s\S]*As a result, water returned/,
  );
  console.log("PASS cause/effect and sequence lesson matches use their related writing moves");
  console.log("PASS course lesson pages link back to the related TWR writing move");
  console.log("PASS source handoff, WCAG 2.2 AA, transition plan, and 375px layout");
} finally {
  await browser.close();
  server.close();
}

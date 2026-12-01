#!/usr/bin/env node
// V4 (verification): axe-core WCAG 2.1 A/AA over the new math-language surfaces (Trap Hunter,
// Say It) plus the fixed Spanish Passport page, against a running local preview.
// Usage: node tools/math-language-a11y-check.mjs --base http://127.0.0.1:8799
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "@playwright/test";

const base = process.argv.includes("--base")
  ? process.argv[process.argv.indexOf("--base") + 1]
  : "http://127.0.0.1:8799";

const PAGES = [
  "/access-practice-lab/math-literacy/learn/g6-ratios/trap-hunter",
  "/access-practice-lab/math-literacy/learn/g6-ratios/say-it",
  "/access-practice-lab/passport?grades=6-8&lang=es",
];

const browser = await chromium.launch();
const context = await browser.newContext();
let total = 0;
let failed = false;
for (const path of PAGES) {
  const page = await context.newPage();
  await page.goto(`${base}${path}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(500); // engines mount async (dynamic import of math-language modules)
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  const serious = results.violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical",
  );
  console.log(
    `${path}: ${results.violations.length} violation(s) (${serious.length} serious/critical)`,
  );
  for (const v of results.violations) {
    console.log(`  [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} node(s))`);
  }
  total += results.violations.length;
  if (serious.length) failed = true;
  await page.close();
}
await browser.close();
console.log(`\nTotal: ${total} violation(s) across ${PAGES.length} pages.`);
process.exit(failed ? 1 : 0);

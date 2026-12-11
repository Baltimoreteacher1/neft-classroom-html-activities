#!/usr/bin/env node
// Site search in a real browser: the ten queries visitors reported, EN and ES, the empty state, keyboard use, the
// live-region count, axe (WCAG 2.2 AA) and no horizontal scroll at 375px.
//   node tools/lp/search-e2e.mjs        A missing browser is a SKIP (exit 3), never a pass.
import { readFileSync } from "node:fs";
import { startServer } from "./server.mjs";

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.log("SKIP: playwright not installed");
  process.exit(3);
}
const axe = readFileSync(
  new URL("../../node_modules/axe-core/axe.min.js", import.meta.url),
  "utf8",
);
const results = [];
const check = (name, ok, info = "") => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${info ? `  [${info}]` : ""}`);
};
// What /search/ returned for each query before this change (counted on the live site, 2026-12-10).
const BEFORE = {
  "past tense": 1,
  "compare and contrast": 1,
  "fractions vocabulary": 0,
  newcomer: 0,
  reclasificación: 0,
  hablar: 0,
  "WIDA level 2": 2,
  "persuasive writing": 0,
  cognates: 0,
  ratio: 9,
};

const { server, base } = await startServer({ port: 4822 });
let browser;
try {
  browser = await chromium.launch();
} catch (e) {
  server.close();
  console.log(`SKIP: no browser (${e.message.split("\n")[0]})`);
  process.exit(3);
}
const ctx = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  serviceWorkers: "block",
  bypassCSP: true,
});
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const axeRun = async (label) => {
  await page.addScriptTag({ content: axe });
  const v = await page.evaluate(async () =>
    (await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag22aa"] })).violations.map(
      (x) => `${x.id}(${x.nodes.length})`,
    ),
  );
  check(`${label}: axe clean`, v.length === 0, v.join(" "));
};

console.log("query | before | after | first result");
for (const q of Object.keys(BEFORE)) {
  await page.goto(`${base}/search/?q=${encodeURIComponent(q)}`);
  await page.waitForFunction(
    () => document.querySelectorAll("[data-search-results] li").length > 0,
  );
  const n = await page.locator("[data-search-results] li").count();
  const first = await page.locator("[data-search-results] li a").first().innerText();
  console.log(`${q} | ${BEFORE[q]} | ${n} | ${first}`);
  check(`"${q}" finds results`, n >= 1);
  await page.waitForFunction(() =>
    /\d+ results/.test(document.querySelector("[data-search-count]").textContent),
  );
}
check(
  "the count is a polite live region",
  (await page.locator("[data-search-count]").getAttribute("aria-live")) === "polite",
);
await axeRun("results");

await page.goto(`${base}/search/?q=zzzxq`);
await page.waitForSelector("[data-search-empty]:not([hidden])");
check(
  "empty state shows suggestions",
  (await page.locator("[data-search-suggest] a").count()) >= 6,
);
await page.waitForFunction(() =>
  /0 results/.test(document.querySelector("[data-search-count]").textContent),
);
await axeRun("empty state");
await page.locator("[data-search-suggest] a").first().focus();
await page.keyboard.press("Enter");
await page.waitForFunction(() => document.querySelectorAll("[data-search-results] li").length > 0);
check(
  "a suggestion searches and returns focus to the box",
  (await page.evaluate(() => document.activeElement.id)) === "q",
);

await page.goto(`${base}/search/`);
await page.waitForSelector("[data-search-suggest] a");
await page.evaluate(() => document.documentElement.setAttribute("data-ui-lang", "es"));
await page.fill("#q", "zzzxq");
await page.waitForSelector("[data-search-empty]:not([hidden])");
const es = await page.locator("[data-search-suggest] a").allInnerTexts();
check(
  "Spanish suggestions follow the language toggle",
  es.includes("cognados") && !es.includes("cognates"),
  es.join(", "),
);

await page.setViewportSize({ width: 375, height: 800 });
await page.goto(`${base}/search/?q=hablar`);
await page.waitForFunction(() => document.querySelectorAll("[data-search-results] li").length > 0);
check(
  "375px: no horizontal scroll (results)",
  await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
);
await page.goto(`${base}/search/?q=zzzxq`);
await page.waitForSelector("[data-search-empty]:not([hidden])");
check(
  "375px: no horizontal scroll (empty state)",
  await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
);
check("no page errors", errors.length === 0, errors.join(" | "));

await browser.close();
server.close();
const failed = results.filter((x) => !x).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);

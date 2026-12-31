// Regression: desktop layout must not undo the existing one-question pagination.
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, resolve } from "node:path";
import { chromium } from "playwright";
import { REPO_ROOT } from "./lib/curriculum-source.mjs";

const root = resolve(REPO_ROOT);
const mime = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".wasm": "application/wasm",
};
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  const file = [path, path + ".html", "/public" + path]
    .map((p) => resolve(root, "." + p))
    .find((p) => p.startsWith(root + "/") && existsSync(p) && statSync(p).isFile());
  if (!file) return void res.writeHead(404).end();
  res.writeHead(200, { "Content-Type": mime[extname(file)] || "application/octet-stream" });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
let browser;
try {
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
  for (const width of [390, 930, 960, 1363]) {
    for (const lang of ["en", "es"]) {
      const page = await browser.newPage({
        viewport: { width, height: 844 },
        locale: lang === "es" ? "es-US" : "en-US",
      });
      const where = width + " " + lang;
      await page.goto(
        "http://127.0.0.1:" +
          server.address().port +
          "/lessons/2-11-part2/homework.html?lang=" +
          lang,
      );
      await page.waitForSelector("html[data-hw-lab-release]");
      const quick = page.getByRole("button", {
        name: lang === "es" ? "Práctica rápida" : "Quick practice",
        exact: true,
      });
      await quick.click();
      const cards = page.locator("#hw_panel_check .problem-section:visible");
      assert.equal(await cards.count(), 1, where + " initial pagination");
      const first = page.locator("#problem_0");
      await first
        .locator("label")
        .filter({ hasText: /Multiply|Multiplicar/ })
        .click();
      await first.locator('[data-act="checkProblem"]').click();
      assert.ok(
        await first.evaluate((el) => el.classList.contains("incorrect")),
        where + " wrong answer feedback",
      );
      const hint = first.locator("details[data-coach-levels]");
      await hint.locator("summary").first().click();
      assert.ok(await hint.evaluate((el) => el.open), where + " hint opens");
      await first.getByRole("button", { name: /Open scratchpad|Abrir pizarra/ }).click();
      await page.locator(".scratchpad-close-btn").click();
      await first
        .locator("label")
        .filter({ hasText: /Subtract|Restar/ })
        .click();
      await first.locator('[data-act="checkProblem"]').click();
      await first.locator('.hw-next-cta [data-act="hwGoToNextPractice"]').click();
      await page.waitForFunction(
        () => document.activeElement?.closest(".problem-section")?.id === "problem_1",
      );
      assert.equal(await cards.count(), 1, where + " next pagination");
      assert.equal(await cards.first().getAttribute("id"), "problem_1", where + " next card");
      await page.keyboard.press("Tab");
      assert.equal(
        await page.evaluate(() => document.activeElement?.closest(".problem-section")?.id),
        "problem_1",
        where + " tab stays in new problem",
      );
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        where + " horizontal overflow",
      );
      await page.emulateMedia({ media: "print" });
      assert.ok(
        await page.locator("#problem_1").evaluate((el) => getComputedStyle(el).display !== "grid"),
        where + " screen grid not applied to print",
      );
      console.log("PASS", where);
      await page.close();
    }
  }
} finally {
  await browser?.close();
  server.close();
}

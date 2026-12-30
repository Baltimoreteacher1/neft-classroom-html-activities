// The stepper numbers every extra problem, so every one it lands on has to be on screen.
import assert from "node:assert/strict";
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import test, { after } from "node:test";
import { chromium } from "playwright";
import { skipExit } from "./lib/skip-exit.mjs";

const ROOT = new URL("../", import.meta.url).pathname;
const MIME = {
  ".css": "text/css",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};
const server = createServer((request, response) => {
  let file = normalize(join(ROOT, decodeURIComponent(new URL(request.url, "http://x").pathname)));
  if (file.startsWith(ROOT) && existsSync(file) && statSync(file).isDirectory())
    file = join(file, "index.html");
  if (!file.startsWith(ROOT) || !existsSync(file)) return response.writeHead(404).end();
  response.setHeader("content-type", MIME[extname(file)] || "application/octet-stream");
  createReadStream(file).pipe(response);
});

let browser;
try {
  browser = await chromium.launch();
} catch (error) {
  skipExit(`no browser: ${error.message.split("\n")[0]}`);
}
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const origin = `http://127.0.0.1:${server.address().port}`;

/** The stepper's current problem: its number, and whether the family can see its card. */
const current = () => {
  const dots = [...document.querySelectorAll(".hw-trail__dot")];
  const card = [...document.querySelectorAll("#hw_panel_check .problem-section")].find((p) =>
    p.classList.contains("is-active-problem"),
  );
  return {
    of: dots.length,
    id: card?.id || null,
    seen: Boolean(card?.querySelector(".problem-stem")?.checkVisibility()),
  };
};

after(async () => {
  await browser.close();
  server.close();
});

async function extendedPractice() {
  const context = await browser.newContext({ viewport: { width: 375, height: 667 } });
  const page = await context.newPage();
  await page.goto(`${origin}/lessons/4-1/homework.html`, { waitUntil: "load" });
  await page.click("#hw_tab_check");
  await page.locator("details.hw-lab-extras > summary").click();
  await page.locator('.homework-tab-extra[data-open-sheet="hw_explore_sheet"]').click();
  await page.locator('[data-act="chooseExtendedPractice"]').click();
  await page.locator(".hw-trail__dot").nth(12).waitFor();
  return page;
}

test("Next never lands on a problem the family cannot see", async () => {
  const page = await extendedPractice();
  const next = page.locator('[data-act="fpNextCurrent"]').filter({ visible: true }).first();
  const total = (await page.evaluate(current)).of;
  for (let step = 1; step < total; step += 1) {
    await next.click();
    await page.waitForFunction(
      (n) =>
        document.querySelectorAll("#hw_panel_check .is-active-problem")[0]?.id === `problem_${n}`,
      step,
    );
    const now = await page.evaluate(current);
    assert.ok(now.seen, `${now.id} (step ${step + 1} of ${total}) is current but off screen`);
  }
  await page.context().close();
});

test("A numbered dot for a later problem opens it", async () => {
  const page = await extendedPractice();
  await page.locator(".hw-trail__dot").nth(13).click();
  await page.waitForTimeout(400);
  const now = await page.evaluate(current);
  assert.equal(now.id, "problem_13");
  assert.ok(now.seen, "problem 14 was chosen but its card is in a closed box");
  await page.context().close();
});

// The family page's language control stacked into three rows between about 368px and 768px wide,
// because the top bar is held to one line there. It must stay one line and nothing may run off screen.
import assert from "node:assert/strict";
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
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

try {
  const page = await browser.newPage();
  const problems = [];
  // Spanish labels are longer, and 6-6 builds its own page, so both are swept.
  for (const path of ["3-2/homework.html", "3-2/homework.html?lang=es", "6-6/homework.html"]) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${origin}/lessons/${path}`, { waitUntil: "load" });
    await page.waitForFunction(() => document.documentElement.dataset.hwLabRelease !== undefined);
    await page.evaluate(() => document.fonts.ready);
    for (let width = 320; width <= 900; width += 4) {
      await page.setViewportSize({ width, height: 844 });
      const bar = await page.evaluate(() => {
        const shown = (e) => e.getBoundingClientRect().width > 1;
        const langs = [...document.querySelectorAll(".hw-hero .lang-toggle-btn")].filter(shown);
        const controls = [...document.querySelectorAll(".hw-topbar a, .hw-topbar button")].filter(
          shown,
        );
        return {
          rows: new Set(langs.map((b) => Math.round(b.getBoundingClientRect().top))).size,
          past: controls
            .filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5)
            .map((e) => e.getAttribute("aria-label") || e.textContent.trim()),
        };
      });
      if (bar.rows !== 1 || bar.past.length) problems.push({ path, width, ...bar });
    }
  }
  assert.deepEqual(problems, []);
  console.log("family top bar: OK (language control on one line, 320 to 900px)");
} finally {
  await browser.close();
  server.close();
}

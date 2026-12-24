// The course bar must fit narrow phones. It grew past the screen when "Practice" became "Practice sheets", which
// made whole pages scroll sideways. Every page that carries the bar is measured at three phone widths.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";
import { chromium } from "playwright";
import { skipExit } from "./lib/skip-exit.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const MIME = {
  ".css": "text/css",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};
const pages = execFileSync("git", ["grep", "-l", "ewl-course-links", "--", "*.html"], {
  cwd: ROOT,
  encoding: "utf8",
})
  .trim()
  .split("\n");
assert.ok(
  pages.length > 100,
  `only ${pages.length} pages carry the course bar; the search is broken`,
);

let browser;
try {
  browser = await chromium.launch({ headless: true });
} catch {
  process.exit(skipExit("no Chromium for the course bar phone test"));
}

const server = createServer((request, response) => {
  let file = normalize(
    join(ROOT, decodeURIComponent(new URL(request.url, "http://localhost").pathname)),
  );
  if (file.startsWith(ROOT) && existsSync(file) && statSync(file).isDirectory())
    file = join(file, "index.html");
  if (!file.startsWith(ROOT) || !existsSync(file)) return response.writeHead(404).end();
  response.setHeader("content-type", MIME[extname(file)] || "application/octet-stream");
  createReadStream(file).pipe(response);
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const origin = `http://127.0.0.1:${server.address().port}`;

const tooWide = [];
try {
  // Scripts stay off: the bar is static HTML, and this keeps a sweep of every page short.
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  for (const file of pages) {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto(`${origin}/${file}`, { waitUntil: "load" });
    for (const width of [320, 360, 375]) {
      await page.setViewportSize({ width, height: 800 });
      const { right, brandLines, covered } = await page.evaluate(() => {
        let max = 0;
        const controls =
          ".ewl-course-nav a, .ewl-course-nav summary, .ewl-course-nav button#udlFloatingLauncher";
        for (const el of document.querySelectorAll(controls)) {
          const box = el.getBoundingClientRect();
          if (box.width) max = Math.max(max, box.right);
        }
        const brand = document.querySelector(".ewl-course-brand");
        const button = document
          .querySelector(".ewl-course-nav button#udlFloatingLauncher")
          ?.getBoundingClientRect();
        const b = brand?.getBoundingClientRect();
        const covered = Boolean(
          button?.width && b && button.left < b.right - 1 && button.top < b.bottom,
        );
        const name = [...(brand?.childNodes ?? [])].find(
          (n) => n.nodeType === 3 && n.textContent.trim(),
        );
        const range = document.createRange();
        if (name) range.selectNodeContents(name);
        return {
          right: Math.round(max),
          brandLines: name ? range.getClientRects().length : 1,
          covered,
        };
      });
      if (right > width) tooWide.push(`${file} at ${width}px: the bar ends at ${right}px`);
      if (covered) tooWide.push(`${file} at ${width}px: "Reading supports" covers the site name`);
      if (brandLines > 1) tooWide.push(`${file} at ${width}px: the site name breaks across lines`);
    }
  }
} finally {
  await browser.close();
  server.close();
}

assert.equal(
  tooWide.length,
  0,
  `${tooWide.length} too wide, for example:\n${tooWide.slice(0, 8).join("\n")}`,
);
console.log(`course bar: fits 320, 360 and 375px on all ${pages.length} pages that carry it.`);

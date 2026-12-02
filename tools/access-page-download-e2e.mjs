#!/usr/bin/env node
/**
 * Print / Word / PDF strip on lesson and skill pages, driven in a real browser: for each route the strip appears under
 * the heading, "Word file" saves a real .docx (zip), "PDF file" saves a real .pdf (%PDF), the page has no console
 * errors from the export code, and axe finds nothing in the strip at desktop and 375px. A missing browser is a SKIP
 * locally and a FAIL in CI. Not in qa:loop.
 */
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import http from "node:http";
import { extname, join } from "node:path";
import { REPO_ROOT } from "./lib/access-lab-content.mjs";

let chromium;
let AxeBuilder;
try {
  ({ chromium } = await import("playwright"));
  AxeBuilder = (await import("@axe-core/playwright")).default;
} catch {
  console.warn("access-page-download-e2e: SKIP — playwright or axe is not installed.");
  process.exit(process.env.CI ? 1 : 0);
}
const ROUTES = [
  "twr",
  "sentences",
  "evidence",
  "construction",
  "language-labs",
  "newsroom",
  "scaffold",
  "write",
  "learn",
  "units",
];
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
};
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  let file = join(REPO_ROOT, p.endsWith("/") ? `${p}index.html` : p);
  if (!existsSync(file) || statSync(file).isDirectory()) {
    if (p.startsWith("/access-practice-lab/") && !/\.[a-z0-9]+$/i.test(p))
      file = join(REPO_ROOT, "access-practice-lab/index.html");
    else return res.writeHead(404).end();
  }
  res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
  createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, resolve));
const base = `http://localhost:${server.address().port}`;
const failures = [];
const check = (ok, msg) =>
  ok ? console.log(`ok   ${msg}`) : (failures.push(msg), console.log(`FAIL ${msg}`));
const browser = await chromium.launch();
const ctx = await browser.newContext({
  acceptDownloads: true,
  viewport: { width: 1200, height: 900 },
});
for (const route of ROUTES) {
  const page = await ctx.newPage();
  const errors = [];
  page.on(
    "pageerror",
    (e) => /download|pdf|export|virtual file/i.test(String(e)) && errors.push(String(e)),
  );
  page.on(
    "console",
    (m) => m.type() === "error" && /download|pdf|export/i.test(m.text()) && errors.push(m.text()),
  );
  await page.goto(`${base}/access-practice-lab/${route}?grades=3-5`);
  await page.waitForSelector("#app h1", { timeout: 20000 });
  await page.waitForSelector(".dl-page", { timeout: 10000 }).catch(() => {});
  check((await page.locator(".dl-page").count()) === 1, `${route}: one download strip`);
  for (const [action, magic] of [
    ["docx", "PK"],
    ["pdf-file", "%PDF"],
  ]) {
    const [download] = await Promise.all([
      page.waitForEvent("download", { timeout: 45000 }).catch(() => null),
      page.click(`.dl-page [data-dl="${action}"]`).catch(() => null),
    ]);
    let head = "";
    if (download)
      head = readFileSync(await download.path())
        .subarray(0, 4)
        .toString("latin1");
    check(
      Boolean(download) && head.startsWith(magic),
      `${route}: ${action} saves a real file (${download?.suggestedFilename() || "no download"})`,
    );
  }
  check(errors.length === 0, `${route}: no export errors ${errors[0] || ""}`);
  await page.close();
}
for (const width of [1200, 375]) {
  const page = await (await browser.newContext({ viewport: { width, height: 800 } })).newPage();
  await page.goto(`${base}/access-practice-lab/twr?grades=3-5`);
  await page.waitForSelector(".dl-page");
  const axe = await new AxeBuilder({ page })
    .include(".dl-page")
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  check(
    axe.violations.length === 0,
    `strip passes axe at ${width}px ${axe.violations.map((v) => v.id)}`,
  );
  check(
    !(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)),
    `no horizontal overflow at ${width}px`,
  );
}
await browser.close();
server.close();
console.log(
  failures.length
    ? `\naccess-page-download-e2e: ${failures.length} FAILED`
    : "\naccess-page-download-e2e: all passed",
);
process.exit(failures.length ? 1 : 0);

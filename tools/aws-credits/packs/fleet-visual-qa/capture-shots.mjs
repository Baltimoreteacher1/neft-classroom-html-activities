#!/usr/bin/env node
/**
 * capture-shots.mjs: first-screen screenshots of every page in the fleet at 390px and 1280px, plus the
 * cheap facts a browser can state for free (horizontal overflow, broken images, console errors).
 * The vision pack reads the manifest this writes. Local only: nothing here talks to AWS.
 *
 *   node tools/aws-credits/packs/fleet-visual-qa/capture-shots.mjs [--out DIR] [--dist] [--origin URL]
 *                                                                 [--only REGEX] [--limit N] [--concurrency 4]
 *     --dist      serve ./dist (run `npm run build` first; Vite-built pages render correctly only there)
 *     --origin    use a server that is already running instead of a static one
 *     default     serve the source tree, which is right for the pages that ship verbatim
 * Output: <out>/<slug>@390.png, <slug>@1280.png and <out>/manifest.json (default
 * reports/aws-bedrock/fleet-visual-qa/shots/). Re-running skips pages already captured.
 * Exit 3 when no browser is available (a missing browser is a SKIP, never a pass).
 */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { SKIP_EXIT } from "../../../lib/skip-exit.mjs";
import { listPages } from "./pages.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
export const VIEWPORTS = [
  { name: "390", width: 390, height: 844, mobile: true },
  { name: "1280", width: 1280, height: 800, mobile: false },
];
const TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
};
const NOISE = /web-vitals|\/api\/|favicon|Failed to load resource/i;

/** A static server over a directory; a path that resolves outside it is a 404. */
export function serveDir(dir) {
  const base = resolve(dir);
  const server = createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url || "/", "http://x").pathname);
    if (p.endsWith("/")) p += "index.html";
    for (const b of [base, join(base, "public")]) {
      const f = resolve(b, `.${p}`);
      if (f.startsWith(`${base}/`) && existsSync(f) && statSync(f).isFile()) {
        res.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream" });
        return void res.end(readFileSync(f));
      }
    }
    res.writeHead(404).end();
  });
  return new Promise((ok) =>
    server.listen(0, "127.0.0.1", () =>
      ok({ server, origin: `http://127.0.0.1:${server.address().port}` }),
    ),
  );
}

async function shoot(browser, origin, page, vp, outDir) {
  const ctx = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    isMobile: vp.mobile,
    hasTouch: vp.mobile,
    reducedMotion: "reduce",
  });
  const p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(String(e.message).slice(0, 120)));
  p.on(
    "console",
    (m) => m.type() === "error" && !NOISE.test(m.text()) && errors.push(m.text().slice(0, 120)),
  );
  const file = join(outDir, `${page.slug}@${vp.name}.png`);
  try {
    const resp = await p.goto(`${origin}${page.url}`, { waitUntil: "load", timeout: 20000 });
    await p.waitForTimeout(400);
    const facts = await p.evaluate(() => {
      const vis = (el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      };
      return {
        overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
        brokenImages: [...document.images]
          .filter((i) => vis(i) && i.complete && i.naturalWidth === 0)
          .map((i) => (i.getAttribute("src") || "").slice(0, 100)),
        textLength: (document.body?.innerText || "").trim().length,
      };
    });
    await p.screenshot({ path: file });
    return {
      ok: true,
      status: resp?.status() ?? 0,
      file,
      ...facts,
      consoleErrors: errors.slice(0, 5),
    };
  } catch (e) {
    return { ok: false, error: String(e.message).split("\n")[0].slice(0, 160), file: null };
  } finally {
    await ctx.close();
  }
}

export async function captureFleet({ pages, origin, outDir, concurrency = 4, log = () => {} }) {
  mkdirSync(outDir, { recursive: true });
  const manifestPath = join(outDir, "manifest.json");
  const done = existsSync(manifestPath)
    ? JSON.parse(readFileSync(manifestPath, "utf8"))
    : { pages: {} };
  let browser;
  try {
    browser = await chromium.launch(
      process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
    );
  } catch (e) {
    return { skipped: `no browser (${String(e.message).split("\n")[0]})` };
  }
  const todo = pages.filter((p) => !done.pages[p.file]?.shots?.["390"]?.ok);
  let i = 0;
  const worker = async () => {
    for (let n = i++; n < todo.length; n = i++) {
      const pg = todo[n];
      const shots = {};
      for (const vp of VIEWPORTS) shots[vp.name] = await shoot(browser, origin, pg, vp, outDir);
      done.pages[pg.file] = { url: pg.url, slug: pg.slug, shots };
      if (n % 25 === 0) {
        writeFileSync(manifestPath, `${JSON.stringify(done)}\n`);
        log(`captured ${n + 1}/${todo.length}`);
      }
    }
  };
  await Promise.all(Array.from({ length: concurrency }, worker));
  await browser.close();
  writeFileSync(manifestPath, `${JSON.stringify(done, null, 1)}\n`);
  return { captured: todo.length, total: pages.length, manifestPath };
}

async function main(argv) {
  const opt = (n, d) => {
    const i = argv.indexOf(`--${n}`);
    return i >= 0 ? argv[i + 1] : d;
  };
  const outDir = resolve(opt("out", join(ROOT, "reports/aws-bedrock/fleet-visual-qa/shots")));
  let pages = listPages(ROOT, { only: opt("only") });
  if (opt("limit")) pages = pages.slice(0, Number(opt("limit")));
  let served = null;
  let origin = opt("origin");
  if (!origin) {
    const dir = argv.includes("--dist") ? join(ROOT, "dist") : ROOT;
    if (!existsSync(dir)) throw new Error(`${dir} does not exist (run npm run build for --dist)`);
    served = await serveDir(dir);
    origin = served.origin;
  }
  const r = await captureFleet({
    pages,
    origin,
    outDir,
    concurrency: Number(opt("concurrency", 4)),
    log: console.log,
  });
  served?.server.close();
  if (r.skipped) {
    console.error(`capture-shots: ${r.skipped}`);
    process.exit(SKIP_EXIT);
  }
  console.log(`captured ${r.captured} new of ${r.total} pages -> ${r.manifestPath}`);
}

if (resolve(process.argv[1] || "") === fileURLToPath(import.meta.url))
  main(process.argv.slice(2)).catch((e) => {
    console.error(`capture-shots: ${e.message}`);
    process.exit(1);
  });

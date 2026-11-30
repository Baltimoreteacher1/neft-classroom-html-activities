#!/usr/bin/env node
/* =============================================================================
 * validate-language-page-placeholders.mjs — nothing a visitor can see on thelanguagepage.com is a stand-in.
 *
 * WHY THIS EXISTS. Until 2026-11-30 the lab told learners in Kindergarten, Grade 1 and Grades 2-3 that their
 * "Practice tests ... are coming soon" and that "The weekly plan ... is coming soon", on production, while the
 * home page said every grade was ready. No source grep caught it: the sentence is built from a template per band and
 * only a browser that opens each view for each band prints it. Per-view assertions (studio-wida-view.test.mjs) cover
 * one view each; nothing swept the product.
 *
 * WHAT IT READS. The text a person or a screen reader gets: rendered `innerText` plus `aria-label`, `title` and `alt`
 * values. Source is not read: a dead branch no band reaches is not user-facing.
 *
 * WHAT IT SWEEPS. Every Practice Lab route in the sitemap, and the band-sensitive views, once per grade pick
 * (K, 1, 2-3, 4-5, 6-8) through `?grades=`. The front layer generated into lp/ is scanned directly (no browser).
 *
 * ALLOW-LIST. data/language-page-placeholder-allow.json: { route, phrase, reason }. A phrase there must be
 * defensible to a teacher reading it (a quoted source title, a word a lesson teaches). Not a way to ship an
 * unfinished feature: the entry names why the visitor is not being told something is missing.
 *
 * MODES
 *   node tools/validate-language-page-placeholders.mjs              the source tree
 *   node tools/validate-language-page-placeholders.mjs --live [BASE] production (after a ship)
 *
 * Self-tests run first. No Chromium: SKIP (exit 3 locally, 1 in CI). Never a pass.
 * ========================================================================== */
import { readdirSync, readFileSync } from "node:fs";
import http from "node:http";
import { join, relative } from "node:path";
import { SITEMAP_PATHS } from "../functions/_lib/language-page.js";
import { REPO_ROOT } from "./lib/access-lab-content.mjs";
import { serveAccess } from "./lib/access-serve.mjs";
import { skipExit } from "./lib/skip-exit.mjs";

const args = process.argv.slice(2);
const live = args.includes("--live");
const liveBase =
  (live &&
    args[args.indexOf("--live") + 1]?.startsWith("http") &&
    args[args.indexOf("--live") + 1]) ||
  "https://thelanguagepage.com";

/** Grade picks the lab home offers (access-practice-lab/src/grade-bands.js GRADE_PICKS), as `?grades=` values. */
export const BANDS = ["K", "1", "2-3", "4-5", "6-8"];
/** Lab views whose content depends on the band and that have no sitemap row of their own. */
export const BAND_VIEWS = [
  "tests",
  "road",
  "learn",
  "library",
  "goals",
  "diagnostic",
  "family",
  "missions",
  "passport",
  "twr",
  "vocabulary-academy",
  "access-prep",
  "program",
  "units",
  "start",
];
/** Fewest pages a sweep may read before it counts as having checked anything. */
const MIN_PAGES = live ? 60 : 55;

export const PATTERNS = [
  /coming soon/i,
  /under construction/i,
  /lorem ipsum/i,
  /placeholder (?:text|image|art|content)/i,
  /dummy (?:text|content|data)/i,
  /not (?:been )?published yet/i,
  /not ready yet/i,
  /\bTODO\b/,
  /\bTBD\b/,
  /\bFIXME\b/,
  /pr[óo]ximamente/i,
  /llegar[áa]n? pronto/i,
  /en construcci[óo]n/i,
  /todav[íi]a no (?:est[áa]n?|lista|publicad)/i,
];

/** Placeholder phrases in `text`, each once, as the matched string. */
export function findPlaceholders(text) {
  const hits = [];
  for (const re of PATTERNS) {
    const m = re.exec(text);
    if (m) hits.push(m[0]);
  }
  return hits;
}

/** Hits that no allow-list row covers for this route. */
export function unallowed(route, hits, allow) {
  return hits.filter(
    (h) =>
      !allow.some(
        (a) =>
          a.reason?.length > 20 &&
          h.toLowerCase() === String(a.phrase).toLowerCase() &&
          (a.route === "*" || a.route === route),
      ),
  );
}

/** Visible text and accessible names of an HTML file, with scripts, styles and tags removed. */
export function htmlText(html) {
  const names = [...html.matchAll(/\b(?:aria-label|title|alt)="([^"]*)"/g)].map((m) => m[1]);
  const body = html
    .replace(/<(script|style|template|noscript)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ");
  return `${body} ${names.join(" ")}`.replace(/\s+/g, " ");
}

const ALLOW_PATH = join(REPO_ROOT, "data/language-page-placeholder-allow.json");
const allow = JSON.parse(readFileSync(ALLOW_PATH, "utf8")).allow || [];

let failed = 0;
const fail = (msg) => {
  failed++;
  console.error(`  FAIL  ${msg}`);
};
const pass = (msg) => console.log(`  ok    ${msg}`);

// ---- pure self-tests: the detector must fire on every seeded phrase and stay quiet on real prose
{
  const seeded = [
    "Practice tests for Grades K are coming soon.",
    "El plan semanal llegará pronto.",
    "Próximamente",
    "Lorem ipsum dolor sit amet",
    "TODO write this",
    "Reading not ready yet",
    "This reading is not published yet",
    "TBD",
    "Kindergarten (coming soon)",
    "Under construction",
  ];
  for (const s of seeded) if (!findPlaceholders(s).length) fail(`detector missed: ${s}`);
  const clean = [
    "Finish as soon as you can, then check your work.",
    "Which animal will come soon after the rain?",
    "A to-do list helps a family plan the week.",
    "Practice test Form A",
    "Tomorrow we will read a new story.",
  ];
  for (const s of clean) if (findPlaceholders(s).length) fail(`detector flagged real prose: ${s}`);
  if (findPlaceholders(htmlText('<p>ok</p><img alt="Coming soon badge">')).length !== 1)
    fail("htmlText did not read an alt value");
  if (findPlaceholders(htmlText("<script>var s='coming soon'</script><p>fine</p>")).length)
    fail("htmlText read inside a script");
  const row = {
    route: "/r",
    phrase: "coming soon",
    reason: "A quoted book title the lesson reads.",
  };
  if (unallowed("/r", ["coming soon"], [row]).length) fail("an allow-list row did not apply");
  if (!unallowed("/other", ["coming soon"], [row]).length)
    fail("an allow-list row leaked to another route");
  if (!unallowed("/r", ["coming soon"], [{ ...row, reason: "ok" }]).length)
    fail("an allow-list row with no real reason was accepted");
  if (!failed) pass("detector fires on every seeded placeholder and stays quiet on real prose");
}

const selfFailed = failed;
// ---- front layer generated into lp/: plain files, no browser
const lpHits = [];
{
  const walk = (dir) =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory()
        ? walk(join(dir, e.name))
        : e.name.endsWith(".html")
          ? [join(dir, e.name)]
          : [],
    );
  const files = walk(join(REPO_ROOT, "lp"));
  for (const f of files) {
    const route = `/${relative(join(REPO_ROOT, "lp"), f)}`;
    for (const h of unallowed(route, findPlaceholders(htmlText(readFileSync(f, "utf8"))), allow))
      lpHits.push(`${route}: "${h}"`);
  }
  if (files.length < 20)
    fail(`read only ${files.length} lp/ pages: a scan of almost nothing proves nothing`);
  for (const h of lpHits) fail(`lp ${h}`);
  if (!lpHits.length && files.length >= 20)
    pass(`${files.length} generated lp/ pages carry no placeholder text`);
}

if (selfFailed) process.exit(1);

// ---- browser
const { chromium } = await import("playwright");
let browser;
try {
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
} catch {
  process.exit(skipExit("no Chromium available", "Set PW_CHROMIUM_PATH to a system Chromium"));
}

/** Rendered text and accessible names of one page. */
async function read(page, url) {
  const res = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
  await page
    .waitForFunction(() => (document.body?.innerText || "").trim().length > 150, null, {
      timeout: 12000,
    })
    .catch(() => {});
  await page.waitForTimeout(live ? 900 : 350);
  const text = await page.evaluate(() => {
    const names = [...document.querySelectorAll("[aria-label],[title],img[alt]")].map(
      (n) => n.getAttribute("aria-label") || n.getAttribute("title") || n.getAttribute("alt") || "",
    );
    return `${document.body.innerText} ${names.join(" ")}`;
  });
  return { status: res?.status() ?? 0, text };
}

async function sweep(base, targets) {
  const ctx = await browser.newContext();
  await ctx.route("**/*", (route) => {
    const u = new URL(route.request().url());
    return u.host === new URL(base).host || !/^https?:$/.test(u.protocol)
      ? route.continue()
      : route.abort();
  });
  const results = [];
  const queue = [...targets];
  const worker = async () => {
    const page = await ctx.newPage();
    for (let t = queue.shift(); t; t = queue.shift()) {
      try {
        const r = await read(page, base + t.url);
        results.push({ ...t, ...r });
      } catch (e) {
        results.push({ ...t, status: 0, text: "", error: String(e).slice(0, 100) });
      }
    }
    await page.close();
  };
  await Promise.all(Array.from({ length: live ? 4 : 6 }, worker));
  await ctx.close();
  return results;
}

function fixtureServer() {
  const srv = http.createServer((_req, res) => {
    res.writeHead(200, { "content-type": "text/html" });
    res.end(
      `<!doctype html><title>t</title><body><p>${"Real page text. ".repeat(20)}</p><button aria-label="Kindergarten (coming soon)">K</button></body>`,
    );
  });
  return new Promise((ok) =>
    srv.listen(0, "127.0.0.1", () =>
      ok({
        base: `http://127.0.0.1:${srv.address().port}`,
        close: () => new Promise((r) => srv.close(() => r())),
      }),
    ),
  );
}

// ---- browser self-test: a page whose only defect is an aria-label must be caught
{
  const fx = await fixtureServer();
  const [r] = await sweep(fx.base, [{ route: "/", url: "/" }]);
  await fx.close();
  if (!findPlaceholders(r.text).length)
    fail("browser self-test: a placeholder in an aria-label was not read");
  else pass("browser self-test: a placeholder in an accessible name is caught");
}
if (failed > lpHits.length) {
  await browser.close();
  console.error(
    `\nvalidate-language-page-placeholders: ${failed - lpHits.length} self-test failure(s) before the sweep`,
  );
  process.exit(1);
}

// ---- the sweep
let server;
let base = liveBase;
if (!live) {
  const s = await serveAccess();
  server = s.server;
  base = s.base;
}
const LAB = "/access-practice-lab";
const labRoutes = [
  ...new Set([
    ...SITEMAP_PATHS.filter((p) => p.startsWith(`${LAB}/`) || p === LAB),
    ...BAND_VIEWS.map((v) => `${LAB}/${v}/`),
  ]),
];
const targets = [];
for (const r of labRoutes)
  for (const b of BANDS) targets.push({ route: r, band: b, url: `${r}?grades=${b}` });
if (live)
  for (const p of SITEMAP_PATHS.filter((x) => !x.startsWith(LAB)))
    targets.push({ route: p, band: "", url: p });

const results = await sweep(base, targets);
await browser.close();
if (server) server.close();

const read_ = results.filter((r) => r.status >= 200 && r.status < 400 && r.text.length > 150);
if (live && results.every((r) => r.status === 0))
  process.exit(
    skipExit("production unreachable from here", "Run where thelanguagepage.com resolves"),
  );
if (read_.length < MIN_PAGES)
  fail(
    `read only ${read_.length} of ${targets.length} pages (floor ${MIN_PAGES}): a sweep that read almost nothing proves nothing`,
  );

const seen = new Map();
for (const r of read_) {
  for (const h of unallowed(r.route, findPlaceholders(r.text), allow)) {
    const k = `${r.route}\u0000${h}`;
    const e = seen.get(k) || { route: r.route, phrase: h, bands: [] };
    e.bands.push(r.band || "-");
    seen.set(k, e);
  }
}
for (const e of seen.values()) fail(`${e.route} says "${e.phrase}" (band ${e.bands.join(", ")})`);

if (failed) {
  console.error(
    `\nvalidate-language-page-placeholders: FAIL — ${failed} problem(s) across ${read_.length} pages (${live ? liveBase : "source tree"})`,
  );
  console.error(
    "  A visitor was told something is missing. Build it, or remove the route until it exists; never ship the stand-in.",
  );
  process.exit(1);
}
pass(
  `${read_.length} pages (${BANDS.length} bands) carry no placeholder text (${live ? liveBase : "source tree"})`,
);
console.log("validate-language-page-placeholders: PASS");

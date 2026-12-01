#!/usr/bin/env node
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";
/* Browser checks for the flag-gated cause-and-effect prototype (access-practice-lab/prototypes/cause-effect/).
 * Serves the repo root on a random port; no network. Run: node tools/wida-slice-prototype-e2e.mjs
 * Checks: flag off shows nothing; steps and pause work; reduced motion shows no animation; WebGL missing falls back to a picture;
 * axe (WCAG 2.2 AA) is clean in EN / EN+ES / dark; no overflow at 375px; payload budgets hold. */
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const DIR = "access-practice-lab/prototypes/cause-effect/";
const BUDGET = { initialGzip: 30 * 1024, threeGzip: 150 * 1024 };
const TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
};
const server = http
  .createServer((req, res) => {
    let p = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname));
    if (p.startsWith(ROOT) && fs.existsSync(p) && fs.statSync(p).isDirectory())
      p = path.join(p, "index.html");
    if (!p.startsWith(ROOT) || !fs.existsSync(p)) {
      res.writeHead(404);
      return res.end();
    }
    res.writeHead(200, { "content-type": TYPES[path.extname(p)] || "application/octet-stream" });
    res.end(fs.readFileSync(p));
  })
  .listen(0);
const base = `http://127.0.0.1:${server.address().port}/${DIR}`;
const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? `  (${detail})` : ""}`);
};
const gz = (f) => zlib.gzipSync(fs.readFileSync(ROOT + DIR + f)).length;

const browser = await chromium.launch({
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const open = async (url, { reduce = false, dark = false, w = 1280, noWebgl = false } = {}) => {
  const ctx = await browser.newContext({
    viewport: { width: w, height: 900 },
    reducedMotion: reduce ? "reduce" : "no-preference",
    colorScheme: dark ? "dark" : "light",
  });
  const page = await ctx.newPage();
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && page.errors.push(m.text()));
  if (noWebgl)
    await page.addInitScript(() => {
      const g = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (t, ...a) {
        return /webgl/.test(t) ? null : g.call(this, t, ...a);
      };
    });
  await page.goto(url);
  await page.waitForLoadState("networkidle");
  return page;
};

// 1. flag off
let page = await open(base);
check(
  "flag off: app hidden, notice shown",
  (await page.locator("#app").isHidden()) && (await page.locator("#off").isVisible()),
);
await page.context().close();

// 2. flag on: steps and pause
page = await open(`${base}?proto=cause-effect`);
check("flag on: three cards", (await page.locator(".card").count()) === 3);
await page.click("#next");
check(
  "Next step reveals the cause and announces it",
  (await page.locator(".card.active").getAttribute("data-id")) === "cause" &&
    /Step 1 of 3/.test(await page.textContent("#status")),
);
await page.click("#play");
await page.waitForTimeout(500);
await page.click("#play"); // pause
const frozen = await page.locator(".card.active").getAttribute("data-id");
await page.waitForTimeout(2800);
check(
  "Pause holds the current step",
  (await page.locator(".card.active").getAttribute("data-id")) === frozen,
  frozen,
);
await page.click("#restart");
check("Start over clears the steps", (await page.locator(".card.shown").count()) === 0);
await page.click('[data-lang="both"]');
check("EN + ES shows Spanish with lang=es", (await page.locator('.card [lang="es"]').count()) >= 3);
check(
  "Spanish sentence has no doubled lead word",
  !/\b(Como|Porque) \1\b/i.test(await page.textContent("#sentence")),
);
check("no console or page errors (2D)", page.errors.length === 0, page.errors.join("; "));
await page.context().close();

// 3. reduced motion
page = await open(`${base}?proto=cause-effect`, { reduce: true });
check(
  "reduced motion: every card visible, Play hidden, note shown",
  (await page.locator(".card.shown").count()) === 3 &&
    (await page.locator("#play").isHidden()) &&
    (await page.locator("#motion-note").isVisible()),
);
await page.click("#back");
check(
  "reduced motion: no running animations",
  (await page.evaluate(
    () => document.getAnimations().filter((a) => a.playState === "running").length,
  )) === 0,
);
await page.context().close();

// 4. 3D, with software WebGL
page = await open(`${base}?proto=cause-effect`);
const t3 = Date.now();
await page.click("#open3d");
await page.waitForSelector("#stage3d canvas", { timeout: 15000 });
check("3D: canvas mounts on request", true, `${Date.now() - t3} ms with software GL`);
check(
  "3D: the picture fallback box is not visible while the scene is",
  !(await page.locator("#static3d").isVisible()),
);
await page.click("#next3d");
await page.waitForTimeout(2000);
check("3D: step text announced", /Step 2 of 3/.test(await page.textContent("#status3d")));
await page.focus("#stage3d");
await page.keyboard.press("ArrowLeft");
check(
  "3D: keyboard turns the view without errors",
  page.errors.length === 0,
  page.errors.join("; "),
);
await page.click("#toggle3d");
check(
  "3D: 'Show the picture' swaps to a labelled static picture",
  (await page.locator("#static3d svg[role=img]").count()) === 1 &&
    (await page.locator("#stage3d").isHidden()),
);
await page.context().close();

// 5. WebGL missing
page = await open(`${base}?proto=cause-effect`, { noWebgl: true });
await page.click("#open3d");
await page.waitForSelector("#static3d svg", { timeout: 8000 });
check(
  "no WebGL: static picture shown, step buttons still work",
  (await page.locator("#static3d svg[role=img]").count()) === 1,
);
await page.click("#next3d");
check("no WebGL: caption still updates", /Step 2 of 3/.test(await page.textContent("#status3d")));
await page.context().close();

// 6. axe, overflow
for (const [label, opts, lang] of [
  ["EN", {}, "en"],
  ["EN+ES", {}, "both"],
  ["dark", { dark: true }, "en"],
  ["375px", { w: 375 }, "both"],
]) {
  page = await open(`${base}?proto=cause-effect`, opts);
  await page.click(`[data-lang="${lang}"]`);
  await page.click("#next");
  await page.click("#next");
  await page.click("#open3d").catch(() => {});
  await page.waitForTimeout(1200);
  const r = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  check(
    `axe WCAG 2.2 AA clean (${label})`,
    r.violations.length === 0,
    r.violations.map((v) => `${v.id}×${v.nodes.length}`).join(", "),
  );
  if (opts.w)
    check(
      "no horizontal overflow at 375px",
      !(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)),
    );
  await page.context().close();
}

// 7. budgets
const initial = ["index.html", "proto.css", "proto.js", "data.json"].reduce((s, f) => s + gz(f), 0);
check(
  `initial payload ≤ ${BUDGET.initialGzip / 1024} KB gzip`,
  initial <= BUDGET.initialGzip,
  `${(initial / 1024).toFixed(1)} KB`,
);
const three = gz("vendor/three-core.js") + gz("scene3d.js");
check(
  `3D payload (lazy) ≤ ${BUDGET.threeGzip / 1024} KB gzip, no model or texture files`,
  three <= BUDGET.threeGzip &&
    fs.readdirSync(ROOT + DIR + "vendor").every((f) => /\.(js|txt)$/.test(f)),
  `${(three / 1024).toFixed(1)} KB`,
);

await browser.close();
server.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);

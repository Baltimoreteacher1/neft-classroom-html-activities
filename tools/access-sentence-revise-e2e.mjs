#!/usr/bin/env node
/**
 * Sentence Lab revision tasks in a real browser, keyboard only: repair a comma splice with the builder (selects and
 * radios), compare two revisions, replace a vague word, and switch the connector map. Also asserts: the result is
 * announced in a live region, progress survives a reload, focus is visible, the connector arrow does not animate under
 * prefers-reduced-motion, no horizontal overflow at 375px, no console or page errors, and axe WCAG 2.2 AA.
 *
 *   node tools/access-sentence-revise-e2e.mjs      (serves this working tree on port 5437; BASE=<url> to point elsewhere)
 *
 * A missing browser is a SKIP locally and a FAIL in CI.
 */
import { createReadStream, existsSync, statSync } from "node:fs";
import http from "node:http";
import { extname, join } from "node:path";
import { REPO_ROOT } from "./lib/access-lab-content.mjs";

let chromium;
let AxeBuilder = null;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.warn("access-sentence-revise-e2e: SKIP: playwright is not installed.");
  process.exit(process.env.CI ? 1 : 0);
}
try {
  AxeBuilder = (await import("@axe-core/playwright")).default;
} catch {
  console.warn("access-sentence-revise-e2e: axe-core/playwright is not installed; skipping axe.");
}
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};
function serve(port) {
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    let file = join(REPO_ROOT, p.endsWith("/") ? `${p}index.html` : p);
    if (!existsSync(file) && existsSync(join(REPO_ROOT, "public", p)))
      file = join(REPO_ROOT, "public", p);
    if (!existsSync(file) || statSync(file).isDirectory()) {
      if (p.startsWith("/access-practice-lab/") && !/\.[a-z0-9]+$/i.test(p))
        file = join(REPO_ROOT, "access-practice-lab/index.html");
      else {
        res.writeHead(404);
        return res.end();
      }
    }
    res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
    createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(port, () => resolve(server)));
}

const failures = [];
const ok = (cond, msg) => {
  if (!cond) failures.push(msg);
  console.log(`${cond ? "PASS" : "FAIL"} ${msg}`);
};
let server = null;
let origin = process.env.BASE;
if (!origin) {
  server = await serve(Number(process.env.PORT || 5437));
  origin = `http://localhost:${server.address().port}`;
}
let browser;
try {
  browser = await chromium.launch();
} catch (error) {
  console.warn(`access-sentence-revise-e2e: SKIP: no browser (${error.message.split("\n")[0]})`);
  server?.close();
  process.exit(process.env.CI ? 1 : 0);
}
const url = (path) => `${origin}/access-practice-lab/sentences${path}?grades=6-8`;
const errors = [];
const context = await browser.newContext({
  viewport: { width: 375, height: 800 },
  reducedMotion: "reduce",
});
const page = await context.newPage();
// web-vitals is a Vite build-time import; the source tree served here cannot resolve it (same rule as the craft e2e).
page.on(
  "pageerror",
  (e) => !/web-vitals/.test(e.message) && errors.push(`pageerror: ${e.message}`),
);
page.on(
  "console",
  (m) =>
    m.type() === "error" &&
    !/web-vitals|favicon|Failed to load resource/.test(m.text()) &&
    errors.push(`console: ${m.text()}`),
);
const status = () => page.locator(".cs-task [role=status]").innerText();
// Keyboard only: focus moves with Tab from the element before the target, never with the mouse.
async function tabTo(selector, max = 80) {
  for (let i = 0; i < max; i++) {
    if (await page.evaluate((s) => document.activeElement?.matches(s), selector)) return true;
    await page.keyboard.press("Tab");
  }
  return false;
}
// Type-ahead on a focused select (a letter jumps to the first matching option and fires change; the view re-renders
// and returns focus to the select). Arrow keys on a closed select open the menu on macOS, so letters are used.
async function pickByLetter(selector, letter, value) {
  await page.keyboard.type(letter);
  await page
    .waitForFunction(([s, v]) => document.querySelector(s)?.value === v, [selector, value], {
      timeout: 5000,
    })
    .catch(() => {});
  return (await page.locator(selector).inputValue()) === value;
}
async function common(label) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  ok(overflow <= 1, `${label}: no horizontal overflow at 375px (${overflow}px)`);
  if (AxeBuilder) {
    const res = await new AxeBuilder({ page })
      .include("#app")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    const bad = res.violations.filter((v) => ["serious", "critical"].includes(v.impact));
    ok(!bad.length, `${label}: axe serious/critical 0 (${bad.map((v) => v.id).join(", ")})`);
  }
}

try {
  // ── repair ──
  await page.goto(url("/repair"));
  await page.waitForSelector(".cs-build");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector(".cs-build");
  await common("repair");
  ok(await tabTo("[data-rv-word]"), "repair: Tab reaches the joining-word select");
  ok(await pickByLetter("[data-rv-word]", "s", "so"), "repair: typing s picks 'so'");
  ok(await tabTo("[data-rv-mark]"), "repair: Tab reaches the mark select");
  ok(await pickByLetter("[data-rv-mark]", "c", ","), "repair: typing c picks the comma");
  ok(
    /, so /.test(await page.locator(".cs-preview").innerText()),
    "repair: the preview shows the built repair",
  );
  ok(await tabTo("[data-rv-check]"), "repair: Tab reaches Check");
  const ring = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
  ok(ring && ring !== "none", `repair: focus is visible on Check (${ring})`);
  await page.keyboard.press("Enter");
  await page.waitForSelector(".cs-task .cs-win");
  ok(
    /This repair works/.test(await status()),
    "repair: the result is announced in the live region",
  );
  ok(/Other repairs also work/.test(await status()), "repair: other valid repairs are named");
  await page.reload();
  await page.waitForSelector(".cs-build");
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("accessPracticeLab:v1:craft") || "{}"),
  );
  ok(
    saved?.sentences?.tasks?.mr013?.ok === true,
    "repair: the solved item is saved and survives a reload",
  );
  // Show me: the connector map, with the arrow still under reduced motion.
  ok(await tabTo("[data-rv-go]"), "repair: Tab reaches Next task");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() =>
    /Task 2/.test(document.querySelector("#sl-task")?.textContent || ""),
  );
  ok(await tabTo("[data-rv-hint]"), "repair: Tab reaches Show me");
  await page.keyboard.press("Enter");
  await page.waitForSelector(".cs-map");
  const anim = await page.evaluate(
    () => getComputedStyle(document.querySelector(".cs-map-flow")).animationName,
  );
  ok(anim === "none", `repair: no arrow animation under reduced motion (${anim})`);

  // ── compare ──
  await page.goto(url("/compare"));
  await page.waitForSelector(".cs-compare");
  await common("compare");
  const item = await page.evaluate(async () => {
    const m = await import("/access-practice-lab/src/content/craft-sentences-revise.js");
    return m.compareFor("6-8")[0];
  });
  // A radio group is one Tab stop; arrow keys move the choice (and fire change).
  ok(await tabTo("[data-rv-meaning]"), "compare: Tab reaches the meaning choices");
  await page.keyboard.press("Space");
  for (let i = 0; i < 3; i++) {
    if (
      await page.evaluate(
        (v) => document.querySelector(`[data-rv-meaning="${v}"]`)?.checked,
        item.meaning,
      )
    )
      break;
    await page.keyboard.press("ArrowDown");
    await page.waitForTimeout(250);
  }
  ok(
    await page.evaluate(
      (v) => document.querySelector(`[data-rv-meaning="${v}"]`)?.checked,
      item.meaning,
    ),
    "compare: arrow keys choose the meaning",
  );
  for (const c of item.changes) {
    ok(await tabTo(`[data-rv-tag="${c}"]`), `compare: Tab reaches the "${c}" change`);
    await page.keyboard.press("Enter");
    await page.waitForFunction(
      (t) =>
        document.querySelector(`[data-rv-tag="${t}"]`)?.getAttribute("aria-pressed") === "true",
      c,
    );
  }
  const right = item.frames.findIndex((f) => item.changes.includes(f.tag));
  ok(
    await tabTo(`[data-rv-frame="${right}"]`),
    "compare: Tab reaches the right because/but/so sentence",
  );
  await page.keyboard.press("Enter");
  ok(await tabTo("[data-rv-check]"), "compare: Tab reaches Check");
  await page.keyboard.press("Enter");
  await page.waitForSelector(".cs-task .cs-win");
  ok(/You named the change/.test(await status()), "compare: correct, announced");

  // ── precise ──
  await page.goto(url("/precise"));
  await page.waitForSelector(".cs-vague");
  await common("precise");
  const p = await page.evaluate(async () => {
    const m = await import("/access-practice-lab/src/content/craft-sentences-revise.js");
    return m.preciseFor("6-8")[0];
  });
  ok(
    await tabTo(`[data-rv-pick="${p.no[0].word}"]`),
    "precise: Tab reaches a word that does not fit",
  );
  await page.keyboard.press("Enter");
  await page.waitForFunction(() =>
    /Try another word/.test(document.querySelector(".cs-task [role=status]")?.textContent || ""),
  );
  ok(true, "precise: a word that does not fit gets its meaning note");
  ok(await tabTo(`[data-rv-pick="${p.ok[0].word}"]`), "precise: Tab reaches a fitting word");
  await page.keyboard.press("Enter");
  await page.waitForSelector(".cs-task .cs-win");
  ok((await status()).includes(p.ok[1].word), "precise: the other fitting words are listed");

  // ── connectors ──
  await page.goto(url("/connectors"));
  await page.waitForSelector(".cs-map");
  await common("connectors");
  ok(await tabTo('[data-rv-map="although"]'), "connectors: Tab reaches 'although'");
  await page.keyboard.press("Space");
  await page.waitForFunction(
    () =>
      document.querySelector('[data-rv-map="although"]')?.getAttribute("aria-pressed") === "true",
  );
  ok(
    /unexpected contrast/.test(await page.locator(".cs-map").innerText()),
    "connectors: the map relabels the relation",
  );
  ok(
    (await page.locator(".cs-map figcaption").innerText()).length > 30,
    "connectors: text equivalent present",
  );
  // With motion allowed the arrow draws once (proves the stylesheet loaded, so the reduced-motion check above means something).
  const moving = await browser.newPage({ reducedMotion: "no-preference" });
  await moving.goto(url("/connectors"));
  await moving.waitForSelector(".cs-map-flow", { state: "attached" });
  await moving
    .waitForFunction(
      () => getComputedStyle(document.querySelector(".cs-map-flow")).animationName !== "none",
      null,
      { timeout: 5000 },
    )
    .catch(() => {});
  const drawn = await moving.evaluate(
    () => getComputedStyle(document.querySelector(".cs-map-flow")).animationName,
  );
  ok(drawn === "cs-map-draw", `connectors: the arrow animates when motion is allowed (${drawn})`);
  await moving.close();
} catch (error) {
  failures.push(String(error.message || error));
  console.log(`FAIL ${error.message || error}`);
} finally {
  ok(!errors.length, `no console or page errors${errors.length ? `: ${errors.join(" | ")}` : ""}`);
  await browser.close();
  server?.close();
}
console.log(
  failures.length
    ? `access-sentence-revise-e2e: ${failures.length} FAIL`
    : "access-sentence-revise-e2e: all PASS",
);
process.exit(failures.length ? 1 : 0);

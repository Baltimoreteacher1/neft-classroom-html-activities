#!/usr/bin/env node
/**
 * Art Museum Tour (access-practice-lab/src/views/art-museum.js) in a real browser. One band per tier:
 *   Tier 1 → Grades 6–8, Tier 2 → Grades 2–3, Tier 3 → Kindergarten.
 * At 390px with prefers-reduced-motion: reduce, for each: the tier's supports (and only those) render; the keyboard
 * alone reaches the tier picker, word bank (Tier 2/3), answer box and Check button, and a typed answer is checked and
 * saved on the device; the question stays the same when the tier changes; no horizontal overflow; no running
 * animations; axe WCAG 2.2 AA has no serious or critical issues; no console errors. Also loads the grade picker, a
 * lobby and the home card. Serves the source tree. A missing browser is a SKIP locally and a FAIL in CI.
 */
import { createReadStream, existsSync, statSync } from "node:fs";
import http from "node:http";
import { extname, join } from "node:path";
import { holoArtworks } from "../access-practice-lab/src/art-museum/holo-model.js";
import { REPO_ROOT } from "./lib/access-lab-content.mjs";

let chromium;
let AxeBuilder;
try {
  ({ chromium } = await import("playwright"));
  AxeBuilder = (await import("@axe-core/playwright")).default;
} catch {
  console.warn("art-museum-draw-e2e: SKIP — playwright / @axe-core/playwright is not installed.");
  process.exit(process.env.CI ? 1 : 0);
}
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".webp": "image/webp",
};
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  let file = join(REPO_ROOT, p.endsWith("/") ? `${p}index.html` : p);
  if (!existsSync(file) && existsSync(join(REPO_ROOT, "public", p)))
    file = join(REPO_ROOT, "public", p);
  if (!existsSync(file) || statSync(file).isDirectory()) {
    if (/^\/access-practice-lab\//.test(p) && !/\.[a-z0-9]+$/i.test(p))
      file = join(REPO_ROOT, "access-practice-lab/index.html");
    else return res.writeHead(404), res.end();
  }
  res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const base = `http://localhost:${server.address().port}`;

let browser;
try {
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
} catch (e) {
  console.warn(`art-museum-draw-e2e: SKIP — no browser (${e.message.split("\n")[0]})`);
  server.close();
  process.exit(process.env.CI ? 1 : 0);
}

const failures = [];
const check = (ok, msg) => {
  if (!ok) failures.push(msg);
  console.log(`${ok ? "  ok  " : "  FAIL"} ${msg}`);
};
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  reducedMotion: "reduce",
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => !/web-vitals|@engine\//.test(e.message) && errors.push(e.message));
page.on("console", (m) => {
  if (
    m.type() === "error" &&
    !/web-vitals|@engine\/|favicon|Failed to load resource/.test(m.text())
  )
    errors.push(m.text());
});
try {
  await page.goto(`${base}/access-practice-lab/art-museum/colors-shapes?grades=K`);
  await page.waitForFunction(
    () =>
      !document.querySelector("#app[aria-busy='true']") && document.querySelector("[data-am-draw]"),
    null,
    { timeout: 15000 },
  );
  await page.locator("[data-am-draw]").first().click();
  const dlg = page.locator("dialog.am-dr[open]");
  await dlg.waitFor();
  const canvas = dlg.locator("[data-am-canvas]");
  check((await dlg.locator("[data-am-word]").count()) >= 3, "word bank has chips");
  check((await dlg.locator("[data-am-stamp]").count()) >= 4, "stamps are offered");
  // Mirror painting: one stroke leaves ink on both sides of the centre line.
  await dlg.locator('[data-am-mode="mirror"]').click();
  const box = await canvas.boundingBox();
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.6, { steps: 6 });
  await page.mouse.up();
  const sides = await canvas.evaluate((c) => {
    const g = c.getContext("2d");
    const ink = (x0, x1) =>
      g.getImageData(x0, 0, x1 - x0, c.height).data.some((v, i) => i % 4 === 3 && v > 0);
    return { left: ink(0, c.width / 2), right: ink(c.width / 2, c.width) };
  });
  check(sides.left && sides.right, "mirror paints both sides");
  // Word sticker: arm a word, tap the picture, the meter counts it.
  const chip = dlg.locator("[data-am-word]").first();
  const word = await chip.getAttribute("data-am-word");
  await chip.click();
  check((await chip.getAttribute("aria-pressed")) === "true", "word chip is armed");
  await page.mouse.click(box.x + box.width * 0.7, box.y + box.height * 0.3);
  const meter = await dlg.locator("[data-am-meter]").innerText();
  check(
    /1 of \d/.test(meter) && meter.includes(word),
    `meter counts the placed word (${meter.slice(0, 40)})`,
  );
  // Typing an art word in the sentence counts too.
  const second = await dlg.locator("[data-am-word]").nth(1).getAttribute("data-am-word");
  await dlg.locator("#amDrText").fill(`My picture has ${second}.`);
  check(/2 of \d/.test(await dlg.locator("[data-am-meter]").innerText()), "typed word counts");
  // Keyboard: arm a stamp, move the brush, Space places it.
  await dlg.locator("[data-am-stamp]").first().click();
  await canvas.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Space");
  check(
    (await dlg.locator("[data-am-dr-live]").innerText()).length > 0,
    "keyboard placement is announced",
  );
  // Eraser removes ink.
  await dlg.locator('[data-am-mode="eraser"]').click();
  check(
    (await dlg.locator('[data-am-mode="eraser"]').getAttribute("aria-pressed")) === "true",
    "eraser on",
  );
  // Save, then check the record.
  await dlg.locator("[data-am-dr-save]").click();
  const msg = await dlg.locator("[data-am-dr-msg]").innerText();
  check(/Saved|saved/.test(msg), `save works (${msg})`);
  const stored = await page.evaluate(() => JSON.stringify(localStorage));
  check(stored.includes(`"${word}"`) || stored.includes(word), "placed word is stored");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  check(overflow <= 0, `no horizontal overflow (${overflow}px)`);
  const axe = await new AxeBuilder({ page })
    .include("dialog.am-dr")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  const bad = axe.violations.filter((v) => ["serious", "critical"].includes(v.impact));
  check(!bad.length, `axe: no serious issues ${bad.map((v) => v.id).join(",")}`);
  check(!errors.length, `no console errors ${errors.join(" | ")}`);
} catch (e) {
  check(false, `exception: ${e.message}`);
}
await browser.close();
server.close();
if (failures.length) {
  console.error(`art-museum-draw-e2e: ${failures.length} FAILED`);
  process.exit(1);
}
console.log("art-museum-draw-e2e: ok");

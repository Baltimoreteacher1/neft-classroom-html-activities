#!/usr/bin/env node
// Synthetic-data end-to-end checks. Usage: node tools/living-evidence/browser.mjs [--shots DIR]
// Requires this repository's Playwright and @axe-core/playwright dependencies and a launchable browser.
import assert from "node:assert/strict";
import { createReadStream, existsSync, mkdirSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(join(root, "package.json"));
let chromium, AxeBuilder;
try {
  ({ chromium } = require("playwright"));
  AxeBuilder = require("@axe-core/playwright").default;
} catch (error) {
  console.error(`SKIP: browser dependencies unavailable: ${error.message}`);
  process.exit(process.env.CI ? 1 : 3);
}
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".wasm": "application/wasm",
};
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  const file = resolve(root, `.${path.endsWith("/") ? `${path}index.html` : path}`);
  if (!file.startsWith(`${root}/`) || !existsSync(file) || !statSync(file).isFile())
    return res.writeHead(404).end("Not found");
  res.writeHead(200, {
    "content-type": mime[extname(file)] || "application/octet-stream",
    "cache-control": "no-store",
  });
  createReadStream(file).pipe(res);
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const base = `http://127.0.0.1:${server.address().port}`;
const dir = `${base}/access-practice-lab/living-evidence/`;
const url = `${dir}index.html`;
const shotsFlag = process.argv.indexOf("--shots");
const shots = shotsFlag >= 0 ? process.argv[shotsFlag + 1] : "";
if (shots) mkdirSync(shots, { recursive: true });
const shot = async (page, name) => {
  if (shots) await page.screenshot({ path: join(shots, `${name}.png`), fullPage: true });
};
let browser;
try {
  browser = await chromium.launch({
    headless: true,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
} catch (error) {
  server.close();
  console.error(`SKIP: browser could not start: ${String(error.message).split("\n")[0]}`);
  process.exit(process.env.CI ? 1 : 3);
}

const openMenu = async (pg) => {
  if (!(await pg.locator(".menu").evaluate((e) => e.open)))
    await pg.locator(".menu summary").click();
};
const SAVE = "accessPracticeLab:v1:living-evidence:rain-garden";
try {
  const context = await browser.newContext({
    viewport: { width: 1366, height: 768 },
    reducedMotion: "reduce",
  });
  await context.addInitScript(() => {
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia: () => Promise.reject(new DOMException("Denied", "NotAllowedError")) },
    });
    Object.defineProperty(window, "MediaRecorder", { configurable: true, value: class {} });
  });
  const page = await context.newPage();
  const errors = [];
  const external = [];
  const failed = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (["error", "warning"].includes(m.type())) errors.push(m.text());
  });
  page.on("response", (r) => {
    if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`);
  });
  page.on("request", (r) => {
    if (!r.url().startsWith(base) && !r.url().startsWith("blob:") && !r.url().startsWith("data:"))
      external.push(r.url());
  });
  const step = async (id) => {
    await page.locator(`[data-stage="${id}"]`).first().click();
    await page.locator("#stage-title").waitFor();
  };
  const axe = async (name) => {
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
      .analyze();
    const bad = result.violations.filter((v) => ["serious", "critical"].includes(v.impact));
    assert.deepEqual(
      bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
      [],
      `axe ${name}`,
    );
    console.log(`PASS axe ${name}`);
  };
  await page.goto(url);
  await page.locator("#stage-title").waitFor();
  assert.match(await page.locator("#stage-title").textContent(), /puddle/i);
  await shot(page, "1-start");
  await axe("start");
  await page.keyboard.press("Tab");
  assert.notEqual(
    await page.evaluate(() => document.activeElement?.tagName),
    "BODY",
    "keyboard reaches a control",
  );
  // Settings: writing help toggle, language toggle
  await openMenu(page);
  await page.locator("[data-support]").click();
  assert.equal(await page.locator("[data-support]").getAttribute("aria-pressed"), "false");
  await page.locator("[data-support]").click();
  await step("investigate");
  // Clues: pins collect, side view differs, tray counts
  const garden = await page.locator("#scene > svg").innerHTML();
  await page.locator('[data-view="side"]').click();
  assert.notEqual(
    await page.locator("#scene > svg").innerHTML(),
    garden,
    "side view must visibly differ",
  );
  assert.match(await page.locator("#view-description").innerText(), /higher/i);
  await page.locator('[data-see="pavement"]').click();
  await page.locator('[data-see="drain"]').click();
  assert.match(await page.locator("#tray-h").textContent(), /2 of 6/);
  assert.match(await page.locator("#status").innerText(), /Drain|drain/);
  assert.match(await page.locator("#evidence-drain").innerText(), /Leaves cover part of the drain/);
  await page.locator("[data-say]").first().click();
  await shot(page, "2-clues");
  await axe("clues");
  await step("discuss");
  await page.locator('[data-ask="sure"]').click();
  assert.match(await page.locator("#app").textContent(), /how quickly the soil/i);
  await page.locator('[data-clarify="sure"]').click();
  assert.match(await page.locator("#app").textContent(), /safe inspection/i);
  await page.locator('[data-field="reply"]').fill("Could we check the drain safely?");
  await page.locator(".plain summary").click();
  await page.locator('[data-record="start"]').click();
  await page
    .locator("#status")
    .filter({ hasText: /unavailable|denied/i })
    .waitFor();
  await shot(page, "3-talk");
  await axe("talk");
  await step("sentences");
  await page.locator('[data-chip="leaves"]').click();
  assert.match(await page.locator("#sentence-because").inputValue(), /leaves cover the drain/);
  await page.locator('[data-sentence="but"]').fill("the bed is higher");
  await page.locator('[data-sentence="so"]').fill("ask an adult to inspect it");
  await shot(page, "4-sentences");
  await axe("sentences");
  await step("explain");
  await page.locator('input[name="rec"]').first().check();
  assert.match(
    await page.locator(".mini-scene").innerHTML(),
    /focus-ring/,
    "next-step choice highlights the scene",
  );
  await page.locator('[data-select="drain"]').check();
  await page
    .locator('[data-field="original"]')
    .fill("An adult could inspect the drain because leaves cover part of it.");
  await page
    .locator('[data-field="revised"]')
    .fill(
      "An adult could inspect the drain because leaves cover part of it. We do not know if the pipe is clear.",
    );
  await shot(page, "5-explain");
  await axe("explain");
  await step("transfer");
  await page
    .locator('[data-field="transfer"]')
    .fill(
      "Where does the sidewalk slope? Ask an adult to investigate because water reaches the doorway.",
    );
  assert.match(await page.locator("#case-file").innerText(), /inspect the drain/i);
  await shot(page, "6-new-case");
  await axe("new case");
  // Save / resume
  await page.reload();
  assert.match(await page.locator("#stage-title").textContent(), /new puddle/i);
  assert.match(await page.locator('[data-field="transfer"]').inputValue(), /sidewalk slope/);
  await step("explain");
  assert.match(await page.locator('[data-field="original"]').inputValue(), /leaves/);
  assert.equal(await page.locator('[data-select="drain"]').isChecked(), true);
  await step("sentences");
  assert.equal(await page.locator('[data-sentence="but"]').inputValue(), "the bed is higher");
  await step("investigate");
  assert.match(await page.locator("#tray-h").textContent(), /2 of 6/);
  // Language: Spanish persists and Listen speaks Spanish
  await openMenu(page);
  await page.locator('[data-lang="es"]').click();
  assert.match(await page.locator("#stage-title").textContent(), /Busca pistas/);
  assert.equal(await page.locator("html").getAttribute("lang"), "es");
  await page.reload();
  assert.match(await page.locator("#stage-title").textContent(), /Busca pistas/);
  // Teacher guide page
  await page.goto(`${dir}teacher.html`);
  await page.locator("h1").waitFor();
  await shot(page, "teacher");
  await axe("teacher");
  assert.match(await page.locator("body").innerText(), /review/i);
  // Delete local work
  await page.goto(url);
  await openMenu(page);
  page.once("dialog", (d) => d.accept());
  await page.locator("[data-delete]").click();
  assert.match(await page.locator("#status").innerText(), /deleted|borró/i);
  assert.equal(
    await page.evaluate((k) => localStorage.getItem(k), SAVE),
    null,
    "saved work removed",
  );
  await page.reload();
  assert.match(await page.locator("#stage-title").innerText(), /puddle|charco/i);
  assert.deepEqual(errors, [], "console errors or warnings");
  assert.deepEqual(failed, [], "failed or 4xx/5xx requests");
  assert.deepEqual(external, [], "unexpected external requests");
  await context.close();
  // Phone: 390px, no horizontal overflow on any stage, Luma/Rive unavailable is fine
  const phone = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: "reduce",
  });
  await phone.addInitScript(() => {
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: undefined });
  });
  const mobile = await phone.newPage();
  await mobile.goto(url);
  for (const id of ["access", "investigate", "discuss", "sentences", "explain", "transfer"]) {
    await mobile.locator(`[data-stage="${id}"]`).first().click();
    await mobile.locator("#stage-title").waitFor();
    assert.equal(
      await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
      `mobile overflow on ${id}`,
    );
    await shot(mobile, `mobile-${id}`);
  }
  await mobile.locator('[data-stage="investigate"]').first().click();
  await mobile.locator('[data-see="bed"]').tap();
  assert.match(await mobile.locator("#clue-panel").textContent(), /higher than the puddle/i);
  await mobile.locator('[data-stage="discuss"]').first().click();
  await mobile.locator(".plain summary").click();
  await mobile.locator('[data-record="start"]').click();
  await mobile
    .locator("#status")
    .filter({ hasText: /unavailable|denied/i })
    .waitFor();
  await phone.close();
  // No speech synthesis: Listen reports it instead of failing silently
  const noAudio = await browser.newContext();
  await noAudio.addInitScript(() => {
    Object.defineProperty(window, "speechSynthesis", { configurable: true, value: undefined });
  });
  const silent = await noAudio.newPage();
  await silent.goto(url);
  await silent.locator("[data-say]").first().click();
  await silent
    .locator("#status")
    .filter({ hasText: /Audio is unavailable/i })
    .waitFor();
  await noAudio.close();
  console.log(
    "PASS: six stages, clue collecting, chat, word chips, next-step picks, case file, save/resume, language, delete, mic denial, no-audio, 390px",
  );
} finally {
  await browser.close();
  server.close();
}

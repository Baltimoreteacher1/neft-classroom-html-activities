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
async function axeForMobile(page) {
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  const bad = result.violations.filter((v) => ["serious", "critical"].includes(v.impact));
  assert.deepEqual(
    bad.map((v) => v.id),
    [],
    "axe mobile fallback",
  );
  console.log("PASS axe mobile fallback");
}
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
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (request) => {
    if (!request.url().startsWith(base) && !request.url().startsWith("blob:"))
      external.push(request.url());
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
  await axe("access");
  await page.keyboard.press("Tab");
  assert.notEqual(
    await page.evaluate(() => document.activeElement?.tagName),
    "BODY",
    "keyboard reaches a control",
  );
  await page.locator("[data-support]").click();
  assert.equal(await page.locator("[data-support]").getAttribute("aria-pressed"), "false");
  await step("investigate");
  await shot(page, "2d-scene");
  const above = await page.locator("#scene").innerHTML();
  await page.locator('[data-view="side"]').click();
  assert.notEqual(
    await page.locator("#scene").innerHTML(),
    above,
    "2D side view must visibly differ",
  );
  assert.match(await page.locator("#view-description").innerText(), /higher/i);
  await page.locator('[data-see="pavement"]').click();
  await page.locator('[data-see="drain"]').click();
  assert.match(await page.locator("summary").last().textContent(), /2/);
  await shot(page, "evidence");
  await axe("investigate");
  await step("discuss");
  await page.locator('[data-ask="sure"]').click();
  assert.match(await page.locator(".panel").textContent(), /how quickly the soil/i);
  await page.locator('[data-clarify="sure"]').click();
  assert.match(await page.locator(".panel").textContent(), /safe inspection/i);
  await page.locator('[data-field="reply"]').fill("Could we check the drain safely?");
  await page.locator('[data-record="start"]').click();
  await page
    .getByRole("status")
    .filter({ hasText: /unavailable|denied/i })
    .waitFor();
  await axe("discuss");
  await step("sentences");
  for (const [id, text] of Object.entries({
    because: "water moves over the path",
    but: "the bed is higher",
    so: "ask an adult to inspect it",
  }))
    await page.locator(`[data-sentence="${id}"]`).fill(text);
  await page.locator('[data-relation="because"]').click();
  assert.match(await page.locator('.panel [role="status"]').innerText(), /reason/i);
  await page.locator('[data-relation="but"]').click();
  assert.match(await page.locator('.panel [role="status"]').innerText(), /contrast|differ/i);
  await page.locator('[data-relation="so"]').click();
  assert.match(await page.locator('.panel [role="status"]').innerText(), /result/i);
  await shot(page, "sentence-lab");
  await axe("sentences");
  await step("explain");
  await page.locator('[data-select="drain"]').check();
  await page
    .locator('[data-field="original"]')
    .fill("An adult could inspect the drain because leaves cover part of it.");
  await page
    .locator('[data-field="revised"]')
    .fill(
      "An adult could inspect the drain because leaves cover part of it. We do not know if the pipe is clear.",
    );
  await axe("explain");
  await step("transfer");
  await page
    .locator('[data-field="transfer"]')
    .fill(
      "Where does the sidewalk slope? Ask an adult to investigate because water reaches the doorway.",
    );
  await page.reload();
  assert.match(await page.locator("#stage-title").textContent(), /new situation/i);
  assert.match(await page.locator('[data-field="transfer"]').inputValue(), /sidewalk slope/);
  await step("explain");
  assert.match(await page.locator('[data-field="original"]').inputValue(), /leaves/);
  assert.match(await page.locator('[data-field="revised"]').inputValue(), /do not know/);
  assert.equal(await page.locator('[data-select="drain"]').isChecked(), true);
  await step("sentences");
  assert.equal(await page.locator('[data-sentence="but"]').inputValue(), "the bed is higher");
  await step("investigate");
  await page.locator('[data-mode="3d"]').click();
  await page.waitForFunction(
    () =>
      (document.querySelector('[data-mode="3d"]')?.getAttribute("aria-pressed") === "true" &&
        document.querySelector("#scene canvas")) ||
      document.querySelector('[data-mode="2d"]')?.getAttribute("aria-pressed") === "true",
  );
  await shot(page, "scene-3d-or-fallback");
  if (await page.locator("#scene canvas").count()) {
    await page
      .locator("#scene canvas")
      .evaluate((canvas) =>
        canvas.dispatchEvent(new Event("webglcontextlost", { cancelable: true })),
      );
    await page
      .getByRole("status")
      .filter({ hasText: /2D view is ready/i })
      .waitFor();
  }
  await page.locator('[data-mode="2d"]').click();
  assert.match(await page.locator(".panel").textContent(), /Leaves cover part of the drain/);
  await page.goto(`${dir}teacher.html`);
  await page.locator("h1").waitFor();
  await shot(page, "teacher");
  await axe("teacher");
  assert.match(await page.locator("body").innerText(), /review/i);
  await page.goto(url);
  page.once("dialog", (dialog) => dialog.accept());
  await page.locator("[data-delete]").click();
  assert.match(await page.getByRole("status").innerText(), /deleted/i);
  await page.reload();
  assert.match(await page.locator("#stage-title").innerText(), /puddle/i);
  assert.deepEqual(errors, [], "uncaught page errors");
  assert.deepEqual(external, [], "unexpected external requests");
  await context.close();
  const fallback = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: "reduce",
  });
  await fallback.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return /webgl/i.test(kind) ? null : original.call(this, kind, ...args);
    };
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: undefined });
  });
  const mobile = await fallback.newPage();
  await mobile.goto(url);
  await mobile.locator('[data-stage="investigate"]').first().click();
  await mobile.locator('[data-see="bed"]').click();
  await mobile.locator('[data-mode="3d"]').click();
  await mobile
    .getByRole("status")
    .filter({ hasText: /2D view is ready/i })
    .waitFor();
  assert.equal(await mobile.locator('[data-mode="2d"]').getAttribute("aria-pressed"), "true");
  assert.match(await mobile.locator(".panel").textContent(), /higher than the puddle/i);
  assert.equal(
    await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    true,
    "mobile horizontal overflow",
  );
  await shot(mobile, "mobile-fallback");
  await axeForMobile(mobile);
  await mobile.locator('[data-stage="discuss"]').first().click();
  await mobile.locator('[data-record="start"]').click();
  await mobile
    .getByRole("status")
    .filter({ hasText: /unavailable|denied/i })
    .waitFor();
  await fallback.close();
  const noAudio = await browser.newContext();
  await noAudio.addInitScript(() => {
    Object.defineProperty(window, "speechSynthesis", { configurable: true, value: undefined });
  });
  const silent = await noAudio.newPage();
  await silent.goto(url);
  await silent.locator("[data-say]").first().click();
  await silent
    .getByRole("status")
    .filter({ hasText: /Audio is unavailable/i })
    .waitFor();
  await noAudio.close();
  console.log(
    "PASS: 2D journey, dialogue, recording denial, writing, revision, transfer, reload, mode switching and mobile WebGL fallback",
  );
} finally {
  await browser.close();
  server.close();
}

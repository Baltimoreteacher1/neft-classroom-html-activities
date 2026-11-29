import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, resolve } from "node:path";
import { chromium } from "playwright";
import { buildScormFiles } from "../../functions/_lib/scorm.js";
import { REPO_ROOT } from "../lib/curriculum-source.mjs";

const root = resolve(REPO_ROOT);
const base = "https://eduwonderlab.com";
const wrapper = "https://canvas.example.test/sco/index.html";
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};
const pilot = buildScormFiles({ target: "/lessons/4-4/homework.html" }, base);
assert.deepEqual(Object.keys(pilot.files).sort(), ["imsmanifest.xml", "index.html"]);
assert.match(pilot.lessonUrl, /lessons\/4-4\/homework\.html/);
for (const target of [
  "/math/practice-studio/3-8/",
  "/math/unit-4/4-4-practice-studio/",
  "/math/practice-studio/6-6/challenge/",
]) {
  const pkg = buildScormFiles({ target }, base);
  assert.deepEqual(Object.keys(pkg.files).sort(), ["imsmanifest.xml", "index.html"]);
  const html = readFileSync(resolve(REPO_ROOT, `.${target}index.html`), "utf8");
  assert.match(html, /\/assets\/studio\/curiosity\.js\?v=/);
  assert.match(html, /\/assets\/studio\/curiosity\.css\?v=/);
}

const browser = await chromium.launch(
  process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
);
try {
  const context = await browser.newContext({ serviceWorkers: "block" });
  await context.addInitScript(() => {
    if (location.hostname !== "canvas.example.test") return;
    const writes = [];
    const data = {};
    window.curiosityLmsWrites = writes;
    window.API = {
      LMSInitialize: () => "true",
      LMSFinish: () => "true",
      LMSCommit: () => "true",
      LMSGetValue: (key) => data[key] || "",
      LMSSetValue: (key, value) => {
        writes.push([key, String(value)]);
        data[key] = String(value);
        return "true";
      },
      LMSGetLastError: () => "0",
      LMSGetErrorString: () => "",
      LMSGetDiagnostic: () => "",
    };
  });
  await context.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.href === wrapper) {
      await route.fulfill({ contentType: "text/html", body: pilot.files["index.html"] });
      return;
    }
    if (url.origin !== base) {
      await route.abort();
      return;
    }
    if (url.pathname === "/api/scorm-probe") {
      await route.fulfill({ contentType: "application/json", body: '{"ok":true}' });
      return;
    }
    const path = url.pathname.endsWith("/") ? `${url.pathname}index.html` : url.pathname;
    const file = [resolve(REPO_ROOT, `.${path}`), resolve(REPO_ROOT, `public/.${path}`)].find(
      (candidate) =>
        candidate.startsWith(`${root}/`) && existsSync(candidate) && statSync(candidate).isFile(),
    );
    if (!file) {
      await route.fulfill({ status: 404 });
      return;
    }
    await route.fulfill({
      contentType: types[extname(file)] || "application/octet-stream",
      path: file,
    });
  });

  const page = await context.newPage();
  await page.goto(wrapper);
  const frame = page.frameLocator("#lesson");
  const finish = frame.locator("#nt-cb-finish");
  try {
    await finish.waitFor({ timeout: 8000 });
  } catch (error) {
    const diagnostics = await page.evaluate(() => ({
      sco: window.EduWonderLabScorm?.(),
      title: document.title,
    }));
    throw new Error(
      `SCO failed to boot: ${JSON.stringify({ diagnostics, frames: page.frames().map((frame) => frame.url()) })}`,
      { cause: error },
    );
  }
  await page.waitForFunction(() => window.EduWonderLabScorm?.().lessonProtocol === 2);
  await frame.locator(".fp-more").evaluate((element) => {
    window.switchHomeworkTab("done");
    element.open = true;
  });
  const writes = () => page.evaluate(() => window.curiosityLmsWrites);
  const previous = await writes();
  const [studio] = await Promise.all([
    context.waitForEvent("page"),
    frame.locator('[data-family-world="example"].lang-en').click(),
  ]);
  await studio.locator("#family-return").waitFor();
  const url = new URL(studio.url());
  assert.deepEqual(
    [...url.searchParams],
    [
      ["lesson", "4-4"],
      ["world", "example"],
      ["lang", "en"],
    ],
  );
  await studio.locator("#prediction-options input").nth(1).press("Space");
  await studio.locator("#test").click();
  await studio.locator("#family-amount").fill("40");
  const check = studio.locator("#family-transfer-task");
  for (const [index, value] of ["6", "5", "34", "15"].entries()) {
    await check.locator('input[type="text"]').nth(index).fill(value);
  }
  await check.locator("button[type=submit]").click();
  await check.getByText("Your check matches").waitFor();
  await studio.locator("#make-family-recap").click();
  await studio.locator("#family-recap").waitFor();
  await studio.close();
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  const changed = (await writes()).slice(previous.length);
  assert.deepEqual(changed, [], "Optional model must not make LMS writes");

  await finish.press("Enter");
  await page.waitForFunction(() =>
    window.curiosityLmsWrites.some(([name]) => name === "cmi.core.score.raw"),
  );
  const scored = (await writes()).slice(previous.length);
  assert.deepEqual(
    scored.filter(([key]) => key === "cmi.core.score.raw"),
    [["cmi.core.score.raw", "100"]],
  );
  assert.ok(
    scored.some(
      ([key, value]) => key === "cmi.core.lesson_status" && ["completed", "passed"].includes(value),
    ),
  );
  console.log(
    "Curiosity SCO browser: live wrapper, no optional writes and existing assignment passback passed.",
  );
} finally {
  await browser.close();
}

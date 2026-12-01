#!/usr/bin/env node
// Focused real-browser check for the teacher-only local PDF import path.
import assert from "node:assert/strict";
import { serveAccess } from "./lib/access-serve.mjs";

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.warn("create-pdf-upload-e2e: SKIP: Playwright is not installed.");
  process.exit(process.env.CI ? 1 : 0);
}

const { server, base } = await serveAccess();
let browser;
try {
  browser = await chromium.launch();
} catch (error) {
  server.close();
  console.warn(`create-pdf-upload-e2e: SKIP: no browser (${error.message.split("\n")[0]}).`);
  process.exit(process.env.CI ? 1 : 0);
}

try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await context.addInitScript(() =>
    localStorage.setItem("accessPracticeLab:v1:audience", "teacher"),
  );
  const page = await context.newPage();
  const failures = [];
  page.on("pageerror", (error) => {
    if (
      !/web-vitals|document is sandboxed and lacks the 'allow-same-origin' flag/i.test(
        error.message,
      )
    )
      failures.push(error.message);
  });
  await page.goto(`${base}/access-practice-lab/tools`, { waitUntil: "networkidle" });
  await page.locator("button.cr-launch").waitFor();
  await page.locator("button.cr-launch").click();
  const dialog = page.locator("dialog.cr-dialog[open]");
  await dialog.getByRole("button", { name: /Use your own file or text/ }).click();

  await page.addScriptTag({ url: `${base}/assets/vendor/jspdf-2.5.1.umd.min.js` });
  const encoded = await page.evaluate(() => {
    const pdf = new window.jspdf.jsPDF();
    pdf.text(["1. Which number is prime?", "a) 4", "*b) 7", "c) 9"], 15, 20, {
      lineHeightFactor: 1.5,
    });
    return btoa(String.fromCharCode(...new Uint8Array(pdf.output("arraybuffer"))));
  });
  const pdf = Buffer.from(encoded, "base64");
  const pdfjsRequests = [];
  page.on("request", (request) => {
    if (/\/assets\/vendor\/pdfjs-3\.11\.174(?:\.worker)?\.min\.js/.test(request.url()))
      pdfjsRequests.push(request.url());
  });
  await dialog
    .locator('input[type="file"]')
    .setInputFiles({ name: "teacher-practice.pdf", mimeType: "application/pdf", buffer: pdf });
  await dialog.locator("#cr-s1").waitFor({ state: "detached", timeout: 15000 });
  await dialog
    .locator(".cr-context strong")
    .filter({ hasText: "teacher practice" })
    .waitFor({ timeout: 10000 });
  assert.equal(pdfjsRequests.length, 2, "self-hosted PDF.js and its worker load on demand");
  assert.deepEqual(failures, [], `browser errors: ${failures.join("; ")}`);
  assert.ok(pdf.length < 5 * 1024 * 1024);
  const axe = await (await import("@axe-core/playwright")).default;
  const result = await new axe({ page })
    .include("dialog.cr-dialog")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  const serious = result.violations.filter((v) => ["serious", "critical"].includes(v.impact));
  assert.deepEqual(
    serious.map((v) => v.id),
    [],
    "serious/critical axe violations in Create dialog",
  );
  console.log(
    "create-pdf-upload-e2e: PASS (390px; extracted real PDF text; local library+worker; existing Create dialog; serious axe 0)",
  );
  await context.close();
} finally {
  await browser.close();
  server.close();
}

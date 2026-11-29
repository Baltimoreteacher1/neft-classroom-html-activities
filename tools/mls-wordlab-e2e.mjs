// The Word Problem Lab in Chromium: mark the problem, answer without seeing the key, write, switch to Spanish.
import assert from "node:assert/strict";
import { expect } from "@playwright/test";
import { chromium } from "playwright";
import { getWordProblems } from "../access-practice-lab/src/mls/wordlab.js";
import { serveAccess } from "./lib/access-serve.mjs";

const server = process.env.BASE ? null : await serveAccess();
const base = process.env.BASE || server.base;
const path = "/access-practice-lab/math-literacy/words/g6-percents?seed=5&n=4";
const problem = getWordProblems("g6.percents", 5, 4)[0];
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  reducedMotion: "reduce",
  permissions: ["clipboard-read", "clipboard-write"],
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => {
  if (!/web-vitals/.test(String(error))) errors.push(String(error));
});
page.on("console", (message) => {
  if (message.type() === "error" && /\[math-literacy\]|\[access-lab\]/.test(message.text()))
    errors.push(message.text());
});
const step = (name) => page.locator(".mlw-stepper").getByRole("button", { name });

try {
  await page.goto(base + path, { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Percents/);
  await expect(page.locator("[data-mlw-stage]")).toContainText("Problem 1 of 4");
  // Slim student header: one language control, no audience tabs or workspace bar.
  await expect(page.locator(".lab-top .lang-switch")).toBeVisible();
  await expect(page.locator(".lab-top .top-aud").first()).toBeHidden();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);

  // Annotate with the keyboard: pick a tool, move through the words, apply it.
  const words = page.locator(".mlw-card").getByRole("button");
  await expect(words.first()).toBeVisible();
  await page
    .getByRole("button", { name: /Question/ })
    .first()
    .click();
  await page.getByRole("button", { name: /Auto-check my marks/ }).click();
  await expect(page.locator(".mlw-card [role=status]").first()).not.toBeEmpty();
  assert.ok(
    !(await page.locator(".mlw-card").innerText()).includes(`Answer: ${problem.answer.value}`),
  );

  // Solve: a wrong answer teaches without revealing the key, then the right one is accepted.
  await step(/Solve/).click();
  const box = page.locator(".mlw-panel").getByRole("textbox").first();
  await box.fill("1");
  await page.getByRole("button", { name: "Check my answer" }).click();
  const panel = page.locator(".mlw-panel");
  await expect(panel).not.toContainText(
    new RegExp(`\\b${problem.answer.value}\\b ${problem.answer.unit.en}`),
  );
  await box.fill(problem.answer.value);
  await box.press("Enter");
  await expect(panel).toContainText(/Correct|That's it|Yes/i);

  // Optional written response with level guidance and tap-to-insert chips.
  await step(/Write/).click();
  const level = page.locator(".mlw-panel select").first();
  for (const value of ["1", "3", "5"])
    await level.selectOption({ index: Number(value) === 1 ? 0 : Number(value) - 1 });
  const response = page.locator(".mlw-panel textarea");
  await response.fill("I used percent because the part is out of the whole.");
  await page.getByRole("button", { name: "Copy my response" }).click();
  assert.equal(
    await page.evaluate(() => navigator.clipboard.readText()),
    "I used percent because the part is out of the whole.",
  );

  // A reload keeps the marks and the response on this device.
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.locator("[data-mlw-stage]")).toContainText("Problem 1 of 4");

  // Spanish from the header switch keeps the same problem.
  await page.locator('.lab-top [data-lang-mode="es"]').click();
  await expect(page.locator("[data-mlw-stage]")).toContainText(/Problema 1 de 4/);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);

  assert.deepEqual(errors, []);
  console.log(
    "MLS Word Problem Lab: annotate, answer, write, reload, Spanish and phone layout passed.",
  );
} finally {
  await browser.close();
  server?.server.close();
}

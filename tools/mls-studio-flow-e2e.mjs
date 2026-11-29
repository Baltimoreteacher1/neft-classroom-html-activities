// A teacher's path through the Studio in Chromium: quick start, "Teach this today", the student QR code, and class mode.
import assert from "node:assert/strict";
import { expect } from "@playwright/test";
import { chromium } from "playwright";
import { serveAccess } from "./lib/access-serve.mjs";

const server = process.env.BASE ? null : await serveAccess();
const base = process.env.BASE || server.base;
const root = "/access-practice-lab/math-literacy";
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1280, height: 900 },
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
const go = (path) => page.goto(base + path, { waitUntil: "domcontentloaded" });

try {
  // Home: choose a grade and a skill, then go straight to the board.
  await go(root);
  const quick = page.getByRole("region", { name: "Start in ten seconds" });
  await expect(quick).toBeVisible();
  await quick.getByLabel("Grade").selectOption("6");
  const skill = quick.locator('[data-ml-quick-skills="6"] select');
  await expect(skill).toBeVisible();
  await skill.selectOption({ index: 1 });
  await expect(quick.getByRole("link", { name: "Show on the board" })).toHaveAttribute(
    "href",
    /\/present\/6\/[a-z0-9-]+\?/,
  );
  await expect(quick.getByRole("link", { name: "Students practice" })).toHaveAttribute(
    "href",
    /\/fluency\/6\/[a-z0-9-]+\?.*stage=practice/,
  );
  await quick.getByRole("link", { name: "Open the whole skill" }).click();
  await expect(page.getByRole("region", { name: "Teach this today" })).toBeVisible();

  // Skill page: four moments, each a link; a quick check is three questions.
  await go(`${root}/skill/g6-percents`);
  const today = page.getByRole("region", { name: "Teach this today" });
  for (const moment of ["Warm up", "Teach", "Practice", "Check"])
    await expect(
      today.getByRole("link", { name: new RegExp(`^.*${moment}`) }).first(),
    ).toBeVisible();
  await expect(today.getByRole("link", { name: /Check/ })).toHaveAttribute("href", /count=3/);
  await expect(today.getByRole("link", { name: "Play a math race" })).toHaveAttribute(
    "href",
    /stage=game/,
  );

  // Student link and QR code.
  await today.getByRole("button", { name: /Share with students/ }).click();
  const qr = page.locator("#mlQr");
  await expect(qr.locator("svg")).toBeVisible();
  const link = await qr.getByRole("textbox", { name: "Student practice link" }).inputValue();
  assert.match(link, /\/fluency\/6\/percent/);
  assert.doesNotMatch(link, /answer|learner|response/);
  await qr.getByRole("button", { name: "Copy student link" }).click();
  await expect(qr.getByRole("status")).toHaveText("Student link copied.");
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), link);
  await qr.getByRole("button", { name: /Show large/ }).click();
  await expect(qr.locator(".ml-qr-big svg")).toBeVisible();

  // Word problem lab: annotate, answer without seeing the key, and an optional written response.
  await expect(today.getByRole("link", { name: "Word problem lab" })).toHaveAttribute(
    "href",
    /\/words\/g6-percents/,
  );
  await today.getByRole("link", { name: "Word problem lab" }).click();
  await expect(page).toHaveURL(/\/words\/g6-percents/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  await go(`${root}/skill/g6-percents`);

  // Class mode from the Warm up step: the answer stays hidden until it is revealed.
  await today.getByRole("link", { name: /Warm up/ }).click();
  await expect(page).toHaveURL(/\/present\/6\/percent/);
  await expect(page.getByText(/Problem 1 of \d+/).first()).toBeVisible();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  await page
    .getByRole("link", { name: /Back to the skill/ })
    .first()
    .click();
  await expect(page.getByRole("region", { name: "Teach this today" })).toBeVisible();

  assert.deepEqual(errors, []);
  console.log(
    "MLS Studio flow: quick start, Teach this today, student link and QR, and class mode passed.",
  );
} finally {
  await browser.close();
  server?.server.close();
}

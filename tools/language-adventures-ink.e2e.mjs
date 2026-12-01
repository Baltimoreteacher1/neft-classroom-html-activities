#!/usr/bin/env node
import assert from "node:assert/strict";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";
import { serveRepo } from "./lib/family-design-browser.mjs";

const ROOT = process.cwd();
const server = await serveRepo(ROOT);
const browser = await chromium.launch(
  process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
);
const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
const failures = [];
const foreignRequests = [];
context.on("request", (request) => {
  const url = new URL(request.url());
  if (url.origin !== server.origin && ["http:", "https:"].includes(url.protocol))
    foreignRequests.push(url.origin);
});
const page = await context.newPage();
const assertText = async (selector, fragment) => {
  const text = await page.locator(selector).innerText();
  assert.ok(
    text.includes(fragment),
    `${selector} should include ${JSON.stringify(fragment)}; got ${text}`,
  );
};

try {
  // The runtime is absent from the bookcase until a learner opens an Ink-authored case.
  await page.goto(`${server.origin}/language-adventures/mystery-club/`, {
    waitUntil: "domcontentloaded",
  });
  await page.waitForSelector(".story-card");
  assert.equal(
    await page.locator('script[src*="inkjs-2.4.0.js"]').count(),
    0,
    "InkJS is not loaded on the story index",
  );

  await page.addInitScript((key) => {
    if (sessionStorage.getItem("ink-e2e-seeded")) return;
    localStorage.setItem(
      key,
      JSON.stringify({
        pathway: "developing",
        domain: "all",
        settings: { large: false, motion: true },
        notebook: [],
        progress: {
          "lantern-3": { scene: 4, done: [0, 1, 2, 3], answers: {}, branches: {} },
        },
      }),
    );
    sessionStorage.setItem("ink-e2e-seeded", "1");
  }, "language-page:mystery-studio:v1");
  await page.goto(`${server.origin}/language-adventures/mystery-club/?story=lantern-3#reader`, {
    waitUntil: "domcontentloaded",
  });
  await page.waitForSelector("#ink-player .ink-choices button");
  assert.equal(await page.locator('script[src*="inkjs-2.4.0.js"]').count(), 1);
  await assertText(".ink-status", "Your place saves on this device");
  assert.equal(await page.locator("#student-response").isDisabled(), true);
  assert.equal(await page.locator("#submit-activity").isDisabled(), true);

  let axe = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  const serious = axe.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  assert.equal(
    serious.length,
    0,
    `the interactive evidence scene has no serious or critical axe violations: ${serious.map((v) => `${v.id} (${v.nodes.map((n) => n.target.join(", ")).join("; ")})`).join(" | ")}`,
  );

  await page
    .getByRole("button", { name: "Compare the crescent with the conservation sample first." })
    .click();
  await assertText(
    ".ink-transcript",
    "The crescent and the conservation sample have the same shape and color.",
  );
  await page
    .getByRole("button", { name: "The match proves the archivist lit and stole the lantern." })
    .click();
  await assertText(
    ".ink-transcript",
    "A matching sample can explain where the wax came from, but it cannot identify who moved the lantern.",
  );
  assert.equal(
    await page.locator("#student-response").isDisabled(),
    true,
    "an overclaim does not unlock the writing task",
  );

  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector("#ink-player .ink-choices button");
  await assertText(".ink-transcript", "Compare the crescent with the conservation sample first.");
  await assertText(".ink-transcript", "A matching sample can explain where the wax came from");
  await page
    .getByRole("button", {
      name: "The match supports wax transfer from the safety wrap; it does not show who moved the lantern.",
    })
    .click();
  await assertText(".ink-status", "Evidence path complete");
  assert.equal(await page.locator("#student-response").isDisabled(), false);
  assert.equal(await page.locator("#submit-activity").isDisabled(), false);

  await page
    .locator("#student-response")
    .fill(
      "The matching wax sample supports transfer from the safety wrap because the crescent matches it. It does not identify who moved the lantern, so the team should compare the other records.",
    );
  await page.locator("#check-draft").click();
  await assertText("#reader", "Add a specific clue and explain how it connects");
  await page
    .locator("#student-response")
    .fill(
      "The conservation sample matches the crescent on the plinth, so wax may have transferred from the safety wrap. This does not show who moved the lantern; the team should compare the cart ticket and access log.",
    );
  await page.locator("#check-draft").click();
  await page.waitForSelector("#finish-writing");
  assert.equal(await page.locator(".self-check").count(), 3);
  for (const checkbox of await page.locator(".self-check").all()) await checkbox.check();
  await page.locator("#finish-writing").click();
  await assertText("#reader", "Build the evidence map");
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("language-page:mystery-studio:v1")),
  );
  assert.deepEqual(saved.progress["lantern-3"].done, [0, 1, 2, 3, 4]);
  assert.ok(saved.progress["lantern-3"].answers[4].inkProgress.choices.length >= 3);
  assert.equal(
    foreignRequests.length,
    0,
    `no learner information or request leaves the same origin: ${foreignRequests.join(", ")}`,
  );

  const fallbackContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const fallbackPage = await fallbackContext.newPage();
  await fallbackPage.route("**/vendor/inkjs-2.4.0.js", (route) => route.abort());
  await fallbackPage.addInitScript((key) => {
    localStorage.setItem(
      key,
      JSON.stringify({
        progress: { "lantern-3": { scene: 4, done: [0, 1, 2, 3], answers: {}, branches: {} } },
      }),
    );
  }, "language-page:mystery-studio:v1");
  await fallbackPage.goto(
    `${server.origin}/language-adventures/mystery-club/?story=lantern-3#reader`,
    {
      waitUntil: "domcontentloaded",
    },
  );
  await fallbackPage.waitForSelector("#ink-player .ink-choices .choice");
  await fallbackPage
    .getByRole("button", {
      name: "The match supports wax transfer from the safety wrap; it does not show who moved the lantern.",
    })
    .click();
  await fallbackPage.waitForFunction(() => !document.querySelector("#student-response")?.disabled);
  assert.equal(await fallbackPage.locator("#student-response").isDisabled(), false);
  assert.ok(
    (await fallbackPage.locator(".ink-status").innerText()).includes(
      "Fallback evidence path saved",
    ),
  );
  await fallbackContext.close();

  console.log(
    "language-adventures-ink.e2e: 18 checks passed; InkJS loads on demand; branch and writing progress resume locally; axe clean; same-origin only; offline fallback works.",
  );
} catch (error) {
  failures.push(error);
} finally {
  await context.close();
  await browser.close();
  await server.close();
}

if (failures.length) {
  for (const failure of failures) console.error(failure);
  process.exitCode = 1;
}

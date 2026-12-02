#!/usr/bin/env node
/**
 * The explainer popups and the sample class, in a real browser. Every advanced-statistics view in the sample
 * class shows results (no "not enough data"), each has a "What does this mean?" button that opens a dialog with
 * one picture and plain text, Esc closes it and focus returns to the button, axe finds no serious problem in
 * the open dialog, and the dialog is usable at 390px. Serves the source tree; a missing browser is a SKIP
 * locally and a FAIL in CI.
 */
import { serveAccess } from "./lib/access-serve.mjs";

let chromium;
let AxeBuilder;
try {
  ({ chromium } = await import("playwright"));
  AxeBuilder = (await import("@axe-core/playwright")).default;
} catch {
  console.warn("access-predict-explainers-e2e: SKIP — playwright or axe is not installed.");
  process.exit(process.env.CI ? 1 : 0);
}
const failures = [];
const ok = (cond, msg) => {
  if (!cond) failures.push(msg);
  console.log(`${cond ? "PASS" : "FAIL"} ${msg}`);
};
const { server, base } = process.env.BASE
  ? { server: null, base: process.env.BASE }
  : await serveAccess();
let browser;
try {
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
} catch (e) {
  console.warn(`access-predict-explainers-e2e: SKIP — no browser (${e.message.split("\n")[0]})`);
  server?.close();
  process.exit(process.env.CI ? 1 : 0);
}
const WS = "/access-teacher/predictive/?demo=1";
const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));

async function checkPopup(label, buttonSelector) {
  const btn = page.locator(buttonSelector).first();
  if (!(await btn.count())) return ok(false, `${label}: an explain button is present`);
  await btn.click();
  await page.waitForSelector("dialog.pi-ex-dialog[open] svg.ex-svg");
  const dlg = page.locator("dialog.pi-ex-dialog[open]");
  const text = await dlg.innerText();
  ok(
    /What it shows/.test(text) && /What to do/.test(text) && /What it cannot tell you/.test(text),
    `${label}: popup has the picture, plain explanation, what to do and what it cannot tell you`,
  );
  const r = await new AxeBuilder({ page })
    .include("dialog.pi-ex-dialog")
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  ok(
    !bad.length,
    `${label}: axe clean in the open popup${bad.length ? ` — ${bad.map((v) => v.id).join(", ")}` : ""}`,
  );
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector("dialog.pi-ex-dialog"));
  const back = await page.evaluate(() => document.activeElement?.getAttribute("data-explain"));
  ok(Boolean(back), `${label}: Escape closes the popup and focus returns to the button`);
}

// 1. Statistical lab
await page.goto(`${base}${WS}&tab=analysis`, { waitUntil: "networkidle" });
await page.waitForSelector("#piAnalysisDistribution");
ok(
  (await page.locator("#piAnalysisGrowthResult").count()) === 1,
  "Statistical lab: year-to-year change has results in the sample class",
);
await checkPopup(
  "Statistical lab",
  '#piAnalysisDistribution ~ [data-explain="middle-half"], [data-explain="middle-half"]',
);

// 2. Deeper tools: all six answer, each with a popup
await page.goto(`${base}${WS}&tab=lab`, { waitUntil: "networkidle" });
const ids = await page.$$eval("[data-lab]", (e) => e.map((x) => x.dataset.lab));
ok(ids.length === 6, "Deeper tools: six questions are offered");
for (const id of ids) {
  await page.click(`[data-lab="${id}"]`);
  if (id === "compare") {
    for (const n of await page.$$eval(".pi-lab-check input", (e) => e.slice(0, 4).map((x) => x.id)))
      await page.check(`#${n}`);
  }
  await page.waitForSelector(".pi-lab-headline", { timeout: 8000 }).catch(() => {});
  const refused = await page
    .locator(".pi-lab-answer.is-wait h3")
    .innerText()
    .catch(() => "");
  ok(
    !/Not enough data/.test(refused) && (await page.locator(".pi-lab-headline").count()) === 1,
    `Deeper tool "${id}" shows a real result in the sample class`,
  );
  if (["speed", "project", "groups"].includes(id))
    await checkPopup(`Deeper tool "${id}"`, ".pi-lab-top [data-explain]");
  await page.click(".pi-lab-top .btn");
}

// 3. Growth, forecasts, charts, methods
await page.goto(`${base}${WS}&tab=growth`, { waitUntil: "networkidle" });
await checkPopup("Growth", '[data-explain="margin-of-error"]');
await page.goto(`${base}${WS}&tab=forecasts`, { waitUntil: "networkidle" });
await page.click('[data-subnav="forecast"]');
await checkPopup("Forecast ranges", '[data-explain="next-year-range"]');
await page.click('[data-subnav="validation"]');
await checkPopup("Model quality", '[data-explain="forecast-checked"]');
await page.click('[data-subnav="targets"]');
await page.waitForSelector("table");
ok(
  (await page.locator("#pi-panel").innerText()).includes("Target attainment matrix") &&
    !/Set at least one teacher target/.test(await page.locator("#pi-panel").innerText()),
  "Targets: the sample class opens with targets and an attainment matrix",
);
await checkPopup("Targets", '[data-explain="chance-of-target"]');
await page.goto(`${base}${WS}&tab=methods`, { waitUntil: "networkidle" });
ok(
  (await page.locator('[data-testid="explainer-guide"] [data-explain]').count()) >= 13,
  "Methods lists a guide for every statistic",
);

// 4. The sample class is populated: evidence, cycles, plan, today actions
await page.goto(`${base}${WS}&tab=plans`, { waitUntil: "networkidle" });
ok(
  /two-week|Two-week|cycle/i.test(await page.locator("#pi-panel").innerText()),
  "Cycle plans: the sample class has a saved plan",
);
await page.goto(`${base}${WS}&tab=today`, { waitUntil: "networkidle" });
await page.waitForSelector('[data-testid="actions"]');
ok(
  (await page
    .locator('.pi-action[data-kind="due-reminder"], .pi-action[data-kind="review-cycle"]')
    .count()) >= 1,
  "Today: sample reminders and cycles produce actions",
);

// 5. Narrow screen
await page.setViewportSize({ width: 390, height: 800 });
await page.goto(`${base}${WS}&tab=analysis`, { waitUntil: "networkidle" });
await page.locator('[data-explain="middle-half"]').first().click();
await page.waitForSelector("dialog.pi-ex-dialog[open]");
const box = await page.locator("dialog.pi-ex-dialog[open]").boundingBox();
ok(
  box && box.x >= 0 && box.x + box.width <= 390,
  "popup fits a 390px screen without sideways scroll",
);
await page.keyboard.press("Escape");

ok(errors.length === 0, `no page errors (${errors.slice(0, 2).join(" | ") || "none"})`);
await browser.close();
server?.close();
if (failures.length) {
  console.error(`\n${failures.length} check(s) failed`);
  process.exit(1);
}
console.log("\naccess-predict-explainers-e2e: all checks passed");

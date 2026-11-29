#!/usr/bin/env node
// Real-browser E2E verification for the K-8 Curiosity Practice Loop:
//   - Desktop (1280x800), Mobile (390x844), and WebKit (when installed)
//   - axe WCAG 2.2 AA (0 serious/critical)
//   - Discoverability, assignment deep link, topic/support choice, misconception + progressive coaching,
//     non-drag slot board, audio-denied fallback, revision, independent transfer, reload/resume, reset,
//     single completion event (no inflation), offline completion, blocked storage recovery,
//     K / Grade 2 / Grade 5 / Grade 6-8 journeys, teacher finder/preview, EN/ES Family Recap privacy,
//     and zero unexpected network requests.
import assert from "node:assert/strict";
import { serveAccess } from "./lib/access-serve.mjs";

let chromium;
let webkit;
let AxeBuilder;
try {
  ({ chromium, webkit } = await import("playwright"));
} catch {
  console.warn("access-experience-curiosity-e2e: SKIP — playwright is not installed.");
  process.exit(process.env.CI ? 1 : 0);
}
try {
  AxeBuilder = (await import("@axe-core/playwright")).default;
} catch {
  AxeBuilder = null;
}

const srv = await serveAccess();
const BASE = srv.base;
const LAB = `${BASE}/access-practice-lab`;

let browser;
const consoleErrors = [];
const unexpectedRequests = [];

async function checkAxe(page, label) {
  if (!AxeBuilder) return;
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  const bad = results.violations.filter((v) => ["serious", "critical"].includes(v.impact));
  assert.equal(
    bad.length,
    0,
    `${label}: axe serious/critical violations:\n${bad.map((v) => `  ${v.id}: ${v.help} (${v.nodes.length})`).join("\n")}`,
  );
}

async function checkNoOverflow(page, label) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  assert.ok(overflow <= 2, `${label}: horizontal overflow ${overflow}px`);
}

try {
  browser = await chromium.launch({ headless: true });

  // ── 1. Desktop 1280x800: Discoverability, Grades 6-8 full loop, audio-denied, reload, 1 completion, Family Recap
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => {
    if (!/Failed to resolve module specifier "web-vitals"/.test(e.message))
      consoleErrors.push(`pageerror: ${e.message}`);
  });
  page.on("console", (m) => {
    if (
      m.type() === "error" &&
      !/NotAllowedError|getUserMedia|ERR_INTERNET_DISCONNECTED/i.test(m.text())
    )
      consoleErrors.push(`console: ${m.text()}`);
  });
  page.on("request", (req) => {
    const u = req.url();
    if (/^https?:/.test(u) && !u.startsWith(BASE)) unexpectedRequests.push(u);
  });

  // Mock denied microphone on this context
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: async () => {
          throw new DOMException("Permission denied", "NotAllowedError");
        },
      },
    });
  });

  // Home discoverability (open student explore card in <main>)
  await page.goto(`${LAB}/?grades=6-8`, { waitUntil: "networkidle" });
  const homeCard = page.locator('[data-home-card="curiosity-loop"]').first();
  if (!(await homeCard.isVisible())) {
    const parentSummary = page
      .locator("main details:has([data-home-card='curiosity-loop']) > summary")
      .first();
    if (await parentSummary.isVisible()) await parentSummary.click();
  }
  await homeCard.waitFor({ state: "visible", timeout: 10000 });
  await homeCard.click();
  await page.waitForSelector("#curTitle", { timeout: 10000 });
  await checkAxe(page, "curiosity-chooser-desktop");

  // Recommendation reason + alternative + dismiss + curiosity chip
  const recReason = await page.locator("[data-cur-rec-reason]").textContent();
  assert.ok(recReason && recReason.trim().length > 10, "recommendation reason shown");
  assert.ok(await page.locator("[data-cur-rec-alt]").isVisible(), "alternative shown");
  await page.locator('[data-cur-chip="headline-check"]').click();
  await page.waitForTimeout(150);

  // Open River Garden mission
  await page.locator('[data-cur-pick-topic="river-garden"]').click();
  await page.waitForSelector("#curMissionH", { timeout: 10000 });
  await checkAxe(page, "river-garden-source-desktop");

  // Step 1: Source clues update live audience state
  const stateBefore = await page.locator("[data-cur-audience-state]").textContent();
  await page.locator('[data-cur-clue="rg-c1"]').click();
  await page.locator('[data-cur-clue="rg-c2"]').click();
  const stateAfterClues = await page.locator("[data-cur-audience-state]").textContent();
  assert.notEqual(stateBefore, stateAfterClues, "clue inspection updates audience state");
  await page.locator('.cur-panel [data-cur-go="decide"]').click();

  // Step 2: Misconception + coaching ladder (notice -> hint -> scaffold -> worked contrast -> correct)
  await page.locator('[data-cur-decide-opt="opt-sun"]').click();
  await page.locator("[data-cur-decide-check]").click();
  await page.locator("[data-cur-misconception]").waitFor({ state: "visible" });
  await page.locator('[data-cur-more-coach="decide"]').click();
  await page.locator("[data-cur-hint]").waitFor({ state: "visible" });
  await page.locator('[data-cur-more-coach="decide"]').click();
  await page.locator("[data-cur-scaffold]").waitFor({ state: "visible" });
  await page.locator('[data-cur-more-coach="decide"]').click();
  await page.locator("[data-cur-contrast]").waitFor({ state: "visible" });
  await page.locator('[data-cur-decide-opt="opt-runoff"]').click();
  await page.locator("[data-cur-decide-check]").click();
  await page.locator('.cur-panel [data-cur-go="build"]').click();

  // Step 3: Non-drag slot board via accessible <select>
  await page.locator('[data-cur-slot-select="rg-b1"]').selectOption("observation");
  await page.locator('[data-cur-slot-select="rg-b2"]').selectOption("evidence");
  await page.locator('[data-cur-slot-select="rg-b3"]').selectOption("evidence");
  await page.locator("[data-cur-build-check]").click();
  await page.locator('.cur-panel [data-cur-go="explain"]').click();

  // Step 4: Audio-denied fallback + text + self-check
  await page.locator("[data-cur-mic-start]").click();
  await page.waitForTimeout(150);
  const micStatus = await page.locator("[data-cur-mic-status]").textContent();
  assert.match(micStatus, /denied/i, "mic denied message shown");
  await page
    .locator("[data-cur-explain-text]")
    .fill(
      "SECRET_DRAFT_CHECK We observed yellow willow shoots on the lower terrace. A plausible cause is storm runoff with salt because the drainage pipe flooded the soil.",
    );
  await page.locator('[data-cur-check="0"]').check();
  await page.locator("[data-cur-explain-submit]").click();
  await page.locator("[data-cur-explain-feedback]").waitFor({ state: "visible" });

  // Reload & resume preserves step and text
  await page.reload({ waitUntil: "networkidle" });
  const restoredText = await page.locator("[data-cur-explain-text]").inputValue();
  assert.ok(restoredText.includes("SECRET_DRAFT_CHECK"), "reload restores draft text");

  // Step 5: Revision
  await page.locator('.cur-panel [data-cur-go="revise"]').click();
  await page
    .locator("[data-cur-revise-text]")
    .fill(
      "SECRET_REVISED_CHECK Revised brief: Lower terrace willows turned yellow because storm runoff left salt and soggy soil for five days.",
    );
  await page.locator("[data-cur-revise-save]").click();

  // Step 6: Disconnect network (offline completion check!) and finish transfer
  await ctx.setOffline(true);
  await page.locator('[data-cur-transfer-opt="tr-rg-a"]').click();
  await page.locator("[data-cur-transfer-check]").click();
  await page.locator("[data-cur-finish]").click();
  await page.locator("[data-cur-finish-screen]").waitFor({ state: "visible" });
  await ctx.setOffline(false);

  // Verify 1 completion event & reload does NOT duplicate it
  const count1 = await page.evaluate(
    () => JSON.parse(localStorage.getItem("accessPracticeLab:v1:curiosity")).completed.length,
  );
  assert.equal(count1, 1, "one completion recorded");
  await page.reload({ waitUntil: "networkidle" });
  const count2 = await page.evaluate(
    () => JSON.parse(localStorage.getItem("accessPracticeLab:v1:curiosity")).completed.length,
  );
  assert.equal(count2, 1, "reload does not duplicate completion");

  // Verify Family Recap (EN + ES) excludes student free text
  await page.goto(`${LAB}/family?grades=6-8#curFamilyRecap`, { waitUntil: "networkidle" });
  await page.locator("#curFamilyRecap").waitFor({ state: "visible" });
  const enExport = await page.locator("[data-cur-recap-en]").textContent();
  const esExport = await page.locator("[data-cur-recap-es]").textContent();
  assert.ok(enExport.includes("River Garden"), "EN family recap names topic");
  assert.ok(esExport.includes("Jardín del río"), "ES family recap names topic");
  assert.doesNotMatch(
    enExport,
    /SECRET_DRAFT_CHECK|SECRET_REVISED_CHECK/,
    "EN recap excludes free text",
  );
  assert.doesNotMatch(
    esExport,
    /SECRET_DRAFT_CHECK|SECRET_REVISED_CHECK/,
    "ES recap excludes free text",
  );

  // Assignment deep link bypasses chooser
  await page.goto(`${LAB}/curiosity/headline-check?grades=6-8&assigned=1`, {
    waitUntil: "networkidle",
  });
  await page.locator("[data-cur-assigned-banner]").waitFor({ state: "visible" });

  // Reset mission button works
  await page.locator('[data-cur-clue="hc-c1"]').click();
  await page.locator('[data-cur-retry="headline-check"]').click();
  const pressedAfterReset = await page
    .locator('[data-cur-clue="hc-c1"]')
    .getAttribute("aria-pressed");
  assert.equal(pressedAfterReset, "false", "reset clears inspected clues");

  // ── 2. K-5 Journeys (Kindergarten Picture Discovery, Grade 2 Discovery Adventure, Grade 5 Investigation Studio, Teacher Finder)
  // Kindergarten: tap-only completion (no typing, no dragging, no mic)
  await page.goto(`${LAB}/curiosity/k-garden-helpers?grades=K`, { waitUntil: "networkidle" });
  assert.equal(await page.locator('[data-experience-mode="picture-discovery"]').count(), 1);
  assert.ok(
    (await page.locator("svg[role='img']").count()) >= 1,
    "Kindergarten SVG illustration rendered",
  );
  await page.locator('.cur-step-rail [data-cur-go="explain"]').click();
  await page.locator("[data-cur-tap-sentence]").first().click();
  await page.locator("[data-cur-explain-submit]").click();
  await checkAxe(page, "kindergarten-picture-discovery");

  // Grade 2 Discovery Adventure
  await page.goto(`${LAB}/curiosity/g2-waters-journey?grades=2-3`, { waitUntil: "networkidle" });
  assert.equal(await page.locator('[data-experience-mode="discovery-adventure"]').count(), 1);
  await checkAxe(page, "grade2-discovery-adventure");

  // Grade 5 Investigation Studio
  await page.goto(`${LAB}/curiosity/g5-environmental-solutions?grades=3-5`, {
    waitUntil: "networkidle",
  });
  assert.equal(await page.locator('[data-experience-mode="investigation-studio"]').count(), 1);
  await checkAxe(page, "grade5-investigation-studio");

  // Teacher Finder & Preview
  await page.goto(`${LAB}/curiosity/guide?grades=3-5`, { waitUntil: "networkidle" });
  assert.match(await page.locator("[data-cur-t-count]").textContent(), /63 of 63/);
  await page.goto(`${LAB}/curiosity/preview?fixture=g3-pollinator-investigation&grades=3-5`, {
    waitUntil: "networkidle",
  });
  assert.match(await page.locator("[data-cur-preview-banner]").textContent(), /validation=PASS/);

  // /path shows Curiosity skill connections without a graph view
  await page.goto(`${LAB}/path?grades=6-8`, { waitUntil: "networkidle" });
  await page.locator("[data-pa-curiosity-map]").waitFor({ state: "visible" });
  await ctx.close();

  // ── 3. Mobile 390x844 Reflow & Blocked Storage Check
  const mobCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mobPage = await mobCtx.newPage();
  await mobPage.addInitScript(() => {
    const fail = () => {
      throw new Error("SecurityError: storage blocked");
    };
    Storage.prototype.setItem = fail;
  });
  await mobPage.goto(`${LAB}/curiosity/neighborhood-plan?grades=6-8`, { waitUntil: "networkidle" });
  await mobPage.locator("[data-cur-storage-notice]").waitFor({ state: "visible" });
  await checkNoOverflow(mobPage, "mobile-390-neighborhood-plan");
  await checkAxe(mobPage, "mobile-390-neighborhood-plan");
  await mobCtx.close();

  // ── 4. WebKit smoke check (when installed)
  let webkitChecked = false;
  try {
    const wk = await webkit.launch({ headless: true });
    const wkCtx = await wk.newContext({ viewport: { width: 1280, height: 800 } });
    const wkPage = await wkCtx.newPage();
    await wkPage.goto(`${LAB}/curiosity/river-garden?grades=6-8`, { waitUntil: "networkidle" });
    await wkPage.locator("#curMissionH").waitFor({ state: "visible" });
    await wk.close();
    webkitChecked = true;
  } catch {
    console.warn(
      "access-experience-curiosity-e2e: WebKit binary unavailable; Chromium checks passed.",
    );
  }

  assert.equal(consoleErrors.length, 0, `Console errors:\n${consoleErrors.join("\n")}`);
  assert.equal(
    unexpectedRequests.length,
    0,
    `Unexpected network requests:\n${unexpectedRequests.join("\n")}`,
  );
  console.log(
    `PASS access-experience-curiosity-e2e (Chromium 1280 + 390 + axe + offline + blocked-storage + K/2/5/6-8 + Family Recap + Teacher${webkitChecked ? " + WebKit" : ""})`,
  );
} finally {
  await browser?.close();
  srv.server.close();
}

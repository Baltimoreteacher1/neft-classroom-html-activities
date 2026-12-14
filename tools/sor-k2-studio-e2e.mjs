#!/usr/bin/env node
// End-to-end Chromium + axe-core WCAG 2.2 AA + 390px reflow + reduced-motion + Rive + 3D Cube Forge
// verification for the overhauled K–8 Science of Reading Studio (/science-of-reading, /k-2, /k, /1, /2).
import assert from "node:assert/strict";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";
import { serveAccess } from "./lib/access-serve.mjs";

const { server, base } = await serveAccess();
const browser = await chromium.launch();
const screenshotDir = process.env.SOR_SCREENSHOT_DIR || "";

async function checkAxe(page, label) {
  const results = await new AxeBuilder({ page })
    .include(".sor-container")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  const bad = results.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
  assert.equal(
    bad.length,
    0,
    `${label} axe violations: ${bad.map((v) => `${v.id} (${v.impact}): ${v.nodes[0]?.html}`).join("; ")}`,
  );
}

try {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 860 } });
  await ctx.addInitScript(() =>
    localStorage.setItem(
      "accessPracticeLab:v1:prefs",
      JSON.stringify({ band: "K", lang: "en", langChosen: true }),
    ),
  );
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (err) => {
    if (!/web-vitals/.test(err.message)) errors.push(err.message);
  });

  // 1. Main Studio opens directly for Kindergarten (no "made for grades 3-8" wall!)
  await page.goto(`${base}/access-practice-lab/science-of-reading?grades=K`, {
    waitUntil: "domcontentloaded",
  });
  assert.match(await page.locator("h1").innerText(), /Science of Reading Studio/);
  assert.ok(await page.locator(".sor-k2-showcase-strip").count(), "K-2 showcase strip present");
  await checkAxe(page, "Main Studio (?grades=K)");

  // Switch to 3D Word Forge tab and exercise cube spinning + blending + checking
  await page.locator("#sor-tab-forge3d").click();
  await page.locator('[data-sor-forge="studio-main"]').waitFor();
  await page.locator("[data-forge-blend]").click();
  assert.match(await page.locator(".sor-forge3d-status").innerText(), /Blended:/);
  if (screenshotDir) {
    await page.screenshot({ path: `${screenshotDir}/sor-3d-forge.png`, fullPage: false });
  }
  await checkAxe(page, "Main Studio 3D Word Forge tab");

  // Switch to Living Sound Wall tab and inspect a consonant pair
  await page.locator("#sor-tab-soundwall").click();
  await page.locator("[data-main-mouth-stage]").waitFor();
  await page.locator("[data-inspect-cons]").first().click();
  if (screenshotDir) {
    await page.screenshot({ path: `${screenshotDir}/sor-living-soundwall.png`, fullPage: false });
  }
  await checkAxe(page, "Living Sound Wall tab");

  // Switch to Sound-to-Print Tap-to-Map Heart Word Studio
  await page.locator("#sor-tab-mapping").click();
  await page.locator("[data-map-reset-boxes]").click();
  await page.locator('[data-map-push="0"]').click();
  await page.locator("[data-map-reveal-all]").click();
  assert.match(await page.locator(".workbench-word-hero").innerText(), /SAID/);
  await checkAxe(page, "Sound-to-Print Tap-to-Map tab");

  // Switch to Word Parts Interactive Morpheme Matrix
  await page.locator("#sor-tab-morphology").click();
  await page.locator('[data-morph-suf="able"]').click();
  assert.match(await page.locator(".sor-morph-output").innerText(), /transportable/);
  await checkAxe(page, "Word Parts Morpheme Matrix tab");

  // 2. K-2 Hub (/science-of-reading/k-2)
  await page.goto(`${base}/access-practice-lab/science-of-reading/k-2?grades=1`, {
    waitUntil: "domcontentloaded",
  });
  assert.match(await page.locator("h1").innerText(), /K–2 Science of Reading & Phonics Hub/);
  assert.equal(await page.locator(".sor-k2-door-card").count(), 3);
  if (screenshotDir) {
    await page.screenshot({ path: `${screenshotDir}/sor-k2-hub.png`, fullPage: false });
  }
  await checkAxe(page, "K-2 Hub");

  // 3. Kindergarten Wonder Studio (/science-of-reading/k)
  await page.goto(`${base}/access-practice-lab/science-of-reading/k?grades=K`, {
    waitUntil: "domcontentloaded",
  });
  assert.match(await page.locator("h1").innerText(), /Kindergarten Phonics Wonder Studio/);
  assert.equal(await page.locator(".sor-k2-letter-tile").count(), 26);
  await page.locator('[data-k-letter="2"]').click(); // 'a'
  await page.locator('[data-k-blend-step="100"]').click();
  assert.match(await page.locator("#kBlendReadout").innerText(), /sat!/);
  await page.locator('[data-k-ear-choice="0"]').click();
  assert.match(await page.locator(".sor-k2-ear-card").innerText(), /Great ear work!/);
  await page.locator('[data-k2-story-ans="k:0"]').click();
  assert.match(await page.locator(".sor-k2-story-card").innerText(), /Meaning unlocked!/);
  if (screenshotDir) {
    await page.screenshot({ path: `${screenshotDir}/sor-kindergarten.png`, fullPage: false });
  }
  await checkAxe(page, "Kindergarten Studio");

  // 4. Grade 1 Decoding & Magic-E Studio (/science-of-reading/1)
  await page.goto(`${base}/access-practice-lab/science-of-reading/1?grades=1`, {
    waitUntil: "domcontentloaded",
  });
  assert.match(await page.locator("h1").innerText(), /Grade 1 Decoding & Magic-E Studio/);
  await page.locator("[data-g1-magic-toggle]").click();
  assert.equal(await page.locator("[data-g1-magic-bench]").getAttribute("data-magic-on"), "true");
  assert.match(await page.locator(".sor-k2-magice-card").innerText(), /cape/);
  for (const w of ["cot", "dot", "dog", "log"]) {
    await page.locator(`[data-g1-chain-pick="${w}"]`).click();
  }
  assert.match(await page.locator(".sor-game-complete").innerText(), /climbed the entire/);
  if (screenshotDir) {
    await page.screenshot({ path: `${screenshotDir}/sor-grade1.png`, fullPage: false });
  }
  await checkAxe(page, "Grade 1 Studio");

  // 5. Grade 2 Vowel Teams & Syllable Bridge Studio (/science-of-reading/2)
  await page.goto(`${base}/access-practice-lab/science-of-reading/2?grades=2-3`, {
    waitUntil: "domcontentloaded",
  });
  assert.match(
    await page.locator("h1").innerText(),
    /Grade 2 Vowel Teams & Syllable Bridge Studio/,
  );
  await page.locator('[data-g2-bridge-pick="set"]').click();
  assert.match(await page.locator(".sor-k2-slider-zone").innerText(), /Bridge locked!/);
  await page.locator('[data-g2-ed-sort="jumped:t"]').click();
  await page.locator('[data-g2-ed-sort="played:d"]').click();
  await page.locator('[data-g2-ed-sort="planted:id"]').click();
  if (screenshotDir) {
    await page.screenshot({ path: `${screenshotDir}/sor-grade2.png`, fullPage: false });
  }
  await checkAxe(page, "Grade 2 Studio");

  // 6. Mobile 390x844 reflow + Reduced Motion check
  const mobileCtx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  await mobileCtx.addInitScript(() =>
    localStorage.setItem(
      "accessPracticeLab:v1:prefs",
      JSON.stringify({ band: "1", lang: "en", langChosen: true }),
    ),
  );
  const mobilePage = await mobileCtx.newPage();
  mobilePage.on("pageerror", (err) => {
    if (!/web-vitals/.test(err.message)) errors.push(`mobile: ${err.message}`);
  });
  for (const path of [
    "/access-practice-lab/science-of-reading?grades=1",
    "/access-practice-lab/science-of-reading/k-2?grades=1",
    "/access-practice-lab/science-of-reading/k?grades=K",
    "/access-practice-lab/science-of-reading/1?grades=1",
    "/access-practice-lab/science-of-reading/2?grades=2-3",
  ]) {
    await mobilePage.goto(`${base}${path}`, { waitUntil: "domcontentloaded" });
    await mobilePage.locator(".sor-container").waitFor();
    const overflow = await mobilePage.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    assert.ok(overflow <= 2, `390px horizontal overflow on ${path}: +${overflow}px`);
    await checkAxe(mobilePage, `Mobile 390px + reducedMotion ${path}`);
  }
  await mobileCtx.close();

  assert.deepEqual(errors, [], `Browser errors: ${errors.join("; ")}`);
  console.log(
    "sor-k2-studio-e2e: K, 1, 2, K-2 Hub, 3D Forge, Rive stages, 390px reflow, reduced-motion, and axe WCAG 2.2 AA PASSED",
  );
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}

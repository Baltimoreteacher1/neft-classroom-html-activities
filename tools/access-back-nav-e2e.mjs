#!/usr/bin/env node
// Back works for a student: a 44px Back control on pages with a trail, browser Back/Forward land on the page the
// learner came from, and each Family Tour step is its own history entry. A missing browser is a SKIP, never a pass.
import { serveAccess } from "./lib/access-serve.mjs";

const { chromium } = await import("playwright").catch(() => ({}));
if (!chromium) {
  console.log("SKIP: playwright missing");
  process.exit(process.env.CI ? 1 : 3);
}
const { server, base } = await serveAccess();
const browser = await chromium.launch(
  process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
);
const A = "/access-practice-lab/";
let failed = 0;
const check = (name, ok, detail = "") => {
  if (!ok) {
    failed++;
    console.log(`  FAIL ${name} ${detail}`);
  }
};
for (const width of [390, 1280]) {
  const ctx = await browser.newContext({
    viewport: { width, height: 820 },
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  const page = await ctx.newPage();
  const at = () => new URL(page.url()).pathname.replace(A, "");
  await page.goto(`${base}${A}wordlab?grades=6-8`);
  await page.waitForSelector(".crumbs-back");
  const box = await page.locator(".crumbs-back").first().boundingBox();
  check(`${width}px Back is 44px tall`, box && box.height >= 44, JSON.stringify(box));
  await page.getByRole("link", { name: "Games" }).first().click();
  await page.waitForFunction(() => location.pathname.endsWith("/explore/play"));
  await page.getByRole("link", { name: "Speak" }).first().click();
  await page.waitForFunction(() => location.pathname.endsWith("/Speaking"));
  await page.locator(".crumbs-back, [data-hub-back]").first().click();
  await page.waitForFunction(() => location.pathname.endsWith("/explore/play"));
  check(`${width}px Back returns to the page before`, at() === "explore/play", at());
  await page.goForward();
  await page.waitForFunction(() => location.pathname.endsWith("/Speaking"));
  check(`${width}px browser Forward works`, at() === "Speaking", at());
  // A direct visit (no history) still gets a Back control that goes to a parent page.
  const direct = await ctx.newPage();
  await direct.goto(`${base}${A}journey?grades=6-8`);
  await direct.waitForSelector("[data-nav-back]");
  await direct.locator("[data-nav-back]").first().click();
  await direct.waitForFunction(() => !location.pathname.endsWith("/journey"));
  // Family Tour: Back and Forward move between steps.
  const tour = await ctx.newPage();
  await tour.goto(`${base}${A}family-tour/?lang=en&grades=2-3`);
  await tour.waitForSelector("h1");
  if (await tour.$('[data-act="resume-restart"]')) await tour.click('[data-act="resume-restart"]');
  for (const k of ["focus", "band"])
    await tour.locator(`input[data-k=${k}]`).first().check({ force: true });
  await tour.click('[data-act="next"]');
  await tour.waitForFunction(() => location.search.includes("step=practice"));
  await tour.goBack();
  await tour.waitForFunction(() => location.search.includes("step=welcome"));
  check(`${width}px tour: browser Back returns to the step before`, true);
  await tour.goForward();
  await tour.waitForFunction(() => location.search.includes("step=practice"));
  await ctx.close();
}
await browser.close();
server.close();
console.log(failed ? `FAILED ${failed}` : "PASS access-back-nav-e2e");
process.exit(failed ? 1 : 0);

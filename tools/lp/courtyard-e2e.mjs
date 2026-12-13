// Run from the repository root with node tools/lp/courtyard-e2e.mjs.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { startServer } from "./server.mjs";

const { base, server } = await startServer({ port: 0 });
const browser = await chromium.launch();
const url = base + "/practice/our-place/";
try {
  for (const width of [375, 1280]) {
    const page = await browser.newPage({
      viewport: { width, height: 800 },
      reducedMotion: "reduce",
    });
    const errors = [],
      requests = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("request", (r) => requests.push(r.url() + (r.postData() || "")));
    await page.goto(url);
    const enter = (sel) => page.locator(sel).press("Enter");
    const next = () => enter("[data-next]");
    const choose = (value) =>
      page.locator(".cy-desk section:visible input[value=" + value + "]").press("Space");
    await next();
    await next();
    assert(await page.innerText("#cy-error"));
    await choose("reader");
    await next();
    await choose("heat");
    await choose("water");
    await next();
    await choose(width === 375 ? "sail" : "move");
    await enter("#cy-why summary");
    assert.match(await page.innerText("#cy-why"), /98°F/);
    await page.fill("[name=draft]", "SYNTHETIC_DRAFT");
    await next();
    await page.context().setOffline(true);
    await choose("sail");
    await page.fill("[name=reason]", "SYNTHETIC_REASON <b>dry bricks</b>");
    await next();
    const card = await page.innerText("#cy-card");
    assert.match(card, width === 375 ? /kept my plan/ : /changed my plan/);
    assert.match(card, /<b>dry bricks<\/b>/);
    assert(!card.includes("SYNTHETIC_DRAFT"));
    assert.equal(await page.locator("#cy-card [data-pin]:visible").count(), 4);
    assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
    const stored = () => page.evaluate(() => localStorage.getItem("lp:mission:our-place"));
    assert.equal(await stored(), null);
    await enter("[data-save]");
    await page.context().setOffline(false);
    await page.reload();
    await enter("#cy-resume");
    assert.equal(await page.innerText("#cy-card"), card);
    await enter("[data-clear]");
    assert.equal(await stored(), null);
    assert(!requests.some((s) => s.includes("SYNTHETIC_")));
    assert.deepEqual(errors, []);
    await page.close();
  }
  const paper = await browser.newPage({ javaScriptEnabled: false });
  await paper.goto(url);
  await paper.emulateMedia({ media: "print" });
  assert(await paper.isVisible("#cy-paper"));
  assert(!(await paper.isVisible("#cy-teacher")));
  console.log("PASS courtyard, keyboard, revision, storage, print fallback");
} finally {
  await browser.close();
  server.close();
}

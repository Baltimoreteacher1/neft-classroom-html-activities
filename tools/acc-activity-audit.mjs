#!/usr/bin/env node
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";
// Activity audit for the assessment simulator: screenshots (1280 desktop, 375 phone full page), layout metrics measured
// from the top of the page, and axe (serious/critical) on the canvas. Q="&pictures=off" measures the simulator without
// the picture layer (the "before" state).
//   node tools/acc-activity-audit.mjs <out-dir> '[["b35-listen-01", 0, "label"], ...]'   (item index is 0-based)
import { serveAccess } from "./lib/access-serve.mjs";

const OUT = process.argv[2];
const PICKS = JSON.parse(process.argv[3]);
const { server, base } = await serveAccess();
const browser = await chromium.launch();
const rows = [];
for (const [set, qIndex, label] of PICKS) {
  for (const [vw, vh, tag] of [
    [1280, 800, "desk"],
    [375, 812, "phone"],
  ]) {
    const ctx = await browser.newContext({ viewport: { width: vw, height: vh } });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(
      `${base}/access-practice-lab/assess/${set}?mode=formative${process.env.Q || ""}`,
      { waitUntil: "networkidle" },
    );
    await page.locator("[data-act=begin]").click();
    await page.locator(".acc-stem").waitFor();
    if (qIndex) {
      await page.locator(".acc-qdot").nth(qIndex).click();
      await page.waitForTimeout(150);
    }
    await page.waitForTimeout(300);
    const m = await page.evaluate(() => {
      const vis = (el) => {
        const r = el.getBoundingClientRect();
        return (
          r.width > 0 &&
          r.height > 0 &&
          el.closest("#accCanvas") &&
          r.top + scrollY <
            document.querySelector(".acc-stem").getBoundingClientRect().top + scrollY
        );
      };
      return {
        overflow: document.documentElement.scrollWidth > innerWidth + 1,
        controlsBeforeQuestion: [
          ...document.querySelectorAll("button,a.acc-btn,select,summary"),
        ].filter(vis).length,
        images: document.querySelectorAll(
          ".acc-canvas img, .acc-canvas svg:not([aria-hidden=true])",
        ).length,
        stemTop: Math.round(
          (document.querySelector(".acc-stem")?.getBoundingClientRect().top ?? -1) + scrollY,
        ),
        firstControlTop: Math.round(
          (document
            .querySelector(
              ".acc-choice, .acc-order, .acc-place, .acc-cloze, .acc-textarea, .acc-speak",
            )
            ?.getBoundingClientRect().top ?? -1) + scrollY,
        ),
        toolButtonsShown: [...document.querySelectorAll("[data-tool]")].filter((b) =>
          b.checkVisibility(),
        ).length,
        pageHeight: document.documentElement.scrollHeight,
        stem: document.querySelector(".acc-stem")?.textContent,
      };
    });
    let axe = null;
    if (tag === "desk") {
      const r = await new AxeBuilder({ page }).include(".acc-canvas").analyze();
      axe = r.violations.filter((v) => ["serious", "critical"].includes(v.impact)).map((v) => v.id);
    }
    const file = `${set}-q${qIndex + 1}-${tag}.jpg`;
    await page.screenshot({
      path: `${OUT}/${file}`,
      type: "jpeg",
      quality: 55,
      fullPage: tag === "phone",
    });
    rows.push({ set, q: qIndex + 1, label, tag, ...m, axe, errors: errors.length, file });
    await ctx.close();
  }
}
console.log(JSON.stringify(rows, null, 1));
await browser.close();
server.close();

import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { createServer } from "vite";

const server = await createServer({ logLevel: "error", server: { host: "127.0.0.1", port: 0 } });
await server.listen();
const root = `http://127.0.0.1:${server.httpServer.address().port}/math/fluency-lab/`;
let browser;
try {
  browser = await chromium.launch();
  for (const width of [390, 768, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: "reduce", serviceWorkers: "block" });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(root, { waitUntil: "networkidle" });
    const noOverflow = async () => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await noOverflow();
    await page.getByRole("button", { name: "Start a model mission" }).click();
    await page.getByRole("button", { name: "Check my build" }).click();
    assert.match(await page.locator("[data-build-feedback]").innerText(), /different rectangle/);
    await page.locator('[data-range="rows"]').fill("2");
    await page.locator('[data-range="cols"]').fill("6");
    await page.getByRole("button", { name: "Check my build" }).click();
    assert.match(await page.locator("[data-build-feedback]").innerText(), /meets the goal/);
    await page.getByRole("button", { name: "Reset model" }).click();
    assert.equal(await page.locator("[data-next-build]").isVisible(), false);
    assert.equal(await page.locator("[data-build-feedback]").innerText(), "");
    await page.getByRole("button", { name: "Check my build" }).click();
    await page.locator('[data-range="rows"]').fill("2");
    await page.locator('[data-range="cols"]').fill("6");
    await page.getByRole("button", { name: "Check my build" }).click();
    await page.getByRole("button", { name: "Next challenge" }).click();
    await page.locator('[data-range="rows"]').fill("2");
    await page.locator('[data-range="cols"]').fill("8");
    await page.getByRole("button", { name: "Check my build" }).click();
    await page.locator('[data-range="rows"]').fill("4");
    await page.locator('[data-range="cols"]').fill("4");
    await page.getByRole("button", { name: "Check my build" }).click();
    await page.getByRole("button", { name: "Next challenge" }).click();
    await page.locator('[data-range="rows"]').fill("3");
    await page.locator('[data-range="cols"]').fill("8");
    await page.getByRole("button", { name: "Check my build" }).click();
    await page.locator('[data-range="rows"]').fill("4");
    await page.locator('[data-range="cols"]').fill("6");
    await page.getByRole("button", { name: "Check my build" }).click();
    await page.getByRole("button", { name: "Explain your model" }).click();
    await page.getByRole("button", { name: "Their side lengths must match." }).click();
    assert.match(await page.locator("[data-build-feedback]").innerText(), /another reason/);
    await page.getByRole("button", { name: "They contain the same number of unit squares." }).click();
    assert.match(await page.locator("[data-build-feedback]").innerText(), /Mission complete/);
    await page.getByRole("button", { name: "Close mission" }).click();
    await page.getByRole("button", { name: "Reset model" }).click();
    await page.locator("#studio-answer").fill("12");
    await page.getByRole("button", { name: "Check prediction" }).click();
    assert.match(await page.locator("[data-feedback]").innerText(), /matches/);
    await page.getByRole("button", { name: "Try another example" }).click();
    assert.equal(await page.locator("#studio-answer").inputValue(), "");
    await page.getByRole("button", { name: "Ten frame" }).click();
    await page.locator("#studio-answer").fill("7");
    await page.getByRole("button", { name: "Check prediction" }).click();
    assert.match(await page.locator("[data-feedback]").innerText(), /5 \+ 2 = 7/);
    await page.getByRole("button", { name: "Ratios" }).click();
    await page.locator("#studio-answer").fill("6");
    await page.getByRole("button", { name: "Check prediction" }).click();
    assert.match(await page.locator("[data-feedback]").innerText(), /3 × 2 = 6/);
    await page.getByRole("button", { name: "Number line" }).click();
    await page.locator("#studio-answer").fill("1");
    await page.getByRole("button", { name: "Check prediction" }).click();
    assert.match(await page.locator("[data-feedback]").innerText(), /matches/);
    await page.getByRole("button", { name: "Fractions" }).click();
    await page.locator('[data-symbol="<"]').click();
    assert.match(await page.locator("[data-feedback]").innerText(), /matches/);
    await page.locator('[data-range="b"]').fill("2");
    await page.locator('[data-range="d"]').fill("4");
    await page.locator('[data-range="a"]').fill("1");
    await page.locator('[data-range="c"]').fill("2");
    await page.locator('[data-symbol="="]').click();
    assert.match(await page.locator("[data-feedback]").innerText(), /matches/);
    await noOverflow();
    await page.getByRole("button", { name: "Español" }).click();
    assert.match(await page.locator("h1").innerText(), /Mira las matemáticas/);
    await page.getByRole("button", { name: "Fracciones" }).click();
    await page.getByRole("button", { name: "Ver el razonamiento" }).click();
    assert.match(await page.locator("[data-feedback]").innerText(), /Razonamiento/);
    await page.getByRole("button", { name: "English" }).click();
    await page.locator(".grade-landing [data-grade='3']").click();
    await page.locator("[data-start]").click();
    await page.locator('[data-goto="practice"]').click();
    await page.locator("#answer").fill("999999");
    await page.locator("[data-check]").click();
    assert.match(await page.locator("[data-fb]").innerText(), /Not yet/);
    await page.reload({ waitUntil: "networkidle" });
    assert.equal(await page.locator('[data-goto="practice"]').getAttribute("aria-current"), "step");
    await noOverflow();
    assert.deepEqual(errors, []);
    await context.close();
  }
  {
    const context = await browser.newContext();
    await context.addInitScript(() => {
      const now = Date.now();
      localStorage.setItem("ewl-fluency-settings-v1:grade", "2");
      localStorage.setItem("ewl-fluency-tutor-v2", JSON.stringify({
        version: 2, records: { "2:arrays": {
          recent: Array.from({ length: 8 }, (_, i) => ({
            correct: true, independent: true, level: 1, at: now - (8 - i) * 86400000,
          })), dueAt: now - 1000, interval: 1,
        } },
      }));
    });
    const page = await context.newPage();
    await page.goto(root, { waitUntil: "networkidle" });
    await page.locator("[data-review-link]").click();
    assert.equal(await page.locator('[data-goto="practice"]').getAttribute("aria-current"), "step");
    await context.close();
  }
  console.log("Studio browser flows passed at 390, 768 and 1440px.");
} finally {
  await browser?.close();
  await server.close();
}

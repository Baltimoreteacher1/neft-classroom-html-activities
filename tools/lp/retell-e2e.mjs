#!/usr/bin/env node
// node tools/lp/retell-e2e.mjs — Tell it back in a real browser: the step on a reading set, a word chip, a written
// retell saved on this device, reload, the finish screen's link, My practice, Spanish, a phone width, keyboard focus,
// axe (WCAG 2.2 AA) and console errors. Screenshots: reports/retell-e2e/.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startServer } from "./server.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = path.join(ROOT, "reports/retell-e2e");
const AXE = fs.readFileSync(path.join(ROOT, "node_modules/axe-core/axe.min.js"), "utf8");
const SET = "/practice/grades-4-5/reading/colors-and-heat/";
let ID = "";
fs.mkdirSync(OUT, { recursive: true });

let fails = 0;
const log = (name, ok, detail = "") => {
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
};

const { chromium } = await import("playwright");
const { server, base } = await startServer({ port: 4834 });
const browser = await chromium.launch();
const errors = [];
const consoleErrors = [];
const missing = [];
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, bypassCSP: true });
const pg = await ctx.newPage();
pg.on("pageerror", (e) => errors.push(`${pg.url()}: ${e.message}`));
pg.on("response", (r) => r.status() === 404 && missing.push(r.url()));
pg.on("console", (m) => {
  if (m.type() === "error" && !/favicon|signals|vitals|net::ERR/.test(m.text()))
    consoleErrors.push(`${pg.url()}: ${m.text()}`);
});

const ls = (key) => pg.evaluate((k) => JSON.parse(localStorage.getItem(`lp:${k}`) || "null"), key);
const shot = (name) => pg.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: false });

await pg.goto(base + SET, { waitUntil: "networkidle" });
await pg.waitForSelector("#tell-it-back");
ID = await pg.evaluate(() => document.querySelector("[data-retell]").dataset.retell);

log(
  "the step is on the page",
  (await pg.locator("#tell-it-back h2").innerText()) === "Tell it back",
);
log("three prompts", (await pg.locator("#tell-it-back .retell-n").count()) === 3);
const chips = await pg.locator("#tell-it-back [data-word]").count();
log("the set's words are chips", chips >= 3, `${chips} chips`);
log(
  "the frames start open",
  (await pg.locator("#tell-it-back [data-frame]:not([hidden])").count()) === 3,
);

// A chip puts its word in the retell.
await pg.locator('#tell-it-back [data-word="absorb"]').click();
const afterChip = await pg.locator("[data-retell-text]").inputValue();
log("a chip inserts its word", afterChip.includes("absorb"), afterChip);

// Write a retell with two of the set's words.
await pg
  .locator("[data-retell-text]")
  .fill(
    "This is about a test with jars of different colors. The dark jars absorb more heat, so they got warmer. I used the word surfaces too.",
  );
await pg.waitForTimeout(500);
const count = await pg.locator("[data-count]").innerText();
log("the count names words from the set", /2 of \d+ words from this set/.test(count), count);
await pg.locator("[data-finish]").click();
const rec = await ls(`retell:${ID}`);
log("the retell is saved on this device", Boolean(rec?.doneAt));
log(
  "the saved record keeps the words used",
  (rec?.used || []).length >= 2,
  JSON.stringify(rec?.used),
);
log(
  "the page says it is saved",
  /Saved on this device/.test(await pg.locator("[data-status]").innerText()),
);

// Reload: the draft and the saved state come back.
await pg.reload({ waitUntil: "networkidle" });
await pg.waitForSelector("#tell-it-back");
log(
  "the draft survives a reload",
  (await pg.locator("[data-retell-text]").inputValue()).includes("dark jars absorb"),
);
log(
  "the saved state survives a reload",
  /Saved on this device/.test(await pg.locator("[data-status]").innerText()),
);

// Supports: on my own hides every frame, and the choice is remembered.
await pg.locator('#tell-it-back [data-support="none"]').click();
log(
  "on my own closes the frames",
  (await pg.locator("#tell-it-back [data-frame]:not([hidden])").count()) === 0,
);
await pg.reload({ waitUntil: "networkidle" });
await pg.waitForSelector("#tell-it-back");
log(
  "the support choice is remembered",
  (await pg.locator('#tell-it-back [data-support="none"]').getAttribute("aria-pressed")) === "true",
);
await pg.locator('#tell-it-back [data-support="full"]').click();
log(
  "full frames come back",
  (await pg.locator("#tell-it-back [data-frame]:not([hidden])").count()) === 3,
);

// The finish screen offers the step, and the link moves focus into it.
const setData = await pg.evaluate(() =>
  JSON.parse(document.getElementById("set-data").textContent),
);
for (const [i, item] of setData.items.entries()) {
  const right = item.choices.findIndex((c) => c.correct);
  await pg.locator(`[data-item="${item.id}"] .choice[data-choice="${right}"]`).click();
  await pg.locator("[data-next]").click();
  if (i === setData.items.length - 1) await pg.waitForSelector(".done-card:not([hidden])");
}
const cta = pg.locator('.done-card a[href="#tell-it-back"]');
log("the finish screen offers Tell it back", (await cta.count()) === 1);
await cta.click();
await pg.waitForTimeout(400);
log(
  "the link puts the cursor in the retell",
  await pg.evaluate(() => document.activeElement?.matches("[data-retell-text]")),
);

// My practice shows the retell.
await pg.goto(base + "/practice/my-practice/", { waitUntil: "networkidle" });
await pg.waitForSelector("[data-mine-list] table");
log(
  "My practice names the retell",
  (await pg.locator("[data-mine-list]").innerText()).includes("Told back in your own words"),
);
log(
  "My practice counts the retells",
  /Sets told back in your own words: 1/.test(await pg.locator("[data-mine-retells]").innerText()),
);

// The set card on the skill page shows the retell, and the teacher view explains it.
await pg.goto(base + "/practice/grades-4-5/reading/", { waitUntil: "networkidle" });
log(
  "the set card shows the retell",
  (await pg.locator(`[data-set-card="${ID}"]`).innerText()).includes("In my own words"),
);
await pg.goto(base + SET, { waitUntil: "networkidle" });
await pg.locator('[data-mode="teacher"]').click();
log("the teacher view explains the retell", await pg.locator(".retell-teacher").isVisible());
await pg.locator('[data-mode="student"]').click();
log("the student view hides the teacher note", !(await pg.locator(".retell-teacher").isVisible()));

// Spanish interface.
await pg.goto(base + SET, { waitUntil: "networkidle" });
await pg.locator("[data-lang-toggle]").click();
await pg.waitForTimeout(300);
log(
  "the step is in Spanish",
  (await pg.locator("#tell-it-back h2").innerText()) === "Cuéntalo con tus palabras",
);
await shot("retell-es");

// Phone width: no sideways scrolling, and the card still fits.
await pg.setViewportSize({ width: 390, height: 844 });
await pg.reload({ waitUntil: "networkidle" });
await pg.waitForSelector("#tell-it-back");
const overflow = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
log("no horizontal overflow at 390px", overflow <= 0, `${overflow}px`);
await pg.locator("#tell-it-back").scrollIntoViewIfNeeded();
await shot("retell-390");

// Keyboard: Tab reaches the support buttons and the text area.
await pg.setViewportSize({ width: 1280, height: 900 });
await pg.reload({ waitUntil: "networkidle" });
await pg.locator('#tell-it-back [data-support="none"]').focus();
await pg.keyboard.press("Tab");
log(
  "Tab moves from the support buttons to the set's words",
  await pg.evaluate(() => document.activeElement?.hasAttribute("data-word")),
);

// Print: the paper sheet shows, the interactive step does not.
await pg.emulateMedia({ media: "print" });
log("the print sheet is on the page", await pg.locator(".retell-print").isVisible());
log("the interactive step is hidden in print", !(await pg.locator("#tell-it-back").isVisible()));
await pg.emulateMedia({ media: "screen" });

// axe on the whole page with the step on it.
await pg.addScriptTag({ content: AXE });
const violations = await pg.evaluate(async () =>
  (
    await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
    })
  ).violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.id}(${v.nodes.length}): ${v.nodes[0]?.target}`),
);
log("axe: zero serious or critical", violations.length === 0, violations.join(" | "));

// The local server has no /api/signals endpoint (production does); a 404 there is not a page error.
const realMissing = [...new Set(missing)].filter((u) => !u.includes("/api/signals/"));
const realErrors = consoleErrors.filter((t) => !/Failed to load resource/.test(t));
log("no console errors", realErrors.length === 0, realErrors.slice(0, 3).join(" | "));
log("no missing files", realMissing.length === 0, realMissing.slice(0, 4).join(" | "));

// A strong retell with no support choice opens light frames next time (the fade is earned, not stored).
const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const p2 = await ctx2.newPage();
await p2.goto(base + SET, { waitUntil: "networkidle" });
await p2
  .locator("[data-retell-text]")
  .fill(
    "This is about a test with jars of different colors. The dark jars absorb more heat than the light jars, so the water inside them got warmer. The surfaces of the jars matter too, and the class recorded every temperature.",
  );
await p2.locator("[data-finish]").click();
await p2.reload({ waitUntil: "networkidle" });
log(
  "a strong retell opens with light frames next time",
  (await p2.locator('#tell-it-back [data-support="light"]').getAttribute("aria-pressed")) ===
    "true",
);
await ctx2.close();

// Without JavaScript the controls that need it are not shown, and the words are still readable.
const ctx3 = await browser.newContext({ javaScriptEnabled: false });
const p3 = await ctx3.newPage();
await p3.goto(base + SET, { waitUntil: "networkidle" });
log(
  "without JavaScript the word buttons are hidden",
  await p3.locator("[data-word]").first().isHidden(),
);
log("without JavaScript the save button is hidden", await p3.locator("[data-finish]").isHidden());
log(
  "without JavaScript the words are still readable",
  (await p3.locator(".retell-noscript").innerText()).includes("absorb"),
);
await ctx3.close();

await browser.close();
server.close();
console.log(fails ? `\n${fails} FAILED` : "\nAll checks passed");
process.exit(fails ? 1 : 0);

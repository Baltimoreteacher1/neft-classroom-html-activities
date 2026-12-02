#!/usr/bin/env node
/**
 * The no-login assignment loop, end to end in a real browser (docs/language-page/assignment-loop.md):
 *   teacher builds a set in the Teacher Hub -> copies the student link -> a student opens it, finishes the activities
 *   -> gets a completion code -> the teacher pastes the codes (with a typo, a repeat and a stray line) into Class data
 *   -> the import is checked and added -> Class overview renders its chart from the pasted codes.
 * axe (serious/critical) and no horizontal overflow at 390 and 1280 px on the builder, the student pages, the importer and
 * the chart. Nothing may be requested from any server except the page's own static files (no student data leaves).
 * Serves the source tree; a missing browser is a SKIP locally and a FAIL in CI.
 */
import { readFileSync } from "node:fs";
import { serveAccess } from "./lib/access-serve.mjs";

let chromium;
let AxeBuilder;
try {
  ({ chromium } = await import("playwright"));
  AxeBuilder = (await import("@axe-core/playwright")).default;
} catch {
  console.warn("access-assign-loop-e2e: SKIP: playwright or axe is not installed.");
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
  console.warn(`access-assign-loop-e2e: SKIP: no browser (${e.message.split("\n")[0]})`);
  server?.close();
  process.exit(process.env.CI ? 1 : 0);
}

// Three real multiple-choice reading activities, with the answers read from the lab's own content.
const reading = JSON.parse(
  readFileSync(
    new URL("../access-practice-lab/content/g3-5/reading.json", import.meta.url),
    "utf8",
  ),
);
const picks = Object.values(reading.levels)
  .flatMap((L) => L.activities)
  .filter((a) => a.type === "multipleChoice" && a.options?.some((o) => o.id === a.answer))
  .slice(0, 3);
ok(picks.length === 3, "found three real multiple-choice activities to assign");

const context = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  reducedMotion: "reduce",
});
const page = await context.newPage();
const errors = [];
const outside = [];
page.on("pageerror", (e) => !/web-vitals/.test(e.message) && errors.push(e.message));
page.on(
  "console",
  (m) =>
    m.type() === "error" &&
    !/web-vitals|favicon|Failed to load resource/.test(m.text()) &&
    errors.push(m.text()),
);
page.on("request", (r) => {
  const u = new URL(r.url());
  if (u.origin !== base || (r.method() !== "GET" && r.method() !== "HEAD"))
    outside.push(`${r.method()} ${r.url()}`);
});

const overflow = () =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
async function audit(name) {
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const bad = (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze()
    ).violations.filter((v) => ["serious", "critical"].includes(v.impact));
    ok(
      !bad.length,
      `${name} at ${width}px: axe serious/critical = ${bad.length}${bad.length ? ` (${bad.map((v) => v.id).join(", ")})` : ""}`,
    );
    ok((await overflow()) <= 0, `${name} at ${width}px: no horizontal overflow`);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
}

try {
  // 1. Teacher builds the set.
  await page.goto(`${base}/access-teacher/`, { waitUntil: "networkidle" });
  await page.click("#tab-plan");
  await page.locator("#accSetShare .fold-toggle").first().click();
  await page.waitForSelector("#ssMatches");
  await page.selectOption("#ss-band", "3-5");
  await page.selectOption("#ss-domain", "Reading");
  for (const a of picks) {
    await page.fill("#ss-q", a.title);
    await page.click(`button[aria-label="Add ${a.title.replace(/"/g, '\\"')}"]`);
  }
  ok(
    (await page.locator("#ssSelected li").count()) === 3,
    "teacher added three activities to the set",
  );
  await page.click(`#ss-sel-down-${picks[0].id}`);
  await page.click(`#ss-sel-up-${picks[0].id}`);
  ok(
    (await page.locator("#ssSelected li strong").first().textContent()) === picks[0].title,
    "reordering with Up and Down keeps the set order",
  );
  await page.fill("#ss-label", "Loop test reading");
  const link = await page.inputValue("#ssLink");
  ok(
    link.includes("/access-practice-lab/set?v=1&ids=") && link.length < 500,
    `student link is built and short (${link.length} characters)`,
  );
  await page.fill("#ss-label", "write to a@b.com");
  ok(
    await page.locator("#view-plan [role=alert]").filter({ hasText: "email" }).isVisible(),
    "a label with an email address is refused",
  );
  await page.fill("#ss-label", "Loop test reading");
  await page.click("#ssCopy");
  await audit("Teacher set builder");

  // 2. Student opens the link.
  await page.goto(link, { waitUntil: "networkidle" });
  await page.waitForSelector("#set-h");
  ok(
    (await page.locator("#set-h").textContent()) === "Loop test reading",
    "student sees the set label",
  );
  ok((await page.locator(".set-list li").count()) === 3, "student sees the three activities");
  await audit("Student set page");

  // Done page before finishing: nothing is finished, so the code says so.
  await page.goto(link.replace("/set?", "/set/done?"), { waitUntil: "networkidle" });
  ok(
    /finished 0 of 3/i.test(await page.locator(".lead").textContent()),
    "before starting, the code page says 0 of 3 finished",
  );

  // 3. Student starts and finishes each activity for real.
  await page.goto(link, { waitUntil: "networkidle" });
  await page.click("[data-set-start]");
  for (let i = 0; i < picks.length; i++) {
    const a = picks[i];
    await page.waitForSelector("[data-check]");
    await page.locator(`label.choice:has(input[value="${a.answer}"])`).click();
    await page.click("[data-check]");
    const forward = page
      .getByRole("link", { name: i < picks.length - 1 ? /^Next/ : /^Finish/ })
      .first();
    await forward.waitFor();
    await forward.click();
  }
  await page.waitForSelector("#set-code");
  ok(
    /finished 3 of 3/i.test(await page.locator(".lead").textContent()),
    "after the last activity the code page says 3 of 3 finished",
  );
  const code1 = (await page.locator("#set-code").textContent()).trim();
  ok(
    /^[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{3,4}$/.test(code1),
    `the student's code is short and grouped (${code1})`,
  );
  await page.fill("#set-tag", "07");
  const code2 = (await page.locator("#set-code").textContent()).trim();
  ok(
    code2 !== code1 && code2.replace(/-/g, "").length > code1.replace(/-/g, "").length,
    "typing the teacher's number changes the code",
  );
  await audit("Student code page");

  // 4. Teacher pastes codes into Class data: the real code, a repeat, a typo, a stray line, and two made-up students.
  const typo = code2.replace(/.$/, (c) => (c === "7" ? "8" : "7"));
  const text = [link, code2, code2, typo, "ask Ms. R for her code"].join("\n");
  await page.goto(`${base}/access-teacher/predictive/?tab=cd-data`, { waitUntil: "networkidle" });
  await page.waitForSelector("#cd-codes");
  await page.fill("#cd-codes", text);
  await page.fill("#cd-codes-class", "Period 1");
  await page.click("#cd-codes-read");
  await page.waitForSelector("[data-cd-codes-result]");
  const result = await page.locator("[data-cd-codes-result]").textContent();
  ok(
    /1 valid code read/.test(result) && /counted once/.test(result),
    "importer reads the real code and counts the repeat once",
  );
  ok(
    (await page.locator(".cd-codes-bad li").count()) === 2,
    "importer flags the mistyped line and the stray line",
  );
  await audit("Class data importer with results");
  await page.click("#cd-codes-add");
  await page.click("#cd-codes-sample");
  await page.click("#cd-codes-read");
  await page.waitForSelector("[data-cd-codes-result]");
  await page.click("#cd-codes-add");

  // 5. Class overview renders from the pasted codes.
  await page.goto(`${base}/access-teacher/predictive/?tab=cd-overview`, {
    waitUntil: "networkidle",
  });
  await page.waitForSelector("#pi-panel");
  const panel = await page.locator("#pi-panel").textContent();
  ok(
    /Tag 07/.test(panel) || /Loop test reading|Sample listening set/.test(panel),
    "Class overview shows results that came from pasted codes",
  );
  ok(
    (await page.locator("#pi-panel canvas, #pi-panel svg").count()) > 0,
    "Class overview draws a chart from the codes",
  );
  await audit("Class overview from codes");

  ok(!errors.length, `no page or console errors${errors.length ? `: ${errors[0]}` : ""}`);
  ok(
    !outside.length,
    `no request left the page's own origin and none was a write${outside.length ? `: ${outside[0]}` : ""}`,
  );
} catch (e) {
  ok(false, `loop aborted: ${e.message.split("\n").slice(0, 3).join(" | ")}`);
  await page
    .screenshot({
      path: "/private/tmp/claude-501/-Users-joelneft/fcec3dc9-99ab-4077-af01-bd7f924538bf/scratchpad/assign-loop-fail.png",
      fullPage: true,
    })
    .catch(() => {});
}
await browser.close();
server?.close();
if (failures.length) {
  console.error(`\naccess-assign-loop-e2e: ${failures.length} failed`);
  process.exit(1);
}
console.log("\naccess-assign-loop-e2e: all passed");

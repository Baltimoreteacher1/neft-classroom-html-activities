// Math -> Writing handoff in Chromium (docs/math-literacy/writing-bridge.md): open a Math Literacy Studio skill, answer the
// problem (wrong, then right), take "Explain your thinking in writing", land on /write with the carried evidence, insert a
// frame by keyboard, get the Writing Studio's feedback, return to the same problem; then the Fluency Lab finish screen and
// the K-2 quick-write room. Serves the source tree on 127.0.0.1 (PORT, default 5437). A missing browser is a SKIP (exit 3).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { expect } from "@playwright/test";
import { chromium } from "playwright";
import { generate } from "../access-practice-lab/src/mls/families.js";
import { practiceProblem, sourceSkill } from "../access-practice-lab/src/mls/fluency-problems.js";
import { mergeSkill } from "../access-practice-lab/src/mls/merge.js";
import { serveAccess } from "./lib/access-serve.mjs";

const LAB = new URL("../access-practice-lab/", import.meta.url);
const json = (p) => JSON.parse(readFileSync(new URL(p, LAB), "utf8"));
const skillOf = (id) => {
  const base = json("content/mls/inventory.json").skills.find((s) => s.id === id);
  return mergeSkill(
    base,
    json(`content/mls/skills/g${id[1]}.json`).skills.find((s) => s.id === id),
  );
};

let browser;
try {
  browser = await chromium.launch();
} catch (e) {
  console.log(`SKIP mls-write-bridge-e2e: no browser (${String(e.message).split("\n")[0]})`);
  process.exit(3);
}
const { server, base } = await serveAccess({ port: Number(process.env.PORT || 5437) });
const root = "/access-practice-lab/math-literacy";
const context = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  reducedMotion: "reduce",
  serviceWorkers: "block",
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => {
  if (!/web-vitals/.test(String(error))) errors.push(String(error));
});
page.on("console", (m) => {
  if (m.type() === "error" && /math-write|math-literacy|access-lab|write/i.test(m.text()))
    errors.push(m.text());
});
const ran = [];
const step = (name) => ran.push(name);

try {
  // 1. A Studio skill page: the card shows the seeded problem.
  const skill = skillOf("g6.ratios");
  const p = generate(skill.familyId, skill.params, { seed: 7, level: 2, ctx: skill.contexts[0] });
  await page.goto(`${base}${root}/skill/g6-ratios?seed=7`, { waitUntil: "domcontentloaded" });
  const card = page.getByRole("region", { name: "Write about the math" });
  await expect(card).toBeVisible({ timeout: 20000 });
  await expect(card.getByText(p.ask.standard)).toBeVisible();
  await expect(card.getByRole("link", { name: /Explain your thinking in writing/ })).toBeVisible();
  await expect(card.getByRole("link", { name: /Justify with evidence/ })).toHaveCount(0);
  step("skill page card");

  // 2. Answer by keyboard: wrong first (a hint, never the answer), then right.
  const box = card.getByLabel("Your answer");
  await box.fill("999");
  await box.press("Enter");
  const fb = card.locator("[data-mw-fb]");
  await expect(fb).toContainText("Not yet. Hint:");
  assert.ok(
    !(await fb.textContent()).includes(` ${p.answer.value} `),
    "the hint does not state the answer",
  );
  await box.fill(p.answer.value);
  await box.press("Enter");
  await expect(fb).toContainText("Correct.");
  await expect(card.getByRole("link", { name: /Justify with evidence/ })).toBeVisible();
  step("answer checked wrong then right");

  // 3. The writing action lands on /write with the carried evidence.
  await card.getByRole("link", { name: /Explain your thinking in writing/ }).click();
  await expect(page).toHaveURL(/\/write\/wrt-math-explain-68-[0-9a-z]+\?grades=6-8&math=/);
  const ev = page.getByRole("region", { name: /From your math/ });
  await expect(ev).toBeVisible({ timeout: 20000 });
  await expect(ev.getByText(p.ask.standard, { exact: true })).toBeVisible();
  await expect(ev.getByText("The check said: correct.")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(skill.title);
  step("landed on /write with evidence");

  // 4. Insert a frame from an evidence card by keyboard, then a routine; the draft keeps them and feedback runs.
  const starter = ev.getByRole("button", { name: `My answer is ${p.answer.value} because ___.` });
  await starter.focus();
  await page.keyboard.press("Enter");
  const draft = page.locator("#wrt-draft");
  await expect(draft).toHaveValue(new RegExp(`My answer is ${p.answer.value} because`));
  await ev.getByRole("button", { name: /First I ___, then I ___\./ }).click();
  await expect(draft).toHaveValue(/First I ___, then I ___\./);
  await draft.fill(
    `First I made a tape with 7 equal units because the ratio is 3 to 4. Then I divided, so each unit is 6. My answer is ${p.answer.value} because 3 units of 6 is ${p.answer.value}.`,
  );
  await page.getByRole("button", { name: "Get feedback" }).click();
  await expect(page.getByRole("heading", { name: /What your writing shows/ })).toBeVisible();
  step("frame inserted by keyboard; feedback shown");

  // 5. Reload keeps the evidence (link + sessionStorage); "Back to the math" returns to the same seeded problem (the shell may add its own grades=).
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.getByRole("region", { name: /From your math/ })).toBeVisible({
    timeout: 20000,
  });
  await page.getByRole("link", { name: "Back to the math" }).first().click();
  await expect(page).toHaveURL(
    new RegExp(`${root}/skill/g6-ratios\\?support=standard&level=2&seed=7(?:&grades=[0-9K-]+)?$`),
  );
  await expect(
    page.getByRole("region", { name: "Write about the math" }).getByText(p.ask.standard),
  ).toBeVisible({ timeout: 20000 });
  step("reload kept evidence; returned to the same problem");

  // 5b. A learn activity page carries the card too, and its link returns to that activity.
  await page.goto(`${base}${root}/learn/g6-ratios/reading-lab?seed=3`, {
    waitUntil: "domcontentloaded",
  });
  const learnCard = page.getByRole("region", { name: "Write about the math" });
  await expect(learnCard).toBeVisible({ timeout: 20000 });
  const learnHref = await learnCard
    .getByRole("link", { name: /Explain your thinking in writing/ })
    .getAttribute("href");
  assert.match(
    decodeURIComponent(new URL(learnHref, base).searchParams.get("math")),
    /from=learn:reading-lab/,
  );
  step("learn page card links back to its activity");

  // 6. A hostile link is refused: the page shows the "start from a math problem" note, no injected markup.
  await page.goto(
    `${base}/access-practice-lab/write/wrt-math-explain-68-abc?grades=6-8&math=${encodeURIComponent("v=1&src=mls&skill=g6.ratios&seed=7&level=2&move=explain&support=standard&lang=en&from=skill&answer=<img src=x onerror=alert(1)>")}`,
    { waitUntil: "domcontentloaded" },
  );
  await expect(page.getByRole("heading", { name: "Start from a math problem" })).toBeVisible({
    timeout: 20000,
  });
  assert.equal(await page.locator("img[src='x']").count(), 0);
  step("hostile link refused");

  // 7. The Fluency Lab player's finish screen offers the writing move and carries the last problem.
  const fs = sourceSkill(6, "ratios");
  await page.goto(
    `${base}${root}/fluency/6/ratios?stage=practice&support=standard&level=2&lang=en&seed=5&count=3`,
    { waitUntil: "domcontentloaded" },
  );
  for (let i = 0; i < 3; i++) {
    const item = practiceProblem(fs, 5 + i, 2);
    await expect(page.getByRole("button", { name: "Check answer" })).toBeVisible({
      timeout: 20000,
    });
    if (item.choices?.length)
      await page
        .getByRole("radio")
        .nth(item.choices.findIndex((c) => item.answers.includes(c)))
        .check();
    else await page.getByRole("textbox", { name: /your answer/i }).fill(item.answers[0]);
    await page.getByRole("button", { name: "Check answer" }).click();
    await page.getByRole("button", { name: /^(Next problem|Finish practice)$/ }).click();
  }
  await expect(page.getByRole("heading", { name: "Practice complete" })).toBeVisible();
  await page.getByRole("link", { name: "Explain your thinking in writing" }).click();
  await expect(page).toHaveURL(/\/write\/wrt-math-explain-68-/);
  const last = practiceProblem(fs, 7, 2);
  const ev2 = page.getByRole("region", { name: /From your math/ });
  await expect(ev2).toBeVisible({ timeout: 20000 });
  await expect(ev2.getByText(last.question, { exact: true })).toBeVisible();
  await expect(ev2.getByText("The check said: correct.")).toBeVisible();
  await page.getByRole("link", { name: "Back to the math" }).first().click();
  await expect(page).toHaveURL(
    new RegExp(
      `${root}/fluency/6/ratios\\?stage=practice&support=standard&level=2&lang=en&seed=5&count=3(?:&grades=[0-9K-]+)?$`,
    ),
  );
  step("fluency finish -> /write -> back");

  // 8. K-2: the quick-write room, say it first, a starter, typing always works.
  const g1 = skillOf("g1.count");
  const p1 = generate(g1.familyId, g1.params, { seed: 1, level: 2, ctx: g1.contexts[0] });
  await page.goto(`${base}${root}/skill/g1-count?seed=1`, { waitUntil: "domcontentloaded" });
  const card1 = page.getByRole("region", { name: "Write about the math" });
  await expect(card1).toBeVisible({ timeout: 20000 });
  await card1.getByLabel("Your answer").fill(p1.answer.value);
  await card1.getByRole("button", { name: "Check" }).click();
  await card1.getByRole("link", { name: /Explain your thinking in writing/ }).click();
  await expect(page).toHaveURL(/\/write\?tab=quick&grades=1&math=/);
  await expect(page.getByRole("heading", { name: "1. Say it first" })).toBeVisible({
    timeout: 20000,
  });
  await page.getByRole("button", { name: `My answer is ${p1.answer.value}.` }).click();
  await expect(page.locator("[data-quick-draft]")).toHaveValue(
    new RegExp(`My answer is ${p1.answer.value}\\.`),
  );
  await page.getByRole("button", { name: "Save my writing" }).click();
  await expect(page.locator("[data-quick-draft]")).toHaveValue(/My answer is/);
  step("K-2 quick-write room");

  assert.deepEqual(errors, [], `console/page errors:\n${errors.join("\n")}`);
  console.log(`PASS mls-write-bridge-e2e: ${ran.length} checks\n - ${ran.join("\n - ")}`);
} catch (e) {
  console.error(`FAIL mls-write-bridge-e2e after: ${ran.join(" | ") || "(none)"}\n${e.stack || e}`);
  if (errors.length) console.error(`page errors:\n${errors.join("\n")}`);
  process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
}

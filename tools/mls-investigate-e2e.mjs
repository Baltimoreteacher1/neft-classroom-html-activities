// The Fluency Lab's optional investigations inside the Math Literacy Studio, in Chromium: mapped pilots are offered on their
// skill pages and every pilot launches from its own link, runs end to end in English and Spanish at 1280 and 375px with axe, suggests a
// next step that stays inside the Studio, and reads and writes no Fluency Lab or Studio learner records.
import assert from "node:assert/strict";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";
import { fluencyHref, fluencyLaunch } from "../access-practice-lab/src/mls/fluency-launch.js";
import { studioSkillsForFluency } from "../access-practice-lab/src/mls/fluency-map.js";
import { correctOption, predictOf, sceneOf } from "../math/fluency-lab/investigations/content.js";
import { INVESTIGATIONS } from "../math/fluency-lab/investigations/registry.js";
import { serveAccess } from "./lib/access-serve.mjs";

const server = process.env.BASE ? null : await serveAccess();
const base = process.env.BASE || server.base;
const root = "/access-practice-lab/math-literacy";
const failures = [];
const check = (ok, msg) => ok || failures.push(msg);
const browser = await chromium.launch();
const errors = [];

async function runFlow(page, d, tag) {
  const step = () => page.locator("[data-inv]").getAttribute("data-step");
  await page.locator('[data-inv] [data-act="go"]').click();
  await page
    .locator(
      `[data-inv] [data-act="predict"][data-id="${correctOption(d, sceneOf(d), predictOf(d, "class")).id}"]`,
    )
    .click();
  await page.locator('[data-inv] [data-act="lock"]').click();
  await page.locator("[data-inv] [data-act=move]").first().click();
  check(
    (await page.locator("[data-inv] [data-model-text][role=status]").count()) === 1,
    `${tag}: one live model description`,
  );
  await page.locator('[data-inv] [data-act="go"]').click();
  await page
    .locator(
      `[data-inv] [data-act="reason"][data-id="${d.explain.options.find((o) => o.correct).id}"]`,
    )
    .click();
  await page.locator('[data-inv] [data-act="go"]').click();
  await page.locator("#inv-answer").fill(d.transfer.answers[0]);
  await page.locator("#inv-answer").press("Enter");
  await page.locator('[data-inv] [data-act="go"]').click();
  check((await step()) === "finish", `${tag}: finishes`);
}

try {
  for (const d of INVESTIGATIONS) {
    for (const [lang, size] of [
      ["en", { width: 1280, height: 940 }],
      ["es", { width: 375, height: 800 }],
    ]) {
      const context = await browser.newContext({ viewport: size, reducedMotion: "reduce" });
      const page = await context.newPage();
      page.on("pageerror", (e) => !/web-vitals/.test(String(e)) && errors.push(String(e)));
      const writes = [];
      page.on("request", (r) => r.method() !== "GET" && writes.push(r.url()));
      const tag = `${d.id} ${lang} ${size.width}`;
      const desk = studioSkillsForFluency(d.grade, d.skill)[0];
      if (lang === "en" && desk) {
        await page.goto(
          `${base}${root}/skill/${desk.replace(".", "-")}?grade=${d.grade}&focus=${d.skill}`,
          { waitUntil: "domcontentloaded" },
        );
        const link = page
          .getByRole("region", { name: "Interactive practice" })
          .getByRole("link", { name: /Investigate the idea/ });
        await link
          .first()
          .waitFor({ timeout: 10000 })
          .catch(() => {});
        check((await link.count()) === 1, `${tag}: the skill page offers the investigation`);
        if (await link.count()) await link.click();
        else
          await page.goto(base + fluencyHref(d.grade, d.skill, { stage: "investigate", lang }), {
            waitUntil: "domcontentloaded",
          });
      } else
        await page.goto(
          base + fluencyHref(d.grade, d.skill, { stage: "investigate", lang, studio: desk }),
          { waitUntil: "domcontentloaded" },
        );
      check(/stage=investigate/.test(page.url()), `${tag}: the launch keeps stage=investigate`);
      await page.locator("[data-inv]").waitFor({ timeout: 15000 });
      check(
        (await page.locator("[data-ml-fluency]").getAttribute("lang")) === lang,
        `${tag}: the investigation uses the launch language`,
      );
      await runFlow(page, d, tag);
      const axe = await new AxeBuilder({ page })
        .include("[data-inv]")
        .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
        .analyze();
      check(
        axe.violations.length === 0,
        `${tag}: axe ${axe.violations.map((v) => v.id).join(",")}`,
      );
      check(
        (await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 1,
        `${tag}: no horizontal scroll`,
      );
      const next = page.locator('[data-inv] [data-act="next-action"][data-which="primary"]');
      check((await next.count()) === 1, `${tag}: a next step is offered`);
      const runKey = `ewl-investigation-run-v1:mls:${d.id}`;
      const keys = await page.evaluate((allowed) => {
        const isLearnerRecord = (key) =>
          /^(ewl-investigations|ewl-fluency|ewl-inv-progress|ewl-investigation-run|accessPracticeLab:v1:mls:fluency:)/.test(
            key,
          );
        return [
          ...Object.keys(localStorage).filter(isLearnerRecord),
          ...Object.keys(sessionStorage).filter((key) => key !== allowed && isLearnerRecord(key)),
        ];
      }, runKey);
      check(keys.length === 0, `${tag}: wrote learner records (${keys})`);
      check(
        (await page.evaluate((key) => JSON.parse(sessionStorage.getItem(key))?.step, runKey)) ===
          "finish",
        `${tag}: the run is saved in its own sessionStorage key`,
      );
      check(writes.length === 0, `${tag}: sent a non-GET request (${writes})`);
      await next.click();
      check(
        page.url().includes("/math-literacy/fluency/") && /stage=(practice|model)/.test(page.url()),
        `${tag}: the next step stays in the Studio (${page.url()})`,
      );
      await context.close();
    }
  }
  // A skill with no investigation falls back to practice; a bad stage never reaches the flow.
  assert.equal(fluencyLaunch(6, "ratios", { stage: "investigate" }).stage, "practice");
  assert.equal(fluencyLaunch(3, "mul-0-5", { stage: "investigate" }).stage, "investigate");
  assert.equal(fluencyLaunch(3, "mul-0-5", { stage: "investigate;x" }).stage, "practice");
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(`${base}${root}/fluency/6/ratios?stage=investigate`, {
    waitUntil: "domcontentloaded",
  });
  await page.getByRole("button", { name: "Check answer" }).waitFor();
  check((await page.locator("[data-inv]").count()) === 0, "Grade 6 ratios has no investigation");
  check(errors.length === 0, `page errors: ${[...new Set(errors)].slice(0, 4).join(" | ")}`);
} finally {
  await browser.close();
  server?.server.close();
}
if (failures.length) {
  console.error(
    `✗ ${failures.length} problem(s):\n${[...new Set(failures)].map((f) => ` - ${f}`).join("\n")}`,
  );
  process.exit(1);
}
console.log("✓ MLS investigations: every pilot offered, run, and kept inside the Studio");

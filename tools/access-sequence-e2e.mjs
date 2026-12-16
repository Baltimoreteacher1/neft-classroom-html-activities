import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { chromium, webkit } from "playwright";
import { UNITS, unitContent } from "../access-practice-lab/src/sequence/curriculum.js";
import { serveAccess } from "./lib/access-serve.mjs";

const { server, base } = await serveAccess(process.env.SEQUENCE_DIST ? { root: "dist" } : {});
const browser = await (process.env.SEQUENCE_WEBKIT ? webkit : chromium).launch();
const context = await browser.newContext({
  viewport: { width: 1366, height: 900 },
  reducedMotion: "reduce",
  serviceWorkers: "block",
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => {
  if (!/web-vitals/.test(e.message)) errors.push(e.message);
});
const href = (q = "") => `${base}/access-practice-lab/learning-path?${q}`;
const go = async (q) => {
  await page.goto(href(q));
  await page.locator(".sq-page").waitFor();
  if (process.env.SEQUENCE_WEBKIT) await page.waitForLoadState("networkidle");
};
const stage = (n) => page.locator(`.sq-stages [data-sequence-stage="${n}"]`).click();
const overflow = async () =>
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1),
    false,
    "no horizontal overflow",
  );
const artifacts = "output/playwright/sequence-qa";
mkdirSync(artifacts, { recursive: true });
try {
  await go("choose=1");
  assert.equal(await page.locator(".sq-grade-picks a").count(), 5);
  await page.getByRole("link", { name: "Grades 6–8", exact: true }).click();
  await page.locator(".sq-map").waitFor();
  assert.equal(await page.locator(".sq-unit").count(), 8);
  await page.getByRole("link", { name: /Continue my path/ }).click();
  await stage(4);
  await page.locator("#sqDraft").waitFor();
  await page.getByRole("button", { name: "Save my lesson review", exact: true }).click();
  await page.waitForFunction(() =>
    document.querySelector("#sqFinish")?.textContent.includes("Before you finish"),
  );
  const c = unitContent("belong", "6-8");
  // Wrong answer -> useful retry -> correct, with persisted checks.
  await stage(1);
  const lq = c.listeningQuestion[0];
  await page.locator(`#sq-listening-${(lq.answer + 1) % lq.choices.length}`).check();
  await page.locator('[data-sequence-check="listening"]').click();
  await page.waitForFunction(() =>
    document.querySelector("#sq-listening-feedback")?.textContent.includes("Try again"),
  );
  for (const domain of ["listening", "reading"]) {
    await stage(domain === "listening" ? 1 : 2);
    await page.locator(`#sq-${domain}-${c[`${domain}Question`][0].answer}`).check();
    await page.locator(`[data-sequence-check="${domain}"]`).click();
    await page.waitForFunction(
      (d) => document.querySelector(`#sq-${d}-feedback`)?.textContent.includes("That fits"),
      domain,
    );
  }
  await stage(3);
  await page.locator("#sqSpoken").check();
  await stage(4);
  await page
    .locator("#sqDraft")
    .fill(
      "Could you explain which evidence belongs in the first column? I need to understand the categories.",
    );
  await page.reload();
  await page.locator("#sqDraft").waitFor();
  assert.match(await page.locator("#sqDraft").inputValue(), /which evidence/);
  assert.equal(await page.locator("#sqSpoken").isChecked(), true);
  for (let n = 0; n < 3; n++) await page.locator(`#sqReview${n}`).check();
  await page.getByRole("button", { name: "Save my lesson review", exact: true }).click();
  await page.getByRole("link", { name: "Continue to the next lesson", exact: true }).waitFor();
  await page.locator("#sqDraft").fill("A revised response.");
  assert.equal(
    await page.locator("#sqReview0").isChecked(),
    false,
    "editing invalidates self-review",
  );
  await go("grades=6-8&unit=evidence&week=3&focus=Writing&support=scaffold&for=student");
  await stage(4);
  await page.locator("#sqDraft").fill("An unfinished evidence draft.");
  await go("grades=6-8");
  await page.getByRole("link", { name: /Continue my path/ }).click();
  await page.locator("#sqDraft").waitFor();
  assert.match(page.url(), /unit=evidence/);
  assert.match(page.url(), /week=3/);
  assert.equal(await page.locator("#sqDraft").inputValue(), "An unfinished evidence draft.");
  await page.screenshot({ path: `${artifacts}/student-desktop.png`, fullPage: true });
  for (const width of [320, 390, 768, 1366]) {
    await page.setViewportSize({ width, height: 900 });
    await overflow();
  }
  const axe = await new AxeBuilder({ page })
    .include(".sq-page")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  assert.deepEqual(
    axe.violations.map((v) => `${v.id}: ${v.nodes.length}`),
    [],
    "native student page axe",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: `${artifacts}/student-mobile.png`, fullPage: true });
  // Every grade/unit/week gets a rendered lesson, not an older-grade gate or missing content.
  for (const band of ["K", "1", "2-3", "4-5", "6-8"]) {
    for (const unit of UNITS)
      for (let week = 1; week <= 4; week++) {
        await go(`grades=${band}&unit=${unit.id}&week=${week}`);
        assert.equal(await page.locator(".sq-question").count(), 2, `${band}/${unit.id}/${week}`);
        assert.ok((await page.locator("#sqPrompt").innerText()).length > 10);
      }
    await overflow();
  }
  for (const role of ["family", "teacher"]) {
    await go(`grades=4-5&unit=compare&week=2&for=${role}`);
    assert.equal(await page.locator("#sqDraft").count(), 0);
    await overflow();
    assert.deepEqual(
      (await new AxeBuilder({ page }).include(".sq-page").analyze()).violations.map((v) => v.id),
      [],
    );
    await page.screenshot({ path: `${artifacts}/${role}-mobile.png`, fullPage: true });
  }
  await go("grades=6-8&unit=evidence&week=3&for=teacher");
  await page.getByText("Change grade or support", { exact: true }).click();
  await page.getByLabel("Grade", { exact: true }).selectOption("K");
  await page.getByRole("button", { name: "Apply choices", exact: true }).click();
  await page.locator(".sq-teacher").waitFor();
  assert.match(page.url(), /grades=K/);
  await page.getByRole("link", { name: "Preview as a student", exact: true }).click();
  await stage(4);
  await page.locator("#sqDraft").waitFor();
  assert.match(await page.locator("#sqDraftHelp").innerText(), /Draw or tell/);
  await go("grades=6-8&for=teacher");
  await page.screenshot({ path: `${artifacts}/teacher-overview.png`, fullPage: true });
  await page.emulateMedia({ media: "print" });
  await page.locator("[data-sequence-outline]").evaluateAll((nodes) =>
    nodes.forEach((el) => {
      el.open = true;
    }),
  );
  if (!process.env.SEQUENCE_WEBKIT)
    await page.pdf({
      path: `${artifacts}/scope-and-sequence.pdf`,
      format: "Letter",
      printBackground: true,
    });
  await page.emulateMedia({ media: "screen" });
  // Primary doors expose the path without searching through the activity catalog.
  for (const [path, role] of [
    ["/access-practice-lab/", "student"],
    ["/access-practice-lab/students?pick=6-8&grades=6-8", "student"],
    ["/access-practice-lab/family-start?pick=6-8&grades=6-8", "family"],
    ["/access-practice-lab/early?grades=K", "student"],
    ["/access-teacher/", "teacher"],
    ["/access-practice-lab/path?grades=6-8", "student"],
  ]) {
    await page.goto(base + path);
    const entry = page.locator("[data-sequence-entry] a").first();
    await entry.waitFor();
    if (path.startsWith("/access-practice-lab/path?"))
      assert.ok(
        await page.locator('link[href*="/path.css"]').count(),
        "legacy evidence page loads its route stylesheet",
      );
    await entry.click();
    await page.locator(".sq-page").waitFor();
    assert.equal(await page.locator(".sq-page").getAttribute("data-sequence-role"), role);
  }
  assert.deepEqual(errors, []);
  console.log(
    "PASS learning path: 160 grade/unit/week lessons; retry, draft/reload, resume, edit invalidation, teacher/family, responsive, axe and print checks",
  );
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}

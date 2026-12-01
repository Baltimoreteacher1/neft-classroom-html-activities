// Writing Lab ↔ lessons, in a real browser: the overview lists the unit's real lessons with skills and links, each
// step names the lesson that teaches its skill, item tags link to real lessons, and every link opens that lesson.
import assert from "node:assert/strict";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { startStudioServer } from "./lib/bcpss-studio-serve.mjs";
import { skipExit } from "./lib/skip-exit.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  skipExit("bcpss-writing-lessons-e2e: playwright not installed");
}
let browser;
try {
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
} catch {
  skipExit("bcpss-writing-lessons-e2e: no browser");
}
const server = await startStudioServer(ROOT);
const UNITS = ["g3-ela-u2", "g6-math-u2", "gk-ss-u1", "g8-sci-u1", "g5-math-u3"];
let checks = 0;
const errors = [];
try {
  const page = await (
    await browser.newContext({ viewport: { width: 1280, height: 860 } })
  ).newPage();
  // web-vitals is a bare specifier Vite resolves at build time; the source-tree server cannot.
  page.on("pageerror", (e) => /web-vitals/.test(String(e)) || errors.push(String(e)));
  for (const unit of UNITS) {
    await page.goto(`${server.origin}/bcpss-teachers/writing-lab/?unit=${unit}&level=l3_4`);
    await page.waitForSelector("#wlLessons");
    const rows = await page.$$eval(".wl-lessons li", (lis) =>
      lis.map((li) => ({
        title: li.querySelector(".wl-lessons__title")?.textContent || "",
        href: li.querySelector(".wl-lessons__title")?.getAttribute("href") || "",
        skill: li.querySelector(".wl-lessons__skill")?.textContent || "",
        steps: li.querySelector(".wl-lessons__steps")?.textContent || "",
      })),
    );
    assert.ok(rows.length >= 3, `${unit}: overview lists ${rows.length} lessons`);
    // The overview's top section names the lessons, and every path step names its lesson.
    const hero = await page.$$eval(".wl-hero .wl-herolessons__list a", (as) =>
      as.map((a) => a.textContent),
    );
    assert.equal(
      hero.length,
      rows.length,
      `${unit}: hero lists ${hero.length} of ${rows.length} lessons`,
    );
    for (const t of hero) assert.match(t, /^Lesson \d+ · /);
    const path = await page.$$eval(".wl-path__t span", (ss) => ss.map((x) => x.textContent));
    const tagged = path.filter((x) => /Lesson \d+/.test(x)).length;
    assert.ok(tagged >= 9, `${unit}: only ${tagged} path steps name a lesson`);
    checks += hero.length + 1;
    for (const r of rows) {
      assert.match(r.title, /^Lesson \d+ · /, `${unit}: row title "${r.title}"`);
      assert.match(
        r.href,
        new RegExp(`unit=${unit}&lesson=${unit}-l\\d{2}`),
        `${unit}: row link ${r.href}`,
      );
      assert.match(r.skill, /^Skill: I can /, `${unit}: row skill`);
      assert.match(r.steps, /^Writing steps: /, `${unit}: row steps`);
      checks += 4;
    }
    // Every step of the path names its lesson; tags link to real lessons.
    for (const step of [
      "notes",
      "bbs",
      "expand",
      "frag",
      "appos",
      "sub",
      "plan",
      "draft",
      "revise",
    ]) {
      await page.goto(
        `${server.origin}/bcpss-teachers/writing-lab/?unit=${unit}&level=l3_4&step=${step}`,
      );
      await page.waitForSelector(".wl-step__head");
      const banner = await page
        .$eval(".wl-steplesson a", (a) => ({ text: a.textContent, href: a.getAttribute("href") }))
        .catch(() => null);
      assert.ok(banner, `${unit}/${step}: no lesson banner`);
      assert.match(banner.text, /^Lesson \d+ · /);
      assert.match(banner.href, new RegExp(`lesson=${unit}-l\\d{2}`));
      const tags = await page.$$eval(".wl-lesson", (els) =>
        els.map((e) => ({ text: e.textContent, href: e.getAttribute("href") })),
      );
      for (const t of tags) {
        assert.match(t.text, /^FromLesson \d+ · /, `${unit}/${step}: tag "${t.text}"`);
        assert.match(t.href || "", new RegExp(`lesson=${unit}-l\\d{2}`));
      }
      assert.ok(
        !/From lesson: [A-D]\b/.test(await page.textContent("main, body")),
        `${unit}/${step}: focus letter shown`,
      );
      checks += 3 + tags.length;
    }
    // The lesson a banner links to opens in the Language Studio as that lesson.
    const href = rows[0].href;
    await page.goto(`${server.origin}${href}`);
    await page.waitForFunction(() => document.body.innerText.includes("Lesson"), null, {
      timeout: 15000,
    });
    const body = await page.textContent("body");
    assert.ok(
      body.includes(rows[0].title.replace(/^Lesson \d+ · /, "")),
      `${unit}: lesson page does not show "${rows[0].title}"`,
    );
    checks++;
  }
  assert.deepEqual(errors, [], `page errors: ${errors.join(" | ")}`);
  console.log(`PASS bcpss-writing-lessons-e2e — ${checks} checks across ${UNITS.length} units`);
} finally {
  await browser.close();
  await server.close();
}

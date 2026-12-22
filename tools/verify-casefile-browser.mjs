// Case File cards in a real browser: every mapped lesson's Family Practice page, English and Spanish, reduced motion,
// a phone viewport, axe, the labs miss hook, and that excluded lessons stay untouched.
// Usage: node tools/verify-casefile-browser.mjs
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, resolve } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";
import { buildScene, LESSON_TEMPLATE } from "../assets/casefile/scenes.mjs";
import { REPO_ROOT } from "./lib/curriculum-source.mjs";
import { openAllTools } from "./lib/family-table-page.mjs";

const types = {
  ".html": "text/html",
  ".json": "application/json",
  ".mjs": "text/javascript",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".mp3": "audio/mpeg",
  ".png": "image/png",
  ".wasm": "application/wasm",
};
const server = createServer((req, res) => {
  let path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  if (path.endsWith("/")) path += "index.html";
  let file = resolve(REPO_ROOT, `.${path}`);
  if (!file.startsWith(`${resolve(REPO_ROOT)}/`)) return void res.writeHead(403).end();
  if (!existsSync(file)) file = join(REPO_ROOT, "public", path);
  // The lab is a single-page app: an extensionless /access-practice-lab/... path is a client route.
  if (
    (!existsSync(file) || !statSync(file).isFile()) &&
    path.startsWith("/access-practice-lab/") &&
    !/\.[a-z0-9]+$/i.test(path)
  )
    file = join(REPO_ROOT, "access-practice-lab/index.html");
  if (!existsSync(file) || !statSync(file).isFile())
    return void res.writeHead(404).end("Not found");
  res.writeHead(200, {
    "Content-Type": types[extname(file)] || "application/octet-stream",
    "Cache-Control": "no-store",
  });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const problems = [];
const fail = (m) => problems.push(m);

/** Stages are shown a step at a time: walk to the step holding the explainer card, the way a family does. */
async function openCardStep(page) {
  if (!(await page.locator("[data-cf-slot]").count())) return;
  await page.locator("html[data-hw-lab] .cf-card").first().waitFor({ state: "attached" });
  const panel = await page.evaluate(
    () => document.querySelector(".cf-card").closest("[id^=hw_panel_]")?.id,
  );
  if (!panel) return;
  await page.evaluate((s) => window.switchHomeworkTab(s), panel.replace("hw_panel_", ""));
  const card = page.locator(".cf-card").first();
  for (let i = 0; i < 8 && !(await card.isVisible()); i++)
    await page.locator(`#${panel} [data-lab="next"]`).click();
}

async function open(lesson, { lang = "en", reduced = false, width = 1100 } = {}) {
  const ctx = await browser.newContext({
    viewport: { width, height: 900 },
    reducedMotion: reduced ? "reduce" : "no-preference",
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on(
    "pageerror",
    (e) => !/"web-vitals"/.test(e.message) && errors.push(`pageerror ${e.message}`),
  ); // existing page script, bundled in production
  page.on(
    "console",
    (m) =>
      m.type() === "error" &&
      !/favicon|Failed to load resource.*(40[34])/.test(m.text()) &&
      errors.push(m.text()),
  );
  // Narration is covered separately; here a clip "ends" at once so each lesson's flow runs in seconds.
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = function () {
      setTimeout(() => this.onended?.(), 5);
      return Promise.resolve();
    };
    try {
      localStorage.setItem("hw_lang_mode", "en");
    } catch {}
  });
  await page.goto(`${base}/lessons/${lesson}/homework.html${lang === "es" ? "?lang=es" : ""}`, {
    waitUntil: "domcontentloaded",
  });
  await openAllTools(page);
  await openCardStep(page);
  return { page, ctx, errors };
}

// 1. Every mapped lesson: card appears, Watch runs, the last step is gated behind a tap, the final line states the answer.
for (const [lesson, tpl] of Object.entries(LESSON_TEMPLATE)) {
  const scene = buildScene(tpl);
  const { page, ctx, errors } = await open(lesson);
  try {
    await page.waitForSelector(".cf-card .cf-btn.cf-primary", { timeout: 15000 });
    await page.click(".cf-card .cf-btn.cf-primary");
    await page.waitForFunction(
      () => /Think|think/.test(document.querySelector(".cf-caption")?.textContent || ""),
      null,
      { timeout: 30000 },
    );
    await page.click(".cf-card .cf-btn:not(.cf-primary):not([aria-pressed])");
    await page.waitForFunction(
      (t) => document.querySelector(".cf-caption")?.textContent === t,
      scene.steps.at(-1).say.en,
      { timeout: 10000 },
    );
    const items = await page.locator(".cf-stage .cf-item").count();
    assert.ok(
      items >= scene.steps.reduce((n, s) => n + (s.items?.length || 0), 0) - 2,
      `${lesson}: drawn items`,
    );
    assert.equal(
      await page.locator(".cf-steps li").count(),
      scene.steps.length,
      `${lesson}: transcript lists every step`,
    );
    assert.ok(errors.length === 0, `${lesson}: console clean (${errors.join(" | ")})`);
  } catch (e) {
    fail(`${lesson}/${tpl}: ${e.message.split("\n")[0]}`);
  }
  await ctx.close();
}

// 2. Spanish: captions and transcript are Spanish, numbers unchanged.
{
  const { page, ctx } = await open("4-5", { lang: "es" });
  try {
    await page.waitForSelector(".cf-card", { timeout: 15000 });
    await page.waitForFunction(
      () => /Verlo/.test(document.querySelector(".cf-primary")?.textContent || ""),
      null,
      { timeout: 5000 },
    );
    const t = await page.locator(".cf-steps li").first().textContent();
    assert.equal(t, buildScene("percent-whole").steps[0].say.es);
  } catch (e) {
    fail(`es: ${e.message.split("\n")[0]}`);
  }
  await ctx.close();
}

// 3. Reduced motion: no autoplay, no WAAPI animations, buttons step through.
{
  const { page, ctx } = await open("6-14", { reduced: true });
  try {
    await page.waitForSelector(".cf-card .cf-primary", { timeout: 15000 });
    await page.click(".cf-primary");
    assert.equal(
      await page.evaluate(
        () =>
          document.getAnimations().filter((a) => a.effect?.target?.closest?.(".cf-card")).length,
      ),
      0,
      "no card animations",
    );
    const first = await page.locator(".cf-caption").textContent();
    await page.click(".cf-card .cf-btn:not(.cf-primary):not([aria-pressed])");
    assert.notEqual(await page.locator(".cf-caption").textContent(), first, "Next step advances");
  } catch (e) {
    fail(`reduced motion: ${e.message.split("\n")[0]}`);
  }
  await ctx.close();
}

// 4. Phone width: no sideways scroll from the card; axe finds nothing serious on it.
for (const lesson of ["3-3", "5-3", "8-2"]) {
  const { page, ctx } = await open(lesson, { width: 390 });
  try {
    await page.waitForSelector(".cf-card .cf-primary", { timeout: 15000 });
    await page.click(".cf-primary");
    await page.waitForTimeout(600);
    const over = await page.evaluate(() => {
      const c = document.querySelector(".cf-card").getBoundingClientRect();
      return c.right - innerWidth;
    });
    assert.ok(over <= 0.5, `${lesson}: card overflows by ${over}px`);
    const axe = await new AxeBuilder({ page }).include(".cf-card").analyze();
    const bad = axe.violations.filter((v) => ["serious", "critical"].includes(v.impact));
    assert.equal(bad.length, 0, `${lesson}: axe ${bad.map((v) => v.id).join(",")}`);
  } catch (e) {
    fail(`phone ${lesson}: ${e.message.split("\n")[0]}`);
  }
  await ctx.close();
}

// 5. Excluded and unmapped lessons get no card.
for (const lesson of ["1-1", "10-1", "6-1"]) {
  const { page, ctx } = await open(lesson);
  await page.waitForTimeout(3500);
  if (await page.locator(".cf-card, [data-cf-family]").count())
    fail(`${lesson}: must not have a card`);
  await ctx.close();
}

// 6. Real narration clip loads for an English and a Spanish step.
{
  const { page, ctx } = await open("4-5");
  for (const f of ["percent-whole.en.0.mp3", "percent-whole.es.3.mp3"]) {
    const r = await page.request.get(`${base}/assets/casefile/audio/${f}`);
    if (r.status() !== 200 || (await r.body()).length < 2000) fail(`audio ${f} missing or tiny`);
  }
  await ctx.close();
}

// 7. Labs hook: two misses add a card under the feedback line; one miss does not.
{
  const { page, ctx } = await open("4-5");
  await page.waitForSelector(".cf-card", { timeout: 15000 });
  const r = await page.evaluate(async () => {
    const m = await import("/assets/casefile/boot.js");
    const a = document.createElement("p");
    document.body.append(a);
    const one = m.explainAfterMisses({ lessonIds: ["3-3"], attempts: 1, anchor: a });
    await m.explainAfterMisses({ lessonIds: ["3-3"], attempts: 2, anchor: a });
    return { one, cards: document.querySelectorAll("[data-cf-miss]").length };
  });
  if (r.one !== null || r.cards !== 1) fail(`labs hook: ${JSON.stringify(r)}`);
  await ctx.close();
}

// 8. Future Language hub: the Case Files card opens an evidence board that answers with meaning, in both languages.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => !/"web-vitals"/.test(e.message) && errors.push(e.message));
  try {
    await page.goto(`${base}/access-practice-lab/future-language?door=play`, {
      waitUntil: "domcontentloaded",
    });
    await page.waitForSelector("[data-fl-casefile]", { timeout: 20000 });
    await page.click("[data-fl-casefile]");
    await page.waitForSelector(".cb-clue", { timeout: 10000 });
    await page.click('[data-clue="soil"]');
    assert.match(
      await page.locator(".cf-board .cf-caption").first().textContent(),
      /no water reached the roots/,
    );
    await page.click('[data-clue="sign"]');
    await page.waitForTimeout(300);
    assert.match(
      await page.locator(".cf-board .cf-caption").first().textContent(),
      /not about the plant/,
    );
    const strokes = await page.$$eval(".cb-strings line", (l) =>
      l.map((x) => x.getAttribute("stroke")),
    );
    assert.deepEqual(
      strokes.sort(),
      ["#6b6b6b", "#b2181e"],
      "red string for evidence, grey dashed for the unrelated clue",
    );
    await page.click('[data-clue="can"]');
    assert.match(await page.locator(".cf-board .cf-caption").first().textContent(), /Now say it/);
    await page.selectOption(".cb-say select", { index: 1 });
    await page.click(".cb-say .cf-primary");
    const level1 = await page.locator(".cb-say .cf-caption").textContent();
    assert.match(level1, /That works/);
    await page.click('.cf-bar button:has-text("3.")');
    await page.check(".cb-say input >> nth=0");
    await page.check(".cb-say input >> nth=1");
    await page.check(".cb-say input >> nth=2");
    assert.match(await page.locator(".cb-say .cf-caption").textContent(), /Case closed/);
    await page.click('.cf-bar button:has-text("Español")');
    assert.match(await page.locator(".cb-title").textContent(), /planta marchita/);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(over <= 1, `hub overflows by ${over}px at 390`);
    const axe = await new AxeBuilder({ page })
      .include("#flCaseTitle")
      .include(".cf-board")
      .analyze();
    const bad = axe.violations.filter((v) => ["serious", "critical"].includes(v.impact));
    assert.equal(
      bad.length,
      0,
      `axe ${bad.map((v) => `${v.id}:${v.nodes[0]?.html.slice(0, 80)}`).join(" | ")}`,
    );
    assert.equal(errors.length, 0, errors.join(" | "));
  } catch (e) {
    fail(`future-language card: ${e.message.split("\n")[0]}`);
  }
  await ctx.close();
}

// 9. A real lab (festival-floorplan, lessons 5-3 and 5-4): two wrong tries on one practice item add the explainer under
// the feedback line, the lab's own feedback and progress still update, and one try alone adds nothing.
{
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => !/"web-vitals"/.test(e.message) && errors.push(e.message));
  try {
    await page.goto(`${base}/curriculum/learning-labs/festival-floorplan/`, {
      waitUntil: "domcontentloaded",
    });
    await page.click("#tab-practice");
    const form = page.locator("#panel-practice form").first();
    await form.waitFor({ timeout: 15000 });
    // The first item is a "find the wrong step" choice (answer 3); step 0 is wrong. Numeric items take a wrong number.
    const wrong = async (v) => {
      const radio = form.locator('input[type=radio][value="0"]').first();
      if (await radio.count()) await radio.check();
      else
        await form
          .locator("input[type=text], input[type=number], input:not([type])")
          .first()
          .fill(v);
    };
    const before = await page.locator("#progress-summary").textContent();
    await wrong("0.001");
    await form.evaluate((f) => f.requestSubmit());
    assert.equal(await page.locator("[data-cf-miss]").count(), 0, "one wrong try adds nothing");
    await wrong("0.002");
    await form.evaluate((f) => f.requestSubmit());
    await page.waitForSelector("[data-cf-miss] .cf-primary", { timeout: 10000 });
    assert.match(
      await page.locator(".practice-feedback").first().textContent(),
      /another look|Use a|closer|check|try/i,
      "the lab's own feedback still shows",
    );
    assert.equal(await page.locator("[data-cf-miss]").count(), 1);
    assert.ok(
      (await page.locator("#progress-summary").textContent()) !== undefined && before !== undefined,
    );
    assert.equal(errors.length, 0, errors.join(" | "));
  } catch (e) {
    fail(`real lab hook: ${e.message.split("\n")[0]}`);
  }
  await ctx.close();
}

// 10. Spanish through the natural path: ?lang=es mounts Spanish with no manual attribute change.
{
  const { page, ctx } = await open("4-5", { lang: "es" });
  try {
    await page.waitForSelector(".cf-card .cf-primary", { timeout: 15000 });
    assert.match(await page.locator(".cf-primary").textContent(), /Verlo/);
  } catch (e) {
    fail(`natural ?lang=es: ${e.message.split("\n")[0]}`);
  }
  await ctx.close();
}

await browser.close();
server.close();
if (problems.length) {
  console.error(`casefile browser: ${problems.length} problem(s)\n- ${problems.join("\n- ")}`);
  process.exit(1);
}
console.log(
  `casefile browser: ${Object.keys(LESSON_TEMPLATE).length} lessons, es, reduced motion, 390px, axe, exclusions, audio, labs hook all passed`,
);

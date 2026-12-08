#!/usr/bin/env node
// Math Literacy Studio, Represent & Explain (/access-practice-lab/math-literacy/explain), driven in Chromium the way a
// student drives it: hub, a task by keyboard only, a wrong model -> feedback + hint, the fix -> correct, an explanation ->
// checklist, the support fade offer, New problem, reload -> resumed, the step-by-step task under reduced motion, the
// misconception task, 390px with no sideways scroll, axe serious/critical = 0. A missing browser is a SKIP (exit 0).
import { createReadStream, existsSync, statSync } from "node:fs";
import http from "node:http";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { exitSkipped } from "./lib/skip-exit.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".webp": "image/webp",
};
function serve() {
  const locate = (p) => {
    for (const f of [join(ROOT, p), join(ROOT, p, "index.html"), join(ROOT, "public", p)])
      if (existsSync(f) && statSync(f).isFile()) return f;
    if (p.startsWith("/access-practice-lab/") && !/\.[a-z0-9]+$/i.test(p))
      return join(ROOT, "access-practice-lab/index.html");
    return null;
  };
  const server = http.createServer((req, res) => {
    const file = locate(decodeURIComponent(new URL(req.url, "http://x").pathname));
    if (!file) {
      res.writeHead(404);
      return res.end();
    }
    res.writeHead(200, {
      "content-type": TYPES[extname(file)] || "application/octet-stream",
      "cache-control": "no-store",
    });
    createReadStream(file).pipe(res);
  });
  return new Promise((r) =>
    server.listen(0, "127.0.0.1", () =>
      r({ server, base: `http://127.0.0.1:${server.address().port}` }),
    ),
  );
}

const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok: Boolean(ok), detail });
  console.log(`${ok ? "  ok  " : "  FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
};
let AxeBuilder = null;
async function axeScan(page, include, label) {
  AxeBuilder ||= (await import("@axe-core/playwright")).default;
  const r = await new AxeBuilder({ page })
    .include(include)
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  check(
    `axe (${label}): no serious/critical violations`,
    bad.length === 0,
    bad.map((v) => `${v.id}: ${v.nodes[0]?.target}`).join("; "),
  );
}
const press = async (page, sel, n = 1) => {
  for (let i = 0; i < n; i++) {
    await page.locator(sel).focus();
    await page.keyboard.press("Enter");
  }
};
const noSideScroll = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

async function main() {
  let chromium;
  try {
    ({ chromium } = await import("playwright"));
  } catch {
    exitSkipped("playwright not installed", "npm ci");
  }
  let browser;
  try {
    browser = await chromium.launch(
      process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
    );
  } catch (err) {
    exitSkipped(
      `no browser: ${err.message.split("\n")[0]}`,
      "npx playwright install chromium, or set PW_CHROMIUM_PATH",
    );
  }
  const { server, base } = await serve();
  const ML = `${base}/access-practice-lab/math-literacy`;
  const errors = [];
  const notFound = [];
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => !/web-vitals/.test(e.message) && errors.push(e.message));
    // web-vitals is resolved at build time (vite); the source tree served here cannot resolve it. Not this feature's error.
    page.on(
      "console",
      (m) =>
        m.type() === "error" &&
        !/web-vitals|Failed to load resource/.test(m.text()) &&
        errors.push(m.text()),
    );
    page.on("response", (r) => r.status() === 404 && notFound.push(r.url().replace(base, "")));

    // 1. Studio landing links to the hub; the hub lists the tasks.
    await page.goto(ML);
    await page.waitForSelector(".ml-explain-link a", { timeout: 20000 });
    const landHref = await page.locator(".ml-explain-link a").getAttribute("href");
    check(
      "studio landing links to Represent & Explain",
      /\/math-literacy\/explain(\?|$)/.test(landHref || ""),
      landHref,
    );
    await page.goto(`${ML}/explain`);
    await page.waitForSelector(".mle-hub .mle-card", { timeout: 20000 });
    check("hub lists 5 tasks", (await page.locator(".mle-card").count()) === 5);
    await axeScan(page, ".ml-page", "hub");

    // 2. Ratio task by keyboard only (instance 1: 2 juice : 3 water, make 6 juice).
    await page.goto(`${ML}/explain/ratio-tape`);
    await page.waitForSelector("[data-mle-root]", { timeout: 20000 });
    check(
      "task opens with a drawing and a text description",
      (await page.locator(".mle-svg svg").count()) === 1 &&
        (await page.locator("[data-mle-desc]").innerText()).includes("Ratio 2 to 3"),
    );
    check(
      "language section waits for a checked model",
      (await page.locator("[data-mle-text]").count()) === 0,
    );
    await press(page, '[data-mle-focus="a+"]', 4);
    const vals = async () => page.locator(".mle-val").allInnerTexts();
    check(
      "keyboard changes the model (juice 6, water 3)",
      JSON.stringify(await vals()) === '["6","3"]',
      JSON.stringify(await vals()),
    );
    check(
      "description follows the model",
      (await page.locator("[data-mle-desc]").innerText()).includes("not equivalent"),
    );
    check(
      "focus stays on the pressed control",
      await page.evaluate(() => document.activeElement?.dataset.mleFocus === "a+"),
    );
    await press(page, "[data-mle-check]");
    await page.waitForSelector(".ak-feedback.is-notyet");
    const fbText = await page.locator("[data-mle-feedback]").innerText();
    check(
      "wrong model -> Not yet with a reason",
      /not equivalent/i.test(fbText),
      fbText.split("\n")[1],
    );
    check("a miss does not show the answer (9)", !/\b9\b/.test(fbText));
    await press(page, "[data-ak-hint-next]");
    check(
      "hint ladder opens one rung",
      (await page.locator(".ak-hint:not([hidden])").count()) === 1,
    );
    await press(page, '[data-mle-focus="b+"]', 6);
    await press(page, "[data-mle-check]");
    await page.waitForSelector(".ak-feedback.is-right");
    check("fixed model -> Correct", true);
    await page.waitForSelector("[data-mle-text]");
    check(
      "level 1-2 shows word cards with pictures and a starter sentence",
      (await page.locator(".mle-cards .mle-pic").count()) >= 4 &&
        (await page.locator(".mle-kernel").count()) === 1,
    );
    await page.locator('[data-mle-insert="ratio"]').first().focus();
    await page.keyboard.press("Enter");
    check(
      "word card inserts into the writing box",
      (await page.locator("[data-mle-text]").inputValue()).includes("ratio"),
    );
    await page.locator("[data-mle-text]").fill("");
    await page.locator("[data-mle-text]").focus();
    await page.keyboard.type("I used more juice.");
    await press(page, "[data-mle-langcheck]");
    check(
      "thin writing -> checklist with open items, no score",
      (await page.locator(".mle-checklist li.is-open").count()) === 4 &&
        !/score|%|points/i.test(await page.locator("[data-mle-checklist]").innerText()),
    );
    await page.locator("[data-mle-text]").fill("");
    await page.locator("[data-mle-text]").focus();
    await page.keyboard.type(
      "6 cups of juice and 9 cups of water is an equivalent ratio because both parts grew 3 times.",
    );
    await press(page, "[data-mle-langcheck]");
    check(
      "full explanation -> all 4 checklist items met",
      (await page.locator(".mle-checklist li.is-met").count()) === 4,
    );
    await axeScan(page, ".ml-page", "ratio task, solved, writing");

    // 3. Reload: model, feedback and draft are resumed.
    await page.reload();
    await page.waitForSelector("[data-mle-text]", { timeout: 20000 });
    check("reload resumes model state", JSON.stringify(await vals()) === '["6","9"]');
    check(
      "reload resumes the draft",
      (await page.locator("[data-mle-text]").inputValue()).startsWith("6 cups of juice"),
    );

    // 4. New problem -> a fresh instance; a second good explanation -> the lighter-support offer.
    await press(page, "[data-mle-new]");
    check(
      "New problem -> Problem 2 of 6, model reset",
      (await page.locator(".mle-rep h2").innerText()).includes("2 of 6") &&
        JSON.stringify(await vals()) === '["3","2"]',
    );
    check(
      "New problem moves focus to the problem heading",
      await page.evaluate(() => document.activeElement?.dataset.mleFocus === "problem"),
    );
    await press(page, '[data-mle-focus="a+"]', 6); // 9 red
    await press(page, '[data-mle-focus="b+"]', 4); // 6 blue
    await press(page, "[data-mle-check]");
    await page.waitForSelector("[data-mle-text]");
    await page.locator("[data-mle-text]").focus();
    await page.keyboard.type(
      "9 cans of red paint to 6 cans of blue paint is equivalent because I multiplied by 3.",
    );
    await press(page, "[data-mle-langcheck]");
    check(
      "two good explanations -> offer of lighter support",
      (await page.locator(".mle-offer").count()) === 1,
    );
    await press(page, '[data-mle-focus="offer"]');
    check(
      "accepting the offer switches to some support (word list, no picture cards)",
      (await page.locator('[data-mle-level="3-4"][aria-pressed="true"]').count()) === 1 &&
        (await page.locator(".mle-cards").count()) === 0 &&
        (await page.locator(".mle-words").count()) >= 1,
    );
    await page.reload();
    await page.waitForSelector("[data-mle-root]", { timeout: 20000 });
    check(
      "reload resumes problem 2 and the support choice",
      (await page.locator(".mle-rep h2").innerText()).includes("2 of 6") &&
        (await page.locator('[data-mle-level="3-4"][aria-pressed="true"]').count()) === 1,
    );

    // 5. Spanish help toggle shows glosses, English frames stay English.
    await page.locator("[data-mle-es]").check();
    check(
      "Spanish help shows glosses with lang=es and the draft note",
      (await page.locator('.mle-gloss[lang="es"]').count()) >= 4 &&
        (await page.locator(".mle-note").count()) === 1,
    );
    await page.close();
    await ctx.close();

    // 6. Step-by-step task under reduced motion, keyboard only.
    const rctx = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      reducedMotion: "reduce",
    });
    const rp = await rctx.newPage();
    rp.on("pageerror", (e) => !/web-vitals/.test(e.message) && errors.push(e.message));
    await rp.goto(`${ML}/explain/unit-rate-steps`);
    await rp.waitForSelector("[data-mle-root]", { timeout: 20000 });
    check(
      "step 2 is disabled until step 1 is chosen",
      await rp.locator('[data-mle-op="1:mul-m"]').isDisabled(),
    );
    await press(rp, '[data-mle-op="0:mul-n"]');
    await press(rp, '[data-mle-op="1:mul-m"]');
    await press(rp, "[data-mle-check]");
    await rp.waitForSelector(".ak-feedback.is-notyet");
    check(
      "wrong first step -> Not yet naming step 1",
      /step 1/i.test(await rp.locator("[data-mle-feedback]").innerText()),
    );
    await press(rp, '[data-mle-op="0:div-n"]');
    const marker = await rp.evaluate(() => {
      const g = document.querySelector(".mle-marker");
      return {
        transform: g?.style.transform || "",
        dur: g ? getComputedStyle(g).transitionDuration : "none",
      };
    });
    check(
      "reduced motion: the marker does not move",
      marker.transform === "" && Number.parseFloat(marker.dur) < 0.01,
      JSON.stringify(marker),
    );
    check(
      "steps are written out as text",
      (await rp.locator("[data-mle-desc]").innerText()).includes(
        "Step 1, ÷ 4: 1 notebook costs $3",
      ),
    );
    await press(rp, '[data-mle-op="1:mul-m"]');
    await press(rp, "[data-mle-check]");
    await rp.waitForSelector(".ak-feedback.is-right");
    check(
      "divide then multiply -> Correct",
      (await rp.locator("[data-mle-desc]").innerText()).includes("7 notebooks cost $21"),
    );
    await axeScan(rp, ".ml-page", "unit-rate steps, reduced motion");

    // 7. Misconception task: mark the wrong step, choose the fix.
    await rp.goto(`${ML}/explain/find-the-mistake`);
    await rp.waitForSelector("[data-mle-root]", { timeout: 20000 });
    await press(rp, '[data-mle-pick="0"]');
    await press(rp, "[data-mle-check]");
    check(
      "marking a correct step -> Not yet",
      (await rp.locator(".ak-feedback.is-notyet").count()) === 1,
    );
    await press(rp, '[data-mle-pick="1"]');
    await press(rp, '[data-mle-fix="7"]');
    await press(rp, "[data-mle-check]");
    check(
      "the student's wrong value is not accepted as the fix",
      (await rp.locator(".ak-feedback.is-notyet").count()) === 1,
    );
    await press(rp, '[data-mle-fix="9"]');
    await press(rp, "[data-mle-check]");
    check(
      "right step + right fix -> Correct",
      (await rp.locator(".ak-feedback.is-right").count()) === 1,
    );
    await axeScan(rp, ".ml-page", "find the mistake");
    await rctx.close();

    // 8. Phone width: no sideways scroll on the hub and two tasks.
    const pctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pp = await pctx.newPage();
    for (const path of ["explain", "explain/two-strategies", "explain/compare-bars"]) {
      await pp.goto(`${ML}/${path}`);
      await pp.waitForSelector(".mle-head", { timeout: 20000 });
      check(`390px: no horizontal scroll on /${path}`, await noSideScroll(pp));
    }
    const small = await pp.evaluate(() =>
      [...document.querySelectorAll(".mle-task button")]
        .filter((b) => b.offsetParent)
        .filter((b) => b.getBoundingClientRect().height < 43.5)
        .map((b) => b.textContent.trim().slice(0, 20)),
    );
    check("390px: every task button is at least 44px tall", small.length === 0, small.join(", "));
    await pctx.close();
  } finally {
    server.close();
    await browser.close();
  }
  const mine = notFound.filter((u) => /explain|mls-/.test(u));
  check("no 404 for this feature's files", mine.length === 0, mine.join(", "));
  if (notFound.length)
    console.log(
      `  note: other 404s on the served source tree (not this feature): ${[...new Set(notFound)].slice(0, 4).join(", ")}`,
    );
  check("no page or console errors", errors.length === 0, errors.slice(0, 3).join(" | "));
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  process.exit(failed.length ? 1 : 0);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});

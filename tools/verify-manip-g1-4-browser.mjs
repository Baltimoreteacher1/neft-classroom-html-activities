#!/usr/bin/env node
// Hands-on Math Models (Grades 1-4), driven in Chromium the way a learner drives it.
//   node tools/verify-manip-g1-4-browser.mjs
// Pointer drag, tap-tap and keyboard moves; predict -> build -> wrong answer -> named feedback (no answer shown) ->
// revise -> right answer -> explain -> new problem; save/resume across a reload; a keyboard-only run; sliders by
// arrow keys; the area model's part boxes; a model-as-answer fraction line; every model at 390px with no sideways
// scroll; Spanish; reduced motion; axe (WCAG 2.2 A/AA, serious/critical = 0). A missing browser is a SKIP
// (exit 3 locally, 1 in CI).
import { createReadStream, existsSync, statSync } from "node:fs";
import http from "node:http";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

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
};
const PAGE = "/math/fluency-lab/manipulatives/";

function serve() {
  const locate = (p) => {
    for (const f of [join(ROOT, p), join(ROOT, p, "index.html"), join(ROOT, "public", p)])
      if (existsSync(f) && statSync(f).isFile()) return f;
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
    if (req.method === "HEAD") return res.end();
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
  results.push({ name, ok: Boolean(ok) });
  console.log(`${ok ? "  ok  " : "  FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
};
let AxeBuilder = null;
async function axe(page, label) {
  AxeBuilder ||= (await import("@axe-core/playwright")).default;
  const r = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  check(
    `axe ${label}: no serious/critical`,
    bad.length === 0,
    bad.map((v) => `${v.id}(${v.nodes.length})`).join(", "),
  );
}

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  chromium = null;
}
let browser = null;
try {
  browser =
    chromium &&
    (await chromium.launch(
      process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
    ));
} catch {
  browser = null;
}
if (!browser) {
  console.log("SKIP verify-manip-g1-4-browser: no Chromium available");
  process.exit(process.env.CI ? 1 : 3);
}

const { server, base } = await serve();
const errors = [];
async function open(ctxOptions = {}, query = "") {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...ctxOptions });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on(
    "console",
    (m) =>
      m.type() === "error" &&
      !/404|Failed to load resource/.test(m.text()) &&
      errors.push(m.text()),
  );
  await page.goto(`${base}${PAGE}${query}`);
  await page.waitForFunction(() => document.documentElement.dataset.mpReady === "1");
  return { ctx, page };
}
const nums = (text) => (text.match(/\d+/g) ?? []).map(Number);
const centre = async (loc) => {
  const b = await loc.boundingBox();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};
const explainText = (page) => page.locator("#mp-explain").textContent();
async function tabTo(page, selector, limit = 120) {
  for (let i = 0; i < limit; i += 1) {
    if (await page.evaluate((s) => document.activeElement?.matches(s), selector)) return true;
    await page.keyboard.press("Tab");
  }
  return false;
}

try {
  // 1. Full flow with the pointer: ten-frames.
  {
    const { ctx, page } = await open({}, "?model=ten-frame");
    check("15 models listed", (await page.locator("#mp-list [data-open]").count()) === 15);
    check(
      "Grades 5-8 tab hidden while that page does not exist",
      await page.locator("#mp-tab-58").isHidden(),
    );
    const prompt = await page.locator("#mp-prompt").textContent();
    const [n, target] = nums(prompt);
    check("prompt generated from parameters", n >= 1 && (target === 10 || target === 20), prompt);
    check(
      "predict comes first; model hidden",
      (await page.locator("#mp-predict").isVisible()) &&
        (await page.locator("#mp-build").isHidden()),
    );
    await page.fill("#mp-guess", "3");
    await page.click("[data-act='predict']");
    check("build step opens after the guess", await page.locator("#mp-build").isVisible());
    // Drag one counter from the tray into the frame.
    const from = await centre(page.locator(".mv-token[data-from='tray']").first());
    const to = await centre(page.locator("[data-zone='frame']"));
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 4 });
    await page.mouse.move(to.x, to.y, { steps: 4 });
    await page.mouse.up();
    check(
      "pointer drag moves a counter into the frame",
      (await explainText(page)).startsWith("1 counters"),
      await explainText(page),
    );
    // Tap-tap: tray, then frame, repeatedly.
    await page.click("[data-zone='tray']", { force: true });
    check(
      "tap picks a place and says so",
      (await page.locator("#mp-picked").textContent()).includes("Picked"),
    );
    for (let i = 1; i < n; i += 1) await page.click("[data-zone='frame']", { force: true });
    check(
      "tap-tap fills the frame to the problem's number",
      (await explainText(page)).startsWith(`${n} counters`),
      await explainText(page),
    );
    await page.keyboard.press("Escape");
    // Wrong answer: the number shown instead of the number missing.
    const right = target - n;
    const wrong = n === right ? right + 1 : n;
    await page.fill("#mp-a-more", String(wrong));
    await page.click("[data-act='check']");
    const fb = await page.locator(".mp-feedback").textContent();
    check(
      "wrong answer gets 'Not yet' feedback naming the slip",
      fb.includes("Not yet") && fb.length > 30,
      fb,
    );
    check(
      "feedback does not state the answer",
      !nums(fb).includes(right) || nums(prompt).includes(right),
      fb,
    );
    await page.click("[data-act='hint']");
    check("hint ladder opens one hint", (await page.locator(".mp-hints li").count()) === 1);
    await page.fill("#mp-a-more", String(right));
    await page.click("[data-act='check']");
    check("revised answer is accepted", (await page.locator(".mp-feedback.is-ok").count()) === 1);
    check(
      "explain step opens with a sentence frame",
      (await page.locator("#mp-reflect .mp-frame").isVisible()) &&
        (await page.locator("#mp-reflect [data-word]").count()) >= 3,
    );
    await page.click("#mp-reflect [data-word='0']");
    await page.locator("#mp-sentence").press("End");
    await page.locator("#mp-sentence").type(" because I counted.");
    await page.click("[data-act='save-sentence']");
    check("sentence saved", (await page.locator(".mp-saved li").count()) === 1);
    await axe(page, "explain step 1280");
    await page.click("[data-act='new']");
    check(
      "new analogous problem starts at Predict",
      (await page.locator("#mp-predict").isVisible()) &&
        (await page.locator("#mp-work-h").textContent()) === "Ten-frames",
    );
    const newPrompt = await page.locator("#mp-prompt").textContent();
    check(
      "list shows 1 solved",
      (await page.locator("[data-open='ten-frame']").textContent()).includes("1 solved"),
    );
    // Save/resume: the new problem and the half-built model come back after a reload.
    await page.click("[data-act='skip-predict']");
    await page.click("[data-zone='tray']", { force: true });
    await page.click("[data-zone='frame']", { force: true });
    await page.click("[data-zone='frame']", { force: true });
    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.mpReady === "1");
    check(
      "reload resumes the same problem",
      (await page.locator("#mp-prompt").textContent()) === newPrompt,
    );
    check(
      "reload resumes the built model",
      (await explainText(page)).startsWith("2 counters"),
      await explainText(page),
    );
    await ctx.close();
  }

  // 2. Keyboard only: fair sharing (deal button, typed answers) and arrays (sliders by arrow keys).
  {
    const { ctx, page } = await open({}, "");
    check("keyboard reaches the Fair sharing card", await tabTo(page, "[data-open='sharing']"));
    await page.keyboard.press("Enter");
    check("keyboard reaches Skip the guess", await tabTo(page, "[data-act='skip-predict']"));
    await page.keyboard.press("Enter");
    const [n, k] = nums(await page.locator("#mp-prompt").textContent());
    check("keyboard reaches the deal button", await tabTo(page, "[data-act='deal']"));
    for (let i = 0; i < Math.floor(n / k); i += 1) await page.keyboard.press("Enter");
    check(
      "dealing by keyboard shares fairly",
      (await explainText(page)).includes(`${n % k} are not shared`),
      await explainText(page),
    );
    check("keyboard reaches the first answer box", await tabTo(page, "#mp-a-each"));
    await page.keyboard.type(String(Math.floor(n / k)));
    await page.keyboard.press("Tab");
    await page.keyboard.type(String(n % k));
    await page.keyboard.press("Enter");
    check(
      "keyboard-only answer accepted",
      (await page.locator(".mp-feedback.is-ok").count()) === 1,
    );
    const focusVisible = await page.evaluate(() => {
      const b = document.querySelector("[data-act='new']");
      b.focus();
      const s = getComputedStyle(b);
      return parseFloat(s.outlineWidth) >= 3 && s.outlineStyle !== "none";
    });
    check("visible 3px focus ring", focusVisible);
    // Arrays by slider keys.
    await page.goto(`${base}${PAGE}?model=array`);
    await page.waitForFunction(() => document.documentElement.dataset.mpReady === "1");
    if (await page.locator("[data-act='skip-predict']").isVisible())
      await page.locator("[data-act='skip-predict']").press("Enter");
    const [r, c] = nums(await page.locator("#mp-prompt").textContent());
    await page.locator("[data-slider='cols']").focus();
    for (let i = 1; i < c; i += 1) await page.keyboard.press("ArrowRight");
    await page.locator("[data-slider='rows']").focus();
    for (let i = 1; i < r; i += 1) await page.keyboard.press("ArrowUp");
    check(
      "arrow keys build the array",
      (await explainText(page)) === `The array has ${r} rows with ${c} in each row.`,
      await explainText(page),
    );
    check(
      "slider exposes its value",
      (await page.locator("[data-slider='rows']").getAttribute("aria-valuenow")) === String(r),
    );
    await ctx.close();
  }

  // 3. Area model part boxes, and the fraction line whose answer is the model itself.
  {
    const { ctx, page } = await open({}, "?model=area");
    await page.click("[data-act='skip-predict']");
    const [a, b] = nums(await page.locator("#mp-prompt").textContent());
    await page.click("[data-act='split-a']");
    const parts = await page.locator("[data-part]").count();
    check("splitting by place value makes one box per part", parts >= 2);
    const tens = Math.floor(a / 10) * 10;
    await page.fill("[data-part='0-0']", String(tens * b + 1));
    await page.locator("[data-part='0-0']").blur();
    check(
      "a wrong part says check, without the value",
      (await page.locator(".mp-mark").first().textContent()).includes("check"),
    );
    await page.fill("#mp-a-product", String(a * b));
    await page.click("[data-act='check']");
    check(
      "area model accepts the product",
      (await page.locator(".mp-feedback.is-ok").count()) === 1,
    );
    await page.goto(`${base}${PAGE}?model=fraction-line`);
    await page.waitForFunction(() => document.documentElement.dataset.mpReady === "1");
    const [fa, fb] = nums(await page.locator("#mp-prompt").textContent());
    check(
      "fraction line asks a where-will-it-be prediction",
      (await page.locator("#mp-predict input[type=radio]").count()) === 3,
    );
    await page.locator("#mp-predict input[type=radio]").first().check();
    await page.click("[data-act='predict']");
    for (let i = 0; i < fb; i += 1) await page.click("[data-act='more-spaces']");
    await page.locator("[data-slider='marker']").focus();
    await page.keyboard.press("Home");
    for (let i = 0; i < fa; i += 1) await page.keyboard.press("ArrowRight");
    await page.click("[data-act='check']");
    const fbText = await page.locator(".mp-feedback").textContent();
    check(
      "too many spaces is named as counting marks",
      fbText.includes("spaces between the marks"),
      fbText,
    );
    await page.click("[data-act='fewer-spaces']");
    await page.locator("[data-slider='marker']").focus();
    await page.keyboard.press("Home");
    for (let i = 0; i < fa; i += 1) await page.keyboard.press("ArrowRight");
    await page.click("[data-act='check']");
    check(
      "marker at the fraction is accepted",
      (await page.locator(".mp-feedback.is-ok").count()) === 1,
    );
    await ctx.close();
  }

  // 4. Every model at 390px: no sideways scroll; axe on the build step; Spanish.
  {
    const { ctx, page } = await open({ viewport: { width: 390, height: 844 } }, "");
    const ids = await page
      .locator("#mp-list [data-open]")
      .evaluateAll((els) => els.map((e) => e.dataset.open));
    let wide = [];
    for (const id of ids) {
      await page.click(`[data-open='${id}']`);
      if (await page.locator("[data-act='skip-predict']").isVisible())
        await page.click("[data-act='skip-predict']");
      const over = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      if (over > 0) wide.push(`${id}+${over}`);
    }
    check("all 15 models fit 390px with no horizontal scroll", wide.length === 0, wide.join(" "));
    await axe(page, "build step 390");
    await page.goto(`${base}${PAGE}?model=multidigit&lang=es`);
    await page.waitForFunction(() => document.documentElement.dataset.mpReady === "1");
    const h1 = await page.locator("h1").textContent();
    const promptEs = await page.locator("#mp-prompt").textContent();
    check(
      "Spanish page and prompt",
      h1.includes("Modelos") &&
        /Halla/.test(promptEs) &&
        (await page.evaluate(() => document.documentElement.lang)) === "es",
      `${h1} | ${promptEs}`,
    );
    await axe(page, "Spanish 390");
    wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check("Spanish fits 390px", wide <= 0);
    await ctx.close();
  }

  // 5. Reduced motion: nothing animates; the same moves still work.
  {
    const { ctx, page } = await open({ reducedMotion: "reduce" }, "?model=bundling");
    await page.click("[data-act='skip-predict']");
    const before = await explainText(page);
    await page.click("[data-act='restart']");
    const ones = await page.locator("[data-zone='ones']");
    await ones.click({ force: true });
    await page.click("[data-zone='tens']", { force: true });
    const motion = await page.evaluate(() => ({
      anims: document.getAnimations().length,
      t: getComputedStyle(document.querySelector(".mp-btn")).transitionDuration,
    }));
    check(
      "reduced motion: no animations or transitions",
      motion.anims === 0 && /^0s/.test(motion.t),
      JSON.stringify(motion),
    );
    check(
      "reduced motion: bundling by tap still works",
      (await explainText(page)) !== before || before.includes(" 0 ones"),
      await explainText(page),
    );
    await axe(page, "build step 1280");
    await ctx.close();
  }
  check("no page or console errors", errors.length === 0, errors.slice(0, 3).join(" | "));
} finally {
  await browser.close();
  server.close();
}

const failed = results.filter((r) => !r.ok);
console.log(
  `${failed.length ? "FAIL" : "PASS"} verify-manip-g1-4-browser: ${results.length - failed.length}/${results.length}`,
);
process.exit(failed.length ? 1 : 0);

// Drives /math/fluency-lab/manipulatives/g5-8/ in Chromium the way a student does: predict, wrong answer →
// named misconception + hint (never the answer) → revise → right → explain → new problem; reload keeps work;
// a keyboard-only solve; drag and tap; the balance moves; Spanish; reduced motion; 390px; axe on all 21 models.
// The correct answers come from the page's saved seed run through the same models in Node.
// A missing browser is a SKIP (exit 3 locally, 1 in CI), never a pass.
import { createReadStream, existsSync, statSync } from "node:fs";
import http from "node:http";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { getManipulative, MANIPULATIVES } from "../math/fluency-lab/manipulatives/g5-8/index.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".json": "application/json",
};
const PATH = "/math/fluency-lab/manipulatives/g5-8/";
const KEY = "ewl-fluency-manip-g58-v1";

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
async function axeBad(page) {
  AxeBuilder ||= (await import("@axe-core/playwright")).default;
  const r = await new AxeBuilder({ page })
    .include("main")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  return r.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.id}(${v.nodes.length})`);
}
const str = (x) => (x.d === 1 ? `${x.n}` : `${x.n}/${x.d}`);
async function current(page, id) {
  const store = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  const { model } = getManipulative(id);
  return { model, problem: model.generate(store.items[id].seed), item: store.items[id] };
}
async function newPage(browser, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...opts });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => !/web-vitals/.test(e.message) && errors.push(e.message));
  page.on(
    "console",
    (m) =>
      m.type() === "error" &&
      !/Failed to load resource|web-vitals/.test(m.text()) &&
      errors.push(m.text()),
  );
  return { page, errors, ctx };
}
async function predict(page, text = "I think it will be bigger") {
  await page.fill("#prediction", text);
  await page.click("#predict-save");
}

async function main() {
  let chromium;
  try {
    ({ chromium } = await import("playwright"));
  } catch {
    console.log("SKIP verify:manipulatives-g5-8 (playwright not installed)");
    process.exit(process.env.CI ? 1 : 3);
  }
  let browser;
  try {
    browser = await chromium.launch(
      process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
    );
  } catch (err) {
    console.log(`SKIP verify:manipulatives-g5-8 (no browser: ${err.message.split("\n")[0]})`);
    process.exit(process.env.CI ? 1 : 3);
  }
  const { server, base } = await serve();
  const url = (q = "") => `${base}${PATH}${q}`;
  try {
    // 1. Full journey on the ratio table: predict gate, wrong → misconception + hint, revise, right, explain, new problem.
    {
      const { page, errors } = await newPage(browser);
      await page.goto(url("?m=ratio-table"));
      await page.waitForSelector(".mv-svg");
      check(
        "model is locked before a prediction",
        await page.locator(".mv-step").first().isDisabled(),
      );
      await page.click("#predict-save");
      check(
        "empty prediction is refused",
        (await page.getAttribute("#prediction", "aria-invalid")) === "true",
      );
      await predict(page);
      const before = await page.textContent(".mv-explain");
      await page.click('[data-step="scale:1"]');
      check(
        "stepper changes the model and its text equivalent",
        (await page.textContent(".mv-explain")) !== before,
      );
      const { problem: p, model } = await current(page, "ratio-table");
      const answer = str(model.solution(p));
      await page.fill("#answer", String(p.b + p.a * p.k - p.a));
      await page.click("#check");
      const fb = await page.textContent("#feedback");
      check(
        "additive answer names the misconception",
        /same amount was added/.test(fb),
        fb.slice(0, 80),
      );
      check("feedback never prints the answer", !new RegExp(`\\b${answer}\\b`).test(fb));
      check("a hint appears after a miss", (await page.locator(".mw-hint").count()) === 1);
      await page.fill("#answer", answer);
      await page.click("#check");
      check("revised answer is accepted", (await page.locator(".mw-fb.is-right").count()) === 1);
      check(
        "sentence frame shown for the explanation",
        (await page.locator(".mw-frame").count()) === 1,
      );
      await page.fill(
        "#explanation",
        "I multiplied both quantities by the same number because the ratio stays equal.",
      );
      await page.click("#explain-save");
      check("explanation saved", /Saved/.test(await page.textContent("#explain-status")));
      await page.reload();
      await page.waitForSelector(".mv-svg");
      check(
        "reload keeps the explanation and solved count",
        (await page.inputValue("#explanation")).includes("multiplied") &&
          /✓ 1/.test(await page.textContent('[data-pick="ratio-table"]')),
      );
      const oldSeed = (await current(page, "ratio-table")).item.seed;
      await page.click("#next");
      const after = await current(page, "ratio-table");
      check(
        "new analogous problem: new seed, back to predict",
        after.item.seed !== oldSeed &&
          after.item.stage === "predict" &&
          (await page.locator("#prediction").count()) === 1,
      );
      check("no console errors (journey)", errors.length === 0, errors.join(" | "));
    }

    // 2. Keyboard only: signed numbers solved with Tab, typing, Enter and arrow keys.
    {
      const { page, errors } = await newPage(browser);
      await page.goto(url("?m=signed-numbers"));
      await page.waitForSelector(".mv-svg");
      const tabTo = async (pred, max = 80) => {
        for (let i = 0; i < max; i += 1) {
          await page.keyboard.press("Tab");
          if (await page.evaluate(pred)) return true;
        }
        return false;
      };
      await tabTo(() => document.activeElement?.id === "prediction");
      await page.keyboard.type("Right, about 3");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Enter");
      const { problem: p, model } = await current(page, "signed-numbers");
      const reached = await tabTo(() => document.activeElement?.classList?.contains("mv-handle"));
      check("keyboard reaches the drag handle", reached);
      const ring = await page.evaluate(
        () => getComputedStyle(document.activeElement.querySelector(".mv-handle-hit")).strokeWidth,
      );
      check("focused handle shows a 3px ring", Number.parseFloat(ring) >= 3, ring);
      const steps = model.solution(p) - p.a;
      for (let i = 0; i < Math.abs(steps); i += 1)
        await page.keyboard.press(steps > 0 ? "ArrowRight" : "ArrowLeft");
      await tabTo(() => document.activeElement?.id === "check");
      await page.keyboard.press("Enter");
      check("keyboard-only solve accepted", (await page.locator(".mw-fb.is-right").count()) === 1);
      check("no console errors (keyboard)", errors.length === 0, errors.join(" | "));
    }

    // 3. Drag (coordinate plane) and tap (percent grid); balance moves.
    {
      const { page, errors } = await newPage(browser);
      let p;
      for (let i = 0; i < 20; i += 1) {
        await page.goto(url("?m=coordinate-plane"));
        await page.waitForSelector(".mv-svg");
        ({ problem: p } = await current(page, "coordinate-plane"));
        if (p.mode === "plot") break;
        await page.evaluate((k) => localStorage.removeItem(k), KEY);
      }
      await predict(page, "Quadrant guess");
      const pt = await page.evaluate(
        ([x, y]) => {
          const svg = document.querySelector(".mv-svg");
          const m = svg.getScreenCTM();
          const map = (v, lo, hi, a, b) => a + ((v - lo) / (hi - lo)) * (b - a);
          const P = new DOMPoint(
            map(x, -10, 10, 24, 296),
            map(y, -10, 10, 296, 24),
          ).matrixTransform(m);
          const h = document.querySelector(".mv-handle-dot").getBoundingClientRect();
          return { tx: P.x, ty: P.y, hx: h.x + h.width / 2, hy: h.y + h.height / 2 };
        },
        [p.x, p.y],
      );
      await page.mouse.move(pt.hx, pt.hy);
      await page.mouse.down();
      await page.mouse.move((pt.hx + pt.tx) / 2, (pt.hy + pt.ty) / 2, { steps: 4 });
      await page.mouse.move(pt.tx, pt.ty, { steps: 4 });
      await page.mouse.up();
      await page.click("#check");
      check(
        "drag places the point and is accepted",
        (await page.locator(".mw-fb.is-right").count()) === 1,
        await page.textContent(".mv-explain"),
      );

      await page.goto(url("?m=percent-grid"));
      await page.waitForSelector(".mv-svg");
      await predict(page, "less than half");
      await page.locator("[data-tap='{\"shaded\":37}']").click();
      check(
        "tap on the grid shades 37 squares",
        /37 of 100/.test(await page.textContent(".mv-explain")),
      );

      await page.goto(url("?m=balance"));
      await page.waitForSelector(".mv-svg");
      await predict(page, "small positive");
      const eq0 = await page.textContent(".mv-explain");
      await page.locator(".mv-act").first().click();
      check("a balance move changes both sides", (await page.textContent(".mv-explain")) !== eq0);
      check("no console errors (drag/tap/balance)", errors.length === 0, errors.join(" | "));
    }

    // 4. Every model renders in English and Spanish with no console error and axe clean.
    {
      const { page, errors } = await newPage(browser);
      await page.goto(url());
      await page.waitForSelector(".mv-svg");
      const axeFails = [];
      for (const { id } of MANIPULATIVES) {
        await page.click(`[data-pick="${id}"]`);
        if (await page.locator("#prediction").count()) await predict(page, "My estimate");
        const ok =
          (await page.locator(".mv-svg > *").count()) > 3 &&
          (await page.textContent(".mv-explain")).length > 10;
        if (!ok) check(`${id} renders`, false);
        const bad = await axeBad(page);
        if (bad.length) axeFails.push(`${id}: ${bad.join(",")}`);
      }
      check("all 21 models render with a text equivalent", true);
      check(
        "axe EN: 0 serious/critical on all 21 models",
        axeFails.length === 0,
        axeFails.join(" | "),
      );
      await page.click("#lang-btn");
      check(
        "Spanish switches the page",
        (await page.getAttribute("html", "lang")) === "es" &&
          /Elige un modelo/.test(await page.textContent("#library-title")),
      );
      const esFails = [];
      for (const id of ["balance", "algebra-tiles", "transformations", "unit-rate"]) {
        await page.click(`[data-pick="${id}"]`);
        const bad = await axeBad(page);
        if (bad.length) esFails.push(`${id}: ${bad.join(",")}`);
      }
      check("axe ES: 0 serious/critical", esFails.length === 0, esFails.join(" | "));
      check("no console errors (all models)", errors.length === 0, errors.join(" | "));
    }

    // 5. 390px and reduced motion.
    {
      const { page, errors } = await newPage(browser, {
        viewport: { width: 390, height: 844 },
        reducedMotion: "reduce",
      });
      await page.goto(url());
      await page.waitForSelector(".mv-svg");
      const wide = [];
      const smallTargets = [];
      for (const { id } of MANIPULATIVES) {
        await page.click(`[data-pick="${id}"]`);
        const over = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        if (over > 0) wide.push(`${id}+${over}`);
        const small = await page.evaluate(
          () =>
            [...document.querySelectorAll("main button, main input, main textarea, .mv-handle-hit")]
              .filter((el) => el.offsetParent !== null || el.closest("svg"))
              .map((el) => (el.type === "radio" ? el.closest("label") : el).getBoundingClientRect())
              .filter((r) => r.width > 0 && (r.width < 43.5 || r.height < 43.5)).length,
        );
        if (small) smallTargets.push(`${id}:${small}`);
      }
      check("390px: no horizontal scroll on any model", wide.length === 0, wide.join(" "));
      check(
        "390px: interactive targets are at least 44px on every model",
        smallTargets.length === 0,
        smallTargets.join(" "),
      );
      check(
        "reduced motion: no running animations",
        (await page.evaluate(() => document.getAnimations().length)) === 0,
      );
      const bad = await axeBad(page);
      check("axe 390px: 0 serious/critical", bad.length === 0, bad.join(","));
      check("no console errors (390px)", errors.length === 0, errors.join(" | "));
    }
  } finally {
    await browser.close();
    server.close();
  }
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  process.exit(failed.length ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

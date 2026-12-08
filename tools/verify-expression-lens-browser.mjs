// verify:expression-lens-browser — the Expression Lens (assets/studio/expression-lens.mjs) driven in Chromium on the
// real studio pages: arrows from the outside number to each inner term, "Show next step", the partial-distribution
// and unlike-terms misses on lesson 6-8's "Simplify 4(y + 3) + 2y.", the combined form only after the right answer
// (and still there after a reload), a generated item on 6-6, no lens on a non-expressions studio, keyboard, reduced
// motion, 390px overflow and axe. A missing browser is a SKIP (exit 3 locally, 1 in CI).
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
  ".webp": "image/webp",
  ".wasm": "application/wasm",
};
const LENS3 = '[data-xl-tab="3"]';
const results = [];
const check = (name, ok, detail = "") => {
  results.push(ok);
  console.log(`${ok ? "  ok  " : "  FAIL"} ${name}${detail && !ok ? ` — ${detail}` : ""}`);
};

function serve() {
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    const file = [join(ROOT, p), join(ROOT, p, "index.html"), join(ROOT, "public", p)].find(
      (f) => existsSync(f) && statSync(f).isFile(),
    );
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

const state = (page, sel = LENS3) =>
  page.evaluate((s) => {
    const l = document.querySelector(s);
    if (!l) return null;
    return {
      hidden: l.hidden,
      expr: l.querySelector(".xl-expr")?.textContent,
      status: l.dataset.status || "",
      steps: [...l.querySelectorAll(".xl-step-math")].map((e) => e.textContent.trim()),
      arrows: l.querySelectorAll(".xl-arrow").length,
      missed: l.querySelectorAll(".xl-arrow-missed").length,
      marked: l.querySelectorAll(".xl-mark").length,
      next: !l.querySelector(".xl-next").hidden,
      say: l.querySelector(".xl-say .t-en")?.textContent || "",
    };
  }, sel);

async function openTab(page, tab) {
  await page.locator(`#tab-${tab}`).click();
  await page.locator(`#stage-${tab} .item-q`).waitFor({ timeout: 15000 });
  await page.waitForTimeout(400);
}

async function answer(page, text) {
  await page.evaluate((t) => {
    const pick = [...document.querySelectorAll("#stage-3 .choice-btn")].find((b) => {
      const c = b.cloneNode(true);
      for (const e of c.querySelectorAll(".es-text")) e.remove();
      return c.textContent.trim() === t;
    });
    pick?.click();
  }, text);
  await page.waitForTimeout(500);
}

async function main() {
  let chromium;
  try {
    ({ chromium } = await import("playwright"));
  } catch {
    console.log("SKIP verify:expression-lens-browser (no playwright)");
    process.exit(process.env.CI ? 1 : 3);
  }
  let browser;
  try {
    browser = await chromium.launch(
      process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
    );
  } catch (e) {
    console.log(
      `SKIP verify:expression-lens-browser (no browser: ${String(e.message).split("\n")[0]})`,
    );
    process.exit(process.env.CI ? 1 : 3);
  }
  const { server, base } = await serve();
  const errors = [];
  try {
    // 1. Lesson 6-8, stage 3: arrows, steps, both misses, solve.
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const page = await ctx.newPage();
      // "web-vitals" is a bare import Vite resolves at build time; serving the source tree cannot load it
      page.on("pageerror", (e) => {
        if (!/module specifier "web-vitals"/.test(String(e))) errors.push(String(e));
      });
      await page.goto(`${base}/math/practice-studio/6-8/`);
      await page.locator("#stage-1 .item-q").waitFor({ timeout: 15000 });
      const s1 = await state(page, '[data-xl-tab="1"]');
      check(
        "6-8 stage 1 ('Which two terms are like terms?') shows no lens",
        s1?.hidden === true,
        JSON.stringify(s1),
      );
      await openTab(page, 3);
      const a = await state(page);
      check(
        "the stem's own expression with an arrow to each inner term, no steps yet",
        a?.expr === "4(y + 3) + 2y" && a.arrows === 2 && a.steps.length === 0 && a.next,
        JSON.stringify(a),
      );
      await page.locator(`${LENS3} .xl-next`).focus();
      await page.keyboard.press("Enter");
      await page.waitForTimeout(300);
      const b = await state(page);
      const focusInSteps = await page.evaluate(() =>
        Boolean(document.activeElement?.closest(".xl-steps")),
      );
      check(
        "keyboard: Enter on 'Show next step' opens the distribute step and moves focus to it",
        b?.steps[0] === "= 4 × y + 4 × 3 + 2y" && focusInSteps,
        JSON.stringify(b),
      );
      await page.locator(`${LENS3} .xl-next`).click();
      const c = await state(page);
      check(
        "the second step multiplies; the combined answer stays hidden before the solve",
        c?.steps.length === 2 &&
          c.steps[1] === "= 4y + 12 + 2y" &&
          !c.next &&
          !/6y \+ 12/.test(c.steps.join(" ") + c.say),
        JSON.stringify(c),
      );
      await page.reload();
      await openTab(page, 3);
      await answer(page, "6y + 3");
      const d = await state(page);
      check(
        "'6y + 3' (only the first term multiplied): the missed arrow turns red and the distribute step is marked",
        d?.status === "miss_partial" && d.missed === 1 && d.marked === 1 && d.steps.length >= 1,
        JSON.stringify(d),
      );
      await answer(page, "18y");
      const e = await state(page);
      check(
        "'18y' (unlike terms merged): the coloured multiply step opens and is marked",
        e?.status === "miss_unlike" && e.steps.includes("= 4y + 12 + 2y") && e.marked === 1,
        JSON.stringify(e),
      );
      await answer(page, "6y + 12");
      const f = await state(page);
      check(
        "the studio's right answer shows every step and the combined form",
        f?.status === "solved" && f.steps.at(-1) === "= 6y + 12" && /6y \+ 12/.test(f.say),
        JSON.stringify(f),
      );
      const { default: AxeBuilder } = await import("@axe-core/playwright");
      const ax = await new AxeBuilder({ page })
        .include(LENS3)
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      const bad = ax.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      check(
        "axe: no serious/critical violations in the lens",
        bad.length === 0,
        bad.map((v) => v.id).join(","),
      );
      await ctx.close();
    }
    // 2. A first-try solve survives a reload.
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const page = await ctx.newPage();
      await page.goto(`${base}/math/practice-studio/6-8/`);
      await page.locator("#stage-1 .item-q").waitFor({ timeout: 15000 });
      await openTab(page, 3);
      await answer(page, "6y + 12");
      await page.reload();
      await page.locator("#stage-3 .item-q").waitFor({ timeout: 15000 });
      await openTab(page, 3);
      const g = await state(page);
      check(
        "a solved item keeps its steps after a reload",
        g?.status === "solved" && g.steps.at(-1) === "= 6y + 12",
        JSON.stringify(g),
      );
      await ctx.close();
    }
    // 3. Generated items on 6-6 get a lens; a ratios studio never loads it.
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const page = await ctx.newPage();
      await page.goto(`${base}/math/practice-studio/6-6/`);
      await page.locator("#stage-1 .item-q").waitFor({ timeout: 15000 });
      let shown = 0;
      for (const t of [1, 2, 3, 4, 5]) {
        await openTab(page, t);
        const s = await state(page, `[data-xl-tab="${t}"]`);
        const stem = await page.locator(`#stage-${t} .item-q`).first().textContent();
        if (s && !s.hidden) {
          shown++;
          check(
            `6-6 stage ${t}: the lens rewrites an expression the stem prints (${s.expr})`,
            stem.includes(s.expr),
            stem,
          );
        }
      }
      check("6-6 shows at least one lens", shown > 0);
      await page.goto(`${base}/math/practice-studio/3-4/`);
      await page.locator("#stage-1 .item-q").waitFor({ timeout: 15000 });
      check(
        "a ratios studio (3-4) does not load the lens",
        (await page.locator(".xl-lens").count()) === 0,
      );
      await ctx.close();
    }
    // 4. Reduced motion and 390px.
    {
      const ctx = await browser.newContext({
        viewport: { width: 390, height: 844 },
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      await page.goto(`${base}/math/practice-studio/6-8/`);
      await page.locator("#stage-1 .item-q").waitFor({ timeout: 15000 });
      await openTab(page, 3);
      await page.locator(`${LENS3} .xl-next`).click();
      const h = await state(page);
      const anim = await page.evaluate(
        (s) =>
          [...document.querySelectorAll(`${s} .xl-arrow`)].some(
            (p) => getComputedStyle(p).animationName !== "none",
          ),
        LENS3,
      );
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      check(
        "390px + reduced motion: lens shown, arrows drawn without animation, no horizontal overflow",
        h?.hidden === false && h.arrows === 2 && !anim && !overflow,
        JSON.stringify({ ...h, anim, overflow }),
      );
      await ctx.close();
    }
    check("no page errors", errors.length === 0, errors.join(" | "));
  } finally {
    await browser.close();
    server.close();
  }
  const failed = results.filter((r) => !r).length;
  console.log(
    `${failed ? "FAIL" : "PASS"} verify:expression-lens-browser ${results.length - failed}/${results.length}`,
  );
  process.exit(failed ? 1 : 0);
}

main();

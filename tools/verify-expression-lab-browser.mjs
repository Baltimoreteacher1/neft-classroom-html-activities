#!/usr/bin/env node
// Drives /curriculum/expression-lab/ in Chromium the way a student and a family use it:
// a wrong answer -> named feedback + worked example (answer not shown) -> revise -> one like it;
// a keyboard-only balance solve at 390px; order of operations; an inequality graph; Spanish and
// family mode; reduced motion; every lesson and practice type at 390px with no sideways scroll and
// no console error; a reload keeps progress; axe serious/critical = 0.
// A missing browser is a SKIP (exit 3 locally, 1 in CI), never a pass.
import { createReadStream, existsSync, statSync } from "node:fs";
import http from "node:http";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LESSONS } from "../scripts/expression-lab/lessons.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
};

function serve() {
  const locate = (p) => {
    for (const f of [join(ROOT, p), join(ROOT, p, "index.html")])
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
async function axeScan(page, label) {
  AxeBuilder ||= (await import("@axe-core/playwright")).default;
  const r = await new AxeBuilder({ page })
    .include("#xl-main")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  check(
    `axe (${label}): no serious/critical`,
    bad.length === 0,
    bad.map((v) => `${v.id}: ${v.nodes[0]?.target}`).join("; "),
  );
}
const noOverflow = (page) =>
  page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
  );

async function main() {
  let chromium;
  try {
    ({ chromium } = await import("playwright"));
  } catch {
    console.log("SKIP verify:expression-lab-browser (playwright not installed)");
    process.exit(process.env.CI ? 1 : 3);
  }
  let browser;
  try {
    browser = await chromium.launch(
      process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
    );
  } catch (err) {
    console.log(`SKIP verify:expression-lab-browser (no browser: ${err.message.split("\n")[0]})`);
    process.exit(process.env.CI ? 1 : 3);
  }
  const { server, base } = await serve();
  const url = (q) => `${base}/curriculum/expression-lab/?${q}`;
  const errors = [];
  const newPage = async (opts = {}) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...opts });
    const page = await ctx.newPage();
    // web-vitals is resolved by the Vite build (assets/nt-web-vitals.js); a source-tree server cannot.
    const real = (t) => !t.includes('"web-vitals"');
    page.on(
      "console",
      (m) => m.type() === "error" && real(m.text()) && errors.push(`${page.url()}: ${m.text()}`),
    );
    page.on("pageerror", (e) => real(e.message) && errors.push(`${page.url()}: ${e.message}`));
    const external = [];
    page.on(
      "request",
      (r) => !r.url().startsWith(base) && !r.url().startsWith("data:") && external.push(r.url()),
    );
    page.external = external;
    return page;
  };
  try {
    // 1. Evaluate (6-5 lesson example 12t + 50, t = 3): wrong -> feedback -> revise -> one like it.
    {
      const page = await newPage();
      await page.goto(url("lesson=6-5&mode=evaluate"));
      await page.waitForSelector(".xl-expr");
      check(
        "6-5 opens on the lesson's own example",
        (await page.textContent("#xl-work")).includes("12t + 50"),
      );
      await page.click("#xl-check");
      check(
        "checking before substituting asks to substitute (no miss)",
        (await page.textContent("#xl-feedback")).includes("Substitute"),
      );
      await page.click("text=Substitute t = 3");
      check(
        "substitution writes the numeric line",
        (await page.textContent(".xl-written")).includes("12 × 3 + 50"),
      );
      await page.fill(".xl-input", "186");
      await page.click("#xl-check");
      const fb = await page.textContent("#xl-feedback");
      check(
        "wrong answer names the misconception",
        fb.includes("What we noticed") && fb.includes("Added before multiplying"),
        fb.slice(0, 160),
      );
      check("feedback does not reveal the answer (86)", !/\b86\b/.test(fb));
      check("worked example is offered", await page.isVisible("#xl-model summary"));
      await page.click("#xl-model summary");
      const model = await page.textContent("#xl-model-steps");
      check(
        "worked example uses different numbers",
        !model.includes("12t") && !/= 86\b/.test(model),
        model.slice(0, 120),
      );
      await axeScan(page, "evaluate after a miss");
      await page.fill(".xl-input", "86");
      await page.click("#xl-check");
      check(
        "revised answer is accepted",
        (await page.textContent("#xl-feedback")).includes("Correct"),
      );
      await page.click("#xl-next");
      check(
        "after a miss comes 'Try one like it'",
        (await page.textContent("#xl-stage")).includes("Try one like it"),
      );
      await page.reload();
      await page.waitForSelector(".xl-expr");
      check(
        "reload keeps the stage and progress",
        (await page.textContent("#xl-stage")).includes("Try one like it") &&
          (await page.textContent("#xl-progress")).includes("1"),
      );
      check("no request leaves the origin", page.external.length === 0, page.external.join(", "));
    }

    // 2. Keyboard-only balance solve at 390px (8-2: n + 23 = 58).
    {
      const page = await newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
      await page.goto(url("lesson=8-2"));
      await page.waitForSelector(".xl-balance");
      const key = async (sel) => {
        await page.locator(sel).first().focus();
        await page.keyboard.press("Enter");
      };
      check(
        "8-2 opens on n + 23 = 58",
        (await page.textContent(".xl-expr")).includes("n + 23 = 58"),
      );
      await key('.xl-move .xl-chip[data-value="+"]');
      await page.locator(".xl-move .xl-input").focus();
      await page.keyboard.type("23");
      await key(".xl-move .xl-btn");
      const fb1 = await page.textContent("#xl-feedback");
      check(
        "adding 23 is flagged as not undoing the operation",
        fb1.includes("operation"),
        fb1.slice(0, 120),
      );
      await key('.xl-move .xl-chip[data-value="−"]');
      await key(".xl-move .xl-btn");
      check(
        "the move is written on both sides",
        (await page.textContent(".xl-written")).includes("n + 23 − 23 = 58 − 23"),
      );
      await page.keyboard.type("n");
      await page.keyboard.press("Tab");
      await page.keyboard.type("58");
      await page.keyboard.press("Enter");
      const fb2 = await page.textContent("#xl-feedback");
      check(
        "an unchanged side is caught",
        fb2.includes("Not yet") || fb2.includes("noticed"),
        fb2.slice(0, 120),
      );
      check(
        "the balance shows the tilt in words",
        (await page.textContent(".xl-balance figcaption")).length > 10,
      );
      const right = page.locator(".xl-step .xl-input").nth(1);
      await right.focus();
      await page.keyboard.press("ControlOrMeta+a");
      await page.keyboard.type("35");
      await page.keyboard.press("Enter");
      check(
        "keyboard-only solve reaches n = 35 with a check",
        (await page.textContent(".xl-history")).includes("n = 35") &&
          (await page.textContent("#xl-feedback")).includes("Correct"),
      );
      check("390px: no sideways scroll", await noOverflow(page));
      const small = await page.$$eval("button, input, select, summary", (els) =>
        els
          .filter(
            (e) =>
              e.offsetParent &&
              (e.getBoundingClientRect().height < 44 || e.getBoundingClientRect().width < 44),
          )
          .map((e) => e.textContent || e.id),
      );
      check("390px: every control is at least 44px", small.length === 0, small.join(" | "));
      const ring = await page.evaluate(() => {
        document.querySelector("#xl-check").focus();
        return getComputedStyle(document.activeElement).outlineWidth;
      });
      check("visible 3px focus ring", ring === "3px", ring);
      await axeScan(page, "balance 390px");
    }

    // 3. Order of operations (6-4 example 2 × 15 + 4 × 20 + 8 × 2).
    {
      const page = await newPage();
      await page.goto(url("lesson=6-4&mode=order"));
      await page.waitForSelector(".xl-op");
      const ops = page.locator(".xl-op");
      await ops.nth(1).click(); // the first "+"
      const fb = await page.textContent("#xl-feedback");
      check(
        "choosing + before × is named",
        fb.includes("Added before multiplying") || fb.includes("cannot go yet"),
        fb.slice(0, 140),
      );
      await ops.nth(0).click();
      await page.click('.xl-step .xl-chip[data-value="multdiv"]');
      await page.fill(".xl-step .xl-input", "30");
      await page.click("#xl-check");
      check(
        "a correct step transforms the expression",
        (await page.textContent(".xl-history")).includes("= 30 + 4 × 20 + 8 × 2"),
      );
      await axeScan(page, "order of operations");
    }

    // 4. Inequality graph (8-5: t ≥ 2), wrong then right.
    {
      const page = await newPage();
      await page.goto(url("lesson=8-5"));
      await page.waitForSelector(".xl-line");
      await page.click("#xl-check");
      check("a wrong graph is named", (await page.textContent("#xl-feedback")).includes("noticed"));
      for (let i = 0; i < 3; i++) await page.click('[aria-label="Move boundary right"]');
      await page.click('.xl-chip[data-value="closed"]');
      await page.click("#xl-check");
      check(
        "closed circle at 2 shading right is correct",
        (await page.textContent("#xl-feedback")).includes("Correct"),
      );
      check(
        "graph has a text equivalent",
        (await page.textContent(".xl-line figcaption")).includes("closed circle at 2"),
      );
    }

    // 5. Spanish + family mode + reduced motion.
    {
      const page = await newPage({
        reducedMotion: "reduce",
        viewport: { width: 390, height: 844 },
      });
      await page.goto(url("lesson=6-5&lang=es&family=1&mode=evaluate"));
      await page.waitForSelector(".xl-expr");
      check(
        "?lang=es opens in Spanish",
        (await page.getAttribute("html", "lang")) === "es" &&
          (await page.textContent("h1")).includes("Laboratorio"),
      );
      check(
        "family mode shows 'Por qué funciona' for grown-ups",
        (await page.isVisible("#xl-why")) &&
          (await page.textContent("#xl-why-text")).includes("pónganlo"),
      );
      check(
        "optional practice is marked",
        (await page.textContent(".xl-optional")).includes("opcional"),
      );
      await page.click(".xl-work .xl-btn");
      const anim = await page.$eval(".xl-var", (el) => getComputedStyle(el).animationName);
      check("reduced motion: substitution does not animate", anim === "none", anim);
      await axeScan(page, "Spanish family 390px");
      await page.click("#xl-lang");
      check(
        "language toggle returns to English",
        (await page.textContent("h1")).includes("Expression"),
      );
    }

    // 6. Every lesson and practice type at 390px: renders, no overflow.
    {
      const page = await newPage({ viewport: { width: 390, height: 844 } });
      let count = 0;
      const bad = [];
      for (const [id, lesson] of Object.entries(LESSONS)) {
        for (const m of lesson.modes) {
          await page.goto(url(`lesson=${id}&mode=${m.kind ? `${m.mode}-${m.kind}` : m.mode}`));
          await page.waitForSelector("#xl-work > div");
          count++;
          if (!(await noOverflow(page))) bad.push(`${id} ${m.mode}`);
          await page.click("#xl-hint");
          if ((await page.locator("#xl-hints li").count()) !== 1) bad.push(`${id} ${m.mode} hint`);
        }
      }
      check(
        `all ${count} lesson practice types render at 390px without sideways scroll`,
        bad.length === 0,
        bad.join(", "),
      );
    }
    check("no console errors", errors.length === 0, errors.slice(0, 3).join(" | "));
  } finally {
    await browser.close();
    server.close();
  }
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\nexpression-lab browser: ${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
}

main();

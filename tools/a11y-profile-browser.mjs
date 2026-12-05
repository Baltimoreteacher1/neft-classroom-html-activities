#!/usr/bin/env node
// The access profile in a real browser, over ~16 representative Language Page routes at 390 and 1280 px.
//   node tools/a11y-profile-browser.mjs [--only <substring>]      (PW_CHROMIUM_PATH picks a system Chromium)
// For each route: the saved profile is on <html> before first paint; a legacy Display key migrates on first load;
// the panel opens, traps focus, changes a setting live, saves it and returns focus; settings reach the page (root
// text size scales); no horizontal overflow at the largest text size, at 200% zoom (640 px) or 400% reflow (320 px);
// axe adds no serious or critical violation that the same page does not already have with the profile off.
// The local server sends the production front-layer CSP on front pages (style-src 'self'); a CSP violation fails.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { FRONT_CSP, frontRoute, isFrontPath } from "../functions/_lib/lp-front.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const AXE = fs.readFileSync(path.join(ROOT, "node_modules/axe-core/axe.min.js"), "utf8");
const only = process.argv.includes("--only")
  ? process.argv[process.argv.indexOf("--only") + 1]
  : "";
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".txt": "text/plain",
  ".webmanifest": "application/manifest+json",
};

const ROUTES = [
  { path: "/practice/", front: true },
  { path: "/tools/", front: true },
  { path: "/content/", front: true },
  { path: "/access-guide/", front: true },
  { path: "/about/accessibility/", front: true },
  { path: "/search/", front: true },
  { path: "/practice/grades-2-3/reading/", front: true },
  { path: "/access-practice-lab/", lab: true },
  { path: "/access-practice-lab/learn-cycle", lab: true },
  { path: "/access-practice-lab/accessibility", lab: true },
  { path: "/access-teacher/" },
  { path: "/access-teacher/predictive/" },
  { path: "/access-expedition/" },
  { path: "/access-family-expedition/" },
  { path: "/access-family-tour/" },
  { path: "/bcpss-teachers/" },
  { path: "/bcpss-teachers/language-studio/" },
  { path: "/family/bcpss/" },
  { path: "/learning-studios/" },
].filter((r) => r.path.includes(only));

function fileFor(urlPath) {
  for (const base of ["", "public"]) {
    let rel = decodeURIComponent(urlPath);
    const abs = path.join(ROOT, base, rel);
    if (!abs.startsWith(ROOT)) return null;
    if (fs.existsSync(abs) && fs.statSync(abs).isFile()) return abs;
    const idx = path.join(abs, "index.html");
    if (fs.existsSync(idx)) return idx;
  }
  return null;
}
function serve() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    let file;
    let csp = false;
    const route = isFrontPath(url.pathname) ? frontRoute(url.pathname) : { kind: "asset" };
    if (route.kind === "page") {
      file = fileFor(route.asset);
      csp = true;
    } else if (url.pathname.startsWith("/access-practice-lab/") && !path.extname(url.pathname)) {
      file = path.join(ROOT, "access-practice-lab/app-shell");
    } else file = fileFor(url.pathname);
    if (!file) {
      res.writeHead(404);
      return res.end("not found");
    }
    const type = file.endsWith("app-shell")
      ? "text/html; charset=utf-8"
      : TYPES[path.extname(file)] || "application/octet-stream";
    res.writeHead(200, {
      "Content-Type": type,
      ...(csp ? { "Content-Security-Policy": FRONT_CSP } : {}),
    });
    res.end(fs.readFileSync(file));
  });
  return new Promise((r) => server.listen(0, () => r(server)));
}

const results = [];
const record = (route, vp, name, ok, detail = "") => results.push({ route, vp, name, ok, detail });

async function axeViolations(page) {
  // CDP evaluation is not subject to the page's CSP, so axe runs under the production policy.
  if (!(await page.evaluate("Boolean(window.axe)"))) await page.evaluate(AXE);
  return page.evaluate(async () => {
    const r = await window.axe.run(document, {
      runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"],
    });
    return r.violations
      .filter((v) => ["serious", "critical"].includes(v.impact))
      .flatMap((v) => v.nodes.map((n) => `${v.id}|${n.target.join(" ")}`));
  });
}
const overflow = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const load = async (page, url) => {
  await page.goto(url, { waitUntil: "load" });
  await page.waitForTimeout(500);
};

async function sweepRoute(browser, base, route) {
  const url = `${base}${route.path}`;
  for (const [vp, width, height] of [
    ["390", 390, 844],
    ["1280", 1280, 800],
  ]) {
    const ctx = await browser.newContext({ viewport: { width, height }, bypassCSP: !route.front });
    const page = await ctx.newPage();
    const errors = [];
    const csp = [];
    // The source tree has no bundler, so a bare `web-vitals` import (Vite resolves it in production) is not a page fault.
    page.on("pageerror", (e) => !/web-vitals/.test(e.message) && errors.push(e.message));
    page.on(
      "console",
      (m) =>
        m.type() === "error" &&
        /Content Security Policy/i.test(m.text()) &&
        csp.push(m.text().slice(0, 120)),
    );
    const R = (name, ok, detail) => record(route.path, vp, name, ok, detail);

    // 1. baseline axe with the profile off
    await load(page, url);
    const rootSize0 = await page.evaluate(() =>
      parseFloat(getComputedStyle(document.documentElement).fontSize),
    );
    const hasApi = await page.evaluate(() => Boolean(window.lpA11y));
    R("profile script loaded", hasApi);
    if (!hasApi) {
      await ctx.close();
      continue;
    }
    const base = new Set(await axeViolations(page));

    // 2. migration of an old front-layer key on first load, applied before first paint
    await page.evaluate(() => {
      localStorage.clear();
      localStorage.setItem("lp:display", JSON.stringify({ size: "24", theme: "dark" }));
    });
    await page.addInitScript(() => {
      new PerformanceObserver((list) => {
        if (list.getEntries().length && !window.__atPaint)
          window.__atPaint = document.documentElement.getAttribute("data-a11y-size");
      }).observe({ type: "paint", buffered: true });
    });
    await load(page, url);
    const mig = await page.evaluate(() => ({
      size: document.documentElement.getAttribute("data-a11y-size"),
      theme: document.documentElement.getAttribute("data-a11y-theme"),
      legacy: localStorage.getItem("lp:display"),
      paint: window.__atPaint,
    }));
    R(
      "old Display settings migrate and the old key is removed",
      mig.size === "130" && mig.theme === "dark" && mig.legacy === null,
      JSON.stringify(mig),
    );
    R("saved size is on <html> at first paint (no flash)", mig.paint === "130", String(mig.paint));

    // 3. panel: open, focus trap, live change, persistence, Esc, focus return, reset
    const opener = page.locator("[data-a11y-open]").first();
    const hasOpener = (await opener.count()) > 0;
    R("a header or footer control opens the panel", hasOpener);
    if (hasOpener) {
      await opener.scrollIntoViewIfNeeded().catch(() => {});
      await opener.click();
      await page.waitForSelector("dialog.a11y-dialog[open]", { timeout: 5000 }).catch(() => {});
      const open = await page.evaluate(() =>
        Boolean(document.querySelector("dialog.a11y-dialog[open]")),
      );
      R(
        "panel opens as a labelled dialog",
        open &&
          (await page.evaluate(
            () =>
              document.querySelector("dialog.a11y-dialog").getAttribute("aria-labelledby") ===
              "a11y-title",
          )),
      );
      if (open) {
        await page
          .locator('dialog.a11y-dialog input[name="size"][value="150"]')
          .check({ force: true });
        const live = await page.evaluate(() =>
          document.documentElement.getAttribute("data-a11y-size"),
        );
        R("a change applies live", live === "150", live);
        const hear = page.locator("dialog.a11y-dialog [data-a11y-hear]");
        if (await hear.count()) {
          await hear.click();
          await page
            .waitForFunction("Boolean(window.lpA11y.speak)", null, { timeout: 5000 })
            .catch(() => {});
          R(
            "read-aloud sample loads the shared speak()",
            await page.evaluate(() => typeof window.lpA11y.speak === "function"),
          );
        }
        for (let i = 0; i < 40; i++) await page.keyboard.press("Tab");
        const trapped = await page.evaluate(
          () =>
            document.activeElement === document.body ||
            Boolean(document.activeElement?.closest("dialog.a11y-dialog")),
        );
        R("Tab stays inside the dialog", trapped);
        const axePanel = (await axeViolations(page))
          .filter((v) => v.includes("a11y-"))
          .filter((v) => !base.has(v));
        R("axe: the panel itself is clean", axePanel.length === 0, axePanel.slice(0, 3).join("; "));
        await page.keyboard.press("Escape");
        await page.waitForTimeout(150);
        const closed = await page.evaluate(
          () => !document.querySelector("dialog.a11y-dialog[open]"),
        );
        const back = await page.evaluate(
          () => document.activeElement?.hasAttribute("data-a11y-open") ?? false,
        );
        R("Esc closes and returns focus to the control", closed && back);
        await load(page, url);
        const kept = await page.evaluate(() =>
          document.documentElement.getAttribute("data-a11y-size"),
        );
        R("the choice survives a reload", kept === "150", kept);
      }
    }

    // 4. settings reach the page; overflow at the largest size, 200% zoom and 400% reflow
    await page.evaluate(() =>
      window.lpA11y.set({
        size: 175,
        line: "airy",
        letter: "roomy",
        font: "friendly",
        theme: "default",
      }),
    );
    await page.waitForTimeout(300);
    const rootSize = await page.evaluate(() =>
      parseFloat(getComputedStyle(document.documentElement).fontSize),
    );
    R(
      "root text size scales with the profile (175%)",
      rootSize >= rootSize0 * 1.5,
      `${rootSize0} -> ${rootSize}`,
    );
    const o = await overflow(page);
    R("no horizontal overflow at the largest text size", o <= 1, `${o}px over`);
    // WCAG 1.4.4 and 1.4.10 are met at the browser's own zoom: 200% is 640 CSS px and 400% is 320 CSS px wide.
    await page.evaluate(() => window.lpA11y.reset());
    for (const [label, w] of [
      ["200% zoom (640px)", 640],
      ["400% reflow (320px)", 320],
    ]) {
      if (width < w) continue;
      await page.setViewportSize({ width: w, height });
      await page.waitForTimeout(200);
      const ov = await overflow(page);
      R(`no horizontal overflow at ${label}`, ov <= 1, `${ov}px over`);
    }
    await page.setViewportSize({ width, height });
    // 5. axe with the profile at a real mix of settings: only NEW violations count
    for (const mix of [
      { size: 130, theme: "dark" },
      { size: 115, theme: "contrast", font: "friendly" },
      { size: 100, theme: "paper", line: "roomy" },
    ]) {
      await page.evaluate((m) => (window.lpA11y.reset(), window.lpA11y.set(m)), mix);
      await page.waitForTimeout(300);
      const fresh = (await axeViolations(page)).filter((v) => !base.has(v));
      R(
        `axe adds nothing serious (${mix.theme}, ${mix.size}%)`,
        fresh.length === 0,
        fresh.slice(0, 3).join("; "),
      );
    }
    R("no script error", errors.length === 0, errors.slice(0, 2).join("; "));
    if (route.front)
      R("no CSP violation under style-src 'self'", csp.length === 0, csp.slice(0, 2).join("; "));
    await ctx.close();
  }
}

const server = await serve();
const base = `http://localhost:${server.address().port}`;
const browser = await chromium.launch(
  process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
);
try {
  for (const r of ROUTES) {
    try {
      await sweepRoute(browser, base, r);
    } catch (e) {
      record(
        r.path,
        "-",
        "the sweep ran to the end",
        false,
        String(e.message).split("\n")[0].slice(0, 160),
      );
    }
  }
} finally {
  await browser.close();
  server.close();
}
const failed = results.filter((r) => !r.ok);
for (const r of failed)
  console.log(`FAIL ${r.route} @${r.vp}: ${r.name}${r.detail ? ` (${r.detail})` : ""}`);
console.log(
  `${failed.length ? "FAIL" : "PASS"} a11y-profile-browser: ${results.length - failed.length}/${results.length} checks over ${ROUTES.length} routes at 390 and 1280`,
);
process.exit(failed.length || results.length < ROUTES.length * 10 ? 1 : 0);

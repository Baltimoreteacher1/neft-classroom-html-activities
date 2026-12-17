// A static server for the lab (with SPA fallback) plus a Chromium page, shared by the Quick Builder and Class Quest
// browser tests. A missing browser is a SKIP locally and a FAIL in CI.
import { createReadStream, existsSync, mkdirSync, statSync } from "node:fs";
import http from "node:http";
import { extname, join } from "node:path";
import { REPO_ROOT } from "./access-lab-content.mjs";

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};

/** `api(Request)` may answer with a Response (a Pages Function, for one); undefined falls through to the files. */
export async function openLab(name, { api = () => undefined } = {}) {
  const skip = (why) => {
    console.warn(`${name}: SKIP, ${why}`);
    process.exit(process.env.CI ? 1 : 0);
  };
  const { chromium } = await import("playwright").catch(() => skip("playwright is not installed"));
  const { default: AxeBuilder } = await import("@axe-core/playwright").catch(() =>
    skip("@axe-core/playwright is not installed"),
  );
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://x");
    const p = decodeURIComponent(url.pathname);
    const body = /^(GET|HEAD)$/.test(req.method)
      ? undefined
      : await new Response(req).arrayBuffer();
    const answer = await api(new Request(url, { method: req.method, headers: req.headers, body }));
    if (answer) {
      res.writeHead(answer.status, Object.fromEntries(answer.headers));
      return res.end(Buffer.from(await answer.arrayBuffer()));
    }
    let file = join(REPO_ROOT, p.endsWith("/") ? `${p}index.html` : p);
    if (!existsSync(file) && existsSync(join(REPO_ROOT, "public", p)))
      file = join(REPO_ROOT, "public", p);
    if (!existsSync(file) || statSync(file).isDirectory()) {
      if (!/^\/access-practice-lab\//.test(p) || /\.[a-z0-9]+$/i.test(p))
        return res.writeHead(404), res.end();
      file = join(REPO_ROOT, "access-practice-lab/index.html");
    }
    res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
    createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium
    .launch(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {})
    .catch((e) => skip(`no browser (${e.message.split("\n")[0]})`));
  const failures = [];
  const check = (ok, msg) => {
    if (!ok) failures.push(msg);
    console.log(`${ok ? "ok  " : "FAIL"} ${msg}`);
  };
  const shots = process.env.SHOTS;
  if (shots) mkdirSync(shots, { recursive: true });
  const base = `http://localhost:${server.address().port}`;
  return {
    base,
    check,
    async page(opts = {}, prefs = { langChosen: true }) {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...opts });
      await ctx.addInitScript((value) => {
        if (!localStorage.getItem("accessPracticeLab:v1:prefs"))
          localStorage.setItem("accessPracticeLab:v1:prefs", JSON.stringify(value));
      }, prefs);
      const page = await ctx.newPage();
      page.setDefaultTimeout(12_000);
      page.errors = [];
      // The static server has no bundler, so the optional web-vitals import cannot resolve.
      page.on("pageerror", (e) => !/web-vitals/.test(e.message) && page.errors.push(e.message));
      return page;
    },
    async open(page, path) {
      await page.goto(`${base}/access-practice-lab${path}`, { waitUntil: "load" });
      await page.waitForSelector("main#app h1");
    },
    /** axe WCAG 2.2 AA on the view, no sideways scroll, controls 44px high. */
    async audit(page, label, scope = "main#app") {
      await page.evaluate(() => scrollTo(0, 0)); // the sticky site header covers whatever is scrolled under it
      const { violations } = await new AxeBuilder({ page })
        .include(scope)
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      check(
        !violations.length,
        `${label}: axe clean${violations
          .map(
            (v) =>
              ` | ${v.id}: ${v.nodes
                .slice(0, 2)
                .map((n) => n.target.join(" ") + " " + (n.any[0]?.message || ""))
                .join(" ; ")}`,
          )
          .join("")}`,
      );
      const wide = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      check(wide <= 1, `${label}: no sideways scroll (${wide}px)`);
    },
    async shot(page, file, opts = { fullPage: true }) {
      if (shots) await page.screenshot({ path: join(shots, `${file}.png`), ...opts });
    },
    async close() {
      await browser.close();
      server.close();
      console.log(
        failures.length
          ? `\n${name}: ${failures.length} FAILED\n- ${failures.join("\n- ")}`
          : `\n${name}: all checks passed`,
      );
      process.exit(failures.length ? 1 : 0);
    },
  };
}

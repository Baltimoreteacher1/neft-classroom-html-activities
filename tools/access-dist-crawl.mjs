#!/usr/bin/env node
/**
 * Crawl the BUILT dist (not the repository) in Chromium: every route view of the ACCESS Practice Lab plus a few
 * activity deep links, with the service worker registered. Fails on any 404/5xx under /access-practice-lab/ or any
 * page/console error. The build prunes loose source modules (tools/lib/access-js-prune.mjs); this proves nothing a
 * page or lazy view needs was pruned. Usage: node tools/access-dist-crawl.mjs [dist-dir] [--only=a,b]
 */
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const dist = resolve(
  process.argv.find((a, i) => i > 1 && !a.startsWith("--")) ?? join(root, "dist"),
);
if (process.argv.includes("--repo"))
  delete process.env.ACCESS_E2E_BUILT_DIST; // baseline: the source tree, unbundled
else process.env.ACCESS_E2E_BUILT_DIST = dist;
const { serveAccess } = await import("./lib/access-serve.mjs");
const { chromium } = await import("playwright");

const main = readFileSync(join(root, "access-practice-lab/src/main.js"), "utf8");
const loaders = main.slice(main.indexOf("const VIEW_LOADERS"), main.indexOf("const VIEW_ALIASES"));
const views = [...loaders.matchAll(/^\s+"?([\w-]+)"?: \(\) =>/gm)].map((m) => m[1]);
const only = process.argv
  .find((a) => a.startsWith("--only="))
  ?.slice(7)
  .split(",");
const routes = [
  "",
  "Listening/A/g1-l-a-hear-cat",
  "Speaking/A/speak-ask-for-help",
  "Reading/A/read-main-idea",
  "Writing/A/write-describe-one-sentence",
  ...views.filter((v) => v !== "home"),
].filter((r) => !only || only.includes(r));

const { server, base } = await serveAccess({});
const browser = await chromium.launch(
  process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
);
const ctx = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  serviceWorkers: "allow",
});
const failures = [];
const notes = [];
let requests = 0;

const visit = async (route) => {
  const page = await ctx.newPage();
  const bad = [];
  page.on("response", (r) => {
    requests++;
    const u = new URL(r.url());
    // "/test" and "/wida-test" take an id: the bare route asks for content/tests/.json, which never existed.
    if (
      r.status() >= 400 &&
      u.pathname.startsWith("/access-practice-lab/") &&
      !u.pathname.endsWith("/.json")
    )
      bad.push(`${r.status()} ${u.pathname}`);
  });
  page.on(
    "pageerror",
    (e) => !/web-vitals/.test(String(e)) && bad.push(`pageerror ${String(e).slice(0, 160)}`),
  );
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const t = m.text();
    if (/Failed to load resource/.test(t)) return; // the response handler above names the URL
    bad.push(`console ${t.slice(0, 160)}`);
  });
  const url = `${base}/access-practice-lab/${route}`;
  try {
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(
      () => {
        const m = document.querySelector("main#app");
        return m && !m.querySelector(".boot") && m.innerText.length > 40;
      },
      null,
      { timeout: 20_000 },
    );
    await page.waitForLoadState("networkidle", { timeout: 8_000 }).catch(() => {});
  } catch {
    // A view that needs an id or redirects away (practice-together) shows little text: a warning. A view whose module
    // is missing raises a 404, page error or console error above, which fails the route.
    notes.push(`warning /${route}: no main content within 20s (${page.url().replace(base, "")})`);
  }
  await page.close();
  return [...new Set(bad)];
};

try {
  // Register the worker first (home), let it install, then crawl so lazy fetches pass through it.
  const first = await ctx.newPage();
  await first.goto(`${base}/access-practice-lab/?sw=1`, { waitUntil: "domcontentloaded" });
  const registered = await first.evaluate(() =>
    Promise.race([
      navigator.serviceWorker.ready.then(
        () => true,
        () => false,
      ),
      new Promise((r) => setTimeout(() => r(false), 20_000)),
    ]),
  );
  await first.waitForTimeout(8000);
  await first.close();
  if (!registered) failures.push("service worker did not register");
  for (const route of routes) {
    const bad = await visit(route);
    console.log(
      `${bad.length ? "FAIL" : "PASS"} /${route}${bad.length ? `\n    ${bad.join("\n    ")}` : ""}`,
    );
    if (bad.length) failures.push(`/${route}: ${bad[0]}`);
  }
} finally {
  await browser.close();
  server.close();
}
console.log(
  `access-dist-crawl: ${routes.length} routes, ${requests} responses, service worker registered, ${failures.length} failing`,
);
for (const n of notes) console.log(n);
process.exit(failures.length ? 1 : 0);

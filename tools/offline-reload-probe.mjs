#!/usr/bin/env node
// Patient offline-reload probe for the ACCESS Practice Lab worker. Works against a local built dist or a live origin.
//   ACCESS_E2E_BUILT_DIST=dist node tools/offline-reload-probe.mjs            (local: starts tools/lib/access-serve.mjs)
//   node tools/offline-reload-probe.mjs https://thelanguagepage.com           (live; read-only GETs, nothing is posted)
// Steps: goto (?sw=1), wait for the worker to control the page, poll caches until the done marker (up to 90 s),
// go offline, reload, then report h1, failed requests and uncaught page errors. Exit 1 on any failure.
import { serveAccess } from "./lib/access-serve.mjs";

const { chromium } = await import("playwright");
const PATH = "/access-practice-lab/future-language/quick?grades=6-8";
const given = process.argv[2];
const local = given ? null : await serveAccess();
const origin = given ?? local.base;
const browser = await chromium.launch();
const ctx = await browser.newContext({ serviceWorkers: "allow" });
const page = await ctx.newPage();
const errors = [];
const failed = [];
page.on("pageerror", (e) => errors.push(String(e.message || e)));
page.on("requestfailed", (r) =>
  failed.push(`${r.url().replace(origin, "")} ${r.failure()?.errorText}`),
);
const caps = async () =>
  page.evaluate(async () => {
    const out = {};
    for (const k of await caches.keys()) out[k] = (await (await caches.open(k)).keys()).length;
    out.warmDone = !!(await caches.match("/access-practice-lab/__warm-done"));
    return out;
  });
await page.goto(`${origin}${PATH}&sw=1`, { waitUntil: "load" });
await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
await page.reload({ waitUntil: "load" });
await page.waitForFunction(() => navigator.serviceWorker?.controller, null, { timeout: 30000 });
let state = {};
const t0 = Date.now();
const WAIT = Number(process.env.WARM_WAIT_S ?? 90) * 2;
for (let i = 0; i < WAIT; i++) {
  state = await caps();
  if (state.warmDone) break;
  await page.waitForTimeout(500);
}
console.log(`warm after ${Math.round((Date.now() - t0) / 1000)}s`, JSON.stringify(state));
failed.length = 0;
errors.length = 0;
await ctx.setOffline(true);
let h1 = null;
let navError = null;
try {
  await page.reload({ waitUntil: "load" });
  await page.waitForSelector("[data-lp-send]", { timeout: 15000 });
  h1 = await page.locator("h1").first().textContent({ timeout: 5000 });
} catch (e) {
  navError = String(e.message || e).split("\n")[0];
}
await page.waitForTimeout(2500);
console.log("h1:", JSON.stringify(h1), navError ? `| ${navError}` : "");
console.log("failed requests offline:", failed.length ? `\n  ${failed.join("\n  ")}` : "none");
console.log("page errors offline:", errors.length ? `\n  ${errors.join("\n  ")}` : "none");
await browser.close();
local?.server.close();
process.exit(h1 && !errors.length ? 0 : 1);

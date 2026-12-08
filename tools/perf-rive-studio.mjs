#!/usr/bin/env node
// Report (not a gate): the WIDA Data Studio with and without its Rive layer at 4x CPU throttle, plus byte sizes.
// "Before" blocks rive/studio.js and rive/rive.css, which is the page as it was.
//   node tools/perf-rive-studio.mjs [runs]
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { brotliCompressSync, gzipSync } from "node:zlib";
import { chromium } from "playwright";
import { serve } from "./rive-studio-probe.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const RUNS = Number(process.argv[2] || 5);
const { server, url } = await serve();
const browser = await chromium.launch(
  process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
);
const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];

async function run(before, tab) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  if (before) await page.route(/predictive\/rive\/(studio\.js|rive\.css)/, (r) => r.abort());
  await page.addInitScript(() => {
    globalThis.perf = { lcp: 0, long: 0 };
    new PerformanceObserver((l) => (globalThis.perf.lcp = l.getEntries().at(-1).startTime)).observe(
      { type: "largest-contentful-paint", buffered: true },
    );
    new PerformanceObserver((l) => (globalThis.perf.long += l.getEntries().length)).observe({
      type: "longtask",
      buffered: true,
    });
  });
  await page.goto(`${url}/access-teacher/predictive/?demo=1&tab=${tab}`);
  await page.waitForSelector(".pi-tabs");
  await page.waitForTimeout(5000);
  const load = await page.evaluate(() => ({
    ...globalThis.perf,
    fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime,
  }));
  // Frame time while the pointer moves over the hero and the page scrolls.
  await page.evaluate(() => {
    globalThis.deltas = [];
    let last = performance.now();
    const tick = (t) => {
      globalThis.deltas.push(t - last);
      last = t;
      if (globalThis.deltas.length < 400) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  const box = await page.locator(".pi-hero").boundingBox();
  for (let i = 0; i < 30; i++)
    await page.mouse.move(box.x + (box.width * i) / 30, box.y + box.height / 2);
  for (let i = 0; i < 10; i++) {
    await page.mouse.wheel(0, 250);
    await page.waitForTimeout(80);
  }
  const frame = await page.evaluate(() => {
    const d = [...globalThis.deltas].sort((a, b) => a - b);
    return { p50: d[Math.floor(d.length / 2)], p95: d[Math.floor(d.length * 0.95)] };
  });
  await context.close();
  return { ...load, ...frame };
}

for (const tab of ["today", "growth"]) {
  for (const before of [true, false]) {
    const rows = [];
    for (let i = 0; i < RUNS; i++) rows.push(await run(before, tab));
    const m = Object.fromEntries(
      Object.keys(rows[0]).map((k) => [k, Math.round(median(rows.map((r) => r[k] || 0)))]),
    );
    console.log(
      `${tab.padEnd(7)} ${before ? "before" : "after "} FCP ${m.fcp}ms LCP ${m.lcp}ms longtasks ${m.long} frame p50 ${m.p50}ms p95 ${m.p95}ms`,
    );
  }
}
await browser.close();
server.close();

const manifest = JSON.parse(readFileSync(join(ROOT, "assets/rive/manifest.json"), "utf8"));
const size = (p) => {
  const b = readFileSync(join(ROOT, p));
  return `${b.length} gz ${gzipSync(b, { level: 9 }).length} br ${brotliCompressSync(b).length}`;
};
console.log("runtime js  ", size("assets/vendor/rive-canvas-2.58.0/rive.js"));
console.log("runtime wasm", size("assets/vendor/rive-canvas-2.58.0/rive.wasm"));
let total = 0;
for (const [id, a] of Object.entries(manifest.assets).filter(([, a]) => a.studio)) {
  total += a.bytes;
  console.log(`${id.padEnd(22)}`, size(`assets/rive/${a.file}`));
}
console.log("studio .riv total", total, "bytes (warn 409600, fail 614400)");

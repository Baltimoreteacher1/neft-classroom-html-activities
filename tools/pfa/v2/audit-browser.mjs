#!/usr/bin/env node
// Phase 0 browser audit: screenshots, axe, weights, taps-to-first-problem. Read-only.
//   node tools/pfa/v2/audit-browser.mjs <outDir> [--phase before|after] [--quick]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const out = resolve(process.argv[2] || "docs/family-practice-v2/before");
const quick = process.argv.includes("--quick");
mkdirSync(out, { recursive: true });
const { chromium } = await import(
  pathToFileURL(join(ROOT, "node_modules/playwright/index.mjs")).href
);
const { startServer } = await import(pathToFileURL(join(ROOT, "tools/pfa/serve.mjs")).href);
const axeSrc = readFileSync(join(ROOT, "node_modules/axe-core/axe.min.js"), "utf8");
const server = await startServer(4800 + Math.floor(Math.random() * 90));
const browser = await chromium.launch(
  process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
);

const WIDTHS = quick ? [375] : [375, 768, 1280];
const LESSONS = ["3-1", "4-3", "5-7", "6-5", "7-5", "8-2", "2-8", "9-3"];
const pages = [
  ["family-hub", "/practice-hub/family/"],
  ["family-unit3", "/practice-hub/family/unit-3"],
  ["family-unit6", "/practice-hub/family/unit-6"],
  ...LESSONS.flatMap((l) => [
    [`guide-${l}`, `/lessons/${l}/family-guide`],
    [`practice-${l}`, `/lessons/${l}/practice`],
  ]),
];
const results = [];
for (const lang of ["en", "es"]) {
  for (const w of WIDTHS) {
    const ctx = await browser.newContext({
      viewport: { width: w, height: w < 500 ? 812 : 900 },
      deviceScaleFactor: 1,
    });
    await ctx.addInitScript((l) => {
      try {
        localStorage.setItem("ewl_pfa_lang", JSON.stringify(l));
      } catch {}
    }, lang);
    for (const [name, path] of pages) {
      const page = await ctx.newPage();
      const rec = { name, lang, w, path };
      try {
        const t0 = Date.now();
        await page.goto(`${server.url}${path}?lang=${lang}`, { waitUntil: "load" });
        rec.loadMs = Date.now() - t0;
        rec.overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        );
        rec.docHeight = await page.evaluate(() => document.documentElement.scrollHeight);
        await page.addScriptTag({ content: axeSrc });
        const ax = await page.evaluate(async () =>
          (
            await window.axe.run(document, {
              runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
            })
          ).violations.map((v) => ({
            id: v.id,
            impact: v.impact,
            n: v.nodes.length,
          })),
        );
        rec.axe = ax.filter((v) => v.impact === "serious" || v.impact === "critical");
        rec.axeOther = ax.length - rec.axe.length;
        // Spanish-only English leak: visible text nodes that look English while lang=es
        if (lang === "es") {
          rec.enLeak = await page.evaluate(() => {
            const EN =
              /\b(the|and|your|with|what|you|answer|show|hint|try|next|back|check|similar|problem)\b/i;
            const hits = [];
            const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
            let n;
            while ((n = w.nextNode())) {
              const el = n.parentElement;
              if (!el || /SCRIPT|STYLE/.test(el.tagName)) continue;
              const cs = getComputedStyle(el);
              if (cs.display === "none" || cs.visibility === "hidden") continue;
              const t = n.textContent.trim();
              if (t.length > 3 && EN.test(t)) hits.push(t.slice(0, 60));
            }
            return hits.slice(0, 8);
          });
        }
        await page.screenshot({ path: join(out, `${name}.${lang}.${w}.png`), fullPage: false });
      } catch (e) {
        rec.error = String(e.message).split("\n")[0];
      }
      results.push(rec);
      await page.close();
    }
    await ctx.close();
  }
}

// Taps from family hub to first problem on a phone (375px): follow the most direct visible path.
const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, hasTouch: true });
const page = await ctx.newPage();
const tap = { steps: [] };
const t0 = Date.now();
await page.goto(`${server.url}/practice-hub/family/`, { waitUntil: "load" });
tap.hubLoadMs = Date.now() - t0;
tap.hubLinks = await page.evaluate(() =>
  [...document.querySelectorAll("a")]
    .filter((a) => a.offsetParent)
    .map((a) => a.textContent.trim().slice(0, 50))
    .slice(0, 20),
);
tap.hubFirstScreenText = await page.evaluate(() =>
  document.querySelector("main")?.innerText.slice(0, 400),
);
await page.close();
await ctx.close();

// /practice-hub/ weight and render time (teacher hub)
const wctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const wp = await wctx.newPage();
const hubRes = await wp.goto(`${server.url}/practice-hub/`, { waitUntil: "load" });
const body = await hubRes.body();
const hub = {
  htmlBytes: body.length,
  htmlGzipBytes: gzipSync(body).length,
  loadMs: await wp.evaluate(() =>
    Math.round(performance.timing.loadEventEnd - performance.timing.navigationStart),
  ),
  images: await wp.evaluate(() => document.images.length),
  links: await wp.evaluate(() => document.links.length),
  domNodes: await wp.evaluate(() => document.getElementsByTagName("*").length),
};
await wctx.close();
for (const _id of ["family-hub"]) {
  const r = await (await fetch(`${server.url}/practice-hub/family/`)).text();
  hub.familyHubGzip = gzipSync(Buffer.from(r)).length;
}
for (const p of [
  "/lessons/3-1/practice",
  "/lessons/3-1/family-guide",
  "/practice-hub/family/unit-6",
]) {
  const r = await (await fetch(server.url + p)).text();
  hub[p] = { bytes: r.length, gzip: gzipSync(Buffer.from(r)).length };
}

writeFileSync(join(out, "audit-browser.json"), JSON.stringify({ hub, tap, results }, null, 2));
const bad = results.filter((r) => r.error || r.axe?.length || r.overflow);
console.log(JSON.stringify({ pages: results.length, withProblems: bad.length, hub }, null, 1));
for (const b of bad.slice(0, 20))
  console.log(
    b.name,
    b.lang,
    b.w,
    b.error || JSON.stringify(b.axe) || (b.overflow ? "overflow" : ""),
  );
await browser.close();
await server.close();

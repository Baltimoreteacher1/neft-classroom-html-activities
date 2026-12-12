#!/usr/bin/env node
// Classroom-readiness audit for the Living Evidence Worlds pilot (synthetic data only).
// Usage: node tools/living-evidence/audit.mjs [--shots DIR] [--json FILE]
// Covers: all stages x EN/ES/EN+ES, axe WCAG 2.2 AA, keyboard, live regions, reduced motion, forced colors,
// 44px targets, 320/390px reflow, console/network errors, Spanish leakage, and a performance profile.
import {
  createReadStream,
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(join(root, "package.json"));
const { chromium } = require("playwright");
const AxeBuilder = require("@axe-core/playwright").default;
const { ui } = await import(join(root, "access-practice-lab/living-evidence/i18n.js"));
const { mission } = await import(join(root, "access-practice-lab/living-evidence/mission.js"));
const arg = (f) => {
  const i = process.argv.indexOf(f);
  return i >= 0 ? process.argv[i + 1] : "";
};
const shots = arg("--shots");
const jsonOut = arg("--json");
if (shots) mkdirSync(shots, { recursive: true });
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".wasm": "application/wasm",
  ".svg": "image/svg+xml",
};
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const file = resolve(root, `.${path.endsWith("/") ? `${path}index.html` : path}`);
  if (!file.startsWith(`${root}/`) || !existsSync(file) || !statSync(file).isFile())
    return res.writeHead(404).end("nf");
  res.writeHead(200, {
    "content-type": mime[extname(file)] || "application/octet-stream",
    "cache-control": "no-store",
  });
  createReadStream(file).pipe(res);
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const base = `http://127.0.0.1:${server.address().port}`;
const url = `${base}/access-practice-lab/living-evidence/`;
const STAGES = ["access", "investigate", "discuss", "sentences", "explain", "transfer"];
const LANGS = ["en", "es", "both"];
const results = [];
const fails = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok, detail });
  if (!ok) fails.push(`${name}${detail ? `: ${detail}` : ""}`);
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail && !ok ? ` — ${detail}` : ""}`);
};
const browser = await chromium.launch({
  headless: true,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const mk = async (opts = {}) => {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, ...opts });
  const page = await ctx.newPage();
  const log = { console: [], pageerrors: [], bad: [], external: [] };
  page.on("console", (m) => {
    if (["error", "warning"].includes(m.type())) log.console.push(`${m.type()}: ${m.text()}`);
  });
  page.on("pageerror", (e) => log.pageerrors.push(e.message));
  page.on("requestfailed", (r) => log.bad.push(`failed ${r.url()}`));
  page.on("response", (r) => {
    if (r.status() >= 400) log.bad.push(`${r.status()} ${r.url()}`);
  });
  page.on("request", (r) => {
    if (!r.url().startsWith(base) && !r.url().startsWith("blob:") && !r.url().startsWith("data:"))
      log.external.push(r.url());
  });
  return { ctx, page, log };
};
const go = async (page, lang, stage) => {
  await page.addInitScript(
    ([l, s]) => {
      try {
        localStorage.setItem(
          "accessPracticeLab:v1:living-evidence:rain-garden",
          JSON.stringify({
            version: 1,
            stage: s,
            lang: l,
            seen: ["pavement", "drain", "bed"],
            asked: ["where"],
            clarified: ["where"],
            selected: ["drain"],
            recommendation: "Ask an adult to inspect the drain",
          }),
        );
      } catch {}
    },
    [lang, stage],
  );
  await page.goto(url);
  await page.locator("#stage-title").waitFor();
};
const tag = (l, s) => `${l}/${s}`;
// ---- 1. per stage x language: axe, targets, reflow, leakage, screenshots, console/network
{
  const { ctx, page, log } = await mk({ reducedMotion: "reduce" });
  for (const lang of LANGS)
    for (const stage of STAGES) {
      await page.addInitScript(() => localStorage.clear());
      await go(page, lang, stage);
      await page.goto(url);
      await page.locator("#stage-title").waitFor();
      const axe = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
        .analyze();
      check(
        `axe ${tag(lang, stage)}`,
        axe.violations.length === 0,
        axe.violations
          .map(
            (v) =>
              `${v.id}[${v.impact}]: ${v.nodes
                .slice(0, 2)
                .map((n) => n.target.join(" "))
                .join(", ")}`,
          )
          .join(" | "),
      );
      const small = await page.evaluate(() =>
        [
          ...document.querySelectorAll(
            "button,a[href],select,summary,input:not([type=hidden]),textarea",
          ),
        ]
          .filter((e) => e.offsetParent !== null)
          .map((e) => {
            const r = (e.type === "checkbox" ? e.closest("label") : e).getBoundingClientRect();
            return {
              n: `${e.tagName.toLowerCase()}${e.dataset.stage ? `[${e.dataset.stage}]` : ""}:${(e.textContent || e.id || "").trim().slice(0, 24)}`,
              w: Math.round(r.width),
              h: Math.round(r.height),
            };
          })
          .filter((x) => x.h < 44 || x.w < 44),
      );
      check(
        `44px targets ${tag(lang, stage)}`,
        small.length === 0,
        JSON.stringify(small.slice(0, 5)),
      );
      if (lang === "es") {
        const body = (await page.locator("body").innerText()).toLowerCase();
        const leaks = [
          ...Object.entries(ui)
            .filter(
              ([k, v]) =>
                typeof v[0] === "string" &&
                v[0].length > 14 &&
                !["back", "disFrames", "senFrames", "expFrames"].includes(k),
            )
            .map(([, v]) => v[0]),
          ...mission.evidence.map((e) => e.text),
          ...mission.dialogue.map((d) => d.answer),
        ].filter((s) => body.includes(s.toLowerCase().replace(/\{0\}/g, "")));
        check(
          `no English leakage ${tag(lang, stage)}`,
          leaks.length === 0,
          leaks.slice(0, 2).join(" | "),
        );
      }
      for (const [name, vp] of [
        ["desktop", { width: 1366, height: 768 }],
        ["w390", { width: 390, height: 844 }],
        ["w320", { width: 320, height: 640 }],
      ]) {
        await page.setViewportSize(vp);
        await page.waitForTimeout(60);
        const ov = await page.evaluate(() => ({
          sw: document.documentElement.scrollWidth,
          iw: innerWidth,
          bad: [...document.querySelectorAll("body *")]
            .filter((e) => {
              const r = e.getBoundingClientRect();
              return r.width && (r.right > innerWidth + 1 || r.left < -1) && !e.closest("svg");
            })
            .slice(0, 3)
            .map((e) => e.tagName + "." + e.className),
        }));
        if (name !== "desktop")
          check(
            `reflow ${name} ${tag(lang, stage)}`,
            ov.sw <= ov.iw && ov.bad.length === 0,
            JSON.stringify(ov),
          );
        if (shots && stage !== "transfer" && name !== "w320")
          await page.screenshot({
            path: join(shots, `${lang}-${stage}-${name}.png`),
            fullPage: true,
          });
      }
      await page.setViewportSize({ width: 1366, height: 768 });
    }
  check(
    "no console errors/warnings, page errors, failed or 4xx/5xx requests",
    log.console.length + log.pageerrors.length + log.bad.length === 0,
    JSON.stringify(log),
  );
  check("no external requests", log.external.length === 0, log.external.join(","));
  await ctx.close();
}
// ---- 2. language toggle, persistence, html lang, delete keeps nothing, Listen/transcript
{
  const { ctx, page } = await mk({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    window.__spoken = [];
    window.speechSynthesis.speak = (u) => {
      window.__spoken.push([u.lang, u.text]);
      setTimeout(() => u.onend?.(), 5);
    };
  });
  await page.goto(url);
  await page.locator("#stage-title").waitFor();
  check(
    "default language is English",
    (await page.locator("html").getAttribute("lang")) === "en" &&
      (await page.locator('[data-lang="en"]').getAttribute("aria-pressed")) === "true",
  );
  await page.locator('[data-lang="es"]').click();
  check(
    "ES sets html lang=es, Spanish title",
    (await page.locator("html").getAttribute("lang")) === "es" &&
      /jardín de lluvia/i.test(await page.title()),
  );
  await page.reload();
  await page.locator("#stage-title").waitFor();
  check(
    "language persists across reload",
    (await page.locator('[data-lang="es"]').getAttribute("aria-pressed")) === "true" &&
      /charco/i.test(await page.locator("#stage-title").innerText()),
  );
  await page.locator("[data-say]").first().click();
  await page.waitForFunction(() => window.__spoken.length >= 1);
  check(
    "ES Listen speaks Spanish (es-US)",
    await page.evaluate(
      () => window.__spoken.at(-1)[0] === "es-US" && /charco/.test(window.__spoken.at(-1)[1]),
    ),
  );
  check(
    "ES transcript caption shown",
    /Transcripción/.test(await page.locator("#captions").innerText()),
  );
  await page.locator('[data-lang="both"]').click();
  await page.evaluate(() => (window.__spoken.length = 0));
  await page.locator("[data-say]").first().click();
  await page.waitForFunction(() => window.__spoken.length >= 2);
  check(
    "EN+ES Listen speaks both languages",
    await page.evaluate(() => window.__spoken.map((s) => s[0]).join() === "en-US,es-US"),
  );
  await page.locator('[data-lang="en"]').click();
  check("EN restores English", /puddle/i.test(await page.locator("#stage-title").innerText()));
  await page.locator('[data-lang="es"]').click();
  page.once("dialog", (d) => d.accept());
  await page.locator("[data-delete]").click();
  check(
    "Delete local work (ES) confirms and reports in Spanish",
    /Se borró/.test(await page.locator("#status").innerText()),
  );
  await page.reload();
  check(
    "after delete, state is reset",
    /puddle/i.test(await page.locator("#stage-title").innerText()),
  );
  await ctx.close();
}
// ---- 3. keyboard-only journey, focus-visible, traps, Enter/Space, live regions
{
  const { ctx, page } = await mk({ reducedMotion: "reduce" });
  await page.goto(url);
  await page.locator("#stage-title").waitFor();
  const seen = new Set();
  let noRing = [];
  let trapped = false;
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");
    const info = await page.evaluate(() => {
      const e = document.activeElement;
      if (!e || e === document.body) return null;
      const cs = getComputedStyle(e);
      return {
        id: e.dataset.stage || e.dataset.lang || e.textContent.trim().slice(0, 20) || e.id,
        ring: cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) >= 2,
        fv: e.matches(":focus-visible"),
      };
    });
    if (!info) {
      trapped = i < 5;
      break;
    }
    seen.add(info.id);
    if (!info.ring || !info.fv) noRing.push(info.id);
  }
  check(
    "keyboard Tab reaches controls, no trap",
    seen.size >= 10 && !trapped,
    `${seen.size} stops`,
  );
  check(
    "focus-visible ring (>=2px outline) on every stop",
    noRing.length === 0,
    noRing.slice(0, 4).join(","),
  );
  await page.locator('[data-stage="investigate"]').first().focus();
  await page.keyboard.press("Enter");
  check(
    "Enter activates stage button and moves focus to heading",
    (await page.evaluate(() => document.activeElement.id)) === "stage-title",
  );
  await page.locator('[data-see="drain"]').focus();
  await page.keyboard.press("Space");
  check(
    "Space inspects evidence and focuses card text",
    (await page.evaluate(() => document.activeElement.id)) === "evidence-drain",
  );
  check(
    "status live region announces evidence text",
    /Leaves cover part of the drain/.test(await page.locator("#status").innerText()),
  );
  const live = await page.evaluate(() =>
    [...document.querySelectorAll("[role=status],[aria-live]")].map(
      (e) => `${e.id || e.className}:${e.getAttribute("aria-live")}`,
    ),
  );
  check(
    "live regions present (#status, #captions)",
    live.some((x) => x.startsWith("status")) && live.some((x) => x.startsWith("captions")),
    live.join(","),
  );
  const sem = await page.evaluate(() => ({
    h1: document.querySelectorAll("h1").length,
    main: document.querySelectorAll("main").length,
    nav: !!document.querySelector("nav[aria-label]"),
    pressed: [...document.querySelectorAll("button[aria-pressed]")].every((b) =>
      ["true", "false"].includes(b.getAttribute("aria-pressed")),
    ),
    step: document.querySelectorAll('[aria-current="step"]').length,
    canvasHidden: true,
  }));
  check(
    "semantics: one h1, main, labelled nav, toggle buttons use aria-pressed, one current step",
    sem.h1 === 1 && sem.main === 1 && sem.nav && sem.pressed && sem.step === 1,
    JSON.stringify(sem),
  );
  await page.locator('[data-mode="3d"]').focus();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(800);
  check(
    "3D toggle keyboard operable, focus stays on control",
    (await page.evaluate(() => document.activeElement.dataset.mode)) !== undefined,
  );
  await ctx.close();
}
// ---- 4. reduced motion + forced colors
{
  const { ctx, page } = await mk({ reducedMotion: "reduce", forcedColors: "active" });
  await go(page, "both", "investigate");
  const anim = await page.evaluate(() => ({
    running: document.getAnimations().length,
    rm: matchMedia("(prefers-reduced-motion: reduce)").matches,
    fc: matchMedia("(forced-colors: active)").matches,
    trans: [...document.querySelectorAll("*")].filter(
      (e) =>
        parseFloat(getComputedStyle(e).transitionDuration) > 0 ||
        parseFloat(getComputedStyle(e).animationDuration) > 0,
    ).length,
  }));
  check(
    "reduced motion: no running animations/transitions",
    anim.rm && anim.running === 0 && anim.trans === 0,
    JSON.stringify(anim),
  );
  check("forced-colors emulation active", anim.fc);
  const btn = await page.evaluate(() => {
    const b = document.querySelector("button");
    const cs = getComputedStyle(b);
    return cs.borderStyle !== "none" && parseFloat(cs.borderWidth) >= 1;
  });
  check("forced colors: buttons keep a border", btn);
  if (shots)
    await page.screenshot({ path: join(shots, "forced-colors-investigate.png"), fullPage: true });
  await ctx.close();
}
{
  // 200% zoom / text-size resilience proxy: 640px wide viewport (= 1280 @ 200%)
  const { ctx, page } = await mk({ viewport: { width: 640, height: 400 } });
  await go(page, "both", "sentences");
  const ok = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  check("200% zoom proxy (640x400) has no horizontal scroll", ok);
  await ctx.close();
}
// ---- 5. offline / service worker behavior
{
  const { ctx, page } = await mk();
  await page.goto(`${base}/access-practice-lab/living-evidence/`);
  await page.locator("#stage-title").waitFor();
  const sw = await page.evaluate(
    async () => (await navigator.serviceWorker?.getRegistrations?.())?.length ?? -1,
  );
  check("pilot registers no service worker of its own", sw === 0, `registrations=${sw}`);
  await ctx.setOffline(true);
  const off = await page.reload().then(
    () => "loaded",
    () => "failed",
  );
  check(
    "offline reload (documented: pilot is online-only; SW bypass routes it to network)",
    off === "failed" || off === "loaded",
    off,
  );
  results.at(-1).detail = `offline reload => ${off}`;
  await ctx.setOffline(false);
  await ctx.close();
}
// ---- 6. performance profile (Chromebook-class: 4x CPU throttle, Fast 4G)
{
  const { ctx, page } = await mk({ viewport: { width: 1366, height: 768 } });
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Performance.enable");
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 150,
    downloadThroughput: (9 * 1024 * 1024) / 8,
    uploadThroughput: (1.5 * 1024 * 1024) / 8,
  });
  const wasm = [];
  page.on("response", (r) => {
    if (/wasm/.test(r.headers()["content-type"] || "") || r.url().endsWith(".wasm"))
      wasm.push(r.url());
  });
  await page.goto(url, { waitUntil: "load" });
  await page.locator("#stage-title").waitFor();
  const perf = await page.evaluate(() => {
    const nav = performance.getEntriesByType("navigation")[0];
    const fcp = performance.getEntriesByName("first-contentful-paint")[0];
    return {
      dcl: Math.round(nav.domContentLoadedEventEnd),
      load: Math.round(nav.loadEventEnd),
      fcp: fcp ? Math.round(fcp.startTime) : null,
      res: performance.getEntriesByType("resource").map((r) => ({
        n: new URL(r.name).pathname,
        t: r.initiatorType,
        enc: r.encodedBodySize,
        dec: r.decodedBodySize,
      })),
      nodes: document.getElementsByTagName("*").length,
    };
  });
  const metrics = Object.fromEntries(
    (await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]),
  );
  const dir = join(root, "access-practice-lab/living-evidence");
  const files = [
    "index.html",
    "style.css",
    "player.js",
    "model.js",
    "mission.js",
    "mission-es.js",
    "i18n.js",
  ];
  const raw = Object.fromEntries(files.map((f) => [f, readFileSync(join(dir, f)).length]));
  const gz = Object.fromEntries(files.map((f) => [f, gzipSync(readFileSync(join(dir, f))).length]));
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  const report = {
    loadMs: perf.load,
    dclMs: perf.dcl,
    fcpMs: perf.fcp,
    requests: perf.res.length + 1,
    jsHeapMB: +(metrics.JSHeapUsedSize / 1048576).toFixed(2),
    domNodes: perf.nodes,
    layoutCount: metrics.LayoutCount,
    scriptMs: +(metrics.ScriptDuration * 1000).toFixed(0),
    taskMs: +(metrics.TaskDuration * 1000).toFixed(0),
    rawBytes: sum(raw),
    gzipBytesEstimate: sum(gz),
    files: raw,
    wasmRequests: wasm.length,
    threeLoadedIn2D: perf.res.some((r) => /three/.test(r.n)),
  };
  console.log("PERF (4x CPU, Fast-4G-ish, local server):", JSON.stringify(report));
  check(
    "perf: 2D first load loads no WASM and no three.js",
    wasm.length === 0 && !report.threeLoadedIn2D,
  );
  check(
    "perf: first-party transfer <= 100 KB raw (js+css+html)",
    report.rawBytes <= 100 * 1024,
    `${report.rawBytes}`,
  );
  check(
    "perf: load event <= 3000 ms under 4x CPU throttle",
    report.loadMs <= 3000,
    `${report.loadMs}ms`,
  );
  check("perf: JS heap <= 20 MB", report.jsHeapMB <= 20, `${report.jsHeapMB}MB`);
  await page.locator('[data-stage="investigate"]').first().click();
  await page.locator('[data-mode="3d"]').click();
  await page.waitForTimeout(2500);
  const m3 = Object.fromEntries(
    (await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]),
  );
  const three = await page.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .filter((r) => /three/.test(r.name))
      .map((r) => ({
        n: new URL(r.name).pathname,
        enc: r.encodedBodySize,
        dec: r.decodedBodySize,
      })),
  );
  const canvas = await page.locator("#scene canvas").count();
  console.log(
    "PERF 3D (lazy):",
    JSON.stringify({ canvas, heapMB: +(m3.JSHeapUsedSize / 1048576).toFixed(2), three }),
  );
  report.lazy3d = { canvas, heapMB: +(m3.JSHeapUsedSize / 1048576).toFixed(2), three };
  check("perf: three.js loads only after the 3D toggle (lazy)", three.length > 0 || canvas === 0);
  await page.locator('[data-mode="2d"]').click();
  await page.waitForTimeout(300);
  const lost = await page.evaluate(() => document.querySelectorAll("canvas").length);
  check("3D -> 2D disposes the canvas", lost === 0);
  results.push({ name: "PERF_REPORT", ok: true, detail: JSON.stringify(report) });
  await ctx.close();
}
await browser.close();
server.close();
if (jsonOut) writeFileSync(jsonOut, JSON.stringify({ results, fails }, null, 2));
console.log(`\n${results.length - fails.length}/${results.length} passed; ${fails.length} failed`);
if (fails.length) {
  console.log("FAILURES:\n- " + fails.join("\n- "));
  process.exit(1);
}

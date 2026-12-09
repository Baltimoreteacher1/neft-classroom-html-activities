#!/usr/bin/env node
/**
 * The expedition-world Rive scene on the Learning Labs expedition, driven in Chrome at 1280px and 390px.
 * Contract: rive/expedition-world/contract.json. RUN THIS AFTER THE ASSET IS PUBLISHED (it needs assets/rive/manifest.json
 * and assets/rive/expedition-world.riv); before that it prints SKIP and exits 0 (1 in CI).
 *
 * One lab per theme (Units 2-9) plus the two frozen labs (math-detectives, my-math-next). Per lab and width:
 * no canvas and no runtime until the Games tab shows the world; the canvas mounts over the SVG and is aria-hidden;
 * a real restore advances the scene (site flag set, one `restored` trigger, same canvas survives); returning to the map
 * remounts exactly one canvas; ?rive=off and reduced motion leave only the SVG with identical words; frozen labs never
 * mount; no horizontal overflow; axe 0 serious/critical; console clean. Screenshots go to /tmp/rive-verify/.
 * Usage: node tools/verify-rive-expedition-browser.mjs [--lab=<id>,<id>]
 */
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, resolve } from "node:path";
import { expeditionWorlds } from "../curriculum/learning-labs/shared/expedition-worlds.mjs";
import { puzzle } from "../curriculum/learning-labs/shared/math.mjs";
import { REPO_ROOT } from "./lib/curriculum-source.mjs";

const OUT = "/tmp/rive-verify";
mkdirSync(OUT, { recursive: true });
const CI = Boolean(process.env.CI);
const skip = (why) => {
  console.warn(`verify-rive-expedition-browser: SKIP (${why})`);
  process.exit(CI ? 1 : 0);
};
const manifest = existsSync(join(REPO_ROOT, "assets/rive/manifest.json"))
  ? JSON.parse(readFileSync(join(REPO_ROOT, "assets/rive/manifest.json"), "utf8"))
  : { assets: {} };
if (!manifest.assets["expedition-world"])
  skip("expedition-world is not in assets/rive/manifest.json: publish it first");
let chromium;
let AxeBuilder;
try {
  ({ chromium } = await import("playwright"));
  AxeBuilder = (await import("@axe-core/playwright")).default;
} catch {
  skip("playwright or @axe-core/playwright is not installed");
}
let browser;
for (const opts of [{ channel: "chrome" }, {}]) {
  try {
    browser = await chromium.launch(opts);
    break;
  } catch {}
}
if (!browser) skip("no Chrome or Chromium available");

const labsDir = join(REPO_ROOT, "curriculum/learning-labs");
const content = (id) => JSON.parse(readFileSync(join(labsDir, id, "content.json"), "utf8"));
const restorable = (l) =>
  !["inequality"].includes(l.model.kind) &&
  !(l.model.kind === "coordinates" && ["reflect", "symmetry"].includes(l.model.mode));
const THEMES = ["ocean", "mountain", "factory", "citadel", "observatory", "city"];
const only = process.argv
  .find((a) => a.startsWith("--lab="))
  ?.slice(6)
  .split(",");
const LABS = [];
for (const theme of THEMES) {
  const id = Object.keys(expeditionWorlds).find((k) => {
    if (expeditionWorlds[k].theme !== theme || !existsSync(join(labsDir, k, "content.json")))
      return false;
    const l = content(k);
    return l.unit >= 2 && l.unit <= 9 && restorable(l);
  });
  if (id) LABS.push({ id, theme, frozen: false });
}
LABS.push(
  { id: "math-detectives", theme: "city", frozen: true },
  { id: "my-math-next", theme: "observatory", frozen: true },
);
const picked = only ? LABS.filter((l) => only.includes(l.id)) : LABS;

const types = {
  ".html": "text/html",
  ".json": "application/json",
  ".mjs": "text/javascript",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".wasm": "application/wasm",
  ".riv": "application/octet-stream",
};
const server = createServer((req, res) => {
  let path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  if (path.endsWith("/")) path += "index.html";
  let file = resolve(REPO_ROOT, `.${path}`);
  if (!file.startsWith(`${resolve(REPO_ROOT)}/`)) return res.writeHead(403).end();
  if (!existsSync(file)) file = join(REPO_ROOT, "public", path);
  if (!existsSync(file) || !statSync(file).isFile()) return res.writeHead(404).end("Not found");
  res.writeHead(200, {
    "Content-Type": types[extname(file)] || "application/octet-stream",
    "Cache-Control": "no-store",
  });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const origin = `http://127.0.0.1:${server.address().port}`;

let failed = 0;
const check = (name, ok, detail = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "  ok  " : "  FAIL"} ${name}${detail ? ` - ${detail}` : ""}`);
};
// Logs what the host really asks of the adapter (the module is patched in flight; nothing in the repo changes).
const INSTRUMENT = `
const __orig = mountRiveAsset;
mountRiveAsset = function (host, id, opts) {
  const c = __orig(host, id, opts);
  const log = (window.__rv ||= { mounts: [], sets: [], fires: [], disposed: 0 });
  log.mounts.push(id);
  const f = c.fire, s = c.set, d = c.dispose;
  c.fire = (n) => { log.fires.push(n); return f.call(c, n); };
  c.set = (k, v) => { log.sets.push([k, v]); return s.call(c, k, v); };
  c.dispose = () => { log.disposed++; return d.call(c); };
  return c;
};`;

async function open(width, mode) {
  const ctx = await browser.newContext({
    viewport: { width, height: width === 390 ? 844 : 900 },
    serviceWorkers: "block",
    reducedMotion: mode === "reduced" ? "reduce" : "no-preference",
  });
  await ctx.route("**/assets/rive/rive-stage.js", async (route) => {
    const r = await route.fetch();
    await route.fulfill({ response: r, body: `${await r.text()}\n${INSTRUMENT}` });
  });
  const page = await ctx.newPage();
  const t = { errors: [], runtime: 0, riv: 0 };
  page.on("pageerror", (e) => t.errors.push(e.message));
  page.on(
    "console",
    (m) => m.type() === "error" && !/web-vitals|favicon/.test(m.text()) && t.errors.push(m.text()),
  );
  page.on("request", (r) => {
    if (/rive-canvas-lite|\.wasm/.test(r.url())) t.runtime++;
    if (/expedition-world\.riv/.test(r.url())) t.riv++;
  });
  return { ctx, page, t };
}
const world = (page) => page.locator(".lab-expedition-world");
const label = (page) => world(page).locator("svg[role=img]").getAttribute("aria-label");
const status = (page) =>
  page
    .locator(".lab-expedition-status")
    .innerText()
    .catch(() => "");
const waitCanvas = async (page) => {
  await world(page).scrollIntoViewIfNeeded(); // the adapter mounts lazily, only near the viewport
  await page
    .locator(".lab-expedition-world canvas.rive-stage-canvas")
    .first()
    .waitFor({ timeout: 15000 })
    .catch(() => {});
};
const canvases = (page) => page.locator(".lab-expedition-world canvas.rive-stage-canvas").count();

async function toExpedition(page, lab, query = "", t = null) {
  await page.goto(`${origin}/curriculum/learning-labs/${lab.id}/${query}`, { waitUntil: "load" });
  await page.locator("#tab-brief").waitFor();
  const before = {
    canvas: await page.locator("canvas.rive-stage-canvas").count(),
    runtime: t ? t.runtime : 0,
  }; // read before the Games tab opens
  await page.locator("#tab-games").click();
  const mission = page.locator('[data-game="mission"]');
  if (await mission.count()) await mission.click();
  await world(page).waitFor();
  return before;
}
async function restore(page, data, site, beforeCheck = async () => {}) {
  await page.locator(`[data-site="${site}"]`).click();
  await beforeCheck();
  const level = Number(await page.locator(".lab-expedition-deck").getAttribute("data-level"));
  const round = Number(await page.locator(".lab-expedition-deck").getAttribute("data-round"));
  const p = puzzle(data.model, round, level);
  await page.locator(`#game-${p.free}`).fill(String(p.goal[p.free]));
  await page.locator("[data-check]").click();
}

for (const lab of picked) {
  const data = content(lab.id);
  for (const width of [1280, 390]) {
    try {
      const tag = `${lab.id} ${width}px`;
      console.log(`\n${tag} (${lab.theme}, unit ${data.unit}${lab.frozen ? ", frozen" : ""})`);
      if (lab.frozen) {
        const { ctx, page, t } = await open(width, "normal");
        await toExpedition(page, lab);
        await page.waitForTimeout(1500);
        const rv = await page.evaluate(() => window.__rv || null);
        check(
          `${tag}: frozen unit has no canvas and never mounts expedition-world`,
          (await canvases(page)) === 0 && !rv?.mounts?.includes("expedition-world") && t.riv === 0,
        );
        check(
          `${tag}: frozen unit keeps its SVG`,
          /0 of 3 locations restored/.test((await label(page)) || ""),
        );
        check(`${tag}: console clean`, t.errors.length === 0, t.errors.join(" | "));
        await ctx.close();
        continue;
      }
      // 1. Rive on
      const on = await open(width, "normal");
      const before = await toExpedition(on.page, lab, "", on.t);
      check(`${tag}: no canvas before the Games tab`, before.canvas === 0 && before.runtime === 0);
      await waitCanvas(on.page);
      check(
        `${tag}: canvas mounts over the SVG, aria-hidden`,
        (await canvases(on.page)) === 1 &&
          (await world(on.page).locator("canvas").getAttribute("aria-hidden")) === "true",
      );
      check(
        `${tag}: SVG fallback keeps its name`,
        /0 of 3 locations restored/.test((await label(on.page)) || ""),
      );
      const fit = await on.page.evaluate(() => {
        const c = document.querySelector(".lab-expedition-world canvas")?.getBoundingClientRect();
        const v = document.querySelector(".lab-expedition-world svg")?.getBoundingClientRect();
        if (!c || !v) return null;
        return [c.left - v.left, c.top - v.top, c.width - v.width, c.height - v.height].map(
          Math.abs,
        );
      });
      check(
        `${tag}: canvas box equals the SVG box`,
        fit?.every((n) => n <= 2),
        JSON.stringify(fit),
      );
      await world(on.page).screenshot({ path: `${OUT}/expedition-${lab.id}-${width}-world.png` });
      await on.page.screenshot({ path: `${OUT}/expedition-${lab.id}-${width}-0.png` });
      await restore(on.page, data, 2, async () => {
        // the mission view mounts its own canvas; mark THAT one, then the restore must not replace it
        await waitCanvas(on.page);
        await on.page.evaluate(() => {
          const c = document.querySelector(".lab-expedition-world canvas");
          if (c) c.dataset.mark = "first";
        });
      });
      await on.page.waitForTimeout(400);
      const rv = await on.page.evaluate(() => window.__rv);
      check(
        `${tag}: restore advances the scene`,
        rv.sets.some(([k, v]) => k === "site2Restored" && v === true) &&
          rv.fires.filter((n) => n === "restored").length === 1,
      );
      check(
        `${tag}: same canvas survives the restore, SVG words advance`,
        (await world(on.page).locator("canvas").getAttribute("data-mark")) === "first" &&
          /1 of 3/.test((await label(on.page)) || ""),
      );
      await on.page.screenshot({ path: `${OUT}/expedition-${lab.id}-${width}-1.png` });
      await on.page.locator("[data-check]").click(); // back to the route map
      await on.page.locator(".lab-expedition-sites").waitFor();
      await waitCanvas(on.page);
      check(
        `${tag}: map remounts exactly one canvas, old one disposed`,
        (await canvases(on.page)) === 1 &&
          (await on.page.evaluate(() => window.__rv.disposed)) >= 1,
      );
      check(
        `${tag}: no horizontal overflow`,
        await on.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      );
      const axe = await new AxeBuilder({ page: on.page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      const bad = axe.violations.filter((v) => ["serious", "critical"].includes(v.impact));
      check(`${tag}: axe 0 serious/critical`, bad.length === 0, bad.map((v) => v.id).join(","));
      check(`${tag}: console clean`, on.t.errors.length === 0, on.t.errors.join(" | "));
      const wordsOn = [await status(on.page), await label(on.page)];
      await on.ctx.close();

      // 2. ?rive=off and 3. reduced motion: the plain page, same words, no canvas, no runtime
      for (const [mode, query] of [
        ["off", "?rive=off"],
        ["reduced", ""],
      ]) {
        const s = await open(width, mode === "reduced" ? "reduced" : "normal");
        await toExpedition(s.page, lab, query);
        await s.page.waitForTimeout(800);
        check(
          `${tag}: ${mode} leaves only the SVG (no canvas, no runtime, no .riv, host marked fallback)`,
          (await canvases(s.page)) === 0 &&
            s.t.runtime === 0 &&
            s.t.riv === 0 &&
            (await world(s.page).getAttribute("data-rive")) === "fallback",
        );
        await restore(s.page, data, 2);
        await s.page.locator("[data-check]").click();
        await s.page.locator(".lab-expedition-sites").waitFor();
        check(
          `${tag}: ${mode} shows identical words after the same journey`,
          JSON.stringify([await status(s.page), await label(s.page)]) === JSON.stringify(wordsOn),
        );
        check(`${tag}: ${mode} console clean`, s.t.errors.length === 0, s.t.errors.join(" | "));
        await s.ctx.close();
      }
    } catch (e) {
      check(`${lab.id} ${width}px: journey completed`, false, String(e.message).split("\n")[0]);
    }
  }
}
await browser.close();
server.close();
console.log(failed ? `\nFAILED: ${failed} check(s)` : "\nPASS verify-rive-expedition-browser");
process.exit(failed ? 1 : 0);

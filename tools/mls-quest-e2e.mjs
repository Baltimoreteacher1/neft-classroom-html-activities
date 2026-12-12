#!/usr/bin/env node
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import http from "node:http";
// Math Literacy Studio Language Quest, in Chromium: the studio landing and a skill page mount the Language Compass
// (Rive, rive/mls-compass), the four WIDA domain ways and folded resource groups; then a learner walks one skill
// through all four stations with one wrong try in each (no answer revealed, the wrong choice disabled), builds the
// Sentence Bridge (rive/mls-bridge) with one wrong tile, writes an own sentence, finishes, and resumes after reload.
// Also: ?rive=off keeps the SVG, reduced motion, keyboard Enter, 390px overflow, axe WCAG 2.2 AA, console errors.
//
//   node tools/mls-quest-e2e.mjs [outDir] [skillId]      (npm run e2e:mls-quest)
import { createRequire } from "node:module";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const require = createRequire(import.meta.url);
const AxeBuilder = (() => {
  try {
    const m = require("@axe-core/playwright");
    return m.AxeBuilder || m.default;
  } catch {
    return null;
  }
})();
const { chromium } = await import(`${ROOT}/node_modules/playwright/index.mjs`);
const Q = await import(`${ROOT}/access-practice-lab/src/mls/quest-model.js`);
const OUT = process.argv[2] || "/tmp/mls-quest-e2e";
const SKILL = process.argv[3] || "g6.ratios";
mkdirSync(OUT, { recursive: true });
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".riv": "application/octet-stream",
  ".wasm": "application/wasm",
};
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  let file = join(ROOT, p.endsWith("/") ? `${p}index.html` : p);
  if (!existsSync(file) || statSync(file).isDirectory()) {
    if (p.startsWith("/access-practice-lab/") && !/\.[a-z0-9]+$/i.test(p))
      file = join(ROOT, "access-practice-lab/index.html");
    else return res.writeHead(404), res.end();
  }
  res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const base = `http://localhost:${server.address().port}/access-practice-lab/math-literacy`;
const g = SKILL.match(/^g(\d)/)[1];
const authored = JSON.parse(
  readFileSync(`${ROOT}/access-practice-lab/content/mls/skills/g${g}.json`),
).skills.find((s) => s.id === SKILL);
const quest = Q.buildQuest(authored, { support: "standard" });
const results = [];
const ok = (c, m) => (results.push(`${c ? "PASS" : "FAIL"} ${m}`), c);
const b = await chromium.launch();

async function page(w, extra = {}) {
  const ctx = await b.newContext({ viewport: { width: w, height: 900 }, ...extra });
  const p = await ctx.newPage();
  p.errs = [];
  // the same noise filter as tools/mls-e2e.mjs: a static local server has no hashed fonts, /api or bundled web-vitals
  p.on("pageerror", (e) => !/web-vitals/.test(String(e)) && p.errs.push(String(e)));
  p.on(
    "console",
    (m) =>
      m.type() === "error" &&
      !/favicon|Failed to load resource|sw\.js|manifest|net::ERR|web-vitals/.test(m.text()) &&
      p.errs.push(m.text()),
  );
  return p;
}
const riveState = (p, sel) =>
  p.evaluate(
    (s) =>
      [...document.querySelectorAll(s)].map((h) => ({
        rive: h.dataset.rive || "",
        canvas: !!h.querySelector("canvas"),
      })),
    sel,
  );
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
async function settle(p, ms = 1200) {
  await p.waitForTimeout(ms);
}
async function axe(p, label) {
  if (!AxeBuilder) return results.push(`SKIP ${label}: axe not installed`);
  const r = await new AxeBuilder({ page: p })
    .exclude("iframe")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  const bad = r.violations.filter((v) => ["serious", "critical"].includes(v.impact));
  ok(
    bad.length === 0,
    `${label}: axe ${bad.map((v) => `${v.id}(${v.nodes.length}) ${v.nodes[0]?.target}`).join(", ")}`,
  );
}

for (const w of [1280, 390]) {
  const p = await page(w);
  // landing
  await p.goto(`${base}?rive=on`, { waitUntil: "networkidle" });
  await p.locator("#mlq-door-h").waitFor();
  await p.locator(".mlq-student-door").scrollIntoViewIfNeeded();
  await settle(p, 2500);
  const land = await riveState(p, ".mlq-student-door [data-mlq-rive]");
  ok(
    land.length === 1 && land[0].canvas,
    `${w}: landing compass mounted Rive ${JSON.stringify(land)}`,
  );
  await p.screenshot({ path: `${OUT}/landing-${w}.png`, fullPage: true });
  ok((await overflow(p)) <= 0, `${w}: landing no horizontal overflow`);
  if (w === 1280) await axe(p, "landing");
  // skill page
  await p.goto(`${base}/skill/${SKILL.replace(".", "-")}?rive=on`, { waitUntil: "networkidle" });
  await p.locator("#mlq-ways-h").waitFor();
  await p.locator("#mlq-ways-h").scrollIntoViewIfNeeded();
  await settle(p, 2500);
  ok((await p.locator(".mlq-way").count()) === 4, `${w}: skill page shows four domain ways`);
  ok((await p.locator(".ml-zone-fold").count()) >= 5, `${w}: resource groups fold`);
  ok((await p.locator(".ml-res-link").count()) >= 20, `${w}: skill page keeps its resource links`);
  ok(
    (await p.locator(".ml-res-link", { hasText: "Language Quest" }).count()) === 1,
    `${w}: skill page lists the Language Quest`,
  );
  const sk = await riveState(p, ".mlq-waysec [data-mlq-rive]");
  ok(sk[0]?.canvas, `${w}: skill compass mounted ${JSON.stringify(sk)}`);
  await p.screenshot({ path: `${OUT}/skill-${w}.png`, fullPage: true });
  ok((await overflow(p)) <= 0, `${w}: skill page no overflow`);
  if (w === 1280) await axe(p, "skill page");
  if (w === 390) {
    ok(
      p.errs.length === 0,
      `${w}: no console errors (landing/skill) ${p.errs.slice(0, 3).join(" | ")}`,
    );
    await p.context().close();
    continue;
  }

  // quest walk at desktop width
  await p.goto(`${base}/quest`, { waitUntil: "networkidle" });
  await p.locator(".mlq-pickhead").waitFor();
  ok((await p.locator(".mlq-skills").count()) === 0, "picker waits for a grade selection");
  await p.goto(`${base}/quest?grade=0`, { waitUntil: "networkidle" });
  await p.locator(".mlq-skills").waitFor();
  ok((await p.locator('.mlq-skill[href*="g0-"]').count()) > 0, "Kindergarten remains selectable");
  await p.goto(`${base}/quest/${SKILL.replace(".", "-")}?rive=on`, { waitUntil: "networkidle" });
  await p.locator("#mlq-st-h").waitFor();
  await settle(p, 2500);
  ok((await riveState(p, ".mlq-map [data-mlq-rive]"))[0]?.canvas, "quest compass mounted");
  await p.screenshot({ path: `${OUT}/q-listen.png`, fullPage: true });
  await axe(p, "quest listen station");
  for (const s of ["listen", "read", "speak"]) {
    const items = quest.stations[s].items;
    for (const [n, it] of items.entries()) {
      const key = s === "speak" ? "answerIndex" : "answer";
      // click by option index: an option's text can be a substring of another option
      const right = it[key];
      const wrong = it.options.findIndex((_o, i) => i !== it[key]);
      const btn = (i) => p.locator(`[data-mlq-answer="${s}:${it.id}:${i}"]`);
      if (n === 0) {
        await btn(wrong).click();
        ok(
          await p.locator('[data-fb-status="notyet"]').isVisible(),
          `${s}: wrong try shows Not yet`,
        );
        ok(await btn(wrong).isDisabled(), `${s}: wrong choice disabled, others still open`);
        ok(
          (await p.locator(".mlq-choice.is-right").count()) === 0,
          `${s}: answer not revealed after a miss`,
        );
        if (s === "listen")
          await p.screenshot({ path: `${OUT}/q-listen-wrong.png`, fullPage: true });
      }
      await btn(right).click();
      ok(
        await p.locator('[data-fb-status="right"]').isVisible(),
        `${s} ${it.id}: right answer accepted`,
      );
      if (s === "speak" && n === 0)
        await p.screenshot({ path: `${OUT}/q-speak.png`, fullPage: true });
      await p.locator("[data-mlq-next]").click();
    }
    if (s === "read") await p.screenshot({ path: `${OUT}/q-after-read.png`, fullPage: true });
  }
  ok((await p.locator(".mlq-talk").count()) === 1, "speaking practice is shown before writing");
  if (await p.locator("#mlq-st-h", { hasText: "Speak" }).count()) {
    await p.screenshot({ path: `${OUT}/q-talk.png`, fullPage: true });
    await p.locator(".mlq-done [data-mlq-go]").click();
  }
  await p.locator("#mlq-st-h", { hasText: "Write" }).waitFor();
  await settle(p, 1500);
  ok((await riveState(p, "[data-mlq-rive=bridge]"))[0]?.canvas, "bridge mounted Rive");
  const W = quest.stations.write;
  // one wrong tile first
  const wrongTile = W.chunks.findIndex((c, _i) => c !== W.chunks[0]);
  await p.locator(".mlq-tile", { hasText: W.chunks[wrongTile] }).first().click();
  ok(await p.locator('[data-fb-status="notyet"]').isVisible(), "write: wrong tile gives Not yet");
  await settle(p, 300);
  await p.screenshot({ path: `${OUT}/q-write-wrong.png`, fullPage: true });
  for (let k = 0; k < W.chunks.length; k++) {
    await p
      .locator(".mlq-tile")
      .filter({
        hasText: new RegExp(`^\\s*${W.chunks[k].replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`),
      })
      .first()
      .click();
    if (k === 2) {
      await settle(p, 800);
      await p.screenshot({ path: `${OUT}/q-write-mid.png`, fullPage: true });
    }
  }
  ok(await p.locator('[data-fb-status="right"]').isVisible(), "write: sentence complete");
  await settle(p, 2200);
  await p.screenshot({ path: `${OUT}/q-write-done.png`, fullPage: true });
  await axe(p, "quest write station");
  await p
    .locator("[data-mlq-own]")
    .fill("The ratios are equivalent ratios because both amounts were multiplied by 3.");
  await p.locator("[data-mlq-checkown]").click();
  ok(
    await p.locator(".mlq-own [data-fb-status]").first().isVisible(),
    "own sentence feedback shown",
  );
  await p.locator("[data-mlq-finish]").click();
  await p.locator(".mlq-finish").waitFor();
  ok(
    (await p.locator(".mlq-finish").innerText()).includes("The ratios are equivalent"),
    "finish shows the learner's saved explanation",
  );
  await settle(p, 1200);
  await p.screenshot({ path: `${OUT}/q-finish.png`, fullPage: true });
  const stored = await p.evaluate(() =>
    JSON.parse(localStorage.getItem("accessPracticeLab:v1:mls-quest") || "{}"),
  );
  ok(Object.keys(stored).length === 1, "progress saved on device");
  // reload resumes
  await p.reload({ waitUntil: "networkidle" });
  await p.locator("#mlq-st-h").waitFor();
  ok((await p.locator(".mlq-finish").count()) === 1, "reload resumes at the finish");
  await p.goto(`${base}/quest`, { waitUntil: "networkidle" });
  await p.locator(".mlq-return a").click();
  await p.locator(".mlq-finish").waitFor();
  ok(
    (await p.locator(".mlq-finish").innerText()).includes("The ratios are equivalent"),
    "saved quest link restores the explanation",
  );
  await p.getByRole("link", { name: "Try a math story" }).click();
  await p.getByRole("heading", { name: "Mathematical Story Studio" }).waitFor();
  ok(true, "the same-skill math story opens from the finish");
  await p.evaluate(() => localStorage.removeItem("accessPracticeLab:v1:mls-quest"));
  await p.goto(`${base}/quest`, { waitUntil: "networkidle" });
  ok(
    (await p.locator(".mlq-return").count()) === 0,
    "a stale last-quest pointer does not promise erased work",
  );
  ok(p.errs.length === 0, `quest: no console errors ${p.errs.slice(0, 3).join(" | ")}`);
  await p.context().close();
}
// fallback: rive off + reduced motion
{
  const p = await page(390, { reducedMotion: "reduce" });
  await p.goto(`${base}/quest/${SKILL.replace(".", "-")}?rive=off`, { waitUntil: "networkidle" });
  await p.locator("#mlq-st-h").waitFor();
  await settle(p, 1500);
  const s = await riveState(p, "[data-mlq-rive]");
  ok(
    s.every((x) => !x.canvas) && (await p.locator("[data-mlq-rive] svg").count()) >= 1,
    `rive=off keeps the SVG ${JSON.stringify(s)}`,
  );
  ok((await overflow(p)) <= 0, "390 quest no overflow");
  await p.screenshot({ path: `${OUT}/q-390-off.png`, fullPage: true });
  // keyboard: tab to a choice and press Enter
  await p.locator(".mlq-choice").first().focus();
  await p.keyboard.press("Enter");
  ok((await p.locator("[data-fb-status]").count()) === 1, "keyboard Enter answers a choice");
  ok(p.errs.length === 0, `fallback: no console errors ${p.errs.slice(0, 3).join(" | ")}`);
  await p.context().close();
}
await b.close();
server.close();
console.log(results.join("\n"));
const failed = results.some((r) => r.startsWith("FAIL"));
console.log(
  failed
    ? "mls-quest-e2e: FAIL"
    : `mls-quest-e2e: PASS (${results.length} checks, screenshots in ${OUT})`,
);
process.exit(failed ? 1 : 0);

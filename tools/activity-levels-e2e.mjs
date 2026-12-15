// Three levels, My tools and text-matched pictures across the Practice Lab, the family pages and the practice sets.
// Usage: node tools/activity-levels-e2e.mjs [--shots=<dir>]
import assert from "node:assert/strict";
import { createReadStream, existsSync, mkdirSync, statSync } from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { buildFamilyGuide } from "../functions/_lib/bcpss/family-guide.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const shots = process.argv.find((a) => a.startsWith("--shots="))?.slice(8);
if (shots) mkdirSync(shots, { recursive: true });
const TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".wasm": "application/wasm",
};

const server = http.createServer(async (req, res) => {
  const p = decodeURIComponent(new URL(req.url, "http://l").pathname);
  const api = /^\/api\/bcpss\/family-guide\/([\w-]+)$/.exec(p);
  if (api) {
    res.writeHead(200, { "content-type": "application/json" });
    return res.end(JSON.stringify(await buildFamilyGuide(api[1])));
  }
  let f = join(ROOT, p.endsWith("/") ? `${p}index.html` : p);
  if (!existsSync(f) || statSync(f).isDirectory()) {
    if (/\.[a-z0-9]+$/i.test(p)) f = "";
    else if (p.startsWith("/access-practice-lab/"))
      f = join(ROOT, "access-practice-lab/index.html");
    else if (p.startsWith("/family/bcpss/")) f = join(ROOT, "family/bcpss/index.html");
    else f = "";
  }
  if (!f) {
    res.writeHead(404);
    return res.end();
  }
  res.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream" });
  createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}`;
const LAB = `${base}/access-practice-lab`;

// tools: false where the page is a menu rather than an activity. level: how the page marks the chosen level.
const PAGES = [
  ["lab-reading", `${LAB}/Reading/B?grades=3-5&first=1`, {}],
  ["lab-listening", `${LAB}/Listening/B?grades=6-8&first=1`, {}],
  ["early", `${LAB}/Listening/A?grades=1&first=1`, {}],
  ["reading-room", `${LAB}/reading-room/@lesson?grades=3-5`, {}],
  ["speak", `${LAB}/speak/@speak?grades=3-5`, {}],
  ["write", `${LAB}/write/@write?grades=3-5`, {}],
  ["context-listening", `${LAB}/domain-lab/Listening/g35-scene-assembly?grades=3-5`, {}],
  ["family-skill", `${LAB}/family/practice?skill=Reading&grades=3-5`, { tools: false }],
  ["family-guide", `${base}/family/bcpss/g4-ela-u1?lang=both`, {}],
  ["practice-reading", `${base}/lp/practice/grades-4-5/reading/book-swap-notice/`, {}],
  ["practice-listening", `${base}/lp/practice/grades-4-5/listening/town-project-choice/`, {}],
  ["practice-writing", `${base}/lp/practice/grades-4-5/writing/journey-on-the-map/`, {}],
  ["practice-speaking", `${base}/lp/practice/grades-4-5/speaking/maple-street-map/`, {}],
];
const LEVELS =
  "[data-my-level], input[name=practiceMode], [data-rr-mode]:not([data-rr-mode=together]), input[data-stage]";
const chosen = (page) =>
  page.evaluate(
    (sel) =>
      [...document.querySelectorAll(sel)].findIndex(
        (b) => b.checked || b.getAttribute("aria-pressed") === "true",
      ),
    LEVELS,
  );

const { readFileSync } = await import("node:fs");
const content = (f) =>
  JSON.parse(readFileSync(join(ROOT, "access-practice-lab/content", f), "utf8"));
const lesson =
  content("reading-room/lessons.json").lessons.find((l) => l.gradeCluster === "3-5") ||
  content("reading-room/lessons.json").lessons[0];
const taskOf = (f) =>
  Object.values(content(f))
    .flat()
    .find((t) => t?.id && t?.stages)?.id;
const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7);
const index = content("index.json");
const firstOf = (url) => {
  const [, domain, level, band] = /\/(\w+)\/([ABC])\?grades=([\w-]+)&first=1/.exec(url) || [];
  if (!domain) return url;
  const bandIndex = (index.bands || index)[band];
  const id = (bandIndex.domains || bandIndex)[domain].levels[level].activities[0][0];
  return `${LAB}/${domain}/${level}/${id}?grades=${band}`;
};

const browser = await chromium.launch();
let failed = 0;
for (const [w, h] of [
  [1366, 768],
  [390, 800],
]) {
  const context = await browser.newContext({
    viewport: { width: w, height: h },
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  for (const [name, raw, { tools = true }] of PAGES) {
    if (only && !name.includes(only)) continue;
    const url = firstOf(raw)
      .replace("@lesson", lesson.id)
      .replace("@speak", taskOf("studio/speaking.json"))
      .replace("@write", taskOf("studio/writing.json"));
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on("pageerror", (e) => /web-vitals/.test(e.message) || errors.push(e.message));
    try {
      await page.goto(url);
      await page.evaluate(() => localStorage.setItem("lp:my-level", "l3_4"));
      await page.reload();
      await page.locator(LEVELS).first().waitFor({ state: "attached" });
      assert.equal(await page.locator(LEVELS).count(), 3, "three levels");
      assert.equal(await page.locator("[data-ds3-workbench]").count(), 0, "no generic 3D stage");
      for (const i of [0, 2]) {
        await page.evaluate(([sel, n]) => document.querySelectorAll(sel)[n].click(), [LEVELS, i]);
        await page.waitForFunction(
          (v) => localStorage.getItem("lp:my-level") === v,
          ["l1_2", "", "l5_6"][i],
        );
        await page.waitForFunction(
          ([sel, n]) => {
            const b = document.querySelectorAll(sel)[n];
            return b && (b.checked || b.getAttribute("aria-pressed") === "true");
          },
          [LEVELS, i],
        );
        await page.waitForTimeout(250);
        if (shots)
          await page.screenshot({
            path: `${shots}/${name}-${w}-${["starter", "", "stretch"][i]}.png`,
            fullPage: true,
          });
      }
      await page.goto(url);
      await page.locator(LEVELS).first().waitFor({ state: "attached" });
      assert.equal(await chosen(page), 2, "the level carries to the next visit");
      if (tools) {
        await page.locator(".at-bar").waitFor();
        assert.equal(await page.locator(".at-bar").count(), 1, "one tools bar");
        const first = page.locator(".at-bar [data-tool]").first();
        await first.click();
        await page.locator(".at-drawer").waitFor();
        if (shots) await page.screenshot({ path: `${shots}/${name}-${w}-panel.png` });
        await page.keyboard.press("Escape");
      }
      const over = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      assert.ok(over <= 1, `${over}px of sideways scroll`);
      // Page-level floating buttons can cover any control at some scroll position; measure with the bar in view.
      await page.evaluate(() =>
        (document.querySelector(".at-bar") || document.querySelector(".at-levels"))?.scrollIntoView(
          { block: "center" },
        ),
      );
      await page.addScriptTag({ path: AXE });
      const bad = await page.evaluate(async () =>
        (
          await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] })
        ).violations.map((x) => `${x.id}: ${x.nodes[0].html.slice(0, 140)}`),
      );
      assert.deepEqual(bad, [], "accessible");
      assert.deepEqual(errors, [], "no page errors");
      console.log(`ok   ${w} ${name}`);
    } catch (err) {
      failed++;
      console.log(
        `FAIL ${w} ${name} ${url}\n     ${String(err.message).split("\n").slice(0, 9).join("\n     ")}${errors.length ? `\n     page: ${errors[0]}` : ""}`,
      );
      if (shots) await page.screenshot({ path: `${shots}/FAIL-${name}-${w}.png` }).catch(() => {});
    }
    await page.close();
  }
  await context.close();
}
await browser.close();
server.close();
console.log(failed ? `${failed} failed` : "activity levels: all checks passed");
process.exit(failed ? 1 : 0);

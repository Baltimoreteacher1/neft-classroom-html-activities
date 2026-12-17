#!/usr/bin/env node
/**
 * Bridge City G5 in a real browser: festivals, characters that grow, craft polish.
 *   node tools/access-bridge-city-g5-e2e.mjs                 local server, SHOTS=<dir> keeps screenshots
 * Rules: a festival near its date decorates the city and links to its page; the greeting wall shows only sourced greetings;
 * the festival story plays by keyboard and leaves no Path record; moving up a band shows "remember me?" once; View
 * Transitions start only without reduced motion and only where the browser has them; sound is off by default and a district
 * motif plays only after the learner turned sound on; nothing leaves the device; axe; 390px; zero console errors.
 * A missing browser is a SKIP (exit 0 locally, 1 in CI), never a pass.
 */
import { mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { serveAccess } from "./lib/access-serve.mjs";

let browser;
try {
  const { chromium } = await import("playwright");
  browser = await chromium.launch();
} catch (e) {
  console.warn(`access-bridge-city-g5-e2e: SKIP — no browser (${e.message.split("\n")[0]}).`);
  process.exit(process.env.CI ? 1 : 0);
}
const local = await serveAccess();
const origin = new URL(local.base).origin;
const LAB = `${origin}/access-practice-lab`;
const PILOT = "?pilot=pilot-path";
const SHOTS = process.env.SHOTS || "";
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core"), "utf8");

const failures = [];
const ok = (cond, msg) => {
  console.log(`${cond ? "PASS" : "FAIL"} ${msg}`);
  if (!cond) failures.push(msg);
  return cond;
};
const SEEN = {
  v: 1,
  seen: {
    "city:k-1": true,
    "city:2-3": true,
    "city:4-5": true,
    "city:6-8": true,
    teacher: true,
    family: true,
  },
  found: {},
  side: {},
};
const CITY_KEY = "accessPracticeLab:v1:bridgeCity";
const record = (lines) => ({
  v: 1,
  words: {},
  shown: [],
  home: "",
  sound: false,
  pin: {},
  extra: {},
  bands: lines,
});
const DONE_4_5 = {
  "4-5": {
    start: "2026-10-01",
    done: {
      "s1-01": {
        t: "2026-10-02T10:00:00.000Z",
        path: "strong",
        stage: "independent",
        line: "First, the storm came. Then the bridge broke.",
      },
    },
  },
};

async function session({
  width = 1280,
  reducedMotion = "reduce",
  at,
  city,
  sound = false,
  noVT = false,
} = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion });
  await context.addInitScript(
    ([seen, key, c]) => {
      if (!localStorage.getItem("accessPracticeLab:v1:bcMoments"))
        localStorage.setItem("accessPracticeLab:v1:bcMoments", JSON.stringify(seen));
      if (c && !localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(c));
    },
    [SEEN, CITY_KEY, city ? { ...record(city), sound } : sound ? { ...record({}), sound } : null],
  );
  await context.addInitScript(
    ([noVT]) => {
      window.__vt = 0;
      window.__ctx = 0;
      if (noVT) Document.prototype.startViewTransition = undefined;
      else if (document.startViewTransition) {
        const o = document.startViewTransition.bind(document);
        document.startViewTransition = (cb) => (window.__vt++, o(cb));
      }
      const A = window.AudioContext;
      window.__osc = 0;
      if (A) {
        const mk = A.prototype.createOscillator;
        A.prototype.createOscillator = function (...a) {
          window.__osc++;
          return mk.apply(this, a);
        };
        window.AudioContext = class extends A {
          constructor(...a) {
            super(...a);
            window.__ctx++;
          }
        };
      }
      window.__loading = 0;
      new MutationObserver((ms) =>
        ms.forEach((m) =>
          m.addedNodes.forEach((n) => n.classList?.contains("bc-loading") && window.__loading++),
        ),
      ).observe(document, { childList: true, subtree: true });
    },
    [noVT],
  );
  if (at) await context.clock.install({ time: new Date(at) });
  const page = await context.newPage();
  const log = { errors: [], requests: [] };
  page.on("pageerror", (e) => !/web-vitals/.test(e.message) && log.errors.push(e.message));
  page.on(
    "console",
    (m) =>
      m.type() === "error" &&
      !/favicon|Failed to load resource.*(404)/.test(m.text()) &&
      log.errors.push(m.text()),
  );
  page.on("request", (r) =>
    log.requests.push({ method: r.method(), url: r.url(), body: r.postData() || "" }),
  );
  return { context, page, log };
}
const go = async (page, path) => {
  await page.goto(`${LAB}/path/${path}${PILOT}`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#app h1", { timeout: 30000, state: "attached" });
};
const shot = (page, name) =>
  SHOTS && page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true });
const axe = async (page, label) => {
  await page.evaluate(axeSource);
  const r = await page.evaluate(() =>
    axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }),
  );
  ok(
    r.violations.length === 0,
    `axe has no WCAG 2.2 AA violations on ${label}${r.violations.length ? `: ${r.violations.map((v) => `${v.id} (${v.nodes.length}) ${v.nodes[0].target}`).join("; ")}` : ""}`,
  );
};
const clean = (log, label) => {
  ok(
    !log.errors.length,
    `${label}: zero console errors${log.errors.length ? ` (${log.errors.slice(0, 3).join(" | ")})` : ""}`,
  );
  const bad = log.requests.filter((r) => !r.url.startsWith(origin) && !/^(data|blob):/.test(r.url));
  ok(
    !bad.length,
    `${label}: every request stays on this site${bad.length ? ` (${bad[0].url})` : ""}`,
  );
  ok(
    !log.requests.some(
      (r) => r.method !== "GET" && /bridge|festival|remember/i.test(r.url + r.body),
    ),
    `${label}: nothing is posted`,
  );
};
/** Presses Enter on a focused control, the way a keyboard user does. */
const press = async (page, sel) => {
  await page.locator(sel).first().focus();
  await page.keyboard.press("Enter");
};

// 1. A festival near its date: the city wears it, the page has the story and the wall
{
  const { context, page, log } = await session({ at: "2027-02-04T10:00:00" });
  await go(page, "4-5");
  await page.waitForSelector("[data-bc-fest]", { timeout: 10000 }).catch(() => {});
  ok(
    (await page.locator('[data-bc-fest="lunar-new-year"]').count()) === 1,
    "two days before Lunar New Year the city shows its banner",
  );
  ok(
    (await page.locator('[data-bc-decor="lunar-new-year"] svg').count()) === 1,
    "the city map wears the festival decoration",
  );
  await shot(page, "city-festival");
  await page.locator("[data-bc-fest] a").first().click();
  await page.waitForSelector(".bc-festival h1");
  ok(
    (await page.locator("h1").first().innerText()).includes("Lunar New Year"),
    "the banner opens the festival page",
  );
  const wall = await page.locator(".bc-greeting-text").allInnerTexts();
  ok(
    wall.includes("新年快樂") && wall.some((t) => t.toLowerCase().includes("chúc mừng năm mới")),
    "the wall shows the sourced Chinese and Vietnamese greetings",
  );
  ok(
    (await page.locator(".bc-greeting details").count()) === wall.length,
    "each greeting names its source",
  );
  // the story, by keyboard only
  for (let i = 0; i < 3; i++) await press(page, '[data-bc="next"]');
  await press(page, '[data-bc="answer"][data-v="b"]'); // a wrong answer: a hint, the story waits
  ok(
    (await page.locator("[data-bc-stage] .bc-hint:not([hidden])").count()) === 1,
    "a wrong answer shows a hint and the story waits",
  );
  await press(page, '[data-bc="answer"][data-v="a"]');
  await press(page, '[data-bc="line"][data-v="a"]');
  await press(page, '[data-bc="next"]');
  await press(page, '[data-bc="next"]');
  ok(
    (await page.locator(".bc-mini .bc-done").count()) === 1,
    "the festival story reaches its end by keyboard alone",
  );
  const city = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "{}"), CITY_KEY);
  ok(!Object.keys(city.bands || {}).length, "a festival story leaves no Path record");
  const moments = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("accessPracticeLab:v1:bcMoments")),
  );
  ok(moments.seen["festival:lunar-new-year"] === true, "the story is remembered on this device");
  await shot(page, "festival-page");
  await axe(page, "the festival page");
  clean(log, "festival");
  await context.close();
}
// 2. The wall hides what has no source, and the page never expires
{
  const { context, page, log } = await session({ at: "2027-06-20T10:00:00" });
  await go(page, "4-5/festival/mid-autumn");
  const body = await page.locator("body").innerText();
  ok(
    !body.includes("中秋") && !body.includes("Trung Thu 快"),
    "the Mid-Autumn wall hides greetings that still need a native speaker",
  );
  ok(/still being checked/.test(body), "the wall says so in plain words");
  await go(page, "4-5/festival");
  ok(
    (await page.locator(".bc-fest-list li").count()) === 8,
    "the calendar lists all eight festivals, any day of the year",
  );
  await go(page, "4-5");
  await page.waitForTimeout(700);
  ok(
    (await page.locator("[data-bc-fest]").count()) === 0,
    "far from a festival the city shows no banner",
  );
  clean(log, "calendar");
  await context.close();
}
// 3. Characters that grow
{
  const { context, page, log } = await session({ city: DONE_4_5 });
  await go(page, "6-8");
  await page.waitForSelector("[data-bc-remember]", { timeout: 10000 }).catch(() => {});
  ok(
    (await page.locator("[data-bc-remember]").count()) === 1,
    "moving up to 6-8 shows the remember-me banner",
  );
  await page.locator("[data-bc-remember] a").click();
  await page.waitForSelector(".bc-remember h1");
  ok(
    (await page.locator(".bc-mine").innerText()).includes("the storm came"),
    "Tilo remembers the learner's own earlier sentence",
  );
  ok(
    (await page.locator(".bc-grow-row li").count()) === 20,
    "five friends are drawn at all four ages",
  );
  await shot(page, "remember");
  for (let i = 0; i < 3; i++) await press(page, '[data-bc="next"]');
  await press(page, '[data-bc="answer"][data-v="a"]');
  await page
    .locator("[data-bc-text]")
    .fill(
      "Before, I wrote the first answer I found. Now I check the facts because readers trust a clear source.",
    );
  await press(page, '[data-bc="send"]');
  for (let i = 0; i < 2; i++) await press(page, '[data-bc="next"]');
  ok((await page.locator(".bc-mini .bc-done").count()) === 1, "the remember-me story ends");
  await axe(page, "the remember page");
  await go(page, "6-8");
  await page.waitForTimeout(700);
  ok(
    (await page.locator("[data-bc-remember]").count()) === 0,
    "the banner does not come back once the story was played",
  );
  await go(page, "4-5");
  await page.waitForTimeout(700);
  ok(
    (await page.locator("[data-bc-remember]").count()) === 0,
    "a learner who stays in 4-5 never sees it",
  );
  clean(log, "remember");
  await context.close();
}
// 4. View Transitions
for (const [label, motion, noVT, want] of [
  ["reduced motion", "reduce", false, 0],
  ["full motion", "no-preference", false, 1],
  ["no browser support", "no-preference", true, 0],
]) {
  const { context, page, log } = await session({
    at: "2027-02-04T10:00:00",
    reducedMotion: motion,
    noVT,
  });
  await go(page, "4-5");
  await page.locator("[data-bc-fest] a").first().click();
  await page.waitForSelector(".bc-festival h1");
  const n = await page.evaluate(() => window.__vt);
  ok(want ? n >= want : n === 0, `View Transitions with ${label}: ${n} started`);
  ok((await page.locator(".bc-festival h1").count()) === 1, `navigation works with ${label}`);
  clean(log, `view transitions (${label})`);
  await context.close();
}
// 5. Sound: off by default, a motif only after the learner turned it on
for (const [label, sound] of [
  ["off", false],
  ["on", true],
]) {
  const { context, page, log } = await session({ sound, city: sound ? {} : null });
  await go(page, "4-5");
  await page.locator("h1").first().click(); // the app unlocks audio on the first tap; that is not a motif
  await page.locator(".bc-doors a").first().click();
  await page.waitForTimeout(400);
  const notes = await page.evaluate(() => window.__osc);
  ok(
    sound ? notes >= 2 : notes === 0,
    `sound ${label}: ${notes} motif note(s) played when a district door opens`,
  );
  clean(log, `sound ${label}`);
  await context.close();
}
// 6. Loading is drawn as story art, and 390px reads
{
  const { context, page, log } = await session({ width: 390, at: "2027-02-04T10:00:00" });
  await go(page, "4-5");
  await page.route(
    "**/content/city/festivals.json",
    async (r) => (await new Promise((x) => setTimeout(x, 600)), r.continue()),
  );
  await page.locator("[data-bc-fest] a").first().click();
  await page.waitForSelector(".bc-festival h1");
  ok(
    (await page.evaluate(() => window.__loading)) >= 1,
    "while a Bridge City page loads, the drawn bridge shows",
  );
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  ok(!wide, "390px: no sideways scrolling on the festival page");
  await shot(page, "festival-390");
  await axe(page, "the festival page at 390px");
  clean(log, "390px");
  await context.close();
}
await browser.close();
local.server?.close?.();
if (failures.length) {
  console.error(`\n${failures.length} check(s) failed`);
  process.exit(1);
}
console.log("\nPASS  Bridge City G5 browser checks");
process.exit(0);

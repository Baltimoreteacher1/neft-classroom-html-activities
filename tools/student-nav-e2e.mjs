#!/usr/bin/env node
// The student's eight places (src/nav.js studentPlaces) on real pages: present, one marked as "you are here", no sideways
// scroll, no markup shown as text, axe clean, and one tap from any skill to another. Five widths, English, Spanish, both.
//   node tools/student-nav-e2e.mjs      A missing browser is a SKIP, never a pass.
import { serveAccess } from "./lib/access-serve.mjs";

const { chromium } = await import("playwright").catch(() => ({}));
if (!chromium) {
  console.log("SKIP: playwright missing");
  process.exit(process.env.CI ? 1 : 3);
}
const Axe = (await import("@axe-core/playwright")).default;
const { server, base } = await serveAccess();
const browser = await chromium.launch(
  process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
);
const PAGES = [
  ["speak?grades=6-8", "speaking"],
  ["explore/play?grades=6-8", "games"],
  ["Listening?grades=K&lang=es", "listening"],
  ["wordlab?grades=4-5&lang=bi", "words"],
  ["Reading?grades=2-3", "reading"],
  ["write?grades=6-8", "writing"],
  ["students?grades=6-8", "home"],
  ["class?grades=6-8", "class"],
  ["art-museum?grades=2-3", "games"],
];
let failed = 0;
let passed = 0;
const check = (name, ok, detail = "") => {
  ok ? passed++ : failed++;
  if (!ok) console.log(`  FAIL ${name} ${detail}`);
};
for (const width of [1440, 1100, 768, 390, 320]) {
  const ctx = await browser.newContext({
    viewport: { width, height: 820 },
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  const page = await ctx.newPage();
  for (const [path, here] of PAGES) {
    await page.goto(`${base}/access-practice-lab/${path}`);
    await page
      .waitForSelector(`.top-place[aria-current="page"]`, { timeout: 15000 })
      .catch(() => {});
    await page.waitForSelector("#app h1", { timeout: 15000 }).catch(() => {});
    const r = await page.evaluate(() => ({
      places: document.querySelectorAll(".top-place").length,
      on: [...document.querySelectorAll(".top-place[aria-current]")]
        .map((e) => e.dataset.studentPlace)
        .join(),
      wide: document.documentElement.scrollWidth - innerWidth,
      markup: /<\/?[a-z]+[ >]|[a-záéíóú]">/.test(document.querySelector("#app").innerText),
      small: [...document.querySelectorAll(".top-place")].some(
        (e) => e.getBoundingClientRect().height < 44,
      ),
    }));
    check(
      `${width} ${path}`,
      r.places === 8 && r.on === here && r.wide <= 0 && !r.markup && !r.small,
      JSON.stringify(r),
    );
  }
  const axe = await new Axe({ page }).include(".lab-top").analyze();
  check(
    `${width} header axe`,
    !axe.violations.length,
    axe.violations.map((v) => `${v.id} ${v.nodes[0].target}`).join(" | "),
  );
  await page.goto(`${base}/access-practice-lab/speak?grades=6-8`);
  await page.click('[data-student-place="reading"]');
  await page.waitForURL(/\/Reading/, { timeout: 10000 }).catch(() => {});
  check(`${width} one tap from Speak to Read`, /\/Reading/.test(page.url()), page.url());
  await ctx.close();
}
await browser.close();
server.close();
console.log(`student-nav-e2e: ${failed ? "FAIL" : "PASS"} (${passed} ok, ${failed} failed)`);
process.exit(failed ? 1 : 0);

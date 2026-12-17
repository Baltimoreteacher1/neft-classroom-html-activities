#!/usr/bin/env node
/**
 * Bridge City G3 in a real browser: the time capsule (flag memorable_time_capsule) and My Year / class book (memorable_my_year).
 *   node tools/access-bridge-city-g3-e2e.mjs [--shots <dir>]
 * Checks: a capsule sealed with the clock faked, opened after the season (the finished season is SEEDED into the saved record,
 * not played), keyboard-only sealing, the book and class book printed to PDF on A4 and Letter (page count and no text cut off),
 * axe WCAG 2.2 AA, 390px, no console errors, and a network log that shows nothing leaves the device.
 * A missing browser is a SKIP (exit 0 locally, 1 in CI), never a pass.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { serveAccess } from "./lib/access-serve.mjs";

const args = process.argv.slice(2);
const SHOTS = args.includes("--shots")
  ? args[args.indexOf("--shots") + 1]
  : mkdtempSync(join(tmpdir(), "g3-"));
mkdirSync(SHOTS, { recursive: true });
let browser;
try {
  const { chromium } = await import("playwright");
  browser = await chromium.launch();
} catch (e) {
  console.warn(`access-bridge-city-g3-e2e: SKIP — no browser (${e.message.split("\n")[0]}).`);
  process.exit(process.env.CI ? 1 : 0);
}
const local = await serveAccess();
const origin = new URL(local.base).origin;
const LAB = `${origin}/access-practice-lab`;
const PILOT = "?pilot=pilot-path";
const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core"), "utf8");
const SENTINEL = "Zeppelin7Q";
const failures = [];
let passes = 0;
const ok = (cond, msg) => {
  if (cond) passes++;
  else failures.push(msg);
  console.log(`${cond ? "PASS" : "FAIL"} ${msg}`);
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
const logs = [];

async function device({ width = 1280, at = "2026-09-08T14:00:00-04:00", city } = {}) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    reducedMotion: "no-preference",
    timezoneId: "America/New_York",
    acceptDownloads: true,
  });
  await context.addInitScript(
    ([seen, c]) => {
      if (!localStorage.getItem("accessPracticeLab:v1:bcMoments"))
        localStorage.setItem("accessPracticeLab:v1:bcMoments", JSON.stringify(seen));
      if (c && !localStorage.getItem("accessPracticeLab:v1:bridgeCity"))
        localStorage.setItem("accessPracticeLab:v1:bridgeCity", JSON.stringify(c));
    },
    [SEEN, city || null],
  );
  await context.clock.install({ time: new Date(at) });
  const page = await context.newPage();
  const log = { errors: [], requests: [] };
  if (process.env.DEBUG_G3)
    page.on("console", (m) =>
      console.log("  console:", m.type(), m.text().slice(0, 200), m.location().url),
    );
  page.on("pageerror", (e) => !/web-vitals/.test(e.message) && log.errors.push(e.message));
  page.on(
    "console",
    (m) =>
      m.type() === "error" &&
      !/web-vitals|favicon|Failed to load resource/.test(m.text()) &&
      log.errors.push(m.text()),
  );
  page.on(
    "response",
    (r) =>
      r.status() >= 400 &&
      /\/city\/|bridge-city|keepsakes/.test(r.url()) &&
      log.errors.push(`${r.status()} ${r.url()}`),
  );
  page.on("request", (r) =>
    log.requests.push({ method: r.method(), url: r.url(), body: r.postData() || "" }),
  );
  logs.push(log);
  return { context, page, log };
}
const go = async (page, rest) => {
  await page.goto(`${LAB}/path/4-5${rest ? `/${rest}` : ""}${PILOT}`, {
    waitUntil: "domcontentloaded",
  });
  await page
    .waitForSelector("#app .bc h1", { timeout: 30000, state: "attached" })
    .catch(async (e) => {
      console.log(
        "PAGE DID NOT RENDER:",
        rest,
        (
          await page
            .locator("#app")
            .innerText()
            .catch(() => "")
        ).slice(0, 200),
        logs.at(-1)?.errors.slice(0, 3),
      );
      throw e;
    });
};
async function axe(page, name) {
  await page.addScriptTag({ content: axeSource });
  const found = await page.evaluate(async () =>
    (
      await window.axe.run(document.getElementById("app"), {
        runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
      })
    ).violations.map(
      (v) =>
        `${v.id}: ${v.nodes
          .slice(0, 2)
          .map((n) => n.target.join(" "))
          .join(" | ")}`,
    ),
  );
  ok(!found.length, `axe ${name}${found.length ? ` → ${found.join("; ")}` : ""}`);
}
const fits = async (page, name) =>
  ok(
    (await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 1,
    `no sideways scroll: ${name}`,
  );
const shot = (page, name) => page.screenshot({ path: join(SHOTS, `${name}.png`), fullPage: true });
const hold = (page) =>
  page.evaluate(() => ({
    cap: JSON.parse(localStorage.getItem("accessPracticeLab:v1:bcCapsule") || "{}"),
    city: JSON.parse(localStorage.getItem("accessPracticeLab:v1:bridgeCity") || "{}"),
  }));

/** A learner who finished season 1 on 4-5, written into the saved record (seeded, not played). */
const done = (id, t, line, extra = {}) => [
  id,
  { t, path: "strong", stage: "independent", line, ...extra },
];
const seeded = (lines, shown = [], words = {}) => ({
  v: 1,
  bands: { "4-5": { start: "2026-09-08", done: Object.fromEntries(lines) } },
  words,
  shown,
  home: "",
  sound: false,
  pin: {},
  extra: {},
});
const WORDS = Object.fromEntries(
  ["bridge", "stone", "lantern"].map((w, i) => [
    w,
    {
      w,
      es: ["puente", "piedra", "linterna"][i],
      def: [`about a ${w}`, w],
      pic: ["map", "stone", "lantern"][i],
      ex: `The ${w} is old.`,
      from: "4-5/s1-01",
      met: "2026-09-08T14:00:00Z",
      used: ["2026-09-10"],
      recall: ["2026-09-09", "2026-09-12", "2026-09-19"].map((d) => ({
        t: `${d}T15:00:00Z`,
        ok: true,
        independent: true,
      })),
    },
  ]),
);

// 1. the capsule across a faked season
{
  const { context, page, log } = await device();
  await go(page, "capsule");
  ok(
    await page.locator("[data-ks-seal]").count(),
    "capsule: a new device is asked for one sentence",
  );
  await page.locator("#ksText").focus();
  await page.keyboard.type("Hi");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  ok(
    /at least two words/i.test(await page.locator("[data-ks-note]").innerText()),
    "capsule: a one-word capsule gets a plain message and stays unsealed",
  );
  await page.locator("#ksText").focus();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type(`I like my dog ${SENTINEL}`);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await page.waitForSelector(".ks-sealed", { timeout: 10000 });
  const text = await page.locator("#app").innerText();
  ok(!text.includes(SENTINEL), "capsule: the sealed sentence is not shown again");
  ok(
    JSON.stringify((await hold(page)).cap).includes(SENTINEL),
    "capsule: it is kept on this device",
  );
  const heldCity = (await hold(page)).city;
  ok(
    !JSON.stringify(heldCity).includes(SENTINEL),
    "capsule: it is not in the city record, window or Tilo's facts",
  );
  await shot(page, "capsule-sealed");
  await axe(page, "capsule sealed");
  // The season is seeded into the record and the clock moves to the end of season 1 (20 school days after 2026-09-08).
  await page.evaluate(
    (c) => localStorage.setItem("accessPracticeLab:v1:bridgeCity", JSON.stringify(c)),
    seeded([
      done("s1-01", "2026-09-09T15:00:00Z", "The storm came."),
      done(
        "s1-03",
        "2026-09-14T15:00:00Z",
        "First, the storm came. Then the bridge broke because the river was high, and the people carried stones from the bank.",
      ),
      done("s1-04", "2026-09-15T15:00:00Z", "A sentence written with help.", {
        stage: "supported",
      }),
    ]),
  );
  await context.clock.setSystemTime(new Date("2026-10-07T14:00:00-04:00"));
  await go(page, "capsule");
  await page.waitForSelector(".ks-pair", { timeout: 15000 });
  const opened = await page.locator("#app").innerText();
  ok(
    opened.includes(SENTINEL) && opened.includes("carried stones"),
    "capsule: after the season it opens beside the newest sentence written alone",
  );
  ok(!opened.includes("with help"), "capsule: a sentence written with help is not used");
  ok(
    /because|longer/i.test(await page.locator(".ks-diff").innerText()),
    "capsule: a true difference is named",
  );
  ok(
    !/great|good job|excellent|well done|\blevel\b|points/i.test(opened),
    "capsule: no score and no unearned praise",
  );
  ok(
    (await hold(page)).cap.bands["4-5"].opened["1"]?.line.includes("carried stones"),
    "capsule: the opening is kept so it never changes",
  );
  await shot(page, "capsule-open");
  await axe(page, "capsule open");
  await context.close();
  const small = await device({ width: 390, at: "2026-10-07T14:00:00-04:00" });
  await small.page.addInitScript(() => 0);
  await go(small.page, "capsule");
  await fits(small.page, "capsule form at 390");
  await axe(small.page, "capsule form at 390");
  ok(!log.errors.length, `capsule: no console errors${log.errors[0] ? ` → ${log.errors[0]}` : ""}`);
  await small.context.close();
}

// 2. the capsule with nothing to compare, and the plain no-difference sentence
{
  const { context, page } = await device({
    at: "2026-10-07T14:00:00-04:00",
    city: seeded([done("s1-01", "2026-09-09T15:00:00Z", "ok")]),
  });
  await page.addInitScript(() => 0);
  await page.evaluate(() => 0).catch(() => {});
  await go(page, "capsule");
  await page.evaluate(() =>
    localStorage.setItem(
      "accessPracticeLab:v1:bcCapsule",
      JSON.stringify({
        v: 1,
        bands: { "4-5": { text: "I like my dog today.", t: "2026-09-08T18:00:00Z", opened: {} } },
      }),
    ),
  );
  await page.evaluate(
    (c) => localStorage.setItem("accessPracticeLab:v1:bridgeCity", JSON.stringify(c)),
    seeded([done("s1-01", "2026-09-09T15:00:00Z", "I like my cat today.")]),
  );
  await go(page, "capsule");
  await page.waitForSelector(".ks-pair");
  ok(
    /no difference it can name/i.test(await page.locator("#app").innerText()),
    "capsule: with no real difference the page says so plainly",
  );
  await page.evaluate(
    (c) => localStorage.setItem("accessPracticeLab:v1:bridgeCity", JSON.stringify(c)),
    seeded([done("s1-04", "2026-09-09T15:00:00Z", "helped", { stage: "supported" })]),
  );
  await page.evaluate(() => {
    const c = JSON.parse(localStorage.getItem("accessPracticeLab:v1:bcCapsule"));
    c.bands["4-5"].opened = {};
    localStorage.setItem("accessPracticeLab:v1:bcCapsule", JSON.stringify(c));
  });
  await go(page, "capsule");
  ok(
    /stays sealed/i.test(await page.locator("#app").innerText()) &&
      !(await page.locator(".ks-pair").count()),
    "capsule: with no sentence written alone it stays sealed",
  );
  await context.close();
}

// 3. My Year and the class book, printed on A4 and Letter
const pdfPages = (file) =>
  Number(/Pages:\s+(\d+)/.exec(execFileSync("pdfinfo", [file], { encoding: "utf8" }))[1]);
async function printCheck(page, name, expected) {
  await page.emulateMedia({ media: "print" });
  const sheets = await page.evaluate(() =>
    [...document.querySelectorAll(".ks-page")].map((p) => ({
      w: p.scrollWidth - p.clientWidth,
      text: p.innerText.length,
    })),
  );
  ok(
    sheets.every((s) => s.w <= 1),
    `${name}: nothing is wider than its page`,
  );
  for (const [format, mm] of [
    ["A4", 297],
    ["Letter", 279.4],
  ]) {
    const file = join(SHOTS, `${name}-${format}.pdf`);
    await page.pdf({ path: file, format, printBackground: false });
    ok(
      pdfPages(file) === expected,
      `${name} ${format}: ${expected} pages, one per sheet (got ${pdfPages(file)})`,
    );
    const text = execFileSync("pdftotext", [file, "-"], { encoding: "utf8" });
    ok(
      !/ACCESS Practice Lab|Skip to content|Back to the city/.test(text),
      `${name} ${format}: no site chrome in the print`,
    );
    void mm;
  }
  execFileSync("pdftoppm", [
    "-r",
    "45",
    "-png",
    join(SHOTS, `${name}-Letter.pdf`),
    join(SHOTS, `${name}-Letter`),
  ]);
  await page.emulateMedia({ media: "screen" });
}
{
  const long = (n) =>
    `Sentence ${n}: ${"the river carried the stone to the bank and everyone helped ".repeat(10)}`.slice(
      0,
      600,
    );
  const lines = Array.from({ length: 12 }, (_, i) =>
    done(
      `s1-${String(i + 1).padStart(2, "0")}`,
      `2026-09-${String(9 + i).padStart(2, "0")}T15:00:00Z`,
      long(i),
    ),
  );
  const shown = lines.map(([id]) => `4-5/${id}`);
  const { context, page, log } = await device({
    at: "2026-10-07T14:00:00-04:00",
    city: seeded(lines, shown, WORDS),
  });
  await go(page, "year");
  await page.waitForSelector(".ks-page");
  const count = Number(await page.locator(".ks-book").getAttribute("data-pages"));
  ok(
    count === (await page.locator(".ks-page").count()) && count >= 5,
    `year: ${count} pages, the page count matches the book`,
  );
  ok((await page.locator(".ks-word").count()) === 3, "year: the gold word cards are in the book");
  await shot(page, "year-screen");
  await axe(page, "year");
  await printCheck(page, "year-worst-case", count);
  await context.close();
  ok(!log.errors.length, `year: no console errors${log.errors[0] ? ` → ${log.errors[0]}` : ""}`);
}
{
  const { context, page } = await device();
  await go(page, "classbook");
  await page.waitForSelector(".ks-page");
  const n = await page.locator(".ks-page").count();
  ok(
    n === 5 && /Example class/.test(await page.locator("#app").innerText()),
    "class book: an empty device shows a labelled example class, a cover and one page per student",
  );
  await shot(page, "classbook-screen");
  await axe(page, "class book");
  await printCheck(page, "classbook-demo", n);
  await context.close();
  const long =
    `Sentence: ${"the river carried the stone to the bank and everyone helped ".repeat(10)}`.slice(
      0,
      600,
    );
  const lines = [1, 2, 3].map((i) => done(`s1-0${i}`, `2026-09-1${i}T15:00:00Z`, long));
  const real = await device({
    at: "2026-10-07T14:00:00-04:00",
    city: seeded(
      lines,
      lines.map(([id]) => `4-5/${id}`),
      WORDS,
    ),
  });
  await go(real.page, "classbook");
  await real.page.waitForSelector(".ks-page");
  await printCheck(
    real.page,
    "classbook-real-worst-case",
    await real.page.locator(".ks-page").count(),
  );
  await real.context.close();
  const small = await device({ width: 390 });
  await go(small.page, "year");
  await fits(small.page, "year at 390");
  await go(small.page, "classbook");
  await fits(small.page, "class book at 390");
  await small.context.close();
}

// 4. the city page offers both, and nothing about a learner left the device
{
  const { context, page } = await device({
    city: seeded([done("s1-01", "2026-09-09T15:00:00Z", "ok")]),
  });
  await go(page, "");
  ok(
    (await page.locator('a[href*="/capsule"]').count()) === 1 &&
      (await page.locator('a[href*="/year"]').count()) === 1,
    "city: the capsule and the book are offered",
  );
  await context.close();
}
const sent = logs.flatMap((l) => l.requests);
ok(!sent.some((r) => r.method !== "GET" && r.method !== "HEAD"), "no request carried a body");
ok(
  !sent.some((r) => r.url.includes(SENTINEL) || r.body.includes(SENTINEL)),
  "the sealed sentence is in no request",
);
ok(
  !sent.some((r) => !r.url.startsWith(origin) && !/^(data|blob):/.test(r.url)),
  "nothing was requested outside this site",
);
ok(
  logs.every((l) => !l.errors.length),
  "no console or page errors in any session",
);
writeFileSync(join(SHOTS, "requests.txt"), sent.map((r) => `${r.method} ${r.url}`).join("\n"));
await browser.close();
local.server.close();
console.log(
  `\naccess-bridge-city-g3-e2e: ${passes} passed, ${failures.length} failed (output in ${SHOTS})`,
);
if (failures.length) process.exit(1);

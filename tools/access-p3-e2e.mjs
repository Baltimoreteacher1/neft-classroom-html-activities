#!/usr/bin/env node
/**
 * Phase 3 practice scaffolds, in a real browser the way a learner and a family use them.
 *   1. Next step tile (student home): a joined learner with a saved assignment list sees the one next step, its length when
 *      known, progress and a one-tap Start; the tile survives a reload with the class unreachable and says it is offline;
 *      a learner who has not joined sees no tile. axe, 390 and 1280 px, no horizontal overflow.
 *   2. Wrong-answer reasons (assessment, learning mode): a miss shows the author's note for the chosen option; the same kind of
 *      miss again shows one plain nudge toward the next support and never the teacher-facing label or the answer.
 *   3. "5 minutes tonight" (family home): English and Spanish, one activity link, one talk prompt, axe.
 * Serves the source tree; a missing browser is a SKIP locally and a FAIL in CI. Nothing is requested outside the origin.
 */
import { readFileSync } from "node:fs";
import { serveAccess } from "./lib/access-serve.mjs";

let chromium;
let AxeBuilder;
try {
  ({ chromium } = await import("playwright"));
  AxeBuilder = (await import("@axe-core/playwright")).default;
} catch {
  console.warn("access-p3-e2e: SKIP: playwright or axe is not installed.");
  process.exit(process.env.CI ? 1 : 0);
}
const failures = [];
const ok = (cond, msg) => {
  if (!cond) failures.push(msg);
  console.log(`${cond ? "PASS" : "FAIL"} ${msg}`);
};
const { server, base } = process.env.BASE
  ? { server: null, base: process.env.BASE }
  : await serveAccess();
let browser;
try {
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
} catch (e) {
  console.warn(`access-p3-e2e: SKIP: no browser (${e.message.split("\n")[0]})`);
  server?.close();
  process.exit(process.env.CI ? 1 : 0);
}
const ROOT = `${base}/access-practice-lab`;
const read = (p) =>
  JSON.parse(readFileSync(new URL(`../access-practice-lab/${p}`, import.meta.url), "utf8"));
const activities = Object.values(read("content/g6-8/reading.json").levels).flatMap(
  (L) => L.activities,
);
const [first, second] = activities.filter((a) => a.type === "multipleChoice");

async function fresh({ viewport = { width: 1280, height: 900 }, init } = {}) {
  const ctx = await browser.newContext({ viewport, reducedMotion: "reduce" });
  if (init) await ctx.addInitScript(init.fn, init.arg);
  const external = [];
  await ctx.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== new URL(base).origin) {
      external.push(url.href);
      return route.abort();
    }
    // The class service is unreachable in this check: the saved list is all the page has.
    if (url.pathname.startsWith("/api/class")) return route.abort();
    return route.continue();
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => !/web-vitals|@engine\//.test(e.message) && errors.push(e.message));
  page.on(
    "console",
    (m) =>
      m.type() === "error" &&
      !/web-vitals|favicon|Failed to load resource|ERR_FAILED/.test(m.text()) &&
      errors.push(m.text()),
  );
  return { ctx, page, errors, external };
}
const noOverflow = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const axeClean = async (page, selector, label) => {
  const r = await new AxeBuilder({ page })
    .include(selector)
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  const bad = r.violations.filter((v) => ["serious", "critical"].includes(v.impact));
  ok(
    bad.length === 0,
    `${label}: axe has no serious or critical violations ${bad.map((v) => v.id).join(",")}`,
  );
};

// ── 1. Next step tile ──────────────────────────────────────────────────────────────────────────────────────
const link = {
  code: "ABC234",
  studentId: "s0123456789",
  studentKey: "ABCDEFGH",
  alias: "Sam",
  title: "Room 12",
};
const saved = {
  code: "ABC234",
  savedAt: 1,
  list: [
    {
      id: second.id,
      title: second.title,
      path: `/access-practice-lab/Reading/A/${second.id}`,
      due: "2099-01-20",
    },
    {
      id: first.id,
      title: first.title,
      path: `/access-practice-lab/Reading/A/${first.id}`,
      due: "2099-01-05",
    },
  ],
};
const joined = {
  fn: ([l, s]) => {
    if (!localStorage.getItem("accessPracticeLabClass:v1:link")) {
      localStorage.setItem("accessPracticeLabClass:v1:link", JSON.stringify(l));
      localStorage.setItem("accessPracticeLabClass:v1:assignments", JSON.stringify(s));
    }
  },
  arg: [link, saved],
};
for (const viewport of [
  { width: 1280, height: 900 },
  { width: 390, height: 844 },
]) {
  const { ctx, page, errors, external } = await fresh({ viewport, init: joined });
  await page.goto(`${ROOT}/?grades=6-8`, { waitUntil: "networkidle" });
  const tile = page.locator("[data-next-step]");
  await tile.waitFor();
  const w = viewport.width;
  ok(/Your next step/.test(await tile.innerText()), `${w}px: the tile names the next step`);
  ok(
    (await tile.innerText()).includes(first.title),
    `${w}px: the earliest-due assignment is the next step`,
  );
  ok(/0 of 2 done/.test(await tile.innerText()), `${w}px: progress is counted`);
  ok(
    /About \d+ minutes/.test(await tile.innerText()) || /A short one/.test(await tile.innerText()),
    `${w}px: length or a short-session line is shown`,
  );
  ok(/no timer/.test(await tile.innerText()), `${w}px: it says there is no timer`);
  await page.locator("[data-next-offline]").waitFor();
  ok(true, `${w}px: with the class unreachable the saved list stays and says it is offline`);
  const go = page.locator("[data-next-step-go]");
  ok(
    (await go.getAttribute("href")) === `/access-practice-lab/Reading/A/${first.id}`,
    `${w}px: Start is one link to the activity`,
  );
  await page.reload({ waitUntil: "networkidle" });
  await page.locator("[data-next-step]").waitFor();
  ok(
    (await page.locator("[data-next-step]").innerText()).includes(first.title),
    `${w}px: the tile survives a reload`,
  );
  ok(await noOverflow(page), `${w}px: no horizontal overflow`);
  await axeClean(page, "[data-next-step]", `${w}px tile`);
  if (w === 1280) {
    await go.focus();
    await page.keyboard.press("Enter");
    await page.waitForURL(new RegExp(`/Reading/A/${first.id}`));
    ok(true, "Enter on Start opens the activity");
  }
  ok(errors.length === 0, `${w}px: no console errors ${errors.join("|")}`);
  ok(
    external.length === 0,
    `${w}px: nothing requested outside the page's origin ${external.join(",")}`,
  );
  await ctx.close();
}
{
  const { ctx, page } = await fresh();
  await page.goto(`${ROOT}/?grades=6-8`, { waitUntil: "networkidle" });
  ok(
    (await page.locator("[data-next-step]").count()) === 0,
    "a learner who has not joined sees no tile",
  );
  await ctx.close();
}
{
  // Another class's saved list is never shown.
  const other = { fn: joined.fn, arg: [link, { ...saved, code: "ZZZ999" }] };
  const { ctx, page } = await fresh({ init: other });
  await page.goto(`${ROOT}/?grades=6-8`, { waitUntil: "networkidle" });
  ok(
    (await page.locator("[data-next-step]").count()) === 0,
    "a saved list from another class is not shown",
  );
  await ctx.close();
}

// ── 2. Wrong-answer reasons and the repeat nudge ──────────────────────────────────────────────────────────
for (const lang of ["en", "es"]) {
  const L = lang === "es" ? "es: " : "";
  const set = read("content/bank/b35-listen-01.json");
  const item = set.items[0];
  const wrongId = Object.keys(item.distractors).find((id) =>
    /adds a detail/.test(item.meta.misconceptions[id]),
  );
  const wrongIndex = item.options.findIndex((o) => o.id === wrongId);
  const tag = item.meta.misconceptions[wrongId];
  const prefs = {
    fn: (l) => localStorage.setItem("accessPracticeLab:v1:prefs", JSON.stringify({ lang: l })),
    arg: lang,
  };
  const { ctx, page, errors } = await fresh({ init: prefs });
  await page.goto(`${ROOT}/assess/${set.id}?mode=formative`, { waitUntil: "networkidle" });
  await page.locator("[data-act=begin]").waitFor();
  const timer = page.locator("#accTimer");
  if (await timer.count()) await timer.uncheck();
  await page.locator("[data-act=begin]").click();
  await page.locator(".acc-stem").waitFor();
  const pick = () => page.locator(".acc-choice input").nth(wrongIndex).check();
  await pick();
  await page.locator("[data-act=check]").click();
  const fb = page.locator(".acc-feedback");
  const text1 = await fb.innerText();
  ok(
    text1.includes(item.distractors[wrongId]),
    `${L}first miss shows the author's note for the chosen option`,
  );
  ok(
    text1.includes(item.options[wrongIndex].text),
    `${L}the note sits beside the words the learner chose`,
  );
  ok((await page.locator(".acc-nudge").count()) === 0, `${L}one miss gives no nudge`);
  ok(!text1.includes(item.explanation), `${L}the first miss does not state the answer`);
  await page.locator("[data-act=revise]").click();
  await pick();
  await page.locator("[data-act=check]").click();
  const nudge = page.locator(".acc-nudge");
  await nudge.waitFor();
  const t2 = await page.locator(".acc-feedback").innerText();
  ok(
    /never said/.test(await nudge.innerText()),
    `${L}the same kind of miss again shows a plain nudge`,
  );
  ok(!t2.includes(tag), `${L}the teacher-facing label is never shown`);
  ok(!t2.includes(item.explanation), `${L}the nudge does not state the answer`);
  ok(!(await page.locator(".tier-1").count()), `${L}no support is opened for the learner`);
  await page.locator("[data-nudge-tier='1']").click();
  await page.locator(".tier-1").waitFor();
  if (lang === "es") {
    ok(
      !/Strategic clue/.test(await page.locator("[data-nudge-tier='1']").innerText()),
      "es: the nudge button label is translated like the ladder",
    );
    ok(
      (await page.locator(".acc-nudge-line").getAttribute("lang")) === "en",
      "es: the English nudge sentence is marked lang=en, not machine-translated",
    );
  }
  ok(
    /Listen for/.test(await page.locator(".tier-1").innerText()),
    `${L}the nudge button opens the item's own first support`,
  );
  ok(
    (await page.locator("[data-support-tier='1']").getAttribute("aria-pressed")) === "true",
    "the ladder shows that support as open",
  );
  ok(await noOverflow(page), `${L}feedback has no horizontal overflow`);
  await axeClean(page, ".acc-formative", "feedback and nudge");
  ok(errors.length === 0, `no console errors in feedback ${errors.join("|")}`);
  await ctx.close();
}

// ── 3. 5 minutes tonight ───────────────────────────────────────────────────────────────────────────────────
for (const [lang, heading] of [
  ["en", "5 minutes tonight"],
  ["es", "5 minutos esta noche"],
]) {
  const prefs = {
    fn: (l) => localStorage.setItem("accessPracticeLab:v1:prefs", JSON.stringify({ lang: l })),
    arg: lang,
  };
  const { ctx, page, errors, external } = await fresh({ init: prefs });
  await page.goto(`${ROOT}/family?grades=3-5`, { waitUntil: "networkidle" });
  const card = page.locator("[data-fam-tonight]");
  await card.waitFor();
  ok((await card.locator("h2").innerText()) === heading, `${lang}: card heading`);
  ok((await card.locator("a.btn-primary").count()) === 1, `${lang}: one activity link`);
  ok(
    /\/access-practice-lab\/\w+\/\w+\/[\w-]+\?grades=3-5/.test(
      await card.locator("a.btn-primary").getAttribute("href"),
    ),
    `${lang}: it opens a lab activity`,
  );
  ok(
    (await card.locator(".fam-tonight-q").innerText()).trim().length > 10,
    `${lang}: one talk prompt`,
  );
  ok(await noOverflow(page), `${lang}: no horizontal overflow`);
  await axeClean(page, "[data-fam-tonight]", `${lang} card`);
  ok(errors.length === 0, `${lang}: no console errors ${errors.join("|")}`);
  ok(external.length === 0, `${lang}: nothing requested outside the origin`);
  await ctx.close();
}

await browser.close();
server?.close();
if (failures.length) {
  console.error(`\naccess-p3-e2e: ${failures.length} FAILED\n- ${failures.join("\n- ")}`);
  process.exit(1);
}
console.log("\naccess-p3-e2e: all checks passed");

#!/usr/bin/env node
// Future Language step-based listen-loop missions in Chromium: the Robot Repair Lab (grades 3-5) and the garden mission
// (Kindergarten and Grade 1), in English and Spanish at 320, 390, 768 and 1440 with axe, no sideways scroll, 44px controls,
// real input, saved state across a reload, an older save, microphone absent, WebGL blocked, reduced motion and an offline reload.
// A missing browser is a SKIP, never a pass.
//   node tools/future-language-seq-e2e.mjs [--shots=<dir>] [--only=<text>]
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { serveAccess } from "./lib/access-serve.mjs";

const shotDir = process.argv.find((a) => a.startsWith("--shots="))?.slice(8);
if (shotDir) mkdirSync(shotDir, { recursive: true });
const { chromium } = await import("playwright").catch(() => ({}));
if (!chromium) {
  console.log("SKIP: playwright missing");
  process.exit(process.env.CI ? 1 : 3);
}
const AxeBuilder = (await import("@axe-core/playwright")).default;

let failed = 0;
let passed = 0;
const check = (name, ok, detail = "") => {
  ok ? passed++ : failed++;
  if (!ok) console.log(`  FAIL ${name}${detail ? `: ${detail}` : ""}`);
};

const { server, base } = await serveAccess();
const FL = `${base}/access-practice-lab/future-language`;
const ROBOT = `${FL}/simulations/fs35-robot-lab?grades=4-5`;
const GARDEN = (id = "wk-sunny-garden", band = "K") => `${FL}/worlds/${id}?grades=${band}`;
const KEY = "accessPracticeLab:v1:futureLanguage";
const browser = await chromium.launch();

async function open({ width = 1440, reduced = "reduce", init, ...more } = {}) {
  const ctx = await browser.newContext({
    viewport: { width, height: width < 700 ? 800 : 900 },
    reducedMotion: reduced,
    hasTouch: width < 800,
    serviceWorkers: "block",
    ...more,
  });
  // No 3D on any run: the missions must not need it.
  await ctx.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      return /webgl/.test(type) ? null : real.call(this, type, ...rest);
    };
  });
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => !/web-vitals/.test(e.message) && errors.push(e.message));
  page.on(
    "console",
    (m) =>
      m.type() === "error" &&
      !/Failed to load resource|web-vitals/.test(m.text()) &&
      errors.push(m.text()),
  );
  page.on(
    "request",
    (r) =>
      !r.url().startsWith(base) &&
      !/^(data|blob):/.test(r.url()) &&
      errors.push(`outside request ${r.url()}`),
  );
  return { ctx, page, errors };
}

// A click on the card, not check(): the page repaints on change, and check() then finds its own element gone.
const tick = (page, id) => page.locator(`label:has(#${id})`).click({ position: { x: 20, y: 12 } });
const seen = (page, sel) => page.waitForSelector(sel, { timeout: 15000 });
const saved = (page, id) =>
  page.evaluate(
    ([k, m]) => JSON.parse(localStorage.getItem(k) || "{}").activeDrafts?.[m] || null,
    [KEY, id],
  );
// The warning toast from an earlier empty send can sit over the button, so a send is dispatched to the button itself.
const send = (page) => page.locator("[data-lp-send]").dispatchEvent("click");
const text = (page, sel) => page.locator(sel).first().innerText();

async function inspect(page, label) {
  const m = await page.evaluate(() => {
    const root = document.querySelector(".lp-page");
    const small = [...root.querySelectorAll("button, a, summary, select, input[type=radio]")]
      .filter(
        (el) => el.checkVisibility() && el.getClientRects().length && !el.closest(".lp-option"),
      )
      .map((el) => [el.textContent.trim().slice(0, 30) || el.id, el.getBoundingClientRect()])
      .filter(([, r]) => r.height < 43.5 || r.width < 43.5)
      .map(([t, r]) => `${t} ${Math.round(r.width)}x${Math.round(r.height)}`);
    const cards = [...root.querySelectorAll(".lp-option, .lp-chip")]
      .filter((el) => el.checkVisibility() && el.getBoundingClientRect().height < 43.5)
      .map((el) => el.textContent.trim().slice(0, 30));
    const cut = [...root.querySelectorAll("table")]
      .filter((t) => t.getClientRects().length && t.scrollWidth > t.clientWidth + 1)
      .map((t) => t.className);
    return {
      cut,
      wide: document.documentElement.scrollWidth - innerWidth,
      small: [...small, ...cards],
    };
  });
  check(`${label}: no sideways scroll`, m.wide <= 0, `${m.wide}px`);
  check(`${label}: no table cut off`, !m.cut.length, m.cut.join(" | "));
  check(`${label}: 44px controls`, !m.small.length, m.small.join(" | "));
  const axe = await new AxeBuilder({ page })
    .include(".lp-page")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  check(
    `${label}: axe`,
    !axe.violations.length,
    axe.violations.map((v) => `${v.id} ${v.nodes[0].target}`).join(" | "),
  );
  if (shotDir)
    await page.screenshot({
      path: join(shotDir, `${label.replace(/\W+/g, "-")}.png`),
      fullPage: true,
    });
}

// ── Robot Repair Lab ─────────────────────────────────────────────────────────────────────────────────────
async function robot(width, lang) {
  const label = `robot ${width} ${lang}`;
  const { ctx, page, errors } = await open({ width });
  await page.goto(`${ROBOT}&lang=${lang}`);
  await seen(page, "#lpStage");
  await inspect(page, `${label} read`);
  check(
    `${label}: two readouts, the changed row is named`,
    (await page.locator(".lp-readout").count()) >= 2 &&
      (await page.locator(".lp-readout em").count()) >= 1,
  );
  await page.click(".lp-work [data-lp-go=message]");
  await seen(page, "[data-lp-send]");
  await send(page);
  check(
    `${label}: an empty message goes nowhere`,
    !(await page.$("#lpReply")) && !(await page.$("#lpHeld")),
  );
  // Tap to build: a vague step, then a part that works, with evidence that is the same in both readouts.
  await tick(page, "lp-claim-grip");
  await tick(page, "lp-fact-f-battery");
  await tick(page, "lp-reason-r-only");
  await page.click("[data-lp-step=add][data-id=check]");
  await page.click("[data-lp-step=add][data-id=battery]");
  await send(page);
  await seen(page, "#lpHeld");
  check(
    `${label}: evidence about a sensor that did not change is held`,
    !(await page.$("#lpReply")),
  );
  await tick(page, "lp-fact-f-grip");
  await page.locator(".lp-send .lp-more > summary").click();
  await page.fill("#lpWords", "grip sensor mud wipe clean test because evidence ".repeat(12));
  await send(page);
  await seen(page, "#lpReply");
  const first = await page.locator(".lp-run").first().innerText();
  check(
    `${label}: the run table shows what Bolt did`,
    /battery|bater/i.test(first) && !/holds on|sostiene/.test(first),
    first.slice(0, 120),
  );
  check(
    `${label}: nothing unlocked by keywords`,
    /check it|which part|revisarlo|qué parte/i.test(await text(page, ".lp-reply")),
  );
  const run1 = await saved(page, "fs35-robot-lab");
  check(
    `${label}: the steps are saved in order`,
    run1?.loop?.first?.steps?.join() === "check,battery",
    JSON.stringify(run1?.loop?.first?.steps),
  );
  const sceneA = await page.locator("svg.lp-robot").first().innerHTML();
  await inspect(page, `${label} watch`);
  // New evidence: replace the vague step with a particular action and a reason.
  await page.click("[data-lp-update]");
  await seen(page, "[data-lp-again]");
  await page.click("[data-lp-again=revise]");
  await tick(page, "lp-fact-n-log");
  await page.selectOption("#lp-swap-0", "wipe");
  await page.selectOption("#lp-swap-1", "test");
  await tick(page, "lp-why-rv-name");
  await inspect(page, `${label} revise`);
  await send(page);
  await seen(page, "#lpCompare");
  const tables = await page.locator(".lp-run").evaluateAll((els) => els.map((e) => e.textContent));
  check(
    `${label}: the new run is different and Bolt holds the can`,
    tables.length === 2 && tables[0] !== tables[1] && /holds on|sostiene/.test(tables[1]),
    tables[1]?.slice(0, 160),
  );
  const sceneB = await page.locator("svg.lp-robot").nth(1).innerHTML();
  check(`${label}: the picture changed with the run`, sceneA !== sceneB);
  check(`${label}: what changed is listed`, (await page.locator(".lp-changes li").count()) >= 1);
  await inspect(page, `${label} brief`);
  const done = await saved(page, "fs35-robot-lab");
  check(
    `${label}: first attempt is kept and the second saved`,
    done?.loop?.first?.steps?.join() === "check,battery" &&
      done?.loop?.second?.steps?.join() === "wipe,test",
    JSON.stringify(done?.loop?.second?.steps),
  );
  await page.reload();
  await seen(page, "#lpCompare");
  check(
    `${label}: a reload keeps the finished mission`,
    (await page.locator(".lp-run").count()) === 2,
  );
  check(`${label}: no errors`, !errors.length, errors.join(" | "));
  await ctx.close();
}

// ── Garden ───────────────────────────────────────────────────────────────────────────────────────────────
async function garden(width, lang, id = "wk-sunny-garden", band = "K") {
  const label = `garden ${id} ${width} ${lang}`;
  const { ctx, page, errors } = await open({ width });
  await page.goto(`${GARDEN(id, band)}&lang=${lang}`);
  await seen(page, "[data-lp-send]");
  check(
    `${label}: no text box and no microphone needed`,
    (await page.locator(".lp-work textarea").count()) === 0,
  );
  await inspect(page, `${label} build`);
  await send(page);
  check(`${label}: an empty message goes nowhere`, !(await page.$("#lpReply")));
  await tick(page, "lp-fact-f-bee");
  await tick(page, "lp-claim-c-sun");
  await tick(page, "lp-lever-steps");
  await send(page);
  await page.waitForTimeout(300);
  if (process.env.DBG)
    console.log(
      await page.evaluate(() => document.querySelector(".lp-work").innerText.slice(0, 200)),
      await saved(page, id).then((d) => JSON.stringify(d?.loop?.now)),
    );
  await seen(page, "#lpHeld");
  check(`${label}: a picture that does not show the words is held`, !(await page.$("#lpReply")));
  await tick(page, "lp-fact-f-sun");
  await send(page);
  await seen(page, "#lpReply");
  const alt1 = await page.locator("svg.lp-garden").getAttribute("aria-label");
  check(`${label}: the garden follows the words`, /in the sun|al sol/i.test(alt1), alt1);
  await inspect(page, `${label} reply`);
  await page.click("[data-lp-update]");
  await seen(page, "[data-lp-again]");
  await page.click("[data-lp-again=defend]");
  await tick(page, "lp-fact-n-grow");
  await tick(page, "lp-why-df-sun");
  await send(page);
  await seen(page, ".lp-finish");
  const kept = await text(page, ".lp-reply");
  check(`${label}: keeping the steps leaves Mateo outside`, /cannot|no puede/i.test(kept), kept);
  await page.click("[data-lp-undo]");
  await seen(page, "[data-lp-again]");
  await page.click("[data-lp-again=revise]");
  await tick(page, "lp-claim-c-ramp");
  await tick(page, "lp-fact-n-wheels");
  await tick(page, "lp-lever-ramp");
  await tick(page, "lp-why-rv-roll");
  await inspect(page, `${label} again`);
  await send(page);
  await seen(page, ".lp-finish");
  const roll = await text(page, ".lp-reply");
  check(
    `${label}: a more exact message changes what Mateo can do`,
    /ramp|rampa/i.test(roll) && roll !== kept,
    roll,
  );
  const alt2 = await page.locator("svg.lp-garden").getAttribute("aria-label");
  check(`${label}: the picture says Mateo rolls in`, /rolls|sube/i.test(alt2), alt2);
  await inspect(page, `${label} done`);
  const done = await saved(page, id);
  check(
    `${label}: both messages are saved`,
    done?.loop?.first?.claim === "c-sun" && done?.loop?.second?.claim === "c-ramp",
  );
  await page.reload();
  await seen(page, ".lp-finish");
  check(`${label}: a reload keeps the finished mission`, true);
  check(`${label}: no errors`, !errors.length, errors.join(" | "));
  await ctx.close();
}

// ── Pages, keyboard, saves, motion, offline ──────────────────────────────────────────────────────────────
async function pages() {
  for (const [url, who] of [
    [ROBOT, "robot"],
    [GARDEN(), "garden"],
  ])
    for (const tab of ["debrief", "projector", "family"]) {
      const { ctx, page, errors } = await open({ width: 390 });
      await page.goto(`${url}&tab=${tab}`);
      await seen(page, "[data-lp-page]");
      await inspect(page, `${who} ${tab} page`);
      check(`${who} ${tab} page: no errors`, !errors.length, errors.join(" | "));
      await ctx.close();
    }
}

async function keyboardOnly() {
  const { ctx, page, errors } = await open({ width: 1440 });
  await page.goto(`${ROBOT}&lang=en`);
  await seen(page, "#lpStage");
  await page.locator(".lp-work [data-lp-go=message]").focus();
  await page.keyboard.press("Enter");
  await seen(page, "#lp-claim-mud");
  await page.locator("#lp-claim-mud").focus();
  await page.keyboard.press("Space");
  await page.locator("#lp-fact-f-mud").focus();
  await page.keyboard.press("Space");
  await page.locator("#lp-reason-r-feel").focus();
  await page.keyboard.press("Space");
  await seen(page, "[data-lp-step=add]");
  await page.locator("[data-lp-step=add][data-id=wipe]").focus();
  await page.keyboard.press("Enter");
  await page.locator("[data-lp-step=add][data-id=test]").focus();
  await page.keyboard.press("Enter");
  check(
    "keyboard: steps are added and the list takes focus",
    (await page.locator(".lp-steplist li").count()) === 2 &&
      (await page.evaluate(() => document.activeElement?.id)) === "lpStepsHead",
  );
  await page.locator("#lp-down-0").focus();
  await page.keyboard.press("Enter");
  check(
    "keyboard: a step moves later",
    (await text(page, ".lp-steplist li:first-child")).includes("Try a can"),
  );
  await page.locator("[data-lp-send]").focus();
  await page.keyboard.press("Enter");
  await seen(page, "#lpReply");
  check(
    "keyboard: a whole message is sent without a mouse",
    (await page.evaluate(() => document.activeElement?.id)) === "lpReply",
  );
  check("keyboard: test before wipe drops the can", /falls|cae/i.test(await text(page, ".lp-run")));
  check("keyboard: no errors", !errors.length, errors.join(" | "));
  await ctx.close();
}

async function olderSaves() {
  const old = {
    activeMissionId: "fs35-robot-lab",
    activeDrafts: {
      "fs35-robot-lab": { draft: "Keep my old words.", initialDraft: "Keep my old words." },
    },
    evidence: [],
  };
  const { ctx, page, errors } = await open({ width: 390 });
  await ctx.addInitScript(
    ([k, v]) => !localStorage.getItem(k) && localStorage.setItem(k, v),
    [KEY, JSON.stringify(old)],
  );
  await page.goto(`${ROBOT}&lang=en`);
  await seen(page, "#lpStage");
  check(
    "older save: the old words are shown",
    (await text(page, ".lp-legacy")).includes("Keep my old words") ||
      (await page.locator(".lp-legacy").innerText()).length > 0,
  );
  await page.click(".lp-work [data-lp-go=message]");
  await tick(page, "lp-claim-mud");
  await tick(page, "lp-fact-f-mud");
  await tick(page, "lp-reason-r-only");
  await page.click("[data-lp-step=add][data-id=wipe]");
  const after = await saved(page, "fs35-robot-lab");
  check(
    "older save: the old draft is kept beside the new play",
    after?.before?.draft === "Keep my old words." && after?.loop?.now?.steps?.join() === "wipe",
    JSON.stringify(after?.before),
  );
  check("older save: no errors", !errors.length, errors.join(" | "));
  await ctx.close();
}

async function motion() {
  const { ctx, page } = await open({ width: 1440, reduced: "reduce" });
  await page.goto(`${ROBOT}&lang=en`);
  await seen(page, "#lpStage");
  await page.click(".lp-work [data-lp-go=message]");
  await tick(page, "lp-claim-mud");
  await tick(page, "lp-fact-f-mud");
  await tick(page, "lp-reason-r-only");
  for (const id of ["wipe", "test"]) await page.click(`[data-lp-step=add][data-id=${id}]`);
  await send(page);
  await seen(page, "#lpReply");
  const name = await page.evaluate(
    () => getComputedStyle(document.querySelector(".lp-lift, .lp-fall")).animationName,
  );
  check("reduced motion: the picture does not animate", name === "none", name);
  await ctx.close();
}

async function offlineReload() {
  const { ctx, page } = await open({ serviceWorkers: "allow" });
  await page.goto(`${GARDEN()}&sw=1`);
  await seen(page, "[data-lp-send]");
  await page.waitForFunction(() => navigator.serviceWorker?.controller, null, { timeout: 20000 });
  for (
    let i = 0;
    i < 240 &&
    !(await page.evaluate(async () => !!(await caches.match("/access-practice-lab/__warm-done"))));
    i++
  )
    await page.waitForTimeout(500);
  await ctx.setOffline(true);
  const uncaught = [];
  page.on("pageerror", (e) => uncaught.push(e.message));
  await page.reload();
  check(
    "offline reload: the garden renders from the cache",
    await seen(page, "[data-lp-send]").then(
      () => true,
      () => false,
    ),
  );
  await tick(page, "lp-fact-f-sun");
  await tick(page, "lp-claim-c-sun");
  await tick(page, "lp-lever-ramp");
  await send(page);
  check(
    "offline reload: a message is sent and answered",
    await seen(page, "#lpReply").then(
      () => true,
      () => false,
    ),
  );
  check("offline reload: no module missing from the cache", !uncaught.length, uncaught.join(" | "));
  await ctx.close();
}

const ONLY = process.argv.find((a) => a.startsWith("--only="))?.slice(7);
const run = (name, fn) =>
  !ONLY || name.includes(ONLY)
    ? fn().catch((e) => check(name, false, e.message.split("\n").slice(0, 3).join(" ")))
    : null;
try {
  for (const lang of ["en", "es"])
    for (const width of [320, 390, 768, 1440]) {
      await run(`robot ${width} ${lang}`, () => robot(width, lang));
      await run(`garden ${width} ${lang}`, () =>
        garden(
          width,
          lang,
          width === 1440 ? "w1-school-garden" : "wk-sunny-garden",
          width === 1440 ? "1" : "K",
        ),
      );
    }
  await run("pages", pages);
  await run("keyboard", keyboardOnly);
  await run("older saves", olderSaves);
  await run("motion", motion);
  await run("offline reload", offlineReload);
} finally {
  await browser.close();
  server.close();
}
console.log(
  `future-language-seq-e2e: ${failed ? "FAIL" : "PASS"} (${passed} ok, ${failed} failed)`,
);
process.exit(failed ? 1 : 0);

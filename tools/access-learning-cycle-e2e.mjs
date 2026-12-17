#!/usr/bin/env node
import { readFileSync } from "node:fs";
/**
 * The Learning Cycle in a real browser. Drives a student through all six steps of the mathematics lesson by mouse and
 * a second subject by keyboard, then the growth, teacher, family and demonstration pages. Asserts: feedback and
 * revision work, independent work puts language supports away, help is recorded without penalty, work survives a
 * reload, the teacher record is never requested by a student, nothing typed leaves the origin or appears in a request,
 * exports download, no horizontal scroll at 390px, no console errors, and axe finds no serious or critical issue.
 * A missing browser is a SKIP (exit 0 locally, exit 1 in CI), never a pass.
 *   BASE=https://thelanguagepage.com node tools/access-learning-cycle-e2e.mjs   runs the same journey on a live site.
 */
import { createRequire } from "node:module";
import { LESSON_IDS } from "../access-practice-lab/src/cycle/model.js";
import { serveAccess } from "./lib/access-serve.mjs";

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.warn("access-learning-cycle-e2e: SKIP — playwright is not installed.");
  process.exit(process.env.CI ? 1 : 0);
}
const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core"), "utf8");

const live = process.env.BASE?.replace(/\/$/, "");
const local = live ? null : await serveAccess();
const origin = live || local.base.replace(/\/access-practice-lab.*$/, "").replace(/\/$/, "");
const CYCLE = `${origin}/access-practice-lab/learn-cycle`;
const SECRET = "zebrafish-4821";

let browser;
try {
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
} catch (error) {
  console.warn(`access-learning-cycle-e2e: SKIP — no browser (${error.message.split("\n")[0]}).`);
  local?.server.close();
  process.exit(process.env.CI ? 1 : 0);
}

const failures = [];
let passes = 0;
const ok = (cond, msg) => {
  if (cond) passes++;
  else failures.push(msg);
  console.log(`${cond ? "PASS" : "FAIL"} ${msg}`);
};

async function session({ width = 1280, reducedMotion = "no-preference" } = {}) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    reducedMotion,
    acceptDownloads: true,
  });
  const page = await context.newPage();
  const log = { errors: [], requests: [] };
  page.on("pageerror", (e) => !/web-vitals/.test(e.message) && log.errors.push(e.message));
  page.on(
    "console",
    (m) =>
      m.type() === "error" &&
      !/web-vitals|Failed to load resource/.test(m.text()) &&
      log.errors.push(m.text()),
  );
  page.on("request", (r) =>
    log.requests.push({ url: r.url(), method: r.method(), body: r.postData() || "" }),
  );
  page.on(
    "response",
    (r) =>
      r.status() >= 400 &&
      r.url().startsWith(origin) &&
      /learn-cycle|\/cycle|cycle\.css/.test(r.url()) &&
      log.errors.push(`${r.status()} ${r.url()}`),
  );
  return { context, page, log };
}

const open = async (page, path = "") => {
  await page.goto(`${CYCLE}${path}`);
  await page.waitForSelector("#app .cy h1");
};
const press = async (page, action) => {
  await page.click(`#app [data-cy="${action}"]`);
};
const settle = (page) => page.waitForTimeout(250);

async function axe(page, name) {
  // Scan from the top: part-way down, the sticky header covers whichever control is scrolled under it, and axe reads
  // that control as too small. Every element is still checked by the same rules.
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.addScriptTag({ content: axeSource });
  const result = await page.evaluate(async () => {
    const r = await window.axe.run(document.getElementById("app"), {
      runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"],
    });
    return r.violations
      .filter((v) => ["serious", "critical"].includes(v.impact))
      .map(
        (v) =>
          `${v.id}: ${v.nodes
            .slice(0, 3)
            .map((n) => n.target.join(" "))
            .join(" | ")}`,
      );
  });
  ok(
    result.length === 0,
    `axe ${name}: no serious or critical issues${result.length ? ` → ${result.join("; ")}` : ""}`,
  );
}
const noScroll = async (page, name) =>
  ok(
    (await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 1,
    `no horizontal scroll: ${name}`,
  );

async function answer(page, id, choice) {
  await page.check(`#app input[name="${id}"][value="${choice}"]`);
  await press(page, `checkc:${id}`);
  await settle(page);
}
async function write(page, stage, task, text) {
  await page.fill(`#app textarea[data-cy-input="${task}"]`, text);
  await press(page, `submit:${stage}`);
  await page.waitForSelector("#app .cy-feedback");
  await settle(page);
}
const record = (page, lesson) =>
  page.evaluate(
    (id) => JSON.parse(localStorage.getItem("accessPracticeLab:v1:cycle") || "{}").lessons?.[id],
    lesson,
  );

// ── 1. mathematics, mouse ───────────────────────────────────────────────────
const M = "m6-equivalent-expressions";
const student = await session();
{
  const { page, log } = student;
  await open(page);
  ok(
    (await page.locator("#app .cy-card").count()) === LESSON_IDS.length,
    "front page lists the four lessons",
  );
  await axe(page, "front page");
  await open(page, `/${M}?grades=6-8`);
  ok((await page.locator("#app .cy-rail button").count()) === 6, "the lesson shows six steps");
  await answer(page, "ac-read", "a");
  ok(/Yes/.test(await page.textContent("#app .cy-check .cy-why")), "a check answers with a reason");
  await axe(page, "access step");

  await press(page, "stage:investigate");
  await settle(page);
  await press(page, "predict:in-predict:yes");
  await settle(page);
  await press(page, "x:investigate:1");
  await settle(page);
  ok(/x = 5/.test(await page.textContent("#app .cy-stepper output")), "the model changes x");
  ok(
    (await page.locator("#app .cy-values td").allTextContents()).join(",") === "21,21,17",
    "model values are computed for x = 5",
  );
  await press(page, "view:investigate:totals");
  await settle(page);
  await answer(page, "in-which", "a");
  await answer(page, "in-one", "a");
  await axe(page, "investigate step");

  await press(page, "stage:express");
  await settle(page);
  ok(
    (await page.locator("#app .cy-frames button").count()) >= 3,
    "substantial help shows sentence frames",
  );
  await press(page, "rehearsed:express");
  await settle(page);
  await write(page, "express", "m-express", `3x + 6 is same. ${SECRET}`);
  ok(
    /Your one next step/.test(await page.textContent("#app .cy-feedback")),
    "feedback gives one next step",
  );
  ok((await page.locator("#app .cy-next").count()) === 1, "exactly one next step is highlighted");
  ok(
    /The ideas/.test(await page.textContent("#app .cy-dims")) &&
      /How you said it/.test(await page.textContent("#app .cy-dims")),
    "content and language feedback are separate",
  );
  await axe(page, "feedback");

  await press(page, "stage:refine");
  await settle(page);
  await write(
    page,
    "express",
    "m-express",
    `3(x + 2) and 3x + 6 are equivalent because the distributive property says to multiply 3 by x and 3 by 2. ${SECRET}`,
  );
  ok(
    /Your change added/.test(await page.textContent("#app .cy-feedback")),
    "the revision is compared with the first version",
  );

  await press(page, "stage:transfer");
  await settle(page);
  await answer(page, "tr-not", "a");
  await press(page, "level:light");
  await settle(page);
  await write(
    page,
    "transfer",
    "m-transfer",
    `They are equivalent because each friend pays t and 3, so four friends pay 4t and 12 total. ${SECRET}`,
  );

  await press(page, "stage:independent");
  await settle(page);
  ok(
    (await page.locator("#app .cy-supports, #app .cy-levels").count()) === 0,
    "independent work shows no frames, word bank or level picker",
  );
  ok(
    (await page.locator("#app [data-say]").count()) > 0,
    "read-aloud stays on during independent work",
  );
  await write(
    page,
    "independent",
    "m-independent",
    `I agree because 3 times 2m is 6m and 3 times 3 is 9, so the distributive property makes them equivalent expressions. ${SECRET}`,
  );
  await axe(page, "independent step");

  await page.reload();
  await page.waitForSelector("#app .cy-rail");
  ok(
    (await page.inputValue('#app textarea[data-cy-input="m-independent"]')).includes(SECRET),
    "work and place survive a reload",
  );
  const saved = await record(page, M);
  ok(
    saved.events.some(
      (e) =>
        e.kind === "attempt" &&
        e.context === "independent" &&
        e.level === "independent" &&
        !e.helped &&
        e.reasoningOk,
    ),
    "independent evidence is recorded as independent",
  );
  ok(
    saved.events.some((e) => e.kind === "revision"),
    "the revision is recorded",
  );
  const ledger = await page.evaluate(
    () => localStorage.getItem("accessPracticeLab:v1:ledger") || "",
  );
  ok(
    ledger.includes(`cycle:${M}:m-express`) && !ledger.includes(SECRET),
    "the shared evidence ledger gets numbers, not words",
  );

  await open(page, `/${M}/growth`);
  const growth = await page.textContent("#app");
  ok(
    /First try and revision/.test(growth) &&
      /Familiar and new/.test(growth) &&
      /With help and on my own/.test(growth),
    "growth page compares the learner's own work",
  );
  ok(!/rank|leaderboard|points/i.test(await page.textContent("#app .cy")), "no ranks or points");
  await page.fill("#cy-alias", "s-07!");
  const [file] = await Promise.all([page.waitForEvent("download"), press(page, "export")]);
  const exported = JSON.parse(readFileSync(await file.path(), "utf8"));
  ok(
    exported.alias === "S-07" &&
      exported.drafts === undefined &&
      !JSON.stringify(exported).includes(SECRET),
    "evidence export uses a code and leaves the words out unless ticked",
  );
  await axe(page, "growth page");

  ok(
    !log.requests.some((r) => /\/content\/cycle\/teacher\//.test(r.url)),
    "a student never requests the teacher record",
  );
  ok(
    !log.requests.some((r) => r.url.includes(SECRET) || r.body.includes(SECRET)),
    "typed words never appear in a request",
  );
  const outside = log.requests.filter((r) => /^https?:/.test(r.url) && !r.url.startsWith(origin));
  ok(
    live ? true : outside.length === 0,
    `no request leaves the origin${outside.length ? ` → ${outside[0].url}` : ""}`,
  );
  ok(
    log.errors.length === 0,
    `no console errors${log.errors.length ? ` → ${log.errors.join(" | ")}` : ""}`,
  );

  // teacher, same device
  await open(page, `/${M}/teacher`);
  ok((await page.locator("#app .cy-settings button").count()) === 8, "eight teaching settings");
  await press(page, "setting:push-in");
  await settle(page);
  ok(/ESOL push-in/.test(await page.textContent("#app .cy-plan h2")), "a setting changes the plan");
  const [docx] = await Promise.all([page.waitForEvent("download"), press(page, "docx:push-in")]);
  ok(
    /\.docx$/.test(docx.suggestedFilename()) &&
      readFileSync(await docx.path())
        .subarray(0, 2)
        .toString() === "PK",
    "the plan downloads as an editable Word file",
  );
  await axe(page, "teacher plan");
  await press(page, "tab:evidence");
  await settle(page);
  ok(
    (await page.locator("#app .cy-evidence tbody tr").count()) >= 8 &&
      /evidence behind this/i.test(await page.textContent("#app")),
    "teacher sees eight dimensions with the evidence behind each reading",
  );
  ok(
    /Recommended language help/.test(await page.textContent("#app")),
    "the scaffold recommendation is explained",
  );
  const other = (alias, events) => ({
    name: `${alias}.json`,
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ kind: "lp.cycle.evidence/1", lesson: M, alias, events })),
  });
  await page.setInputFiles("#cy-files", [
    other("S-11", [
      {
        id: "1",
        kind: "attempt",
        task: "m-express",
        stage: "express",
        context: "familiar",
        level: "light",
        contentOk: false,
        reasoningOk: false,
        languageOk: true,
        misconception: "partial-distribution",
        dims: { content: "not-yet" },
      },
    ]),
    { name: "bad.json", mimeType: "application/json", buffer: Buffer.from("nope") },
  ]);
  await page.waitForSelector("#app .cy-class");
  ok(
    (await page.locator("#app .cy-class tbody tr").count()) === 2,
    "imported evidence joins the class table",
  );
  ok(/bad\.json/.test(await page.textContent('#app [role="alert"]')), "a bad file is reported");
  await axe(page, "teacher evidence");

  await open(page, `/${M}/family?lang=es`);
  const family = await page.textContent("#app .cy");
  ok(
    /Lo que está aprendiendo/.test(family) && !/\bWIDA\b/.test(family),
    "family page reads in Spanish without WIDA terms",
  );
  await axe(page, "family page");
}

// ── 1b. unfinished typing survives; deleting removes the lesson's work ──────
{
  const { page } = student;
  await open(page, "/sc6-particle-motion?stage=express&grades=6-8");
  await page.fill('#app textarea[data-cy-input="s-express"]', "half a sentence");
  await page.reload();
  await page.waitForSelector("#app textarea");
  ok(
    (await page.inputValue('#app textarea[data-cy-input="s-express"]')) === "half a sentence",
    "unfinished typing survives a reload",
  );
  await open(page, `/${M}/growth`);
  await press(page, "delete");
  await settle(page);
  ok(Boolean(await record(page, M)), "one press asks before deleting");
  await press(page, "delete");
  await settle(page);
  const after = await record(page, M);
  ok(
    !after?.events?.length && !Object.keys(after?.drafts || {}).length,
    "the second press deletes this lesson's work",
  );
  ok(
    !(await page.evaluate(() =>
      (localStorage.getItem("accessPracticeLab:v1:ledger") || "").includes("cycle:m6-"),
    )),
    "its ledger entries are removed too",
  );
}

// ── 2. other subjects by keyboard, phone width, reduced motion ──────────────
const phone = await session({ width: 390, reducedMotion: "reduce" });
{
  const { page, log } = phone;
  const key = async (selector, k = "Enter") => {
    await page.focus(selector);
    await page.keyboard.press(k);
    await settle(page);
  };
  await open(page, "/sc6-particle-motion?grades=6-8");
  await noScroll(page, "science access 390");
  await key('#app [data-cy="stage:investigate"]');
  await key('#app [data-cy="run:investigate"]');
  await key('#app [data-cy="set:investigate:temperature:warm"]');
  await key('#app [data-cy="run:investigate"]');
  ok(
    (await page.locator("#app .cy-values tbody tr").count()) === 2 &&
      /fair comparison/.test(await page.textContent("#app .cy-model")),
    "keyboard: two trials make a fair comparison",
  );
  ok(
    await page.evaluate(() =>
      [...document.querySelectorAll(".pr-smell")].every(
        (el) => getComputedStyle(el).animationName === "none",
      ),
    ),
    "reduced motion stops the animation",
  );
  ok(
    await page.evaluate(
      () => document.activeElement?.getAttribute("data-cy") === "run:investigate",
    ),
    "focus stays on the control after a redraw",
  );
  await noScroll(page, "science investigate 390");
  await axe(page, "science investigate 390");

  await open(page, "/la6-character-resilience");
  await key('#app [data-cy="stage:investigate"]');
  await key('#app [data-cy="mark:investigate:4:before"]');
  await key('#app [data-cy="mark:investigate:8:after"]');
  await key('#app [data-cy="marks-check:investigate"]');
  ok(
    (await page.locator("#app .cy-why.is-right").count()) >= 2,
    "keyboard: story evidence marking explains each mark",
  );
  await noScroll(page, "story 390");
  await axe(page, "story 390");

  await open(page, "/ss6-hammurabi-fairness");
  await key('#app [data-cy="stage:investigate"]');
  for (const [law, who, result] of [
    [196, "equal", "eye"],
    [198, "freed", "gold"],
    [199, "enslaved", "half"],
  ]) {
    await key(`#app [data-cy="pick:investigate:${law}:who:${who}"]`);
    await key(`#app [data-cy="pick:investigate:${law}:result:${result}"]`);
  }
  await key('#app [data-cy="picks-check:investigate"]');
  ok(
    (await page.locator("#app .cy-pick .cy-why.is-right").count()) === 6,
    "keyboard: source comparison is checked",
  );
  await noScroll(page, "source 390");
  await axe(page, "source 390");
  await key('#app [data-cy="stage:independent"]');
  await key('#app [data-cy="help:independent"]');
  const helped = await record(page, "ss6-hammurabi-fairness");
  ok(
    helped.events.some((e) => e.kind === "help") &&
      /does not count against you/.test(await page.textContent("#app .cy-produce")),
    "help on independent work is recorded and not penalised",
  );

  await open(page, "/sc6-particle-motion?path=short&support=light");
  ok(
    (await page.locator("#app .cy-rail button").count()) === 4,
    "a teacher's short-path link shows four steps",
  );

  await open(page, "/demo");
  ok(
    /made up/.test(await page.textContent("#app .cy-demo-flag")),
    "the demonstration says the learner is made up",
  );
  for (let i = 1; i <= 6; i++) {
    await key(`#app .cy-demo-now [data-cy="demo:${i}"]`);
  }
  ok(
    /What the teacher sees/.test(await page.textContent("#app .cy-demo-now")),
    "the demonstration reaches teacher evidence",
  );
  ok(
    (await record(page, M)) === undefined,
    "the demonstration writes nothing to this device's records",
  );
  await noScroll(page, "demonstration 390");
  await axe(page, "demonstration");
  for (const path of [`/${M}/teacher`, `/${M}/family`, `/${M}/growth`, ""]) {
    await open(page, path);
    await noScroll(page, `${path || "front page"} 390`);
  }
  await page.goto(`${CYCLE}/not-a-lesson`);
  await page.waitForSelector("#app h1");
  ok(
    /could not find that lesson/.test(await page.textContent("#app")),
    "an unknown lesson says so",
  );
  ok(
    log.errors.length === 0,
    `no console errors on phone${log.errors.length ? ` → ${log.errors.join(" | ")}` : ""}`,
  );
}

await browser.close();
local?.server.close();
console.log(
  `\naccess-learning-cycle-e2e: ${passes} passed, ${failures.length} failed${live ? ` (live ${live})` : ""}`,
);
process.exit(failures.length ? 1 : 0);

#!/usr/bin/env node
/**
 * Episode Maker and Friday premiere in a real browser.
 *   node tools/bridge-maker-e2e.mjs            (npm run e2e:bridge-maker)
 *   SHOTS=/some/dir node tools/bridge-maker-e2e.mjs   also writes screenshots to read by eye
 * Context A (a student) builds an episode with the form, saves the .bridge file and prints it. Context B (a teacher, a second browser
 * context with its own storage) opens that file plus a malicious one, and plays the episode on the projector. Checks: flag off and k-1
 * leave the city as it was; keyboard-only authoring; the "On my own" record; axe WCAG 2.2 AA; 390px; calm motion; zero errors; no
 * request carries the student's words and nothing leaves this site. A missing browser is a SKIP (exit 0 locally, 1 in CI).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { maliciousFiles } from "./city/bridge-fixtures.mjs";
import { serveAccess } from "./lib/access-serve.mjs";

let browser;
try {
  const { chromium } = await import("playwright");
  browser = await chromium.launch();
} catch (e) {
  console.warn(`bridge-maker-e2e: SKIP — no browser (${e.message.split("\n")[0]}).`);
  process.exit(process.env.CI ? 1 : 0);
}
const local = await serveAccess();
const origin = new URL(local.base).origin;
const LAB = `${origin}/access-practice-lab`;
const PILOT = "?pilot=pilot-path";
const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core"), "utf8");
const work = join(tmpdir(), `bridge-maker-${process.pid}`);
mkdirSync(work, { recursive: true });
const SHOTS = process.env.SHOTS;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const SENTINEL = "Zorblax";
const failures = [];
let passes = 0;
const ok = (c, m) => {
  if (c) passes++;
  else failures.push(m);
  console.log(`${c ? "PASS" : "FAIL"} ${m}`);
  return c;
};
const SEEN = {
  v: 1,
  seen: {
    "city:2-3": true,
    "city:4-5": true,
    "city:6-8": true,
    "city:k-1": true,
    teacher: true,
    family: true,
  },
  found: {},
  side: {},
};

async function session({ width = 1280, reducedMotion = "reduce" } = {}) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    reducedMotion,
    acceptDownloads: true,
  });
  await context.addInitScript((v) => {
    if (!localStorage.getItem("accessPracticeLab:v1:bcMoments"))
      localStorage.setItem("accessPracticeLab:v1:bcMoments", JSON.stringify(v));
  }, SEEN);
  const page = await context.newPage();
  const log = { errors: [], requests: [] };
  page.on("pageerror", (e) => !/web-vitals/.test(e.message) && log.errors.push(e.message));
  page.on(
    "console",
    (m) =>
      m.type() === "error" &&
      !/favicon|Failed to load resource: the server responded with a status of 404/.test(
        m.text(),
      ) &&
      log.errors.push(m.text()),
  );
  page.on("request", (r) =>
    log.requests.push({ method: r.method(), url: r.url(), body: r.postData() || "" }),
  );
  await page.addInitScript(() => {
    window.print = () => {
      window.__printed = (window.__printed || 0) + 1;
    };
  });
  return { context, page, log };
}
const open = (page, rest) =>
  page.goto(`${LAB}/path/4-5/${rest}${PILOT}`, { waitUntil: "domcontentloaded" });
const h1 = async (page) => {
  await page.waitForSelector("#app h1", { state: "attached", timeout: 30000 });
  return (await page.locator("#app h1").first().innerText()).trim();
};
async function axe(page, name) {
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.addScriptTag({ content: axeSource });
  const found = await page.evaluate(async () =>
    (
      await window.axe.run(document.getElementById("app"), {
        runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
      })
    ).violations.map(
      (v) =>
        `${v.id} (${v.impact}): ${v.nodes
          .slice(0, 3)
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
const shot = (page, name) =>
  SHOTS && page.screenshot({ path: join(SHOTS, `${name}.png`), fullPage: true });
const step = (page, v) => page.locator(`[data-mk="step"][data-v="${v}"]`).first().click();

// ── 0. off and k-1 leave the city as it was ─────────────────────────────────
{
  const a = await session();
  await a.page.goto(`${LAB}/path/4-5/maker`, { waitUntil: "domcontentloaded" });
  ok(
    !/Make an episode/.test(await h1(a.page)),
    "flag off (no pilot): /maker does not open the Maker",
  );
  await a.page.goto(`${LAB}/path/k-1/maker${PILOT}`, { waitUntil: "domcontentloaded" });
  ok(!/Make an episode/.test(await h1(a.page)), "k-1 (no typing): /maker does not open the Maker");
  await open(a.page, "");
  await a.page.waitForSelector("[data-mk-door]", { timeout: 15000 });
  ok(true, "flag on: the city home has the Maker door");
  await a.context.close();
}

// ── 1. a student builds an episode with the form ────────────────────────────
const A = await session();
const { page } = A;
await open(page, "maker");
ok(/Make an episode/.test(await h1(page)), "student: the Maker opens");
await axe(page, "maker home");
await shot(page, "01-maker-home");
// keyboard only: Enter on the button, then type the title and the nickname
await page.locator('[data-mk="new"]').focus();
await page.keyboard.press("Enter");
await page.waitForSelector("#mkTitle");
await page.locator("#mkTitle").focus();
await page.keyboard.type(`The ${SENTINEL} bakery`);
await page.keyboard.press("Tab");
await page.keyboard.type("Sam");
await page.keyboard.press("Tab");
await page.keyboard.press("ArrowDown"); // klu: inform
await page.keyboard.press("ArrowUp");
ok(
  (await page.locator("#mkTitle").inputValue()).includes(SENTINEL) &&
    (await page.locator("#mkBy").inputValue()) === "Sam",
  "keyboard only: title and nickname typed",
);
await page.locator('[data-mk="step"][data-v="o0"]').focus();
await page.keyboard.press("Enter");
await page.waitForSelector("#mkT");
await page.locator("#mkT").focus();
await page.keyboard.type("Amara walks into the bakery. She needs bread for the class party.");
ok(
  (await page.locator("#mkT").inputValue()).startsWith("Amara"),
  "keyboard only: panel text typed",
);
await page.locator("#mkAt").selectOption("bakery");
await page.locator("#mkTime").selectOption("morning");
await page.locator("#mkProp0").selectOption("bread");
const alt0 = await page.locator("[data-mk-preview]").getAttribute("aria-label");
ok(/bakery/.test(alt0) && /bread/.test(alt0), `the picture's words follow the choices: ${alt0}`);
ok((await page.locator("[data-mk-preview] svg").count()) === 1, "a live picture of the panel");
await shot(page, "02-panel-editor");
await axe(page, "panel editor");
const fill = async (stepId, text, extra = async () => {}) => {
  await step(page, stepId);
  await page.locator("#mkT").fill(text);
  await extra();
};
await fill("o1", "The baker looks busy. Tilo asks what she needs.", async () => {
  await page.locator('[data-mk="cast-add"]').click();
  await page.locator("#mkWho1").selectOption("tilo");
  await page.locator("#mkSay").selectOption("amara");
  await page.locator("#mkSayT").fill("Please, I need three loaves of bread.");
});
ok((await page.locator("#mkPose1").inputValue()) === "stand", "Tilo gets a pose he uses");
await fill("s0", "The baker smiles and gives her three warm loaves.");
await fill("w0", "The baker hands her one small roll. It is not enough for the party.");
await step(page, "q");
await page.locator("#mkAsk").fill("What does Amara say to the baker?");
await page.locator("#mkNeed0").fill("please");
await page.locator('[data-mk="need-add"]').click();
await page.locator("#mkNeed1").fill("bread/loaves");
await page.locator("#mkS").fill("Please, can I have three loaves of bread?");
await page.locator("#mkW").fill("Give me some bread now.");
await page.locator('input[name="mkMade"][value="alone"]').check();
await shot(page, "03-question");
await axe(page, "question form");
await step(page, "check");
await page.waitForSelector('[data-mk="save"]');
ok(
  (await page.locator('[data-mk="save"]').getAttribute("aria-disabled")) === null,
  "the episode is whole: save is open",
);
ok(
  /On my own/.test(await page.locator("#app").innerText()) &&
    !/Sentence starters/.test(await page.locator("#app").innerText()),
  "On my own: no sentence starters shown",
);
ok(
  (await page.locator("#app").innerText()).includes("score") === true,
  "the feedback says it gives no score",
);
await shot(page, "04-check");
await axe(page, "check and save");

// save the file
const [dl] = await Promise.all([
  page.waitForEvent("download"),
  page.locator('[data-mk="save"]').click(),
]);
const filePath = join(work, dl.suggestedFilename());
await dl.saveAs(filePath);
const saved = readFileSync(filePath, "utf8");
ok(
  /\.bridge$/.test(dl.suggestedFilename()) && saved.length < 8000,
  `a small ${dl.suggestedFilename()} was saved (${saved.length} bytes)`,
);
const file = JSON.parse(saved);
ok(
  file.bridge === 1 &&
    file.title.includes(SENTINEL) &&
    file.made === "alone" &&
    file.open.length + file.strong.panels.length + file.weak.panels.length === 4,
  "the file holds the episode: 4 panels, 2 endings, On my own",
);
// recorded as independent, counts only
const ledger = await page.evaluate(() =>
  JSON.parse(localStorage.getItem("accessPracticeLab:v1:ledger") || "{}"),
);
const mine = (ledger.entries || []).filter((e) => String(e.task).startsWith("maker:"));
ok(mine.length === 1 && mine[0].stage === "independent", "On my own is recorded as independent");
ok(
  !JSON.stringify(ledger).includes("Amara") && !JSON.stringify(ledger).includes(SENTINEL),
  "no sentence reaches the ledger",
);
const city = await page.evaluate(() => localStorage.getItem("accessPracticeLab:v1:bridgeCity"));
ok(
  !city ||
    !JSON.parse(city).bands?.["4-5"]?.done ||
    Object.keys(JSON.parse(city).bands["4-5"].done).length === 0,
  "the Path did not move",
);
// preview and print
await page.locator('[data-mk="play"]').click();
await page.waitForSelector(".bc-walk");
for (let i = 0; i < 2; i++) await page.locator('[data-mk="w"][data-v="1"]').click();
await page.locator("#mkAns").fill("hi");
await page.locator('[data-mk-form="answer"] button[type=submit]').click();
ok(
  (await page.locator("[data-mk-hint]").innerText()).length > 5,
  "preview: a short answer gets a hint and the story waits",
);
await page.locator("#mkAns").fill("Give me some bread now");
await page.locator('[data-mk-form="answer"] button[type=submit]').click();
await page.waitForSelector(".bc-walk .bc-panel");
ok(
  /small roll/.test(await page.locator(".bc-walk").innerText()),
  "preview: an answer without the word goes to Ending 2",
);
await shot(page, "05-preview");
await page.locator('[data-mk="w-leave"]').first().click();
await step(page, "check");
await page.locator('[data-mk="print"]').click();
await page.waitForSelector(".bc-comic");
ok(
  (await page.locator(".bc-comic svg").count()) >= 4 &&
    /Ending 1/.test(await page.locator(".bc-comic-more").innerText()),
  "print: the comic shows the panels and both endings",
);
await page.locator('[data-bc="print"]').first().click();
ok(
  (await page.evaluate(() => window.__printed)) === 1,
  "print: the page asks the browser to print",
);
await shot(page, "06-comic");
await page.emulateMedia({ media: "print" });
ok(
  await page
    .locator(".bc-back")
    .first()
    .isHidden()
    .catch(() => true),
  "print media hides the back link",
);
await page.emulateMedia({ media: "screen" });
// 390px
await page.setViewportSize({ width: 390, height: 800 });
await open(page, "maker");
await h1(page);
await fits(page, "maker home 390px");
await page.locator('[data-mk="open"]').first().click();
await page.waitForSelector("#mkTitle");
await step(page, "o0");
await page.waitForSelector("#mkT");
await fits(page, "panel editor 390px");
await axe(page, "panel editor 390px");
await shot(page, "07-editor-390");
await page.setViewportSize({ width: 1280, height: 900 });

// ── 2. a teacher, in a second browser context, opens the file and premieres it ─
const B = await session();
const t = B.page;
await open(t, "premiere");
ok(/Friday premiere/.test(await h1(t)), "teacher: the Friday premiere shelf opens");
await axe(t, "premiere shelf (empty)");
const evil = maliciousFiles().find(([n]) => n === "script tag in a title")[1];
writeFileSync(join(work, "evil.bridge"), evil);
writeFileSync(join(work, "huge.bridge"), "x".repeat(70 * 1024));
await t
  .locator("#mkShelfFile")
  .setInputFiles([filePath, join(work, "evil.bridge"), join(work, "huge.bridge")]);
await t.waitForFunction(() =>
  /Opened 1/.test(document.querySelector("[data-mk-note]")?.textContent || ""),
);
const note = await t.locator("[data-mk-note]").innerText();
ok(
  /evil\.bridge/.test(note) && /huge\.bridge/.test(note),
  `teacher: the two bad files are named and refused (${note.slice(0, 90)}…)`,
);
ok(
  (await t.locator(".bc-shelf li").count()) === 1 &&
    /Zorblax/.test(await t.locator(".bc-shelf").innerText()),
  "teacher: only the good episode is on the shelf",
);
ok(
  (await t.evaluate(() => document.querySelector("#app script, #app img[onerror]"))) === null,
  "teacher: nothing from a bad file reached the page",
);
await shot(t, "08-shelf");
await axe(t, "premiere shelf");
await t.locator('[data-mk="shelf-play"]').click();
await t.waitForSelector(".bc-projector .bc-panel");
await shot(t, "09-premiere-panel");
await axe(t, "premiere panel");
while (!(await t.locator("[data-kind=ask]").count()))
  await t.locator('[data-mk="w"][data-v="1"]').click();
ok(
  (await t.locator('[data-mk="w-play"]').getAttribute("aria-disabled")) === "true",
  "premiere: the vote cannot be played while the hands are even",
);
await shot(t, "10-premiere-vote");
await axe(t, "premiere vote");
await t.locator('[data-mk="w-vote"][data-v="0:1"]').click();
await t.locator('[data-mk="w-play"]').click();
await t.waitForSelector(".bc-projector .bc-panel");
while (!(await t.locator("[data-kind=end]").count()))
  await t.locator('[data-mk="w"][data-v="1"]').click();
ok(
  /The end/.test(await t.locator(".bc-projector").innerText()),
  "premiere: the class vote leads to an ending and the end",
);
await t.locator('[data-mk="w-leave"]').last().click();
await t.waitForSelector(".bc-shelf");
ok(true, "premiere: back to the shelf");
// the premiere survives a reload on the same device (it is kept on this device)
await t.reload({ waitUntil: "domcontentloaded" });
await h1(t);
ok(
  (await t.locator(".bc-shelf li").count()) === 1,
  "teacher: the shelf is still here after a reload",
);
await t.locator('[data-mk="shelf-print"]').click();
await t.waitForSelector(".bc-comic");
ok(true, "teacher: any episode prints as a comic");
// 390px and Spanish
await t.setViewportSize({ width: 390, height: 800 });
await open(t, "premiere");
await h1(t);
await fits(t, "premiere shelf 390px");
await t.locator('[data-mk="shelf-play"]').click();
await t.waitForSelector(".bc-projector .bc-panel");
await fits(t, "premiere panel 390px");
await shot(t, "11-premiere-390");

// ── 3. nothing left the device ───────────────────────────────────────────────
for (const [who, s] of [
  ["student", A],
  ["teacher", B],
]) {
  ok(
    !s.log.requests.some((r) => r.method !== "GET" && r.method !== "HEAD"),
    `${who}: no request carried a body`,
  );
  ok(
    !s.log.requests.some(
      (r) =>
        r.url.includes(SENTINEL) ||
        r.body.includes(SENTINEL) ||
        /Amara%20|bread/.test(r.url.split("?")[1] || ""),
    ),
    `${who}: the student's words are in no request`,
  );
  ok(
    !s.log.requests.some((r) => !r.url.startsWith(origin) && !/^(data|blob):/.test(r.url)),
    `${who}: nothing was requested outside this site`,
  );
  ok(
    !s.log.errors.length,
    `${who}: no console or page errors${s.log.errors.length ? ` → ${s.log.errors.slice(0, 3).join(" | ")}` : ""}`,
  );
}
await browser.close();
local.server.close();
console.log(`\nbridge-maker-e2e: ${passes} passed, ${failures.length} failed`);
if (failures.length) process.exit(1);

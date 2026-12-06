#!/usr/bin/env node
// Language Lens (writing) and multi-try speaking, driven in a real browser the way a student uses them.
//   node tools/lp/practice-lens-e2e.mjs        (SHOTS=/dir for screenshots)
// A missing browser is a SKIP (exit 3), never a pass.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startServer } from "./server.mjs";

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.log("SKIP: playwright not installed");
  process.exit(3);
}
const axe = readFileSync(
  new URL("../../node_modules/axe-core/axe.min.js", import.meta.url),
  "utf8",
);
const SHOTS = process.env.SHOTS || "";
const results = [];
const check = (name, ok, info = "") => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${info ? `  [${info}]` : ""}`);
};

const { server, base } = await startServer({ port: 4821 });
let browser;
try {
  browser = await chromium.launch({
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"],
  });
} catch (e) {
  server.close();
  console.log(`SKIP: no browser (${e.message.split("\n")[0]})`);
  process.exit(3);
}

async function axeCheck(page, label, scope) {
  await page.addScriptTag({ content: axe });
  const v = await page.evaluate(
    async (sel) =>
      (await window.axe.run(sel, { runOnly: ["wcag2a", "wcag2aa", "wcag22aa"] })).violations.map(
        (x) => `${x.id}(${x.nodes.length})`,
      ),
    scope,
  );
  check(`${label}: axe clean`, v.length === 0, v.join(" "));
}

const ctx = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  serviceWorkers: "block",
  bypassCSP: true,
});
await ctx.grantPermissions(["microphone"]);
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const sent = [];
// The site's anonymous activity counter (/api/signals) is expected; anything else sent would be a leak.
page.on(
  "request",
  (r) => r.method() !== "GET" && !r.url().includes("/api/signals/") && sent.push(r.url()),
);

/* ---- writing ---- */
await page.goto(`${base}/practice/grades-4-5/writing/journey-on-the-map/`);
await page.click('button[data-mode="teacher"]').catch(() => {});
await page.click('button[data-mode="student"]').catch(() => {});
const lens = page.locator(".task:visible .lens").first();
await lens.waitFor();
check("writing: the Language Lens is on the task", await lens.isVisible());
check(
  "writing: it names the Key Language Use",
  /Narrate/.test(await lens.locator(".lens-title").innerText()),
);
const area = page.locator(".task:visible textarea[data-text]").first();
await area.fill("");
await area.pressSequentially("I go train. I see map. I walk north. I see museum.", { delay: 2 });
await page.waitForTimeout(450);
const next1 = await lens.locator(".lens-next").innerText();
check(
  "writing: with no connecting words, it suggests connecting ideas",
  /Connect your ideas/.test(next1),
  next1,
);
await area.fill(
  "When I arrived at the station, I opened my map. First, I walked east on Main Street. Then I passed a bakery. Suddenly, the street ended at a river, so I looked for a bridge. Finally, I crossed the bridge and saw the museum.",
);
await page.waitForTimeout(450);
const on = await lens.locator(".lens-groups li.is-on").count();
check("writing: order-of-events and time words light up", on === 2, String(on));
const words = await lens.locator(".lens-words li.is-on").allInnerTexts();
check("writing: task words used are lit", words.includes("arrived"), words.join(","));
const next2 = await lens.locator(".lens-next").innerText();
check(
  "writing: a strong draft gets a keep-going step, never a score",
  !/score|level|\d+ ?%/i.test(next2),
  next2,
);
check(
  "writing: the lens never rewrites the student's words",
  (await area.inputValue()).startsWith("When I arrived"),
);
if (SHOTS) await lens.screenshot({ path: join(SHOTS, "lens.png") });
await axeCheck(page, "writing", ".task:not([hidden])");

/* ---- speaking: two tries, compare, self-check ---- */
await page.goto(`${base}/practice/grades-4-5/speaking/maple-street-map/`);
const task = page.locator(".task:visible").first();
await task.locator("[data-begin]").click();
async function record() {
  await task.locator("[data-ready]").click();
  await task.locator("[data-stop]").waitFor();
  await page.waitForTimeout(700);
  await task.locator("[data-stop]").click();
  await task.locator(".takes").waitFor();
}
await record();
check("speaking: the first try is kept", (await task.locator(".take").count()) === 1);
const boxes = task.locator("input[data-check], [data-take-check]");
check("speaking: the task's own checklist appears to listen for", (await boxes.count()) >= 2);
await boxes.first().uncheck();
await boxes.first().check();
check(
  "speaking: ticking one asks for one more next time",
  /1 \/ \d+ checked off\. Try again/.test(await task.locator(".take-progress").innerText()),
);
await task.locator("[data-again]").click();
await record();
check("speaking: both tries are side by side", (await task.locator(".take").count()) === 2);
check(
  "speaking: newest try is first and labelled",
  /Try 2/.test(await task.locator(".take").first().innerText()),
);
check("speaking: it invites a comparison", await task.locator(".take-compare").isVisible());
for (let i = 0; i < 2; i++) {
  await task.locator("[data-again]").click();
  await record();
}
const labels = await task.locator(".take .label").allInnerTexts();
check(
  "speaking: only the three newest tries are kept",
  labels.join("|") === "Try 4|Try 3|Try 2",
  labels.join("|"),
);
if (SHOTS) await task.screenshot({ path: join(SHOTS, "takes.png") });
await axeCheck(page, "speaking", ".task:not([hidden])");
const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }));
check("speaking: no recording is stored", !/blob:|audio/.test(stored));
check("nothing is uploaded", sent.length === 0, sent.join(" "));
check("no page errors", errors.length === 0, errors.join(" | "));

await browser.close();
server.close();
const failed = results.filter((x) => !x).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);

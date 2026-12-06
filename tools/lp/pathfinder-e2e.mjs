#!/usr/bin/env node
// Homepage flow charts (teacher and family), driven in a real browser: grade band → subject → grade → page.
//   node tools/lp/pathfinder-e2e.mjs        (SHOTS=/dir saves preview screenshots)
// A missing browser is a SKIP (exit 3), never a pass.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { INTENT_IDS } from "../../lp/assets/luma/knowledge.js";
import { startServer } from "./server.mjs";
import { loadData } from "./site/data.mjs";
import { pathfinderLinks, pathfinderLumaTopics } from "./site/pathfinder.mjs";

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.log("SKIP: playwright not installed");
  process.exit(3);
}
const ROOT = new URL("../../", import.meta.url).pathname;
const units = loadData(ROOT).units;
const axe = readFileSync(join(ROOT, "node_modules/axe-core/axe.min.js"), "utf8");
const SHOTS = process.env.SHOTS || "";
const results = [];
const check = (name, ok, info = "") => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${info ? `  [${info}]` : ""}`);
};
const shot = async (loc, name) => SHOTS && loc.screenshot({ path: join(SHOTS, name) });

const { server, base } = await startServer({ port: 4822 });
let browser;
try {
  browser = await chromium.launch();
} catch (e) {
  server.close();
  console.log(`SKIP: no browser (${e.message.split("\n")[0]})`);
  process.exit(3);
}

/* every destination is a live page */
const links = [...new Set(pathfinderLinks(units))];
const bad = [];
for (const href of links) {
  // Pages outside the Language Page front layer (the Practice Lab, the Fluency Lab) are served by the full site,
  // not by the local front-layer server: for those, the page must exist in the repo.
  const front = /^\/(practice|tools|content|access-guide|about|search)(\/|$)/.test(href);
  if (!front) {
    const f = href.endsWith("/") ? `${href}index.html` : `${href}.html`;
    // /access-practice-lab/<view> is a view inside the lab app: its index.html must name it.
    const lab = href.match(/^\/access-practice-lab\/([a-z-]+)$/);
    const ok = lab
      ? readFileSync(join(ROOT, "access-practice-lab/index.html"), "utf8").includes(lab[1])
      : existsSync(join(ROOT, f));
    if (!ok) bad.push(`${href} (no ${f})`);
    continue;
  }
  const r = await fetch(new URL(href, base), { redirect: "manual" });
  if (r.status >= 400) bad.push(`${href} ${r.status}`);
}
check(`all ${links.length} destinations answer`, bad.length === 0, bad.join(", "));

const ctx = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  serviceWorkers: "block",
  bypassCSP: true,
});
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.goto(`${base}/`);
const section = page.locator(".fyw-wrap");
await section.scrollIntoViewIfNeeded();
check(
  "the flow charts follow the homepage cards",
  (await page.locator(".at-doors ~ .fyw-wrap").count()) === 1,
);
const teacher = page.locator('[data-pf="teacher"]');
const family = page.locator('[data-pf="family"]');
const q = (card) => card.locator(".fyw-q").innerText();
const step = (card) => card.locator(".fyw-step").innerText();
const pick = async (card, name) => {
  await card.locator(".fyw-branches .fyw-node", { hasText: name }).first().click();
  await page.waitForTimeout(160);
};
check("both cards are live", (await page.locator(".fyw-card.is-live").count()) === 2);
check(
  "the map of links hides when live",
  (await page.locator(".fyw-fallback:visible").count()) === 0,
);
check("teachers start with the grade band", /Which grades do you teach/.test(await q(teacher)));
check("families start with the grade band", /What grade is your child in/.test(await q(family)));
check(
  "four grade bands to start",
  (await teacher.locator(".fyw-branches .fyw-choice").count()) === 4,
);
await page.waitForTimeout(500);
await shot(section, "pf-1-start.png");

/* teacher: band → subject → grade → unit */
await pick(teacher, "Grades 6–8");
check(
  "step 2 asks for the subject",
  (await step(teacher)) === "2" && /Which subject/.test(await q(teacher)),
);
check(
  "the band stays on the chart",
  /Grades 6–8/.test(await teacher.locator(".fyw-path").innerText()),
);
check(
  "focus moves to the first new choice",
  await teacher
    .locator(".fyw-branches .fyw-node")
    .first()
    .evaluate((a) => a === document.activeElement),
);
await pick(teacher, "Math");
check("math in 6–8 asks which grade", /Which grade/.test(await q(teacher)));
await pick(teacher, "Grade 7");
check(
  "step 4 lists the units",
  (await step(teacher)) === "4" && (await teacher.locator(".fyw-leaf").count()) > 2,
);
const firstUnit = units.find((u) => u.area === "math" && u.grade === 7);
check(
  "units link to their real page",
  (await teacher.locator(`.fyw-leaf[href="/content/math/grade-7/${firstUnit.slug}/"]`).count()) ===
    1,
);

/* family: band → help → page with ?grade */
await pick(family, "Grades 4–5");
await pick(family, "Talk with the school");
check(
  "family pages open on the child's grade",
  (await family
    .locator('.fyw-leaf[href="/access-guide/families/conference-guide/?grade=4-5"]')
    .count()) === 1,
);
await page.waitForTimeout(250);
await shot(section, "pf-2-open.png");

await page.keyboard.press("Escape");
check("Escape steps back one", (await step(family)) === "2");
check(
  "focus returns to the choice made there",
  /Talk with the school/.test(await page.evaluate(() => document.activeElement.textContent)),
);
await teacher.locator(".fyw-picked").first().click();
await page.waitForTimeout(160);
check("tapping a step goes back to it", (await step(teacher)) === "1");
check(
  "focus lands on the band chosen",
  /Grades 6–8/.test(await page.evaluate(() => document.activeElement.textContent)),
);
await pick(teacher, "Grades 4–5");
await pick(teacher, "English Language Arts");
check(
  "a subject with no unit offers tools",
  /No unit for these grades yet/.test(await teacher.locator(".fyw-path").innerText()),
);
await teacher.locator("[data-fyw-back]").click();
await page.waitForTimeout(160);
check("Back steps back", (await step(teacher)) === "2");

await page.waitForTimeout(500); // let the entry animation settle (axe reads mid-fade text as low contrast)
await page.addScriptTag({ content: axe });
const v = await page.evaluate(async () =>
  (
    await window.axe.run(".fyw-wrap", { runOnly: ["wcag2a", "wcag2aa", "wcag22aa"] })
  ).violations.map((x) => `${x.id}(${x.nodes.length})`),
);
check("axe clean", v.length === 0, v.join(" "));
await pick(teacher, "English language practice");
await teacher.locator(".fyw-leaf", { hasText: "Speaking" }).click();
await page.waitForURL(/\/practice\/grades-4-5\/speaking\/$/);
check("a page opens from the chart", true);

/* Spanish */
await page.goto(`${base}/`);
await page.getByRole("button", { name: "Español" }).first().click();
check("the question follows the language", /¿Qué grados enseña\?/.test(await q(teacher)));
await pick(teacher, "Grados 2–3");
await pick(teacher, "Matemáticas");
check("Spanish words appear deeper in", /¿Qué grado\?/.test(await q(teacher)));
await pick(family, "Grados K–1");
await page.waitForTimeout(250);
await shot(section, "pf-3-spanish.png");
await page.getByRole("button", { name: "English" }).first().click();
await page.waitForTimeout(100);
check(
  "switching back keeps the place",
  (await step(teacher)) === "3" && /Which grade/.test(await q(teacher)),
);

/* phone */
const phone = await browser.newContext({
  viewport: { width: 390, height: 844 },
  serviceWorkers: "block",
});
const p2 = await phone.newPage();
await p2.goto(`${base}/`);
const fam2 = p2.locator('[data-pf="family"]');
await fam2.locator(".fyw-branches .fyw-node", { hasText: "Grades 6–8" }).click();
await p2.waitForTimeout(160);
await fam2.locator(".fyw-branches .fyw-node", { hasText: "The ACCESS test" }).click();
await p2.waitForTimeout(350);
const over = await p2.evaluate(() => document.documentElement.scrollWidth - innerWidth);
check("fits a phone", over <= 0, String(over));
const small = await p2.evaluate(
  () =>
    [...document.querySelectorAll(".fyw-node, .fyw-back")]
      .filter((e) => e.offsetParent)
      .filter((e) => e.getBoundingClientRect().height < 44).length,
);
check("every target is at least 44px tall", small === 0, String(small));
await fam2.scrollIntoViewIfNeeded();
await shot(fam2, "pf-4-phone.png");

/* no script: a short map of links */
const nojs = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  javaScriptEnabled: false,
});
const p3 = await nojs.newPage();
await p3.goto(`${base}/`);
const fb = await p3.locator(".fyw-fallback a:visible").count();
check("without JavaScript a map of links shows", fb >= 16, String(fb));

/* Luma: every "Ask Luma" step names a topic Luma knows, and opens Luma on this page */
const topics = pathfinderLumaTopics(units);
const unknown = [...new Set(topics)].filter(
  (t) => !["together", "school", "hub"].includes(t) && !INTENT_IDS.has(t),
);
check(
  `all ${topics.length} Luma steps name a topic Luma knows`,
  topics.length >= 20 && unknown.length === 0,
  unknown.join(", "),
);
const lp = await ctx.newPage();
lp.on("pageerror", (e) => errors.push(e.message));
await lp.goto(`${base}/`);
const fam = lp.locator('[data-pf="family"]');
check(
  "families can ask Luma from the first step",
  (await fam.locator(".fyw-luma", { hasText: "Ask Luma" }).count()) === 1,
);
await fam.locator(".fyw-branches .fyw-node", { hasText: "Grades 2–3" }).click();
await fam.locator(".fyw-branches .fyw-node", { hasText: "Talk with the school" }).click();
await fam.locator(".fyw-luma", { hasText: "Read a school letter with Luma" }).click();
const panel = lp.locator("[data-luma-panel]");
await panel.waitFor({ state: "visible", timeout: 10000 }).catch(() => {});
check("a Luma step opens Luma on the page", await panel.isVisible());
check("Luma opens on that topic", /letter|carta/i.test(await panel.innerText().catch(() => "")));
check("the chart stays where it was", /Pick a page/.test(await fam.locator(".fyw-q").innerText()));
await lp.waitForTimeout(400);
if (SHOTS) await lp.screenshot({ path: join(SHOTS, "pf-5-luma.png") });
const teach = lp.locator('[data-pf="teacher"]');
await teach.locator(".fyw-branches .fyw-node", { hasText: "Grades 4–5" }).click();
await teach.locator(".fyw-branches .fyw-node", { hasText: "Any subject" }).click();
check(
  "teachers can share Luma with families",
  (await teach
    .locator('.fyw-leaf[href="/access-guide/families/luma/"]', { hasText: "Share Luma" })
    .count()) === 1,
);

check("no page errors", errors.length === 0, errors.join(" | "));
await browser.close();
server.close();
const failed = results.filter((x) => !x).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);

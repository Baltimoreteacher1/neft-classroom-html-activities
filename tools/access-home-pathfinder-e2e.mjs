#!/usr/bin/env node
// The "Find your way" flow charts on the Practice Lab home (thelanguagepage.com/), driven in a real browser:
// they sit under the audience doors, start with the grade band, follow the lab's language, and fit a phone.
//   node tools/access-home-pathfinder-e2e.mjs      (SHOTS=/dir saves screenshots)
// Serves the source tree. A missing browser is a SKIP (exit 3), never a pass.
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import http from "node:http";
import { extname, join } from "node:path";

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.log("SKIP: playwright not installed");
  process.exit(3);
}
const ROOT = new URL("../", import.meta.url).pathname;
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
};
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  let file = join(ROOT, p.endsWith("/") ? `${p}index.html` : p);
  if (!existsSync(file) || statSync(file).isDirectory()) {
    if (p.startsWith("/access-practice-lab/") && !/\.[a-z0-9]+$/i.test(p))
      file = join(ROOT, "access-practice-lab/index.html");
    else {
      res.writeHead(404);
      return res.end();
    }
  }
  res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const BASE = `http://localhost:${server.address().port}`;
const SHOTS = process.env.SHOTS || "";
const results = [];
const check = (name, ok, info = "") => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${info ? `  [${info}]` : ""}`);
};

let browser;
try {
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
} catch (e) {
  server.close();
  console.log(`SKIP: no browser (${e.message.split("\n")[0]})`);
  process.exit(3);
}

const ctx = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  serviceWorkers: "block",
});
const page = await ctx.newPage();
const errors = [];
// "web-vitals" is a bare npm specifier Vite resolves at build time: serving the source tree cannot load it.
page.on("pageerror", (e) => /web-vitals/.test(e.message) || errors.push(e.message));
await page.goto(`${BASE}/access-practice-lab/`);
const section = page.locator("[data-lab-pathfinder]");
await section.waitFor({ state: "visible", timeout: 15000 });
check(
  "the charts follow the audience doors",
  (await page.locator("section.lpa + [data-lab-pathfinder]").count()) === 1,
);
const teacher = section.locator('[data-pf="teacher"]');
const family = section.locator('[data-pf="family"]');
check("both cards are live", (await section.locator(".fyw-card.is-live").count()) === 2);
check(
  "teachers start with the grade band",
  /Which grades do you teach/.test(await teacher.locator(".fyw-q").innerText()),
);
check(
  "families start with the grade band",
  /What grade is your child in/.test(await family.locator(".fyw-q").innerText()),
);
const pick = async (card, name) => {
  await card.locator(".fyw-branches .fyw-node", { hasText: name }).first().click();
  await page.waitForTimeout(200);
};
await pick(teacher, "Grades 6–8");
await pick(teacher, "Science");
check(
  "step 3 lists units",
  (await teacher.locator(".fyw-step").innerText()) === "3" &&
    (await teacher.locator(".fyw-leaf").count()) > 0,
);
const href = await teacher.locator(".fyw-leaf").first().getAttribute("href");
check("links stay on this host locally", href.startsWith("/content/science/"), href);
await pick(family, "Grades 2–3");
await pick(family, "Practice English at home");
await page.waitForTimeout(400);
await section.scrollIntoViewIfNeeded();
if (SHOTS) await section.screenshot({ path: join(SHOTS, "lab-pf-1-open.png") });

const axe = readFileSync(join(ROOT, "node_modules/axe-core/axe.min.js"), "utf8");
// Centre the charts first: anything scrolled under the lab's sticky bar is read by axe against the bar's colour.
await page.evaluate(() =>
  document
    .querySelector('[data-lab-pathfinder] [data-pf="teacher"]')
    .scrollIntoView({ block: "center" }),
);
await page.waitForTimeout(300);
await page.addScriptTag({ content: axe });
const v = await page.evaluate(async () =>
  (
    await window.axe.run("[data-lab-pathfinder]", { runOnly: ["wcag2a", "wcag2aa", "wcag22aa"] })
  ).violations.map(
    (x) =>
      `${x.id}(${x.nodes.length}): ${x.nodes
        .slice(0, 3)
        .map((n) => `${n.target.join(" ")} ${n.any[0]?.message || ""}`)
        .join(" ;; ")}`,
  ),
);
check("axe clean", v.length === 0, v.join(" "));

/* Spanish: the lab re-renders the home in the chosen language */
await page.locator('[data-lang-mode="es"]').first().click();
await section.waitFor({ state: "visible" });
await page
  .waitForFunction(
    () =>
      /¿Qué grados enseña\?/.test(
        document.querySelector('[data-lab-pathfinder] [data-pf="teacher"] .fyw-q')?.textContent ||
          "",
      ),
    null,
    { timeout: 10000 },
  )
  .catch(() => {});
check(
  "Spanish follows the lab language",
  /¿Qué grados enseña\?/.test(await teacher.locator(".fyw-q").innerText()),
);
await page.locator('[data-lang-mode="en"]').first().click();

/* phone */
const phone = await browser.newContext({
  viewport: { width: 390, height: 844 },
  serviceWorkers: "block",
});
const p2 = await phone.newPage();
await p2.goto(`${BASE}/access-practice-lab/`);
const s2 = p2.locator("[data-lab-pathfinder]");
await s2.waitFor({ state: "visible", timeout: 15000 });
const f2 = s2.locator('[data-pf="family"]');
await f2.locator(".fyw-branches .fyw-node", { hasText: "Grades K–1" }).click();
await p2.waitForTimeout(200);
await f2.locator(".fyw-branches .fyw-node", { hasText: "Talk with the school" }).click();
await p2.waitForTimeout(400);
const over = await p2.evaluate(() => document.documentElement.scrollWidth - innerWidth);
check("fits a phone", over <= 0, String(over));
const small = await p2.evaluate(
  () =>
    [
      ...document.querySelectorAll(
        "[data-lab-pathfinder] .fyw-node, [data-lab-pathfinder] .fyw-back",
      ),
    ]
      .filter((e) => e.offsetParent)
      .filter((e) => e.getBoundingClientRect().height < 44).length,
);
check("every target is at least 44px tall", small === 0, String(small));
await f2.scrollIntoViewIfNeeded();
if (SHOTS) await f2.screenshot({ path: join(SHOTS, "lab-pf-2-phone.png") });
if (SHOTS) {
  await page.goto(`${BASE}/access-practice-lab/`);
  await section.waitFor({ state: "visible" });
  await page.waitForTimeout(500);
  await page.screenshot({
    path: join(SHOTS, "lab-pf-0-home.png"),
    fullPage: false,
    clip: { x: 0, y: 0, width: 1280, height: 900 },
  });
  await section.scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(SHOTS, "lab-pf-0b-scrolled.png") });
}

/* Luma opens on the home from a chart step, and leaves with the home */
const p4 = await ctx.newPage();
p4.on("pageerror", (e) => /web-vitals/.test(e.message) || errors.push(e.message));
await p4.goto(`${BASE}/access-practice-lab/`);
const s4 = p4.locator("[data-lab-pathfinder]");
await s4.waitFor({ state: "visible", timeout: 15000 });
const f4 = s4.locator('[data-pf="family"]');
await f4.locator(".fyw-branches .fyw-node", { hasText: "Grades 6–8" }).click();
await f4.locator(".fyw-branches .fyw-node", { hasText: "Homework help" }).click();
await f4.locator(".fyw-luma", { hasText: "Get homework help from Luma" }).click();
const lumaPanel = p4.locator("[data-luma-panel]");
await lumaPanel.waitFor({ state: "visible", timeout: 10000 }).catch(() => {});
check("a Luma step opens Luma on the lab home", await lumaPanel.isVisible());
await p4.waitForTimeout(500);
if (SHOTS) await p4.screenshot({ path: join(SHOTS, "lab-pf-3-luma.png") });
await p4.evaluate(() => {
  history.pushState({}, "", "/access-practice-lab/practice");
  dispatchEvent(new PopStateEvent("popstate"));
});
await p4.waitForTimeout(1200);
check(
  "Luma leaves with the home",
  !(await lumaPanel.isVisible().catch(() => false)) &&
    (await p4.locator(".luma-launcher:visible").count()) === 0,
);

check("no page errors", errors.length === 0, errors.join(" | "));
await browser.close();
server.close();
const failed = results.filter((x) => !x).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);

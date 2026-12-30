#!/usr/bin/env node
// Student actions in the MSTAR and Games stages, in Chromium and WebKit (Safari does not focus a clicked checkbox).
//   node tools/verify-math-studio-mstar-browser.mjs
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { chromium, webkit } from "playwright";
import { REPO_ROOT } from "./lib/curriculum-source.mjs";

const TYPES = {
  ".html": "text/html",
  ".mjs": "text/javascript",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};
const server = createServer((req, res) => {
  let path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (path.endsWith("/")) path += "index.html";
  try {
    const body = readFileSync(join(REPO_ROOT, path));
    res.writeHead(200, { "content-type": TYPES[extname(path)] || "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const origin = `http://127.0.0.1:${server.address().port}`;
const plus = (id) =>
  JSON.parse(readFileSync(join(REPO_ROOT, `data/math-studio/plus/${id}.json`), "utf8"));
const LESSONS = readdirSync(join(REPO_ROOT, "data/math-studio/plus")).map((f) => f.slice(0, -5));
/** The first lesson, level and place that has this kind of question. */
function find(kind, ids = LESSONS) {
  for (const id of ids)
    for (const level of ["regular", "advanced"]) {
      const at = (plus(id).mstar?.[level] || []).findIndex((item) => item.kind === kind);
      if (at >= 0)
        return {
          id,
          at,
          level: level === "advanced" ? "challenge" : level,
          item: plus(id).mstar[level][at],
        };
    }
  throw new Error(`no ${kind} question found`);
}
const KEY = (id) => `ewl:math-studio:v1:${id}`;
/** The page saves a moment after each change. */
const readState = async (page, id) => {
  await page.waitForTimeout(900);
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key)), KEY(id));
};

async function openAt(browser, q, stage = "mstar") {
  const page = await browser.newPage({ viewport: { width: 1366, height: 700 } });
  await page.goto(`${origin}/math/studio/${q.id}/#${stage}`);
  await page.waitForSelector(".ms-stagebar [aria-current]");
  await page.click(`button[data-level="${q.level}"]`);
  if (stage === "mstar") await page.click(`#ms-mstar .mt-dots [data-go="${q.at}"]`);
  return page;
}

let checks = 0;
const ok = (value, message) => {
  assert.ok(value, message);
  checks += 1;
};
async function run(name, browser) {
  // Choose several: an extra pick is refused, and what is ticked is what is saved.
  const ms = find("ms");
  let page = await openAt(browser, ms);
  const boxes = page.locator('#ms-mstar input[type="checkbox"]');
  const need = ms.item.correct.length;
  for (let i = 0; i <= need; i += 1) await boxes.nth(i).click();
  ok(
    (await page.locator("#ms-mstar input:checked").count()) === need,
    `${name}: an extra pick is unticked`,
  );
  let state = await readState(page, ms.id);
  ok(
    state.mstar.items[ms.item.id].value.length === need,
    `${name}: the saved picks match the screen`,
  );
  await page.close();

  // A number: not a number costs nothing, a repeat costs nothing, a right answer moves focus to the message.
  const num = find("num");
  page = await openAt(browser, num);
  const check = page.locator("#ms-mstar [data-check]");
  await page.fill("#mt-num", "abc");
  await check.click();
  state = await readState(page, num.id);
  ok(!state.mstar.items[num.item.id].tries, `${name}: text is not counted as a try`);
  await page.fill("#mt-num", "987654");
  await check.dblclick();
  state = await readState(page, num.id);
  ok(state.mstar.items[num.item.id].tries === 1, `${name}: a double click is one try`);
  ok(
    (await page.locator("#ms-mstar [data-reveal]").count()) === 0,
    `${name}: the answer stays locked after one try`,
  );
  await page.fill("#mt-num", String(num.item.answer));
  await check.click();
  ok(
    await page.evaluate(() => document.activeElement?.classList.contains("mt-fb")),
    `${name}: focus goes to the message`,
  );
  await page.close();

  // The skip link stays on the stage.
  page = await openAt(browser, num);
  await page.evaluate(() => {
    location.hash = "#ms-main";
  });
  await page.waitForTimeout(100);
  ok(
    (await page.evaluate(() => document.body.dataset.stage)) === "mstar",
    `${name}: the skip link keeps the stage`,
  );

  // Damaged saved work still opens, and saved text is never run as HTML.
  await readState(page, num.id);
  await page.evaluate(
    ([key, id]) => {
      const saved = JSON.parse(localStorage.getItem(key));
      saved.mstar = { at: { regular: -1 }, items: null };
      saved.apply.checks = {
        guide: { val: "1", msg: '<img src=x onerror="window.hit=1">' },
        word: { val: "1", msg: '<img src=x onerror="window.hit=1">' },
      };
      addEventListener("pagehide", () => localStorage.setItem(key, JSON.stringify(saved)));
      return id;
    },
    [KEY(num.id), num.id],
  );
  const errors = [];
  page.on("pageerror", (error) => {
    if (!/web-vitals/.test(String(error))) errors.push(String(error));
  });
  await page.reload();
  await page.waitForSelector(".ms-stagebar [aria-current]");
  await page.waitForTimeout(300);
  ok(errors.length === 0, `${name}: damaged work opens without errors: ${errors[0]}`);
  ok(
    (await page.locator(".ms-stage:not([hidden])").count()) === 1,
    `${name}: one stage shows after damaged work`,
  );
  ok(!(await page.evaluate(() => window.hit)), `${name}: saved text does not run`);
  await page.close();

  // Bigger text during a game keeps the game.
  page = await openAt(browser, { id: "7-4", level: "regular" }, "games");
  await page.click("[data-play-skill]");
  await page.waitForSelector("[data-games-stage] .sg");
  await page.evaluate(() => {
    document.querySelector("[data-games-stage] .sg").dataset.same = "yes";
  });
  await page.locator("[data-games-stage] .sg button[data-do]").first().focus();
  await page.click("#ms-help-open");
  await page.locator('[data-help-choice="big"]').focus();
  await page.keyboard.press("Space");
  ok(
    await page.evaluate(
      () =>
        document.body.classList.contains("ms-big") &&
        document.activeElement?.dataset.helpChoice === "big" &&
        document.querySelector("[data-games-stage] .sg")?.dataset.same === "yes",
    ),
    `${name}: bigger text leaves the game and focus alone`,
  );
  await page.close();

  // Play, back, play before the game has loaded: one game, not two.
  page = await openAt(browser, { id: "7-4", level: "regular" }, "games");
  await page.evaluate(() => {
    const play = document.querySelector("[data-play-skill]");
    play.click();
    document.querySelector("[data-games-back]").click();
    play.click();
  });
  await page.waitForSelector("[data-games-stage] .sg");
  await page.waitForTimeout(400);
  ok((await page.locator("[data-games-stage] .sg").count()) === 1, `${name}: only one game opens`);
  await page.close();
}

try {
  for (const [name, engine] of [
    ["chromium", chromium],
    ["webkit", webkit],
  ]) {
    const browser = await engine.launch();
    try {
      await run(name, browser);
    } finally {
      await browser.close();
    }
  }
  console.log(`MSTAR and Games actions: ${checks} checks hold in Chromium and WebKit.`);
} finally {
  server.close();
}

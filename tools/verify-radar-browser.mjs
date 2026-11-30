// The Misconception Radar on the 6-6 family homework page, driven the way a family drives it.
// Usage: node tools/verify-radar-browser.mjs
//
// Proves in Chromium what the source gates cannot: the page does nothing while the flag is off; with it on, a wrong
// pick is named, the SAME pattern on a second problem produces a named pattern card, the 3-problem mini-practice runs
// and ends without a score, the Parent Coach hook carries a question and no answer, Spanish is shown, a right answer
// on a missed item stops it counting, "clear" erases everything, nothing leaves the device, and a phone has no
// sideways scroll. A missing browser is a SKIP, never a pass.
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, resolve } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";
import { REPO_ROOT } from "./lib/curriculum-source.mjs";
import { skipExit } from "./lib/skip-exit.mjs";

const ROOT = resolve(REPO_ROOT);
const TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
};
const server = createServer((req, res) => {
  let path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  if (path.endsWith("/")) path += "index.html";
  const file = [path, `${path}.html`, join("public", path)]
    .map((p) => resolve(ROOT, `.${p.startsWith("/") ? p : `/${p}`}`))
    .find((f) => f.startsWith(`${ROOT}/`) && existsSync(f) && statSync(f).isFile());
  if (!file) return void res.writeHead(404).end("Not found");
  res.writeHead(200, {
    "Content-Type": TYPES[extname(file)] || "application/octet-stream",
    "Cache-Control": "no-store",
  });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const origin = `http://127.0.0.1:${server.address().port}`;

let browser;
try {
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
} catch (error) {
  server.close();
  process.exit(
    skipExit(
      `Chromium could not be launched (${error.message})`,
      "Install a browser (npx playwright install chromium) or set PW_CHROMIUM_PATH.",
    ),
  );
}

const problems = [];
const check = (name, ok, detail = "") => {
  if (!ok) problems.push(`${name}${detail ? `: ${detail}` : ""}`);
};
const IGNORED_CONSOLE = [
  /web-vitals/,
  /Failed to load resource/,
  /homework-lesson-models/,
  /\/api\//,
];

async function open(context, query = "", viewport) {
  const page = await context.newPage();
  if (viewport) await page.setViewportSize(viewport);
  const errors = [];
  const requests = [];
  page.on(
    "pageerror",
    (e) =>
      !IGNORED_CONSOLE.some((r) => r.test(String(e.message))) && errors.push(String(e.message)),
  );
  page.on(
    "console",
    (m) =>
      m.type() === "error" &&
      !IGNORED_CONSOLE.some((r) => r.test(m.text())) &&
      errors.push(m.text()),
  );
  page.on("request", (r) => requests.push({ method: r.method(), url: r.url() }));
  await page.goto(`${origin}/lessons/6-6/homework.html${query}`, { waitUntil: "load" });
  await page.waitForFunction(
    "typeof checkProblem === 'function' && document.body.dataset.homeworkRoute",
  );
  await page.evaluate(() => window.switchHomeworkTab("check"));
  return { page, errors, requests };
}

/** Answer problem section `item` (matched by stem key) with the first choice carrying `tag` (or the right one). */
const answer = (page, stemStart, tag) =>
  page.evaluate(
    async ([start, wanted]) => {
      const section = [...document.querySelectorAll(".problem-section")].find((s) =>
        s.querySelector(".mc-options[data-radar-item]")?.dataset.radarItem.startsWith(start),
      );
      if (!section) return { missing: start };
      const box = section.querySelector(".mc-options");
      const tags = JSON.parse(box.dataset.radarTags);
      const value = wanted ? String(tags.indexOf(wanted)) : box.dataset.correct;
      if (value === "-1") return { noTag: wanted };
      section.querySelector(`input[type='radio'][value='${value}']`).click();
      window.checkProblem(parseInt(section.id.replace("problem_", ""), 10));
      await new Promise((r) => setTimeout(r, 200));
      return { ok: true };
    },
    [stemStart, tag],
  );

const TAG = "expr-multiply-coefficients";
const FIRST = "combine the like terms 6y 2y";
const SECOND = "simplify 5a 3 2a";

// ---- 1. the flag is off: the page does nothing -------------------------------------------------
{
  const context = await browser.newContext();
  const { page, errors } = await open(context);
  check(
    "flag off: runtime did not start",
    (await page.evaluate("typeof window.EWLRadar")) === "undefined",
  );
  assert.ok((await answer(page, FIRST, TAG)).ok);
  assert.ok((await answer(page, SECOND, TAG)).ok);
  check("flag off: no chip", (await page.locator(".hw-radar-chip").count()) === 0);
  check("flag off: no card", (await page.locator("#hw-radar-card").count()) === 0);
  check(
    "flag off: nothing stored",
    (await page.evaluate(() => localStorage.getItem("ewl-radar:v1:6-6"))) === null,
  );
  check("flag off: console errors", errors.length === 0, errors.join(" | "));
  await context.close();
}

// ---- 2. the flag is on: name, pattern, practice, coach hook ------------------------------------
{
  const context = await browser.newContext();
  const { page, errors, requests } = await open(context, "?radar=on");
  await page.waitForFunction("typeof window.EWLRadar === 'object'");

  assert.ok((await answer(page, FIRST, TAG)).ok);
  const chip = page.locator(".hw-radar-chip").first();
  check("one wrong pick is named", /Multiplied the coefficients/.test(await chip.innerText()));
  check(
    "the chip has the Spanish name",
    /Multiplicó los coeficientes/.test(await chip.locator(".lang-es").first().textContent()),
  );
  check("one pick is not a pattern", (await page.locator("#hw-radar-card").count()) === 0);
  let snap = await page.evaluate(() => window.EWLRadar.snapshot("en"));
  check(
    "coach hook names the last pick",
    snap.last?.tag === TAG && /What does 5a mean/.test(snap.last.ask),
  );
  check("coach hook has no pattern yet", snap.patterns.length === 0 && snap.hints.length === 1);

  assert.ok((await answer(page, SECOND, TAG)).ok);
  const card = page.locator("#hw-radar-card");
  check(
    "a repeat across two problems makes a pattern card",
    (await card.count()) === 1 && /Radar noticed a pattern/.test(await card.innerText()),
  );
  snap = await page.evaluate(() => window.EWLRadar.snapshot("en"));
  check(
    "coach hook carries the named pattern",
    snap.patterns[0]?.tag === TAG && snap.patterns[0].count === 2,
  );
  const es = await page.evaluate(() => window.EWLRadar.snapshot("es"));
  check("coach hook speaks Spanish", /¿Qué significa 5a\?/.test(es.patterns[0]?.ask || ""));
  check("coach hook carries no answer", !/\b(7a|7x|7y|correct)/i.test(JSON.stringify(snap)));
  check(
    "the card names the child's thinking, not the child",
    !/wrong|incorrect|bad at/i.test(await card.innerText()),
  );
  const log = await page.evaluate(() => JSON.parse(localStorage.getItem("ewl-radar:v1:6-6")));
  check(
    "the log keeps tags and item keys only",
    log.picks.length === 2 && log.picks.every((p) => Object.keys(p).sort().join() === "item,t,tag"),
  );

  const axe = await new AxeBuilder({ page })
    .include("#hw-radar-card")
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  check(
    "axe on the card",
    axe.violations.filter((v) => ["serious", "critical"].includes(v.impact)).length === 0,
    axe.violations.map((v) => v.id).join(","),
  );
  for (const b of await card.locator("button").all()) {
    const box = await b.boundingBox();
    check(
      "card target is 44px",
      box && box.height >= 43.5 && box.width >= 43.5,
      `${Math.round(box?.width)}x${Math.round(box?.height)}`,
    );
  }

  await card
    .getByRole("button", { name: /Try 3 quick problems/ })
    .first()
    .click();
  await page.waitForFunction(
    "document.querySelector('#hw-radar-title')?.textContent.includes('Problem 1 of 3')",
  );
  check(
    "practice moves focus to its heading",
    (await page.evaluate(() => document.activeElement?.id)) === "hw-radar-title",
  );
  for (let n = 1; n <= 3; n++) {
    const wrongOnly = page.locator("#hw-radar-card .hw-radar-choice:not(.is-right)");
    check(`practice ${n}: three choices`, (await wrongOnly.count()) === 3);
    // a wrong choice first: it names the thinking and does not reveal the answer or advance
    const stem = await page.locator("#hw-radar-card .hw-radar-stem").first().innerText();
    const choices = await wrongOnly.allInnerTexts();
    let rightIndex = -1;
    for (let i = 0; i < choices.length; i++) {
      await page.locator("#hw-radar-card .hw-radar-choice").nth(i).click();
      const fb = await page.locator("#hw-radar-card .hw-radar-fb").innerText();
      if (/That works/.test(fb)) {
        rightIndex = i;
        break;
      }
      check(
        `practice ${n}: wrong choice shows kind feedback`,
        /may have/.test(fb) || /Quizás/.test(fb),
        fb,
      );
      check(
        `practice ${n}: next stays hidden until right`,
        await page.locator("#hw-radar-card .hw-radar-actions .btn-primary").first().isHidden(),
      );
    }
    check(`practice ${n}: a right choice exists (${stem.slice(0, 30)})`, rightIndex >= 0);
    await page.locator("#hw-radar-card .hw-radar-actions .btn-primary").first().click();
  }
  await page.waitForFunction(
    "document.querySelector('#hw-radar-title')?.textContent.includes('You practiced this idea')",
  );
  check(
    "finishing shows no score, grade or streak",
    !/\b(score|points?|grade|streak|\d+\s*\/\s*\d+|%)\b/i.test(await card.innerText()),
  );
  const after = await page.evaluate(() => JSON.parse(localStorage.getItem("ewl-radar:v1:6-6")));
  check("practice is remembered on the device", after.practiced[TAG] === 1);

  // a right answer on a missed item stops it counting
  assert.ok((await answer(page, FIRST, null)).ok);
  snap = await page.evaluate(() => window.EWLRadar.snapshot("en"));
  check(
    "fixing an item removes it from the pattern",
    snap.patterns.length === 0 && snap.hints.length === 1,
  );

  // a Learn-stop button (spiral) joins the same log
  const spiral = await page.evaluate(() => {
    const b = [...document.querySelectorAll("button.hw-spiral-opt-btn[data-radar-tag]")].find(
      (x) => x.dataset.radarTag === "expr-add-before-multiply",
    );
    if (!b) return false;
    b.click();
    return true;
  });
  check(
    "a spiral choice is logged",
    spiral &&
      (await page.evaluate(() => window.EWLRadar.snapshot("en").last?.tag)) ===
        "expr-add-before-multiply",
  );
  check(
    "a spiral wrong choice shows its own feedback",
    /You may have added/.test(
      await page
        .locator(
          ".hw-spiral-opt-btn[data-radar-tag] ~ .hw-radar-chip, .hw-spiral-options + .hw-radar-chip",
        )
        .first()
        .innerText()
        .catch(() => ""),
    ),
  );

  // clear
  await page.evaluate(() => window.EWLRadar.clear());
  check(
    "clear erases the log",
    (await page.evaluate(() => localStorage.getItem("ewl-radar:v1:6-6"))) === null,
  );
  check("clear closes the card", (await page.locator("#hw-radar-card").count()) === 0);

  // privacy: no request leaves the origin, and only GETs happen
  const foreign = requests.filter((r) => !r.url.startsWith(origin));
  check("no request leaves the origin", foreign.length === 0, foreign.map((r) => r.url).join(","));
  check(
    "no write request",
    requests.every((r) => r.method === "GET"),
  );
  check(
    "practice file is fetched only on demand",
    requests.filter((r) => /homework-radar-practice/.test(r.url)).length === 1,
  );
  check("console errors", errors.length === 0, errors.join(" | "));
  await context.close();
}

// ---- 3. a phone: the card never causes sideways scroll -----------------------------------------
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const { page } = await open(context, "?radar=on", { width: 390, height: 844 });
  await page.waitForFunction("typeof window.EWLRadar === 'object'");
  await answer(page, FIRST, TAG);
  await answer(page, SECOND, TAG);
  await page.locator("#hw-radar-card").waitFor();
  check(
    "phone: no horizontal scroll with the card open",
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
  );
  const small = await page.evaluate(
    () =>
      [...document.querySelectorAll("#hw-radar-card, #hw-radar-card *")].filter(
        (e) =>
          e.childNodes.length &&
          [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) &&
          e.offsetParent &&
          parseFloat(getComputedStyle(e).fontSize) < 12.99,
      ).length,
  );
  check("phone: no text under 13px in the card", small === 0, String(small));
  await context.close();
}

await browser.close();
server.close();
if (problems.length) {
  console.error(`FAIL verify-radar-browser: ${problems.length} problem(s)`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(
  "PASS verify-radar-browser: flag off is inert; named pick, pattern card, 3-problem practice, coach hook EN/ES, spiral log, clear, privacy, phone",
);

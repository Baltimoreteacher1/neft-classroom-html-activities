// The Math Studio Counterexample Machine and Step Checker, driven the way a student drives them.
// Usage: node tools/verify-math-studio-checker-browser.mjs
// Proves in Chromium: 3x, 3*x and x*3 all check equivalent; a difference names a value in English and in Spanish;
// the keypad inserts at the caret of the focused field; equations are checked line by line and the first broken line
// is flagged; the language switch re-words the result; nothing leaves the device; axe is clean. A missing browser is a SKIP.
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
};
const server = createServer((req, res) => {
  let path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  if (path.endsWith("/")) path += "index.html";
  const file = [path, `${path}.html`]
    .map((p) => resolve(ROOT, `.${p}`))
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
      "Install a browser or set PW_CHROMIUM_PATH.",
    ),
  );
}
const problems = [];
const check = (name, ok, detail = "") =>
  ok || problems.push(`${name}${detail ? `: ${detail}` : ""}`);
const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await context.newPage();
const errors = [];
const requests = [];
page.on("pageerror", (e) => errors.push(String(e.message)));
page.on("request", (r) => requests.push({ method: r.method(), url: r.url() }));
await page.goto(`${origin}/curriculum/family-connections/math-studio/#tools`, {
  waitUntil: "load",
});
await page.waitForSelector("#counter-check");

const compare = async (a, b) => {
  await page.fill("#counter-student", a);
  await page.fill("#counter-target", b);
  await page.click("#counter-check");
  return page.locator("#counter-result").innerText();
};
for (const form of ["3x", "3*x", "x*3"])
  check(`typed form ${form}`, /equivalent for every value/.test(await compare(form, "x + 2x")));
const diff = await compare("2x + 3", "2x + 4");
check(
  "English counterexample",
  /At x = \d+, yours is -?\d+ and the target is -?\d+, so they're not equivalent/.test(diff),
  diff,
);

// keypad inserts at the caret of the focused field
await page.fill("#counter-student", "");
await page.focus("#counter-student");
for (const label of ["x", "+", "x"])
  await page
    .locator("#counter-keypad .key", { hasText: new RegExp(`^${label === "+" ? "\\+" : label}$`) })
    .first()
    .click();
check("keypad inserts", (await page.inputValue("#counter-student")) === "x+x");
check(
  "keypad targets are 44px",
  await page
    .locator("#counter-keypad .key")
    .evaluateAll((els) =>
      els.every(
        (e) => e.getBoundingClientRect().height >= 43.5 && e.getBoundingClientRect().width >= 43.5,
      ),
    ),
);

// Spanish: the language switch re-words the result
await compare("2x + 3", "2x + 4");
await page.evaluate(() =>
  document.querySelector("[data-lang='es'], #lang-es, button[aria-label*='Español' i]")?.click(),
);
const spanishPressed = await page.evaluate(() => document.documentElement.lang === "es");
if (spanishPressed)
  check(
    "Spanish result re-worded",
    /Con x = \d+, la tuya da/.test(await page.locator("#counter-result").innerText()),
  );
else {
  // fall back to the page's stored language, then reload
  await page.evaluate(() => {
    const k = Object.keys(localStorage).find((x) => /studio|math/i.test(x));
    if (k) {
      const v = JSON.parse(localStorage.getItem(k) || "{}");
      v.lang = "es";
      localStorage.setItem(k, JSON.stringify(v));
    }
  });
  await page.reload();
  await page.waitForSelector("#counter-check");
  const es = await compare("2x + 3", "2x + 4");
  check(
    "Spanish counterexample",
    /Con x = \d+, la tuya da -?\d+ y la meta da -?\d+, así que no son equivalentes/.test(es),
    es,
  );
}

// equations, line by line, first broken line flagged
await page.fill("#step-lines", "2x + 3 = 11\n2x = 8\nx = 4");
await page.click("#step-check");
check(
  "correct equation chain has no break",
  (await page.locator("#step-result .first-break").count()) === 0 &&
    (await page.locator("#step-result li[data-status='ok']").count()) === 2,
);
await page.fill("#step-lines", "2x + 3 = 11\n2x = 14\nx = 7");
await page.click("#step-check");
const flagged = await page.locator("#step-result .first-break").innerText();
check(
  "first broken line is flagged with a value",
  /2x = 14/.test(flagged) && /\d/.test(flagged),
  flagged,
);
await page.fill("#step-lines", "x");
await page.click("#step-check");
check("too few lines is explained", /2|12/.test(await page.locator("#step-result").innerText()));

const axe = await new AxeBuilder({ page })
  .include("#counterexample, #step-checker")
  .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
  .analyze();
check(
  "axe",
  axe.violations.filter((v) => ["serious", "critical"].includes(v.impact)).length === 0,
  axe.violations.map((v) => v.id).join(","),
);
check(
  "no request leaves the origin",
  requests.every((r) => r.url.startsWith(origin)),
);
check(
  "no write request",
  requests.every((r) => r.method === "GET"),
);
check("console errors", errors.length === 0, errors.join(" | "));
check(
  "phone: no horizontal scroll",
  await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
);
await browser.close();
server.close();
if (problems.length) {
  console.error(`FAIL verify-math-studio-checker-browser: ${problems.length} problem(s)`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(
  "PASS verify-math-studio-checker-browser: typed forms, EN/ES counterexample, keypad, equation steps, privacy, axe, phone",
);

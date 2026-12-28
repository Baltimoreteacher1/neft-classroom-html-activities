// Screen-reader names on a family page follow the page language. Visible text was already Spanish;
// the problem buttons, the practice region, the picture clue and two math figures were not.
import assert from "node:assert/strict";
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { chromium } from "playwright";
import { skipExit } from "./lib/skip-exit.mjs";

const ROOT = new URL("../", import.meta.url).pathname;
const MIME = {
  ".css": "text/css",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};
const server = createServer((request, response) => {
  let file = normalize(join(ROOT, decodeURIComponent(new URL(request.url, "http://x").pathname)));
  if (file.startsWith(ROOT) && existsSync(file) && statSync(file).isDirectory())
    file = join(file, "index.html");
  if (!file.startsWith(ROOT) || !existsSync(file)) return response.writeHead(404).end();
  response.setHeader("content-type", MIME[extname(file)] || "application/octet-stream");
  createReadStream(file).pipe(response);
});

let browser;
try {
  browser = await chromium.launch();
} catch (error) {
  skipExit(`no browser: ${error.message.split("\n")[0]}`);
}
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const origin = `http://127.0.0.1:${server.address().port}`;
const ENGLISH =
  /^(Listen to question|Check answer for problem|Your Turn problems|Draw the arrows|Illustration of|Picture of|This week$|Steps$|Tonight in numbers|Tonight at a glance|Problems$|Practice options|Adaptive practice actions|Gold trophy|Family question|Two-session lesson|\d of 3 stars|\d+ (and \d+ )?over \d+$)|\d and \d+ over/;

/** Walks every stop and returns the spoken names it can see there. */
async function names(page) {
  const found = new Set();
  const read = async () => {
    for (const name of await page.evaluate(() =>
      [...document.querySelectorAll("[aria-label], img[alt]")]
        .filter((e) => e.checkVisibility())
        .map((e) => e.getAttribute("aria-label") || e.getAttribute("alt")),
    ))
      if (name) found.add(name);
  };
  await read();
  const stops = page.locator(".homework-tab-btn");
  for (let n = 0; n < (await stops.count()); n++) {
    await stops.nth(n).click();
    await page.waitForTimeout(250);
    await read();
  }
  return [...found];
}

try {
  for (const lesson of ["3-2", "6-8", "6-10-part2"]) {
    const spoken = {};
    for (const lang of ["en", "es"]) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await context.newPage();
      await page.goto(`${origin}/lessons/${lesson}/homework.html?lang=${lang}`, {
        waitUntil: "load",
      });
      await page.waitForFunction(() => document.documentElement.dataset.hwLabRelease !== undefined);
      spoken[lang] = await names(page);
      await context.close();
    }
    // English pages keep their picture descriptions.
    if (lesson === "3-2")
      assert.ok(
        spoken.en.some((name) => /^(Illustration|Picture) of/.test(name)),
        `${lesson}: the English page lost its picture descriptions`,
      );
    // Control: the same reader must find the English names on the English page.
    assert.ok(spoken.en.includes("Check answer for problem 1"), `${lesson}: reader found nothing`);
    assert.ok(spoken.es.includes("Revisar la respuesta del problema 1"), `${lesson}: no Spanish`);
    assert.deepEqual(
      spoken.es.filter((name) => ENGLISH.test(name)),
      [],
      `${lesson}: English screen-reader names on the Spanish page`,
    );
  }
  // Switching there and back returns every served English name, also when the page opened in Spanish.
  const served = () =>
    [...document.querySelectorAll("[data-aria-es]")].map((e) => [
      e.getAttribute("aria-label"),
      e.dataset.ariaEs,
    ]);
  for (const saved of ["en", "es"]) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await context.addInitScript((mode) => localStorage.setItem("hw_lang_mode", mode), saved);
    const page = await context.newPage();
    await page.goto(`${origin}/lessons/3-2/homework.html`, { waitUntil: "load" });
    await page.waitForFunction(() => document.documentElement.dataset.hwLabRelease !== undefined);
    const to = async (mode) => {
      await page.evaluate(
        (m) => document.querySelector(`.lang-toggle-btn[data-lang-mode="${m}"]`).click(),
        mode,
      );
      return page.evaluate(served);
    };
    const spanish = await to("es");
    assert.ok(spanish.length > 10, `opened in ${saved}: nothing to compare`);
    assert.deepEqual(
      spanish.filter(([name, es]) => name !== es),
      [],
      `opened in ${saved}: a control kept its English name in Spanish`,
    );
    const english = await to("en");
    assert.deepEqual(
      english.filter(([name, es]) => !name || name === es),
      [],
      `opened in ${saved}: the English name did not come back`,
    );
    assert.ok(english.some(([name]) => name === "Check answer for problem 1"));
    await context.close();
  }
  console.log(
    "family Spanish screen-reader names: OK (3 lessons, every stop, both switch directions)",
  );
} finally {
  await browser.close();
  server.close();
}

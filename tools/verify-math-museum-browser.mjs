// Math Museum in a real browser: practice studios, Unit 4, learning labs, family Math Studio and homework Play.
// Usage: node tools/verify-math-museum-browser.mjs [--practice-only] [--out=<dir>]
// Serves the source tree. Vite-only resources and web-vitals are build-time and ignored. A missing browser SKIPS.
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, resolve } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";
import { REPO_ROOT } from "./lib/curriculum-source.mjs";

const practiceOnly = process.argv.includes("--practice-only");
// --dist serves the built output (run `npm run build` first) instead of the source tree.
const ROOT = process.argv.includes("--dist") ? join(REPO_ROOT, "dist") : REPO_ROOT;
const outDir = process.argv.find((a) => a.startsWith("--out="))?.slice(6);
if (outDir) mkdirSync(outDir, { recursive: true });
const STORE = "ewl-math-exhibits-v1";
const types = {
  ".html": "text/html",
  ".json": "application/json",
  ".mjs": "text/javascript",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".webp": "image/webp",
};
const server = createServer((req, res) => {
  let path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  if (path.endsWith("/")) path += "index.html";
  let file = resolve(ROOT, `.${path}`);
  if (!file.startsWith(`${resolve(ROOT)}/`)) return res.writeHead(403).end();
  if (!existsSync(file) || !statSync(file).isFile()) file = join(ROOT, "public", path);
  if (!existsSync(file) || !statSync(file).isFile()) return res.writeHead(404).end("not found");
  res.writeHead(200, {
    "content-type": types[extname(file)] || "application/octet-stream",
    "cache-control": "no-store",
  });
  res.end(readFileSync(file));
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const base = `http://127.0.0.1:${server.address().port}`;

let browser;
try {
  browser = await chromium.launch({ headless: true });
} catch (error) {
  console.log(
    `SKIP validate:math-museum-browser: no browser (${String(error.message).split("\n")[0]})`,
  );
  server.close();
  process.exit(process.env.CI ? 1 : 0);
}

const failures = [];
let checks = 0;
const ok = (cond, message) => {
  checks += 1;
  if (!cond) failures.push(message);
};
const IGNORED = /web-vitals|Failed to load resource|favicon|net::ERR/i;

async function open(context, url, tag, errors) {
  const page = await context.newPage();
  page.on("pageerror", (e) => !IGNORED.test(e.message) && errors.push(`${tag}: ${e.message}`));
  page.on(
    "console",
    (m) => m.type() === "error" && !IGNORED.test(m.text()) && errors.push(`${tag}: ${m.text()}`),
  );
  await page.goto(`${base}${url}`, { waitUntil: "load" });
  return page;
}
const keysExcept = (page) =>
  page.evaluate(
    (store) =>
      Object.fromEntries(
        Object.keys(localStorage)
          .filter((k) => k !== store)
          .sort()
          .map((k) => [k, localStorage.getItem(k)]),
      ),
    STORE,
  );
const museumRequests = (reqs) => reqs.filter((u) => /math-museum\/(museum\.(mjs|css))/.test(u));

/** axe (WCAG 2.x A/AA and 2.2 AA) scoped to the open gallery; serious and critical findings fail. */
async function axeGallery(page, name) {
  const result = await new AxeBuilder({ page })
    .include(".math-museum")
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  const bad = result.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  ok(bad.length === 0, `${name}: axe ${bad.map((v) => `${v.id} (${v.nodes.length})`).join(", ")}`);
}

/** The shared walk: collapsed first, loads on open, then every interaction. `host` is the element holding the invitation. */
async function walk({ name, url, unit, setup, es, noSwitch }) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  const reqs = [];
  const page = await context.newPage();
  page.on("request", (r) => reqs.push(r.url()));
  page.on("pageerror", (e) => !IGNORED.test(e.message) && errors.push(`${name}: ${e.message}`));
  page.on(
    "console",
    (m) => m.type() === "error" && !IGNORED.test(m.text()) && errors.push(`${name}: ${m.text()}`),
  );
  await page.goto(`${base}${url}`, { waitUntil: "load" });
  if (setup) await setup(page);
  const root = page.locator(".math-museum").first();
  await root.waitFor({ state: "attached", timeout: 15000 });
  ok((await page.locator(".math-museum").count()) === 1, `${name}: exactly one invitation`);
  ok((await root.getAttribute("open")) === null, `${name}: collapsed at first`);
  ok(museumRequests(reqs).length === 0, `${name}: gallery code not requested before opening`);
  // keyboard open
  await root.locator("summary").focus();
  await page.keyboard.press("Enter");
  await page.locator(".mm-layout").waitFor({ timeout: 15000 });
  ok(museumRequests(reqs).length >= 1, `${name}: gallery loads on opening`);
  const before = await keysExcept(page);
  // live slider
  const slider = root.locator("[data-mm-value]").first();
  const svg0 = await root.locator("[data-mm-stage]").innerHTML();
  const max = await slider.getAttribute("max");
  await slider.fill(max);
  const svg1 = await root.locator("[data-mm-stage]").innerHTML();
  ok(svg0 !== svg1, `${name}: slider redraws the exhibit`);
  ok(
    (await root.locator('[data-mm-output="0"]').textContent()) === max,
    `${name}: slider output follows`,
  );
  // prediction feedback: wrong, then the model's own answer
  const input = root.locator("[name=prediction]");
  await input.fill("7777");
  await root.locator(".mm-prediction button").click();
  ok(
    /another strategy|otra estrategia/i.test(
      await root.locator("[data-mm-feedback]").textContent(),
    ),
    `${name}: wrong answer gets a retry prompt`,
  );
  await input.fill("abc");
  await root.locator(".mm-prediction button").click();
  ok(
    /number|número/i.test(await root.locator("[data-mm-feedback]").textContent()),
    `${name}: non-number is explained`,
  );
  await root.locator("[data-mm-lens]").click();
  const eq = (await root.locator("[data-mm-equation]").textContent()).trim();
  ok(
    eq.length > 2 && (await root.locator("[data-mm-equation]").isVisible()),
    `${name}: lens shows the equation`,
  );
  // The expected answer comes from the shipped model itself, evaluated at the slider values on screen.
  const answer = await page.evaluate(async (unit) => {
    const { exhibit } = await import("/assets/math-museum/models.mjs");
    const values = [...document.querySelectorAll(".math-museum [data-mm-value]")].map((el) =>
      Number(el.value),
    );
    return String(exhibit(unit, values).answer);
  }, unit);
  await input.fill(answer);
  await root.locator(".mm-prediction button").click();
  ok(
    /matches|coincide/i.test(await root.locator("[data-mm-feedback]").textContent()),
    `${name}: the model's answer is accepted (${answer})`,
  );
  await axeGallery(page, `${name} (English)`);
  await root.locator(".mm-hint summary").click();
  ok(await root.locator("[data-mm-hint]").isVisible(), `${name}: hint opens`);
  // before view is a fixed snapshot
  await root.locator("[data-mm-compare]").click();
  const snap = await root.locator("[data-mm-before] svg").first().innerHTML();
  await slider.fill(await slider.getAttribute("min"));
  ok(
    (await root.locator("[data-mm-before] svg").first().innerHTML()) === snap,
    `${name}: before view stays fixed`,
  );
  // note, collect, persistence
  const note = `note from ${name} <b>bold</b>`;
  await root.locator("[data-mm-note]").fill(note);
  await root.locator("[data-mm-collect]").click();
  ok((await root.locator("[data-mm-collection] article").count()) === 1, `${name}: collected`);
  ok(
    (await root.locator("[data-mm-collection] b").count()) === 0,
    `${name}: notes are text, not markup`,
  );
  if (noSwitch)
    ok(
      (await root.locator("[data-mm-lang]").count()) === 0,
      `${name}: no in-gallery language switch where the page owns language`,
    );
  else {
    // in-gallery language switch keeps keyboard focus
    const esBtn = root.locator('[data-mm-lang="es"]');
    await esBtn.focus();
    await page.keyboard.press("Enter");
    ok(
      await root.locator('[data-mm-lang="es"]:focus').count(),
      `${name}: focus stays on the language switch after rerender`,
    );
    ok(
      (await root
        .locator(".mm-host, [data-mm-save]")
        .first()
        .evaluate((e) => e.closest("[lang]")?.lang)) === "es-419",
      `${name}: gallery switched to Spanish`,
    );
    await axeGallery(page, `${name} (Spanish)`);
    await root.locator('[data-mm-lang="en"]').click();
  }
  // score and progress isolation: nothing outside the museum key changed
  const after = await keysExcept(page);
  ok(
    JSON.stringify(before) === JSON.stringify(after),
    `${name}: no other stored key changed (${Object.keys(after)
      .filter((k) => before[k] !== after[k])
      .join(",")})`,
  );
  // phone layout
  await page.setViewportSize({ width: 375, height: 800 });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  ok(overflow <= 1, `${name}: no horizontal overflow at 375px (${overflow})`);
  await page.setViewportSize({ width: 1280, height: 900 });
  if (outDir) await root.screenshot({ path: join(outDir, `${name}.png`) });
  // external language switch (the host page's own control) does not steal focus
  if (es) {
    await es(page);
    await page
      .waitForFunction(
        () =>
          document.querySelector(".mm-host")?.lang === "es" ||
          document.querySelector(".math-museum [lang=es]"),
        null,
        { timeout: 5000 },
      )
      .catch(() => {});
    ok(
      (await root.locator(".mm-host").evaluate((e) => e.lang)) === "es-419",
      `${name}: follows the page's language switch`,
    );
  }
  // persistence across reload
  await page.reload({ waitUntil: "load" });
  if (setup) await setup(page);
  const again = page.locator(".math-museum").first();
  await again.locator("summary").click();
  await again.locator(".mm-layout").waitFor({ timeout: 15000 });
  ok(
    (await again.locator("[data-mm-note]").inputValue()) === note,
    `${name}: draft restored after reload`,
  );
  ok(
    (await again.locator("[data-mm-collection] article").count()) === 1,
    `${name}: collection restored after reload`,
  );
  await page.close();
  await context.close();
  failures.push(...errors);
}

const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
await walk({
  name: "practice-6-1",
  unit: 6,
  url: "/math/practice-studio/6-1/index.html",
  es: async (page) => {
    await page.evaluate(() => document.body.classList.add("show-es"));
  },
});
await walk({
  name: "practice-4-3-unit4",
  unit: 4,
  url: "/math/unit-4/4-3-practice-studio/index.html",
});

// embed=1 stays clean
{
  const errors = [];
  const page = await open(context, "/math/practice-studio/6-1/index.html?embed=1", "embed", errors);
  await page.waitForTimeout(1500);
  ok((await page.locator(".math-museum").count()) === 0, "embed=1 does not mount the museum");
  await page.close();
  failures.push(...errors);
}

// Two tabs on different lessons share one store and must not erase each other.
{
  const errors = [];
  await context.clearCookies();
  const a = await open(context, "/math/practice-studio/2-1/index.html", "tabA", errors);
  const b = await open(context, "/math/practice-studio/3-1/index.html", "tabB", errors);
  for (const [p, text] of [
    [a, "from tab A"],
    [b, "from tab B"],
  ]) {
    const root = p.locator(".math-museum").first();
    await root.waitFor({ state: "attached", timeout: 15000 });
    await root.locator("summary").click();
    await root.locator(".mm-layout").waitFor({ timeout: 15000 });
    await root.locator("[data-mm-note]").fill(text);
  }
  await a.locator("[data-mm-collect]").click();
  const snap = await b.evaluate((s) => JSON.parse(localStorage.getItem(s)), STORE);
  ok(snap.collection["2-1:2"]?.note === "from tab A", "two tabs: A's collected note survived");
  ok(snap.drafts["3-1:3"]?.note === "from tab B", "two tabs: B's draft survived");
  await a.close();
  await b.close();
  failures.push(...errors);
}

if (!practiceOnly) {
  await walk({
    name: "lab-balance-bureau",
    unit: 8,
    url: "/curriculum/learning-labs/balance-bureau/index.html#learn",
    setup: async (page) => {
      await page
        .locator("#panel-learn .math-museum")
        .first()
        .waitFor({ state: "attached", timeout: 20000 });
    },
    es: async (page) => {
      await page.locator('#panel-learn [data-lang="es"]').click();
    },
  });
  if (process.argv.includes("--dist")) {
    // Known, pre-existing: studio.js imports /engine/core/algebra/index.js, which dist does not contain (404 in production
    // too), so the page script cannot run there. The source-tree run still covers the integration.
    console.log(
      "SKIP family-math-studio (dist): /engine/core/algebra/index.js is not served, so the page script never runs",
    );
  } else {
    await walk({
      name: "family-math-studio",
      unit: 6,
      url: "/curriculum/family-connections/math-studio/index.html?lesson=6-1#tools",
      es: async (page) => {
        await page.evaluate(() => document.getElementById("lang-es").click());
      },
    });
  }
  await walk({
    name: "homework-play",
    noSwitch: true,
    unit: 6,
    url: "/lessons/6-1/homework.html",
    setup: async (page) => {
      await page.evaluate(() =>
        import("/assets/family-studio/index.mjs").then((m) => m.openStudio("play")),
      );
      await page
        .locator(".fs-sheet[open] .math-museum")
        .waitFor({ state: "attached", timeout: 20000 });
    },
  });
  // Play: closing the sheet stops narration and removes nothing else.
  {
    const page = await open(context, "/lessons/6-1/homework.html", "play-close", failures);
    await page.evaluate(() =>
      import("/assets/family-studio/index.mjs").then((m) => m.openStudio("play")),
    );
    await page
      .locator(".fs-sheet[open] .math-museum")
      .waitFor({ state: "attached", timeout: 20000 });
    await page.evaluate(() =>
      import("/assets/family-studio/index.mjs").then((m) => m.closeStudio()),
    );
    ok((await page.locator(".fs-sheet[open]").count()) === 0, "homework Play closes");
    await page.close();
  }
  // A family that chose Spanish sees the gallery in Spanish, still without a second switch.
  {
    const spanish = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await spanish.addInitScript(() => localStorage.setItem("hw_lang_mode", "es"));
    const page = await open(spanish, "/lessons/6-1/homework.html", "play-es", failures);
    await page.evaluate(() =>
      import("/assets/family-studio/index.mjs").then((m) => m.openStudio("play")),
    );
    const root = page.locator(".fs-sheet[open] .math-museum").first();
    await root.waitFor({ state: "attached", timeout: 20000 });
    ok(
      /matem/i.test(await root.locator("summary").textContent()),
      "homework Play: Spanish invitation for a Spanish-mode family",
    );
    await root.locator("summary").click();
    await root.locator(".mm-layout").waitFor({ timeout: 15000 });
    ok(await root.locator(".mm-host h2").isVisible(), "homework Play: Spanish gallery is visible");
    ok(
      (await root.locator("[data-mm-lang]").count()) === 0,
      "homework Play: no language switch in Spanish mode either",
    );
    await axeGallery(page, "homework-play (Spanish mode)");
    await spanish.close();
  }
}

await browser.close();
server.close();
if (failures.length) {
  console.error(
    `FAIL validate:math-museum-browser (${failures.length} of ${checks + failures.length})`,
  );
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
assert.ok(checks > 40, "swept enough checks");
console.log(
  `PASS validate:math-museum-browser: ${checks} checks${practiceOnly ? " (practice only)" : ""}`,
);

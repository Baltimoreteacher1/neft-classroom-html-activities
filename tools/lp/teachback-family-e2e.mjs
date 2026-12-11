#!/usr/bin/env node
// Teach-Back Postcard family view (/family/postcard/) in a real browser at phone size (390x844):
// a valid fragment renders, every bad fragment shows its message, the reflection makes a Home Echo that decodeEcho()
// accepts, nothing a family taps reaches the network or storage, the page reflows at 320px, axe finds no serious or
// critical issue (EN and ES), and with the service worker installed the postcard still opens offline.
//   node tools/lp/build-site.mjs && node tools/lp/teachback-family-e2e.mjs
//   REAL_CATALOG=1 ...   use the generated lp/assets/teachback/catalog.json instead of the test fixture
//   SHOTS=/dir ...       save screenshots
// A missing browser is a SKIP (exit 3), never a pass.
import { readFileSync } from "node:fs";
import http from "node:http";
import { join } from "node:path";
import {
  activityKey,
  decodeEcho,
  encodePostcard,
  isoWeek,
  POSTCARD_PATH,
} from "../../lp/assets/teachback/codec.js";
import { startServer } from "./server.mjs";

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.log("SKIP: playwright not installed");
  process.exit(3);
}
const ROOT = new URL("../../", import.meta.url).pathname;
const CATALOG_PATH = "/lp/assets/teachback/catalog.json";
const FIXTURE = join(ROOT, "tools/fixtures/teachback-catalog.json");
const REAL = process.env.REAL_CATALOG === "1";
const catalog = JSON.parse(
  readFileSync(REAL ? join(ROOT, `lp${CATALOG_PATH.slice(3)}`) : FIXTURE, "utf8"),
);
const axe = readFileSync(join(ROOT, "node_modules/axe-core/axe.min.js"), "utf8");
const SHOTS = process.env.SHOTS || "";
const results = [];
const check = (name, ok, info = "") => {
  results.push(!!ok);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${info ? `  [${info}]` : ""}`);
};

// Two entries to drive: the first with no cognate data, one with cognate flags if the catalog has it.
const keys = Object.keys(catalog.entries || {});
if (keys.length === 0) {
  console.log("FAIL  the catalog has no entries (run without REAL_CATALOG to use the fixture)");
  process.exit(1);
}
const plainKey =
  keys.find((k) => catalog.entries[k].words.every((w) => w.cognate !== true)) || keys[0];
const cogKey = keys.find((k) => catalog.entries[k].words.some((w) => w.cognate === true));
const week = isoWeek();

// The front-layer server, behind a tiny proxy that answers the catalog with the chosen file.
const backPort = 4831;
const { server: back } = await startServer({ port: backPort });
const proxy = http.createServer((req, res) => {
  if (new URL(req.url, "http://x").pathname === CATALOG_PATH) {
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    return res.end(JSON.stringify(catalog));
  }
  const up = http.request(
    { host: "127.0.0.1", port: backPort, path: req.url, method: req.method, headers: req.headers },
    (r) => {
      res.writeHead(r.statusCode, r.headers);
      r.pipe(res);
    },
  );
  up.on("error", () => res.writeHead(502).end());
  req.pipe(up);
});
const port = 4832;
await new Promise((r) => proxy.listen(port, "127.0.0.1", r));
const base = `http://localhost:${port}`;
const close = () => {
  proxy.close();
  back.close();
};

let browser;
try {
  browser = await chromium.launch();
} catch (e) {
  close();
  console.log(`SKIP: no browser (${e.message.split("\n")[0]})`);
  process.exit(3);
}

const at = (frag) => `${base}${POSTCARD_PATH}${frag ? `#${frag}` : ""}`;
const settle = (page) =>
  page.waitForFunction(
    () => document.querySelector("[data-pc-body]")?.getAttribute("aria-busy") === "false",
  );
async function runAxe(page, label) {
  if (!(await page.evaluate(() => !!window.axe))) await page.evaluate(axe); // evaluate is not subject to the page CSP
  const r = await page.evaluate(async () => {
    const out = await window.axe.run(document, {
      runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"],
    });
    return out.violations
      .filter((v) => v.impact === "serious" || v.impact === "critical")
      .map(
        (v) =>
          `${v.id}: ${v.nodes
            .map((n) => n.target.join(" "))
            .slice(0, 3)
            .join(", ")}`,
      );
  });
  check(`axe ${label}: zero serious/critical`, r.length === 0, r.join(" | "));
}

try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  const errors = [];
  const requests = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("request", (r) => requests.push(r.url()));

  /* 1. a valid postcard (English first) */
  const words = [0, 1, 2];
  const frag = encodePostcard({ key: plainKey, words, level: 2, week, lang: "en" });
  await page.goto(at(frag));
  await settle(page);
  const entry = catalog.entries[plainKey];
  const shown = await page.locator(".pc-word .pc-w-en .pc-w-text").allInnerTexts();
  check(
    "valid postcard shows its three words",
    shown.join("|") === words.map((i) => entry.words[i].en).join("|"),
    shown.join(","),
  );
  const es = await page.locator(".pc-word .pc-w-es .pc-w-text").allInnerTexts();
  check(
    "each word has its Spanish",
    es.join("|") === words.map((i) => entry.words[i].es).join("|"),
  );
  check(
    "no cognate flag where the data has none",
    (await page.locator(".pc-cognate").count()) === 0,
  );
  const frame = await page.locator(".pc-frame [lang=en]").innerText();
  const want = [].concat(entry.frames["L3-4"])[0];
  check("the L3-4 frame shows", frame === want, frame);
  check("English-first view", (await page.getAttribute("[data-pc-root]", "data-fr-view")) === "en");
  check(
    "routine, question, praise and 'not homework' present",
    (await page.locator(".pc-routine li").count()) >= 1 &&
      (await page.locator(".pc-question").count()) === 1 &&
      (await page.locator(".pc-praise").innerText()).includes("not homework"),
  );
  if (SHOTS) await page.screenshot({ path: join(SHOTS, "postcard-en.png"), fullPage: true });

  /* 2. 320px reflow and 200% zoom equivalent (no horizontal scroll) */
  await page.setViewportSize({ width: 320, height: 800 });
  const wide = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  check("320px: no horizontal scroll", wide <= 0, `${wide}px`);
  await page.setViewportSize({ width: 390, height: 844 });

  /* 3. reflection -> Home Echo, in memory only */
  await page.click("[data-pc-make]");
  check(
    "making an Echo with no answers asks for them",
    await page.locator("[data-pc-need]").isVisible(),
  );
  await page.click('[data-pc-pick="reflection"][data-value="taught"]');
  await page.click('[data-pc-pick="lang"][data-value="both"]');
  const storeBefore = await page.evaluate(() => JSON.stringify({ ...localStorage }));
  await page.click("[data-pc-make]");
  await page.waitForSelector("[data-pc-code-text]");
  const code = (await page.locator("[data-pc-code-text]").innerText()).replace(/\s+/g, "");
  const d = decodeEcho(code);
  check("Echo code decodes with decodeEcho()", d.ok, code);
  check(
    "Echo carries the postcard and the answers",
    d.ok &&
      d.echo.key === plainKey &&
      d.echo.week === week &&
      d.echo.reflection === "taught" &&
      d.echo.lang === "both" &&
      d.echo.completed === true &&
      d.echo.grade === (entry.band || null),
    JSON.stringify(d.echo || d),
  );
  await page.waitForSelector("[data-pc-qr] svg");
  check("Echo QR drawn", (await page.locator("[data-pc-qr] svg[role=img]").count()) === 1);
  check("Echo announced", (await page.locator("[data-pc-live]").innerText()).includes("ready"));
  const storeAfter = await page.evaluate(() =>
    JSON.stringify({ ...localStorage, ...sessionStorage }),
  );
  check(
    "nothing stored on the device",
    !storeAfter.includes(code) && !storeAfter.includes(frag) && !/E1-|pc1-/i.test(storeAfter),
    storeAfter === storeBefore ? "" : "other keys changed",
  );
  if (SHOTS) await page.screenshot({ path: join(SHOTS, "postcard-echo.png"), fullPage: true });
  await runAxe(page, "EN with Echo");

  /* 4. Spanish first, with cognates */
  if (cogKey) {
    const ce = catalog.entries[cogKey];
    const idx = ce.words
      .map((w, i) => [w, i])
      .filter(([w]) => w.cognate === true)
      .slice(0, 2)
      .map(([, i]) => i);
    const other = ce.words.findIndex((w, i) => !idx.includes(i) && w.cognate !== true);
    const picks = [
      ...idx,
      other >= 0 ? other : ce.words.findIndex((_, i) => !idx.includes(i)),
    ].slice(0, 3);
    await page.goto(at(encodePostcard({ key: cogKey, words: picks, level: 1, week, lang: "es" })));
    await settle(page);
    const flags = picks.filter((i) => ce.words[i].cognate === true).length;
    check(
      "cognate flag only where cognate === true",
      (await page.locator(".pc-cognate").count()) === flags,
      `${flags}`,
    );
    check(
      "Spanish-first postcard opens in Spanish",
      (await page.getAttribute("[data-pc-root]", "data-fr-view")) === "es",
    );
    check(
      "ES text carries data-suggest-es",
      (await page.locator('[data-suggest-es="postcards"]').count()) > 0,
    );
    if (SHOTS) await page.screenshot({ path: join(SHOTS, "postcard-es.png"), fullPage: true });
    await runAxe(page, "ES");
    await page.click('[data-pc-mode="bilingual"]');
    check(
      "EN+ES switch",
      (await page.getAttribute("[data-pc-root]", "data-fr-view")) === "bilingual",
    );
  } else console.log("NOTE  no catalog entry with cognate data: cognate checks skipped");

  /* 5. every bad fragment has its message, via hashchange on the same page */
  const good = encodePostcard({ key: plainKey, words, level: 1, week, lang: "both" });
  const cases = [
    ["empty", "", "empty"],
    ["version", good.replace(/^pc1/, "pc2"), "bad"],
    ["format", "pc1-ABC", "bad"],
    ["checksum", `${good.slice(0, -4)}${good.slice(-4) === "0000" ? "1111" : "0000"}`, "bad"],
    [
      "missing key",
      encodePostcard({
        key: activityKey("lp:not-in-the-catalog-xyz"),
        words,
        level: 1,
        week,
        lang: "en",
      }),
      "missing",
    ],
  ];
  for (const [name, f, state] of cases) {
    await page.evaluate((h) => {
      location.hash = h;
      if (!h) window.dispatchEvent(new HashChangeEvent("hashchange"));
    }, f);
    await page.waitForFunction((s) => document.querySelector(`[data-pc-state="${s}"]`), state);
    const text = await page.locator("[data-pc-body]").innerText();
    const hub = await page.locator('[data-pc-body] a[href="/access-guide/families/"]').count();
    const bilingual =
      state === "empty" ||
      (await page.getAttribute("[data-pc-root]", "data-fr-view")) === "bilingual";
    check(
      `${name}: friendly message with a way back`,
      text.trim().length > 20 && hub === 1 && bilingual,
      text.split("\n")[0],
    );
  }
  check(
    "bad link says 'Ask your child's teacher for a new one' in EN and ES",
    await page.evaluate(() => {
      location.hash = "pc1-ABC";
      return new Promise((r) => setTimeout(r, 100)).then(() => {
        const t = document.querySelector("[data-pc-body]").textContent;
        return (
          t.includes("Ask your child's teacher for a new one.") && t.includes("Pídale uno nuevo")
        );
      });
    }),
  );

  /* 6. privacy: no request carries a fragment, an index or a code */
  const leaks = requests.filter((u) => u.includes("#") || /pc1-|E1-/i.test(u) || u.includes(code));
  check(
    "no request carries a fragment or a code",
    leaks.length === 0,
    leaks.slice(0, 3).join(", "),
  );
  const foreign = requests.filter((u) => !u.startsWith(base) && !u.startsWith("data:"));
  check("no third-party requests", foreign.length === 0, foreign.slice(0, 3).join(", "));
  check("no page errors or CSP violations", errors.length === 0, errors.slice(0, 3).join(" | "));

  /* 7. offline: install the service worker (site.js registers it on https only), then reload with no network */
  await page.goto(at(frag));
  await settle(page);
  await page.evaluate(async () => {
    await navigator.serviceWorker.register("/lp/sw.js", { scope: "/" });
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await settle(page);
  await ctx.setOffline(true);
  await page.reload();
  await settle(page);
  const offlineWords = await page.locator(".pc-word").count();
  check(
    "offline reload still renders the postcard (service worker)",
    offlineWords === 3,
    `${offlineWords} words`,
  );
  await page.click('[data-pc-pick="reflection"][data-value="cognate"]');
  await page.click('[data-pc-pick="lang"][data-value="es"]');
  await page.click("[data-pc-make]");
  await page.waitForSelector("[data-pc-code-text]");
  const offCode = (await page.locator("[data-pc-code-text]").innerText()).replace(/\s+/g, "");
  check("offline Echo still decodes", decodeEcho(offCode).ok, offCode);
  const cached = await page.evaluate(async () => {
    const out = [];
    for (const name of await caches.keys())
      for (const r of await (await caches.open(name)).keys()) out.push(r.url);
    return out;
  });
  check(
    "the postcard page is cached by path",
    cached.some((u) => u.endsWith("/family/postcard/")),
  );
  check(
    "Cache Storage holds no fragment or code",
    !cached.some((u) => u.includes("#") || /[#/-]pc1-|[#/]E1-/i.test(u)),
    cached.filter((u) => u.includes("#") || /pc1-|E1-/i.test(u)).join(", "),
  );
  const bodyText = await page.locator("[data-pc-echo]").innerText();
  check(
    "the Echo reads as one copyable string",
    /E1-[0-9A-Z]{6}-\d{4}-[01][EBSX][1-4][K246X]-[0-9A-Z]{4}-[0-9A-Z]{4}/.test(bodyText),
  );
  check(
    "F's data-tb hooks present",
    (await page
      .locator(
        '[data-tb="reflection"][value="more-help"], [data-tb="home-lang"][value="other"], [data-tb="completed"], [data-tb="make-echo"]',
      )
      .count()) === 4,
  );
  await ctx.setOffline(false);
  await ctx.close();
} catch (e) {
  check("run completed", false, e.message.split("\n")[0]);
} finally {
  await browser.close();
  close();
}
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);

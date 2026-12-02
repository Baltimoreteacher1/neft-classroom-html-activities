// Real-browser check of the language framework: the interface switches language and direction from the registry's
// list, a right-to-left language mirrors the layout, nothing overflows, and a language that is not live cannot be reached.
// Uses the throwaway language 'xx-test' (RTL, fixture text, tests only) on a generated fixture page, and the shipped
// pages for the "not reachable" half. Skips loudly when no browser can launch: a check that did not run is unknown.
//   node --test tools/language-rtl.browser.test.mjs        (PW_CHROMIUM_PATH=<chromium> if Playwright's own is missing)
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import http from "node:http";
import { dirname, extname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { frontHeaders } from "../functions/_lib/lp-front.js";
import { ES_LIVE, XX_TEST } from "./language-test-kit.mjs";
import { pickerEntries } from "./lib/language-registry.mjs";
import { exitSkipped } from "./lib/skip-exit.mjs";
import { page } from "./lp/site/layout.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const TYPES = {
  ".css": "text/css",
  ".js": "text/javascript",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};
// Fixture text: placeholder Arabic words for rendering only. Nobody has reviewed it and it ships nowhere.
const FIXTURE_I18N = {
  skip: {
    en: "Skip to main content",
    es: "Ir al contenido principal",
    "xx-test": "تخطى إلى المحتوى",
  },
  "nav.label": { en: "Main", es: "Principal", "xx-test": "الرئيسية" },
  "nav.practice": { en: "Practice", es: "Práctica", "xx-test": "تدريب" },
  "nav.tools": { en: "Teacher Tools", es: "Herramientas", "xx-test": "أدوات المعلم" },
  "nav.content": {
    en: "Content + Language",
    es: "Contenido + Lenguaje",
    "xx-test": "المحتوى واللغة",
  },
  "nav.guide": { en: "ACCESS Guide", es: "Guía de ACCESS", "xx-test": "الدليل" },
  "nav.about": { en: "About", es: "Acerca de", "xx-test": "حول" },
  "header.display": { en: "Display", es: "Pantalla", "xx-test": "العرض" },
  "header.search": { en: "Search", es: "Buscar", "xx-test": "بحث" },
  "header.langLabel": { en: "Language", es: "Idioma", "xx-test": "اللغة" },
  "display.draftNote": { en: "Draft.", es: "Borrador.", "xx-test": "مسودة." },
};
const BODY = `<h1>Heading</h1><p>${"A long line of body text that wraps across the page. ".repeat(12)}</p><ul><li>One</li><li>Two</li></ul>`;
const fixtureHtml = page({
  path: "/fixture/",
  title: "Fixture",
  description: "RTL fixture",
  body: BODY,
  navKey: "practice",
  assets: { css: "x", prefs: "x", site: "x", lib: "x" },
  i18n: FIXTURE_I18N,
  languages: pickerEntries([ES_LIVE, { ...XX_TEST, status: "live" }]),
});

let server;
let base = "";
let browser;
let chromium;

const resolveFile = (p) => {
  for (const [prefix, dir] of [
    ["/lp/", "lp/"],
    ["/assets/fonts/", "public/assets/fonts/"],
    ["/assets/", "assets/"],
  ]) {
    if (!p.startsWith(prefix)) continue;
    const abs = join(ROOT, dir, decodeURIComponent(p.slice(prefix.length)));
    if (abs.startsWith(join(ROOT, dir)) && existsSync(abs) && !abs.endsWith("/")) return abs;
  }
  return null;
};

server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  const send = (body, type, front) => {
    const h = new Headers({ "Content-Type": type });
    const out = {};
    for (const [k, v] of front ? frontHeaders(url.pathname, h) : h) out[k] = v;
    if (out["content-security-policy"])
      out["content-security-policy"] = out["content-security-policy"].replace(
        "; upgrade-insecure-requests",
        "",
      );
    res.writeHead(200, out);
    res.end(body);
  };
  if (url.pathname === "/fixture/") return send(fixtureHtml, "text/html; charset=utf-8", true);
  const asset = resolveFile(url.pathname);
  if (asset)
    return send(readFileSync(asset), TYPES[extname(asset)] || "application/octet-stream", false);
  const shipped = join(ROOT, "lp", url.pathname, "index.html");
  if (existsSync(shipped) && shipped.startsWith(join(ROOT, "lp")))
    return send(readFileSync(shipped), "text/html; charset=utf-8", true);
  res.writeHead(404);
  res.end();
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
base = `http://127.0.0.1:${server.address().port}`;
try {
  ({ chromium } = await import("playwright"));
  browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM_PATH || undefined });
} catch {
  server.close();
  exitSkipped(
    "no browser could launch, so right-to-left rendering was not checked",
    "Set PW_CHROMIUM_PATH or run `npx playwright install chromium`.",
  );
}
after(async () => {
  await browser.close();
  server.close();
});

const open = async (_t, url, width = 1280) => {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  const pg = await ctx.newPage();
  const problems = [];
  pg.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
  pg.on(
    "console",
    (m) => /Content Security Policy|Refused to/.test(m.text()) && problems.push(m.text()),
  );
  await pg.goto(`${base}${url}`);
  await pg.waitForLoadState("networkidle");
  return { ctx, pg, problems };
};
const state = (pg) =>
  pg.evaluate(() => ({
    lang: document.documentElement.lang,
    dir: document.documentElement.dir,
    ui: document.documentElement.getAttribute("data-ui-lang"),
  }));
const overflow = (pg) =>
  pg.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const centerX = (pg, sel) =>
  pg.evaluate((s) => {
    const r = document.querySelector(s).getBoundingClientRect();
    return r.left + r.width / 2;
  }, sel);

test("a registry-driven select offers English and each live language, labelled", async (t) => {
  const s = await open(t, "/fixture/");
  const options = await s.pg.$$eval("#lang-select option", (o) => o.map((x) => [x.value, x.lang]));
  assert.deepEqual(options, [
    ["en", "en"],
    ["es", "es"],
    ["xx-test", "xx-test"],
  ]);
  assert.equal(await s.pg.$eval('label[for="lang-select"]', (l) => l.textContent), "Language");
  assert.deepEqual(await state(s.pg), { lang: "en", dir: "ltr", ui: null });
  assert.deepEqual(s.problems, []);
  await s.ctx.close();
});

test("a right-to-left language sets lang and dir, swaps the text, mirrors the header and persists", async (t) => {
  const s = await open(t, "/fixture/");
  const ltr = { brand: await centerX(s.pg, ".brand"), tools: await centerX(s.pg, ".header-tools") };
  assert.ok(ltr.brand < ltr.tools, "English: brand sits before the tools");
  await s.pg.selectOption("#lang-select", "xx-test");
  assert.deepEqual(await state(s.pg), { lang: "xx-test", dir: "rtl", ui: "xx-test" });
  assert.equal(await s.pg.$eval('a[href="/practice/"]', (a) => a.textContent), "تدريب");
  assert.equal(
    await s.pg.$eval("[data-draft-note]", (n) => n.hidden),
    false,
    "the draft note shows",
  );
  const rtl = { brand: await centerX(s.pg, ".brand"), tools: await centerX(s.pg, ".header-tools") };
  assert.ok(rtl.brand > rtl.tools, "RTL: the brand moves to the right of the tools");
  assert.equal(await s.pg.$eval("#lang-select", (e) => e.value), "xx-test");
  await s.pg.reload();
  await s.pg.waitForLoadState("networkidle");
  assert.deepEqual(
    await state(s.pg),
    { lang: "xx-test", dir: "rtl", ui: "xx-test" },
    "persisted and restored",
  );
  await s.pg.selectOption("#lang-select", "es");
  assert.deepEqual(await state(s.pg), { lang: "es", dir: "ltr", ui: "es" });
  await s.pg.selectOption("#lang-select", "en");
  assert.deepEqual(await state(s.pg), { lang: "en", dir: "ltr", ui: null });
  assert.deepEqual(s.problems, []);
  await s.ctx.close();
});

test("right-to-left rendering has no horizontal overflow at 390px and 1280px, and the toast stays centred", async (t) => {
  for (const width of [390, 1280]) {
    const s = await open(t, "/fixture/?lang=xx-test", width);
    assert.equal((await state(s.pg)).dir, "rtl");
    assert.ok((await overflow(s.pg)) <= 0, `overflow at ${width}`);
    await s.pg.evaluate(() => {
      const el = document.querySelector("[data-toast]");
      el.textContent = "تم";
      el.hidden = false;
    });
    const mid = await centerX(s.pg, "[data-toast]");
    assert.ok(Math.abs(mid - width / 2) < 2, `toast centre ${mid} vs ${width / 2}`);
    await s.pg.screenshot({
      path: join(process.env.TMPDIR || "/tmp", `language-rtl-${width}.png`),
    });
    assert.deepEqual(s.problems, []);
    await s.ctx.close();
  }
});

test("a language that is not live cannot be reached on a shipped page", async (t) => {
  for (const url of ["/about/?lang=xx-test", "/about/?lang=ar", "/about/?lang=en"]) {
    const s = await open(t, url);
    assert.deepEqual(await state(s.pg), { lang: "en", dir: "ltr", ui: null }, url);
    assert.equal(
      await s.pg.$$eval("#lang-select", (e) => e.length),
      0,
      "one live language keeps the toggle",
    );
    await s.ctx.close();
  }
  const s = await open(t, "/about/?lang=es");
  assert.deepEqual(await state(s.pg), { lang: "es", dir: "ltr", ui: "es" });
  assert.equal(await s.pg.$eval("[data-lang-toggle]", (b) => b.lang), "en");
  // site.js stores the choice JSON-encoded; a stored live language is restored before first paint.
  await s.pg.evaluate(() => localStorage.setItem("lp:lang", JSON.stringify("es")));
  await s.pg.goto(`${base}/about/`);
  assert.deepEqual(
    await state(s.pg),
    { lang: "es", dir: "ltr", ui: "es" },
    "a stored live language persists",
  );
  for (const stored of [JSON.stringify("xx-test"), "xx-test"]) {
    await s.pg.evaluate((v) => localStorage.setItem("lp:lang", v), stored);
    await s.pg.goto(`${base}/about/`);
    assert.deepEqual(
      await state(s.pg),
      { lang: "en", dir: "ltr", ui: null },
      `a stored draft language is ignored (${stored})`,
    );
  }
  assert.deepEqual(s.problems, []);
  await s.ctx.close();
});

test("the one-button toggle still switches English and Spanish on a shipped page", async (t) => {
  const s = await open(t, "/about/");
  await s.pg.click("[data-lang-toggle]");
  assert.deepEqual(await state(s.pg), { lang: "es", dir: "ltr", ui: "es" });
  assert.equal(await s.pg.$eval('a[href="/practice/"]', (a) => a.textContent), "Práctica");
  await s.pg.click("[data-lang-toggle]");
  assert.deepEqual(await state(s.pg), { lang: "en", dir: "ltr", ui: null });
  assert.deepEqual(s.problems, []);
  await s.ctx.close();
});

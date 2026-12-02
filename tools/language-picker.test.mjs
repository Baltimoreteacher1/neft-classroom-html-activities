// Picker, <html lang>/dir data, hreflang, sitemap and the reachability gate. No browser here; the RTL render is
// tools/language-rtl.browser.test.mjs.
//   node --test tools/language-picker.test.mjs
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { sitemapXml } from "../functions/_lib/language-page.js";
import { ES_LIVE, registryWith, XX_TEST } from "./language-test-kit.mjs";
import { pickerEntries } from "./lib/language-registry.mjs";
import { page } from "./lp/site/layout.mjs";
import { checkReachability, checkRtlCss } from "./validate-language-framework.mjs";

const assets = { css: "t", prefs: "t", site: "t", lib: "t" };
const i18n = { skip: { en: "Skip", es: "Saltar" } };
const render = (languages, extra = {}) =>
  page({
    path: "/about/",
    title: "About",
    description: "d",
    body: "<p>x</p>",
    assets,
    i18n,
    languages: pickerEntries(languages),
    ...extra,
  });
const xxLive = { ...XX_TEST, status: "live" };

test("one live language besides English renders the original one-button toggle", () => {
  const html = render([ES_LIVE]);
  assert.match(html, /<button class="icon-btn" type="button" data-lang-toggle lang="es">/);
  assert.match(html, /data-i18n="header.lang">Español<\/span>/);
  assert.doesNotMatch(html, /data-lang-select/);
});

test("two or more live languages render a labelled select with each language's own name and lang attribute", () => {
  const html = render([ES_LIVE, xxLive]);
  assert.match(html, /<label class="visually-hidden" for="lang-select"/);
  assert.match(html, /<select id="lang-select" data-lang-select>/);
  assert.match(html, /<option value="es" lang="es">Español<\/option>/);
  assert.match(html, /<option value="xx-test" lang="xx-test">اختبار<\/option>/);
  assert.doesNotMatch(html, /data-lang-toggle/);
});

test("no live language renders no picker, no hreflang and an empty language block", () => {
  const html = render([]);
  assert.doesNotMatch(html, /data-lang-toggle|data-lang-select|hreflang/);
  assert.match(html, /id="lp-languages">\[\]<\/script>/);
});

test("the page embeds exactly the live languages, ahead of prefs.js", () => {
  const html = render([ES_LIVE]);
  const block = JSON.parse(html.match(/id="lp-languages">([^<]*)<\/script>/)[1]);
  assert.deepEqual(
    block.map((l) => l.code),
    ["es"],
  );
  assert.ok(html.indexOf('id="lp-languages"') < html.indexOf("prefs.js"));
  assert.match(html, /<html lang="en" dir="ltr"[ >]/);
});

test("hreflang links list English, each live language and x-default; noindex pages list none", () => {
  const html = render([ES_LIVE]);
  assert.match(html, /hreflang="en" href="https:\/\/thelanguagepage\.com\/about\/"/);
  assert.match(html, /hreflang="es" href="https:\/\/thelanguagepage\.com\/about\/\?lang=es"/);
  assert.match(html, /hreflang="x-default"/);
  assert.doesNotMatch(render([ES_LIVE], { noindex: true }), /hreflang/);
});

test("the draft-translation note is on every page", () => {
  assert.match(render([ES_LIVE]), /data-draft-note hidden data-i18n="display.draftNote"/);
});

test("the sitemap lists hreflang alternates for Spanish front pages only, and nothing for other languages", () => {
  const xml = sitemapXml();
  assert.match(xml, /xmlns:xhtml="http:\/\/www.w3.org\/1999\/xhtml"/);
  assert.match(
    xml,
    /<xhtml:link rel="alternate" hreflang="es" href="https:\/\/thelanguagepage\.com\/about\/\?lang=es"\/>/,
  );
  const codes = new Set([...xml.matchAll(/hreflang="([^"]+)"/g)].map((m) => m[1]));
  assert.deepEqual([...codes].sort(), ["en", "es", "x-default"]);
  assert.ok(!/<loc>[^<]*\?/.test(xml), "alternates are links, not extra <loc> URLs");
});

/* ---- gate L2 against seeded defects ---- */

const shipped = () => {
  const out = [];
  const walk = (d) => {
    for (const e of readdirSync(new URL(`../${d}/`, import.meta.url), { withFileTypes: true })) {
      if (e.isDirectory()) e.name !== "assets" && walk(`${d}/${e.name}`);
      else if (e.name === "index.html")
        out.push({
          path: `${d}/${e.name}`,
          html: readFileSync(new URL(`../${d}/${e.name}`, import.meta.url), "utf8"),
        });
    }
  };
  walk("lp");
  return out;
};

test("gate L2 passes on the shipped pages and sitemap", () => {
  const reg = registryWith(ES_LIVE, XX_TEST);
  const pages = shipped();
  assert.ok(pages.length > 100);
  assert.deepEqual(checkReachability(reg, pages, sitemapXml()), []);
});

test("gate L2 fails when a draft language reaches a page, its strings, hreflang or the sitemap", () => {
  const reg = registryWith(ES_LIVE, XX_TEST);
  const leaked = render([ES_LIVE, xxLive], {
    i18n: { skip: { en: "Skip", es: "Saltar", "xx-test": "تخط" } },
  });
  const errs = checkReachability(reg, [{ path: "/about/", html: leaked }], sitemapXml()).join("\n");
  assert.match(errs, /page offers \[es,xx-test\], live is \[es\]/);
  assert.match(errs, /hreflang for non-live "xx-test"/);
  assert.match(errs, /interface strings include non-live language "xx-test"/);
  const sitemap = sitemapXml().replace(
    "</urlset>",
    '<xhtml:link hreflang="xx-test" href="x"/></urlset>',
  );
  assert.match(
    checkReachability(reg, [], sitemap).join("\n"),
    /sitemap: hreflang for non-live "xx-test"/,
  );
});

test("gate L2 fails when a page has no language block or no draft note", () => {
  const reg = registryWith(ES_LIVE);
  assert.match(
    checkReachability(reg, [{ path: "/p/", html: "<html></html>" }], "").join("\n"),
    /no #lp-languages block/,
  );
  const noNote = render([ES_LIVE]).replace("data-draft-note", "data-x");
  assert.match(
    checkReachability(reg, [{ path: "/p/", html: noNote }], "").join("\n"),
    /no draft-translation note/,
  );
});

/* ---- gate L5: right-to-left CSS ---- */

test("gate L5 flags physical left/right properties and passes logical ones", () => {
  const css =
    ".a{margin-left:8px;float:right;text-align:left}.b{border-top-left-radius:4px}.c{left:0}";
  assert.equal(checkRtlCss([{ file: "x.css", css }]).length, 5);
  const ok =
    ".a{margin-inline-start:8px;float:inline-end;text-align:start;border-start-start-radius:4px;inset-inline-start:0;margin-left:0}";
  assert.deepEqual(checkRtlCss([{ file: "x.css", css: ok }]), []);
});

test("the shipped front-layer stylesheets are right-to-left safe", () => {
  const sheets = ["site.css", "activity/activity.css", "game/game.css"].map((f) => ({
    file: f,
    css: readFileSync(new URL(`../lp/assets/${f}`, import.meta.url), "utf8"),
  }));
  assert.deepEqual(checkRtlCss(sheets), []);
});

#!/usr/bin/env node
// Teach-Back Postcard + Home Echo end to end, in a real browser, against the shared contracts
// (docs/teach-back-echo-contracts.md, lp/assets/teachback/codec.js):
//   student makes a postcard on a practice page -> a FRESH context opens the share link (family) -> words + Spanish,
//   reflection + home language -> Echo code -> family view still renders offline from the service worker ->
//   teacher panel ingests the Echo by paste (offline) and by URL fragment, dedupes, aggregates, resets.
// Phone (390x844, pointer) and desktop (1280x900, keyboard only) passes; axe EN + ES on the three pages; 200% zoom and
// 320px reflow. Exit 0 PASS, 1 FAIL, 3 SKIP (a feature is still its contract stub, or no browser). Never a silent pass.
//   node tools/lp/build-site.mjs && node tools/lp/teachback-e2e.mjs
//
// How controls are found (one place to adjust): a `data-tb="<hook>"` attribute first (HOOKS below), then the accessible
// role and name. Product workstreams may add the data-tb hooks; nothing else here depends on markup.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  activityKey,
  decodeEcho,
  decodePostcard,
  encodeEcho,
  encodePostcard,
  isoWeek,
} from "../../lp/assets/teachback/codec.js";
import { startServer } from "./server.mjs";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (f) =>
  fs.existsSync(path.join(ROOT, f)) ? fs.readFileSync(path.join(ROOT, f), "utf8") : null;
export const PANEL = "/bcpss-teachers/home-echo/";
export const STORE_KEY = "lp.homeEcho.v1";
export const ECHO_RE = /E1-?[0-9A-Z]{6}-?\d{4}-?[01][EBSX][1-4][K246X]-?[0-9A-Z]{4}-?[0-9A-Z]{4}/;
const SHARE_RE = /https?:\/\/[^\s"'<>]+\/family\/postcard\/#pc1-[0-9A-Za-z-]+/;

/** Which features are still their contract stub. Only a stub may turn a check into SKIP. */
export function featureStatus() {
  const st = {};
  const postcards = read("tools/lp/site/postcards.mjs") || "";
  st.catalog = postcards.includes("STUB until workstream A lands")
    ? "not built yet: tools/lp/site/postcards.mjs is the contract stub (empty catalog)"
    : "";
  st.builder = read("lp/assets/teachback/builder.js")
    ? ""
    : "not built yet: lp/assets/teachback/builder.js does not exist";
  const fam = read("lp/assets/teachback/family.js") || "";
  st.family =
    !fam.trim() ||
    (read("tools/lp/site/postcard-page.mjs") || "").includes("STUB until workstream B lands")
      ? "not built yet: lp/assets/teachback/family.js / tools/lp/site/postcard-page.mjs are the contract stubs"
      : "";
  st.panel = read("bcpss-teachers/home-echo/index.html")
    ? ""
    : "not built yet: bcpss-teachers/home-echo/index.html does not exist";
  return st;
}

/** Built-output problems for features that are NOT stubs (a real source with stale/missing output is a FAIL). */
export function buildProblems(st) {
  const out = [];
  const cat = JSON.parse(read("lp/assets/teachback/catalog.json") || '{"entries":{}}');
  if (!st.catalog && !Object.keys(cat.entries || {}).length)
    out.push("catalog.json is empty but postcards.mjs is real: run node tools/lp/build-site.mjs");
  const page = read("lp/family/postcard/index.html");
  if (!st.family && !page?.includes("/lp/assets/teachback/family.js"))
    out.push("lp/family/postcard/index.html missing or stale: run node tools/lp/build-site.mjs");
  return out;
}

/** The catalog entry a run uses: the first practice set with words in both languages. */
export function pickEntry() {
  const cat = JSON.parse(read("lp/assets/teachback/catalog.json") || '{"entries":{}}');
  for (const [key, e] of Object.entries(cat.entries || {}))
    if (
      e.kind === "practice" &&
      e.href &&
      e.words?.length >= 3 &&
      e.words.every((w) => w.en && w.es)
    )
      return { key, ...e };
  return null;
}

/* ---------- finding and operating controls ---------- */
export const HOOKS = {
  builder: ['[data-tb="builder"]', "[data-postcard-builder]", "#teachback", "#postcard-builder"],
  open: ['[data-tb="open"]'],
  word: ['[data-tb="word"]'],
  make: ['[data-tb="make"]'],
  share: ['[data-tb="share-link"]'],
  qr: ['[data-tb="qr"]', "svg[role=img]", "canvas", "img[src^='data:image/svg']"],
  echoBtn: ['[data-tb="make-echo"]'],
  echoInput: ['[data-tb="echo-input"]'],
  echoAdd: ['[data-tb="echo-add"]'],
  reached: ['[data-tb="families-reached"]'],
  reset: ['[data-tb="reset"]'],
  optIn: ['[data-tb="signals-optin"]'],
};

/** The first visible match among CSS selectors and (scope) => Locator functions, or null. */
export async function pick(scope, cands) {
  for (const c of cands) {
    const loc = typeof c === "function" ? c(scope) : scope.locator(c);
    const n = await loc.count().catch(() => 0);
    for (let i = 0; i < n; i++)
      if (
        await loc
          .nth(i)
          .isVisible()
          .catch(() => false)
      )
        return loc.nth(i);
  }
  return null;
}
const role = (r, name) => (s) => s.getByRole(r, { name });

/** Tab (and arrow, inside a radio group) until `loc` has focus. Returns false when the keyboard cannot reach it. */
export async function tabTo(page, loc, max = 250) {
  const isFocused = () => loc.evaluate((el) => el === document.activeElement).catch(() => false);
  for (let i = 0; i < max && !(await isFocused()); i++) {
    const sameGroup = await loc.evaluate((el) => {
      const a = document.activeElement;
      return el.type === "radio" && a?.type === "radio" && a.name === el.name && a !== el;
    });
    await page.keyboard.press(sameGroup ? "ArrowDown" : "Tab");
  }
  return isFocused();
}

/** Visible focus: an outline or a box-shadow on the focused element. */
export const focusVisible = (loc) =>
  loc.evaluate((el) => {
    const s = getComputedStyle(el);
    return (
      (s.outlineStyle !== "none" && Number.parseFloat(s.outlineWidth) > 0) || s.boxShadow !== "none"
    );
  });

/** Operate a control by pointer, or by keyboard only (Tab to it, then Space/Enter), recording reach + focus. */
export async function act(page, loc, { kb = false, log = () => {}, label = "control" } = {}) {
  if (!kb) return loc.click();
  const reached = await tabTo(page, loc);
  log(`keyboard reaches ${label}`, reached);
  if (!reached) return loc.click();
  log(`${label} shows visible focus`, await focusVisible(loc));
  const type = await loc.evaluate((el) =>
    (el.type || el.getAttribute("role") || el.tagName).toLowerCase(),
  );
  const checked = /checkbox|radio/.test(type) ? await loc.isChecked().catch(() => null) : null;
  if (checked === true) return; // already on: pressing Space on a checkbox would turn it off
  await page.keyboard.press(/checkbox|radio|switch/.test(type) ? "Space" : "Enter");
}

/** Every string a page shows or links to: text, input values and hrefs, for regex extraction. */
const pageStrings = (scope) =>
  scope.evaluate((root) => {
    const r = root || document;
    const vals = [...r.querySelectorAll("input,textarea,output")].map(
      (e) => e.value || e.textContent,
    );
    const hrefs = [...r.querySelectorAll("a[href]")].map((a) => a.href);
    return [(r.innerText ?? r.body?.innerText) || "", ...vals, ...hrefs].join("\n");
  });

async function waitForMatch(scope, re, ms = 6000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const m = (await pageStrings(scope)).match(re);
    if (m) return m[0];
    await new Promise((r) => setTimeout(r, 150));
  }
  return null;
}

/* ---------- the three steps of the flow ---------- */

/** Student: make a postcard on entry.href. Returns the share URL or null (with the reason logged). */
export async function makePostcard(page, base, entry, opts = {}) {
  const { log = () => {} } = opts;
  await page.goto(base + entry.href, { waitUntil: "load" });
  let root = null;
  for (let i = 0; i < 30 && !root; i++) {
    root = await pick(page, [
      ...HOOKS.builder,
      (s) => s.getByRole("region", { name: /postcard|postal/i }),
    ]);
    if (!root) await page.waitForTimeout(200);
  }
  log("builder is on the practice page", !!root, entry.href);
  if (!root) return null;
  const open = await pick(root, [...HOOKS.open, (s) => s.locator("button[aria-expanded=false]")]);
  if (open) await act(page, open, { ...opts, label: "open postcard" });
  const words = root.locator(`${HOOKS.word[0]}, input[type=checkbox]`);
  for (let i = 0, n = await words.count(); i < n; i++) {
    const on = await root
      .locator(
        `${HOOKS.word[0]}:checked, input[type=checkbox]:checked, [data-tb="word"][aria-pressed=true]`,
      )
      .count();
    if (on >= 3) break;
    if (
      !(await words
        .nth(i)
        .isChecked()
        .catch(() => false))
    )
      await act(page, words.nth(i), { ...opts, label: `word ${i + 1}` });
  }
  const both = await pick(root, [
    role("radio", /both|ambos|english and spanish|inglés y español/i),
  ]);
  if (both) await act(page, both, { ...opts, label: "language: both" });
  const make = await pick(root, [
    ...HOOKS.make,
    role("button", /make|create|crear|hacer|show|ver/i),
  ]);
  if (make) await act(page, make, { ...opts, label: "make postcard" });
  const share = await waitForMatch(root, SHARE_RE);
  log("builder shows a share link to /family/postcard/#pc1-...", !!share, share || "none found");
  if (!share) return null;
  log(
    "share link points at https://thelanguagepage.com",
    new URL(share).origin === "https://thelanguagepage.com",
    share,
  );
  const decoded = decodePostcard(new URL(share).hash);
  log(
    "share link decodes and points at this activity",
    decoded.ok && decoded.postcard.key === entry.key,
    JSON.stringify(decoded),
  );
  log("builder shows a QR code", !!(await pick(root, HOOKS.qr)));
  const shareCtl = await pick(root, [
    ...HOOKS.share,
    (s) => s.locator('a[href*="/family/postcard/#pc1-"]'),
  ]);
  if (opts.kb && shareCtl) log("keyboard reaches the share link", await tabTo(page, shareCtl));
  return share;
}

/**
 * The builder links to the production host (https://thelanguagepage.com). A test must never open that: point the same
 * path and fragment at the local server instead.
 */
export const localize = (url, base) => {
  const u = new URL(url);
  return `${base}${u.pathname}${u.hash}`;
};

/** Family: open the postcard, check the words, reflect, get an Echo. Returns { code, echo } or null. */
export async function familyEcho(page, url, entry, opts = {}) {
  const { log = () => {}, reflection = "taught", homeLang = "es" } = opts;
  await page.goto(url, { waitUntil: "load" });
  const pc = decodePostcard(new URL(url).hash).postcard;
  const words = pc.words.map((i) => entry.words[i]);
  const main = page.locator("main").first();
  await page
    .waitForFunction(
      (w) => document.body.innerText.toLowerCase().includes(w),
      words[0].en.toLowerCase(),
      { timeout: 8000 },
    )
    .catch(() => {});
  const text = (await main.innerText().catch(() => "")).toLowerCase();
  for (const w of words) {
    log(`family view shows "${w.en}"`, text.includes(w.en.toLowerCase()));
    log(`family view shows Spanish "${w.es}"`, text.includes(w.es.toLowerCase()));
  }
  if (entry.question)
    log(
      "family view shows the parent question",
      text.includes(entry.question.en.toLowerCase()) ||
        text.includes(entry.question.es.toLowerCase()),
    );
  const R = {
    taught: /my child taught me|me enseñó/i,
    "more-help": /more help|más ayuda/i,
    cognate: /cognate|cognado/i,
    "home-language": /home language|idioma de (la )?casa/i,
  };
  const refl = await pick(main, [
    `[data-tb="reflection"][value="${reflection}"]`,
    `[data-reflection="${reflection}"]`,
    `input[value="${reflection}"]`,
    role("radio", R[reflection]),
    role("button", R[reflection]),
    role("checkbox", R[reflection]),
  ]);
  log(`reflection "${reflection}" control exists`, !!refl);
  if (refl) await act(page, refl, { ...opts, label: `reflection ${reflection}` });
  const L = { es: /^(spanish|español)$/i, en: /^(english|inglés)$/i };
  const lang = await pick(main, [
    `[data-tb="home-lang"][value="${homeLang}"]`,
    `[data-home-lang="${homeLang}"]`,
    `input[name*=lang i][value="${homeLang}"]`,
    role("radio", L[homeLang]),
    role("button", L[homeLang]),
  ]);
  log(`home language "${homeLang}" control exists`, !!lang);
  if (lang) await act(page, lang, { ...opts, label: `home language ${homeLang}` });
  const done = await pick(main, [
    '[data-tb="completed"]',
    role("checkbox", /we did|did it|completed|lo hicimos/i),
  ]);
  if (done) await act(page, done, { ...opts, label: "completed" });
  const btn = await pick(main, [...HOOKS.echoBtn, role("button", /echo|code|código|eco/i)]);
  if (btn) await act(page, btn, { ...opts, label: "show Echo" });
  const raw = await waitForMatch(main, ECHO_RE);
  log("family view shows a Home Echo code", !!raw, raw || "none found");
  if (!raw) return null;
  const r = decodeEcho(raw);
  log("Echo decodes (checksum ok)", r.ok, JSON.stringify(r));
  if (!r.ok) return null;
  log(
    "Echo carries this postcard's key and week",
    r.echo.key === pc.key && r.echo.week === pc.week,
  );
  log(
    `Echo carries reflection ${reflection} and home language ${homeLang}`,
    r.echo.reflection === reflection && r.echo.lang === homeLang,
    JSON.stringify(r.echo),
  );
  return { code: r.code, echo: r.echo, words };
}

/** Teacher: paste a code into the panel (and press add). */
export async function panelPaste(page, code, opts = {}) {
  const main = page.locator("main").first();
  const input = await pick(main, [
    ...HOOKS.echoInput,
    role("textbox", /echo|code|código/i),
    (s) => s.locator("textarea, input[type=text], input:not([type])"),
  ]);
  (opts.log || (() => {}))("panel has a paste box", !!input);
  if (!input) return false;
  if (opts.kb) {
    (opts.log || (() => {}))("keyboard reaches the paste box", await tabTo(page, input));
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type(code);
  } else await input.fill(code);
  const add = await pick(main, [
    ...HOOKS.echoAdd,
    role("button", /add|añadir|agregar|record|count|import|ingest|save/i),
  ]);
  if (add) await act(page, add, { ...opts, label: "add Echo" });
  else await input.press("Enter");
  await page.waitForTimeout(250);
  return true;
}

/** The "families reached" number the panel shows, or null. */
export async function familiesReached(page) {
  const hook = await pick(page, HOOKS.reached);
  const t = hook ? await hook.innerText() : await page.locator("main").first().innerText();
  const m = hook
    ? t.match(/\d+/)
    : t.match(/famil[a-zé]*[^\d\n]{0,40}?(\d+)|(\d+)[^\d\n]{0,40}?famil/i);
  return m ? Number(hook ? m[0] : (m[1] ?? m[2])) : null;
}

/** Count of a reflection's row in the distribution (row = closest block holding the label), or null. */
export async function reflectionCount(page, labelRe) {
  const label = page.locator("main").first().getByText(labelRe).first();
  if (!(await label.count())) return null;
  const row = await label.evaluate(
    (el) => (el.closest("tr,li,dd,dt,p,div,[data-reflection]") || el).innerText,
  );
  const n = row.replace(labelRe, " ").match(/\d+/);
  return n ? Number(n[0]) : null;
}

export const storedCodes = (page) =>
  page.evaluate((k) => {
    try {
      return localStorage.getItem(k) || "";
    } catch {
      return "";
    }
  }, STORE_KEY);

/** A postcard / Echo made by the codec, used when the step that would make it is still a contract stub. */
export const synthPostcard = (base, entry) =>
  `${base}/family/postcard/#${encodePostcard({ key: entry?.key || activityKey("lp:grades-6-8-reading-1"), words: [0, 1, 2], level: 2, week: isoWeek(), lang: "both" })}`;
export const synthEcho = (key, reflection = "taught") =>
  encodeEcho({ key, week: isoWeek(), completed: true, lang: "es", reflection, grade: "6-8" });

/* ---------- the run ---------- */
async function main() {
  const results = [];
  const log = (name, ok, info = "") => {
    results.push({ name, ok });
    console.log(
      `${ok ? "PASS" : "FAIL"}  ${name}${info && !ok ? `  [${String(info).slice(0, 200)}]` : ""}`,
    );
  };
  const skip = (name, why) => {
    results.push({ name, ok: null });
    console.log(`SKIP  ${name}  (${why})`);
  };
  const st = featureStatus();
  for (const p of buildProblems(st)) log("built output is current", false, p);
  let chromium;
  try {
    ({ chromium } = await import("playwright"));
  } catch {
    console.log("SKIP: playwright not installed");
    process.exit(3);
  }
  const AXE = fs.readFileSync(path.join(ROOT, "node_modules/axe-core/axe.min.js"), "utf8");
  const { server, base } = await startServer({ port: 4831 });
  let browser;
  try {
    browser = await chromium.launch();
  } catch (e) {
    server.close();
    console.log(`SKIP: no browser (${e.message.split("\n")[0]})`);
    process.exit(3);
  }
  const entry = st.catalog ? null : pickEntry();
  if (st.catalog) skip("postcard flow", st.catalog);
  else log("catalog has a practice entry with 3+ EN/ES words", !!entry);
  const urls = {}; // page label -> url, for axe and reflow
  for (const pass of [
    {
      name: "phone",
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      kb: false,
    },
    { name: "desktop keyboard-only", viewport: { width: 1280, height: 900 }, kb: true },
  ]) {
    console.log(`\n--- ${pass.name} pass ---`);
    const L = (n, ok, info) => log(`[${pass.name}] ${n}`, ok, info);
    const opts = { kb: pass.kb, log: L };
    const ctxOpts = { viewport: pass.viewport, hasTouch: pass.hasTouch, isMobile: pass.isMobile };
    let share = null;
    if (entry) {
      const student = await browser.newContext(ctxOpts);
      const sp = await student.newPage();
      const errs = [];
      sp.on("pageerror", (e) => errs.push(e.message));
      if (st.builder) skip(`[${pass.name}] student builder`, st.builder);
      else {
        share = await makePostcard(sp, base, entry, opts);
        L("builder page has no script errors", errs.length === 0, errs.join(" | "));
        urls.builder = base + entry.href;
      }
      await student.close();
      if (!share) share = st.builder ? synthPostcard(base, entry) : null;
    }
    let got = null;
    if (share && st.family) skip(`[${pass.name}] family view`, st.family);
    else if (share) {
      const family = await browser.newContext(ctxOpts); // fresh: no storage or cache shared with the student
      const fp = await family.newPage();
      const errs = [];
      fp.on("pageerror", (e) => errs.push(e.message));
      share = localize(share, base);
      got = await familyEcho(fp, share, entry, opts);
      L("family view has no script errors", errs.length === 0, errs.join(" | "));
      urls.family = share;
      if (!pass.kb) {
        // Offline: site.js registers the worker on https only, so the harness registers the same file the same way.
        const sw = await fp.evaluate(async () => {
          try {
            await navigator.serviceWorker.register("/lp/sw.js", { scope: "/" });
            await navigator.serviceWorker.ready;
            return true;
          } catch (e) {
            return String(e);
          }
        });
        L("service worker registers", sw === true, sw);
        await fp.reload({ waitUntil: "load" }); // now controlled: the page goes into the cache
        await fp.waitForTimeout(800);
        await family.setOffline(true);
        const ok = await fp.reload({ waitUntil: "load" }).then(
          () => true,
          () => false,
        );
        const w =
          got?.words?.[0]?.en ||
          entry.words[decodePostcard(new URL(share).hash).postcard.words[0]].en;
        const text = ok
          ? (
              await fp
                .locator("body")
                .innerText()
                .catch(() => "")
            ).toLowerCase()
          : "";
        L(
          "offline reload: family view still renders the words (service worker)",
          text.includes(w.toLowerCase()),
          "lp/sw.js must cache /family/postcard/ (FRONT) and the catalog",
        );
        const cached = await fp.evaluate(async () => {
          const out = [];
          for (const k of await caches.keys())
            for (const r of await (await caches.open(k)).keys()) out.push(r.url);
          return out;
        });
        const frag = new URL(share).hash.slice(1);
        L(
          "the service worker cache holds no postcard fragment (invariant 3: the family device stores nothing)",
          !cached.some((u) => u.toUpperCase().includes(frag.toUpperCase())),
          cached.filter((u) => u.includes("#")).join(" "),
        );
        await family.setOffline(false);
      }
      await family.close();
    }
    const code = got?.code || synthEcho(entry?.key || activityKey("lp:grades-6-8-reading-1"));
    if (st.panel) skip(`[${pass.name}] teacher panel`, st.panel);
    else {
      const teacher = await browser.newContext(ctxOpts);
      const errs = [];
      const open = async () => {
        const pg = await teacher.newPage();
        pg.on("dialog", (d) => d.accept());
        pg.on("pageerror", (e) => errs.push(e.message));
        return pg;
      };
      let tp = await open();
      await tp.goto(base + PANEL, { waitUntil: "networkidle" });
      urls.panel = base + PANEL;
      await teacher.setOffline(true); // invariant 2: works with the network blocked after load
      await panelPaste(tp, code, opts);
      L(
        "paste (offline): families reached = 1",
        (await familiesReached(tp)) === 1,
        await familiesReached(tp),
      );
      await panelPaste(tp, code.toLowerCase(), opts);
      L(
        "second paste of the same Echo is deduped (still 1)",
        (await familiesReached(tp)) === 1,
        await familiesReached(tp),
      );
      const raw = await storedCodes(tp);
      const times = (s) => raw.split(s).length - 1;
      const nonce = decodeEcho(code).echo.nonce;
      L(
        `aggregate is in localStorage ${STORE_KEY}, this Echo once`,
        times(code) === 1 || (times(code) === 0 && times(nonce) === 1),
        raw.slice(0, 200),
      );
      L(
        "reflection distribution shows 'My child taught me' = 1",
        (await reflectionCount(tp, /my child taught me|taught/i)) === 1,
      );
      await teacher.setOffline(false);
      const second = synthEcho(decodeEcho(code).echo.key, "more-help");
      // A scanned Echo QR opens the panel URL fresh (a hash change on an open panel is a different path).
      await tp.close();
      tp = await open();
      await tp.goto(`${base}${PANEL}#${second}`, { waitUntil: "networkidle" });
      await tp.waitForTimeout(400);
      L(
        "URL-fragment ingest: families reached = 2",
        (await familiesReached(tp)) === 2,
        await familiesReached(tp),
      );
      L(
        "distribution shows 'We need more help' = 1",
        (await reflectionCount(tp, /we need more help|more help/i)) === 1,
      );
      const reset = await pick(tp.locator("main").first(), [
        ...HOOKS.reset,
        role("button", /reset|clear|borrar|start over|empezar/i),
      ]);
      L("panel has a visible reset", !!reset);
      if (reset) {
        // Reset is two steps (arm, then confirm) so one stray tap cannot wipe a class.
        await act(tp, reset, { ...opts, label: "reset (arm)" });
        await tp.waitForTimeout(300);
        const armed = await storedCodes(tp);
        L("one press of reset removes nothing (confirm step)", armed.includes(code));
        await act(tp, reset, { ...opts, label: "reset (confirm)" });
        await tp.waitForTimeout(300);
        const left = await storedCodes(tp);
        L("reset clears the stored aggregate", !left.includes(second) && !left.includes(code));
      }
      L("panel has no script errors", errs.length === 0, errs.join(" | "));
      await teacher.close();
    }
  }

  console.log("\n--- axe (EN + ES), 200% zoom, 320px reflow ---");
  for (const [label, url] of Object.entries(urls)) {
    for (const lang of ["en", "es"]) {
      const ctx = await browser.newContext({
        viewport: { width: 1280, height: 900 },
        bypassCSP: true,
      });
      if (lang === "es")
        await ctx.addInitScript(() => localStorage.setItem("lp:lang", JSON.stringify("es")));
      const pg = await ctx.newPage();
      const u = new URL(url);
      if (lang === "es") u.searchParams.set("lang", "es");
      await pg.goto(u.href, { waitUntil: "networkidle" });
      await pg.waitForTimeout(300);
      if (lang === "es" && label !== "panel")
        log(
          `${label} switches to Spanish`,
          (await pg.getAttribute("html", "lang"))?.startsWith("es"),
        );
      await pg.addScriptTag({ content: AXE });
      const v = await pg.evaluate(async () =>
        (
          await window.axe.run(document, {
            runOnly: {
              type: "tag",
              values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
            },
          })
        ).violations
          .filter((x) => x.impact === "serious" || x.impact === "critical")
          .map((x) => `${x.id}(${x.nodes.length}): ${x.nodes[0]?.target}`),
      );
      log(`${label} [${lang}] axe: zero serious/critical`, v.length === 0, v.join(" | "));
      await ctx.close();
    }
    for (const [name, vp] of [
      ["200% zoom (640px at 2x)", { viewport: { width: 640, height: 450 }, deviceScaleFactor: 2 }],
      ["320px reflow", { viewport: { width: 320, height: 700 } }],
    ]) {
      const ctx = await browser.newContext(vp);
      const pg = await ctx.newPage();
      await pg.goto(url, { waitUntil: "networkidle" });
      const over = await pg.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      log(`${label} ${name}: no horizontal scroll`, over <= 1, `${over}px wider`);
      await ctx.close();
    }
  }
  await browser.close();
  server.close();
  const fail = results.filter((r) => r.ok === false);
  const skipped = results.filter((r) => r.ok === null);
  console.log(
    `\nteachback e2e: ${results.length - fail.length - skipped.length} passed, ${fail.length} failed, ${skipped.length} skipped`,
  );
  for (const f of fail) console.log(`  FAIL ${f.name}`);
  for (const s of skipped) console.log(`  SKIP ${s.name}`);
  console.log(
    fail.length
      ? "RESULT: FAIL"
      : skipped.length
        ? "RESULT: SKIP (features not built yet; nothing above was skipped silently)"
        : "RESULT: PASS",
  );
  process.exit(fail.length ? 1 : skipped.length ? 3 : 0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();

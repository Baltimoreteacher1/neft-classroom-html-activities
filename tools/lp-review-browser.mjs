#!/usr/bin/env node
/**
 * LP review in a real browser. Serves the source tree and the real /api/review/lp/* Functions over an in-memory
 * database with every migration applied (no remote anything), then drives: sign-in, the queue, one block read side by
 * side and approved, the offline CSV round trip (export, a corrupted sheet refused, a reviewed sheet recorded), and the
 * public marks on lab pages (pending by default, reviewed only with a human record at the current hash, pending again
 * when the stored hash is not the page's, pending when the status request fails). At 390px and 1280px: no horizontal
 * scroll, 44px targets on the page's own controls, axe (WCAG 2.0-2.2 A/AA) clean, no console errors.
 * A missing browser is a SKIP (exit 0 locally, exit 1 in CI).
 */
import { readFileSync } from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
import { lpEntries } from "../functions/_lib/review/lp-blocks.js";
import { onRequest as decideFn } from "../functions/api/review/lp/decide.js";
import { onRequest as importFn } from "../functions/api/review/lp/import.js";
import { onRequest as queueFn } from "../functions/api/review/lp/queue.js";
import { onRequest as statusFn } from "../functions/api/review/lp/status.js";
import { parseTable, toCsv } from "../shared/lp-review/csv-table.mjs";
import { exportSheet } from "../shared/lp-review/offline.mjs";
import { serveAccess } from "./lib/access-serve.mjs";
import { KEY, newEnv } from "./review-test-kit.mjs";

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.warn("lp-review-browser: SKIP, playwright is not installed.");
  process.exit(process.env.CI ? 1 : 0);
}
const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core"), "utf8");

const { env, sqlite } = newEnv();
const ROUTES = {
  "/api/review/lp/decide": decideFn,
  "/api/review/lp/import": importFn,
  "/api/review/lp/queue": queueFn,
  "/api/review/lp/status": statusFn,
};
const statics = await serveAccess();
let failStatus = false;
const front = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  const fn = ROUTES[url.pathname];
  if (!fn) return statics.server.emit("request", req, res);
  if (failStatus && url.pathname.endsWith("/status")) {
    res.writeHead(503);
    return res.end("{}");
  }
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const headers = new Headers({
    "CF-Connecting-IP": `10.2.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`,
  });
  for (const [k, v] of Object.entries(req.headers)) if (typeof v === "string") headers.set(k, v);
  const body = chunks.length ? Buffer.concat(chunks) : undefined;
  const out = await fn({
    request: new Request(url, {
      method: req.method,
      headers,
      body: req.method === "GET" ? undefined : body,
    }),
    env,
    params: {},
  });
  // The real endpoint is cached for five minutes (asserted in tools/lp-review-api.test.mjs); the test must see each change.
  res.writeHead(out.status, { ...Object.fromEntries(out.headers), "cache-control": "no-store" });
  res.end(Buffer.from(await out.arrayBuffer()));
});
await new Promise((r) => front.listen(0, "127.0.0.1", r));
const origin = `http://127.0.0.1:${front.address().port}`;

let browser;
try {
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
} catch (error) {
  console.warn(`lp-review-browser: SKIP, no browser (${error.message.split("\n")[0]}).`);
  process.exit(process.env.CI ? 1 : 0);
}

const failures = [];
let passes = 0;
const ok = (cond, msg) => {
  if (cond) passes++;
  else failures.push(msg);
  console.log(`${cond ? "PASS" : "FAIL"} ${msg}`);
};
const errors = [];
async function session(width) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    acceptDownloads: true,
    serviceWorkers: "block",
  });
  const page = await context.newPage();
  page.on(
    "pageerror",
    (e) => !/web-vitals/.test(e.message) && errors.push(`${width}: ${e.message}`),
  );
  page.on(
    "console",
    (m) =>
      m.type() === "error" &&
      !/Failed to load resource|web-vitals/.test(m.text()) &&
      errors.push(`${width}: ${m.text()}`),
  );
  return { context, page };
}
async function axe(page, label, selector = "body") {
  await page.addScriptTag({ content: axeSource });
  const bad = await page.evaluate(async (sel) => {
    const r = await window.axe.run(document.querySelector(sel), {
      runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"],
    });
    return r.violations
      .filter((v) => ["serious", "critical"].includes(v.impact))
      .map(
        (v) =>
          `${v.id}: ${v.nodes
            .slice(0, 2)
            .map((n) => n.target.join(" "))
            .join(" | ")}`,
      );
  }, selector);
  ok(bad.length === 0, `axe ${label}${bad.length ? `: ${bad.join("; ")}` : ""}`);
}
const shot = (page, name) =>
  process.env.SHOTS &&
  page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true });
const noOverflow = async (page, label) =>
  ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
    ),
    `no horizontal scroll ${label}`,
  );
async function smallTargets(page, label, selector) {
  const small = await page.$$eval(selector, (els) =>
    els
      .filter((e) => {
        // A checkbox is operated through its label (the whole row), so the label's box is the target.
        const box = (
          e.type === "checkbox" ? e.labels?.[0] || e.closest("label") || e : e
        ).getBoundingClientRect();
        return e.offsetParent && (box.height < 43.5 || box.width < 43.5);
      })
      .map((e) => e.outerHTML.slice(0, 70)),
  );
  ok(
    small.length === 0,
    `44px targets ${label}${small.length ? `: ${small.slice(0, 3).join(" | ")}` : ""}`,
  );
}
const statusOf = (id) =>
  fetch(`${origin}/api/review/lp/status`)
    .then((r) => r.json())
    .then((j) => j.blocks[id].targets.find((t) => t.dimension === "translation"));

const SET = lpEntries().find((e) => e.id === "lp:es-strings:3");
const LESSON = lpEntries().find((e) => e.group === "cycle" && e.targets.length > 1);
const SHEET_SET =
  lpEntries().find((e) => e.id === "lp:mls:g6") || lpEntries().find((e) => e.group === "mls");

for (const width of [1280, 390]) {
  const { context, page } = await session(width);
  const tag = `@${width}`;

  // Sign-in and queue.
  await page.goto(`${origin}/access-teacher/review/`);
  await page.waitForSelector("#rv-key");
  await axe(page, `sign-in ${tag}`, "main");
  await noOverflow(page, `sign-in ${tag}`);
  await page.fill("#rv-key", "wrong-key");
  await page.fill("#rv-name", "Ana Lopez");
  await page.selectOption("#rv-role", "language");
  await page.check("#rv-human");
  await page.click("form button[type=submit]");
  await page.waitForSelector(".rv-error[role=alert]");
  ok(
    (await page.textContent(".rv-error")).includes("not accepted"),
    `a wrong teacher key is refused ${tag}`,
  );
  await page.fill("#rv-key", KEY);
  await page.check("#rv-human");
  await page.click("form button[type=submit]");
  await page.waitForSelector(".rv-list");
  const summary = await page.textContent("[role=status]");
  ok(
    width === 1280
      ? /^0 of \d+ checks are reviewed by a person/.test(summary)
      : /^\d+ of \d+ checks are reviewed by a person/.test(summary),
    `the queue opens with its counts ${tag}`,
  );
  await shot(page, `queue-${width}`);
  await axe(page, `queue ${tag}`, "main");
  await noOverflow(page, `queue ${tag}`);
  await smallTargets(page, `queue ${tag}`, "main .btn, main input:not([type=file]), main select");

  if (width === 1280) {
    // Read one block side by side and approve it.
    await page.click(`a[href="#/block/${encodeURIComponent(SET.id)}"]`);
    await page.waitForSelector(".rv-table");
    ok(
      (await page.$$eval(".rv-table tbody tr", (r) => r.length)) === 100,
      "the first hundred lines are shown",
    );
    const row = await page.$eval(".rv-table tbody tr", (r) =>
      [...r.cells].map((c) => c.lang || "-"),
    );
    ok(row.join() === "-,en,es", "each line shows English beside Spanish with language tags");
    await shot(page, `detail-${width}`);
    await axe(page, `detail ${tag}`, "main");
    await page.fill("#rv-search", "zzzz-not-there");
    ok(
      (await page.$$eval(".rv-table tbody tr", (r) => r.length)) === 0,
      "the search narrows the lines",
    );
    await page.fill("#rv-search", "");
    await page.click("text=Needs changes");
    ok(
      /Say what needs to change/.test(await page.textContent("main")),
      "needs-changes asks for a comment",
    );
    await page.click("button:has-text('Approve')");
    await page.waitForSelector(".rv-targets li:has-text('reviewed by language')");
    const t = await statusOf(SET.id);
    ok(
      t.state === "reviewed" && t.role === "language" && t.reviewedHash === SET.hash,
      "approval is recorded for the current hash with role and date",
    );
  }
  await page.goto(`${origin}/access-teacher/review/#`);

  // Offline sheet: export, refuse a corrupted file, record a reviewed one.
  if (width === 1280) {
    await page.goto(`${origin}/access-teacher/review/`);
    await page.waitForSelector(".rv-list");
    await page.selectOption("#rv-f-group", "mls");
    await page.click("form[aria-label='Queue filters'] button");
    await page.waitForSelector(`#rv-pick-${SHEET_SET.id.replace(/:/g, "\\:")}`);
    await page.check(`#rv-pick-${SHEET_SET.id.replace(/:/g, "\\:")}`);
    const [dl] = await Promise.all([
      page.waitForEvent("download"),
      page.click("text=Download CSV for ticked blocks"),
    ]);
    const text = readFileSync(await dl.path(), "utf8");
    const rows = parseTable(
      text,
      new Set(["english", "spanish", "suggested_spanish", "note", "reviewer_name"]),
    );
    ok(
      rows.length === SHEET_SET.count &&
        rows.every((r) => r.block_id === SHEET_SET.id && r.content_hash === SHEET_SET.hash),
      "the CSV has one row per Spanish line, stamped with the block hash",
    );
    const fill = (rs, over = {}) =>
      toCsv(
        Object.keys(rs[0]),
        rs.map((r, i) => ({
          ...r,
          flag: "ok",
          reviewer_name: "Marta Ruiz",
          reviewer_role: "language",
          ...(over[i] || {}),
        })),
        new Set(["english", "spanish", "suggested_spanish", "note", "reviewer_name"]),
      );
    const upload = async (csv) => {
      await page.setInputFiles("#rv-sheet", {
        name: "sheet.csv",
        mimeType: "text/csv",
        buffer: Buffer.from(csv),
      });
      await page.check("#rv-sheet-human");
      await page.click("text=Check the file");
      await page.waitForTimeout(400);
    };
    await upload(fill(rows, { 0: { spanish: "EDITED" } }));
    ok(
      /Spanish column was edited/.test(await page.textContent(".rv-error")),
      "a sheet with an edited Spanish column is refused and the line is named",
    );
    ok(
      (await page.$$("text=/Record \\d+ decision/")).length === 0,
      "nothing can be recorded from a refused sheet",
    );
    await upload(fill(rows, { 0: { flag: "" } }));
    ok(/Mark every row/.test(await page.textContent(".rv-error")), "an unmarked row is refused");
    await upload(fill(rows, { 0: { reviewer_name: "Claude" } }));
    ok(
      /not a model or tool|same reviewer_name/.test(await page.textContent(".rv-error")),
      "a model as reviewer is refused",
    );
    await upload(fill(rows));
    await page.click("text=/Record 1 decision/");
    await page.waitForTimeout(600);
    const t2 = await statusOf(SHEET_SET.id);
    ok(
      t2.state === "reviewed" && t2.role === "language",
      "a valid reviewed sheet is recorded as a human decision",
    );
    const ev = sqlite
      .prepare(
        "SELECT kind, actor, reviewer_name FROM review_event WHERE block_id = ? ORDER BY seq DESC LIMIT 1",
      )
      .get(SHEET_SET.id);
    ok(
      ev.kind === "bulk" && ev.actor === "human" && ev.reviewer_name === "Marta Ruiz",
      "the log names the person who typed the sheet",
    );
    await upload(fill(rows, { 1: { flag: "fix", suggested_spanish: "otra" } }));
    ok(
      (await page.textContent("main")).includes("needs changes by Marta Ruiz"),
      "a sheet with a fix row becomes a needs-changes decision",
    );
  }
  await context.close();
}

// Public marks on lab pages.
for (const width of [1280, 390]) {
  const { context, page } = await session(width);
  const tag = `@${width}`;
  const CYCLE = `${origin}/access-practice-lab/learn-cycle`;
  const markText = (sel) => page.locator(sel).first().innerText();
  await page.goto(CYCLE);
  await page.waitForSelector(".cy-card");
  await page.waitForTimeout(500);
  const hubMark = `.cy-card:has(a[href*="/${LESSON.id.slice(9)}"]) .lp-rv`;
  ok(
    /Spanish: pending review/.test(await markText(hubMark)),
    `a lesson with no human record reads "pending review" ${tag}`,
  );
  ok(
    /pending review/.test(await markText(".lab-footer .lp-rv-foot")) ||
      /sets reviewed/.test(await markText(".lab-footer .lp-rv-foot")),
    `the footer states the Spanish status ${tag}`,
  );
  await shot(page, `hub-${width}`);
  await axe(page, `learn-cycle hub ${tag}`, "main");
  await noOverflow(page, `hub ${tag}`);
  if (width === 1280) {
    // A human reviews the lesson's Spanish; the mark follows.
    const r = await fetch(`${origin}/api/review/lp/decide`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-teacher-key": KEY },
      body: JSON.stringify({
        blockId: LESSON.id,
        dimension: "translation",
        lang: "es",
        state: "reviewed",
        contentHash: LESSON.hash,
        reviewer: { name: "Marta Ruiz", role: "language", actor: "human" },
      }),
    });
    ok(r.ok, "a human decision on a lesson is accepted");
    await page.goto(CYCLE);
    await page.waitForSelector(".cy-card");
    await page.waitForFunction(
      (sel) =>
        /reviewed by language reviewer, \d{4}-\d{2}-\d{2}/.test(
          document.querySelector(sel)?.textContent || "",
        ),
      hubMark,
    );
    ok(
      true,
      'the mark reads "reviewed by language reviewer, <date>" once a record matches the page\'s hash',
    );
    ok(
      !/Marta/.test(await page.locator(hubMark).first().innerText()),
      "the public mark shows the role and date, not the reviewer's name",
    );
    // A stored hash that is not this page's: the mark must not claim reviewed.
    sqlite
      .prepare(
        "UPDATE review_state SET reviewed_hash = ? WHERE block_id = ? AND dimension = 'translation'",
      )
      .run("e".repeat(64), LESSON.id);
    await page.goto(CYCLE);
    await page.waitForSelector(".cy-card");
    await page.waitForTimeout(600);
    ok(
      /pending review \(the text changed after it was reviewed\)/.test(await markText(hubMark)),
      "a record for different text reads pending, with the reason",
    );
    // The student page carries the same marks.
    await page.goto(`${CYCLE}/${LESSON.id.slice(9)}`);
    await page.waitForSelector(".cy-review-note");
    await page.waitForTimeout(600);
    const labels = await page.$$eval(".cy-review-note .lp-rv", (els) =>
      els.map((e) => e.textContent),
    );
    ok(
      labels.length === LESSON.targets.length && labels.every((l) => /pending review/.test(l)),
      "the lesson page lists each check as pending",
    );
    // The status request fails: pending, never reviewed.
    failStatus = true;
    sqlite
      .prepare(
        "UPDATE review_state SET reviewed_hash = ? WHERE block_id = ? AND dimension = 'translation'",
      )
      .run(LESSON.hash, LESSON.id);
    await page.goto(CYCLE);
    await page.waitForSelector(".cy-card");
    await page.waitForTimeout(600);
    ok(
      /Spanish: pending review/.test(await markText(hubMark)),
      "when the status cannot be loaded the mark stays on pending",
    );
    failStatus = false;
    sqlite.prepare("DELETE FROM review_state WHERE block_id = ?").run(LESSON.id);
    // Spanish mode: the mark follows the language.
    await page.goto(`${CYCLE}?lang=es`).catch(() => {});
  }
  await context.close();
}

await browser.close();
front.close();
statics.server.close();
for (const e of errors) failures.push(`console: ${e}`);
console.log(`\nlp-review-browser: ${passes} passed, ${failures.length} failed`);
for (const f of failures) console.log(`  FAIL ${f}`);
process.exit(failures.length ? 1 : 0);

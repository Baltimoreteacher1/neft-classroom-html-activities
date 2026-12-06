#!/usr/bin/env node
/**
 * Snap a Page, driven in a real browser with REAL on-device OCR on synthetic pages (text drawn on a canvas inside this
 * test; no real student or curriculum material). Walks: a clear page photo is read, the extracted words are checked
 * against the words drawn, the level panel shows the chip for the picked target, key words and a simpler version
 * appear, an edit re-runs the checks, a huge image is downscaled and still read, a text file named .png is refused, a
 * blank page is reported plainly, cancel during the read leaves the box empty, and a second scan after a cancel works.
 * Asserts the privacy promise in the browser: every request goes to this origin, none is a POST, nothing written to
 * IndexedDB, and the lab's saved keys are unchanged. Also: no console errors, no horizontal overflow at 375px, targets
 * of at least 44px, text of at least 16px, and axe clean on the results.
 * A missing browser is a SKIP locally and a FAIL in CI.
 */
import { serveAccess } from "./lib/access-serve.mjs";

let chromium;
let AxeBuilder;
try {
  ({ chromium } = await import("playwright"));
  AxeBuilder = (await import("@axe-core/playwright")).default;
} catch {
  console.warn("snap-a-page-e2e: SKIP — playwright or axe is not installed.");
  process.exit(process.env.CI ? 1 : 0);
}
const failures = [];
const ok = (cond, msg) => {
  if (!cond) failures.push(msg);
  console.log(`${cond ? "PASS" : "FAIL"} ${msg}`);
};

const { server, base } = await serveAccess();
let browser;
try {
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
} catch (error) {
  console.warn(`snap-a-page-e2e: SKIP — no browser (${error.message.split("\n")[0]})`);
  server.close();
  process.exit(process.env.CI ? 1 : 0);
}
const context = await browser.newContext({ viewport: { width: 1200, height: 900 } });
const page = await context.newPage();
const errors = [];
const requests = [];
// The source tree has no /api and no build step: those two messages are the harness, not the page.
const HARNESS = /web-vitals|Failed to load resource/;
page.on("console", (m) => m.type() === "error" && !HARNESS.test(m.text()) && errors.push(m.text()));
page.on("pageerror", (e) => !HARNESS.test(e.message) && errors.push(e.message));
page.on("response", (r) => {
  if (r.status() === 404 && !new URL(r.url()).pathname.startsWith("/api/"))
    errors.push(`404 ${r.url()}`);
});
page.on("request", (r) => requests.push({ url: r.url(), method: r.method(), body: r.postData() }));
// Workers make their own requests; collect those too.
context.on(
  "request",
  (r) =>
    requests.some((q) => q.url === r.url()) ||
    requests.push({ url: r.url(), method: r.method(), body: r.postData() }),
);

/** A synthetic page: black text on white, drawn in the page, returned as PNG bytes. Nothing real is used. */
async function makePage({ width, height, font, lines, x = 0.06, top = 0.08, step = 1.9 }) {
  const b64 = await page.evaluate(
    async ({ width, height, font, lines, x, top, step }) => {
      const c = document.createElement("canvas");
      c.width = width;
      c.height = height;
      const g = c.getContext("2d");
      g.fillStyle = "#fff";
      g.fillRect(0, 0, width, height);
      g.fillStyle = "#000";
      g.font = `${font}px Arial, Helvetica, sans-serif`;
      g.textBaseline = "top";
      lines.forEach((t, i) => g.fillText(t, width * x, height * top + i * font * step));
      const blob = await new Promise((res) => c.toBlob(res, "image/png"));
      const buf = new Uint8Array(await blob.arrayBuffer());
      let s = "";
      for (let i = 0; i < buf.length; i += 0x8000)
        s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
      return btoa(s);
    },
    { width, height, font, lines, x, top, step },
  );
  return Buffer.from(b64, "base64");
}

const LINES = [
  "The water cycle moves water around the Earth.",
  "Heat from the sun causes evaporation from the ocean.",
  "Water vapor rises and cools to form clouds.",
  "Condensation and precipitation return water to the land.",
  "Plants use sunlight and water to make food.",
];
const DISTINCT = [
  "water",
  "cycle",
  "evaporation",
  "ocean",
  "vapor",
  "clouds",
  "condensation",
  "precipitation",
  "plants",
  "sunlight",
];
const words = (s) => new Set(s.toLowerCase().match(/[a-z]+/g) || []);
const score = (text) => {
  const got = words(text);
  return DISTINCT.filter((w) => got.has(w)).length / DISTINCT.length;
};

const box = () => page.locator("[data-sp-text]");
const _status = () => page.locator("[data-sp-status]");
const file = (name, mimeType, buffer) => ({ name, mimeType, buffer });
const pick = (f) => page.locator("[data-sp-file]").nth(1).setInputFiles(f);

try {
  await page.goto(`${base}/access-practice-lab/snap-a-page`, { waitUntil: "networkidle" });
  await page.locator("[data-sp-text]").waitFor();
  const keysBefore = await page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort()));
  ok(
    (await page.locator("[data-sp-file]").count()) === 2,
    "two file inputs: camera capture and plain upload",
  );
  ok(
    (await page.locator("[data-sp-file][capture]").count()) === 1,
    "exactly one input asks for the camera",
  );
  ok(
    /Nothing leaves this device/.test(await page.locator("[data-sp-privacy]").innerText()),
    "the privacy line is on the page",
  );
  const before = requests.length;

  // 1. A clear page, read for real.
  const clear = await makePage({ width: 1700, height: 1200, font: 52, lines: LINES });
  await pick(file("page.png", "image/png", clear));
  await page.waitForFunction(
    () => document.querySelector("[data-sp-text]")?.value.length > 20,
    null,
    { timeout: 150000 },
  );
  const scanned = await box().inputValue();
  const share = score(scanned);
  ok(
    share >= 0.8,
    `real OCR found at least 80% of the distinctive words (${Math.round(share * 100)}%): ${JSON.stringify(scanned.slice(0, 90))}`,
  );
  await page.locator("[data-sp-level] .lp-level-chip").waitFor();
  ok(
    /reads closer to level|fits level|above level 6/.test(
      await page.locator("[data-sp-level]").innerText(),
    ),
    "the level panel gives a verdict against the target",
  );
  ok(
    /level \d/i.test(await page.locator("[data-sp-level] .lp-level-chip").innerText()),
    "the shared level chip is shown",
  );
  const vocab = (await page.locator("[data-sp-vocab]").innerText()).toLowerCase();
  ok(
    /evaporation|condensation|precipitation/.test(vocab),
    "the key-words list names words from the page",
  );
  ok(
    (await page.locator("[data-sp-conf]").innerText()).length > 0,
    "a confidence hint is shown when the reader gives one",
  );
  ok((await page.locator("[data-sp-preview] canvas").count()) === 1, "a small preview is drawn");
  const previewW = await page.locator("[data-sp-preview] canvas").evaluate((c) => c.width);
  ok(previewW <= 320, `the preview is small (${previewW}px wide)`);

  // 2. The teacher edits; the checks follow the box.
  await box().fill("The cat sat on the mat. It was warm.");
  await page.waitForFunction(
    () => /fits level/.test(document.querySelector("[data-sp-level]")?.innerText || ""),
    null,
    { timeout: 5000 },
  );
  ok(true, "editing the text re-runs the level check");
  await page.locator("[data-sp-target]").selectOption("1");
  await page.waitForFunction(
    () => /Level 1/.test(document.querySelector("[data-sp-level] .lp-level-chip")?.innerText || ""),
    null,
    { timeout: 5000 },
  );
  await box().fill(scanned);
  await page.waitForFunction(
    () =>
      document.querySelector("[data-sp-simple-text]") ||
      /No safe rewrite|held back/.test(document.querySelector("[data-sp-simple]")?.innerText || ""),
    null,
    { timeout: 5000 },
  );
  ok(true, "a simpler version (or a plain 'no safe rewrite' note) is shown for the pasted scan");

  // 3. Copy and print.
  await page.evaluate(() => {
    window.__printed = [];
    window.print = () =>
      window.__printed.push(document.getElementById("sheetPrint")?.innerText || "");
  });
  const printBtn = page.locator("[data-sp-print=vocab]");
  await printBtn.waitFor({ timeout: 5000 }).catch(() => {});
  if (await printBtn.count()) {
    await printBtn.click();
    ok(
      (await page.evaluate(() => window.__printed.length)) === 1,
      "Print sends one sheet to the print dialog",
    );
  } else ok(false, "the key-words print button exists");

  // 4. A text file named .png, and a blank page.
  await pick(file("worksheet.png", "image/png", Buffer.from("this is only text")));
  await page.waitForFunction(
    () => /not a picture/.test(document.querySelector("[data-sp-status]")?.textContent || ""),
    null,
    { timeout: 5000 },
  );
  ok(true, "a text file named .png is refused in plain words");
  ok((await box().inputValue()) === scanned, "a refused file leaves the typed text alone");
  const blank = await makePage({ width: 1200, height: 900, font: 40, lines: [] });
  await pick(file("blank.png", "image/png", blank));
  await page.waitForFunction(
    () =>
      /No text was found|readable words/.test(
        document.querySelector("[data-sp-status]")?.textContent || "",
      ),
    null,
    { timeout: 150000 },
  );
  ok(true, "a blank page is reported plainly");
  ok((await box().inputValue()) === scanned, "a blank scan does not replace the text");

  // 5. A huge image is shrunk before it is read.
  await box().fill("");
  const huge = await makePage({
    width: 6000,
    height: 4200,
    font: 150,
    lines: LINES.slice(0, 3),
    x: 0.04,
    top: 0.06,
    step: 1.7,
  });
  await pick(file("huge.png", "image/png", huge));
  await page.waitForFunction(
    () =>
      document.querySelector("[data-sp-text]")?.value.length > 10 ||
      /readable words|No text/.test(document.querySelector("[data-sp-status]")?.textContent || ""),
    null,
    { timeout: 170000 },
  );
  const hugeText = await box().inputValue();
  ok(
    hugeText.length > 10 && score(hugeText) >= 0.3,
    `a 6000x4200 image is downscaled and still read (${JSON.stringify(hugeText.slice(0, 70))})`,
  );

  // 6. Cancel during the real read, then scan again.
  await box().fill("");
  await pick(file("page.png", "image/png", clear));
  await page.locator("[data-sp-cancel]:visible").waitFor({ timeout: 10000 });
  await page.locator("[data-sp-cancel]").click();
  await page.waitForFunction(
    () => /Cancelled/.test(document.querySelector("[data-sp-status]")?.textContent || ""),
    null,
    { timeout: 5000 },
  );
  await page.waitForTimeout(2500);
  ok((await box().inputValue()) === "", "cancel keeps a late result out of the box");
  ok(await page.locator("[data-sp-cancel]").isHidden(), "the cancel button is hidden again");
  await pick(file("page.png", "image/png", clear));
  await page.waitForFunction(
    () => document.querySelector("[data-sp-text]")?.value.length > 20,
    null,
    { timeout: 150000 },
  );
  ok(score(await box().inputValue()) >= 0.8, "a scan after a cancel works");

  // 7. Privacy, measured in the browser.
  const after = requests.slice(before);
  const cross = after.filter(
    (r) =>
      new URL(r.url).origin !== base && !r.url.startsWith("data:") && !r.url.startsWith("blob:"),
  );
  ok(
    cross.length === 0,
    `no request left this origin (${cross.map((r) => r.url).join(", ") || "none"}; ${after.length} same-origin requests)`,
  );
  const writes = requests.filter(
    (r) => r.method !== "GET" && r.method !== "HEAD" && r.method !== "OPTIONS",
  );
  ok(
    writes.length === 0,
    `no POST, PUT or other write request (${writes.map((r) => `${r.method} ${r.url}`).join(", ") || "none"})`,
  );
  ok(
    requests.every((r) => !r.body),
    "no request carries a body",
  );
  const used = after
    .filter((r) => !r.url.startsWith("blob:") && !r.url.startsWith("data:"))
    .map((r) => new URL(r.url).pathname);
  ok(
    used.every(
      (p) =>
        p.startsWith("/teacher-tools/lesson-plan-generator/vendor/tesseract/") ||
        p.endsWith("/content/glossary.json") ||
        p.startsWith("/access-practice-lab/") ||
        p.startsWith("/shared/") ||
        p.startsWith("/assets/") ||
        p.startsWith("/api/flags"),
    ),
    `requests after the first scan are the OCR files, the word list and the lab's own files (${[...new Set(used)].filter((p) => !p.startsWith("/access-practice-lab/")).join(", ")})`,
  );
  ok(
    used.some((p) => p.endsWith("eng.traineddata.gz")) &&
      used.some((p) => p.endsWith("worker.min.js")),
    "the OCR worker and English data came from this site's own vendored files",
  );
  const dbs = await page.evaluate(async () =>
    indexedDB.databases ? (await indexedDB.databases()).map((d) => d.name) : [],
  );
  ok(
    !dbs.some((n) => /keyval|tesseract|snap/i.test(String(n))),
    `the OCR cached nothing in IndexedDB (${JSON.stringify(dbs)})`,
  );
  const keysAfter = await page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort()));
  ok(keysAfter === keysBefore, "no localStorage key was added while scanning");
  const kept = await page.evaluate(() =>
    JSON.stringify([...Object.values(localStorage), ...Object.values(sessionStorage)]),
  );
  ok(!/water cycle|evaporation/i.test(kept), "the page text is not in browser storage");

  // 8. Leaving the page clears the box.
  await page.goto(`${base}/access-practice-lab/snap-a-page`, { waitUntil: "networkidle" });
  ok((await box().inputValue()) === "", "a fresh visit starts empty");

  // 9. Phone width: no overflow, big targets, readable text, axe.
  await page.setViewportSize({ width: 375, height: 800 });
  await box().fill(scanned);
  await page.waitForSelector("[data-sp-simple-text], [data-sp-simple] p", { timeout: 5000 });
  await page.waitForTimeout(800);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  ok(overflow <= 0, `no horizontal overflow at 375px (${overflow}px)`);
  const small = await page.evaluate(() => {
    const out = [];
    const root = document.querySelector(".sp");
    for (const el of root.querySelectorAll(
      "button, select, textarea, summary, .sp-pick, .sp-toggle",
    )) {
      const r = el.getBoundingClientRect();
      if (r.width && r.height && (r.height < 44 || r.width < 44))
        out.push(
          `${el.tagName.toLowerCase()} ${Math.round(r.width)}x${Math.round(r.height)} ${(el.textContent || "").trim().slice(0, 20)}`,
        );
    }
    return out;
  });
  ok(small.length === 0, `every target is at least 44px (${small.join("; ") || "all good"})`);
  const tiny = await page.evaluate(() => {
    const out = [];
    const walker = document.createTreeWalker(document.querySelector(".sp"), NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent.trim()) continue;
      const el = n.parentElement;
      if (el.closest("[hidden]") || !el.getClientRects().length) continue;
      const px = Number.parseFloat(getComputedStyle(el).fontSize);
      if (px < 16)
        out.push(`${el.tagName.toLowerCase()} ${px}px ${n.textContent.trim().slice(0, 24)}`);
    }
    return out;
  });
  ok(tiny.length === 0, `all text is at least 16px (${tiny.slice(0, 4).join("; ") || "all good"})`);
  const axe = await new AxeBuilder({ page })
    .include(".sp")
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  ok(
    axe.violations.length === 0,
    `axe: no WCAG A/AA violations (${axe.violations.map((v) => `${v.id}:${v.nodes.length}`).join(", ") || "none"})`,
  );

  // 10. Keyboard: the upload button is reachable and focus is visible.
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto(`${base}/access-practice-lab/snap-a-page`, { waitUntil: "networkidle" });
  await page.locator("[data-sp-file]").first().focus();
  const ring = await page
    .locator("[data-sp-file]")
    .first()
    .evaluate((el) => getComputedStyle(el.closest("label")).outlineStyle);
  ok(ring !== "none", "focusing the camera input shows a focus ring on its button");
  ok(
    (await page.locator("[data-sp-text]").getAttribute("lang")) === "en",
    "the text box is marked English",
  );

  ok(
    errors.length === 0,
    `no console or page errors (${errors.slice(0, 3).join(" | ") || "none"})`,
  );
} catch (error) {
  ok(false, `unexpected error: ${error.stack || error.message}`);
} finally {
  await browser.close();
  server.close();
}
console.log(
  failures.length
    ? `\nsnap-a-page-e2e: ${failures.length} FAILED`
    : "\nsnap-a-page-e2e: all checks passed",
);
process.exit(failures.length ? 1 : 0);

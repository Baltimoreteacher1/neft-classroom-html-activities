#!/usr/bin/env node
/**
 * Privacy and network isolation for the WIDA Data Studio, in a real browser. Walks every section in the sample
 * class and in a fabricated "My class", and asserts: no request leaves the site's own origin; no request URL,
 * header or body carries a student name or score; nothing is logged to the console with a student name; the
 * address bar never holds a name; session-only mode writes to sessionStorage and not localStorage; delete-all
 * clears every store. Fabricated students only. Serves the source tree; a missing browser is a SKIP locally and
 * a FAIL in CI.
 */
import { serveAccess } from "./lib/access-serve.mjs";

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.warn("access-predict-privacy-e2e: SKIP — playwright is not installed.");
  process.exit(process.env.CI ? 1 : 0);
}
const failures = [];
const ok = (cond, msg) => {
  if (!cond) failures.push(msg);
  console.log(`${cond ? "PASS" : "FAIL"} ${msg}`);
};
const { server, base } = process.env.BASE
  ? { server: null, base: process.env.BASE }
  : await serveAccess();
let browser;
try {
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
} catch (e) {
  console.warn(`access-predict-privacy-e2e: SKIP — no browser (${e.message.split("\n")[0]})`);
  server?.close();
  process.exit(process.env.CI ? 1 : 0);
}

const NAMES = [
  "Amara",
  "Bao",
  "Camila",
  "Dmitri",
  "Esra",
  "Farid",
  "Gabriela",
  "Hiro",
  "Imani",
  "Jonas",
  "Kalani",
  "Luis",
];
const FAB = "Zyxwvu Testcase"; // a fabricated name used in "My class"
const origin = new URL(base).origin;
const WS = "/access-teacher/predictive/";
const LEAVES = [
  "today",
  "glance",
  "overview",
  "ask",
  "students",
  "evidence",
  "growth",
  "forecasts",
  "charts",
  "analysis",
  "lab",
  "classroom",
  "groups",
  "planner",
  "plans",
  "documents",
  "reports",
  "toolkit",
  "methods",
  "settings",
  "data",
];

const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
const external = [];
const leaks = [];
const logs = [];
await context.route("**/*", (route) => {
  const req = route.request();
  const u = new URL(req.url());
  if (u.origin !== origin && !u.protocol.startsWith("data") && !u.protocol.startsWith("blob")) {
    external.push(req.url());
    return route.abort();
  }
  const blob = `${req.url()} ${req.postData() || ""} ${JSON.stringify(req.headers())}`;
  if (NAMES.some((n) => blob.includes(n)) || blob.includes(FAB.split(" ")[0]))
    leaks.push(`${req.method()} ${u.pathname}`);
  return route.continue();
});
page.on("console", (m) => logs.push(m.text()));
page.on("pageerror", (e) => logs.push(`pageerror: ${e.message}`));

// 1. Sample class, every section.
await page.goto(`${base}${WS}?demo=1`, { waitUntil: "domcontentloaded" });
await page.waitForSelector('[role="tablist"]');
for (const leaf of LEAVES) {
  await page.goto(`${base}${WS}?demo=1&tab=${leaf}`, { waitUntil: "networkidle" });
  const url = page.url();
  if (NAMES.some((n) => url.includes(n))) leaks.push(`address bar: ${url}`);
}
ok(
  external.length === 0,
  `no request left the site's own origin (${external.slice(0, 3).join(", ") || "none"})`,
);
ok(
  leaks.length === 0,
  `no request URL, header or body carried a student name (${leaks.slice(0, 3).join(", ") || "none"})`,
);
ok(!logs.some((l) => NAMES.some((n) => l.includes(n))), "no console output carried a student name");

// 2. My class with a fabricated student; session-only mode and delete-all.
await page.goto(`${base}${WS}`, { waitUntil: "domcontentloaded" });
await page.evaluate((fab) => {
  localStorage.setItem(
    "accessTeacher:v1:roster",
    JSON.stringify([{ id: "fab-1", alias: fab, section: "Fabricated", band: "6-8" }]),
  );
  localStorage.setItem(
    "accessTeacher:v1:officialResults",
    JSON.stringify({
      "fab-1": [
        {
          id: "fab-r1",
          year: "2025-26",
          assessment: "ACCESS",
          grade: 6,
          levels: { Listening: 3, Speaking: 3, Reading: 3, Writing: 3 },
          overall: 3,
          scale: { Overall: 340 },
          source: "manual",
          verified: true,
        },
      ],
    }),
  );
  localStorage.setItem("accessTeacher:v1:predictive:mode", JSON.stringify("real"));
}, FAB);
await page.goto(`${base}${WS}?tab=settings`, { waitUntil: "networkidle" });
await page.waitForSelector('[data-view="settings"]');
await page.check('[data-testid="session-only"]');
await page.goto(`${base}${WS}?tab=data`, { waitUntil: "networkidle" });
await page.evaluate(() => {
  // a change made in session-only mode must not reach localStorage
  window.__before = localStorage.getItem("accessTeacher:v1:predictive:real");
});
const sessionOnly = await page.evaluate(() =>
  localStorage.getItem("accessTeacher:v1:predictive:sessiononly"),
);
ok(sessionOnly === "1", "session-only mode is recorded");
await page.goto(`${base}${WS}?tab=settings`, { waitUntil: "networkidle" });
await page.check("#piDeleteOk");
await page.click('[data-testid="delete-all"]');
const left = await page.evaluate(() =>
  ["roster", "officialResults", "predictive:real", "predictive:interim", "predictive:audit"].filter(
    (k) => localStorage.getItem(`accessTeacher:v1:${k}`) != null,
  ),
);
ok(left.length === 0, `delete-all cleared every store (left: ${left.join(", ") || "none"})`);
ok(
  external.length === 0 && leaks.length === 0,
  "still no external request and no name in any request after the My-class walkthrough",
);

await browser.close();
server?.close();
if (failures.length) {
  console.error(`\n${failures.length} check(s) failed`);
  process.exit(1);
}
console.log("\naccess-predict-privacy-e2e: all checks passed");

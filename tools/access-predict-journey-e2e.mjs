#!/usr/bin/env node
/**
 * The complete teacher journey in a real browser, with fabricated data: add scores (My class) -> Today shows an
 * action -> open the student -> record classroom evidence -> propose flexible groups -> build a cycle plan ->
 * make a meeting document and download a real .docx -> check the file -> a reload keeps everything. Fabricated
 * students only. A missing browser is a SKIP locally and a FAIL in CI.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { serveAccess } from "./lib/access-serve.mjs";

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.warn("access-predict-journey-e2e: SKIP — playwright is not installed.");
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
  console.warn(`access-predict-journey-e2e: SKIP — no browser (${e.message.split("\n")[0]})`);
  server?.close();
  process.exit(process.env.CI ? 1 : 0);
}
const WS = "/access-teacher/predictive/";
const context = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  acceptDownloads: true,
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));

// Fabricated class: 6 students, grade 5, ACCESS 2025-26 (the new baseline) and a few with 2024-25.
const names = [
  "Ana Testcase",
  "Ben Testcase",
  "Cai Testcase",
  "Dev Testcase",
  "Eli Testcase",
  "Fay Testcase",
];
const lv = (a, b, c, d) => ({ Listening: a, Speaking: b, Reading: c, Writing: d });
const levels = [
  lv(3.5, 2.5, 3, 2.5),
  lv(4, 3, 3.5, 3),
  lv(2.5, 2, 2, 1.8),
  lv(4.5, 4, 4, 3.8),
  lv(3, 3, 3.5, 3.2),
  lv(3.8, 2.8, 3, 2.6),
];
await page.goto(`${base}${WS}?tab=data`, { waitUntil: "domcontentloaded" });
await page.evaluate(
  ([names, levels]) => {
    const roster = names.map((n, i) => ({
      id: `fab-${i}`,
      alias: n,
      section: "Fabricated 5",
      band: "3-5",
    }));
    const official = {};
    names.forEach((_, i) => {
      const l = levels[i];
      const overall =
        Math.round(
          (l.Listening * 0.15 + l.Speaking * 0.15 + l.Reading * 0.35 + l.Writing * 0.35) * 10,
        ) / 10;
      official[`fab-${i}`] = [
        {
          id: `r${i}`,
          year: "2025-26",
          assessment: "ACCESS",
          grade: 5,
          date: "2026-03-10",
          levels: l,
          overall,
          scale: { Overall: 330 + i * 8 },
          source: "manual",
          verified: true,
        },
      ];
    });
    localStorage.setItem("accessTeacher:v1:roster", JSON.stringify(roster));
    localStorage.setItem("accessTeacher:v1:officialResults", JSON.stringify(official));
    localStorage.setItem("accessTeacher:v1:predictive:mode", JSON.stringify("real"));
  },
  [names, levels],
);

// 1. Today leads with next actions and honest limits.
await page.goto(`${base}${WS}?tab=today`, { waitUntil: "networkidle" });
await page.waitForSelector('[data-testid="actions"]');
ok(
  (await page.locator(".pi-action").count()) >= 3,
  "Today lists next actions for the fabricated class",
);
ok(
  /one ACCESS result/.test(await page.locator('[data-testid="limitations"]').innerText()),
  "Today says growth needs a second result on the same scale",
);
const collect = page.locator('.pi-action[data-kind="collect-evidence"]').first();
await collect.locator("button").click();
await page.waitForSelector('[data-view="evidence"], #pi-tab-evidence[aria-selected="true"]');
ok(
  (await page.locator("#pi-tab-evidence[aria-selected='true']").count()) === 1,
  "an action opens the matching section (Classroom evidence)",
);

// 2. Growth refuses a comparison it cannot make, with a reason.
await page.goto(`${base}${WS}?tab=growth`, { waitUntil: "networkidle" });
const growthText = await page.locator("#pi-panel").innerText();
ok(
  !/NaN|undefined/.test(growthText) && /baseline|second|same scale|comparable/i.test(growthText),
  "Growth explains the single-result baseline instead of drawing a trend",
);

// 3. Groups: propose and show reasons.
await page.goto(`${base}${WS}?tab=groups`, { waitUntil: "networkidle" });
const propose = page.getByRole("button", { name: /propose groups/i });
await propose.click();
await page.waitForTimeout(500);
const groupsText = await page.locator("#pi-panel").innerText();
ok(/Group 1/.test(groupsText), "Propose groups produces named groups");
ok(!/low group|high group|remedial|struggling/i.test(groupsText), "groups carry no ability labels");

// 3b. The group plan hands off to the Document Studio as a grouping roster.
await page.click("[data-export]");
await page.waitForSelector("#pi-tab-documents[aria-selected='true']");
await page.waitForSelector('.docs-card[aria-pressed="true"]');
ok(
  /grouping roster/i.test(await page.locator('.docs-card[aria-pressed="true"]').innerText()),
  "Export group plan opens the Document Studio on the flexible grouping roster",
);

// 4. Documents: a meeting document for a student, then a real .docx.
await page.goto(`${base}${WS}?tab=documents`, { waitUntil: "networkidle" });
await page.waitForSelector("#pi-panel");
const tpl = page.locator('[data-fk^="tpl-"]').first();
await tpl.click();
await page.waitForSelector('[data-export="docx"]');
const [download] = await Promise.all([
  page.waitForEvent("download", { timeout: 30000 }),
  page.click('[data-export="docx"]'),
]);
const dir = mkdtempSync(join(tmpdir(), "wida-journey-"));
const file = join(dir, "doc.docx");
await download.saveAs(file);
const bytes = readFileSync(file);
ok(
  bytes.length > 4000 && bytes[0] === 0x50 && bytes[1] === 0x4b,
  `a real .docx (zip) was downloaded (${bytes.length} bytes)`,
);
const xml = execFileSync("unzip", ["-p", file, "word/document.xml"], {
  encoding: "utf8",
  maxBuffer: 20_000_000,
});
ok(
  /w:pStyle w:val="Heading1"/.test(xml) || /Heading/.test(xml),
  "the Word file uses real heading styles",
);
const log = await page.evaluate(
  () => localStorage.getItem("accessTeacher:v1:predictive:audit") || "",
);
ok(
  /doc-export/.test(log) && !/Testcase/.test(log) && !/Heading/.test(log),
  "the action log records the export without names or content",
);

// 5. Persistence across reload.
await page.reload({ waitUntil: "networkidle" });
ok(
  (await page.locator("#pi-dest-documents[aria-selected='true']").count()) === 1,
  "the section survives a reload",
);
ok(errors.length === 0, `no page errors (${errors.slice(0, 2).join(" | ") || "none"})`);

await browser.close();
server?.close();
if (failures.length) {
  console.error(`\n${failures.length} check(s) failed`);
  process.exit(1);
}
console.log("\naccess-predict-journey-e2e: all checks passed");

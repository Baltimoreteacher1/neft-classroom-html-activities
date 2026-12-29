#!/usr/bin/env node
/**
 * Builds the Four Operations downloads (DOCX, PDF, interactive HTML, teacher answer keys) from the same problem
 * code the pages use (math/fluency-lab/four-operations/core.js). Output is committed:
 *   four-operations/downloads/<op>/<op>-<level>-<en|es>.{docx,pdf,html}   student packets (no answers)
 *   four-operations/keys/<op>-answer-key-<level>.{docx,pdf}               behind the teacher gate ("answer-key")
 * Run: node tools/build-fluency-ops-downloads.mjs      (needs node_modules and Playwright's Chromium)
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LEVELS, OPS } from "../math/fluency-lab/four-operations/core.js";
import { keyDocx, packetDocx } from "./lib/fluency-ops-docx.mjs";
import { buildPacket, keyHtml, packetHtml, printHtml } from "./lib/fluency-ops-packet.mjs";

const root = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "math",
  "fluency-lab",
  "four-operations",
);
const { chromium } = await import("@playwright/test");
const browser = await chromium.launch(
  process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
);
const page = await browser.newPage();

async function pdf(html, file, lang) {
  await page.setContent(html, { waitUntil: "load" });
  await page.pdf({
    path: file,
    format: "Letter",
    printBackground: true,
    tagged: true,
    outline: true,
    displayHeaderFooter: true,
    headerTemplate: "<span></span>",
    footerTemplate: `<div style="font:9px sans-serif;width:100%;text-align:center;color:#24323f">EduWonderLab · ${lang === "es" ? "Página" : "Page"} <span class="pageNumber"></span> / <span class="totalPages"></span></div>`,
    margin: { top: "0.55in", bottom: "0.65in", left: "0.6in", right: "0.6in" },
  });
}

rmSync(join(root, "downloads"), { recursive: true, force: true });
rmSync(join(root, "keys"), { recursive: true, force: true });
mkdirSync(join(root, "keys"), { recursive: true });
let made = 0;
for (const op of OPS) {
  const dir = join(root, "downloads", op);
  mkdirSync(dir, { recursive: true });
  for (const level of LEVELS) {
    for (const lang of ["en", "es"]) {
      const packet = buildPacket(op, level.id, lang);
      const stem = join(dir, `${op}-${level.slug}-${lang}`);
      writeFileSync(`${stem}.html`, packetHtml(packet));
      writeFileSync(`${stem}.docx`, await packetDocx(packet));
      await pdf(printHtml(packet), `${stem}.pdf`, lang);
      made += 3;
    }
    const packet = buildPacket(op, level.id, "en");
    const stem = join(root, "keys", `${op}-answer-key-${level.slug}`);
    writeFileSync(`${stem}.docx`, await keyDocx(packet));
    await pdf(keyHtml(packet), `${stem}.pdf`, "en");
    made += 2;
  }
}
await browser.close();
console.log(`four-operations downloads: ${made} files written`);

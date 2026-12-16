#!/usr/bin/env node
// Generates every family download on The Language Page into lp/assets/downloads/:
//   - conference-guide-<grade>.{pdf,docx}   the Family–Teacher Conference Kit (tools/lp/conference-kit/)
//   - the other family kits (score decoder, teacher letters, school terms, home routines, grade guides)
//     as .docx and .pdf, from the block model in tools/lp/family-kits.mjs.
// PDFs are printed by Playwright Chromium; a missing browser is an error, never a silent skip.
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildConferenceKits } from "./conference-kit/build.mjs";
import { PDF_FOOTER, renderDocx, renderHtml } from "./family-kit-render.mjs";
import { buildKits } from "./family-kits.mjs";

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));
const DATA = readJson("tools/lp/data/family-resources.json");
const TOOLKITS = readJson("tools/lp/data/family-toolkits.json");
const OUT_DIR = path.join(ROOT, "lp/assets/downloads");
fs.mkdirSync(OUT_DIR, { recursive: true });

async function main() {
  const { chromium } = require("@playwright/test");
  const browser = await chromium.launch({
    executablePath:
      process.env.PW_CHROMIUM_PATH ||
      (fs.existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined),
  });
  try {
    const conference = await buildConferenceKits({ browser, outDir: OUT_DIR });
    console.log(`conference kit: ${conference.length} grade bands (pdf + docx)`);

    const kits = buildKits(DATA, TOOLKITS);
    const page = await browser.newPage();
    for (const k of kits) {
      fs.writeFileSync(path.join(OUT_DIR, `${k.id}.docx`), await renderDocx(k));
      await page.setContent(renderHtml(k), { waitUntil: "load" });
      await page.pdf({
        path: path.join(OUT_DIR, `${k.id}.pdf`),
        format: "Letter",
        printBackground: true,
        preferCSSPageSize: true,
        displayHeaderFooter: true,
        headerTemplate: "<span></span>",
        footerTemplate: PDF_FOOTER,
        tagged: true,
      });
    }
    console.log(`family kits: ${kits.length} (pdf + docx)`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

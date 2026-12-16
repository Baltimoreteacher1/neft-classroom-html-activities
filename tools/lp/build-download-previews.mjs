#!/usr/bin/env node
// Renders page 1 of every shipped family download (lp/assets/downloads/*.pdf) to a WebP thumbnail and writes
// lp/assets/downloads/previews/manifest.json (page count, size, formats) for /strategies/downloads/.
// The thumbnails are the real first pages of the real files, so run this after generate-family-downloads.mjs.
// Needs poppler (pdftoppm, pdfinfo) and sharp.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const DIR = path.join(ROOT, "lp/assets/downloads");
const OUT = path.join(DIR, "previews");
fs.mkdirSync(OUT, { recursive: true });

const BANDS = ["k-1", "2-3", "4-5", "6-8"];
/** Display order and group of each file. Titles are in tools/lp/data/i18n/ss-bun.json (ss.bun.file.<kind>). */
const KINDS = [
  ["conference-guide", "conference", true],
  ["grade-guide", "grade", true],
  ["home-routine", "home", true],
  ["score-decoder", "decoder", false],
  ["teacher-letters", "letters", false],
  ["school-terms-rights", "terms", false],
];

const files = [];
for (const [stem, kind, banded] of KINDS) {
  for (const band of banded ? BANDS : [null]) {
    const id = band ? `${stem}-${band}` : stem;
    const pdf = path.join(DIR, `${id}.pdf`);
    const docx = path.join(DIR, `${id}.docx`);
    if (!fs.existsSync(pdf) || !fs.existsSync(docx)) throw new Error(`missing ${id}`);
    const info = execFileSync("pdfinfo", [pdf], { encoding: "utf8" });
    const pages = Number(/^Pages:\s+(\d+)/m.exec(info)?.[1]);
    const png = execFileSync("pdftoppm", [
      "-f",
      "1",
      "-l",
      "1",
      "-r",
      "110",
      "-png",
      "-singlefile",
      pdf,
    ]);
    await sharp(png)
      .resize({ width: 360 })
      .webp({ quality: 82 })
      .toFile(path.join(OUT, `${id}.webp`));
    files.push({
      id,
      kind,
      band,
      pages,
      pdfKB: Math.round(fs.statSync(pdf).size / 1024),
      docxKB: Math.round(fs.statSync(docx).size / 1024),
    });
  }
}
fs.writeFileSync(path.join(OUT, "manifest.json"), `${JSON.stringify({ files }, null, 2)}\n`);
console.log(`download previews: ${files.length} thumbnails + manifest`);

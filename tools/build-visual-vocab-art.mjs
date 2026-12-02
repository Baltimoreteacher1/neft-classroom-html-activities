#!/usr/bin/env node
// Writes the Visual Vocabulary pictures from their scenes (tools/lp-art/lib/visual-vocab.mjs) and the word list
// (access-practice-lab/src/visual-vocab/words.js):
//   access-practice-lab/pictures/visual-vocab/<word id>.svg   the picture on the page and in the print view
//   access-practice-lab/pictures/visual-vocab/<word id>.png   the same picture as a raster, for Word and PowerPoint files
//   node tools/build-visual-vocab-art.mjs            write all
//   node tools/build-visual-vocab-art.mjs --check    fail when a file is missing or differs from its scene
// The PNG is rendered from the SVG by resvg (a dev dependency), so the two can never show different pictures.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";
import { resetIds, svg } from "../access-practice-lab/src/art/kit.js";
import { WORDS } from "../access-practice-lab/src/visual-vocab/words.js";
import { SCENES, SIZE } from "./lp-art/lib/visual-vocab.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const OUT = join(here, "../access-practice-lab/pictures/visual-vocab");
const check = process.argv.includes("--check");
const PNG_WIDTH = 720; // 3x the viewBox: sharp when a teacher prints it or projects a slide

export function renderWord(id) {
  const draw = SCENES[id];
  if (!draw) throw new Error(`visual-vocab art: no scene for word "${id}"`);
  const word = WORDS.find((w) => w.id === id);
  resetIds();
  const markup = svg({ w: SIZE.w, h: SIZE.h, title: word.alt, body: draw(), grain: false });
  const png = new Resvg(markup, {
    fitTo: { mode: "width", value: PNG_WIDTH },
    background: "#ffffff",
  })
    .render()
    .asPng();
  return { markup, png: new Uint8Array(png) };
}

const missing = WORDS.filter((w) => !SCENES[w.id]).map((w) => w.id);
const extra = Object.keys(SCENES).filter((id) => !WORDS.some((w) => w.id === id));
if (missing.length || extra.length) {
  console.error(
    `visual-vocab art: scene/word mismatch. Missing scenes: ${missing.join(", ") || "none"}. Scenes with no word: ${extra.join(", ") || "none"}.`,
  );
  process.exit(1);
}

if (!check) mkdirSync(OUT, { recursive: true });
let stale = 0;
for (const w of WORDS) {
  const { markup, png } = renderWord(w.id);
  const files = [
    [join(OUT, `${w.id}.svg`), markup],
    [join(OUT, `${w.id}.png`), png],
  ];
  for (const [file, body] of files) {
    if (check) {
      const same = existsSync(file) && Buffer.compare(readFileSync(file), Buffer.from(body)) === 0;
      if (!same) {
        console.error(
          `stale: ${file.slice(join(here, "..").length + 1)} (run node tools/build-visual-vocab-art.mjs)`,
        );
        stale++;
      }
    } else writeFileSync(file, body);
  }
}
if (check) {
  if (stale) process.exit(1);
  console.log(`visual-vocab art: ${WORDS.length} pictures current`);
} else console.log(`visual-vocab art: wrote ${WORDS.length} pictures (svg + png)`);

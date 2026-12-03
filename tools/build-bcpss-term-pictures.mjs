#!/usr/bin/env node
// Builds shared/bcpss/term-pictures.json (one emoji picture + alt text per term in the shared BCPSS term bank) from the authored
// mapping tools/data/bcpss-term-pictures.src.json. Source entries are [emoji, alt] or [emoji, alt, 1]; the trailing 1 marks a neutral/generic
// pick where no emoji depicts the word honestly. The validator rejects any term without a picture and any picture without a term.
//   node tools/build-bcpss-term-pictures.mjs          # validate and write the JSON
//   node tools/build-bcpss-term-pictures.mjs --check  # validate and fail if the JSON on disk is stale
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TERMS } from "../db/seeds/bcpss/v2/terms.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
export const SRC_PATH = path.join(root, "tools/data/bcpss-term-pictures.src.json");
export const OUT_PATH = path.join(root, "shared/bcpss/term-pictures.json");
const MAX_ALT = 80;
const PICTOGRAPH = /\p{Extended_Pictographic}|[0-9#*]️?⃣/u;

/** Returns { pictures, generic, problems } for the given source map and term list. */
export function buildTermPictures(src, terms = TERMS) {
  const problems = [];
  const ids = new Set(terms.map((t) => t.id));
  const pictures = {};
  const generic = [];
  for (const id of ids) if (!Object.hasOwn(src, id)) problems.push(`${id}: no picture`);
  for (const id of Object.keys(src).sort()) {
    if (!ids.has(id)) {
      problems.push(`${id}: not a term in the bank`);
      continue;
    }
    const [emoji, alt, flag] = Array.isArray(src[id]) ? src[id] : [];
    if (typeof emoji !== "string" || !PICTOGRAPH.test(emoji))
      problems.push(`${id}: emoji missing or not an emoji`);
    else if (/[\x00-\x7F]/.test(emoji.replace(/[0-9#*]️?⃣/gu, "")))
      problems.push(`${id}: emoji contains plain ASCII`);
    if (typeof alt !== "string" || !alt.trim()) problems.push(`${id}: alt missing`);
    else if (alt.length > MAX_ALT)
      problems.push(`${id}: alt is ${alt.length} chars (max ${MAX_ALT})`);
    if (flag !== undefined && flag !== 1)
      problems.push(`${id}: third element must be 1 (generic marker)`);
    if (flag === 1) generic.push(id);
    pictures[id] = { emoji, alt };
  }
  return { pictures, generic, problems };
}

function main() {
  const src = JSON.parse(readFileSync(SRC_PATH, "utf8"));
  const { pictures, generic, problems } = buildTermPictures(src);
  if (problems.length) {
    console.error(`${problems.length} problems:\n${problems.slice(0, 40).join("\n")}`);
    process.exit(1);
  }
  const json = `${JSON.stringify(pictures, null, 1)}\n`;
  if (process.argv.includes("--check")) {
    let onDisk = "";
    try {
      onDisk = readFileSync(OUT_PATH, "utf8");
    } catch {}
    if (onDisk !== json) {
      console.error("shared/bcpss/term-pictures.json is stale; run: npm run build:term-pictures");
      process.exit(1);
    }
  } else writeFileSync(OUT_PATH, json);
  console.log(
    `${Object.keys(pictures).length}/${TERMS.length} term pictures; ${generic.length} generic: ${generic.join(", ")}`,
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();

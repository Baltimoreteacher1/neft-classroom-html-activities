#!/usr/bin/env node
// Builds access-practice-lab/content/term-pictures.json: one emoji picture + alt text for every vocabulary word the Practice Lab
// can show in a word popup (activity `vocabulary` rows and glossary `terms` in content/**/*.json), keyed by term slug.
// Sources, weakest first: shared/bcpss/term-pictures.json, the TWR glossaries, the Math Literacy picture map, then the
// authored supplement tools/data/lab-term-pictures.src.json ({ slug: { emoji, alt } }). The build fails on any word with no picture.
//   node tools/build-lab-term-pictures.mjs          # validate and write
//   node tools/build-lab-term-pictures.mjs --check  # fail if the file on disk is stale
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MLS_WORD_PICTURES } from "../access-practice-lab/src/mls/word-pictures.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const lab = path.join(root, "access-practice-lab");
export const OUT_PATH = path.join(lab, "content/term-pictures.json");
const SRC_PATH = path.join(root, "tools/data/lab-term-pictures.src.json");
const PICTOGRAPH = /\p{Extended_Pictographic}|[0-9#*]️?⃣/u;
const MAX_ALT = 90;

/** Same slug rule as the popup lookup in access-practice-lab/src/glossary.js. */
export const slugOf = (t) =>
  String(t)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const readJson = (p) => JSON.parse(readFileSync(p, "utf8"));

function* jsonFiles(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* jsonFiles(p);
    else if (e.name.endsWith(".json") && p !== OUT_PATH) yield p;
  }
}

/** Every word the lab can pop up, and the glossary pictures that already ship with the TWR glossaries. */
export function collect() {
  const words = new Map();
  const twr = {};
  const walk = (o) => {
    if (Array.isArray(o)) return o.forEach(walk);
    if (!o || typeof o !== "object") return;
    for (const [k, v] of Object.entries(o)) {
      if (k === "vocabulary" && Array.isArray(v))
        for (const r of v)
          if (Array.isArray(r) && typeof r[0] === "string") words.set(slugOf(r[0]), r[0]);
      if (k === "glossary" && Array.isArray(v))
        for (const g of v) {
          const w = g?.word || g?.term;
          if (typeof w === "string") words.set(slugOf(w), w);
        }
      walk(v);
    }
  };
  for (const p of jsonFiles(path.join(lab, "content"))) {
    let j;
    try {
      j = readJson(p);
    } catch {
      continue;
    }
    if (Array.isArray(j?.terms))
      for (const t of j.terms) {
        if (!t?.term) continue;
        words.set(slugOf(t.term), t.term);
        if (t.emoji && t.alt) twr[slugOf(t.term)] = { emoji: t.emoji, alt: t.alt };
      }
    walk(j);
  }
  words.delete("");
  return { words, twr };
}

export function build() {
  const { words, twr } = collect();
  let authored = {};
  try {
    authored = readJson(SRC_PATH);
  } catch {}
  const shared = readJson(path.join(root, "shared/bcpss/term-pictures.json"));
  const mls = Object.fromEntries(
    Object.entries(MLS_WORD_PICTURES).map(([k, [emoji, alt]]) => [k, { emoji, alt }]),
  );
  const merged = { ...shared, ...twr, ...mls, ...authored };
  const problems = [];
  const out = {};
  for (const slug of [...words.keys()].sort()) {
    const p = merged[slug];
    if (!p) problems.push(`${slug}: no picture`);
    else if (!p.emoji || !PICTOGRAPH.test(p.emoji)) problems.push(`${slug}: not an emoji`);
    else if (!p.alt || p.alt.length > MAX_ALT)
      problems.push(`${slug}: alt missing or over ${MAX_ALT} chars`);
    else out[slug] = { emoji: p.emoji, alt: p.alt };
  }
  return { out, problems };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { out, problems } = build();
  if (problems.length) {
    console.error(`${problems.length} problem(s):\n${problems.slice(0, 40).join("\n")}`);
    process.exit(1);
  }
  const text = `${JSON.stringify(out)}\n`;
  if (process.argv.includes("--check")) {
    let disk = "";
    try {
      disk = readFileSync(OUT_PATH, "utf8");
    } catch {}
    if (disk !== text) {
      console.error(
        "content/term-pictures.json is stale: run node tools/build-lab-term-pictures.mjs",
      );
      process.exit(1);
    }
  } else writeFileSync(OUT_PATH, text);
  console.log(`${Object.keys(out).length} words with pictures`);
}

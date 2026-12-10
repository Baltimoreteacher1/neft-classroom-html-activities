#!/usr/bin/env node
// Build the TWR tap-a-word glossaries: access-practice-lab/content/twr/<band>/glossary.json, one per band, holding
// an entry for every meaningful word the band's sets use (learn, practice, write). The player wraps those words in
// the shared word popup (shared/bcpss/word-popup.js): picture, simple meaning, Listen, Spanish.
//
// Sources, first one wins:
//   1. tools/data/twr-glossary-core.json    TWR writing words (connectors, transitions, sentence and paragraph terms)
//   2. tools/data/twr-glossary-words.json   words authored for TWR (surface form -> entry, or {skip:true} for
//                                           function words such as "the" and "is", which stay plain on purpose)
//   3. shared/bcpss/term-defs.json + term-pictures.json   the curriculum term bank (definition per band + emoji)
//   4. access-practice-lab/content/glossary.json          the lab's kid-friendly glossary (definition + Spanish),
//      pictured by tools/data/twr-glossary-pictures.json
// A matching /assets/vocab-images/<slug>.svg becomes the popup picture; otherwise the entry's emoji is the picture.
//
// Usage: node tools/build-twr-glossary.mjs [--check]   --check fails when a word has no entry or a file is stale.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const TWR = join(ROOT, "access-practice-lab/content/twr");
const BANDS = ["K", "1", "2-3", "3-5", "6-8"];
const READING = { K: "K-2", 1: "K-2", "2-3": "K-2", "3-5": "3-5", "6-8": "6-8" };
const read = (p) => JSON.parse(readFileSync(join(ROOT, p), "utf8"));
const slug = (t) =>
  String(t)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const cap = (s) => String(s || "").trim();

const core = read("tools/data/twr-glossary-core.json").terms;
const authored = read("tools/data/twr-glossary-words.json");
// Pictures (emoji + alt) for words whose meaning comes from the lab glossary, which has no pictures of its own.
const extraPics = read("tools/data/twr-glossary-pictures.json");
const bank = read("shared/bcpss/term-defs.json");
const pics = read("shared/bcpss/term-pictures.json");
const lab = read("access-practice-lab/content/glossary.json").terms;
const images = new Set(
  readdirSync(join(ROOT, "assets/vocab-images")).map((f) => f.replace(/\.svg$/, "")),
);

/** Simple base forms a surface word may come from (cities -> city, carried -> carry, making -> make). */
export function baseForms(w) {
  const out = new Set([w]);
  const add = (x) => x && x.length > 1 && out.add(x);
  if (w.endsWith("ies")) add(`${w.slice(0, -3)}y`);
  if (w.endsWith("es")) add(w.slice(0, -2));
  if (w.endsWith("s") && !w.endsWith("ss")) add(w.slice(0, -1));
  if (w.endsWith("ied")) add(`${w.slice(0, -3)}y`);
  if (w.endsWith("ed")) {
    add(w.slice(0, -2));
    add(w.slice(0, -1));
    if (/(.)\1ed$/.test(w)) add(w.slice(0, -3));
  }
  if (w.endsWith("ing")) {
    add(w.slice(0, -3));
    add(`${w.slice(0, -3)}e`);
    if (/(.)\1ing$/.test(w)) add(w.slice(0, -4));
  }
  if (w.endsWith("ly")) add(w.slice(0, -2));
  if (w.endsWith("er")) add(w.slice(0, -2));
  if (w.endsWith("est")) add(w.slice(0, -3));
  if (w.endsWith("'s")) add(w.slice(0, -2));
  return [...out];
}

const defOf = (e, band) => e.def || e.defs?.[READING[band]] || Object.values(e.defs || {})[0] || "";

/** The entry for one lowercase word or phrase, or null; `{ skip: true }` for words that stay plain. */
function lookup(word, band) {
  const coreHit = core.find((c) => c.term.toLowerCase() === word);
  if (coreHit) return { ...coreHit, def: defOf(coreHit, band), source: "core" };
  const own = authored[word];
  if (own?.skip) return { skip: true };
  if (own?.def) return { ...own, source: "authored" };
  for (const f of baseForms(word)) {
    const b = bank[slug(f)];
    const def = b && (b.defs?.[READING[band]] || Object.values(b.defs || {})[0]);
    if (def) {
      const p = pics[slug(f)] || {};
      return { term: b.term, def, emoji: p.emoji || "", alt: p.alt || "", source: "bank" };
    }
  }
  for (const f of baseForms(word)) {
    const g = lab.find((t) => t.term.toLowerCase() === f);
    if (g?.def) {
      const p = pics[slug(f)] || {};
      return {
        term: g.term,
        def: g.def,
        es: g.es || "",
        emoji: p.emoji || "",
        alt: p.alt || "",
        source: "lab",
      };
    }
  }
  return null;
}

const SKIP_KEYS =
  /Es$|^es$|^id$|^answer$|^area$|^familyTalk$|^teacherTip$|^re$|^any$|^label$|^kind$|^icon$|^say$/;
function strings(o, out = []) {
  if (typeof o === "string") out.push(o);
  else if (Array.isArray(o)) for (const x of o) strings(x, out);
  else if (o && typeof o === "object")
    for (const [k, v] of Object.entries(o)) if (!SKIP_KEYS.test(k)) strings(v, out);
  return out;
}

/** Every text a learner reads in one band's sets, as one lowercase string per set. */
export function bandTexts(band) {
  const out = [];
  for (const f of readdirSync(join(TWR, band)).sort()) {
    if (!f.endsWith(".json") || f === "glossary.json") continue;
    const data = JSON.parse(readFileSync(join(TWR, band, f), "utf8"));
    for (const s of data.sets || [])
      out.push(
        strings({ learn: s.learn, items: s.items, write: s.write }).join("\n").replace(/’/g, "'"),
      );
  }
  return out;
}

const WORD = /[A-Za-z][A-Za-z'-]*[A-Za-z]|[A-Za-z]/g;

export function buildBand(band) {
  const texts = bandTexts(band);
  const all = texts.join("\n");
  const low = all.toLowerCase();
  const terms = new Map();
  const missing = new Set();
  const put = (surface, e) => {
    const key = surface.toLowerCase();
    if (terms.has(key)) return;
    const display = e.term && e.term.toLowerCase() === key ? e.term : surface.toLowerCase();
    const pic = extraPics[(e.term || surface).toLowerCase()] || extraPics[key] || {};
    const img = images.has(slug(e.term || surface))
      ? `/assets/vocab-images/${slug(e.term || surface)}.svg`
      : "";
    terms.set(key, {
      term: display,
      ...(e.term && e.term.toLowerCase() !== key ? { base: e.term } : {}),
      def: cap(e.def),
      emoji: e.emoji || pic.emoji || "",
      alt: e.emoji ? e.alt || "" : pic.alt || e.alt || "",
      ...(img ? { image: img } : {}),
      ...(e.es ? { es: e.es } : {}),
    });
  };
  // Phrases first (topic sentence, for example), then every single word.
  for (const c of core.filter((x) => x.term.includes(" ")))
    if (new RegExp(`\\b${c.term.replace(/[-\s]+/g, "[\\s-]+")}\\b`, "i").test(low))
      put(c.term, { ...c, def: defOf(c, band) });
  for (const m of all.matchAll(WORD)) {
    const w = m[0].toLowerCase();
    if (terms.has(w)) continue;
    const e = lookup(w, band);
    if (!e) missing.add(w);
    else if (!e.skip) put(m[0], e);
  }
  const list = [...terms.values()].sort((a, b) => a.term.localeCompare(b.term));
  return { band, terms: list, missing: [...missing].sort() };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const check = process.argv.includes("--check");
  let bad = 0;
  for (const band of BANDS) {
    const { terms, missing } = buildBand(band);
    const file = join(TWR, band, "glossary.json");
    const body = `${JSON.stringify({ band, generator: "tools/build-twr-glossary.mjs", terms })}\n`;
    if (missing.length) {
      bad += 1;
      console.error(
        `twr-glossary ${band}: ${missing.length} word(s) with no entry: ${missing.slice(0, 40).join(", ")}`,
      );
    }
    if (check) {
      if (!existsSync(file) || readFileSync(file, "utf8") !== body) {
        bad += 1;
        console.error(
          `twr-glossary ${band}: ${file} is stale; run node tools/build-twr-glossary.mjs`,
        );
      }
    } else writeFileSync(file, body);
    const noPic = terms.filter((t) => !t.emoji && !t.image).length;
    console.log(
      `twr-glossary ${band}: ${terms.length} words${noPic ? `, ${noPic} without a picture` : ""}`,
    );
  }
  if (bad) process.exit(1);
  console.log(`PASS twr-glossary${check ? " --check" : ""}`);
}

#!/usr/bin/env node
/**
 * extract-tts-manifest.mjs: every piece of curriculum text this site reads aloud, keyed for
 * pre-rendered audio.
 *
 * WHY: read-aloud used the device's own voice, which differs on every Chromebook, iPad and
 * phone and is missing on some. Clips rendered once (Amazon Polly) replace it. This tool
 * decides WHAT gets rendered, so it must find the exact strings the speech code will pass,
 * and must say plainly which call sites it could not resolve.
 *
 * Sources (each record names its source file:line):
 *   attr     data-speak / data-say / data-say-es attributes in tracked HTML and JS. Generator
 *            templates (`${...}`) are skipped here; their generated pages carry the resolved text.
 *   literal  speak("...") style calls with a literal argument.
 *   content  fields of content JSON named in tools/tts/tts-sources.json (what the speech code
 *            actually reads; mapped call site by call site).
 *   html     blocks of a generated page that a "read this page" / tap-to-hear control speaks (the
 *            thelanguagepage.com layer reads the text of main's headings, paragraphs and list items).
 *   unresolved  speak calls whose text is built at runtime (DOM reads, variables) -> listed
 *            with file:line in the manifest's `unresolved`, never guessed.
 *
 * Paths matching the privacy exclusion (roster|student-work|grades|submissions|private|backup|
 * export) are never read: only authored curriculum text may reach AWS.
 *
 *   node tools/tts/extract-tts-manifest.mjs            write tools/tts/tts-manifest.json
 *   node tools/tts/extract-tts-manifest.mjs --check    exit 1 if the committed manifest is stale
 *   node tools/tts/extract-tts-manifest.mjs --summary  print totals only
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";
import {
  dialogueKey,
  dialogueTurns,
  normalizeTtsText,
  splitForSynthesis,
  ttsKey,
  voiceFor,
  voiceNamed,
  wantsMarks,
} from "../../assets/tts/tts-key.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
export const MANIFEST_PATH = join(ROOT, "tools/tts/tts-manifest.json");
export const SOURCES_PATH = join(ROOT, "tools/tts/tts-sources.json");

/** Never read: student data could live here, and nothing from it may be sent to AWS. */
/**
 * "grades" excludes gradebooks and canvas-grades, but not the grade-band folders of the Language Page
 * (lp/practice/grades-2-3/...), which are authored practice content: those are "grades-" + a band.
 */
export const PRIVACY_EXCLUDE =
  /roster|student-work|(?<![a-z])grades(?!-[\dk])|submissions|private|backup|export/i;
/** Not shipped source: tests, build output, vendored code, the studio's own build (it has its own extractor). */
const SKIP =
  /(^|\/)(node_modules|dist|\.git|vendor|__tests__|fixtures|_next)\/|^tests?\/|\.test\.m?js$|\.spec\.|^(docs|reports|tools)\/|-e2e\.m?js$/;
/**
 * Out of scope: Joel's personal family projects are not thelanguagepage.com or the curriculum.
 * Listed by name so the boundary is a decision on record, not an accident of a glob.
 */
export const SCOPE_EXCLUDE = /^(personal|noam-bar-mitzvah|shai-school|focus-school|futures)\//;
const SCAN_EXT = /\.(html?|m?js|jsx|tsx?)$/i;

// Speech rate for size estimates: ~15 characters per second; ~48 kbps MP3 is ~6 KB per second.
export const CHARS_PER_SECOND = 15;
export const MP3_BYTES_PER_SECOND = 6000;

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'" };
export function decodeEntities(s) {
  return String(s).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (m, e) => {
    if (e[0] === "#") {
      const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

/**
 * Lesson slide decks strip these symbols before speaking (scripts/generate-slides.mjs,
 * speakText). The clip must be keyed on the text the utterance actually receives.
 */
const SLIDE_STRIP = /[✍️🎯🗣️👂✓✗⚠➡️•]/g;
export function slideSpokenText(text) {
  return String(text).replace(SLIDE_STRIP, " ").trim();
}

const lineOf = (src, index) => src.slice(0, index).split("\n").length;
const isTemplate = (s) => /\$\{|\{\{|<%/.test(s);

/** data-speak / data-say / data-say-es, with the tag's own data-lang / data-say-lang. */
export function extractAttrs(src, file) {
  const out = [];
  const tagRe = /<[a-z][^<>]*?\sdata-(speak|say|say-es)\s*=\s*("([^"]*)"|'([^']*)')[^<>]*>/gi;
  for (let m = tagRe.exec(src); m; m = tagRe.exec(src)) {
    const raw = m[3] ?? m[4] ?? "";
    if (!raw.trim() || isTemplate(raw)) continue;
    const tag = m[0];
    const langAttr = /\sdata-(?:say-)?lang\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1];
    const lang =
      m[1] === "say-es" ? "es-US" : langAttr && !isTemplate(langAttr) ? langAttr : "en-US";
    let text = decodeEntities(raw);
    if (m[1] === "speak" && /(^|\/)slides\.html$/.test(file)) text = slideSpokenText(text);
    out.push({ text, lang, source: `${file}:${lineOf(src, m.index)}`, kind: "attr" });
  }
  return out;
}

const SPEAK_CALL =
  /\b(speak|speakText|speakWord|speakAloud|sayAloud|readAloud|speech\.speak|tts\.speak)\s*\(/g;

/**
 * Why a non-literal call is not a gap, or null when it truly is one:
 *   helper     the speech helper's own speechSynthesis.speak(utterance): it speaks text it was given.
 *   dispatch   reads a data-speak / data-say attribute, whose text the attr source already collected.
 *   comment    the match is inside a comment.
 * Everything else is "runtime": text built while the page runs, which only a source mapping
 * (tts-sources.json) can resolve.
 */
export function classifyUnresolved(after, before) {
  if (/^\s*(\/\/|\*|\/\*)/.test(before) || /\/\/[^"'`]*$/.test(before)) return null;
  if (
    /^\s*(u|ut|utt|utter|utterance|msg|speech|ssu)\s*\)/i.test(after) ||
    /^\s*new\s+SpeechSynthesisUtterance/.test(after)
  )
    return null;
  if (/getAttribute\(\s*["']data-(speak|say)["']|dataset\.(speak|say)\b/.test(after.split("\n")[0]))
    return null;
  return "runtime";
}

/** speak("literal") calls, and every other speak call as unresolved with file:line. */
export function extractCalls(src, file) {
  const found = [];
  const unresolved = [];
  for (let m = SPEAK_CALL.exec(src); m; m = SPEAK_CALL.exec(src)) {
    const after = src.slice(m.index + m[0].length, m.index + m[0].length + 400);
    const lineStart = src.lastIndexOf("\n", m.index) + 1;
    const before = src.slice(lineStart, m.index);
    // Definitions, not calls: `function speak(`, `async speak(t) {`, `  speak(text, opts = {}) {`, `speak()`.
    if (/function\s*\*?\s*$/.test(before) || /^\s*\)/.test(after)) continue;
    if (/^\s*(async\s+|static\s+)*$/.test(before) && /^[^()]*\)\s*\{/.test(after)) continue;
    const lit = /^\s*(["'`])((?:\\.|(?!\1)[^\\])*)\1\s*[,)]/.exec(after);
    const source = `${file}:${lineOf(src, m.index)}`;
    if (lit && !(lit[1] === "`" && lit[2].includes("${"))) {
      const text = lit[2].replace(/\\(["'`\\])/g, "$1").replace(/\\n/g, " ");
      const lang = /lang\s*:\s*["'](es[^"']*)["']/.exec(after)?.[1] || "en-US";
      if (normalizeTtsText(text)) found.push({ text, lang, source, kind: "literal" });
    } else {
      const call = `${m[1]}(${after.split("\n")[0].slice(0, 80)}`;
      const kind = classifyUnresolved(after, before);
      if (kind) unresolved.push({ source, kind, call });
    }
  }
  return { found, unresolved };
}

/**
 * Walk a JSON value along a path like "pages[].en", "items[].turns" or "sources.*.turns".
 * "x[]" fans out over an array (or object values); "*" fans out over object values.
 */
export function walkPath(value, path) {
  const parts = path.split(".").filter(Boolean);
  let cur = [value];
  for (const part of parts) {
    const each = part.endsWith("[]");
    const key = each ? part.slice(0, -2) : part;
    const next = [];
    for (const v of cur) {
      const got =
        key === ""
          ? v
          : key === "*"
            ? v && typeof v === "object"
              ? Object.values(v)
              : null
            : v?.[key];
      if (got == null) continue;
      if (key === "*" && !each) next.push(...got);
      else if (each) {
        if (Array.isArray(got)) next.push(...got);
        else if (typeof got === "object") next.push(...Object.values(got));
      } else next.push(got);
    }
    cur = next;
  }
  return cur;
}

/** Strings at a path (see walkPath). */
export const pluck = (value, path) => walkPath(value, path).filter((v) => typeof v === "string");

function globToRe(glob) {
  const esc = glob
    .replace(/[.+^$()|[\]\\]/g, "\\$&")
    .replace(/\{([^}]+)\}/g, (_, alts) => `(?:${alts.split(",").join("|")})`)
    .replace(/\*\*\/?/g, "\u0000")
    .replace(/\*/g, "[^/]*")
    .replace(/\u0000/g, "(?:.*/)?");
  return new RegExp(`^${esc}$`);
}

/**
 * Text transforms a content source declares, mirroring what its speech code does before speaking:
 *   sentences  one segment per sentence      both   the whole string AND each sentence
 *   blank      "___" is read as "blank"      beforeColon  only the text before the first ":"
 *   join       an array field joined with " " into one segment (paragraph lists read as one)
 */
const SENTENCE = /(?<=[.!?])\s+/;
export function applyTransforms(value, transforms = []) {
  let segs = Array.isArray(value)
    ? transforms.includes("join")
      ? [value.join(" ")]
      : value
    : [value];
  segs = segs.filter((v) => typeof v === "string");
  if (transforms.includes("blank")) segs = segs.map((t) => t.replace(/_{2,}/g, "blank"));
  if (transforms.includes("beforeColon")) segs = segs.map((t) => t.split(":")[0]);
  if (transforms.includes("sentences")) segs = segs.flatMap((t) => t.split(SENTENCE));
  else if (transforms.includes("both")) segs = segs.flatMap((t) => [t, ...t.split(SENTENCE)]);
  return segs;
}

/**
 * Text blocks of a generated HTML page, as the page's own read-aloud collects them
 * (lp/assets/site.js readableBlocks): `select` minus anything inside `skip` or a [hidden] ancestor.
 * The language is the nearest lang attribute, so a Spanish block on an English page keeps its voice.
 */
export function extractHtmlBlocks(html, spec) {
  const doc = new JSDOM(html).window.document;
  const out = [];
  const root = doc.querySelector(spec.root || "main");
  if (!root) return out;
  for (const el of root.querySelectorAll(spec.select)) {
    if (el.closest(spec.skip || "[hidden]") || el.closest("[hidden]")) continue;
    const text = el.textContent.replace(/\s+/g, " ").trim();
    if (!text) continue;
    const lang = el.closest("[lang]")?.getAttribute("lang") || spec.lang || "en-US";
    out.push({ text, lang });
  }
  return out;
}

/** Content fields named in tts-sources.json: [{ glob, fields: [path], lang, transforms?: [], note }]. */
export function extractContent(files, sources, read) {
  const out = [];
  for (const spec of sources) {
    const re = globToRe(spec.glob);
    const matched = files.filter((f) => re.test(f));
    if (!matched.length)
      throw new Error(`tts-sources.json: "${spec.glob}" matches no tracked file`);
    if (spec.kind === "dialogue") continue; // extractDialogues
    if (spec.kind === "text") {
      // Fixed strings a surface speaks that live in code, not in content (a voice picker's sample line).
      for (const text of spec.texts)
        out.push({
          text,
          lang: spec.lang || "en-US",
          source: matched[0],
          kind: "content",
          tier: spec.tier || "core",
        });
      continue;
    }
    if (spec.kind === "html") {
      for (const file of matched)
        for (const b of extractHtmlBlocks(read(file), spec))
          out.push({
            ...b,
            source: `${file}#html`,
            kind: "content",
            tier: spec.tier || "core",
          });
      continue;
    }
    for (const file of matched) {
      let doc;
      try {
        doc = JSON.parse(read(file));
      } catch {
        continue;
      }
      for (const field of spec.fields) {
        const join = (spec.transforms || []).includes("join");
        const values = join ? pluckRaw(doc, field) : pluck(doc, field);
        for (const v of values)
          for (const text of applyTransforms(v, spec.transforms))
            if (normalizeTtsText(text))
              out.push({
                text,
                lang: spec.lang || "en-US",
                source: `${file}#${field}`,
                kind: "content",
                tier: spec.tier || "core",
              });
      }
    }
  }
  return out;
}

/**
 * Multi-speaker scripts (kind "dialogue" in tts-sources.json), read by speakDialogue with one voice per
 * speaker. Each turn is its own keyed clip (its voice is part of the key); a timing map per dialogue ties
 * the turns together. Returns the clip records and the dialogues.
 */
export function extractDialogues(files, sources, read) {
  const records = [];
  const dialogues = [];
  for (const spec of sources.filter((x) => x.kind === "dialogue")) {
    const re = globToRe(spec.glob);
    const matched = files.filter((f) => re.test(f));
    if (!matched.length)
      throw new Error(`tts-sources.json: "${spec.glob}" matches no tracked file`);
    const lang = spec.lang || "en-US";
    for (const file of matched) {
      let doc;
      try {
        doc = JSON.parse(read(file));
      } catch {
        continue;
      }
      for (const turns of walkPath(doc, spec.turns)) {
        if (!Array.isArray(turns)) continue;
        const lines = turns
          .filter((t) => typeof t?.text === "string")
          .map((t) => `${t.speaker || "Narrator"}: ${t.text}`);
        const parsed = dialogueTurns(lines, lang);
        if (new Set(parsed.map((t) => t.speaker)).size < 2) continue;
        const source = `${file}#${spec.turns}`;
        dialogues.push({ lines, lang, source });
        for (const t of parsed)
          records.push({
            text: t.text,
            lang,
            voice: t.voice,
            source,
            kind: "dialogue",
            tier: "core",
          });
      }
    }
  }
  return { records, dialogues };
}

/** Like pluck, but keeps array leaves (for the "join" transform). */
export function pluckRaw(value, path) {
  const parts = path.split(".").filter(Boolean);
  let cur = [value];
  parts.forEach((part, i) => {
    const each = part.endsWith("[]") && i < parts.length - 1;
    const key = part.endsWith("[]") ? part.slice(0, -2) : part;
    const next = [];
    for (const v of cur) {
      const got = v?.[key];
      if (got == null) continue;
      if (each) next.push(...(Array.isArray(got) ? got : Object.values(got)));
      else next.push(got);
    }
    cur = next;
  });
  return cur;
}

/** Group records by clip key; long text becomes ordered parts (each its own clip). */
export async function buildManifest(records) {
  const clips = new Map();
  for (const r of records) {
    const text = normalizeTtsText(r.text);
    if (!text || !/[\p{L}\p{N}]/u.test(text)) continue;
    const parts = splitForSynthesis(text);
    for (const part of parts) {
      const key = await ttsKey(part, r.lang, r.voice);
      const v = voiceNamed(r.lang, r.voice);
      const c = clips.get(key) ?? {
        key,
        text: part,
        lang: v.lang,
        voice: v.voice,
        engine: v.engine,
        tier: "optional",
        marks: wantsMarks(part),
        sources: [],
      };
      if ((r.tier || "core") === "core") c.tier = "core";
      if (!c.sources.includes(r.source)) c.sources.push(r.source);
      clips.set(key, c);
    }
  }
  const list = [...clips.values()].sort((a, b) => (a.key < b.key ? -1 : 1));
  for (const c of list) c.sources.sort();
  return list;
}

export function totals(clips) {
  const by = {};
  let chars = 0;
  for (const c of clips) {
    const k = `${c.lang}|${c.engine}|${c.tier}`;
    by[k] ??= { clips: 0, characters: 0 };
    by[k].clips += 1;
    by[k].characters += c.text.length;
    chars += c.text.length;
  }
  const seconds = chars / CHARS_PER_SECOND;
  return {
    uniqueClips: clips.length,
    characters: chars,
    byLangEngine: by,
    estimatedSeconds: Math.round(seconds),
    estimatedMp3Bytes: Math.round(seconds * MP3_BYTES_PER_SECOND),
  };
}

function trackedFiles() {
  return execFileSync("git", ["ls-files", "-z"], { cwd: ROOT, maxBuffer: 256 * 1024 * 1024 })
    .toString()
    .split("\0")
    .filter((f) => f && !PRIVACY_EXCLUDE.test(f) && !SKIP.test(f) && !SCOPE_EXCLUDE.test(f));
}

export async function extractAll() {
  const files = trackedFiles();
  const read = (f) => readFileSync(join(ROOT, f), "utf8");
  const records = [];
  const unresolved = [];
  for (const f of files.filter((x) => SCAN_EXT.test(x))) {
    const src = read(f);
    if (!/data-say|data-speak|speak|readAloud|sayAloud/i.test(src)) continue;
    records.push(...extractAttrs(src, f));
    if (/\.(m?js|jsx|tsx?)$/.test(f) || /<script/i.test(src)) {
      const { found, unresolved: u } = extractCalls(src, f);
      records.push(...found);
      unresolved.push(...u);
    }
  }
  const sources = existsSync(SOURCES_PATH)
    ? (JSON.parse(readFileSync(SOURCES_PATH, "utf8")).sources ?? [])
    : [];
  records.push(...extractContent(files, sources, read));
  const spoken = extractDialogues(files, sources, read);
  records.push(...spoken.records);
  const clips = await buildManifest(records);
  const dialogues = spoken.dialogues
    .map((d) => ({
      key: dialogueKey(d.lines, d.lang),
      lang: voiceFor(d.lang).lang,
      source: d.source.replace(/#.*/, ""),
      turns: dialogueTurns(d.lines, d.lang).map((t) => ({
        speaker: t.speaker,
        voice: t.voice,
        key: ttsKey(t.text, d.lang, t.voice),
      })),
    }))
    .filter((d, i, all) => all.findIndex((x) => x.key === d.key) === i)
    .sort((a, b) => (a.key < b.key ? -1 : 1));
  unresolved.sort((a, b) => (a.source < b.source ? -1 : 1));
  return { clips, dialogues, unresolved, records: records.length };
}

/**
 * The committed form: one clip per line (diff-friendly), sources reduced to files (the field
 * path and line live in the full extraction, `--full`). ~30k clips; pretty-printing doubled it.
 */
export function compactManifest(doc) {
  const head = {
    _doc: "Generated by tools/tts/extract-tts-manifest.mjs; do not edit. Rerun to refresh.",
    totals: doc.totals,
    unresolvedCount: doc.unresolved.length,
    dialogueCount: (doc.dialogues || []).length,
  };
  const fileOf = (s) => s.replace(/(#.*|:\d+)$/, "");
  // engine is omitted: voiceFor(lang) in assets/tts/tts-key.js is its one definition. A voice is written only
  // when it is a dialogue voice rather than the language's default; marks is written only when set.
  const clips = doc.clips.map(({ key, text, lang, tier, sources, voice, marks }) =>
    JSON.stringify({
      key,
      text,
      lang,
      tier,
      ...(voice && voice !== voiceFor(lang).voice ? { voice } : {}),
      ...(marks ? { marks: 1 } : {}),
      sources: [...new Set(sources.map(fileOf))],
    }),
  );
  const unresolved = doc.unresolved.map((u) => JSON.stringify(u));
  const dialogues = (doc.dialogues || []).map((d) => JSON.stringify(d));
  return `${JSON.stringify(head).slice(0, -1)},\n"clips":[\n${clips.join(",\n")}\n],\n"dialogues":[\n${dialogues.join(",\n")}\n],\n"unresolved":[\n${unresolved.join(",\n")}\n]}\n`;
}

async function main(argv) {
  const { clips, dialogues, unresolved } = await extractAll();
  const doc = {
    _doc: "Generated by tools/tts/extract-tts-manifest.mjs; do not edit.",
    totals: totals(clips),
    unresolvedCount: unresolved.length,
    clips,
    dialogues,
    unresolved,
  };
  const json = argv.includes("--full") ? `${JSON.stringify(doc, null, 1)}\n` : compactManifest(doc);
  if (argv.includes("--summary")) {
    console.log(JSON.stringify({ ...doc.totals, unresolved: unresolved.length }, null, 2));
    return;
  }
  if (argv.includes("--check")) {
    const cur = existsSync(MANIFEST_PATH) ? readFileSync(MANIFEST_PATH, "utf8") : "";
    if (cur !== json) {
      console.error("tts-manifest.json is stale: run node tools/tts/extract-tts-manifest.mjs");
      process.exit(1);
    }
    console.log(`tts-manifest.json is current (${clips.length} clips)`);
    return;
  }
  writeFileSync(MANIFEST_PATH, json);
  console.log(
    JSON.stringify(
      { ...doc.totals, unresolved: unresolved.length, wrote: "tools/tts/tts-manifest.json" },
      null,
      2,
    ),
  );
}

if (resolve(process.argv[1] || "") === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((e) => {
    console.error(e);
    process.exit(1);
  });
}

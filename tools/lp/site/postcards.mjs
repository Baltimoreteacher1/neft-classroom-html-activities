// Teach-Back Postcard: the catalog of postcard sources and the "Make a postcard for home" builder panel (workstream A).
// CONTRACT (docs/teach-back-echo-contracts.md §2): postcardCatalog(data) returns the object written to
// lp/assets/teachback/catalog.json. The family view and the Home Echo panel read only that file. Every entry is derived
// from the activity's own data: practice sets (glossary + task frames or the KLU frame bank) and Content + Language
// units (vocabulary + unit frames). The copy around the words (routine, parent questions) is tools/lp/data/teachback.json.
import fs from "node:fs";
import { activityKey, LEVELS } from "../../../lp/assets/teachback/codec.js";
import { unitPath } from "./content.mjs";
import { setPath } from "./practice.mjs";
import { hashFile, html, jsonBlock, raw, SITE } from "./util.mjs";
import { setGlossary } from "./words.mjs";

const TEACHBACK = JSON.parse(
  fs.readFileSync(new URL("../data/teachback.json", import.meta.url), "utf8"),
);
const MAX_WORDS = 32; // one Crockford character per word index
const LEVEL_KEYS = Object.values(LEVELS); // ["L1-2", "L3-4", "L5-6"]
/** Practice task `pl` -> catalog frame level. */
const PL_LEVEL = { "1-2": "L1-2", "3-4": "L3-4", 5: "L5-6", "5-6": "L5-6" };
/** Unit `area` slug -> the content-area name the practice sets use (teachback.json `questions` keys). */
const UNIT_AREA = {
  math: "Math",
  science: "Science",
  ela: "Language Arts",
  "social-studies": "Social Studies",
};
const CLUSTER_BAND = { "grades-2-3": "2-3", "grades-4-5": "4-5", "grades-6-8": "6-8" };
const gradeBand = (g) => (g <= 1 ? "K-1" : g <= 3 ? "2-3" : g <= 5 ? "4-5" : "6-8");

export const practiceActivityId = (set) => `lp:${set.id}`;
export const unitActivityId = (u) => `lp:unit-${u.id}`;

function topicFor(area, where) {
  const q = TEACHBACK.questions?.[area];
  if (!q?.label?.en || !q?.label?.es || !q?.question?.en || !q?.question?.es)
    throw new Error(`${where}: teachback.json has no question for content area "${area}"`);
  return { topic: { ...q.label }, question: { ...q.question } };
}

/** Distinct words with English and Spanish, in the data's order, capped at 32. */
function wordList(list, cognateOf, where) {
  const seen = new Set();
  const out = [];
  for (const w of list || []) {
    const en = String(w.term || "").trim();
    const es = String(w.es || "").trim();
    if (!en || !es || seen.has(en.toLowerCase())) continue;
    seen.add(en.toLowerCase());
    out.push({ en, es, cognate: cognateOf(w) });
    if (out.length === MAX_WORDS) break;
  }
  if (out.length < 3) throw new Error(`${where}: a postcard needs 3 words with Spanish`);
  return out;
}

/** term (lower case) -> cognate flag, only where every unit that lists the term agrees. */
function unitCognates(units) {
  const flags = new Map();
  for (const u of units || [])
    for (const v of u.vocabulary || []) {
      if (typeof v.cognate !== "boolean") continue;
      const k = String(v.term).trim().toLowerCase();
      flags.set(k, flags.has(k) && flags.get(k) !== v.cognate ? null : v.cognate);
    }
  return flags;
}

function practiceFrames(set, banks) {
  const frames = {};
  for (const level of LEVEL_KEYS) {
    const task = (set.tasks || []).find((t) => PL_LEVEL[t.pl] === level && t.frames?.length);
    frames[level] = task ? task.frames[0] : banks?.klu?.[set.klu]?.frames?.[level]?.[0];
    if (!frames[level]) throw new Error(`${set.id}: no ${level} frame (task or KLU bank)`);
  }
  return frames;
}

/** The catalog entry of one practice set. `cognates` is unitCognates(data.units), computed once by the catalog. */
export function practiceEntry(set, data, cognates = unitCognates(data.units)) {
  const where = `postcard ${set.id}`;
  return {
    id: practiceActivityId(set),
    kind: "practice",
    title: { en: set.title },
    href: setPath(set),
    band: CLUSTER_BAND[set.cluster],
    klu: set.klu,
    ...topicFor(set.contentArea, where),
    words: wordList(
      setGlossary(set),
      (w) => cognates.get(String(w.term).trim().toLowerCase()) ?? null,
      where,
    ),
    frames: practiceFrames(set, data.banks),
  };
}

/** The catalog entry of one Content + Language unit. */
export function unitEntry(u) {
  const where = `postcard ${u.id}`;
  const frames = {};
  for (const level of LEVEL_KEYS) {
    frames[level] = u.frames?.[level]?.[0];
    if (!frames[level]) throw new Error(`${where}: no ${level} frame`);
  }
  return {
    id: unitActivityId(u),
    kind: "unit",
    title: { en: u.title },
    href: unitPath(u),
    band: gradeBand(u.grade),
    klu: u.klu,
    ...topicFor(UNIT_AREA[u.area], where),
    words: wordList(
      u.vocabulary,
      (w) => (typeof w.cognate === "boolean" ? w.cognate : null),
      where,
    ),
    frames,
  };
}

/** @returns {{ v: 1, $comment: string, entries: Record<string, object> }} */
export function postcardCatalog(data) {
  const cognates = unitCognates(data.units);
  const all = [
    ...(data.practice || []).map((s) => practiceEntry(s, data, cognates)),
    ...(data.units || []).map((u) => unitEntry(u)),
  ];
  const entries = {};
  for (const e of all) {
    const key = activityKey(e.id);
    if (entries[key])
      throw new Error(`postcard catalog: key ${key} collides (${entries[key].id} / ${e.id})`);
    entries[key] = e;
  }
  return {
    v: 1,
    $comment: "Generated by tools/lp/build-site.mjs from tools/lp/site/postcards.mjs. Do not edit.",
    entries,
  };
}

/* ---------- the builder panel (end of every practice set page and unit page) ---------- */

const assetUrl = (f) =>
  `/lp/assets/teachback/${f}?v=${hashFile(new URL(`../../../lp/assets/teachback/${f}`, import.meta.url))}`;

const radio = (name, value, key, label, checked) =>
  html`<label class="tb-opt"><input type="radio" name="${name}" value="${value}"${checked ? raw(" checked") : ""}> <span data-i18n="${key}">${label}</span></label>`;

/**
 * "Make a postcard for home": server-rendered controls, filled and wired by lp/assets/teachback/builder.js.
 * The page's own catalog entry and the routine copy travel in #tb-source, so the builder needs no fetch.
 * @param {object} entry  practiceEntry() / unitEntry()
 * @param {{ level?: "L1-2"|"L3-4"|"L5-6" }} opts  default level (L3-4 when the page has none)
 */
export function postcardPanel(entry, { level = "L3-4" } = {}) {
  const key = activityKey(entry.id);
  const levelCode = Object.keys(LEVELS).find((k) => LEVELS[k] === level) || "2";
  const source = {
    key,
    origin: SITE.origin,
    defaultLevel: Number(levelCode),
    entry,
    routine: TEACHBACK.routine,
    sms: TEACHBACK.sms,
  };
  return html`<section class="at-section tb-builder no-print" data-tb-builder data-tb="builder" aria-labelledby="tb-h">
<h2 class="atlas-display-md" id="tb-h" data-i18n="pcb.heading">Take it home</h2>
<p data-i18n="pcb.lede">Make a postcard with 3 words from this activity. Your student teaches them at home in 3 minutes, in English and Spanish or the family's home language.</p>
<p><button type="button" class="btn" data-tb-open data-tb="open" aria-expanded="false" aria-controls="tb-panel" hidden><span data-i18n="pcb.open">Make a postcard for home</span></button></p>
<noscript><p class="note" data-i18n="pcb.noscript">The postcard maker needs JavaScript. You can print this page and share the words with families instead.</p></noscript>
<div class="tb-panel" id="tb-panel" data-tb-panel hidden>
<fieldset class="tb-field" data-tb-words><legend data-i18n="pcb.words">Pick 3 words</legend>
<div class="tb-opts">${entry.words.map(
    (w, i) =>
      html`<label class="tb-opt"><input type="checkbox" name="tb-word" data-tb="word" value="${i}"${i < 3 ? raw(" checked") : ""}> <span lang="en">${w.en}</span> · <span lang="es">${w.es}</span></label>`,
  )}</div>
<p class="muted tb-pick" data-tb-pick aria-live="polite"></p>
</fieldset>
<fieldset class="tb-field"><legend data-i18n="pcb.level">Sentence level</legend><div class="tb-opts">
${radio("tb-level", "1", "pcb.l1", "Levels 1–2", levelCode === "1")}
${radio("tb-level", "2", "pcb.l2", "Levels 3–4", levelCode === "2")}
${radio("tb-level", "3", "pcb.l3", "Levels 5–6", levelCode === "3")}
</div></fieldset>
<fieldset class="tb-field"><legend data-i18n="pcb.lang">Family language first</legend><div class="tb-opts">
${radio("tb-lang", "en", "pcb.langE", "English first", false)}
${radio("tb-lang", "es", "pcb.langS", "Spanish first", false)}
${radio("tb-lang", "both", "pcb.langB", "English and Spanish", true)}
</div></fieldset>
<h3 class="h4" data-i18n="pcb.preview">Preview</h3>
<div class="tb-card" data-tb-card></div>
<div class="btn-row tb-actions">
<button type="button" class="btn" data-tb-share><span data-i18n="pcb.share">Share link</span></button>
<button type="button" class="btn secondary" data-tb-print><span data-i18n="pcb.print">Print half-sheet</span></button>
</div>
<p class="tb-status" role="status" aria-live="polite" data-tb-status></p>
<div class="field tb-sms"><label for="tb-sms" data-i18n="pcb.sms">Text message</label>
<textarea id="tb-sms" rows="4" readonly data-tb-sms></textarea>
<button type="button" class="btn secondary" data-tb-copy-sms><span data-i18n="pcb.copySms">Copy text</span></button></div>
</div>
${raw(`<script type="application/json" id="tb-source">${jsonBlock(source)}</script>`)}
${raw(`<link rel="stylesheet" href="${assetUrl("builder.css")}">`)}
${raw(`<script type="module" src="${assetUrl("builder.js")}"></script>`)}
</section>`;
}

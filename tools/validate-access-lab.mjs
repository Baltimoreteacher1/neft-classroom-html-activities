#!/usr/bin/env node
/**
 * Gate for the ACCESS Practice Lab content contract (access-practice-lab/CONTENT.md).
 *
 * Holds the defects that shipped in the pre-2026-10 lab and that no render
 * probe can see:
 *   - answer choices whose picture label revealed the answer ("✓ polite request")
 *   - Listening items whose heard text was printed on screen (a reading test)
 *   - items telling students to "look at the picture" with no picture
 *   - answer keys pointing at ids that do not exist
 * plus schema, id uniqueness, Spanish glosses, Road references, picture-file
 * hygiene, and index freshness.
 *
 * Detectors self-test against known-bad fixtures BEFORE sweeping, so a detector
 * that stops firing fails loudly instead of reporting clean content.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { BAND_INFO, EARLY_BANDS } from "../access-practice-lab/src/bands.js";
import {
  byGradeFocus,
  FOCUS_BAND,
  GRADE_FOCUS,
  gradeTagProblems,
} from "../access-practice-lab/src/grade-focus.js";
import { SCENE_TYPES, sceneProblems } from "../access-practice-lab/src/scene-stage/answer.js";
import { SCENE_IDS } from "../access-practice-lab/src/scene-stage/registry.js";
import { loadSet, SETS } from "../access-practice-lab/src/scene-stage/sets.js";
import { staleEarlyFiles } from "./build-access-early-content.mjs";
import { staleG45Files } from "./build-access-g45-content.mjs";
import { staleG68Files } from "./build-access-g68-content.mjs";
import { earlyProblems } from "./lib/access-early-rules.mjs";
import {
  allActivities,
  BANDS,
  buildIndex,
  CONTENT_DIR,
  CORE_DOMAINS,
  ITEM_TYPES,
  LAB_DIR,
  LEVEL_KEYS,
  loadBand,
  loadOptional,
  loadTests,
} from "./lib/access-lab-content.mjs";

// ── detectors (pure) ──────────────────────────────────────────────────────────
const GIVEAWAY = /[A-Za-z0-9✓✔✗✘]|[❌🚫✅]|⚠/u;
export function badVisual(visual) {
  return typeof visual === "string" && visual.trim() !== "" && GIVEAWAY.test(visual);
}

// Instructions that send a student to a visual. Phrase-based on purpose: "picture
// in your mind", "a reader can picture", and "Picture day" are not instructions.
const PICTURE_WORDS =
  /\b(?:look at|in|on|use|study|see) (?:the|this|these|each|both|two) (?:\w+ ){0,2}(?:picture|pictures|photo|photos|image|images|illustration|illustrations|diagram|scene)\b|\b(?:the|this|these) (?:\w+ ){0,2}(?:picture|pictures|photo|photos|illustration|diagram)s? (?:shows?|below|above)\b|\bpictures? of\b|\blook at (?:the|this|these) (?:two )?(?:animals|shapes|lunch tray|tray)\b/i;
const WHICH_PICTURE = /\bwhich picture\b/i;
const CHART_WORDS =
  /\b(?:the|this|these|two|each) (?:\w+ ){0,2}(?:chart|charts|graph|graphs|pictograph)\b/i;
const TABLE_WORDS = /\b(?:the|this) (?:data )?table\b(?! of contents)/i;
const asList = (x) => (Array.isArray(x) ? x : x ? [x] : []);
function instructionText(a) {
  return [a.directions, a.prompt, ...asList(a.passage)].filter(Boolean).join(" ");
}
export function missingVisual(a) {
  const t = instructionText(a);
  const out = [];
  // `scene` is a picture the app draws (access-practice-lab/src/early/scenes.js); the sweep checks the id exists.
  const hasPicture = Boolean(a.picture || a.scene);
  const hasChart = asList(a.chart).length > 0;
  if (a.type !== "worksheet" && PICTURE_WORDS.test(t) && !hasPicture && !hasChart)
    out.push("picture");
  if (WHICH_PICTURE.test(t) && !(a.options || []).every((o) => o.picture || o.visual || o.scene))
    out.push("picture for every answer choice");
  if (CHART_WORDS.test(t) && !hasChart && !hasPicture && !a.table) out.push("chart");
  if (TABLE_WORDS.test(t) && !a.table && !hasPicture) out.push("table");
  return out;
}

const norm = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
/** The heard script leaks if a long run of it is printed in the visible prompt/directions. */
export function scriptLeaks(a) {
  if (!a.script) return false;
  const script = norm(Array.isArray(a.script) ? a.script.join(" ") : a.script);
  const shown = norm([a.prompt, a.directions].join(" "));
  const words = script.split(" ");
  if (words.length < 8) return shown.includes(script) && script.length > 20;
  for (let i = 0; i + 8 <= words.length; i += 4)
    if (shown.includes(words.slice(i, i + 8).join(" "))) return true;
  return false;
}

/** Answer-key integrity for one item. Returns a list of problems. */
export function keyProblems(a) {
  const p = [];
  const opt = new Set((a.options || []).map((o) => o.id));
  switch (a.type) {
    case "multipleChoice":
      if ((a.options || []).length < 2) p.push("needs ≥ 2 options");
      if (!opt.has(a.answer)) p.push(`answer "${a.answer}" is not an option id`);
      break;
    case "multiSelect":
      if (!Array.isArray(a.answers) || a.answers.length < 1) p.push("needs answers[]");
      else for (const x of a.answers) if (!opt.has(x)) p.push(`answers has unknown id "${x}"`);
      break;
    case "sort": {
      const cats = new Set((a.categories || []).map((c) => (typeof c === "string" ? c : c.id)));
      if (!cats.size) p.push("needs categories[]");
      for (const it of a.items || [])
        if (!cats.has(it.answer)) p.push(`item ${it.id} answer "${it.answer}" is not a category`);
      break;
    }
    case "order": {
      const ids = (a.items || []).map((i) => i.id);
      const ans = a.answer || [];
      if (ids.length < 2) p.push("needs ≥ 2 items");
      if (ans.length !== ids.length || ans.some((x) => !ids.includes(x)))
        p.push("answer must list every item id once");
      break;
    }
    case "cloze": {
      const blanks = (a.segments || []).filter((s) => s.blank).map((s) => s.blank);
      if (!blanks.length) p.push("needs at least one blank");
      for (const b of blanks)
        if (!(b.options || []).includes(b.answer))
          p.push(`blank ${b.id} answer not among its options`);
      break;
    }
    case "hotText": {
      const ids = new Set((a.sentences || []).map((s) => s.id));
      if (!(a.answers || []).length) p.push("needs answers[]");
      for (const x of a.answers || [])
        if (!ids.has(x)) p.push(`answers has unknown sentence "${x}"`);
      break;
    }
    case "worksheet":
      if (!(a.sheet || []).length) p.push("needs sheet[]");
      break;
    case "constructed":
      break;
    case "scenePlace":
    case "sceneFollow":
    case "sceneBuild":
      p.push(...sceneProblems(a));
      break;
    default:
      p.push(`unknown type "${a.type}"`);
  }
  return p;
}

// ── self-test ─────────────────────────────────────────────────────────────────
function selfTest() {
  const fail = (m) => {
    console.error(`validate:access-lab SELF-TEST FAILED — ${m}`);
    process.exit(2);
  };
  if (!badVisual("✓ polite request")) fail("giveaway label not detected");
  if (!badVisual("✗ not polite")) fail("✗ label not detected");
  if (!badVisual("lightning")) fail("word visual not detected");
  if (badVisual("🌩️")) fail("plain emoji flagged");
  if (!missingVisual({ directions: "Look at the picture. Describe it." }).includes("picture"))
    fail("missing picture not detected");
  if (missingVisual({ directions: "Look at the picture.", picture: { src: "x" } }).length)
    fail("present picture flagged");
  if (!missingVisual({ prompt: "Use the bar graph to answer." }).includes("chart"))
    fail("missing chart not detected");
  if (missingVisual({ prompt: "Look at the text and answer." }).length)
    fail("'look at the text' flagged as picture");
  const leon =
    "Leon grew up watching his mother cook in their small kitchen. He learned to cook by helping her every single day.";
  if (!scriptLeaks({ script: leon, prompt: `Listen. ${leon} How did Leon learn?` }))
    fail("script leak not detected");
  if (scriptLeaks({ script: leon, prompt: "How did Leon first learn to cook?" }))
    fail("clean prompt flagged as leak");
  if (
    !keyProblems({ type: "multipleChoice", options: [{ id: "a" }, { id: "b" }], answer: "c" })
      .length
  )
    fail("bad MC key not detected");
  if (
    keyProblems({ type: "multipleChoice", options: [{ id: "a" }, { id: "b" }], answer: "b" }).length
  )
    fail("good MC key flagged");
  if (!keyProblems({ type: "order", items: [{ id: "x" }, { id: "y" }], answer: ["x"] }).length)
    fail("incomplete order key not detected");
  const place = {
    type: "scenePlace",
    job: { en: "j", es: "j" },
    spots: ["a", "b", "c"].map((id) => ({ id, en: id, es: id })),
    pieces: ["x", "y", "z"].map((id, i) => ({ id, en: id, es: id, answer: "cab"[i] })),
  };
  if (keyProblems(place).length) fail("good scene flagged");
  if (!keyProblems({ ...place, pieces: [{ id: "x", en: "x", es: "x", answer: "nowhere" }] }).length)
    fail("scene answer on an unknown spot not detected");
  if (!keyProblems({ ...place, spots: [place.spots[2], place.spots[0], place.spots[1]] }).length)
    fail("pieces and spots in matching order not detected");
  if (
    !keyProblems({ ...place, type: "sceneFollow", steps: [{ answer: "a" }, { answer: "b" }] })
      .length
  )
    fail("scene steps listed in the answer order not detected");
}

// ── sweep ─────────────────────────────────────────────────────────────────────
const errors = [];
const warnings = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);

const PICTURE_GZIP_BUDGET = 12 * 1024;

function checkPicture(where, pic) {
  if (!pic) return;
  if (!pic.src || !pic.alt) return err(where, "picture needs src and alt");
  const file = join(LAB_DIR, pic.src);
  if (!existsSync(file)) return err(where, `picture file missing: ${pic.src}`);
  const svg = readFileSync(file, "utf8");
  if (/<script/i.test(svg)) err(where, `${pic.src} contains <script>`);
  if (/(?:xlink:)?href\s*=\s*["'](?:https?:)?\/\//i.test(svg))
    err(where, `${pic.src} references an external URL`);
  if (!/<title[\s>]/i.test(svg)) err(where, `${pic.src} has no <title>`);
  // Budget what a learner downloads: pictures are served compressed, and a layered, shaded illustration is
  // larger on disk than a flat outline drawing while costing a few KB on the wire.
  const sent = gzipSync(readFileSync(file), { level: 9 }).length;
  if (sent > PICTURE_GZIP_BUDGET)
    err(
      where,
      `${pic.src} is ${Math.round(sent / 1024)} KB compressed (budget ${PICTURE_GZIP_BUDGET / 1024} KB)`,
    );
}

function checkChart(where, chart) {
  if (!chart) return;
  if (!["bar", "pictograph"].includes(chart.kind)) err(where, `chart.kind must be bar|pictograph`);
  if (!Array.isArray(chart.data) || chart.data.length < 2)
    err(where, "chart needs ≥ 2 data points");
  for (const d of chart.data || [])
    if (typeof d.label !== "string" || typeof d.value !== "number")
      err(where, "chart data needs {label, value:number}");
}

function checkTable(where, table) {
  if (!table) return;
  if (!Array.isArray(table.headers) || !Array.isArray(table.rows))
    return err(where, "table needs headers[] and rows[]");
  for (const r of table.rows)
    if (r.length !== table.headers.length) err(where, "table row width ≠ header width");
}

function checkItem(where, a, { domain, isTest }) {
  if (![...ITEM_TYPES, ...SCENE_TYPES].includes(a.type)) err(where, `unknown type "${a.type}"`);
  for (const p of keyProblems(a)) err(where, p);
  for (const o of a.options || [])
    if (badVisual(o.visual)) err(where, `option ${o.id} visual reveals or labels: "${o.visual}"`);
  for (const m of missingVisual(a))
    err(where, `text asks students to use a ${m}, but none is attached`);
  for (const pic of asList(a.picture)) checkPicture(where, pic);
  for (const c of asList(a.chart)) checkChart(where, c);
  for (const o of a.options || []) checkPicture(`${where}/option ${o.id}`, o.picture);
  checkTable(where, a.table);
  if ((domain === "Listening" || a.listening) && a.type !== "worksheet") {
    if (!a.script && a.type !== "sort")
      err(where, "Listening item has no `script` (the heard text)");
    if (a.passage)
      err(where, "Listening item prints a `passage` — move the heard text to `script`");
    if (scriptLeaks(a)) err(where, "the heard `script` is printed in the prompt/directions");
  }
  if (!isTest && a.type !== "worksheet" && !a.prompt) err(where, "missing prompt");
}

function checkActivity(where, a, domain, band) {
  for (const f of ["id", "title", "skill", "time", "type", "directions"])
    if (!a[f]) err(where, `missing ${f}`);
  const prefix = BAND_INFO[band]?.idPrefix;
  if (prefix && !String(a.id).startsWith(prefix))
    err(where, `${band} ids must start with ${prefix}`);
  if (
    !prefix &&
    Object.values(BAND_INFO).some((b) => b.idPrefix && String(a.id).startsWith(b.idPrefix))
  )
    err(where, "grades 6–8 ids must not use another band's prefix");
  if (EARLY_BANDS.includes(band)) checkEarly(where, a, domain);
  for (const p of gradeTagProblems(a, band)) err(where, p);
  if (!/^[a-z0-9][a-z0-9-]*$/.test(a.id || "")) err(where, `id "${a.id}" is not kebab-case`);
  if (a.type !== "worksheet") {
    // All interactive activities share the same response, feedback, support, and teacher-use contract.
    for (const f of ["correct", "hint", "support", "extension", "teacher"])
      if (!a[f]) err(where, `missing ${f}`);
    if ((a.vocabulary || []).length < 2) err(where, "needs ≥ 2 vocabulary entries");
    if (!(a.frames || []).length) err(where, "needs ≥ 1 sentence frame");
  }
  const teacherFields = ["use", "function", "lower", "onLevel", "challenge", "noTech", "prompt"];
  for (const f of teacherFields) if (!a.teacher?.[f]) err(where, `missing teacher.${f}`);
  if (!Array.isArray(a.wida) || !a.wida.length)
    err(where, "needs ≥ 1 task-specific language focus tag");
  if (
    (a.wida || []).some((label) =>
      /\b(Entering|Emerging|Developing|Expanding|Bridging|Reaching)\s*:/i.test(label),
    )
  )
    err(
      where,
      "wida task-focus tags must not present task demands as WIDA proficiency-level labels",
    );
  for (const v of a.vocabulary || [])
    if (!Array.isArray(v) || v.length < 3 || !v[2])
      err(where, `vocabulary "${v?.[0]}" lacks a Spanish gloss`);
  checkItem(where, a, { domain, isTest: false });
}

function checkEarly(where, a, domain) {
  for (const p of earlyProblems(a, domain)) err(where, p);
}

selfTest();
if (
  !earlyProblems({ type: "multipleChoice", options: [{ id: "a", text: "x" }] }, "Listening").length
)
  throw new Error("validate-access-lab self-test: early pictureless choice not detected");
if (
  earlyProblems(
    {
      type: "multipleChoice",
      directionsEs: "x",
      prompt: "p",
      promptEs: "p",
      scene: "garden",
      options: [{ id: "a", visual: "🍎" }],
    },
    "Listening",
  ).length
)
  throw new Error("validate-access-lab self-test: clean early item flagged");
if (!earlyProblems({ type: "constructed", directionsEs: "x" }, "Speaking").length)
  throw new Error("validate-access-lab self-test: missing model student not detected");

/** A grade focus must never leave a room thin: each of Grade 6, 7 and 8 keeps at least 8 activities in every room (the same floor as grades 3–5). */
function checkFocusRoom(where, activities) {
  for (const f of GRADE_FOCUS.filter((x) => x.id)) {
    const shown = byGradeFocus(activities, f.id).length;
    if (shown < 8)
      err(where, `Grade ${f.id} focus shows only ${shown} of ${activities.length} activities`);
  }
}

const seen = new Map();
const idOwner = (id, where) => {
  if (seen.has(id)) err(where, `duplicate id "${id}" (also ${seen.get(id)})`);
  else seen.set(id, where);
};

const bandIds = Object.fromEntries(BANDS.map((b) => [b, new Set()]));
for (const band of BANDS) {
  for (const { domain, data } of loadBand(band)) {
    const where0 = `g${band}/${domain}`;
    if (data.band !== band) err(where0, `band field "${data.band}" ≠ folder ${band}`);
    if (data.domain !== domain) err(where0, `domain field "${data.domain}" ≠ file name`);
    for (const [lk, L] of Object.entries(data.levels || {})) {
      if (domain !== "Model-Test" && !LEVEL_KEYS.includes(lk))
        err(where0, `unknown level key "${lk}"`);
      const ids = new Set((L.activities || []).map((a) => a.id));
      for (const c of L.categories || [])
        for (const id of c.activityIds || [])
          if (!ids.has(id)) err(`${where0}/${lk}`, `category ${c.id} lists unknown id ${id}`);
      for (const a of L.activities || []) {
        const where = `${where0}/${lk}/${a.id}`;
        idOwner(a.id, where);
        bandIds[band].add(a.id);
        checkActivity(where, a, domain, band);
      }
      if (band === FOCUS_BAND) checkFocusRoom(`${where0}/${lk}`, L.activities || []);
    }
  }
}
// Grades 3–5 must cover every core domain at every level.
const g35 = new Map(loadBand("3-5").map((d) => [d.domain, d.data]));
if (g35.size) {
  for (const d of CORE_DOMAINS)
    for (const lk of LEVEL_KEYS) {
      const n = g35.get(d)?.levels?.[lk]?.activities?.length || 0;
      if (n < 8) err(`g3-5/${d}/${lk}`, `only ${n} activities (need ≥ 8)`);
    }
}

for (const { file, data: t } of loadTests()) {
  const where0 = `tests/${t.id}`;
  if (!file.endsWith(`${t.id}.json`)) err(where0, "file name must equal test id");
  if (!BANDS.includes(t.band)) err(where0, `band "${t.band}" unknown`);
  if (!["full", "domain", "mini"].includes(t.kind)) err(where0, `kind "${t.kind}" unknown`);
  idOwner(`test:${t.id}`, where0);
  for (const s of t.sections || [])
    for (const it of s.items || []) {
      const where = `${where0}/${it.id}`;
      idOwner(`test-item:${t.id}:${it.id}`, where);
      checkItem(where, it, { domain: s.domain, isTest: true });
    }
}

const road = loadOptional("road.json");
if (road) {
  for (const [band, plan] of Object.entries(road)) {
    if (!BANDS.includes(band)) {
      err("road.json", `unknown band ${band}`);
      continue;
    }
    if ((plan.weeks || []).length !== 12)
      err(`road.json/${band}`, `has ${(plan.weeks || []).length} weeks (need 12)`);
    for (const w of plan.weeks || []) {
      for (const id of w.activities || [])
        if (!bandIds[band].has(id)) err(`road.json/${band}/week ${w.n}`, `unknown activity ${id}`);
      if (!w.family?.en || !w.family?.es)
        err(`road.json/${band}/week ${w.n}`, "family prompt needs en + es");
    }
  }
}

// K–3 content files are built from tools/access-early-content/*.mjs; a hand edit or a stale build fails here.
for (const stale of await staleEarlyFiles())
  err(stale, "stale — run `node tools/build-access-early-content.mjs`");

// The grades 4-5 added activities are built from tools/access-early-content/g45-*.mjs into content/g3-5/*.json.
for (const stale of await staleG45Files())
  err(stale, "stale — run `node tools/build-access-g45-content.mjs`");

// The grades 6-8 publisher pass is built from tools/access-g68-content/*.mjs into content/g6-8/*.json and the Reading Room.
for (const stale of await staleG68Files())
  err(stale, "stale — run `node tools/build-access-g68-content.mjs`");

// The scene layer (content/scene-stages.json, src/scene-stage): additive, keyed by activity id, never inside the activity.
const scenes = loadOptional("scene-stages.json") || {};
const listed = [...SCENE_IDS].sort().join();
if (Object.keys(scenes).sort().join() !== listed)
  err("scene-stages.json", "ids differ from src/scene-stage/registry.js");
const owners = new Map(allActivities().map((x) => [x.activity.id, x.activity]));
const firstHits = { right: 0, all: 0 };
for (const [id, d] of Object.entries(scenes)) {
  const where = `scene-stages.json/${id}`;
  const a = owners.get(id);
  if (!a) {
    err(where, "no activity has this id");
    continue;
  }
  for (const p of sceneProblems(d)) err(where, p);
  if (!SETS[d.set]) {
    err(where, `unknown picture set "${d.set}"`);
    continue;
  }
  const art = await loadSet(d.set);
  for (const s of d.spots || [])
    if (!art.spots[s.id]) err(where, `the picture has no place "${s.id}"`);
  // A replayed sentence must be the activity's own words, exactly.
  const heard = [a.script]
    .flat()
    .filter(Boolean)
    .map((s) => s?.text || s)
    .join(" ")
    .replace(/\s+/g, " ");
  for (const h of [...(d.hear || []), ...(d.steps || []).map((s) => s.hear).filter(Boolean)])
    if (!heard.includes(h)) err(where, `"${h}" is not in the activity's script`);
  for (const answer of [
    ...(d.steps || []).map((s) => s.answer),
    ...(d.type === "scenePlace" ? d.pieces.map((p) => [p.answer].flat()[0]) : []),
  ]) {
    firstHits.all++;
    if (answer === d.spots[0].id) firstHits.right++;
  }
}
if (firstHits.all && firstHits.right / firstHits.all > 0.4)
  err("scene-stages.json", "the first place in the list is the answer too often");

const index = JSON.stringify(buildIndex(), null, 1);
let committed = "";
try {
  committed = JSON.stringify(
    JSON.parse(readFileSync(join(CONTENT_DIR, "index.json"), "utf8")),
    null,
    1,
  );
} catch {}
if (index !== committed) err("content/index.json", "stale — run `node tools/access-lab-index.mjs`");

const total = allActivities().length;
const tests = loadTests().length;
for (const w of warnings) console.warn(`WARN ${w}`);
if (errors.length) {
  for (const e of errors.slice(0, 200)) console.error(`FAIL ${e}`);
  if (errors.length > 200) console.error(`… ${errors.length - 200} more`);
  console.error(
    `validate:access-lab — ${errors.length} problem(s) across ${total} activities and ${tests} tests.`,
  );
  process.exit(1);
}
console.log(
  `validate:access-lab — PASS · ${total} activities · ${tests} tests · bands ${Object.keys(buildIndex().bands).join(", ")}`,
);

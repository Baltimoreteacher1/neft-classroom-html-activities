#!/usr/bin/env node
// Builds access-practice-lab/content/subjects-index.json: the practice and words the Language Page already has for
// each school subject (math, science, social studies, ELA), per lab band. It reads authored content only and composes
// nothing: speaking and writing studio tasks (contentArea), integrated missions, subject readings, Learning Cycle
// lessons and Math Literacy Studio skills. A content area this file does not know FAILS, so a new label cannot
// silently drop out of the subject pages. `--check` fails when the committed file is stale.
//
//   node tools/generate-lp-subjects.mjs          write
//   node tools/generate-lp-subjects.mjs --check  freshness gate (tools/lp-subjects.test.mjs)
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const LAB = join(ROOT, "access-practice-lab");
const OUT = join(LAB, "content", "subjects-index.json");
const readJson = (p) => JSON.parse(readFileSync(join(LAB, p), "utf8"));

export const SUBJECT_IDS = ["math", "science", "social-studies", "ela"];
export const LAB_BANDS = ["K", "1", "2-3", "3-5", "6-8"];

/** Authored content-area labels -> subjects. "School Life" is school routines, not a subject: it maps to none. */
export const AREA_TO_SUBJECTS = {
  Math: ["math"],
  Mathematics: ["math"],
  "Math in Context": ["math"],
  Science: ["science"],
  "Social Studies": ["social-studies"],
  Geography: ["social-studies"],
  "Civic / School": ["social-studies"],
  "Civics and Math": ["social-studies", "math"],
  "Civic / Math in Context": ["social-studies", "math"],
  "Civics and ELA": ["social-studies", "ela"],
  ELA: ["ela"],
  "English Language Arts": ["ela"],
  "Community / ELA": ["ela"],
  "School Life": [],
};

const BANK_DIRS = [
  ["gK", "K"],
  ["g1", "1"],
  ["g2-3", "2-3"],
  ["g3-5", "3-5"],
  ["g6-8", "6-8"],
];
const WIDA_CONTENT =
  /Language for (Mathematics|Math|Science|Social Studies|English Language Arts|Language Arts)\b/i;
const WIDA_TO_SUBJECT = {
  mathematics: "math",
  math: "math",
  science: "science",
  "social studies": "social-studies",
  "english language arts": "ela",
  "language arts": "ela",
};

const CYCLE_DISCIPLINE = {
  mathematics: "math",
  math: "math",
  science: "science",
  "social studies": "social-studies",
  "social-studies": "social-studies",
  history: "social-studies",
  "english language arts": "ela",
  ela: "ela",
  reading: "ela",
};

export function subjectsFor(area, where) {
  const hit = AREA_TO_SUBJECTS[String(area || "").trim()];
  if (!hit)
    throw new Error(
      `generate-lp-subjects: unknown content area "${area}" in ${where}; add it to AREA_TO_SUBJECTS`,
    );
  return hit;
}

/** Math Literacy Studio grade (0 = K) -> the lab bands that grade belongs to. */
export const mathGradeBands = (g) =>
  g === 0
    ? ["K"]
    : g === 1
      ? ["1"]
      : g === 2
        ? ["2-3"]
        : g === 3
          ? ["2-3", "3-5"]
          : g <= 5
            ? ["3-5"]
            : ["6-8"];

const esTerm = (es) => (typeof es === "string" ? es.split(":")[0].trim() : "");

function blank() {
  const out = {};
  for (const b of LAB_BANDS) {
    out[b] = {};
    for (const s of SUBJECT_IDS) out[b][s] = { practice: [], skills: [], words: [] };
  }
  return out;
}

export async function build() {
  const idx = blank();
  const glossary = new Map(
    readJson("content/glossary.json").terms.map((t) => [t.term.toLowerCase(), t.es]),
  );
  const wordsSeen = {};
  const addWord = (band, subject, term, es = "") => {
    const key = `${band}|${subject}`;
    const t = String(term || "").trim();
    if (!t || t.length > 32) return;
    wordsSeen[key] ||= new Map();
    if (wordsSeen[key].has(t.toLowerCase())) return;
    wordsSeen[key].set(t.toLowerCase(), { term: t, es: es || glossary.get(t.toLowerCase()) || "" });
  };

  for (const [file, kind] of [
    ["content/studio/speaking.json", "speak"],
    ["content/studio/writing.json", "write"],
  ]) {
    for (const t of readJson(file).tasks) {
      if (!LAB_BANDS.includes(t.band)) continue;
      for (const s of subjectsFor(t.contentArea, `${file} ${t.id}`)) {
        idx[t.band][s].practice.push({
          kind,
          id: t.id,
          title: t.title,
          keyUse: t.keyUse || "",
          time: t.time || "",
        });
        for (const v of t.vocab || []) addWord(t.band, s, v.term, esTerm(v.es));
      }
    }
  }

  // Activity-bank items whose authored `wida` list names a WIDA ELD content standard ("Language for Science", ...).
  for (const [dir, band] of BANK_DIRS)
    for (const domain of ["Listening", "Reading", "Speaking", "Writing"]) {
      let bank;
      try {
        bank = readJson(`content/${dir}/${domain}.json`);
      } catch {
        continue;
      }
      for (const [level, lv] of Object.entries(bank.levels || {}))
        for (const a of lv.activities || []) {
          const subjects = new Set();
          for (const w of [].concat(a.wida || [])) {
            const m = String(w).match(WIDA_CONTENT);
            if (m) subjects.add(WIDA_TO_SUBJECT[m[1].toLowerCase()]);
          }
          for (const s of subjects) {
            idx[band][s].practice.push({
              kind: "activity",
              id: a.id,
              title: a.title,
              domain,
              level,
              keyUse: "",
              time: a.time || "",
            });
            // Bank vocabulary rows are [term, meaning, "spanish: meaning"].
            for (const v of [].concat(a.vocabulary || []).slice(0, 3))
              if (Array.isArray(v)) addWord(band, s, v[0], esTerm(v[2]));
          }
        }
    }

  for (const f of readdirSync(join(LAB, "content/missions"))
    .filter((f) => f.endsWith(".json"))
    .sort()) {
    const m = readJson(`content/missions/${f}`);
    if (!LAB_BANDS.includes(m.band)) continue;
    for (const s of subjectsFor(m.contentArea, `missions/${f}`))
      idx[m.band][s].practice.push({
        kind: "mission",
        id: m.id,
        title: m.title,
        keyUse: "",
        time: "",
      });
  }

  const { READINGS } = await import(
    pathToFileURL(join(LAB, "src/subject-reading/content.js")).href
  );
  for (const r of READINGS) {
    if (!LAB_BANDS.includes(r.band)) continue;
    for (const s of subjectsFor(r.subject, `subject-reading ${r.id}`)) {
      idx[r.band][s].practice.push({
        kind: "reading",
        id: r.id,
        title: r.title,
        keyUse: "",
        time: "",
      });
      for (const v of r.vocabulary || []) addWord(r.band, s, v.term);
    }
  }

  for (const f of readdirSync(join(LAB, "content/cycle"))
    .filter((f) => /^[a-z]+\d-.+\.json$/.test(f))
    .sort()) {
    const c = readJson(`content/cycle/${f}`);
    const s = CYCLE_DISCIPLINE[String(c.discipline || "").toLowerCase()];
    if (!s)
      throw new Error(
        `generate-lp-subjects: unknown Learning Cycle discipline "${c.discipline}" in cycle/${f}`,
      );
    const band = Number(c.grade) >= 6 ? "6-8" : "3-5";
    idx[band][s].practice.push({
      kind: "cycle",
      id: c.id,
      title: c.title.en,
      titleEs: c.title.es,
      keyUse: "",
      time: c.minutes ? `${c.minutes} min` : "",
    });
    for (const v of c.vocabulary || []) addWord(band, s, v.term, v.es);
  }

  for (const sk of readJson("content/mls/index.json").skills) {
    for (const band of mathGradeBands(sk.grade)) {
      idx[band].math.skills.push({ id: sk.id, title: sk.title, grade: sk.grade });
      for (const t of (sk.terms || []).slice(0, 2)) addWord(band, "math", t);
    }
  }

  for (const band of LAB_BANDS)
    for (const s of SUBJECT_IDS) {
      const all = [...(wordsSeen[`${band}|${s}`]?.values() || [])];
      // Words with a Spanish term first (families can use them at home), then the rest; 16 at most.
      idx[band][s].words = [...all.filter((w) => w.es), ...all.filter((w) => !w.es)].slice(0, 16);
    }

  return {
    schema: "lp-subjects/1",
    generatedBy: "tools/generate-lp-subjects.mjs",
    sources: [
      "content/studio/{speaking,writing}.json (contentArea)",
      "content/missions/*.json",
      "src/subject-reading/content.js",
      "content/cycle/*.json",
      "content/mls/index.json",
    ],
    bands: idx,
  };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const text = `${JSON.stringify(await build(), null, 1)}\n`;
  if (process.argv.includes("--check")) {
    let cur = "";
    try {
      cur = readFileSync(OUT, "utf8");
    } catch {}
    if (cur !== text) {
      console.error(
        "FAIL content/subjects-index.json is stale: run node tools/generate-lp-subjects.mjs",
      );
      process.exit(1);
    }
    console.log("PASS content/subjects-index.json is current");
  } else {
    writeFileSync(OUT, text);
    console.log(`wrote ${OUT.replace(`${ROOT}/`, "")}`);
  }
}

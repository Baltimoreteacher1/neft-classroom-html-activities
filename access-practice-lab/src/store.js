// Progress + preferences, on this device only (no accounts, no uploads).
//
// Storage keys are a compatibility contract with every student who used the
// pre-2026-10 lab: grades 6–8 progress stays at `accessPracticeLab:v1:<Domain>:<Level>`
// and tests at `accessPracticeLab:v1:test:<id>`. Grades 3–5 progress is
// namespaced `accessPracticeLab:v1:g3-5:<Domain>:<Level>`. Older records stored
// answers in per-type maps (selected/multi/cloze/hot/order/sortAnswers); they are
// read transparently and new answers are written to `answers`.
import { mergeLedgers } from "./lang/ledger.js";
import { cleanWords, mergeWords } from "./lang/word-encounters.js";
import { mergeStudio, validStudio } from "./lang/studio.js";
import { mergeGames, validGames } from "./games/state.js";
import { mergeLab } from "./lab/store.js";
import { mergeJourney, validJourney } from "./journey/state.js";
import { cleanProgress as cleanVocabularyProgress } from "./vocab-curriculum/model.js";
import {
  cleanProgress as cleanAcademyProgress,
  mergeProgress as mergeAcademyProgress,
} from "./vocab-academy/model.js";
import { safeJson, storage, todayISO } from "./util.js";

export const PREFIX = "accessPracticeLab:v1";
const PREFS_KEY = `${PREFIX}:prefs`;
const LEGACY_MAPS = ["selected", "multi", "cloze", "hot", "order", "sortAnswers"];

// Grades 6-8 keep the original unprefixed keys; every other band is stored under g<band> (g3-5, g2-3, g1, gK).
export const progressKey = (band, domain, level) =>
  band === "6-8" || !band
    ? `${PREFIX}:${domain}:${level}`
    : `${PREFIX}:g${band}:${domain}:${level}`;
const BAND_KEY = /^g(K|1|2-3|3-5)$/;
export const testKey = (id) => `${PREFIX}:test:${id}`;

// ── preferences ───────────────────────────────────────────────────────────────
// `lang` is "en" | "es" | "bi" (src/i18n.js); `langChosen` records that a person picked one, so the
// first-visit banner shows once. `family` is the Family Setup Wizard answers (src/family/setup.js, schema v1).
const DEFAULT_PREFS = {
  band: "",
  tiers: {},
  lang: "en",
  langChosen: false,
  focus: "",
  gradeFocus: "",
};
// Text size, reading speed and the reading voices belong to the site-wide access profile (lp/assets/a11y-profile.js).
// getPrefs() reads them from it and setPrefs() writes them back to it, so every `prefs.rate`, `prefs.textSize` and
// `prefs.readingVoice` in the lab is a reader of the one saved choice, and none is stored in these prefs.
const PROFILE_PREFS = ["rate", "textSize", "readingVoice", "readingVoiceEs"];
function profilePrefs() {
  const p = globalThis.lpA11y?.get();
  return p
    ? { rate: p.rate, textSize: p.size / 100, readingVoice: p.voice, readingVoiceEs: p.voiceEs }
    : { rate: 0.9, textSize: 1, readingVoice: "", readingVoiceEs: "" };
}
function saveProfilePrefs(patch) {
  const next = {};
  if ("rate" in patch) next.rate = patch.rate;
  if ("textSize" in patch) next.size = Math.round(Number(patch.textSize) * 100);
  if ("readingVoice" in patch)
    next.voice = patch.readingVoice === "default" ? "" : String(patch.readingVoice || "");
  if ("readingVoiceEs" in patch)
    next.voiceEs = patch.readingVoiceEs === "default" ? "" : String(patch.readingVoiceEs || "");
  globalThis.lpA11y?.set(next);
}
export function getPrefs() {
  const saved = safeJson(storage.get(PREFS_KEY), {}) || {};
  const prefs = {
    ...DEFAULT_PREFS,
    ...saved,
    ...profilePrefs(),
    tiers: { ...(saved.tiers || {}) },
  };
  // The old lab's single "pathway" (A/B/C) becomes every domain's starting tier.
  const legacyPathway = storage.get(`${PREFIX}:pathway`);
  if (legacyPathway && !saved.tiersMigrated) {
    for (const d of ["Listening", "Reading", "Speaking", "Writing"])
      prefs.tiers[d] ||= ["A", "B", "C"].includes(legacyPathway) ? legacyPathway : "A";
    prefs.tiersMigrated = true;
  }
  return prefs;
}
export function setPrefs(patch) {
  saveProfilePrefs(patch);
  // One language choice for the whole site: the front-layer pages (/access-guide/, /practice/, /tools/; lp/assets/prefs.js)
  // read "lp:lang". English + Español shows the front layer in Spanish, its closest single language.
  if (typeof patch?.lang === "string")
    storage.set("lp:lang", JSON.stringify(patch.lang === "en" ? "en" : "es"));
  const kept = { ...getPrefs(), ...patch };
  for (const key of PROFILE_PREFS) delete kept[key];
  storage.set(PREFS_KEY, JSON.stringify(kept));
  return { ...kept, ...profilePrefs() };
}

export const getStudentName = () => storage.get(`${PREFIX}:studentName`) || "";
export const setStudentName = (name) =>
  storage.set(`${PREFIX}:studentName`, String(name || "").slice(0, 60));

export function needsReview(result) {
  return Boolean(
    result &&
    (result.ok === false ||
      result.meaningful === false ||
      result.words === 0 ||
      result.practiced === false ||
      ["draft", "attempted"].includes(result.evidence)),
  );
}

export function isActivityComplete(record, id) {
  return Boolean(record.complete?.includes(id) && !needsReview(record.results?.[id]));
}

// ── per-level progress records ────────────────────────────────────────────────
export function loadRecord(band, domain, level) {
  const r = safeJson(storage.get(progressKey(band, domain, level)), {}) || {};
  return {
    ...r,
    complete: Array.isArray(r.complete)
      ? r.complete.filter((id) => !needsReview(r.results?.[id]))
      : [],
    answers: r.answers || {},
    notes: r.notes || {},
    results: r.results || {},
    selfChecks: r.selfChecks || {},
    practiced: r.practiced || {},
    attempts: r.attempts || {},
    drafts: r.drafts || {},
    reflections: r.reflections || {},
    evidence: r.evidence || {},
  };
}
export function saveRecord(band, domain, level, record) {
  return storage.set(progressKey(band, domain, level), JSON.stringify(record));
}

/** The stored answer for one activity, including answers saved by the old lab. */
export function answerOf(record, id) {
  if (id in record.answers) return record.answers[id];
  for (const map of LEGACY_MAPS) if (record[map] && id in record[map]) return record[map][id];
  return undefined;
}

// ── tests ─────────────────────────────────────────────────────────────────────
export const loadTestRecord = (id) => safeJson(storage.get(testKey(id)), {}) || {};
export const saveTestRecord = (id, record) => storage.set(testKey(id), JSON.stringify(record));
export const clearTestRecord = (id) => storage.remove(testKey(id));

// ── test reflections & wida target goals ───────────────────────────────────────
export const errorReflectionsKey = () => `${PREFIX}:errorReflections`;
export const loadErrorReflections = () => safeJson(storage.get(errorReflectionsKey()), {}) || {};
export const saveErrorReflection = (testId, itemId, reason) => {
  const current = loadErrorReflections();
  const testReflections = current[testId] || {};
  testReflections[itemId] = reason;
  current[testId] = testReflections;
  storage.set(errorReflectionsKey(), JSON.stringify(current));
  return current;
};

export const targetGoalKey = () => `${PREFIX}:widaTarget`;
export const loadTargetGoal = () => safeJson(storage.get(targetGoalKey()), null);
export const saveTargetGoal = (goal) => {
  storage.set(targetGoalKey(), JSON.stringify(goal));
  return goal;
};

// ── whole-device views (passport, export) ─────────────────────────────────────
/** Every saved level record: [{band, domain, level, record}]. */
export function allRecords() {
  const out = [];
  for (const key of storage.keys()) {
    if (!key.startsWith(`${PREFIX}:`)) continue;
    const rest = key.slice(PREFIX.length + 1).split(":");
    let band = "6-8";
    const tagged = BAND_KEY.exec(rest[0]);
    if (tagged) {
      band = tagged[1];
      rest.shift();
    }
    if (
      rest.length !== 2 ||
      ["test", "prefs", "studentName", "pathway", "ledger", "studio", "missions"].includes(rest[0])
    )
      continue;
    const [domain, level] = rest;
    out.push({ band, domain, level, record: loadRecord(band, domain, level) });
  }
  return out;
}

/** Days with any saved result, newest first (ISO dates). */
export function practiceDays() {
  const days = new Set();
  for (const { record } of allRecords())
    for (const r of Object.values(record.results))
      if (r?.date && r.meaningful !== false && r.words !== 0 && r.practiced !== false)
        days.add(todayISO(new Date(r.date)));
  for (const key of storage.keys())
    if (key.startsWith(`${PREFIX}:test:`)) {
      const t = loadTestRecord(key.slice(`${PREFIX}:test:`.length));
      if (
        t.results?.date &&
        (t.results.meaningful ??
          t.results.sections?.some((s) => s.openDone > 0 || s.attempted > 0 || s.correct > 0))
      )
        days.add(todayISO(new Date(t.results.date)));
    }
  return [...days].sort().reverse();
}

/** Consecutive practice WEEKS (Mon-start) ending this week or last week. */
export function weekStreak(days = practiceDays()) {
  const weekOf = (iso) => {
    const d = new Date(`${iso}T12:00:00`);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return todayISO(d);
  };
  const weeks = new Set(days.map(weekOf));
  let cursor = new Date();
  cursor.setDate(cursor.getDate() - ((cursor.getDay() + 6) % 7));
  if (!weeks.has(todayISO(cursor))) cursor.setDate(cursor.getDate() - 7);
  let n = 0;
  while (weeks.has(todayISO(cursor))) {
    n++;
    cursor.setDate(cursor.getDate() - 7);
  }
  return n;
}

// ── portable progress code (move between devices without an account) ────────
export function exportCode() {
  const data = {};
  for (const key of storage.keys()) if (key.startsWith(`${PREFIX}:`)) data[key] = storage.get(key);
  const json = JSON.stringify({ v: 1, data });
  return `ACCESS1.${btoa(unescape(encodeURIComponent(json)))}`;
}
const RECORD_MAPS = [
  "answers",
  ...LEGACY_MAPS,
  "notes",
  "results",
  "selfChecks",
  "practiced",
  "attempts",
  "drafts",
  "reflections",
  "evidence",
  "supportUsed",
  "attemptHistory",
];
export const isObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

// Bridge City's saved shape. It used to be its own module, which the lab shell then preloaded on every
// page. The join stays here, where a backup is imported, and bridge-city/merge.js re-exports it.
export const CITY_KEY = "accessPracticeLab:v1:bridgeCity";
export const cleanCity = (raw) => ({
  v: 1,
  bands: isObject(raw?.bands) ? raw.bands : {},
  words: isObject(raw?.words) ? raw.words : {},
  shown: Array.isArray(raw?.shown) ? raw.shown : [],
  home: typeof raw?.home === "string" ? raw.home : "",
  sound: raw?.sound === true,
  pin: isObject(raw?.pin) ? raw.pin : {},
  extra: isObject(raw?.extra) ? raw.extra : {},
});

/** Joins a backup with this device: finished episodes and words from both, this device first. Same backup twice changes nothing. */
export function mergeCity(local, incoming) {
  const a = cleanCity(local);
  const b = cleanCity(incoming);
  const out = {
    ...a,
    bands: { ...a.bands },
    words: { ...b.words, ...a.words },
    shown: [...new Set([...a.shown, ...b.shown])],
    home: a.home || b.home,
    pin: { ...b.pin, ...a.pin },
    extra: { ...b.extra, ...a.extra },
  };
  for (const [band, theirs] of Object.entries(b.bands)) {
    const mine = a.bands[band];
    if (!isObject(theirs)) continue;
    const starts = [mine?.start, theirs.start].filter(Boolean).sort();
    out.bands[band] = {
      ...theirs,
      ...mine,
      start: starts[0] || "",
      done: { ...(isObject(theirs.done) ? theirs.done : {}), ...(mine?.done || {}) },
    };
  }
  for (const k of Object.keys(out.words)) {
    const x = a.words[k] || b.words[k];
    const y = b.words[k] || x;
    if (!isObject(x) || !isObject(y)) {
      delete out.words[k];
      continue;
    }
    const recall = [
      ...new Map([...(y.recall || []), ...(x.recall || [])].map((r) => [r.t, r])).values(),
    ].sort((p, q) => String(p.t).localeCompare(String(q.t)));
    out.words[k] = {
      ...x,
      used: [...new Set([...(x.used || []), ...(y.used || [])])].sort(),
      recall,
    };
  }
  return out;
}
export const validCity = (v) => isObject(v) && v.v === 1 && isObject(v.bands) && isObject(v.words);
const isProgressKey = (key) =>
  /^(?:g(?:K|1|2-3|3-5):)?(?:Listening|Reading|Speaking|Writing|Model-Test):[ABC]$/.test(
    key.slice(PREFIX.length + 1),
  );

/** Keep each existing activity intact. Import only activities absent on this device.
 * No timestamp comparison: older lab versions did not timestamp every edit.
 */
function mergeRecord(local, incoming) {
  const localIds = new Set([
    ...(local.complete || []),
    ...RECORD_MAPS.flatMap((map) => Object.keys(local[map] || {})),
  ]);
  const merged = { ...incoming, ...local };
  for (const map of RECORD_MAPS) {
    merged[map] = Object.fromEntries([
      ...Object.entries(incoming[map] || {}).filter(([id]) => !localIds.has(id)),
      ...Object.entries(local[map] || {}),
    ]);
  }
  merged.complete = [
    ...new Set([
      ...(local.complete || []),
      ...(incoming.complete || []).filter((id) => !localIds.has(id)),
    ]),
  ];
  return merged;
}

/** Science Lab: per band and case, this device's work wins; the backup only fills cases this device has not started. */
function mergeScienceLab(local, incoming) {
  const bands = { ...(incoming.bands || {}) };
  for (const [band, localBand] of Object.entries(local.bands || {})) {
    const inBand = isObject(bands[band]) ? bands[band] : {};
    bands[band] = {
      ...inBand,
      ...localBand,
      cases: { ...(inBand.cases || {}), ...(localBand?.cases || {}) },
    };
  }
  return { ...incoming, ...local, bands };
}

/** Shared by Passport and site Save/Resume. Validate before changing any storage. */
export function importProgressData(data) {
  if (!isObject(data)) throw new Error("That backup does not contain valid progress.");
  const writes = [];
  for (const [key, value] of Object.entries(data)) {
    if (!key.startsWith(`${PREFIX}:`) || typeof value !== "string") continue;
    const suffix = key.slice(PREFIX.length + 1);
    const progress = isProgressKey(key);
    if (
      !progress &&
      !/^(?:sequence|bridgeCity|prefs|studentName|pathway|ledger|studio|games|journey|readingRoom|science-lab|units|craft|sor|subjectReading|vocabCurriculum|vocabAcademy|word-encounters|tlp_lab_v2|cycle|test:[a-zA-Z0-9_-]+|language-studio:[a-zA-Z0-9_-]+)$/.test(
        suffix,
      )
    )
      continue;
    const current = storage.get(key);
    if (suffix === "sequence") {
      const incoming = safeJson(value, null);
      if (!isObject(incoming) || incoming.v !== 1 || !isObject(incoming.bands))
        throw new Error("That backup has an invalid learning path. Nothing was loaded.");
      const merged = JSON.stringify(mergeSequence(safeJson(current, null), incoming));
      if (merged !== current) writes.push([key, merged]);
      continue;
    }
    if (suffix === "sor" || suffix === "subjectReading" || suffix === "vocabCurriculum") {
      const incoming = safeJson(value, null);
      const collection = suffix === "subjectReading" ? "readings" : "lessons";
      if (
        !isObject(incoming) ||
        (suffix !== "sor" && incoming.v !== 1) ||
        (suffix !== "sor" && !isObject(incoming[collection])) ||
        (suffix === "sor" && Object.values(incoming).some((row) => !isObject(row) && row !== 1))
      )
        throw new Error("That backup has an invalid literacy record. Nothing was loaded.");
      const local = current === null ? null : safeJson(current, null);
      if (current !== null && !isObject(local)) continue;
      let merged;
      if (suffix === "vocabCurriculum") {
        const old = cleanVocabularyProgress(local);
        const fresh = cleanVocabularyProgress(incoming);
        merged = cleanVocabularyProgress({ v: 1, lessons: { ...fresh.lessons, ...old.lessons } });
      } else if (suffix === "subjectReading") {
        merged = { v: 1, readings: { ...incoming.readings, ...(local?.readings || {}) } };
      } else {
        merged = { ...incoming, ...(local || {}) };
      }
      const serialized = JSON.stringify(merged);
      if (serialized !== current) writes.push([key, serialized]);
      continue;
    }
    if (suffix === "bridgeCity") {
      // Bridge City (src/bridge-city/merge.js): finished episodes and word cards from both copies, this device first.
      const incoming = safeJson(value, null);
      if (!validCity(incoming))
        throw new Error("That backup has an invalid Bridge City record. Nothing was loaded.");
      const merged = JSON.stringify(mergeCity(safeJson(current, null), incoming));
      if (merged !== current) writes.push([key, merged]);
      continue;
    }
    if (suffix === "word-encounters") {
      // Language Lens word record (src/lang/word-encounters.js): larger counter per word, union of tested dates.
      // Importing the same backup twice changes nothing.
      const incoming = safeJson(value, null);
      if (!isObject(incoming) || incoming.v !== 1 || !isObject(incoming.words))
        throw new Error("That backup has an invalid word record. Nothing was loaded.");
      const local = current === null ? null : safeJson(current, null);
      if (current !== null && !isObject(local)) continue;
      const merged = mergeWords(local, incoming);
      const canonical = (v) =>
        JSON.stringify(Object.entries(v.words).sort(([a], [b]) => (a < b ? -1 : 1)));
      if (local === null || canonical(merged) !== canonical(cleanWords(local)))
        writes.push([key, JSON.stringify(merged)]);
      continue;
    }
    if (suffix === "vocabAcademy") {
      // Vocabulary Academy (src/vocab-academy/model.js): per word the more recently updated record wins, lessons done on
      // either device stay done, and unknown keys on this device are kept. Importing the same backup twice changes nothing.
      const incoming = safeJson(value, null);
      if (!isObject(incoming) || incoming.v !== 1 || !isObject(incoming.words))
        throw new Error(
          "That backup has an invalid Vocabulary Academy record. Nothing was loaded.",
        );
      const local = current === null ? null : safeJson(current, null);
      if (current !== null && !isObject(local)) continue;
      const merged = mergeAcademyProgress(local, incoming);
      const canonical = (v) =>
        JSON.stringify(v, (_, x) =>
          isObject(x)
            ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1)))
            : x,
        );
      if (local === null || canonical(merged) !== canonical(cleanAcademyProgress(local)))
        writes.push([key, JSON.stringify(merged)]);
      continue;
    }
    if (
      suffix === "ledger" ||
      suffix === "studio" ||
      suffix === "games" ||
      suffix === "journey" ||
      suffix === "readingRoom"
    ) {
      const incoming = safeJson(value, null);
      if (
        !isObject(incoming) ||
        (suffix === "ledger" && !Array.isArray(incoming.entries)) ||
        (suffix === "studio" && !validStudio(incoming)) ||
        (suffix === "games" && !validGames(incoming)) ||
        (suffix === "journey" && !validJourney(incoming)) ||
        (suffix === "readingRoom" &&
          (incoming.schema !== 1 ||
            !isObject(incoming.lessons) ||
            !isObject(incoming.annotations) ||
            !Array.isArray(incoming.recent) ||
            !Array.isArray(incoming.words) ||
            !Array.isArray(incoming.bookmarks)))
      )
        throw new Error("That backup has an invalid practice record. Nothing was loaded.");
      if (current === null) {
        writes.push([key, value]);
        continue;
      }
      const local = safeJson(current, null);
      if (!isObject(local)) continue;
      const mergedData =
        suffix === "ledger"
          ? mergeLedgers({ entries: local.entries || [] }, incoming)
          : suffix === "studio"
            ? mergeStudio(local, incoming)
            : suffix === "games"
              ? mergeGames(local, incoming)
              : suffix === "journey"
                ? mergeJourney(local, incoming)
                : {
                    ...incoming,
                    ...local,
                    recent: [
                      ...new Map(
                        [...(incoming.recent || []), ...(local.recent || [])].map((x) => [
                          `${x.id}:${x.at}`,
                          x,
                        ]),
                      ).values(),
                    ].slice(-30),
                    bookmarks: [
                      ...new Set([...(incoming.bookmarks || []), ...(local.bookmarks || [])]),
                    ],
                    annotations: { ...(incoming.annotations || {}), ...(local.annotations || {}) },
                    words: [
                      ...new Map(
                        [...(incoming.words || []), ...(local.words || [])].map((x) => [
                          x.id || `${x.term}:${x.context}`,
                          x,
                        ]),
                      ).values(),
                    ].slice(-200),
                    lessons: Object.fromEntries(
                      Object.entries({ ...(incoming.lessons || {}), ...(local.lessons || {}) }).map(
                        ([id, state]) => [id, { ...state, ...(local.lessons?.[id] || {}) }],
                      ),
                    ),
                  };
      const merged = JSON.stringify(mergedData);
      if (merged !== current) writes.push([key, merged]);
      continue;
    }
    if (suffix === "tlp_lab_v2") {
      // Language Lab v2 events: validate (after migration) before touching storage, then union with this device's.
      const incoming = safeJson(value, null);
      if (!isObject(incoming) || !Array.isArray(incoming.events))
        throw new Error("That backup has an invalid Language Lab record. Nothing was loaded.");
      const local = current === null ? null : safeJson(current, null);
      const merged = JSON.stringify(mergeLab(local, incoming));
      if (merged !== current) writes.push([key, merged]);
      continue;
    }
    if (suffix === "units") {
      // Thematic units: per unit, this device's work wins; the backup only fills units this device has not started.
      const incoming = safeJson(value, null);
      if (!isObject(incoming) || incoming.v !== 1 || !isObject(incoming.units))
        throw new Error("That backup has an invalid Units record. Nothing was loaded.");
      const local = current === null ? null : safeJson(current, null);
      if (current !== null && !isObject(local)) continue;
      const merged = JSON.stringify(
        local
          ? { ...incoming, ...local, units: { ...incoming.units, ...(local.units || {}) } }
          : incoming,
      );
      if (merged !== current) writes.push([key, merged]);
      continue;
    }
    if (suffix === "cycle") {
      // Learning Cycle lessons: per lesson, this device's work wins; the backup fills lessons not started here.
      const incoming = safeJson(value, null);
      if (!isObject(incoming) || incoming.v !== 1 || !isObject(incoming.lessons))
        throw new Error("That backup has an invalid Learning Cycle record. Nothing was loaded.");
      const local = current === null ? null : safeJson(current, null);
      if (current !== null && !isObject(local)) continue;
      const merged = JSON.stringify(
        local
          ? {
              v: 1,
              alias: local.alias || incoming.alias || "",
              lessons: { ...incoming.lessons, ...(local.lessons || {}) },
            }
          : incoming,
      );
      if (merged !== current) writes.push([key, merged]);
      continue;
    }
    if (suffix === "science-lab") {
      const incoming = safeJson(value, null);
      if (!isObject(incoming) || incoming.v !== 1 || !isObject(incoming.bands))
        throw new Error("That backup has an invalid Science Lab record. Nothing was loaded.");
      const local = current === null ? null : safeJson(current, null);
      if (current !== null && !isObject(local)) continue;
      const merged = JSON.stringify(local ? mergeScienceLab(local, incoming) : incoming);
      if (merged !== current) writes.push([key, merged]);
      continue;
    }
    if (progress || suffix === "prefs" || suffix.startsWith("test:")) {
      const incoming = safeJson(value, null);
      if (!isObject(incoming))
        throw new Error("That backup has an invalid progress record. Nothing was loaded.");
      if (
        progress &&
        ((incoming.complete !== undefined &&
          (!Array.isArray(incoming.complete) ||
            incoming.complete.some((id) => typeof id !== "string"))) ||
          RECORD_MAPS.some((map) => incoming[map] !== undefined && !isObject(incoming[map])))
      ) {
        throw new Error("That backup has an invalid activity record. Nothing was loaded.");
      }
      if (current !== null) {
        const local = safeJson(current, null);
        // Unreadable local data must also be preserved, not silently replaced.
        if (!progress || !isObject(local)) continue;
        const merged = JSON.stringify(mergeRecord(local, incoming));
        if (merged !== current) writes.push([key, merged]);
        continue;
      }
    } else if (current !== null) continue;
    writes.push([key, value]);
  }
  for (const [key, value] of writes) storage.set(key, value);
  return writes.length;
}

export function importCode(code) {
  let parsed;
  try {
    const text = String(code || "").trim();
    if (!text.startsWith("ACCESS1.")) throw new Error();
    parsed = JSON.parse(decodeURIComponent(escape(atob(text.slice(8)))));
  } catch {
    throw new Error("That code is not a progress code. Paste the full ACCESS1 code.");
  }
  if (!parsed || parsed.v !== 1) throw new Error("That code is not a progress code.");
  return importProgressData(parsed.data);
}
// Learner-written text kept outside the progress prefix: listening notes and the evidence notebook.
const LEARNER_TEXT_PREFIXES = [
  "accessPracticeLab:listenNotes:v1:",
  "accessPracticeLab:evidenceNotebook:v1",
];
export function clearAll() {
  for (const key of storage.keys()) {
    if (key.startsWith(`${PREFIX}:`) || LEARNER_TEXT_PREFIXES.some((p) => key.startsWith(p)))
      storage.remove(key);
  }
}

// Learning path backup normalization belongs to the shared progress boundary.
const SEQUENCE_UNIT_IDS = [
  "belong",
  "describe",
  "sequence",
  "main-idea",
  "compare",
  "cause",
  "evidence",
  "argue",
];
const sequenceObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const sequenceText = (v, max = 12000) => (typeof v === "string" ? v.slice(0, max) : "");
const sequenceLessonKey = (unit, week) => `${unit}:${week}`;

export function cleanLesson(value) {
  if (!sequenceObject(value)) value = {};
  const checks = {};
  for (const d of ["listening", "reading"]) {
    const v = value.checks?.[d];
    if (sequenceObject(v) && Number.isInteger(v.choice) && v.choice >= 0 && v.choice <= 5)
      checks[d] = {
        choice: v.choice,
        correct: v.correct === true,
        attempted: v.attempted === true,
      };
  }
  return {
    step: [1, 2, 3, 4].includes(value.step) ? value.step : 1,
    checks,
    draft: sequenceText(value.draft),
    spoken: value.spoken === true,
    reviewed: Array.isArray(value.reviewed)
      ? [...new Set(value.reviewed.filter((n) => [0, 1, 2].includes(n)))]
      : [],
    helpUsed: value.helpUsed === true,
    familyTalk: value.familyTalk === true,
    completedAt: sequenceText(value.completedAt, 40),
    updatedAt: sequenceText(value.updatedAt, 40),
  };
}

export function cleanSequence(value) {
  const out = { v: 1, bands: {} };
  if (!sequenceObject(value) || value.v !== 1 || !sequenceObject(value.bands)) return out;
  for (const [band, data] of Object.entries(value.bands)) {
    if (!["K", "1", "2-3", "3-5", "6-8"].includes(band) || !sequenceObject(data)) continue;
    const lessons = {};
    for (const [key, lesson] of Object.entries(sequenceObject(data.lessons) ? data.lessons : {})) {
      const [unit, week] = key.split(":");
      if (
        SEQUENCE_UNIT_IDS.includes(unit) &&
        /^[1-4]$/.test(week) &&
        key === sequenceLessonKey(unit, week)
      )
        lessons[key] = cleanLesson(lesson);
    }
    const p = sequenceObject(data.plan) ? data.plan : {};
    const plan = {
      unit: SEQUENCE_UNIT_IDS.includes(p.unit) ? p.unit : "",
      week: [1, 2, 3, 4].includes(p.week) ? p.week : 1,
      focus: ["Listening", "Reading", "Speaking", "Writing"].includes(p.focus) ? p.focus : "",
      support: ["scaffold", "guided", "independent"].includes(p.support) ? p.support : "guided",
    };
    out.bands[band] = { lessons, plan };
  }
  return out;
}

/** An existing local response wins; only absent lessons are restored from a backup. */
export function mergeSequence(local, incoming) {
  const a = cleanSequence(local),
    b = cleanSequence(incoming);
  for (const [band, data] of Object.entries(a.bands))
    b.bands[band] = {
      plan: data.plan,
      lessons: { ...(b.bands[band]?.lessons || {}), ...data.lessons },
    };
  return b;
}

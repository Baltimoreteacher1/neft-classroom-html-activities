// Content loader. Everything the lab shows comes from content/*.json; files are
// fetched lazily (a student opening one Speaking activity downloads one domain
// file, not 1 MB of everything) and revalidated on each load (`no-cache`), so a
// deploy is picked up immediately without a hard refresh.
import { CONTENT_BANDS } from "./bands.js";
import { BASE, bandOfId } from "./util.js";
import { CONTENT_BAND_ORDER } from "./grade-bands.js";

const cache = new Map();

async function getJson(path) {
  if (!cache.has(path)) {
    const p = fetch(`${BASE}/content/${path}`, { cache: "no-cache" }).then((r) => {
      if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`);
      return r.json();
    });
    cache.set(path, p);
    p.catch(() => cache.delete(path));
  }
  return cache.get(path);
}

export const loadIndex = () => getJson("index.json");
/** Subject pages (/subjects): practice, words and Math Literacy skills per band and subject (tools/generate-lp-subjects.mjs). */
export const loadSubjects = () => getJson("subjects-index.json");
/** Access Prep skill builders (content/prep/<slug>.json: sets keyed by "3-5" and "6-8"). */
export const loadPrep = (slug) => getJson(`prep/${slug}.json`);
/** TWR sets (content/twr/<band>/<strategy>.json: { sets: [3 sets] }). */
export const loadTwr = (band, slug) => getJson(`twr/${band}/${slug}.json`);
/** One BCPSS unit's TWR pack (content/twr/units/<unitId>.json, tools/build-twr-unit-sets.mjs): its lessons and sets. */
export const loadTwrUnit = (unitId) =>
  /^g(?:k|[1-8])-(?:ela|math|sci|ss)-u\d+$/.test(unitId || "")
    ? getJson(`twr/units/${unitId}.json`)
    : Promise.reject(new Error("not a unit"));
/** The band's tap-a-word glossary (built by tools/build-twr-glossary.mjs). */
export const loadTwrGlossary = (band) => getJson(`twr/${band}/glossary.json`);
/** Daily warm-up sets: "early" holds tiers K-1 and 2-3, "upper" holds 3-5 and 6-8 (60 days each). */
export const loadWarmup = (file) => getJson(`warmup-${file === "early" ? "early" : "upper"}.json`);
/** Language Choice Boards and Talk Table cards (src/lang/boards.js): keyed by content band, then Key Language Use. */
export const loadChoiceBoards = () => getJson("choice-boards.json");
export const loadTalkTable = () => getJson("talk-table.json");
export const loadShared = () => getJson("shared.json");
export const loadRoad = () => getJson("road.json").catch(() => ({}));
export const loadFamily = () => getJson("family.json").catch(() => null);
export const loadFamilyCoach = () => getJson("family-coach.json").catch(() => null);
export const loadFamilyHelp = () => getJson("family-help.json").catch(() => null);
/** Spanish skill goals and directions by activity id (content/es-guide.json). */
export const loadEsGuide = () => getJson("es-guide.json").then((d) => d.activities || {}).catch(() => ({}));
/** Spanish for activity feedback and language-focus tags, keyed by the exact English string (es-strings.json). */
export const loadEsStrings = () => getJson("es-strings.json").then((d) => d.strings || {}).catch(() => ({}));
export const loadGlossary = () => getJson("glossary.json").catch(() => null);
/** Skill mini-lessons for the lesson frame (content/lesson-learn.json). A failed load leaves the frame without them. */
/** Which activities use a richer interaction (src/engage/items/present.js). Read only while engage_interactions is on. */
export const loadInteractions = () => getJson("interactions.json").catch(() => null);
export const loadLessonLearn = () => getJson("lesson-learn.json").catch(() => null);
export const loadStudioIndex = async () => (await loadIndex()).studio || { speaking: [], writing: [], missions: [], patterns: [] };
export const loadSpeakingTasks = () => getJson("studio/speaking.json");
export const loadWritingTasks = () => getJson("studio/writing.json");
export const loadExemplars = async () => {
  const [s, w] = await Promise.all([getJson("studio/exemplars-speaking.json"), getJson("studio/exemplars-writing.json")]);
  return [...(s.exemplars || []), ...(w.exemplars || [])];
};
export const loadBlueprint = () => getJson("blueprints.json");
export const loadAlignment = () => getJson("alignment-index.json");
export const loadReadingRoomLessons = () => getJson("reading-room/lessons.json");
export const loadReadingAdventures = () => getJson("reading-room/adventures.json");
/** Reading X-Ray lens annotations, keyed by Reading Room lesson id (src/lang/reading-xray.js validates them). */
export const loadReadingXray = () => getJson("reading-room/xray.json");
export const loadReadingStrategies = () => getJson("reading-room/strategy-lessons.json");
export const loadLadder = () => getJson("ladder/passages.json");
export const loadGrammar = () => getJson("grammar/packs.json");
/** One grade group of the K-8 grammar program: "k-2", "3-5" or "6-8". */
export const loadGrammarProgram = (file) => getJson(`grammar/program/${file}.json`);
export const loadLadderLevels = () => getJson("ladder/leveled.json").then((d) => d.passages || {});
export const getEvidenceSentences = () => getJson("studio/evidence-sentences.json");
export const loadPuzzles = () => getJson("puzzles/puzzles.json");
export const loadWorlds = () => getJson("worlds.json");
export const loadPatterns = () => getJson("detective/patterns.json");
export const loadGoalBank = () => getJson("goal-bank.json");
export const loadMission = (id) => getJson(`missions/${encodeURIComponent(id)}.json`);
export const loadTest = (id) => getJson(`tests/${encodeURIComponent(id)}.json`);
/** One WIDA Practice Tests content file (the hub needs a task count before it opens a test), same cache rule as a form. */
export const loadWidaDomain = (cluster, domain) =>
  getJson(`wida/${encodeURIComponent(cluster)}/${encodeURIComponent(domain)}.json`);

/** A WIDA Practice Tests form, one per ACCESS grade-level cluster (WIDA-PRACTICE.md). */
export async function loadWidaForm(cluster) {
  const c = encodeURIComponent(cluster);
  const [form, listening, reading, speaking, writing] = await Promise.all(
    ["form", "listening", "reading", "speaking", "writing"].map((f) => getJson(`wida/${c}/${f}.json`)),
  );
  return { ...form, listening, reading, speaking, writing };
}

/** Activities in teaching order: category strands first, then any unlisted ones.
 *  Mirrors tools/lib/access-lab-content.mjs orderedActivities(), which orders the index. */
export function ordered(level) {
  const list = level?.activities || [];
  const byId = new Map(list.map((a) => [a.id, a]));
  const seen = new Set();
  const out = [];
  for (const c of level?.categories || [])
    for (const id of c.activityIds || [])
      if (byId.has(id) && !seen.has(id)) {
        seen.add(id);
        out.push(byId.get(id));
      }
  for (const a of list) if (!seen.has(a.id)) out.push(a);
  return out;
}

export async function loadDomain(band, domain) {
  const data = await getJson(`g${band}/${encodeURIComponent(domain)}.json`);
  return data;
}

/** Bands that actually ship content, youngest first (the order lives in grade-bands.js). */
export async function availableBands() {
  const index = await loadIndex();
  return CONTENT_BANDS.filter((b) => index.bands[b]);
  return CONTENT_BAND_ORDER.filter((b) => index.bands[b]);
}

/** Domains for a band from the index (no domain fetch). */
export async function bandDomains(band) {
  const index = await loadIndex();
  return index.bands[band]?.domains || {};
}

/** Look an activity up by id, using the index to find its file. */
export async function findActivity(id, hint = {}) {
  const index = await loadIndex();
  const band = hint.band || bandOfId(id);
  const domains = index.bands[band]?.domains || {};
  const order = hint.domain ? [hint.domain, ...Object.keys(domains)] : Object.keys(domains);
  for (const domain of order) {
    const levels = domains[domain]?.levels || {};
    for (const [level, L] of Object.entries(levels)) {
      if (L.activities.some((row) => row[0] === id)) {
        const data = await loadDomain(band, domain);
        const list = ordered(data.levels[level]);
        return { band, domain, level, data, list, activity: list.find((a) => a.id === id) };
      }
    }
  }
  return null;
}

/** All index rows for a band as flat records. */
export async function bandRows(band) {
  const domains = await bandDomains(band);
  const rows = [];
  for (const [domain, d] of Object.entries(domains))
    for (const [level, L] of Object.entries(d.levels))
      for (const [id, title, type, skill, minutes, grades] of L.activities)
        rows.push({ band, domain, level, id, title, type, skill, minutes, grades });
  return rows;
}
/** Thematic units for a band ("6-8" or "3-5"): content/units/g<band>.json. */
export const loadUnits = (band) => getJson(`units/g${band}.json`).catch(() => null);
export const loadPublisherJourney = () => getJson("publisher/journey.json");
export const loadPublisherEvidence = () => getJson("publisher/demo-evidence.json");

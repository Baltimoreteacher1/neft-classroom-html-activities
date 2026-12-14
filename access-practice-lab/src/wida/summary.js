// The practice summary a student can export for a teacher: levels, routes, tallies, ratings and
// typed writing. No name, no audio and no device identifier. One file format for the Teacher Hub's
// local class rollup (access-teacher/wida-practice-panel.js).
import { keyUseBreakdown, levelBreakdown } from "./analysis.js";
import {
  DOMAINS,
  composites,
  isCorrect,
  levelsFor,
  routeForRecord,
  speakingTasks,
  standardBreakdown,
  tierFor,
  writingTasks,
} from "./engine.js";

export const SUMMARY_APP = "wida-practice";
export const SUMMARY_VERSION = 1;

const plain = (s) =>
  String(s || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const wordCount = (s) => (plain(s).match(/[\p{L}\p{N}'’-]+/gu) || []).length;

function answeredItems(form, rec, domain) {
  const route = routeForRecord(form, domain, rec);
  let right = 0;
  let total = 0;
  for (const folder of route.folders)
    for (const item of folder.items || []) {
      const answer = rec.domains?.[domain]?.answers?.[item.id];
      if (answer == null) continue;
      total += 1;
      if (isCorrect(item, answer)) right += 1;
    }
  return { right, total };
}

/**
 * A portable summary of one saved WIDA practice record.
 * `notes` says what the file does and does not contain, so a teacher reading the JSON is not misled.
 */
export function summaryFor(form, rec, cluster, { exportedAt = new Date().toISOString() } = {}) {
  const levels = levelsFor(form, rec);
  const tier = tierFor(levels, rec.tierOverride);
  const domains = {};
  for (const domain of DOMAINS) {
    const d = rec.domains?.[domain] || {};
    const tasks =
      domain === "speaking"
        ? speakingTasks(form, d.tier || tier).length
        : domain === "writing"
          ? writingTasks(form, d.tier || tier).length
          : 0;
    domains[domain] = {
      done: Boolean(d.done),
      level: levels[domain] ?? null,
      tier: d.tier || null,
      tasks,
      items: domain === "listening" || domain === "reading" ? answeredItems(form, rec, domain) : null,
      route:
        domain === "listening" || domain === "reading"
          ? routeForRecord(form, domain, rec).folders.map((f) => f.level)
          : [],
      ratings: { ...(d.ratings || {}) },
      ratingsBy: Object.keys(d.ratings || {}).length ? "student" : "",
      teacherRatings: { ...(d.teacherRatings || {}) },
    };
  }
  const writing = writingTasks(form, rec.domains?.writing?.tier || tier).map((t) => {
    const response = plain(rec.domains?.writing?.responses?.[t.id] || "");
    return { id: t.id, title: t.title, words: response ? wordCount(response) : 0, response };
  });
  return {
    app: SUMMARY_APP,
    version: SUMMARY_VERSION,
    cluster,
    code: rec.code || "",
    title: form.title,
    exportedAt,
    tier,
    levels,
    composites: composites(levels),
    domains,
    keyUses: keyUseBreakdown(form, rec),
    byLevel: levelBreakdown(form, rec),
    standards: standardBreakdown(form, rec),
    writing,
    notes:
      "Local practice estimate only, not an ACCESS score. No name, no audio and no device data. Writing text is included so a teacher can read it.",
  };
}

/** Check a dropped file before the Teacher Hub reads it. Returns the summary or null. */
export function readSummary(input) {
  const s = typeof input === "string" ? safeJson(input) : input;
  if (!s || typeof s !== "object" || s.app !== SUMMARY_APP) return null;
  if (s.version !== SUMMARY_VERSION) return null;
  if (!s.cluster || typeof s.levels !== "object") return null;
  return s;
}

function safeJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

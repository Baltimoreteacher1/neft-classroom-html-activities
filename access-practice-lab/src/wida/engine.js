// WIDA Practice Tests engine: routing, tier assignment, practice level estimates and composites.
// Pure functions of a form (content/wida/<cluster>.json) and a saved record, so a reload resumes exactly and
// Node tests can drive it. Contract: access-practice-lab/WIDA-PRACTICE.md.
//
// Listening and Reading follow the ACCESS Online multistage design (2020–21 technical report): stages 1–2 are
// the two entry folders (Standard 1); after every folder the running estimate picks the next stage's folder:
// at or above 5.0 the C folder, at or below 2.5 the A folder, otherwise B. Listening has 8 stages, Reading 10;
// a student still at or below 2.5 two stages before the end stops there. Speaking and Writing use the tier
// the Listening and Reading estimates point to (Pre-A, A or B/C).

import { isEnhancedAnswered, isEnhancedCorrect, isEnhancedType } from "./interactions.js";

export const DOMAINS = ["listening", "reading", "speaking", "writing"];
export const ROUTED = ["listening", "reading"];
export const LEVEL_NAMES = {
  1: ["Entering", "Entrada"],
  2: ["Emerging", "Emergente"],
  3: ["Developing", "En desarrollo"],
  4: ["Expanding", "En expansión"],
  5: ["Bridging", "Puente"],
  6: ["Reaching", "Alcance"],
};
/** Published ACCESS composite weights (computed here from practice levels, not scale scores). */
export const COMPOSITES = {
  oral: { listening: 0.5, speaking: 0.5 },
  literacy: { reading: 0.5, writing: 0.5 },
  comprehension: { listening: 0.3, reading: 0.7 },
  overall: { listening: 0.15, speaking: 0.15, reading: 0.35, writing: 0.35 },
};
/** Running estimate at or above which the next folder is C, and at or below which it is A. */
export const ROUTE_HIGH = 5.0;
export const ROUTE_LOW = 2.5;
/** Comprehension-weighted Listening + Reading estimate above which Speaking and Writing use Tier B/C. */
export const TIER_CUT = 3.0;
/** Both Listening and Reading below this place Speaking in Pre-A. */
export const PRE_A_CUT = 2.0;

const round1 = (n) => Math.round(n * 10) / 10;

export function isCorrect(item, answer) {
  if (answer == null) return false;
  if (isEnhancedType(item.type)) return isEnhancedCorrect(item, answer);
  return answer === item.answer;
}

export function isAnswered(item, answer) {
  if (isEnhancedType(item.type)) return isEnhancedAnswered(item, answer);
  return typeof answer === "string" && answer.length > 0;
}

const folderById = (form, domain) => new Map(form[domain].folders.map((f) => [f.id, f]));
const pick = (form, domain, stage, level) =>
  form[domain].folders.filter((f) => f.stage === stage && (level ? f.level === level : true));
const allAnswered = (folders, answers) =>
  folders.every((f) => f.items.every((it) => isAnswered(it, answers[it.id])));
const outcomes = (folders, answers) =>
  folders.flatMap((f) =>
    f.items.map((it) => ({ level: it.targetLevel, right: isCorrect(it, answers[it.id]) })),
  );

/**
 * Practice proficiency level from item outcomes: the most likely ability on the 1.0–6.0 scale under a
 * one-parameter logistic model (item difficulty = its target level − 0.5), with a weak prior at 3.0 so all-right
 * or all-wrong runs stay on the scale. Returns null for no outcomes.
 */
export function estimateLevel(list) {
  if (!list.length) return null;
  let best = 1;
  let bestLp = -Infinity;
  for (let t = 1; t <= 6.0001; t += 0.05) {
    let lp = -((t - 3) ** 2) / (2 * 2.2 ** 2);
    for (const o of list) {
      const p = 1 / (1 + Math.exp(-1.7 * (t - (o.level - 0.5))));
      lp += Math.log(o.right ? p : 1 - p);
    }
    if (lp > bestLp) {
      bestLp = lp;
      best = t;
    }
  }
  return Math.min(6, Math.max(1, round1(best)));
}

export const nextLevel = (estimate) => (estimate >= ROUTE_HIGH ? "C" : estimate <= ROUTE_LOW ? "A" : "B");
const stageCount = (form, domain) => Math.max(...form[domain].folders.map((f) => f.stage));

/**
 * The folders a student takes in a routed domain, decided so far by their answers.
 * `{ folders, complete, stopped }`: complete once the last stage (or the early stop) is answered.
 */
export function routeFor(form, domain, answers = {}) {
  const last = stageCount(form, domain);
  const route = [];
  for (let stage = 1; stage <= last; stage += 1) {
    const here = pick(form, domain, stage);
    if (stage > 2) {
      const est = estimateLevel(outcomes(route, answers));
      if (stage === last - 1 && est <= ROUTE_LOW) return { folders: route, complete: true, stopped: true };
      const level = nextLevel(est);
      route.push(here.find((f) => f.level === level) || here[0]);
    } else route.push(here[0]);
    if (!allAnswered([route.at(-1)], answers)) return { folders: route, complete: false, stopped: false };
  }
  return { folders: route, complete: true, stopped: false };
}

/**
 * Quick Check (10 min) routing: stages 1, 3 and 5 only, so 3 folders / 9 items instead of the full test.
 * The thresholds sit lower than the full route's because three outcomes are all Quick Check has.
 */
export const QUICK_STAGES = [1, 3, 5];
export const QUICK_HIGH = 3.8;
export const QUICK_LOW = 2.0;

/**
 * The folders a student takes in a Quick Check for `domain`.
 * `{ folders, complete, stopped }` matches the exact shape of `routeFor()`.
 */
export function quickRouteFor(form, domain, answers = {}) {
  const route = [];
  for (let i = 0; i < QUICK_STAGES.length; i += 1) {
    const stage = QUICK_STAGES[i];
    const here = pick(form, domain, stage);
    if (!here.length) break;
    if (i === 0) {
      route.push(here.find((f) => f.level === "entry") || here[0]);
    } else {
      const est = estimateLevel(outcomes(route, answers));
      const level = est >= QUICK_HIGH ? "C" : est <= QUICK_LOW ? "A" : "B";
      route.push(here.find((f) => f.level === level) || here[0]);
    }
    if (!allAnswered([route.at(-1)], answers)) {
      return { folders: route, complete: false, stopped: false };
    }
  }
  return { folders: route, complete: route.length > 0, stopped: false };
}

/**
 * The route a saved record's domain really took. Quick Check is a short test, so a Quick Check record must not be
 * re-routed down the full 8–10 folder path when the report reads it back.
 */
export function routeForRecord(form, domain, rec = {}) {
  const d = rec?.domains?.[domain] || {};
  return d.mode === "quick"
    ? quickRouteFor(form, domain, d.answers || {})
    : routeFor(form, domain, d.answers || {});
}

/** Practice level for a routed domain (only items on the student's route count). */
export function routedLevel(form, domain, answers = {}, mode = "test") {
  const { folders } = mode === "quick" ? quickRouteFor(form, domain, answers) : routeFor(form, domain, answers);
  const answered = folders.flatMap((f) => f.items.filter((it) => isAnswered(it, answers[it.id])));
  if (!answered.length) return null;
  return estimateLevel(
    answered.map((it) => ({ level: it.targetLevel, right: isCorrect(it, answers[it.id]) })),
  );
}

/**
 * Tier for Speaking ("preA" | "A" | "BC") from Listening and Reading. A teacher's override wins; without
 * Listening or Reading results, Tier B/C. Writing has no Pre-A: use writingTier().
 */
export function tierFor(levels = {}, override = "") {
  if (["preA", "A", "BC"].includes(override)) return override;
  const { listening: l, reading: r } = levels;
  if (l == null && r == null) return "BC";
  if (l != null && r != null && l < PRE_A_CUT && r < PRE_A_CUT) return "preA";
  const comp = l == null ? r : r == null ? l : 0.3 * l + 0.7 * r;
  return comp > TIER_CUT ? "BC" : "A";
}
export const writingTier = (tier) => (tier === "BC" ? "BC" : "A");

const SPEAK_TIER = { preA: ["pl1"], A: ["pl1", "pl3"], BC: ["pl3", "pl5"] };
/** Speaking tasks for a tier: Pre-A the PL 1 task of each folder, A the PL 1 and PL 3, B/C the PL 3 and PL 5. */
export function speakingTasks(form, tier) {
  const want = SPEAK_TIER[tier] || SPEAK_TIER.BC;
  return form.speaking.folders.flatMap((f) => f.tasks.filter((t) => want.includes(t.level)).map((task) => ({ folder: f, task })));
}

export const writingTasks = (form, tier) => form.writing[writingTier(tier) === "A" ? "tierA" : "tierBC"];

/** Rated domain (Speaking/Writing): mean of the task ratings given so far. Pre-A caps at 2.0, Tier A at 4.0. */
export function ratedLevel(ratings = {}, taskIds = [], tier = "BC") {
  const got = taskIds.map((id) => Number(ratings[id])).filter((n) => n >= 1 && n <= 6);
  if (!got.length) return null;
  const mean = got.reduce((a, b) => a + b, 0) / got.length;
  return round1(Math.min(tier === "preA" ? 2 : tier === "A" ? 4 : 6, mean));
}

/** Composite practice levels; a composite appears only when all of its domains have a level. */
export function composites(levels = {}) {
  const out = {};
  for (const [name, w] of Object.entries(COMPOSITES)) {
    const keys = Object.keys(w);
    if (keys.every((k) => levels[k] != null))
      out[name] = round1(keys.reduce((s, k) => s + w[k] * levels[k], 0));
  }
  return out;
}

export const levelName = (n) => LEVEL_NAMES[Math.min(6, Math.max(1, Math.floor(n || 1)))];

/** Every level the record supports right now, by domain. */
export function levelsFor(form, rec = {}) {
  const d = rec.domains || {};
  const levels = {};
  for (const domain of ROUTED) {
    const v = routedLevel(form, domain, d[domain]?.answers || {}, d[domain]?.mode || "test");
    if (v != null && d[domain]?.done) levels[domain] = v;
  }
  const tier = tierFor(levels, rec.tierOverride);
  const sTier = d.speaking?.tier || tier;
  const wTier = writingTier(d.writing?.tier || tier);
  const s = ratedLevel(
    d.speaking?.ratings,
    speakingTasks(form, sTier).map((x) => x.task.id),
    sTier,
  );
  const w = ratedLevel(
    d.writing?.ratings,
    writingTasks(form, wTier).map((t) => t.id),
    wTier,
  );
  if (s != null) levels.speaking = s;
  if (w != null) levels.writing = w;
  return levels;
}

/** Per-standard tally of the routed items a student answered, for the report. */
export function standardBreakdown(form, rec = {}) {
  const rows = {};
  for (const domain of ROUTED) {
    const answers = rec.domains?.[domain]?.answers || {};
    for (const f of routeForRecord(form, domain, rec).folders)
      for (const it of f.items) {
        if (!isAnswered(it, answers[it.id])) continue;
        const key = `${domain}:${f.standard}`;
        rows[key] ||= { domain, standard: f.standard, right: 0, total: 0 };
        rows[key].total += 1;
        if (isCorrect(it, answers[it.id])) rows[key].right += 1;
      }
  }
  return Object.values(rows);
}

export { folderById };

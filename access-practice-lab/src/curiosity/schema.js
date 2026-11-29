// Curiosity Practice Loop — mission schema (curiosity-mission/1) and deterministic validator.
// Supports K-8 developmental experiences:
//   * K: picture-discovery (large illustrated scenes, audio-first, no reading/typing/dragging/mic required)
//   * 1-2: discovery-adventure (story scenes, sentence/sequence manipulatives, visual word banks, oral/text retell)
//   * 3-5: investigation-studio (informational texts, diagrams/maps/data, evidence boards, TWR frames, transfer)
//   * 6-8: curiosity-loop (Grades 6-8 pilot missions)
// Pure module (no DOM), so both browser previews and Node validation scripts use the exact same checks.
import { WIDA_LANGUAGE_EXPECTATIONS } from "../acc/wida/catalog.js";
import { SKILLS, validateSkillGraph } from "../lang/skill-graph.js";

export const CURIOSITY_SCHEMA = "curiosity-mission/1";
export const ALLOWED_DOMAINS = Object.freeze(["Listening", "Reading", "Speaking", "Writing"]);
export const ALLOWED_GRADES = Object.freeze(["K", "1", "2", "3", "4", "5", "6", "7", "8"]);
export const ALLOWED_BANDS = Object.freeze(["K", "1", "2-3", "3-5", "6-8"]);
export const ALLOWED_EXPERIENCE_MODES = Object.freeze([
  "picture-discovery",
  "discovery-adventure",
  "investigation-studio",
  "curiosity-loop",
]);
export const ALLOWED_COMPONENTS = Object.freeze([
  "source-reader",
  "source-listener",
  "picture-scene",
  "clue-buttons",
  "decision-check",
  "slot-board",
  "sentence-builder",
  "investigation-visual",
  "explain-composer",
  "revision-compare",
  "transfer-check",
]);
export const REQUIRED_STEPS = Object.freeze([
  "source",
  "decide",
  "build",
  "explain",
  "revise",
  "transfer",
]);

const WIDA_IDS = new Set(WIDA_LANGUAGE_EXPECTATIONS.map((e) => e.id));
const SKILL_IDS = new Set(SKILLS.map((s) => s.id));
const PROFICIENCY_CLAIM = /\b(WIDA level|ACCESS score|proficiency level|entering|emerging|developing|bridging|reaching|percentile|IQ|IEP|504|SPED|ELL level)\b/i;

const isPair = (v) =>
  Array.isArray(v) && v.length === 2 && v.every((s) => typeof s === "string" && s.trim().length > 0);
const isNonEmptyStr = (v) => typeof v === "string" && v.trim().length > 0;

/**
 * Evaluate a closed choice or slot placement against explicit accepted alternatives.
 * Never used for open spoken/written responses.
 */
export function evaluateClosedCheck(rule, value) {
  if (!rule || typeof rule !== "object") return { ok: false, reason: "invalid-rule" };
  if (rule.kind === "choice") {
    const accepted = Array.isArray(rule.accepted) ? rule.accepted : [];
    const ok = typeof value === "string" && accepted.includes(value);
    const misconception = !ok && rule.misconceptions?.[value] ? rule.misconceptions[value] : null;
    return { ok, misconception };
  }
  if (rule.kind === "slots") {
    const expected = rule.accepted || {};
    const entries = Object.entries(expected);
    if (!entries.length || !value || typeof value !== "object") {
      return { ok: false, matched: 0, total: entries.length, wrongIds: entries.map(([id]) => id) };
    }
    const wrongIds = [];
    for (const [itemId, validSlots] of entries) {
      const allowed = Array.isArray(validSlots) ? validSlots : [validSlots];
      if (!allowed.includes(value[itemId])) wrongIds.push(itemId);
    }
    return {
      ok: wrongIds.length === 0,
      matched: entries.length - wrongIds.length,
      total: entries.length,
      wrongIds,
    };
  }
  return { ok: false, reason: "unsupported-kind" };
}

/** Determine the developmental experience mode for a mission. */
export function experienceModeFor(mission) {
  if (mission?.experienceMode && ALLOWED_EXPERIENCE_MODES.includes(mission.experienceMode)) {
    return mission.experienceMode;
  }
  const g = String(mission?.grade || mission?.grades?.[0] || "6");
  if (g === "K") return "picture-discovery";
  if (g === "1" || g === "2") return "discovery-adventure";
  if (g === "3" || g === "4" || g === "5") return "investigation-studio";
  return "curiosity-loop";
}

/** Validate a single curiosity mission against curiosity-mission/1. Returns { ok, errors }. */
export function validateCuriosityMission(m) {
  const errors = [];
  const err = (msg) => errors.push(`${m?.id || "(unknown)"}: ${msg}`);

  if (!m || typeof m !== "object") return { ok: false, errors: ["mission must be an object"] };
  if (m.schema !== CURIOSITY_SCHEMA) err(`schema must be "${CURIOSITY_SCHEMA}"`);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(m.id || ""))) err("id must be kebab-case");
  if (!ALLOWED_BANDS.includes(m.band)) err(`band must be one of ${ALLOWED_BANDS.join(", ")} (got "${m.band}")`);
  if (!Array.isArray(m.grades) || !m.grades.length || !m.grades.every((g) => ALLOWED_GRADES.includes(String(g))))
    err("grades must list one or more of K, 1..8");
  if (m.experienceMode && !ALLOWED_EXPERIENCE_MODES.includes(m.experienceMode))
    err(`experienceMode "${m.experienceMode}" is invalid`);
  if (!Array.isArray(m.topicTags) || !m.topicTags.length) err("topicTags must be a non-empty array");
  if (!isPair(m.title)) err("title must be a bilingual [en, es] pair");
  if (!isPair(m.topicTitle)) err("topicTitle must be a bilingual [en, es] pair");
  if (!isPair(m.tagline)) err("tagline must be a bilingual [en, es] pair");
  if (!isPair(m.curiosityChip)) err("curiosityChip must be a bilingual [en, es] pair");
  if (!isPair(m.audience)) err("audience must be a bilingual [en, es] pair");
  if (!isPair(m.languageMove)) err("languageMove must be a bilingual [en, es] pair");

  // Skill graph alignment
  if (!SKILL_IDS.has(m.skillId)) err(`skillId "${m.skillId}" is not in SKILLS`);
  if (m.priorSkillId && !SKILL_IDS.has(m.priorSkillId)) err(`priorSkillId "${m.priorSkillId}" is not in SKILLS`);
  if (m.nextSkillId && !SKILL_IDS.has(m.nextSkillId)) err(`nextSkillId "${m.nextSkillId}" is not in SKILLS`);
  if (!isPair(m.skillRationale)) err("skillRationale must be a bilingual [en, es] pair");

  // WIDA reference (existing catalog IDs, no invented codes)
  if (!m.wida || typeof m.wida !== "object") {
    err("wida metadata is required");
  } else {
    if (!WIDA_IDS.has(m.wida.interpretiveId))
      err(`wida.interpretiveId "${m.wida.interpretiveId}" is not in WIDA_LANGUAGE_EXPECTATIONS`);
    if (!WIDA_IDS.has(m.wida.expressiveId))
      err(`wida.expressiveId "${m.wida.expressiveId}" is not in WIDA_LANGUAGE_EXPECTATIONS`);
  }

  // Interpretive + Expressive coverage
  if (!Array.isArray(m.domains) || !m.domains.every((d) => ALLOWED_DOMAINS.includes(d))) {
    err("domains must contain valid WIDA domains");
  } else {
    const hasInterpretive = m.domains.some((d) => d === "Listening" || d === "Reading");
    const hasExpressive = m.domains.some((d) => d === "Speaking" || d === "Writing");
    if (!hasInterpretive) err("must include at least one interpretive domain (Listening or Reading)");
    if (!hasExpressive) err("must include at least one expressive domain (Speaking or Writing)");
  }

  // Allowlisted components
  if (!Array.isArray(m.components) || !m.components.length || !m.components.every((c) => ALLOWED_COMPONENTS.includes(c)))
    err("components must only use ALLOWED_COMPONENTS");

  // Authored prompt, state, scaffold, and transfer IDs
  if (!isNonEmptyStr(m.promptId)) err("promptId is required");
  if (!Array.isArray(m.stateIds) || m.stateIds.length < 3) err("stateIds must declare at least 3 authored state IDs");
  if (!Array.isArray(m.scaffoldIds) || m.scaffoldIds.length < 2) err("scaffoldIds must declare at least 2 authored scaffold IDs");
  if (!isNonEmptyStr(m.transferTaskId)) err("transferTaskId is required");
  if (!isPair(m.textAlternative)) err("textAlternative must be a bilingual [en, es] pair");

  // Source step (at least 3 inspectable clues/hotspots)
  if (!m.source || !Array.isArray(m.source.clues) || m.source.clues.length < 3) {
    err("source must include at least 3 inspectable clues");
  } else {
    for (const c of m.source.clues) {
      if (!isNonEmptyStr(c.id) || !isNonEmptyStr(c.label) || !isNonEmptyStr(c.detail))
        err(`source clue "${c?.id || "?"}" missing id, label, or detail`);
    }
  }

  // Decision step + coaching ladder
  if (!m.decide?.checkRule || m.decide.checkRule.kind !== "choice" || !m.decide.checkRule.accepted?.length) {
    err("decide.checkRule must be a choice rule with explicit accepted alternatives");
  }
  if (!m.decide?.coach || !isPair(m.decide.coach.noticePrompt) || !isPair(m.decide.coach.hint) || !isPair(m.decide.coach.scaffold) || !isPair(m.decide.coach.workedContrast)) {
    err("decide.coach must include bilingual noticePrompt, hint, scaffold, and workedContrast");
  }

  // Manipulable build step
  if (!m.build?.slots?.length || !m.build?.items?.length || m.build?.checkRule?.kind !== "slots") {
    err("build must include slots, items, and a slots checkRule");
  }
  if (!m.build?.coach || !isPair(m.build.coach.noticePrompt) || !isPair(m.build.coach.hint) || !isPair(m.build.coach.scaffold) || !isPair(m.build.coach.workedContrast)) {
    err("build.coach must include bilingual noticePrompt, hint, scaffold, and workedContrast");
  }

  // Explain + Revise
  const isK = m.grades?.includes("K") && m.grades.length === 1;
  const minChecklist = isK ? 2 : 3;
  if (!m.explain || !Array.isArray(m.explain.checklist) || m.explain.checklist.length < minChecklist)
    err(`explain must include at least ${minChecklist} criterion-based checklist items`);
  if (!m.explain?.scaffolds?.frames?.length || !m.explain?.scaffolds?.wordBank?.length)
    err("explain.scaffolds must include frames and wordBank");
  if (!m.revise || !isPair(m.revise.prompt)) err("revise.prompt must be bilingual");

  // Transfer step
  if (!m.transfer || m.transfer.id !== m.transferTaskId) err("transfer.id must match transferTaskId");
  if (!m.transfer?.checkRule || m.transfer.checkRule.kind !== "choice" || !m.transfer.checkRule.accepted?.length)
    err("transfer.checkRule must be a choice rule with explicit accepted alternatives");
  if (!m.transfer?.coach || !isPair(m.transfer.coach.noticePrompt) || !isPair(m.transfer.coach.hint))
    err("transfer.coach must include bilingual noticePrompt and hint");

  // Family copy (EN + ES, no proficiency claims)
  const fc = m.familyCopy;
  if (!fc || !isPair(fc.practiced) || !isPair(fc.revised) || !isPair(fc.languageMove) || !isPair(fc.question) || !isPair(fc.offScreen)) {
    err("familyCopy must include bilingual practiced, revised, languageMove, question, and offScreen");
  }

  // No proficiency / score / disability labels anywhere in authored copy
  const serialized = JSON.stringify(m);
  const badMatch = serialized.match(PROFICIENCY_CLAIM);
  if (badMatch) err(`forbidden proficiency/score/label wording found: "${badMatch[0]}"`);

  return { ok: errors.length === 0, errors };
}

/** Validate the full mission set plus the underlying skill graph. */
export function validateCuriosityMissions(missions = []) {
  const errors = [];
  const graphCheck = validateSkillGraph();
  if (!graphCheck.ok) errors.push(...graphCheck.errors.map((e) => `skill-graph: ${e}`));

  const seenIds = new Set();
  const seenTransfers = new Set();
  const domainsCovered = new Set();
  const byGrade = {};

  for (const m of missions) {
    const res = validateCuriosityMission(m);
    if (!res.ok) errors.push(...res.errors);
    if (seenIds.has(m.id)) errors.push(`duplicate mission id "${m.id}"`);
    seenIds.add(m.id);
    if (m.transferTaskId) {
      if (seenTransfers.has(m.transferTaskId)) errors.push(`duplicate transferTaskId "${m.transferTaskId}"`);
      seenTransfers.add(m.transferTaskId);
    }
    for (const d of m.domains || []) domainsCovered.add(d);
    for (const g of m.grades || []) {
      byGrade[g] = (byGrade[g] || 0) + 1;
    }
  }

  for (const d of ALLOWED_DOMAINS) {
    if (!domainsCovered.has(d)) errors.push(`mission set must cover all 4 language domains; missing ${d}`);
  }

  return { ok: errors.length === 0, errors, count: missions.length, domains: [...domainsCovered], byGrade };
}

// Future Language Lab — Adaptive Language Intelligence, Persistence & Private Language Passport
//
// Transparent, interpretable decision rules:
//   - Never infers a formal WIDA score from platform interactions.
//   - Represents unassessed skills as "unassessed", never as weak.
//   - Separates spoken vs written evidence and independent vs scaffolded performance.
//   - Adapts linguistic support (Tier 1 -> Tier 2 -> Tier 3) while preserving grade-level cognitive demand.
//   - Stored strictly on-device via lab storage (no uploads, no student PII).

import { safeJson, storage } from "../util.js";
import { KEY_LANGUAGE_USES } from "./schema.js";

export const STORAGE_KEY = "accessPracticeLab:v1:futureLanguage";
const SCHEMA_VERSION = 1;

function emptyState() {
  return {
    version: SCHEMA_VERSION,
    activeMissionId: "",
    activeDrafts: {}, // missionId -> { step, draft, revisedDraft, transferDraft, simVars, sceneChoices, dialogueTurn, supportTier }
    evidence: [], // [{ missionId, system, band, klu, modality, supportTier, contentScore, languageScore, revised, transferred, initialDraft, revisedDraft, transferResponse, at }]
  };
}

/** A mission counts as finished after its transfer task, or after a listen-loop brief (`finished`, loop-engine.js). */
export const isFinished = (entry) => Boolean(entry?.transferred || entry?.finished);

export function loadFutureState(read = (k) => storage.get(k)) {
  const parsed = safeJson(read(STORAGE_KEY), null);
  if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.evidence)) {
    return emptyState();
  }
  return {
    version: SCHEMA_VERSION,
    activeMissionId: typeof parsed.activeMissionId === "string" ? parsed.activeMissionId : "",
    activeDrafts: parsed.activeDrafts && typeof parsed.activeDrafts === "object" ? parsed.activeDrafts : {},
    evidence: parsed.evidence.filter((e) => e && typeof e.missionId === "string").slice(-120),
  };
}

export function saveFutureState(state, write = (k, v) => storage.set(k, v)) {
  try {
    write(STORAGE_KEY, JSON.stringify({ ...state, version: SCHEMA_VERSION }));
    return true;
  } catch {
    return false;
  }
}

export function saveDraft(state, missionId, patch) {
  const next = {
    ...state,
    activeMissionId: missionId,
    activeDrafts: {
      ...state.activeDrafts,
      [missionId]: {
        ...(state.activeDrafts[missionId] || {}),
        ...patch,
        updatedAt: new Date().toISOString(),
      },
    },
  };
  return next;
}

export function recordEvidence(state, entry) {
  // A practice attempt can update the working draft without replacing an earned passport entry.
  const previous = state.evidence.find((e) => e.missionId === entry.missionId);
  if (previous?.transferred && !entry.transferred) return state;
  const clean = {
    missionId: entry.missionId,
    titleEn: entry.titleEn || entry.missionId,
    titleEs: entry.titleEs || entry.titleEn || entry.missionId,
    system: entry.system,
    band: entry.band,
    klu: entry.klu,
    modality: entry.modality === "spoken" ? "spoken" : "written",
    supportTier: [1, 2, 3].includes(entry.supportTier) ? entry.supportTier : 2,
    // null = this mission gives no practice score (listen-loop missions); averages and support rules skip it.
    contentScore: entry.contentScore === null ? null : Number(entry.contentScore) || 0,
    languageScore: entry.languageScore === null ? null : Number(entry.languageScore) || 0,
    revised: Boolean(entry.revised),
    transferred: Boolean(entry.transferred),
    ...(entry.finished ? { finished: true } : {}),
    initialDraft: String(entry.initialDraft || "").slice(0, 500),
    revisedDraft: String(entry.revisedDraft || "").slice(0, 500),
    transferResponse: String(entry.transferResponse || "").slice(0, 500),
    at: entry.at || new Date().toISOString(),
  };
  const filtered = state.evidence.filter((e) => e.missionId !== clean.missionId);
  return {
    ...state,
    evidence: [...filtered, clean].slice(-120),
  };
}

/**
 * Computes a domain- and KLU-sensitive learner profile.
 * Unassessed skills are explicitly marked "unassessed" (never "weak").
 */
export function buildLearnerProfile(state, band) {
  const bandEvidence = (state.evidence || []).filter((e) => !band || e.band === band);
  const byKlu = {};
  for (const klu of KEY_LANGUAGE_USES) {
    const items = bandEvidence.filter((e) => e.klu === klu);
    if (!items.length) {
      byKlu[klu] = { status: "unassessed", count: 0, independentCount: 0, avgContent: null, avgLanguage: null };
    } else {
      const average = (key) => {
        const scored = items.filter((e) => e[key] !== null);
        return scored.length ? Math.round(scored.reduce((s, e) => s + e[key], 0) / scored.length) : null;
      };
      const avgContent = average("contentScore");
      const avgLanguage = average("languageScore");
      const independentCount = items.filter((e) => e.supportTier >= 2 && e.transferred).length;
      const status = independentCount >= 1 && avgContent >= 75 && avgLanguage >= 70 ? "independent" : "growing";
      byKlu[klu] = { status, count: items.length, independentCount, avgContent, avgLanguage };
    }
  }

  const modalities = {
    spoken: bandEvidence.filter((e) => e.modality === "spoken").length,
    written: bandEvidence.filter((e) => e.modality === "written").length,
  };

  return {
    completedCount: bandEvidence.filter(isFinished).length,
    revisionCount: bandEvidence.filter((e) => e.revised).length,
    byKlu,
    modalities,
    recent: [...bandEvidence].reverse().slice(0, 10),
  };
}

/**
 * Transparent scaffold-fading rule:
 *   - Default for new KLU: Tier 1 (full frame) for K/1/2-3, Tier 2 (partial cues) for 3-5/6-8.
 *   - After 1 strong independent completion on that KLU -> fade toward Tier 3 (organizer/independent).
 *   - If previous attempt had low language score (<60) -> offer Tier 1 support without lowering content demand.
 */
export function recommendedSupportTier(state, band, klu) {
  const items = (state.evidence || []).filter((e) => e.band === band && e.klu === klu && e.languageScore !== null);
  if (!items.length) {
    return ["K", "1", "2-3"].includes(band) ? 1 : 2;
  }
  const latest = items[items.length - 1];
  if (latest.transferred && latest.languageScore >= 75 && latest.supportTier >= 2) return 3;
  if (latest.transferred && latest.languageScore >= 65 && latest.supportTier === 1) return 2;
  if (latest.languageScore < 55) return 1;
  return latest.supportTier;
}

/**
 * Transparent next-mission recommendation based on actual learner evidence (never random).
 */
export function recommendNextMission(state, band, missions) {
  const bandMissions = missions.filter((m) => m.gradeBand === band);
  if (!bandMissions.length) return null;

  // 1. Resume in-progress mission if one exists for this band
  if (state.activeMissionId) {
    const active = bandMissions.find((m) => m.id === state.activeMissionId);
    const completed = state.evidence.some((e) => e.missionId === state.activeMissionId && isFinished(e));
    if (active && !completed && state.activeDrafts[active.id]?.draft) {
      return {
        mission: active,
        reasonEn: "Continue where you left off and test your revised idea.",
        reasonEs: "Continúa donde lo dejaste y prueba tu idea revisada.",
      };
    }
  }

  const doneIds = new Set(state.evidence.filter(isFinished).map((e) => e.missionId));
  const profile = buildLearnerProfile(state, band);

  // 2. Prioritize an unassessed Key Language Use so learners experience Explain, Inform, Narrate, and Argue
  const unassessedKlu = KEY_LANGUAGE_USES.find((k) => profile.byKlu[k].status === "unassessed");
  if (unassessedKlu) {
    const pick = bandMissions.find((m) => m.keyLanguageUse === unassessedKlu && !doneIds.has(m.id));
    if (pick) {
      return {
        mission: pick,
        reasonEn: `Build new evidence in ${unassessedKlu} — a language function you have not tried yet in this grade band.`,
        reasonEs: `Crea nueva evidencia en ${unassessedKlu}, una función del lenguaje que aún no has probado en este grado.`,
      };
    }
  }

  // 3. Otherwise pick next uncompleted mission, preferring a KLU that is still "growing"
  const growingKlu = KEY_LANGUAGE_USES.find((k) => profile.byKlu[k].status === "growing");
  const nextGrowing = growingKlu && bandMissions.find((m) => m.keyLanguageUse === growingKlu && !doneIds.has(m.id));
  if (nextGrowing) {
    return {
      mission: nextGrowing,
      reasonEn: `Practice ${growingKlu} in a fresh context with lighter support.`,
      reasonEs: `Practica ${growingKlu} en un contexto nuevo con menos apoyo.`,
    };
  }

  const remaining = bandMissions.find((m) => !doneIds.has(m.id)) || bandMissions[0];
  return {
    mission: remaining,
    reasonEn: "Try a new interactive lab experience.",
    reasonEs: "Prueba una nueva experiencia interactiva del laboratorio.",
  };
}

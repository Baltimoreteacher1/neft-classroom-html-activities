// Curiosity Practice Loop — progressive coaching ladder and criterion-based open-response feedback.
// Rules:
//   * Never reveal a worked contrast before meaningful engagement (at least 2 tries or scaffold requested).
//   * Never auto-score open spoken/written responses or claim pronunciation/accent accuracy.
//   * Keep supports and correctness strictly distinct.
import { evaluateClosedCheck } from "./schema.js";

/**
 * Compute the next coaching state for a closed check (decision, slot board, or transfer).
 * Ladder:
 *   level 1: noticePrompt (ask what learner noticed/used as evidence) + misconception thinking
 *   level 2: hint (one targeted next-step hint)
 *   level 3: scaffold (stronger scaffold; marks support used)
 *   level 4: workedContrast (only after meaningful engagement: tries >= 2 or coachLevel >= 3)
 */
export function checkWithCoaching(stepSpec, stepState, value) {
  const res = evaluateClosedCheck(stepSpec.checkRule, value);
  stepState.tries = (stepState.tries || 0) + 1;
  stepState.ok = Boolean(res.ok);
  if (res.ok) {
    return {
      ok: true,
      coachLevel: stepState.coachLevel || 0,
      misconception: null,
      result: res,
    };
  }
  // Advance ladder by 1 on incorrect try, capped at 2 automatically; levels 3 & 4 are learner-requested
  // (or level 3 unlocked after 2 tries, level 4 worked contrast only after tries >= 2).
  stepState.coachLevel = Math.min(2, Math.max(1, (stepState.coachLevel || 0) + 1));
  return {
    ok: false,
    coachLevel: stepState.coachLevel,
    misconception: res.misconception || null,
    result: res,
  };
}

/** Learner asks for the next coaching step (hint -> stronger scaffold -> worked contrast after engagement). */
export function requestMoreCoaching(stepState) {
  const current = stepState.coachLevel || 0;
  const tries = stepState.tries || 0;
  if (current < 2) {
    stepState.coachLevel = 2;
    return { level: 2, usedSupport: true };
  }
  if (current === 2) {
    stepState.coachLevel = 3;
    return { level: 3, usedSupport: true };
  }
  // Worked contrast requires meaningful engagement (at least 2 tries or scaffold already opened)
  if (current >= 3 && (tries >= 2 || current === 3)) {
    stepState.coachLevel = 4;
    return { level: 4, usedSupport: true };
  }
  return { level: current, usedSupport: false };
}

/**
 * Criterion-based observation for open written/spoken responses.
 * Returns observable features only — NEVER a correctness grade, WIDA level, or pronunciation score.
 */
export function observeOpenResponse(mission, text = "", checks = []) {
  const raw = String(text || "").trim();
  const words = raw ? raw.split(/\s+/).filter(Boolean).length : 0;
  const lower = raw.toLowerCase();
  const connectorsFound = (mission.explain?.connectors || []).filter((c) => lower.includes(c.toLowerCase()));
  const evidenceFound = (mission.explain?.evidenceTerms || []).filter((t) => lower.includes(t.toLowerCase()));
  const checklistCount = Array.isArray(checks) ? checks.filter(Boolean).length : 0;
  const checklistTotal = (mission.explain?.checklist || []).length;

  const strengths = [];
  const nextMoves = [];

  if (words >= 12) {
    strengths.push([
      `You wrote a full explanation (${words} words) for ${mission.audience[0].toLowerCase()}.`,
      `Escribiste una explicación completa (${words} palabras) para ${mission.audience[1].toLowerCase()}.`,
    ]);
  } else {
    nextMoves.push([
      "Add another sentence so your audience has both your main point and a supporting detail.",
      "Agrega otra oración para que tu audiencia tenga tanto tu idea principal como un detalle de apoyo.",
    ]);
  }

  if (connectorsFound.length > 0) {
    strengths.push([
      `You used linking language (${connectorsFound.slice(0, 3).join(", ")}).`,
      `Usaste lenguaje de enlace (${connectorsFound.slice(0, 3).join(", ")}).`,
    ]);
  } else {
    nextMoves.push([
      `Try adding a connector such as ${(mission.explain?.connectors || ["because"]).slice(0, 3).join(", ")}.`,
      `Intenta agregar un conector como ${(mission.explain?.connectors || ["because"]).slice(0, 3).join(", ")}.`,
    ]);
  }

  if (evidenceFound.length > 0) {
    strengths.push([
      `You cited source details (${evidenceFound.slice(0, 3).join(", ")}).`,
      `Citaste detalles de la fuente (${evidenceFound.slice(0, 3).join(", ")}).`,
    ]);
  } else {
    nextMoves.push([
      "Name at least one exact fact or clue from the source to back up your explanation.",
      "Nombra al menos un dato exacto o pista de la fuente para respaldar tu explicación.",
    ]);
  }

  return {
    words,
    connectorsFound,
    evidenceFound,
    checklistCount,
    checklistTotal,
    strengths,
    nextMoves,
    note: [
      "Criterion-based observation only — not an automatic grade or pronunciation score.",
      "Solo observación basada en criterios: no es una calificación automática ni puntaje de pronunciación.",
    ],
  };
}

// Bayesian Knowledge Tracing (BKT) Mastery Estimator with exponential decay over time.
// Computes per-skill mastery (0..1), spaced-review due status, and lowest successful scaffold level.
// Never predicts official WIDA ACCESS scores; strictly estimates practice readiness on local items.

const DEFAULT_BKT = {
  pInit: 0.25,
  pLearn: 0.22,
  pSlip: 0.1,
  pGuess: 0.2,
  halfLifeDays: 14,
  reviewDueThreshold: 0.65,
};

const DAY_MS = 86_400_000;

/**
 * Decay a mastery probability gently toward pInit after `elapsedDays` without practice.
 */
export function applyDecay(
  pMastery,
  elapsedDays,
  { pInit = DEFAULT_BKT.pInit, halfLifeDays = DEFAULT_BKT.halfLifeDays } = {},
) {
  if (elapsedDays <= 0 || pMastery <= pInit) return pMastery;
  const factor = Math.pow(0.5, elapsedDays / halfLifeDays);
  return pInit + (pMastery - pInit) * factor;
}

/**
 * Single BKT update step, weighted by scaffold level (independent success at level 1
 * lifts mastery more strongly than heavily scaffolded success at level 5).
 */
export function updateSkillMastery(currentP, { correct, scaffoldLevel = 3 }, params = DEFAULT_BKT) {
  const { pLearn, pSlip, pGuess } = { ...DEFAULT_BKT, ...params };
  const s = Math.max(1, Math.min(5, Number(scaffoldLevel) || 3));
  // Higher scaffold means higher effective guess/assist factor, so mastery updates conservatively
  const effectiveGuess = Math.min(0.45, pGuess + (s - 1) * 0.06);
  const effectiveLearn = pLearn * (1 - (s - 1) * 0.12);

  let posterior;
  if (correct) {
    const num = currentP * (1 - pSlip);
    const den = num + (1 - currentP) * effectiveGuess;
    posterior = den > 0 ? num / den : currentP;
  } else {
    const num = currentP * pSlip;
    const den = num + (1 - currentP) * (1 - effectiveGuess);
    posterior = den > 0 ? num / den : currentP;
  }
  const next = posterior + (1 - posterior) * effectiveLearn;
  return Math.max(0.05, Math.min(0.99, next));
}

/**
 * Estimate mastery across all skills present in `events`, evaluated at `now`.
 * @param {Array} events
 * @param {number} [now=Date.now()]
 * @param {object} [params]
 * @returns {Map<string, { skillId, pMastery, rawMastery, attempts, correctCount, lowestSuccessfulScaffold, lastSeenAt, dueForReview }>}
 */
export function estimateMasteryBySkill(events = [], now = Date.now(), params = DEFAULT_BKT) {
  const cfg = { ...DEFAULT_BKT, ...params };
  const sorted = [...events].sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
  const state = new Map();

  for (const ev of sorted) {
    const skills = Array.isArray(ev.skills) ? ev.skills : [];
    const ts = Number(ev.timestamp) || now;
    for (const skillId of skills) {
      let rec = state.get(skillId);
      if (!rec) {
        rec = {
          skillId,
          rawMastery: cfg.pInit,
          attempts: 0,
          correctCount: 0,
          lowestSuccessfulScaffold: null,
          lastSeenAt: ts,
        };
        state.set(skillId, rec);
      } else {
        const elapsed = Math.max(0, (ts - rec.lastSeenAt) / DAY_MS);
        rec.rawMastery = applyDecay(rec.rawMastery, elapsed, cfg);
      }
      rec.rawMastery = updateSkillMastery(rec.rawMastery, ev, cfg);
      rec.attempts += 1;
      if (ev.correct) {
        rec.correctCount += 1;
        const lvl = Math.max(1, Math.min(5, Number(ev.scaffoldLevel) || 3));
        rec.lowestSuccessfulScaffold =
          rec.lowestSuccessfulScaffold === null ? lvl : Math.min(rec.lowestSuccessfulScaffold, lvl);
      }
      rec.lastSeenAt = ts;
    }
  }

  const out = new Map();
  for (const [skillId, rec] of state.entries()) {
    const elapsedSinceLast = Math.max(0, (now - rec.lastSeenAt) / DAY_MS);
    const pMastery = applyDecay(rec.rawMastery, elapsedSinceLast, cfg);
    const dueForReview =
      rec.attempts > 0 && elapsedSinceLast >= 3 && pMastery < cfg.reviewDueThreshold;
    out.set(skillId, {
      ...rec,
      pMastery: Number(pMastery.toFixed(4)),
      rawMastery: Number(rec.rawMastery.toFixed(4)),
      dueForReview,
    });
  }
  return out;
}

// Language Snapshot (Part 1 Feature 8): evidence instead of usage counts, built ONLY from signals
// other features in this program already track on-device — never a new scoring system. Reuses
// bcpss-teachers/studio/core/evidence.js's proven anonymous evidence-code engine (encodeCode /
// decodeCode / addClassEvidence / classEvidence) unmodified: this module only shapes the per-unit
// "attempt" object that gets handed to encodeCode(), matching its scrub()'d shape exactly
// ({v,aid,eng,lesson,t,tier,items:[{id,tries,hints,ok,tags}],reflection}) so no change to that
// already-proven module was needed.
//
// Real, present-day signal sources (confirmed by reading each file before writing this):
//   - Listening Ladder (listen_and_show.js): per-item `rungsNeeded` already saved via ctx.saveState.
//   - Fading Frames (info_gap.js): `fadeRungs` saved via ctx.saveState (added alongside this feature
//     - it was computed in memory only before, per the Phase-1/5-7 audit).
//   - Why That's Tricky (cloze.js / word_sort.js): `misconceptions` (friction_point strings) saved
//     via ctx.saveState (added alongside this feature, for the same reason).
// A unit/activity with no saved state for a signal contributes nothing for it - never invented.

const RUNG_LABEL = { 0: "audio-only", 1: "key-words", 2: "full-transcript" };

/**
 * @param {object} args
 * @param {string} args.unitId
 * @param {string} args.wida e.g. "l1_2" | "l3_4" | "l5_6"
 * @param {Array<{index:number, kind:string, domain:string, state:object|null}>} args.activities
 *   one row per activity this unit's Language Studio has, with its real saved state (or null)
 * @returns {{aid:string, eng:string, lesson:undefined, t:string, tier:string, items:Array, reflection:undefined}}
 */
export function buildSnapshotAttempt({ unitId, wida, activities = [] }) {
  const items = [];
  for (const a of activities) {
    const tags = [];
    const s = a.state;
    if (s && typeof s === "object") {
      if (Array.isArray(s.rungsNeeded)) {
        for (const r of s.rungsNeeded) {
          if (typeof r === "number" && RUNG_LABEL[r]) tags.push(`listening-rung:${RUNG_LABEL[r]}`);
        }
      }
      if (Array.isArray(s.fadeRungs)) {
        for (const r of s.fadeRungs) if (r) tags.push(`frame-needed:${r}`);
      }
      if (Array.isArray(s.misconceptions)) {
        for (const m of s.misconceptions) if (m) tags.push(`misconception:${m}`);
      }
      if (tags.length && a.domain) tags.push(`function-produced:${a.domain}`);
    }
    if (tags.length) items.push({ id: `a${a.index}:${a.kind || ""}`, tries: 1, hints: 0, ok: true, tags });
  }
  return {
    v: 1,
    aid: unitId,
    eng: "language-snapshot",
    lesson: undefined,
    t: new Date().toISOString(),
    tier: wida,
    items,
    reflection: undefined,
  };
}

/** True when a built attempt actually has anything to share - never offer an empty code. */
export const hasEvidence = (attempt) => Array.isArray(attempt?.items) && attempt.items.length > 0;

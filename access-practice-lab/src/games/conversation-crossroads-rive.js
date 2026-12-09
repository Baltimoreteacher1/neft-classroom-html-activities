// Conversation Crossroads -> Rive view model (rive/talk-turns/contract.json). Pure: the game decides everything, this only
// translates its existing round state into the names the .riv reads. Rive never evaluates a reply, never invents a
// partner response and never changes the game or what it saves. Also home of phaseOf, the one rule for which step a
// round is on (the game imports it).
import { PHASE } from "../lab/speaking-flow.js";
import { settled } from "./engine.js";

// Saves from before the spoken rehearsal have no `sp` and go straight to writing.
export const phaseOf = (r) =>
  !settled(r.meaningRound) ? "meaning"
  : !settled(r.replyRound) ? "reply"
  : r.sp && r.sp.phase !== PHASE.DONE ? "speak"
  : "compose";

/**
 * phase / learnerSpeaking for the active round (`r` is undefined or submitted when the round is finished).
 * `recording` is true only while the real AudioGuard is recording; it counts only on the speak step.
 */
export function talkValues(r, { recording = false } = {}) {
  if (!r || r.submitted) return { phase: "done", learnerSpeaking: false };
  const phase = phaseOf(r);
  return { phase, learnerSpeaking: phase === "speak" && recording === true };
}

/** How many reply picks the round has: the host fires a reaction when this grows, never on a reload. */
export const replyPicks = (r) => r?.replyRound?.picks?.length || 0;

/**
 * The partner's reaction to the latest reply pick, from the game's own result: "nod" when that pick settled the round
 * as right, "puzzled" when it did not (a gentle tilt; nothing is lost and the phase does not move), else "none".
 */
export function reactionOf(r) {
  if (!r || replyPicks(r) === 0) return "none";
  return r.replyRound.status === "right" ? "nod" : "puzzled";
}

/** Trigger names for one reaction. */
export const reactionTriggers = (reaction) => (reaction === "nod" || reaction === "puzzled" ? [reaction] : []);

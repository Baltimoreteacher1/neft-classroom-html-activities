// Escape Room -> Rive view model (rive/gate-machine/contract.json). Pure: the game decides everything, this only
// translates the round's existing state (rs.status, rs.tries) into the names the .riv reads. Rive never judges a
// key, never invents a result and never changes the game, its hint ladder or what it saves. No timer, lives or score.
//
//   open round, no check yet                     -> locked   (gears turn: the room is waiting for a key)
//   open round after a wrong key (rs.status retry) -> jammed  (gentle and recoverable: hint ladder + retry are the game's own)
//   solved (rs.status right)                     -> unlocked
//   revealed (second wrong key; the game shows the key and moves on, the door was NOT solved) -> jammed, never unlocked
import { settled } from "./engine.js";

export const GATE_STATUS = Object.freeze({ LOCKED: "locked", JAMMED: "jammed", UNLOCKED: "unlocked" });

/** The status the machine shows for one round. */
export function gateStatus(rs) {
  if (!rs) return GATE_STATUS.LOCKED;
  if (rs.status === "right") return GATE_STATUS.UNLOCKED;
  return rs.tries > 0 ? GATE_STATUS.JAMMED : GATE_STATUS.LOCKED;
}

/** Share of chambers the game counts as finished (progress() done / total), clamped to 0..1. */
export function gateProgress(p) {
  const total = Number(p?.total) || 0;
  return total > 0 ? Math.min(1, Math.max(0, (Number(p.done) || 0) / total)) : 0;
}

/** status / progress for the active round; `p` is the game's own progress(). */
export const gateValues = (rs, p) => ({ status: gateStatus(rs), progress: gateProgress(p) });

/** Words for the HTML fallback, in the game's own voice (EN, ES). */
export function gateWords(rs) {
  if (!rs) return ["Lock engaged", "Cerradura activada"];
  if (rs.status === "right") return ["Door unlocked", "Puerta abierta"];
  if (settled(rs)) return ["Still jammed: the key is shown below", "Sigue atascada: la llave se muestra abajo"];
  return rs.tries > 0
    ? ["Jammed: check the clue and try again", "Atascada: revisa la pista e inténtalo de nuevo"]
    : ["Lock engaged", "Cerradura activada"];
}

// Story Creator -> Rive view model (rive/story-path/contract.json). Pure: the game decides which panels are
// finished and which one is being built; this only translates that state into the names the .riv reads. Rive never
// judges a piece or a line, and nothing here changes the game, its answers or what it saves.
import { settled } from "./engine.js";

const LAST = 3; // ORDER in story-creator.js has four panels: indexes 0..3

/** A panel is finished when both of its judged steps (piece, then line) are settled: the sticker is earned. */
export const panelFinished = (P) => Boolean(P) && settled(P.prs) && settled(P.lrs);

/**
 * panelsDone (0-4): finished panels. current (0-3): the panel being built (s.p); once the story reaches publish or
 * done the ending stays marked. Before a seed is chosen nothing is done and the first station is current.
 */
export function pathValues(s) {
  const panelsDone = (s?.panels || []).filter(panelFinished).length;
  const building = s?.phase === "build";
  const finishing = s?.phase === "publish" || s?.phase === "done";
  const p = Math.floor(Number(s?.p) || 0);
  const current = finishing ? LAST : building ? Math.min(LAST, Math.max(0, p)) : 0;
  return { panelsDone, current };
}

/**
 * Triggers for one change of state: a panel just finished -> stationDone; fewer panels than before (a new story
 * started) -> reset. No previous values (first render) or no change -> nothing.
 */
export function pathTriggers(prev, next) {
  if (!prev || !next) return [];
  if (next.panelsDone > prev.panelsDone) return ["stationDone"];
  if (next.panelsDone < prev.panelsDone) return ["reset"];
  return [];
}

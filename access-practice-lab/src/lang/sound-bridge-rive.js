// Sound Bridge → Rive view model (rive/sound-bridge/contract.json). Pure: the game decides everything, this only
// translates its existing state and the existing return of choose() into the names the .riv reads. Rive never
// decides whether a choice was right, and nothing here changes the game or what it saves.

/** stonesTotal / stonesCrossed from a game made by newGame(). Whole numbers, crossed never above total. */
export function bridgeValues(game) {
  const total = Math.max(0, Math.floor(Number(game?.goal) || 0));
  const crossed = Math.min(total, Math.max(0, Math.floor(Number(game?.placed) || 0)));
  return { stonesTotal: total, stonesCrossed: crossed };
}

/**
 * The triggers to fire for one return value of choose(): every real choice fires `choose`, then `crossed` (the right
 * sound) or `gentleRetry` (not the right sound). choose() returns null when nothing was chosen: no triggers.
 */
export function outcomeTriggers(result) {
  if (!result || typeof result.correct !== "boolean") return [];
  return ["choose", result.correct ? "crossed" : "gentleRetry"];
}

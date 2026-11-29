// The approved model kinds. A definition names one by `model`; nothing else can be mounted, so every picture, number and
// sentence an investigation shows comes from one of these reviewed implementations.
import { counters, tenframe, blocks } from "./models-early.js";
import { array, fracbar, fracadd } from "./models-mid.js";
import { ratetable, spinner, lines, pythagoras } from "./models-upper.js";

export const MODELS = Object.fromEntries([counters, tenframe, blocks, array, fracbar, fracadd, ratetable, spinner, lines, pythagoras].map((m) => [m.kind, m]));

/** The state after applying moves in order; a refused move throws, because a canonical script must be legal. */
export function replay(model, params, moves = []) {
  let state = model.init(params);
  for (const id of moves) {
    const out = model.act(state, id, params);
    if (out.refused) throw new RangeError(`Move "${id}" was refused: ${out.refused.en}`);
    state = out.state;
  }
  return state;
}

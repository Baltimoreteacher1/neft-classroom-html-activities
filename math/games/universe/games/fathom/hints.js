// Fathom — two hints, only after a miss: the method, then one step. Never the answer.

import { chainState, fitting } from "./rules.js";
import { factor, PLATES, sym, unitName, UNITS, val } from "./math.js";
import { plateLine } from "./plates.js";

const METHOD = { length: "hLength", weight: "hWeight", capacity: "hAir" };

/**
 * @param {{ world: any, id: string, lang: string, say: (k: string, v?: any) => string }} o
 *   `id` is the fitting the miss came from.
 * @returns {string[]} the method, then one step
 */
export function hintLines({ world, id, lang, say }) {
  const f = fitting(world, id);
  if (f.kind === "rack") return [say("hRack"), say("hRackStep")];
  if (f.kind === "trim") return [say("hTrim"), say("hTrimStep")];
  if (f.kind === "reel") return [say("hReel"), say("hReelStep", { unit: unitName(f.tag.u, lang) })];
  if (f.kind === "raft") return [say("hRaft"), say("hRaftStep")];
  if (f.kind === "chain") {
    const from = fitting(world, f.to).tag.u;
    return [say("hChain"), say(UNITS[from].kind === "weight" ? "hChainWeight" : "hChainStep", { unit: unitName(from, lang) })];
  }
  const cross = UNITS[f.tag.u].system !== UNITS[f.unit].system;
  const chained = chainState(world)?.to.id === id;
  const first = chained ? "hChain" : cross ? "hCross" : METHOD[UNITS[f.tag.u].kind];
  const big = cross ? PLATES[`${f.tag.u}-${f.unit}`]?.mark[0] || "in" : val(factor(f.tag.u, f.unit)) >= 1 ? f.tag.u : f.unit;
  const out = [say(first), say("hStep", { plate: plateLine(f.tag.u, f.unit, lang), unit: sym(big, lang) })];
  if (f.joint) out.push(say("hPin"));
  return out;
}

/** The fitting a miss came from: the one worth a hint. */
export function culprit(world, result) {
  const want = {
    cable: ["drum"], glass: ["glass"], air: ["rack", "flask"], load: ["hook", "trim", "chain"], lift: ["hook"], raft: ["raft"], reel: ["reel"], chain: ["chain"],
  }[result.fail];
  const fits = world.d.fits.filter((f) => want.includes(f.kind));
  if (result.key === "missArith" || result.key === "missHookArith") return chainState(world).to.id;
  return (fits.find((f) => f.id === "lift" && result.fail === "lift") || fits.find((f) => f.id === "hook" && f.side) || fits[0] || world.d.fits[0]).id;
}

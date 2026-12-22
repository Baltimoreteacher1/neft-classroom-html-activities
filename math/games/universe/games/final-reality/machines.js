// The Final Reality — which machine serves which task, and turning a finger into a legal value.

import { chain, beam, plate, rail, trains } from "./machines-b.js";
import { gears, house, sail, tank, towers } from "./machines-a.js";
import { dials } from "./math.js";

const MACHINE = { mean: towers, tower: towers, gear: gears, fill: tank, mark: tank, box: house, sail, packs: trains, split: trains, mixed: trains, fold: plate, chain, weigh: beam, rule: rail };
export const machineOf = (k) => MACHINE[k.kind];

const snap = (d, x) => Math.max(d.lo, Math.min(d.hi, d.lo + Math.round((x - d.lo) / d.step) * d.step));
/** The setting while knob i is under (x, y), in the machine's own space. */
export function pulled(k, v, i, x, y) {
  const got = machineOf(k).pull(k, v, i, x, y);
  const ds = dials(k);
  if (Array.isArray(got)) return got.map((g, q) => snap(ds[q], g));
  return v.map((old, q) => (q === i ? snap(ds[q], got) : old));
}
export const starting = (k) => dials(k).map((d) => d.start);

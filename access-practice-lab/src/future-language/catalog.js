// Future Language Lab — Validated Mission Catalog
// Automatically validates every mission at load time so incomplete or malformed content never reaches students.

import { MISSIONS_35 } from "./missions-35.js";
import { MISSIONS_68 } from "./missions-68.js";
import { MISSIONS_68B } from "./missions-68b.js";
import { MISSIONS_EARLY } from "./missions-early.js";
import { MISSIONS_EARLY_B } from "./missions-early-b.js";
import { MISSIONS_SIM_35 } from "./missions-sim-35.js";
import { MISSIONS_SIM_35B } from "./missions-sim-35b.js";
import { MISSIONS_SIM_68 } from "./missions-sim-68.js";
import { MISSIONS_SIM_68B } from "./missions-sim-68b.js";
import { SYSTEMS, validateCatalog } from "./schema.js";

const RAW_MISSIONS = [
  ...MISSIONS_EARLY,
  ...MISSIONS_EARLY_B,
  ...MISSIONS_35,
  ...MISSIONS_68,
  ...MISSIONS_68B,
  ...MISSIONS_SIM_35,
  ...MISSIONS_SIM_35B,
  ...MISSIONS_SIM_68,
  ...MISSIONS_SIM_68B,
];
const CHECK = validateCatalog(RAW_MISSIONS);

export const ALL_MISSIONS = Object.freeze(CHECK.valid);
export const INVALID_MISSIONS = Object.freeze(CHECK.invalid);

export function missionsForBand(band) {
  return ALL_MISSIONS.filter((m) => m.gradeBand === band);
}

export function missionsForBandAndSystem(band, system) {
  return ALL_MISSIONS.filter((m) => m.gradeBand === band && m.system === system);
}

export function missionById(id) {
  return ALL_MISSIONS.find((m) => m.id === id) || null;
}

export function systemMeta(systemId) {
  return SYSTEMS.find((s) => s.id === systemId) || SYSTEMS[0];
}

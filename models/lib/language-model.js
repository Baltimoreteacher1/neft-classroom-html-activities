// Language scenario model for the Visual Model Builder (models/lib/language-model.js).
// Reads the validated Future Language mission catalog and builds the student deep link the Practice Lab already
// understands: /access-practice-lab/future-language/<system>/<missionId>?grades=<band>&tier=<1|2|3>.
import { BAND_INFO } from "../../access-practice-lab/src/bands.js";
import {
  ALL_MISSIONS,
  missionById,
  systemMeta,
} from "../../access-practice-lab/src/future-language/catalog.js";

export const OBJECTIVES = ["Narrate", "Inform", "Explain", "Argue"];
/** Support choice -> the mission's support tier (1 full frame, 2 language cues, 3 independent organizer). */
export const SUPPORTS = { frames: 1, cues: 2, independent: 3 };
export const BANDS = ["K", "1", "2-3", "3-5", "6-8"];

export const bandLabel = (band) => ({
  en: BAND_INFO[band]?.label || band,
  es: BAND_INFO[band]?.labelEs || band,
});

/** Missions for one grade band and objective, in catalog order. */
export const missionsFor = (band, objective) =>
  ALL_MISSIONS.filter((m) => m.gradeBand === band && m.keyLanguageUse === objective);

/** Validates { band, obj, mission, sup }. Returns { ok, config, mission } or { ok: false, field, message }. */
export function validateScenario(input = {}) {
  const fail = (field, en, es) => ({ ok: false, field, message: { en, es } });
  if (!BANDS.includes(input.band))
    return fail("band", "Choose a grade band.", "Elige un grupo de grados.");
  if (!OBJECTIVES.includes(input.obj))
    return fail("obj", "Choose an objective.", "Elige un objetivo.");
  if (!(input.sup in SUPPORTS))
    return fail("sup", "Choose a support level.", "Elige un nivel de apoyo.");
  const mission = missionById(input.mission);
  if (!mission || mission.gradeBand !== input.band || mission.keyLanguageUse !== input.obj)
    return fail(
      "mission",
      "Choose a mission for this grade band and objective.",
      "Elige una misión para este grupo de grados y objetivo.",
    );
  return {
    ok: true,
    config: { band: input.band, obj: input.obj, mission: mission.id, sup: input.sup },
    mission,
  };
}

/** The student link (a path on the same site). Throws on an invalid config. */
export function scenarioPath(input) {
  const res = validateScenario(input);
  if (!res.ok) throw new RangeError(res.message.en);
  const { config, mission } = res;
  const q = new URLSearchParams({
    grades: BAND_INFO[config.band].picker,
    tier: String(SUPPORTS[config.sup]),
  });
  return `/access-practice-lab/future-language/${mission.system}/${mission.id}?${q}`;
}

/** What the preview and the printed card show. */
export function scenarioCard(input) {
  const res = validateScenario(input);
  if (!res.ok) return null;
  const { mission, config } = res;
  const tierKey = `tier${SUPPORTS[config.sup]}`;
  const sys = systemMeta(mission.system);
  return {
    title: mission.title,
    environment: { en: sys.en, es: sys.es },
    objective: config.obj,
    languageObjective: mission.languageObjective,
    contentObjective: mission.contentObjective,
    support: mission.scaffolds[tierKey],
    tier: SUPPORTS[config.sup],
    band: bandLabel(config.band),
  };
}

// Future Language Lab — renderWorldSVG: picks the Living Language World diorama for a sceneId.
// Re-exported by illustrations.js (its historical home) and used by worlds-hotspots.js.

import { raw } from "../util.js";
import { sceneState } from "./worlds-kit.js";
import { gardenSVG, oceanSVG } from "./worlds-scenes-a.js";
import { citySVG, lunarSVG } from "./worlds-scenes-b.js";

const SCENES = { garden: gardenSVG, ocean: oceanSVG, city: citySVG, lunar: lunarSVG };

/**
 * Renders an illustrated Living Language World (viewBox 0 0 680 360) that shows the final state of every
 * triggered concept. Concept groups carry data-fl-zone="<conceptId>"; `grow` lists concept ids that just became
 * true, whose groups get the one-time `fl-grow` entrance. Unknown scenes draw the city (the historical default).
 */
export function renderWorldSVG(sceneId, triggeredIds = [], discoveredIds = [], { grow = [] } = {}) {
  const draw = SCENES[sceneId] || citySVG;
  return raw(draw(sceneState(triggeredIds, discoveredIds, grow)));
}

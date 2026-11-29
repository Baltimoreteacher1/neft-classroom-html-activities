// Feature 6: LANGUAGE GALAXY — Living Constellation Skill Map Engine.
// Maps all 320 WIDA 2020 skills into 4 Key Language Use constellations around 5 Standard planets.
// Computes star brightness (mastery), glow radius (Independence), dim/rescue status (spaced review),
// and a Teacher Class Galaxy Heatmap.

import { estimateMasteryBySkill } from "./mastery.js";
import { scaffoldToIndependence } from "./scaffold-dial.js";
import { KEY_LANGUAGE_USES, SKILL_GRAPH, WIDA_STANDARDS } from "./skill-graph.js";

const KLU_CENTERS = {
  Narrate: { cx: 210, cy: 140 },
  Inform: { cx: 610, cy: 140 },
  Explain: { cx: 210, cy: 360 },
  Argue: { cx: 610, cy: 360 },
};

const STD_ANGLES = {
  "ELD-SI": 0,
  "ELD-LA": (Math.PI * 2) / 5,
  "ELD-MA": (Math.PI * 4) / 5,
  "ELD-SC": (Math.PI * 6) / 5,
  "ELD-SS": (Math.PI * 8) / 5,
};

/**
 * Compute deterministic 2D galaxy coordinates and visual state for every skill star.
 */
export function buildGalaxyLayout(events = [], now = Date.now()) {
  const masteryMap = estimateMasteryBySkill(events, now);
  const perSectorCount = new Map();

  const stars = SKILL_GRAPH.map((node) => {
    const sectorKey = `${node.klu}:${node.standard}`;
    const idx = perSectorCount.get(sectorKey) || 0;
    perSectorCount.set(sectorKey, idx + 1);

    const center = KLU_CENTERS[node.klu] || { cx: 400, cy: 250 };
    const baseAngle = STD_ANGLES[node.standard] || 0;
    const angle = baseAngle + (idx - 7.5) * 0.065;
    const radius = 34 + (idx % 4) * 20 + Math.floor(idx / 4) * 6;
    const x = Number((center.cx + Math.cos(angle) * radius).toFixed(1));
    const y = Number((center.cy + Math.sin(angle) * radius).toFixed(1));

    const m = masteryMap.get(node.id);
    const pMastery = m ? m.pMastery : 0;
    const independence = m?.lowestSuccessfulScaffold
      ? scaffoldToIndependence(m.lowestSuccessfulScaffold)
      : 0;
    const dueForReview = Boolean(m?.dueForReview);

    // Brightness grows with mastery; glow grows with Independence; gently dims when due for rescue
    const brightness = m
      ? dueForReview
        ? Math.max(0.35, pMastery * 0.6)
        : Math.max(0.4, pMastery)
      : 0.22;
    const glow = independence >= 80 ? 9 : independence >= 60 ? 6 : independence > 0 ? 3 : 0;

    return {
      ...node,
      x,
      y,
      pMastery,
      independence,
      attempts: m?.attempts || 0,
      dueForReview,
      brightness: Number(brightness.toFixed(2)),
      glow,
      status: dueForReview ? "rescue" : pMastery >= 0.75 ? "bright" : m ? "growing" : "unexplored",
    };
  });

  const planets = WIDA_STANDARDS.map((std, i) => ({
    ...std,
    x: 110 + i * 150,
    y: 250,
  }));

  const constellations = KEY_LANGUAGE_USES.map((k) => ({
    ...k,
    ...KLU_CENTERS[k.id],
  }));

  return {
    width: 820,
    height: 500,
    stars,
    planets,
    constellations,
    rescueStars: stars.filter((s) => s.dueForReview),
  };
}

/**
 * Teacher Class Galaxy Heatmap: aggregates mastery & Independence across a class (array of student event logs)
 * grouped by Standard × Key Language Use. Never exposes public child leaderboards.
 */
export function buildClassGalaxyHeatmap(studentEventLists = [], now = Date.now()) {
  const cells = [];
  for (const std of WIDA_STANDARDS) {
    for (const klu of KEY_LANGUAGE_USES) {
      let masterySum = 0;
      let indSum = 0;
      let count = 0;
      for (const events of studentEventLists) {
        const mMap = estimateMasteryBySkill(events, now);
        for (const [skillId, rec] of mMap.entries()) {
          if (skillId.startsWith(`${std.id}.${klu.id.slice(0, 3).toUpperCase()}.`)) {
            masterySum += rec.pMastery;
            indSum += rec.lowestSuccessfulScaffold
              ? scaffoldToIndependence(rec.lowestSuccessfulScaffold)
              : 0;
            count += 1;
          }
        }
      }
      cells.push({
        standard: std.id,
        standardName: std.short,
        klu: klu.id,
        avgMastery: count ? Math.round((masterySum / count) * 100) : 0,
        avgIndependence: count ? Math.round(indSum / count) : 0,
        observations: count,
      });
    }
  }
  return cells;
}

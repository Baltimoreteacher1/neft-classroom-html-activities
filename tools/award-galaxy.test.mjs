import assert from "node:assert/strict";
import test from "node:test";
import { buildClassGalaxyHeatmap, buildGalaxyLayout } from "../shared/award/galaxy-engine.js";

test("Language Galaxy maps all 320 skills into 4 constellations and 5 planets and updates from event log", () => {
  const now = Date.UTC(2026, 6, 1);
  const events = [
    {
      itemId: "a",
      skills: ["ELD-SC.EXP.S.T1"],
      correct: true,
      scaffoldLevel: 1,
      timestamp: now - 3600_000,
    },
    {
      itemId: "b",
      skills: ["ELD-SC.EXP.S.T1"],
      correct: true,
      scaffoldLevel: 1,
      timestamp: now - 1800_000,
    },
    {
      itemId: "c",
      skills: ["ELD-SC.EXP.S.T1"],
      correct: true,
      scaffoldLevel: 1,
      timestamp: now - 900_000,
    },
    {
      itemId: "d",
      skills: ["ELD-MA.ARG.W.T1"],
      correct: true,
      scaffoldLevel: 3,
      timestamp: now - 25 * 86_400_000,
    },
  ];
  const layout = buildGalaxyLayout(events, now);
  assert.equal(layout.stars.length, 320);
  assert.equal(layout.constellations.length, 4);
  assert.equal(layout.planets.length, 5);

  const brightStar = layout.stars.find((s) => s.id === "ELD-SC.EXP.S.T1");
  assert.equal(brightStar.status, "bright");
  assert.equal(brightStar.glow, 9);

  const rescueStar = layout.stars.find((s) => s.id === "ELD-MA.ARG.W.T1");
  assert.equal(rescueStar.dueForReview, true);
  assert.equal(rescueStar.status, "rescue");

  const heatmap = buildClassGalaxyHeatmap([events], now);
  assert.equal(heatmap.length, 20); // 5 standards * 4 KLUs
  const sciExp = heatmap.find((c) => c.standard === "ELD-SC" && c.klu === "Explain");
  assert.ok(sciExp.avgIndependence === 100);
});

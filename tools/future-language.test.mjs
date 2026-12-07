import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import {
  evaluateResponse,
  evaluateTransfer,
  runSimulationModel,
} from "../access-practice-lab/src/future-language/action-engine.js";
import {
  ALL_MISSIONS,
  INVALID_MISSIONS,
  missionById,
  missionsForBand,
  missionsForBandAndSystem,
} from "../access-practice-lab/src/future-language/catalog.js";
import {
  GRADE_BANDS,
  SYSTEM_IDS,
  validateMission,
} from "../access-practice-lab/src/future-language/schema.js";
import {
  buildLearnerProfile,
  loadFutureState,
  recommendedSupportTier,
  recommendNextMission,
  recordEvidence,
  saveDraft,
  saveFutureState,
} from "../access-practice-lab/src/future-language/state.js";

const ROOT = path.resolve(import.meta.dirname, "..");

test("catalog validates 100% of missions with full coverage across all 5 grade bands and 6 flagship systems", () => {
  assert.equal(INVALID_MISSIONS.length, 0, `Invalid missions: ${JSON.stringify(INVALID_MISSIONS)}`);
  assert.equal(ALL_MISSIONS.length, 42);

  for (const band of GRADE_BANDS) {
    const bandMissions = missionsForBand(band);
    assert.ok(bandMissions.length >= 6, `Band ${band} should have at least 6 missions`);
    for (const sys of SYSTEM_IDS) {
      const list = missionsForBandAndSystem(band, sys);
      const minExpected = band === "3-5" || band === "6-8" ? 2 : 1;
      assert.ok(
        list.length >= minExpected,
        `Band ${band} / system ${sys} expected >= ${minExpected} missions, got ${list.length}`,
      );
    }
  }
});

test("schema validator rejects incomplete or invalid mission definitions", () => {
  const res = validateMission({ id: "Bad ID!", system: "unknown", gradeBand: "9-12" });
  assert.equal(res.valid, false);
  assert.ok(res.errors.length >= 5);
});

test("Language-to-Action engine: partial -> character concern -> revision -> world resolved -> transfer", () => {
  const m = missionById("w35-neighborhood-garden");
  assert.ok(m);

  // Empty response
  const empty = evaluateResponse("", m);
  assert.equal(empty.status, "empty");
  assert.equal(empty.worldState, "initial");

  // Partial: mentions sunlight but misses accessibility
  const draft1 = evaluateResponse(
    "Put the garden in the sunny south clearing because plants need sunlight.",
    m,
    { attempt: 1 },
  );
  assert.equal(draft1.worldState, "partial");
  assert.equal(draft1.characterMood, "clarifying");
  assert.ok(draft1.actions.triggeredActions.some((a) => a.id === "sunlight"));
  assert.ok(draft1.nextMoves[0].en.toLowerCase().includes("wheelchair"));

  // Revision: adds accessible ramp
  const draft2 = evaluateResponse(
    "We should place the garden in the sunny south clearing because plants need sunlight. We also need a wide accessible ramp so wheelchairs can reach the garden.",
    m,
    { attempt: 2, previousEval: draft1 },
  );
  assert.equal(draft2.worldState, "resolved");
  assert.equal(draft2.improvedFromPrevious, true);
  assert.equal(draft2.readyForTransfer, true);
  assert.ok(draft2.contentScore >= 90);

  // Unfamiliar transfer task
  const tr = evaluateTransfer(
    "Put the reading bench under the quiet tree with a paved path because students can read peacefully.",
    m,
  );
  assert.equal(tr.passed, true);
});

test("dual-axis feedback catches grammatically clean scientific misconceptions", () => {
  const m = missionById("s68-wetland-ecosystem");
  const bad = evaluateResponse(
    "Consequently, more runoff increases oxygen and higher runoff helps fish populations thrive in the estuary.",
    m,
    { attempt: 1 },
  );
  assert.equal(bad.status, "needs-content-repair");
  assert.equal(bad.worldState, "misconception");
  assert.ok(
    bad.contentScore <= 35,
    `Expected misconception contentScore <= 35, got ${bad.contentScore}`,
  );
  assert.ok(bad.nextMoves[0].kind === "content-misconception");
});

test("scientific and mathematical simulation models produce verified outputs", () => {
  const healthyPlant = runSimulationModel("plant-growth", { water: 65, sun: 75 });
  const dryPlant = runSimulationModel("plant-growth", { water: 5, sun: 10 });
  assert.ok(healthyPlant.heightCm > dryPlant.heightCm + 15);
  assert.equal(healthyPlant.health, "thriving");

  const coolPlay = runSimulationModel("playground-shade", { shade: 80, reflect: 60 });
  assert.equal(coolPlay.safe, true);
  assert.ok(coolPlay.tempF <= 88);

  const stableBay = runSimulationModel("ecosystem-balance", { wetland: 75, runoff: 15 });
  const stressedBay = runSimulationModel("ecosystem-balance", { wetland: 10, runoff: 90 });
  assert.equal(stableBay.stable, true);
  assert.equal(stressedBay.stable, false);

  const balancedGrid = runSimulationModel("urban-energy", { solar: 60, storage: 60 });
  assert.equal(balancedGrid.balanced, true);
  assert.ok(balancedGrid.costM <= 95);
  assert.ok(balancedGrid.reliability >= 85);
});

test("adaptive intelligence: corrupted storage recovery, unassessed skills, scaffold fading, and separate modalities", () => {
  // Corrupted storage safely falls back
  const recovered = loadFutureState(() => "{not-valid-json");
  assert.deepEqual(recovered.evidence, []);

  // Unassessed KLUs are marked unassessed, never weak
  const prof0 = buildLearnerProfile(recovered, "6-8");
  assert.equal(prof0.byKlu.Explain.status, "unassessed");
  assert.equal(prof0.byKlu.Argue.status, "unassessed");

  // Default support tier: Tier 1 for early bands, Tier 2 for 3-5/6-8
  assert.equal(recommendedSupportTier(recovered, "K", "Inform"), 1);
  assert.equal(recommendedSupportTier(recovered, "6-8", "Explain"), 2);

  // After strong independent transfer, support fades to Tier 3
  let st = recordEvidence(recovered, {
    missionId: "w68-sustainable-city",
    titleEn: "Sustainable City",
    system: "worlds",
    band: "6-8",
    klu: "Explain",
    modality: "spoken",
    supportTier: 2,
    contentScore: 95,
    languageScore: 88,
    revised: true,
    transferred: true,
  });
  assert.equal(recommendedSupportTier(st, "6-8", "Explain"), 3);

  const prof1 = buildLearnerProfile(st, "6-8");
  assert.equal(prof1.byKlu.Explain.status, "independent");
  assert.equal(prof1.byKlu.Argue.status, "unassessed");
  assert.equal(prof1.modalities.spoken, 1);
  assert.equal(prof1.modalities.written, 0);

  // Recommendation prioritizes an unassessed KLU next
  const next = recommendNextMission(st, "6-8", ALL_MISSIONS);
  assert.ok(next && next.mission.keyLanguageUse !== "Explain");

  // Round-trip save/load
  const mem = new Map();
  st = saveDraft(st, "w68-lunar-habitat", { draft: "Based on crater rim sunlight..." });
  saveFutureState(st, (k, v) => mem.set(k, v));
  const reloaded = loadFutureState((k) => mem.get(k));
  assert.equal(reloaded.activeDrafts["w68-lunar-habitat"].draft, "Based on crater rim sunlight...");
});

test("Find your way is removed from homepage and placed inside Family and Teacher card destinations", () => {
  const homeSrc = fs.readFileSync(path.join(ROOT, "access-practice-lab/src/views/home.js"), "utf8");
  const earlySrc = fs.readFileSync(
    path.join(ROOT, "access-practice-lab/src/views/early-hub.js"),
    "utf8",
  );
  const familySrc = fs.readFileSync(
    path.join(ROOT, "access-practice-lab/src/intro/family-start.js"),
    "utf8",
  );
  const teacherHtml = fs.readFileSync(path.join(ROOT, "access-teacher/index.html"), "utf8");
  const classroomHtml = fs.readFileSync(
    path.join(ROOT, "access-teacher/classroom/index.html"),
    "utf8",
  );

  assert.equal(
    homeSrc.includes("pathfinderHostHTML"),
    false,
    "home.js should not render Find your way",
  );
  assert.equal(
    earlySrc.includes("pathfinderHostHTML"),
    false,
    "early-hub.js should not render Find your way",
  );
  assert.equal(
    familySrc.includes('kinds: ["family"]'),
    true,
    "family-start.js should render Family pathfinder",
  );
  assert.equal(
    teacherHtml.includes("data-teacher-pathfinder"),
    true,
    "access-teacher/index.html should render Teacher pathfinder",
  );
  assert.equal(
    classroomHtml.includes("data-teacher-pathfinder"),
    true,
    "access-teacher/classroom/index.html should render Teacher pathfinder",
  );
});

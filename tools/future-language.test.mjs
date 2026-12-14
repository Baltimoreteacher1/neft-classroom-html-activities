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
  INTERACTION_TYPES,
  KEY_LANGUAGE_USES,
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
import { renderSimWorldSVG } from "../access-practice-lab/src/future-language/world-scenes.js";
import { simulateWorld } from "../access-practice-lab/src/future-language/world-sim.js";

const ROOT = path.resolve(import.meta.dirname, "..");

test("catalog validates 100% of missions with full coverage across all 5 grade bands and 6 flagship systems", () => {
  assert.equal(INVALID_MISSIONS.length, 0, `Invalid missions: ${JSON.stringify(INVALID_MISSIONS)}`);
  // 60 original missions + 9 early-band gap fills (missions-early-b.js) + 2 grade 6-8 Narrate missions (missions-68b.js).
  assert.equal(ALL_MISSIONS.length, 71);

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

test("gap-fill missions give K, 1 and 2-3 two Listening/Speaking, Narrate and Argue missions, and 6-8 three Narrate missions", () => {
  for (const band of ["K", "1", "2-3"]) {
    for (const sys of ["encounters", "director", "council"]) {
      assert.equal(
        missionsForBandAndSystem(band, sys).length,
        2,
        `Band ${band} / ${sys} should have 2 missions`,
      );
    }
  }
  const narrate68 = missionsForBand("6-8").filter((m) => m.keyLanguageUse === "Narrate");
  assert.equal(narrate68.length, 3);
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

// ── World-simulation missions (mission.interaction) ──────────────────────────────────────────────────────

const SIM_MISSIONS = ALL_MISSIONS.filter((m) => m.interaction);
const SCENES = [
  "transit-hub",
  "robot-lab",
  "eco-station",
  "market",
  "comms-center",
  "space-station",
  "green-city",
  "digital-museum",
  "emergency-center",
];
const svgOf = (m, sim) =>
  String(
    renderSimWorldSVG(m, sim, { pick: (en) => en })[
      Object.getOwnPropertySymbols(renderSimWorldSVG(m, sim, { pick: (en) => en }))[0]
    ],
  );

test("world simulations: 9 scenes x both grade bands, every mission valid with a real Key Language Use", () => {
  assert.equal(SIM_MISSIONS.length, 18);
  for (const band of ["3-5", "6-8"]) {
    const scenes = SIM_MISSIONS.filter((m) => m.gradeBand === band).map((m) => m.sceneId);
    assert.deepEqual(
      [...new Set(scenes)].sort(),
      [...SCENES].sort(),
      `band ${band} covers every scene once`,
    );
  }
  for (const m of SIM_MISSIONS) {
    assert.deepEqual(validateMission(m), { valid: true, errors: [] }, m.id);
    assert.ok(KEY_LANGUAGE_USES.includes(m.keyLanguageUse), m.id);
    assert.ok(INTERACTION_TYPES.includes(m.interaction.type), m.id);
    for (const c of m.rubric.contentConcepts) {
      for (const k of ["label", "worldEffect", "characterReaction", "concernPrompt", "hint"]) {
        assert.ok(c[k]?.en && c[k]?.es && c[k].en !== c[k].es, `${m.id}/${c.id}.${k} bilingual`);
      }
    }
    assert.equal(
      m.provenance.spanishStatus,
      "needs_review",
      `${m.id} marks its Spanish for review`,
    );
  }
  for (const klu of ["Narrate", "Inform", "Explain", "Argue"])
    assert.ok(
      SIM_MISSIONS.some((m) => m.keyLanguageUse === klu),
      klu,
    );
});

test("world simulations: the schema rejects broken interaction blocks", () => {
  const good = missionById("fw35-transit-hub");
  const broken = (patch) =>
    validateMission({ ...good, interaction: { ...good.interaction, ...patch } });
  assert.equal(broken({ type: "teleport" }).valid, false);
  assert.equal(broken({ goal: "nowhere" }).valid, false);
  assert.equal(broken({ edges: [["entrance", "ghost"]] }).valid, false);
  const seq = missionById("fs35-comms-center");
  assert.equal(
    validateMission({
      ...seq,
      interaction: { type: "sequence", order: ["record", "ghost", "speaker"] },
    }).valid,
    false,
  );
  const ch = missionById("fs35-robot-lab");
  assert.equal(
    validateMission({
      ...ch,
      interaction: {
        ...ch.interaction,
        options: ch.interaction.options.map((o) => ({ ...o, correct: false })),
      },
    }).valid,
    false,
  );
  const ev = missionById("fc68-market");
  assert.equal(
    validateMission({
      ...ev,
      interaction: {
        ...ev.interaction,
        evidence: ev.interaction.evidence.filter((e) => e.supports[0] !== "repair"),
      },
    }).valid,
    false,
  );
});

test("world simulations: every concept keyword, alone, triggers that concept's world effect", () => {
  for (const m of SIM_MISSIONS) {
    for (const c of m.rubric.contentConcepts) {
      for (const kw of c.keywords) {
        const res = evaluateResponse(`I think ${kw} matters here.`, m);
        const hit = res.actions.triggeredActions.find((a) => a.id === c.id);
        assert.ok(hit, `${m.id}: keyword "${kw}" should trigger ${c.id}`);
        assert.deepEqual(hit.worldEffect, c.worldEffect);
      }
    }
  }
});

// A weak first draft and a strong revision for every mission: the strong one resolves the world, the weak one
// does not, and they score differently on content.
const PAIRS = {
  "fw35-transit-hub": [
    "Go to the train.",
    "First, go straight to the ticket booth. Next, turn left at the fountain. Then take the elevator up. Finally, walk to the Sky Train platform.",
  ],
  "fs35-robot-lab": [
    "The battery is low.",
    "Bolt drops the cans because the grip sensor is dirty. The readout shows 0, so if we clean it the claw will hold the can.",
    "sensor",
    "battery",
  ],
  "fs35-eco-station": [
    "Add more fish.",
    "The data shows the frogs went down from 40 to 14 while the trash went up every week. We should clean up the trash and put a net on the drain because trash hurts frogs.",
    "trash",
    "fish",
  ],
  "fc35-market": [
    "We should sell water bottles.",
    "We should sell water bottles because 28 of 40 shoppers forgot water on hot days. The evidence shows people are thirsty.",
    "bottles",
  ],
  "fs35-comms-center": [
    "The satellite sends it, then Amara talks into the microphone.",
    "First, Amara speaks into the microphone. Next, her voice becomes a digital signal. Then the signal goes up to a satellite. Finally, Tobi's speaker plays her voice.",
  ],
  "fw35-space-station": [
    "Push the thing.",
    "First, align the capsule with the docking port. Next, fire the thrusters to slow down. Finally, close the latches.",
  ],
  "fc35-green-city": [
    "A park.",
    "We should build a shady park because Maple Street is 9 degrees hotter than streets with trees, and the evidence shows kids need a place to play.",
    "park",
  ],
  "fc35-museum": [
    "It was a whistle because it looks old.",
    "I think it was a whistle because it has two holes like a flute. The evidence shows it was found next to toy animals.",
    "whistle",
  ],
  "fc35-emergency": [
    "Stay.",
    "We should move up to the second floor because the road is under water and the floor is 4 meters above the street.",
    "upstairs",
  ],
  "fw68-transit-hub": [
    "Go through security and the tunnel to the platform.",
    "First, pass through security. Because Tunnel B is closed, take the skybridge instead. Next, continue across the north concourse toward Elevator C. Finally, ride Elevator C down to the maglev at Platform 3, so the route stays step-free.",
  ],
  "fs68-robot-lab": [
    "Replace the motor because it is old.",
    "ARC-7 shuts down because the cooling fan has stalled. The log shows the fan at 0 RPM while the temperature rises from 40 to 78 degrees. As a result, heat builds up and cannot escape, which causes the safety cutoff.",
    "fan",
    "motor",
  ],
  "fs68-eco-station": [
    "Fish are dying, so add more fish.",
    "According to the data, when nitrogen increased to 4.2 in May, dissolved oxygen decreased to 3.6, below 5 mg/L. This happens after storms because runoff carries fertilizer from farms. We should plant buffer strips, which will absorb the nitrogen.",
    "buffer",
    "stock",
  ],
  "fc68-market": [
    "The repair café is better.",
    "The council should give the stall to the repair café because it fixed 340 items and kept 1.2 tons out of the landfill. According to the survey, 62% of residents would bring broken items. Although the food truck would pay $400 in rent, the café gives the whole community a benefit.",
    "repair",
  ],
  "fs68-comms-center": [
    "Towers transmit it, then translators translate it.",
    "First the office drafts the alert. Next translators translate it so that families understand. Then it is encoded into packets. After that towers transmit the packets. Finally each phone decodes and displays it.",
  ],
  "fw68-space-station": [
    "Speed up and dock.",
    "First, confirm telemetry readings. Next, align the vehicle with the docking port. Then fire retro thrusters to reduce velocity below 0.1 m/s. Finally, close the capture latches and pressurize the airlock.",
  ],
  "fc68-green-city": [
    "Trees are nice.",
    "The council should plant the pocket forest because it lowers surface temperature by 12 degrees and absorbs 30% of runoff. Although the canopy would make 480 MWh of energy, flooding is the bigger danger.",
    "forest",
  ],
  "fc68-museum": [
    "Keep it because the museum owns it.",
    "The museum should return it and display a 3D scan because elders asked for it in 2019 for ceremonies, and 50,000 online visitors can still explore it. However, the original draws 120,000 visitors, but the scan keeps access open.",
    "return",
  ],
  "fc68-emergency": [
    "Use vans.",
    "The city should send mobile vans because most deaths were older adults living alone, and vans reached 600 homes per day in the pilot. Although libraries are a 10-minute walk for 80% of residents, the people at risk did not leave home.",
    "vans",
  ],
};

test("world simulations: a weak draft and a strong revision score differently and only the strong one resolves the world", () => {
  assert.equal(Object.keys(PAIRS).length, SIM_MISSIONS.length);
  for (const m of SIM_MISSIONS) {
    const [weak, strong, choice = "", weakChoice = choice] = PAIRS[m.id];
    const weakSim = simulateWorld(m, weak, { choice: weakChoice });
    const strongSim = simulateWorld(m, strong, { choice });
    const w = evaluateResponse(weak, m, { attempt: 1, simulation: weakSim });
    const s = evaluateResponse(strong, m, { attempt: 2, previousEval: w, simulation: strongSim });
    assert.equal(strongSim.outcome, "success", `${m.id} strong sim`);
    assert.notEqual(weakSim.outcome, "success", `${m.id} weak sim`);
    assert.equal(s.worldState, "resolved", `${m.id} strong world`);
    assert.notEqual(w.worldState, "resolved", `${m.id} weak world`);
    assert.ok(
      s.contentScore > w.contentScore,
      `${m.id} content ${s.contentScore} > ${w.contentScore}`,
    );
    assert.equal(s.readyForTransfer, true, `${m.id} strong ready for transfer`);
    assert.equal(s.improvedFromPrevious, true, `${m.id} revision recognized`);
  }
});

test("world simulations: route follows the student's order, stops at gaps and closures, and accepts avoided closures", () => {
  const m = missionById("fw35-transit-hub");
  const gap = simulateWorld(m, "Walk to the fountain, then the elevator, then the platform.");
  assert.equal(gap.outcome, "blocked");
  assert.deepEqual(gap.path, ["entrance"]);
  assert.match(gap.issue.modelCounterEvidence.en, /no path straight/);
  const alt = simulateWorld(
    m,
    "First go to the bike station, then the food court, then the fountain, then the elevator, then the platform.",
  );
  assert.equal(alt.outcome, "success", "a second valid route works too");
  const part = simulateWorld(m, "First go to the ticket booth and then the fountain.");
  assert.equal(part.outcome, "partial");
  assert.equal(part.reached, "fountain");
  const m8 = missionById("fw68-transit-hub");
  const closed = simulateWorld(m8, "Go through security, then the tunnel to Platform 3.");
  assert.equal(closed.outcome, "blocked");
  assert.equal(closed.issue.id, "route-closed");
  const stairs = simulateWorld(
    m8,
    "Go through security, across the skybridge, through the concourse, then down the east stairs to Platform 3.",
  );
  assert.equal(stairs.outcome, "blocked");
  assert.match(stairs.issue.modelCounterEvidence.en, /no ramp/);
});

test("world simulations: sequence plays in the student's order and names the jam without giving the order", () => {
  const m = missionById("fs68-comms-center");
  const swapped = simulateWorld(
    m,
    "First towers transmit the alert. Then translators translate it. Then it is encoded. Then the office drafts it.",
  );
  assert.equal(swapped.outcome, "blocked");
  assert.deepEqual(swapped.placed.slice(0, 2), ["transmit", "translate"]);
  assert.equal(swapped.jamAt, 1);
  const s35 = simulateWorld(
    missionById("fs35-comms-center"),
    "First, the signal goes up to a satellite. Then Amara speaks into the microphone. Next her voice becomes a digital signal.",
  );
  assert.deepEqual(
    s35.placed,
    ["satellite", "record", "signal"],
    "a step named again later belongs to the later sentence",
  );
  const missing = simulateWorld(m, "First the office drafts the alert. Then towers transmit it.");
  assert.equal(missing.outcome, "partial");
  assert.deepEqual(missing.missing, ["translate", "encode", "decode"]);
});

test("world simulations: choice and evidence models respond to the selected option, not to grammar", () => {
  const robot = missionById("fs68-robot-lab");
  const polished =
    "Consequently, the evidence clearly shows that the software has a bug, which causes the shutdown.";
  const wrong = simulateWorld(robot, polished, { choice: "software" });
  assert.equal(wrong.outcome, "blocked");
  const e = evaluateResponse(polished, robot, { simulation: wrong });
  assert.equal(e.status, "needs-content-repair");
  assert.ok(e.contentScore <= 35);
  assert.match(e.nextMoves[0].en, /78°C/, "the world's counter-evidence, not the answer");
  assert.equal(
    simulateWorld(robot, "It is the fan.", {}).choice,
    "fan",
    "an option named in the text is used when none is selected",
  );

  const market = missionById("fc68-market");
  const mismatch = simulateWorld(
    market,
    "The repair café should win because the truck pays $400 rent.",
    { choice: "repair" },
  );
  assert.equal(mismatch.outcome, "blocked");
  const noRebuttal = simulateWorld(
    market,
    "The repair café should win because it fixed 340 items and 62% of residents would come.",
    { choice: "repair" },
  );
  assert.equal(noRebuttal.outcome, "partial");
  assert.ok(noRebuttal.tilt > 0 || noRebuttal.support.length === 2);
  const evalNo = evaluateResponse(
    "The repair café should win because it fixed 340 items and 62% of residents would come, however.",
    market,
    { simulation: noRebuttal },
  );
  assert.notEqual(
    evalNo.worldState,
    "resolved",
    "the world waits until the competing evidence is answered",
  );
});

test("world simulations: the SVG world reveals nothing before the first draft and reflects the result after", () => {
  for (const m of SIM_MISSIONS) {
    const before = svgOf(m, null);
    assert.match(before, /role="img"/);
    assert.doesNotMatch(before, /animateMotion|fl-ws-draw/, `${m.id}: no motion before writing`);
    if (m.interaction.type === "sequence") {
      for (const c of m.rubric.contentConcepts)
        assert.equal(
          before.includes(c.label.en),
          false,
          `${m.id}: step labels hidden before writing`,
        );
    }
    if (m.interaction.type === "evidence") {
      for (const e of m.interaction.evidence)
        assert.equal(
          before.includes(e.labelEn),
          false,
          `${m.id}: no card on the balance before writing`,
        );
    }
    if (m.interaction.type === "choice")
      assert.doesNotMatch(before, /fl-ws-spin|NET/, `${m.id}: no fix shown before writing`);
    const [, strong, choice = ""] = PAIRS[m.id];
    const after = svgOf(m, simulateWorld(m, strong, { choice }));
    assert.match(after, /data-outcome="success"/, m.id);
  }
});

test("language engine: progress per lab comes from finished transfer tasks in the learner's band only", async () => {
  const { engineValues, labProgress } = await import(
    "../access-practice-lab/src/future-language/engine-progress.js"
  );
  const band = "3-5";
  const worlds = missionsForBandAndSystem(band, "worlds");
  const council = missionsForBandAndSystem(band, "council");
  const otherBand = missionsForBand("6-8")[0];
  assert.ok(worlds.length >= 2 && council.length >= 1 && otherBand);

  const empty = labProgress({ evidence: [] }, band, ALL_MISSIONS);
  assert.equal(empty.doneTotal, 0);
  assert.equal(empty.labsLit, 0);
  assert.equal(empty.overall, 0);
  assert.deepEqual(
    empty.systems.map((s) => s.id),
    SYSTEM_IDS,
  );
  assert.equal(empty.missionTotal, missionsForBand(band).length);

  const state = {
    evidence: [
      { missionId: worlds[0].id, transferred: true },
      { missionId: worlds[0].id, transferred: true }, // repeated evidence does not double-count
      { missionId: worlds[1].id, transferred: false }, // started, not finished
      { missionId: council[0].id, transferred: true },
      { missionId: otherBand.id, transferred: true }, // another band does not count
    ],
  };
  const p = labProgress(state, band, ALL_MISSIONS);
  const w = p.systems.find((s) => s.id === "worlds");
  assert.equal(w.done, 1);
  assert.equal(w.started, 2);
  assert.equal(w.value, Math.round((1 / worlds.length) * 100) / 100);
  assert.equal(p.doneTotal, 2);
  assert.equal(p.labsLit, 2);
  assert.ok(p.overall > 0 && p.overall < 1);

  const v = engineValues(p, "council");
  assert.equal(v.focus, "council");
  assert.equal(v.worlds, w.value);
  assert.equal(v.overall, p.overall);
  assert.equal(engineValues(p, "not-a-lab").focus, "all");
  assert.equal(labProgress(null, band, ALL_MISSIONS).doneTotal, 0); // corrupt state is treated as empty
});

test("language engine: the static constellation draws each lab's fill and the focus, and matches the Rive contract", async () => {
  const { engineValues, labProgress, ENGINE_LABS } = await import(
    "../access-practice-lab/src/future-language/engine-progress.js"
  );
  const { renderEngineSVG } = await import(
    "../access-practice-lab/src/future-language/illustrations.js"
  );
  const { rawText } = await import("../access-practice-lab/src/util.js");
  const band = "3-5";
  const worlds = missionsForBandAndSystem(band, "worlds");
  const all = worlds.map((m) => ({ missionId: m.id, transferred: true }));
  const fillR = (svg, color) =>
    Number(new RegExp(`<circle r="([0-9.]+)" fill="${color}"/>`).exec(svg)[1]);
  const before = rawText(renderEngineSVG(labProgress({ evidence: [] }, band, ALL_MISSIONS)));
  const after = rawText(
    renderEngineSVG(labProgress({ evidence: all }, band, ALL_MISSIONS), "worlds"),
  );
  assert.match(before, /aria-hidden="true"/);
  assert.ok(
    fillR(after, ENGINE_LABS[0].color) > fillR(before, ENGINE_LABS[0].color),
    "a finished lab's star fills",
  );
  assert.equal(
    fillR(after, ENGINE_LABS[1].color),
    fillR(before, ENGINE_LABS[1].color),
    "an untouched lab stays dim",
  );
  assert.match(after, /class="fl-engine-lab is-focus"/);
  assert.equal(
    (after.match(/opacity="0.4">/g) || []).length,
    5,
    "the other five labs dim under focus",
  );

  const contract = JSON.parse(
    fs.readFileSync(path.join(ROOT, "rive/fl-engine/contract.json"), "utf8"),
  );
  const props = contract.viewModel.properties;
  assert.deepEqual(
    Object.keys(engineValues(labProgress({ evidence: [] }, band, ALL_MISSIONS))).sort(),
    Object.keys(props).sort(),
  );
  assert.deepEqual(props.focus.values, ["all", ...ENGINE_LABS.map((l) => l.id)]);
  assert.deepEqual(
    ENGINE_LABS.map((l) => l.id),
    SYSTEM_IDS,
  );
});

test("future-language unmount calls real recorder.stop() export (never unexported stopActive)", () => {
  const flSrc = fs.readFileSync(
    path.join(ROOT, "access-practice-lab/src/views/future-language.js"),
    "utf8",
  );
  const curSrc = fs.readFileSync(
    path.join(ROOT, "access-practice-lab/src/views/curiosity.js"),
    "utf8",
  );
  assert.doesNotMatch(flSrc, /\brec\.stopActive\b/);
  assert.doesNotMatch(curSrc, /\brec\.stopActive\b/);
  assert.match(flSrc, /export function unmount\(\)[\s\S]*?\brec\.stop\(\)/);
});

test("revisiting a finished mission keeps its passport work until a new transfer is finished", () => {
  const completed = recordEvidence(
    loadFutureState(() => null),
    {
      missionId: "w68-sustainable-city",
      band: "6-8",
      klu: "Explain",
      initialDraft: "A first idea.",
      transferResponse: "A finished message.",
      transferred: true,
    },
  );
  const practice = recordEvidence(completed, {
    missionId: "w68-sustainable-city",
    band: "6-8",
    klu: "Explain",
    transferred: false,
  });
  assert.deepEqual(practice.evidence, completed.evidence);
  const updated = recordEvidence(practice, {
    ...completed.evidence[0],
    transferResponse: "A different solution.",
    transferred: true,
  });
  assert.equal(updated.evidence.length, 1);
  assert.equal(updated.evidence[0].transferResponse, "A different solution.");
});

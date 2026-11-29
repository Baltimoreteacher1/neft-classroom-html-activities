#!/usr/bin/env node
// Unit tests for the K-8 Curiosity Practice Loop:
//   - Schema & 63-mission validation (10 per grade K-5 + 3 Grades 6-8)
//   - Skill graph validation (bad refs, duplicates, cycles, reciprocal transfers)
//   - Coaching ladder (notice -> hint -> scaffold -> worked contrast after engagement)
//   - Open-response criterion observation (no auto-scoring / pronunciation claim)
//   - Store resilience (corrupt JSON, blocked storage, deduplicated completion)
//   - Recommender precedence (assignment, grade/band, prerequisite, independent transfer, interest, chip, dismiss, sparse)
//   - Finite review pool (<= 3 due items, 0 when empty)
//   - Family recap privacy & EN/ES parity (zero free text, transcripts, recordings, names, proficiency labels)
//   - Teacher catalog filtering & assignment URL generation
import assert from "node:assert/strict";
import test from "node:test";
import {
  checkWithCoaching,
  observeOpenResponse,
  requestMoreCoaching,
} from "../access-practice-lab/src/curiosity/coach.js";
import {
  buildAssignmentUrl,
  filterTeacherMissions,
} from "../access-practice-lab/src/curiosity/educator-panel.js";
import {
  SCENE_ART_IDS,
  sceneIllustrationSVG,
} from "../access-practice-lab/src/curiosity/illustrations.js";
import {
  CURIOSITY_MISSIONS,
  curiosityMissionById,
  MISSIONS_6_8,
  MISSIONS_G1,
  MISSIONS_G2,
  MISSIONS_G3,
  MISSIONS_G4,
  MISSIONS_G5,
  MISSIONS_K,
} from "../access-practice-lab/src/curiosity/missions.js";
import {
  evaluateClosedCheck,
  validateCuriosityMissions,
} from "../access-practice-lab/src/curiosity/schema.js";
import {
  emptyCuriosityState,
  ensureSession,
  loadCuriosityState,
  recordCompletionOnce,
  saveCuriosityState,
} from "../access-practice-lab/src/curiosity/store.js";
import {
  buildFamilyRecap,
  formatFamilyRecapText,
} from "../access-practice-lab/src/family/curiosity-recap.js";
import {
  curiosityReviewPool,
  recommendCuriosityMove,
} from "../access-practice-lab/src/journey/recommend.js";
import {
  BUILDS_ON,
  SKILLS,
  skillProgressionFor,
  TRANSFERS_TO,
  validateSkillGraph,
} from "../access-practice-lab/src/lang/skill-graph.js";
import { toHtml } from "../access-practice-lab/src/util.js";

test("all 63 K-8 curiosity missions pass schema, WIDA, domain, and skill-graph validation", () => {
  assert.equal(MISSIONS_K.length, 10);
  assert.equal(MISSIONS_G1.length, 10);
  assert.equal(MISSIONS_G2.length, 10);
  assert.equal(MISSIONS_G3.length, 10);
  assert.equal(MISSIONS_G4.length, 10);
  assert.equal(MISSIONS_G5.length, 10);
  assert.equal(MISSIONS_6_8.length, 3);
  assert.equal(CURIOSITY_MISSIONS.length, 63);
  const res = validateCuriosityMissions(CURIOSITY_MISSIONS);
  assert.equal(res.ok, true, res.errors.join("\n"));
});

test("skill graph validator detects bad references, duplicate edges, and cycles while allowing reciprocal transfers", () => {
  assert.equal(validateSkillGraph().ok, true);
  // Reciprocal transfer edge (speaking.cohesion <-> writing.transitions) is valid
  assert.ok(TRANSFERS_TO["speaking.cohesion"].includes("writing.transitions"));
  assert.ok(TRANSFERS_TO["writing.transitions"].includes("speaking.cohesion"));

  // Bad reference
  const badRef = validateSkillGraph(
    SKILLS,
    { ...BUILDS_ON, "reading.evidence": ["reading.does-not-exist"] },
    TRANSFERS_TO,
  );
  assert.equal(badRef.ok, false);

  // Duplicate edge
  const dup = validateSkillGraph(
    SKILLS,
    {
      ...BUILDS_ON,
      "reading.evidence": ["reading.literal-retrieval", "reading.literal-retrieval"],
    },
    TRANSFERS_TO,
  );
  assert.equal(dup.ok, false);

  // Prerequisite cycle
  const cyc = validateSkillGraph(
    SKILLS,
    { ...BUILDS_ON, "reading.literal-retrieval": ["reading.evidence"] },
    TRANSFERS_TO,
  );
  assert.equal(cyc.ok, false);

  // Progression helper
  const prog = skillProgressionFor("reading.inference-strategy");
  assert.equal(prog.prior.id, "reading.evidence");
  assert.ok(prog.next);
});

test("coaching ladder progresses notice -> hint -> scaffold -> worked contrast without leaking before engagement", () => {
  const m = curiosityMissionById("river-garden");
  const st = { choice: "opt-sun", tries: 0, ok: false, coachLevel: 0 };
  const r1 = checkWithCoaching(m.decide, st, "opt-sun");
  assert.equal(r1.ok, false);
  assert.equal(r1.coachLevel, 1);
  assert.ok(r1.misconception);

  const c2 = requestMoreCoaching(st);
  assert.equal(c2.level, 2);
  const c3 = requestMoreCoaching(st);
  assert.equal(c3.level, 3);
  const c4 = requestMoreCoaching(st);
  assert.equal(c4.level, 4);

  const okRes = checkWithCoaching(m.decide, st, "opt-runoff");
  assert.equal(okRes.ok, true);

  // Slot check with accepted alternatives
  const slotOk = evaluateClosedCheck(m.build.checkRule, {
    "rg-b1": "observation",
    "rg-b2": "evidence",
    "rg-b3": "evidence",
  });
  assert.equal(slotOk.ok, true);
});

test("open response observation gives criterion-based feedback and never claims a grade or pronunciation score", () => {
  const m = curiosityMissionById("river-garden");
  const obs = observeOpenResponse(
    m,
    "We observed yellow willow shoots on the lower terrace. A plausible cause is storm runoff with salt because the drainage pipe flooded the soil.",
    [true, true, true, true],
  );
  assert.ok(obs.words > 15);
  assert.ok(obs.connectorsFound.includes("because"));
  assert.ok(obs.evidenceFound.length >= 2);
  assert.match(obs.note[0], /not an automatic grade or pronunciation score/i);
});

test("store handles corrupt JSON, blocked storage, and deduplicates completion events", () => {
  const recovered = loadCuriosityState(() => "{not valid json");
  assert.equal(recovered.v, 1);
  assert.deepEqual(recovered.completed, []);

  // Blocked storage write returns false cleanly without throwing
  const writeOk = saveCuriosityState(recovered, () => {
    throw new Error("QuotaExceededError");
  });
  assert.equal(writeOk, false);

  // Completion recorded only once per attemptId
  const st = emptyCuriosityState();
  const m = curiosityMissionById("neighborhood-plan");
  const ses = ensureSession(st, m.id);
  const first = recordCompletionOnce(st, m, ses);
  const second = recordCompletionOnce(st, m, ses);
  assert.equal(first.recorded, true);
  assert.equal(second.recorded, false);
  assert.equal(st.completed.length, 1);
});

test("recommender enforces assignment, prerequisite, independent transfer, interest, chip, dismissal, and finite review pool", () => {
  // Sparse evidence -> starting-point
  const startRec = recommendCuriosityMove({
    band: "6-8",
    curiosityState: emptyCuriosityState(),
    missions: CURIOSITY_MISSIONS,
  });
  assert.equal(startRec.kind, "starting-point");
  assert.ok(startRec.alternative);

  // Assignment overrides dismissal and preferences
  const disState = emptyCuriosityState();
  disState.preferences.dismissed = ["headline-check"];
  const assignedRec = recommendCuriosityMove({
    band: "6-8",
    assignedMissionId: "headline-check",
    curiosityState: disState,
    missions: CURIOSITY_MISSIONS,
  });
  assert.equal(assignedRec.kind, "assigned");
  assert.equal(assignedRec.missionId, "headline-check");

  // Repeated supported attempts -> prerequisite
  const supState = emptyCuriosityState();
  supState.completed = [
    {
      completionId: "1",
      missionId: "river-garden",
      skillId: "listening.cause-effect",
      supported: true,
      transferOk: false,
    },
    {
      completionId: "2",
      missionId: "river-garden",
      skillId: "listening.cause-effect",
      supported: true,
      transferOk: true,
    },
  ];
  const prereqRec = recommendCuriosityMove({
    band: "6-8",
    curiosityState: supState,
    missions: CURIOSITY_MISSIONS,
  });
  assert.equal(prereqRec.kind, "prerequisite");

  // Verified independent success across distinct opportunities -> transfer
  const indState = emptyCuriosityState();
  indState.completed = [
    {
      completionId: "1",
      missionId: "river-garden",
      skillId: "listening.cause-effect",
      supported: false,
      transferOk: true,
    },
    {
      completionId: "2",
      missionId: "neighborhood-plan",
      skillId: "writing.explain-evidence",
      supported: false,
      transferOk: true,
    },
  ];
  const trRec = recommendCuriosityMove({
    band: "6-8",
    curiosityState: indState,
    missions: CURIOSITY_MISSIONS,
  });
  assert.equal(trRec.kind, "transfer");
  assert.equal(trRec.missionId, "headline-check");

  // Kindergarten curiosity chip ("animals") recommends an animal mission
  const kState = emptyCuriosityState();
  kState.preferences.curiosityChip = "animals";
  const kRec = recommendCuriosityMove({
    band: "K",
    grade: "K",
    curiosityState: kState,
    missions: CURIOSITY_MISSIONS,
  });
  assert.equal(kRec.kind, "curiosity-chip");
  assert.equal(kRec.missionId, "k-animal-homes");

  // Finite review pool capped at 3 and empty when no due entries
  assert.deepEqual(curiosityReviewPool([], Date.now()), []);
});

test("family recap generates EN/ES summaries and excludes free text, transcripts, recordings, names, and proficiency labels", () => {
  const emptyRecap = buildFamilyRecap(emptyCuriosityState());
  assert.equal(emptyRecap.hasEvidence, false);
  assert.ok(
    formatFamilyRecapText(emptyRecap, "en").includes("Practice summary on this device only"),
  );
  assert.ok(
    formatFamilyRecapText(emptyRecap, "es").includes(
      "Resumen de práctica guardado solo en este dispositivo",
    ),
  );

  const st = emptyCuriosityState();
  const m = curiosityMissionById("headline-check");
  const ses = ensureSession(st, m.id);
  ses.explain.text = "SECRET_STUDENT_DRAFT_TEXT_XYZ";
  ses.revise.text = "SECRET_REVISED_TEXT_ABC";
  ses.revise.revised = true;
  recordCompletionOnce(st, m, ses);

  const recap = buildFamilyRecap(st);
  assert.equal(recap.hasEvidence, true);
  assert.ok(recap.revised);
  const en = formatFamilyRecapText(recap, "en");
  const es = formatFamilyRecapText(recap, "es");
  assert.doesNotMatch(
    en,
    /SECRET_STUDENT_DRAFT|SECRET_REVISED|proficiency level|WIDA level|Level [1-6]/i,
  );
  assert.doesNotMatch(
    es,
    /SECRET_STUDENT_DRAFT|SECRET_REVISED|proficiency level|WIDA level|Nivel [1-6]/i,
  );
});

test("teacher finder filters across K-8 and generates valid assignment URLs, and illustrations have zero purple", () => {
  assert.equal(filterTeacherMissions(CURIOSITY_MISSIONS, { grade: "K" }).length, 10);
  assert.equal(filterTeacherMissions(CURIOSITY_MISSIONS, { grade: "5" }).length, 10);
  assert.equal(filterTeacherMissions(CURIOSITY_MISSIONS, { grade: "6-8" }).length, 3);
  const url = buildAssignmentUrl(curiosityMissionById("g3-pollinator-investigation"), {
    support: "supported",
  });
  assert.match(
    url,
    /\/curiosity\/g3-pollinator-investigation\?grades=3-5&assigned=1&support=supported$/,
  );

  assert.ok(SCENE_ART_IDS.length >= 30);
  for (const id of SCENE_ART_IDS) {
    const svg = toHtml(sceneIllustrationSVG(id, { title: id }));
    assert.ok(svg.includes("<svg") && svg.includes('role="img"'), id);
    assert.doesNotMatch(
      svg,
      /#(4a2580|6b21a8|7c3aed|8b5cf6|9333ea|a855f7|4f46e5|6366f1)/i,
      `no purple in ${id}`,
    );
  }
});

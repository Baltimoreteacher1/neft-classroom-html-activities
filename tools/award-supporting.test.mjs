import assert from "node:assert/strict";
import test from "node:test";
import {
  buildExpandedSentence,
  buildGrowthStory,
  CONFIDENCE_MOODS,
  confirmWordHuntCandidate,
  FAMILY_TEACH_CHALLENGES,
  REGISTER_PAIRS,
  REHEARSAL_STEPS,
  STUCK_CARD,
  WORD_HUNT_OBJECTS,
} from "../shared/award/supporting-engines.js";

test("Supporting features 9–13 engines produce bilingual, privacy-safe outputs", () => {
  assert.ok(FAMILY_TEACH_CHALLENGES.length >= 4);
  assert.equal(REHEARSAL_STEPS.length, 6);
  assert.equal(CONFIDENCE_MOODS.length, 4);
  assert.ok(STUCK_CARD.length >= 4);
  assert.ok(REGISTER_PAIRS.length >= 8);

  const s3 = buildExpandedSentence(
    { who: "The scientist", does: "observed", what: "the warm water", where: "in the lab" },
    3,
  );
  const s4 = buildExpandedSentence(
    { who: "The scientist", does: "observed", what: "the warm water", where: "in the lab" },
    4,
  );
  assert.equal(s3, "The scientist observed the warm water.");
  assert.equal(s4, "The scientist observed the warm water in the lab.");

  const wh = confirmWordHuntCandidate("pencil", true);
  assert.equal(wh.confirmed, true);
  assert.equal(wh.uploaded, false);
  assert.equal(wh.item.es, "lápiz");
  assert.ok(WORD_HUNT_OBJECTS.length >= 8);

  const gs = buildGrowthStory({
    firstSample: "I see plant.",
    latestSample: "The plant grew taller because it received sunlight and water.",
    events: [
      {
        itemId: "1",
        skills: ["ELD-SC.EXP.W.T2"],
        correct: true,
        scaffoldLevel: 2,
        timestamp: Date.now(),
      },
    ],
  });
  assert.ok(gs.token.startsWith("gs_"));
  assert.ok(gs.growth.wordDelta > 0);
  assert.equal(gs.growth.independenceIndex, 80);
});

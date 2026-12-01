import assert from "node:assert/strict";
import test from "node:test";
import { BCPSS_UNITS } from "../data/bcpss-curriculum-seed.mjs";
import { loadLessons } from "../functions/_lib/bcpss/lessons.js";

const samples = [
  ["ELA", "g5-ela-u1"],
  ["Math", "g6-math-u1"],
  ["Science", "g6-sci-u4"],
  ["Social Studies", "g6-ss-u1"],
];

test("generated lesson objectives and progression fit each subject and stay measurable", async () => {
  for (const [subject, id] of samples) {
    const unit = BCPSS_UNITS.find((row) => row.id === id);
    assert.equal(unit?.subject, subject);
    const set = await loadLessons(id);
    for (const lesson of set.lessons) {
      assert.match(lesson.content_objective, /in this unit's context/i);
      assert.match(lesson.content_objective, /answer:/i);
      assert.match(lesson.language_objective.by_level.l1_2, /word bank and a sentence frame/i);
      assert.match(lesson.language_objective.by_level.l3_4, /two (connected|linked) sentences/i);
      // The top band is a per-session "stretch" objective (SESSIONS[...].stretch in lesson-generator.js),
      // not one template, so pin what they share: a measurable "I can" statement that asks for
      // reasoning or elaboration.
      assert.match(lesson.language_objective.by_level.l5_6, /^I can /);
      assert.match(
        lesson.language_objective.by_level.l5_6,
        /\b(explain|support|reason|example|evidence)\b/i,
      );
      assert.ok(
        lesson.arc.length >= 6,
        `${id} lesson ${lesson.sequence} has a full instructional arc`,
      );
    }
  }

  for (const id of ["g6-sci-u4", "g6-ss-u1", "g6-math-u1"]) {
    const set = await loadLessons(id);
    for (const lesson of set.lessons) {
      const missionText = lesson.arc.map((row) => row.activity.mission).join(" ");
      assert.doesNotMatch(
        missionText,
        /retell the story/i,
        `${id} lesson ${lesson.sequence} uses domain-neutral retell language`,
      );
    }
  }
});

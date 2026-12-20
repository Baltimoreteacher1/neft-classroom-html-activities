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
      assert.match(lesson.content_objective, /^Students will /);
      assert.equal(lesson.core_lesson_ref.source, "curriculum_map");
      assert.ok(lesson.big_question.text.endsWith("?") || lesson.big_question.text.endsWith("."));
      assert.match(lesson.language_objective.by_level.l1_2, /word bank and a sentence frame/i);
      assert.match(lesson.language_objective.by_level.l3_4, /two (connected|linked) sentences/i);
      // Goal first, scaffold in a second short sentence: the readability verifier measures sentence length, and a
      // single long "I can use ... to <goal>" sentence pushed 22 unit bands over their ceilings.
      const by = lesson.language_objective.by_level;
      assert.match(by.l1_2, /^I can .+\. I use a word bank and a sentence frame\.$/);
      assert.match(by.l3_4, /^I can .+\. I write two linked sentences with “.+” and “.+”\.$/);
      assert.match(
        by.l5_6,
        /^I can .+\. I give a reason and explain it with an example of my own\.$/,
      );
      // The top band asks for reasoning or elaboration.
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

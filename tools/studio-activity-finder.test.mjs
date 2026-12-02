import assert from "node:assert/strict";
import test from "node:test";
import {
  activityFinderLessons,
  activityFinderOptions,
} from "../bcpss-teachers/language-studio/studio-activity-finder.js";

const studio = {
  activities: [
    {
      kind: "read_annotate",
      domain: "Reading",
      title: "Read the Data",
      lessons: [{ id: "u-l01", sequence: 1, title: "Read the chart" }],
    },
    {
      kind: "write_scaffold",
      domain: "Writing",
      title: "Explain the Pattern",
      lessons: [{ id: "u-l01", sequence: 1, title: "Read the chart" }],
    },
    {
      kind: "read_annotate",
      domain: "Reading",
      title: "Another Reading",
      lessons: [{ id: "u-l02", sequence: 2, title: "Compare charts" }],
    },
  ],
};
const writing = {
  lessons: [
    { id: "u-l01", sequence: 1, title: "Read the chart" },
    { id: "u-l02", sequence: 2, title: "Compare charts" },
  ],
  step_lessons: { notes: "u-l01", bbs: "u-l01", oral: "u-l02", draft: "u-l02" },
};

test("lesson choices include only lessons with mapped reading or writing work and stay ordered", () => {
  assert.deepEqual(
    activityFinderLessons(studio, writing).map(({ id, sequence, hasReading, hasWriting }) => ({
      id,
      sequence,
      hasReading,
      hasWriting,
    })),
    [
      { id: "u-l01", sequence: 1, hasReading: true, hasWriting: true },
      { id: "u-l02", sequence: 2, hasReading: true, hasWriting: true },
    ],
  );
});

test("Reading includes mapped reading tasks and the TWR source-note lesson", () => {
  assert.deepEqual(
    activityFinderOptions(studio, writing, "u-l01", "Reading").map((row) => row.id),
    ["activity-1", "writing-notes"],
  );
});

test("Writing includes lesson-linked interactive and unit-specific TWR activities", () => {
  assert.deepEqual(
    activityFinderOptions(studio, writing, "u-l01", "Writing").map((row) => row.id),
    ["activity-2", "writing-bbs"],
  );
  assert.deepEqual(
    activityFinderOptions(studio, writing, "u-l02", "Writing").map((row) => row.id),
    ["writing-oral", "writing-draft"],
  );
});

test("interactive choices present activity types while results retain their own titles", () => {
  const [choice] = activityFinderOptions(studio, writing, "u-l01", "Reading");
  assert.equal(choice.typeTitle, "Close reading");
  assert.equal(choice.title, "Read the Data");
});

test("the finder never guesses a lesson relationship or returns an unselected focus", () => {
  assert.deepEqual(activityFinderOptions(studio, writing, "u-l99", "Writing"), []);
  assert.deepEqual(activityFinderOptions(studio, writing, "u-l01", ""), []);
});

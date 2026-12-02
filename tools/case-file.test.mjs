import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import {
  buildCaseFile,
  caseFileEnabled,
  completedActivityTitles,
  setLocalOverride,
} from "../shared/bcpss/case-file.mjs";
import registry from "../shared/flags/registry.js";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/" });
globalThis.window = dom.window;
globalThis.localStorage = dom.window.localStorage;

test("flag: bcpss_case_file ships dark (default false)", () => {
  assert.equal(registry.flags.find((f) => f.key === "bcpss_case_file")?.default, false);
});

const LESSON_ARC = [
  { phase: "Launch", focus: "Hook with a mystery word", activities: ["Mystery Math Word"] },
  {
    phase: "Build words",
    focus: "Vocabulary",
    activities: ["Word Match Showdown", "Flat, Solid, or Measure?"],
  },
];

test("completedActivityTitles: only real, actually-starred activity titles come back", () => {
  const activities = [
    { title: "Mystery Math Word" },
    { title: "Word Match Showdown" },
    { title: "Other" },
  ];
  const titles = completedActivityTitles(activities, { 1: 3, 3: 0 });
  assert.deepEqual(titles, ["Mystery Math Word"]);
});

test("completedActivityTitles negative control: no progress, no activities, never invents a title", () => {
  assert.deepEqual(completedActivityTitles([], {}), []);
  assert.deepEqual(completedActivityTitles(undefined, undefined), []);
  assert.deepEqual(completedActivityTitles([{ title: "X" }], { 99: 3 }), []);
});

test("buildCaseFile: a phase unlocks only once one of its own real activities is completed", () => {
  const clues = buildCaseFile(LESSON_ARC, ["Mystery Math Word"]);
  assert.equal(clues.length, 2);
  assert.equal(clues[0].unlocked, true);
  assert.deepEqual(clues[0].completedActivities, ["Mystery Math Word"]);
  assert.equal(clues[1].unlocked, false);
  assert.deepEqual(clues[1].completedActivities, []);
  assert.equal(clues[0].phase, "Launch");
  assert.equal(clues[0].focus, "Hook with a mystery word");
});

test("buildCaseFile negative control: no lesson_arc, no completions, never invents a clue", () => {
  assert.deepEqual(buildCaseFile(undefined, []), []);
  assert.deepEqual(buildCaseFile([], ["anything"]), []);
  const clues = buildCaseFile(LESSON_ARC, []);
  assert.ok(clues.every((c) => c.unlocked === false));
});

test("buildCaseFile: completing an activity not actually in any phase unlocks nothing (no invented match)", () => {
  const clues = buildCaseFile(LESSON_ARC, ["Some Activity Never Listed"]);
  assert.ok(clues.every((c) => c.unlocked === false));
});

test("caseFileEnabled: registry default off, the teacher's local override wins when set", () => {
  localStorage.clear();
  assert.equal(caseFileEnabled(), false);
  setLocalOverride(true);
  assert.equal(caseFileEnabled(), true);
  setLocalOverride(false);
  assert.equal(caseFileEnabled(), false);
  setLocalOverride(null);
  assert.equal(caseFileEnabled(), false, "clearing the override restores the registry default");
});

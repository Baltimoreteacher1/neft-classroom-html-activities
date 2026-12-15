// Pure rules behind My level, My tools and the pictures beside a reading.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { LEVEL_VIEWS, pageTopicWords } from "../access-practice-lab/src/my-level-strip.js";
import { TESTS_MEANINGS, TESTS_WORDS } from "../bcpss-teachers/language-studio/studio-kind-sets.js";
import {
  levelPickerHTML,
  MY_LEVELS,
  readLevel,
  saveLevel,
} from "../shared/activity-tools/level.js";
import { mentions, topicWords } from "../shared/activity-tools/topic-pictures.js";

test("there are exactly three levels, and only those can be saved", () => {
  const box = new Map();
  globalThis.localStorage = {
    getItem: (k) => box.get(k) ?? null,
    setItem: (k, v) => box.set(k, v),
  };
  assert.deepEqual(
    MY_LEVELS.map((l) => l.id),
    ["l1_2", "l3_4", "l5_6"],
  );
  assert.equal(readLevel(), null);
  saveLevel("l9");
  assert.equal(readLevel(), null);
  saveLevel("l5_6");
  assert.equal(readLevel(), "l5_6");
  assert.equal(levelPickerHTML("l5_6").match(/data-my-level/g).length, 3);
  assert.equal(levelPickerHTML("l5_6").match(/aria-pressed="true"/g).length, 1);
  delete globalThis.localStorage;
});

test("a picture shows only for a word the text uses", () => {
  assert.ok(mentions("The storm hit the boats.", "storm"));
  assert.ok(!mentions("The brainstorming session", "storm"));
  const all = [
    { term: "storm", icon: "⛈️" },
    { term: "boat", icon: "⛵" },
    { term: "desert", icon: "🏜️" },
  ];
  const shown = topicWords(all, "A storm rocked the boat.").map((w) => w.term);
  assert.ok(shown.includes("storm") && shown.includes("boat") && !shown.includes("desert"));
});

test("page words are about the topic, not filler", () => {
  const terms = ["after", "answer", "garden", "water", "desert", "because"].map((term) => ({
    term,
  }));
  const text =
    "After you answer, after that, answer. The garden needs water. Water the garden and garden beds because, because. One desert.";
  assert.deepEqual(
    pageTopicWords(terms, text).map((w) => w.term),
    ["garden", "water"],
  );
});

test("tests and check-ins never get the level strip", () => {
  for (const v of [
    "test",
    "tests",
    "wida-test",
    "wida-tests",
    "assess",
    "class-quiz",
    "diagnostic",
  ])
    assert.ok(!LEVEL_VIEWS.has(v), v);
});

test("every activity that asks for meanings also keeps word popups off", () => {
  for (const k of TESTS_MEANINGS) assert.ok(TESTS_WORDS.has(k), k);
});

test("no page mounts the generic 3D stage beside a reading", () => {
  for (const f of ["activity", "reading-room", "write", "speak", "domain-lab", "room"])
    assert.ok(
      !/studioWorkbenchString/.test(
        readFileSync(new URL(`../access-practice-lab/src/views/${f}.js`, import.meta.url), "utf8"),
      ),
      f,
    );
});

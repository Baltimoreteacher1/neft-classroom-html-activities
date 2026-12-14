// WIDA Practice Tests: teacher launch links (src/wida/launch.js) and the student summary export
// (src/wida/summary.js) that the Teacher Hub rollup reads.
import assert from "node:assert/strict";
import { launchHref, readLaunch } from "../access-practice-lab/src/wida/launch.js";
import { readSummary, summaryFor } from "../access-practice-lab/src/wida/summary.js";

// --- Launch links ----------------------------------------------------------
assert.deepEqual(readLaunch(""), { mode: "", tier: "", ra: false, es: false });
assert.deepEqual(readLaunch("?mode=coach&tier=A&ra=1&es=true"), {
  mode: "coach",
  tier: "A",
  ra: true,
  es: true,
});
assert.deepEqual(readLaunch("?mode=exam&tier=Z&ra=0"), {
  mode: "",
  tier: "",
  ra: false,
  es: false,
});

assert.equal(
  launchHref("4-5", "listening", { mode: "coach", tier: "A", ra: true }),
  "/access-practice-lab/wida-test/4-5/listening?mode=coach&tier=A&ra=1",
);
assert.equal(launchHref("6-8", "report", {}), "/access-practice-lab/wida-test/6-8/report");
assert.equal(
  launchHref("K", "kinder", { es: true }),
  "/access-practice-lab/wida-test/K/kinder?es=1",
);
assert.equal(launchHref("K", "listening", {}), "", "K has no four-domain test");
assert.equal(launchHref("9-12", "reading", {}), "", "9-12 is not shipped yet");
assert.equal(launchHref("4-5", "not-a-domain", {}), "/access-practice-lab/wida-test/4-5");
assert.equal(launchHref("4-5", "", { mode: "nope" }), "/access-practice-lab/wida-test/4-5");

// --- Summary export --------------------------------------------------------
const item = (id, answer) => ({
  id,
  type: "mc",
  stem: `Question ${id}?`,
  targetLevel: 2,
  keyUse: "inform",
  answer,
  options: [
    { id: "a", text: "A" },
    { id: "b", text: "B" },
  ],
  rationale: "Because.",
});
const form = {
  title: "Grades 4–5 Practice Form",
  listening: {
    folders: [
      {
        id: "l1",
        stage: 1,
        level: "entry",
        standard: "SIL",
        theme: "Books",
        items: [item("l1-1", "a")],
      },
    ],
  },
  reading: {
    folders: [
      {
        id: "r1",
        stage: 1,
        level: "entry",
        standard: "LoLA",
        theme: "Lost",
        items: [item("r1-1", "b")],
      },
    ],
  },
  speaking: {
    folders: [
      {
        id: "s1",
        theme: "Hall",
        tasks: [
          {
            id: "s1-1",
            level: "pl3",
            targetLevel: 3,
            keyUse: "inform",
            prompt: "Tell me.",
            lookFor: [],
            exemplars: {},
          },
        ],
      },
    ],
  },
  writing: {
    tierA: [
      {
        id: "w1",
        title: "A Rainy Day",
        keyUse: "narrate",
        prompt: "Finish it.",
        checklist: [],
        anchors: {},
      },
    ],
    tierBC: [
      {
        id: "w2",
        title: "A Rainy Day",
        keyUse: "narrate",
        prompt: "Finish it.",
        checklist: [],
        anchors: {},
      },
    ],
  },
};
const rec = {
  cluster: "4-5",
  code: "LP-ABC123",
  domains: {
    listening: { answers: { "l1-1": "a" }, done: true },
    reading: { answers: { "r1-1": "a" }, done: true },
    speaking: { tier: "A", ratings: { "s1-1": 3 }, done: true },
    writing: { tier: "A", responses: { w1: "<p>Hi there.</p>" }, ratings: { w1: 2 }, done: true },
  },
};
const s = summaryFor(form, rec, "4-5", { exportedAt: "2026-12-14T00:00:00.000Z" });
assert.equal(s.app, "wida-practice");
assert.equal(s.version, 1);
assert.equal(s.code, "LP-ABC123");
assert.equal(s.cluster, "4-5");
assert.equal(s.domains.reading.items.right, 0, "wrong reading answer");
assert.equal(s.domains.reading.items.total, 1);
assert.equal(s.domains.listening.items.right, 1);
assert.equal(s.domains.speaking.ratingsBy, "student");
assert.equal(s.writing[0].words, 2);
assert.equal(s.writing[0].response, "Hi there.");
assert.ok(!/"name"/.test(JSON.stringify(s)), "summary carries no name field");
assert.ok(/not an ACCESS score/.test(s.notes));

const back = readSummary(JSON.stringify(s));
assert.ok(back && back.code === "LP-ABC123");
assert.equal(readSummary('{"app":"something-else"}'), null);
assert.equal(readSummary("not json"), null);
assert.equal(readSummary({ ...s, version: 99 }), null);

console.log("wida-teacher: launch links and summary export ok");

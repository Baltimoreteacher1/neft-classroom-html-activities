// Class Quests: the goal contract, the week's counts on a device, the milestones, and the real class endpoint on a
// real SQL engine (totals only toward a learner).
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  countWeek,
  questCounts,
  setQuest,
} from "../access-practice-lab/src/class-quests/counts.js";
import { routeAt, sceneSVG } from "../access-practice-lab/src/class-quests/scene.js";
import {
  leftTo,
  nextLine,
  nextStep,
  percentOf,
  questOver,
  reachedSteps,
} from "../access-practice-lab/src/class-quests/text.js";
import {
  goalProgress,
  isMonday,
  QUEST_CAP,
  validateSettings,
  validateSummary,
} from "../shared/class-platform/contract.js";
import { classApi } from "./lib/class-api-fake.mjs";

const WEEK = "2026-12-14";
const goal = { metric: "texts", target: 40, label: "", week: WEEK };
const q = (n, week = WEEK) => ({ week, activities: n, spoken: 0, texts: n, words: 0 });

test("a quest needs a known kind, a whole target and a Monday; null clears it; only the language app has quests", () => {
  assert.deepEqual(validateSettings({ goal }, "language").settings.goal, goal);
  assert.equal(validateSettings({ goal: null }, "language").settings.goal, null);
  for (const bad of [
    { week: "2026-12-15" },
    { week: undefined },
    { week: "2026-02-30" },
    { metric: "points" },
    { target: 0 },
    { target: 2.5 },
  ])
    assert.equal(
      validateSettings({ goal: { ...goal, ...bad } }, "language").ok,
      false,
      JSON.stringify(bad),
    );
  assert.equal(validateSettings({ goal }, "fluency").ok, false);
  assert.ok(
    validateSettings({ goal: { metric: "evidence", target: 5 } }, "language").ok,
    "the older goals still work",
  );
  assert.ok(isMonday(WEEK));
});
test("the summary takes capped whole counts for one week and nothing else", () => {
  assert.ok(validateSummary("language", { quest: q(3) }).ok);
  for (const bad of [
    q(-1),
    q(1.5),
    q(QUEST_CAP + 1),
    q("3"),
    { ...q(1), name: "x" },
    { activities: 1 },
    [],
    q(1, "2026-12-16"),
  ])
    assert.equal(validateSummary("language", { quest: bad }).ok, false, JSON.stringify(bad));
});
test("the total adds the same kind and week only, and caps each learner", () => {
  const p = goalProgress(goal, [
    { quest: q(10) },
    { quest: q(12) },
    { quest: q(99, "2026-12-07") },
    {},
    null,
    { quest: { week: WEEK, texts: 5000 } },
  ]);
  assert.equal(p.value, 22 + QUEST_CAP);
  assert.equal(goalProgress(goal, []).value, 0);
});
test("milestones come from the counts, not from a rounded percent", () => {
  const g = (value) => ({ ...goal, target: 300, value });
  assert.deepEqual(reachedSteps(g(74)), []);
  assert.deepEqual(reachedSteps(g(75)), [25]);
  assert.deepEqual(reachedSteps(g(299)), [25, 50, 75]);
  assert.deepEqual(reachedSteps(g(300)), [25, 50, 75, 100]);
  assert.deepEqual(reachedSteps(g(900)), [25, 50, 75, 100]);
  assert.equal(nextStep(g(299)), 100);
  assert.equal(leftTo(g(299), 100), 1);
  assert.equal(nextStep(g(300)), null);
  assert.equal(percentOf(g(900)), 100);
  assert.equal(questOver(WEEK, new Date(2026, 11, 20, 23)), false);
  assert.equal(questOver(WEEK, new Date(2026, 11, 21)), true);
  assert.match(
    nextLine((en) => en, { ...g(80), week: "2999-01-01" }),
    /^70 more to bring the market\.$/,
  );
});
test("a device counts its own week: results, games, recordings and words", () => {
  const inWeek = "2026-12-16T15:00:00";
  const before = "2026-12-11T15:00:00";
  const r = (date, extra = {}) => ({ date, ...extra });
  const out = countWeek(WEEK, {
    records: [
      {
        domain: "Reading",
        record: { results: { a: r(inWeek), b: r(before), c: r(inWeek, { meaningful: false }) } },
      },
      { domain: "Speaking", record: { results: { d: r(inWeek) } } },
    ],
    ledger: [
      { src: "speaking", domain: "Speaking", t: inWeek },
      { src: "speaking", domain: "Speaking", t: inWeek },
      { src: "writing", domain: "Writing", t: inWeek },
      { src: "speaking", t: before },
    ],
    games: [
      { game: "word-tiles", at: inWeek, rounds: 4 },
      { game: "mystery-word", at: before, rounds: 3 },
      { game: "sentence-dash", at: inWeek, rounds: 9 },
    ],
    weekly: [{ week: WEEK, correct: 6 }, { week: "2026-12-07", correct: 50 }, undefined],
  });
  assert.deepEqual(out, { activities: 4, spoken: 2, texts: 1, words: 10 });
  assert.equal(countWeek(WEEK, { weekly: [{ week: WEEK, correct: 999 }] }).words, QUEST_CAP);
  assert.deepEqual(countWeek(WEEK, {}), { activities: 0, spoken: 0, texts: 0, words: 0 });
});
test("without a quest the summary gains nothing", () => {
  assert.equal(setQuest({ metric: "evidence", target: 4 }), false);
  assert.deepEqual(questCounts(), {});
  assert.equal(setQuest(goal), true);
  assert.equal(
    setQuest({ ...goal, target: 80 }),
    false,
    "a new target alone asks for no new upload",
  );
  setQuest(null);
});
test("the scene has four parts and a route inside the picture", () => {
  const svg = sceneSVG();
  for (const s of [25, 50, 75, 100])
    assert.ok(svg.includes(`data-cq-part="${s}"`) && svg.includes(`data-cq-buoy="${s}"`));
  assert.ok(!/NaN|undefined/.test(svg));
  for (let p = 0; p <= 100; p += 5) {
    const [x, y] = routeAt(p);
    assert.ok(x >= 60 && x <= 830 && y > 290 && y < 410, `${p}: ${x},${y}`);
  }
});

test("server: totals reach everyone, one learner's counts reach no one", async () => {
  const api = classApi();
  const cls = await api.room(["Robin", "Lark", "Wren"]);
  assert.equal((await api.setGoal(cls, goal)).status, 200);
  for (const [i, n] of [
    [0, 7],
    [1, 13],
  ])
    assert.equal((await api.send(cls, cls.students[i], q(n))).status, 200);
  assert.equal((await api.send(cls, cls.students[2], null)).status, 200);
  const info = await api.call(`info?code=${cls.code}`);
  assert.deepEqual(
    [info.json.goal.value, info.json.goal.target, info.json.goal.week],
    [20, 40, WEEK],
  );
  assert.ok(!/quest|Robin|Lark/.test(info.text), "the public page has the total only");
  const me = (await api.call(`me?code=${cls.code}`, { headers: api.as(cls.students[0]) })).json;
  const digest = await api.call(
    `digest?code=${cls.code}&student=${me.studentId}&token=${me.familyToken}`,
  );
  assert.equal(digest.status, 200);
  assert.equal(digest.json.goal.value, 20);
  assert.equal(digest.json.docs.language.summary.weekEvidence, 1);
  assert.ok(!/"quest"/.test(digest.text), "a learner's own page has no quest counts");
  const roster = await api.call(`roster?code=${cls.code}`, { headers: api.teacher });
  assert.equal(roster.json.goal.value, 20);
  assert.ok(!/"quest"/.test(roster.text), "the teacher's list has the total only");
  assert.equal(
    (await api.send(cls, cls.students[0], q(201), Date.now() + 5)).status,
    400,
    "an upload over the cap is refused",
  );
  assert.notEqual(
    (
      await api.call("settings", {
        headers: api.as(cls.students[0]),
        body: { code: cls.code, settings: { goal } },
      })
    ).status,
    200,
    "a student cannot set a quest",
  );
  assert.equal((await api.setGoal(cls, null)).status, 200);
  assert.equal((await api.call(`info?code=${cls.code}`)).json.goal, null);
});

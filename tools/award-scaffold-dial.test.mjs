import assert from "node:assert/strict";
import test from "node:test";
import {
  buildTeacherFadePlan,
  computeIndependenceIndex,
  lowestScaffoldBySkill,
  recommendStartScaffold,
  renderIndependenceTrendSvg,
  SCAFFOLD_LEVELS,
} from "../shared/award/scaffold-dial.js";

test("5 scaffold levels are defined with bilingual labels and monotonic independence scores", () => {
  assert.equal(SCAFFOLD_LEVELS.length, 5);
  assert.deepEqual(
    SCAFFOLD_LEVELS.map((s) => s.level),
    [5, 4, 3, 2, 1],
  );
  assert.deepEqual(
    SCAFFOLD_LEVELS.map((s) => s.independenceScore),
    [20, 40, 60, 80, 100],
  );
});

test("lowestScaffoldBySkill and computeIndependenceIndex track growth and celebration", () => {
  const now = Date.UTC(2026, 5, 15);
  const tenDaysAgo = now - 10 * 86_400_000;
  const events = [
    {
      itemId: "1",
      skills: ["ELD-SC.EXP.S.T1"],
      correct: true,
      scaffoldLevel: 5,
      timestamp: tenDaysAgo,
    },
    {
      itemId: "2",
      skills: ["ELD-SC.EXP.S.T1"],
      correct: true,
      scaffoldLevel: 2,
      timestamp: now - 3600_000,
    },
    {
      itemId: "3",
      skills: ["ELD-MA.INF.R.T1"],
      correct: true,
      scaffoldLevel: 1,
      timestamp: now - 1800_000,
    },
  ];
  const low = lowestScaffoldBySkill(events);
  assert.equal(low.get("ELD-SC.EXP.S.T1"), 2);
  assert.equal(low.get("ELD-MA.INF.R.T1"), 1);

  const summary = computeIndependenceIndex(events, now);
  assert.equal(summary.index, 90); // avg(80, 100)
  assert.equal(summary.lastWeekIndex, 20);
  assert.equal(summary.improvedSinceLastWeek, true);
  assert.equal(summary.trend.length, 2);
  assert.match(renderIndependenceTrendSvg(summary.trend), /<polyline/);
});

test("adaptive start-level starts new skills at lastSuccessful - 1 and climbs only when ready", () => {
  const t = Date.UTC(2026, 5, 1);
  // Brand new learner starts at level 4
  assert.equal(recommendStartScaffold("ELD-SC.EXP.S.T1", []), 4);

  // After succeeding at level 4 on skill A, new skill B starts at 4 - 1 = 3
  const e1 = [
    { itemId: "1", skills: ["ELD-SC.EXP.S.T1"], correct: true, scaffoldLevel: 4, timestamp: t },
  ];
  assert.equal(recommendStartScaffold("ELD-LA.NAR.W.T1", e1), 3);

  // One success on same skill holds steady
  assert.equal(recommendStartScaffold("ELD-SC.EXP.S.T1", e1), 4);

  // Two consecutive successes at level 4 steps down to level 3
  const e2 = [
    ...e1,
    {
      itemId: "2",
      skills: ["ELD-SC.EXP.S.T1"],
      correct: true,
      scaffoldLevel: 4,
      timestamp: t + 1000,
    },
  ];
  assert.equal(recommendStartScaffold("ELD-SC.EXP.S.T1", e2), 3);

  // Two consecutive misses at level 3 steps back up to level 4
  const e3 = [
    { itemId: "1", skills: ["ELD-SC.EXP.S.T1"], correct: false, scaffoldLevel: 3, timestamp: t },
    {
      itemId: "2",
      skills: ["ELD-SC.EXP.S.T1"],
      correct: false,
      scaffoldLevel: 3,
      timestamp: t + 1000,
    },
  ];
  assert.equal(recommendStartScaffold("ELD-SC.EXP.S.T1", e3), 4);
});

test("teacher fade plan identifies skills ready to fade vs stuck at high support", () => {
  const t = Date.UTC(2026, 5, 10);
  const events = [
    { itemId: "1", skills: ["ELD-SC.EXP.S.T1"], correct: true, scaffoldLevel: 5, timestamp: t },
    {
      itemId: "2",
      skills: ["ELD-SC.EXP.S.T1"],
      correct: true,
      scaffoldLevel: 5,
      timestamp: t + 1000,
    },
    { itemId: "3", skills: ["ELD-MA.ARG.W.T1"], correct: false, scaffoldLevel: 5, timestamp: t },
    {
      itemId: "4",
      skills: ["ELD-MA.ARG.W.T1"],
      correct: false,
      scaffoldLevel: 5,
      timestamp: t + 1000,
    },
  ];
  const plan = buildTeacherFadePlan(events, t + 2000);
  assert.equal(plan.readyToFade.length, 1);
  assert.equal(plan.readyToFade[0].skillId, "ELD-SC.EXP.S.T1");
  assert.equal(plan.readyToFade[0].recommendedNextLevel, 4);
  assert.equal(plan.stuckAtHigh.length, 1);
  assert.equal(plan.stuckAtHigh[0].skillId, "ELD-MA.ARG.W.T1");
});

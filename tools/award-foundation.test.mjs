import assert from "node:assert/strict";
import test from "node:test";
import {
  clearEvents,
  logAttempt,
  readEvents,
  setRosterState,
  syncRosteredEvents,
} from "../shared/award/event-log.js";
import { isFlagEnabled, listAwardFlags } from "../shared/award/flags.js";
import { applyDecay, estimateMasteryBySkill } from "../shared/award/mastery.js";
import {
  computeWaveformBuckets,
  detectOnDeviceCapabilities,
  matchMinimalPairLocally,
} from "../shared/award/on-device-speech.js";
import {
  DOMAINS,
  getSkill,
  KEY_LANGUAGE_USES,
  querySkills,
  SKILL_GRAPH,
  WIDA_STANDARDS,
} from "../shared/award/skill-graph.js";
import { getAppearance, setAppearance, skinForBand } from "../shared/award/theme.js";

function makeMemStore() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test("skill graph has ~320 WIDA 2020 nodes with bilingual I-can statements", () => {
  assert.equal(WIDA_STANDARDS.length, 5);
  assert.equal(KEY_LANGUAGE_USES.length, 4);
  assert.equal(DOMAINS.length, 4);
  assert.equal(SKILL_GRAPH.length, 320);
  const ids = new Set(SKILL_GRAPH.map((n) => n.id));
  assert.equal(ids.size, 320);
  for (const n of SKILL_GRAPH) {
    assert.ok(n.canDoEn.startsWith("I can "), `English can-do: ${n.id}`);
    assert.ok(n.canDoEs.startsWith("Yo puedo "), `Spanish can-do: ${n.id}`);
    assert.equal(n.needs_review, true);
    assert.ok(n.pldMin >= 1 && n.pldMax <= 6 && n.pldMin <= n.pldMax);
  }
  assert.equal(querySkills({ standard: "ELD-SC", klu: "Explain", domain: "Speaking" }).length, 4);
  assert.ok(getSkill("ELD-SC.EXP.S.T1"));
});

test("event log records attempts locally and only syncs for rostered students", async () => {
  const store = makeMemStore();
  clearEvents(store);
  const ev1 = logAttempt(
    {
      itemId: "item-1",
      skills: ["ELD-SC.EXP.S.T1"],
      correct: true,
      scaffoldLevel: 4,
      durationMs: 3200,
    },
    store,
  );
  const ev2 = logAttempt(
    {
      itemId: "item-1",
      skills: ["ELD-SC.EXP.S.T1"],
      correct: true,
      scaffoldLevel: 2,
      durationMs: 2800,
    },
    store,
  );
  assert.equal(ev1.attemptNumber, 1);
  assert.equal(ev2.attemptNumber, 2);
  assert.equal(readEvents(store).length, 2);

  // Anonymous student must NOT sync
  const anonRes = await syncRosteredEvents({
    store,
    fetchImpl: () => {
      throw new Error("should not call fetch");
    },
  });
  assert.equal(anonRes.attempted, false);
  assert.equal(anonRes.reason, "not-rostered");

  // Rostered student with opt-in syncs cleanly
  setRosterState(
    { classCode: "ROOM4B", studentId: "stu-12", pinOrPicture: "owl", syncOptIn: true },
    store,
  );
  let postedBody = null;
  const rosteredRes = await syncRosteredEvents({
    store,
    fetchImpl: async (_url, opts) => {
      postedBody = JSON.parse(opts.body);
      return { ok: true, status: 200 };
    },
  });
  assert.equal(rosteredRes.syncedCount, 2);
  assert.equal(postedBody.classCode, "ROOM4B");
  assert.equal(
    readEvents(store).every((e) => e.synced),
    true,
  );
});

test("BKT mastery estimator updates with scaffold weighting and decays over time", () => {
  const t0 = Date.UTC(2026, 0, 1);
  const events = [
    { itemId: "a", skills: ["ELD-MA.EXP.W.T2"], correct: true, scaffoldLevel: 1, timestamp: t0 },
    {
      itemId: "b",
      skills: ["ELD-MA.EXP.W.T2"],
      correct: true,
      scaffoldLevel: 1,
      timestamp: t0 + 60_000,
    },
    {
      itemId: "c",
      skills: ["ELD-MA.EXP.W.T2"],
      correct: true,
      scaffoldLevel: 1,
      timestamp: t0 + 120_000,
    },
  ];
  const immediate = estimateMasteryBySkill(events, t0 + 180_000).get("ELD-MA.EXP.W.T2");
  assert.ok(immediate.pMastery > 0.75, `expected high mastery, got ${immediate.pMastery}`);
  assert.equal(immediate.lowestSuccessfulScaffold, 1);
  assert.equal(immediate.dueForReview, false);

  // After 30 days without practice, mastery decays and becomes due for review
  const later = estimateMasteryBySkill(events, t0 + 30 * 86_400_000).get("ELD-MA.EXP.W.T2");
  assert.ok(later.pMastery < immediate.pMastery);
  assert.equal(later.dueForReview, true);
  assert.ok(applyDecay(0.9, 14) < 0.65);
});

test("appearance skins, flags, and on-device speech safety", () => {
  const store = makeMemStore();
  const attrs = {};
  const fakeDoc = {
    documentElement: {
      setAttribute: (k, v) => {
        attrs[k] = v;
      },
    },
  };
  setAppearance({ theme: "dark", skin: "focused", preReader: true }, store, fakeDoc);
  assert.deepEqual(getAppearance(store), { theme: "dark", skin: "focused", preReader: true });
  assert.equal(attrs["data-award-theme"], "dark");
  assert.equal(attrs["data-award-skin"], "focused");
  assert.equal(skinForBand("3-5"), "friendly");
  assert.equal(skinForBand("6-8"), "focused");

  assert.equal(isFlagEnabled("award_foundation"), true);
  assert.equal(isFlagEnabled("award_cloud_ai_optin"), false);
  assert.ok(listAwardFlags().length >= 10);

  const caps = detectOnDeviceCapabilities({});
  assert.equal(caps.cloudSpeechBlocked, true);
  assert.equal(caps.recommendedMode, "typed");
  assert.equal(computeWaveformBuckets(new Float32Array([0, 0.5, -0.8, 0.2]), 2).length, 2);
  assert.equal(matchMinimalPairLocally("I see a sheep", "sheep", "ship").heard, "sheep");
  assert.equal(matchMinimalPairLocally("I see something", "sheep", "ship").confident, false);
});

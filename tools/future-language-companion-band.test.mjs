#!/usr/bin/env node
/**
 * The Future Language Lab hands its grade band to the Learning Studios and WorldQuest, which keep their own band
 * and ignore ?grades=. Pinned: the band lands in both saved records, nothing else in them changes, a band the
 * apps do not have is left alone, and a blocked or full store does not throw.
 */
import assert from "node:assert/strict";
import {
  companionBandRecords,
  STUDIOS_KEY,
  syncCompanionBand,
  WORLDQUEST_KEY,
} from "../access-practice-lab/src/future-language/companion-band.js";

const fakeStore = (seed = {}) => {
  const data = { ...seed };
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = String(v);
    },
  };
};
let passed = 0;
const t = (name, fn) => {
  fn();
  passed++;
  console.log(`  ok  ${name}`);
};

t("a fresh device gets the band in both records", () => {
  const s = fakeStore();
  syncCompanionBand("6-8", s);
  assert.deepEqual(JSON.parse(s.data[STUDIOS_KEY]), { band: "6-8" });
  assert.deepEqual(JSON.parse(s.data[WORLDQUEST_KEY]), { profile: { gradeBand: "6-8" } });
});

t("saved progress is kept; only the band changes", () => {
  const s = fakeStore({
    [STUDIOS_KEY]: JSON.stringify({ band: "3-5", sound: true, stars: 4 }),
    [WORLDQUEST_KEY]: JSON.stringify({
      profile: { codename: "Rex", gradeBand: "3-5" },
      completedMissionIds: ["WQ-01"],
    }),
  });
  syncCompanionBand("6-8", s);
  assert.deepEqual(JSON.parse(s.data[STUDIOS_KEY]), { band: "6-8", sound: true, stars: 4 });
  const wq = JSON.parse(s.data[WORLDQUEST_KEY]);
  assert.equal(wq.profile.codename, "Rex");
  assert.equal(wq.profile.gradeBand, "6-8");
  assert.deepEqual(wq.completedMissionIds, ["WQ-01"]);
});

t("nothing is written when both already match, or for a band the apps lack", () => {
  const s = fakeStore({
    [STUDIOS_KEY]: JSON.stringify({ band: "3-5" }),
    [WORLDQUEST_KEY]: JSON.stringify({ profile: { gradeBand: "3-5" } }),
  });
  assert.equal(companionBandRecords("3-5", s), null);
  assert.equal(companionBandRecords("K", s), null);
  assert.equal(companionBandRecords("", s), null);
});

t("damaged saved data is replaced, not thrown on", () => {
  const s = fakeStore({ [STUDIOS_KEY]: "{not json", [WORLDQUEST_KEY]: "[1,2]" });
  syncCompanionBand("3-5", s);
  assert.equal(JSON.parse(s.data[STUDIOS_KEY]).band, "3-5");
  assert.equal(JSON.parse(s.data[WORLDQUEST_KEY]).profile.gradeBand, "3-5");
});

t("a store that throws is ignored", () => {
  const bad = {
    getItem() {
      throw new Error("blocked");
    },
    setItem() {
      throw new Error("full");
    },
  };
  syncCompanionBand("6-8", bad);
  syncCompanionBand("6-8", null);
});

console.log(`${passed} passed`);

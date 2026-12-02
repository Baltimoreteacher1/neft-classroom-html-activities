import assert from "node:assert/strict";
import { test } from "node:test";
import { buildSnapshotAttempt, hasEvidence } from "../shared/bcpss/language-snapshot.mjs";

test("buildSnapshotAttempt: a listening activity's rungsNeeded becomes a tagged item", () => {
  const attempt = buildSnapshotAttempt({
    unitId: "g6-math-u1",
    wida: "l3_4",
    activities: [
      { index: 1, kind: "listen_and_show", domain: "Listening", state: { rungsNeeded: [0, 1] } },
    ],
  });
  assert.equal(attempt.aid, "g6-math-u1");
  assert.equal(attempt.tier, "l3_4");
  assert.equal(attempt.items.length, 1);
  assert.ok(attempt.items[0].tags.includes("listening-rung:audio-only"));
  assert.ok(attempt.items[0].tags.includes("listening-rung:key-words"));
  assert.ok(attempt.items[0].tags.includes("function-produced:Listening"));
});

test("buildSnapshotAttempt: fadeRungs and misconceptions each become their own tag families", () => {
  const attempt = buildSnapshotAttempt({
    unitId: "u",
    wida: "l5_6",
    activities: [
      { index: 1, kind: "info_gap", domain: "Speaking", state: { fadeRungs: ["stem", "full"] } },
      {
        index: 2,
        kind: "cloze",
        domain: "Vocabulary",
        state: { misconceptions: ["net sounds like red in Spanish"] },
      },
    ],
  });
  const allTags = attempt.items.flatMap((i) => i.tags);
  assert.ok(allTags.includes("frame-needed:stem"));
  assert.ok(allTags.includes("misconception:net sounds like red in Spanish"));
});

test("buildSnapshotAttempt negative control: an activity with no saved state contributes no item, never a fabricated one", () => {
  const attempt = buildSnapshotAttempt({
    unitId: "u",
    wida: "l3_4",
    activities: [{ index: 1, kind: "cloze", domain: "Vocabulary", state: null }],
  });
  assert.equal(attempt.items.length, 0);
});

test("buildSnapshotAttempt negative control: saved state with no recognized signal keys contributes nothing", () => {
  const attempt = buildSnapshotAttempt({
    unitId: "u",
    wida: "l3_4",
    activities: [{ index: 1, kind: "info_gap", domain: "Speaking", state: { answers: [{}] } }],
  });
  assert.equal(attempt.items.length, 0);
});

test("hasEvidence: true only when at least one item exists", () => {
  assert.equal(hasEvidence({ items: [] }), false);
  assert.equal(hasEvidence({ items: [{ id: "a1", tags: ["x"] }] }), true);
  assert.equal(hasEvidence({}), false);
});

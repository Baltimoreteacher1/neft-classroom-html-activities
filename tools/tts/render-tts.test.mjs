import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { loadClips, marksWithin, pilotSample, plausibleDuration } from "./render-tts.mjs";

test("loadClips dedupes by key across manifests and rejects over-limit text", () => {
  const dir = mkdtempSync(join(tmpdir(), "tts-"));
  const a = join(dir, "a.json");
  const b = join(dir, "b.json");
  const clip = (key, text) => ({
    key,
    text,
    lang: "en-US",
    voice: "Joanna",
    engine: "standard",
    sources: [],
  });
  writeFileSync(a, JSON.stringify({ clips: [clip("k1", "One."), clip("k2", "Two.")] }));
  writeFileSync(b, JSON.stringify({ clips: [clip("k2", "Two."), clip("k3", "Three.")] }));
  assert.deepEqual(
    loadClips([a, b]).map((c) => c.key),
    ["k1", "k2", "k3"],
  );
  writeFileSync(b, JSON.stringify({ clips: [clip("k4", "x".repeat(3001))] }));
  assert.throws(() => loadClips([b]), /bad clip/);
});

test("pilotSample spreads across the list", () => {
  const list = Array.from({ length: 100 }, (_, i) => i);
  assert.deepEqual(pilotSample(list, 4), [0, 25, 50, 75]);
  assert.equal(pilotSample(list, 500).length, 100);
});

test("duration plausibility catches silent and runaway clips", () => {
  assert.ok(plausibleDuration(2.1, 30));
  assert.ok(plausibleDuration(0.5, 5));
  assert.ok(!plausibleDuration(0.05, 300));
  assert.ok(!plausibleDuration(120, 30));
});

test("speech marks must fall inside the clip", () => {
  assert.ok(marksWithin([{ time: 0 }, { time: 900 }], 1000));
  assert.ok(!marksWithin([{ time: 0 }, { time: 2000 }], 1000));
  assert.ok(!marksWithin([], 1000));
});

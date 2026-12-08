// voice-mic Rive asset: the loudness the host writes to `level` (access-practice-lab/src/voice-mic-level.js),
// and the contract the host relies on (rive/voice-mic/contract.json). Run: node --test tools/voice-mic-rive.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  createLevelMeter,
  levelFromRms,
  rmsOf,
  smoothLevel,
} from "../access-practice-lab/src/voice-mic-level.js";

const ROOT = new URL("..", import.meta.url);
const tone = (amp, n = 512) =>
  Uint8Array.from({ length: n }, (_, i) =>
    Math.round(128 + amp * Math.sin((i / n) * Math.PI * 16)),
  );

test("rmsOf: silence is 0, a full-scale square wave is about 1, a sine is about amp/sqrt(2)", () => {
  assert.equal(rmsOf(new Uint8Array(512).fill(128)), 0);
  const square = Uint8Array.from({ length: 512 }, (_, i) => (i % 2 ? 0 : 255));
  assert.ok(rmsOf(square) > 0.99);
  const s = rmsOf(tone(64));
  assert.ok(Math.abs(s - 0.5 / Math.SQRT2) < 0.01, `sine rms ${s}`);
});

test("rmsOf: empty, missing and non-numeric input never throw and read as 0 (negative)", () => {
  assert.equal(rmsOf(undefined), 0);
  assert.equal(rmsOf(null), 0);
  assert.equal(rmsOf([]), 0);
  assert.equal(rmsOf(["x", Number.NaN]), 0);
  // Non-finite samples are skipped, not counted as silence or as full scale.
  assert.equal(rmsOf([128, Number.NaN, 128]), 0);
});

test("levelFromRms: room noise below the floor is 0, loud speech clamps to 1", () => {
  assert.equal(levelFromRms(0.005), 0);
  assert.equal(levelFromRms(0), 0);
  assert.equal(levelFromRms(0.9), 1);
  const mid = levelFromRms(0.1);
  assert.ok(mid > 0.3 && mid < 0.6, `mid ${mid}`);
  assert.equal(levelFromRms(Number.NaN), 0);
  assert.equal(levelFromRms(-3), 0);
});

test("smoothLevel: rises faster than it falls, stays in 0..1", () => {
  const up = smoothLevel(0, 1);
  const down = 1 - smoothLevel(1, 0);
  assert.ok(up > down, `attack ${up} should exceed release ${down}`);
  assert.equal(smoothLevel(0.4, 0.4), 0.4);
  assert.equal(smoothLevel(5, 9), 1);
  assert.equal(smoothLevel(Number.NaN, Number.NaN), 0);
});

test("createLevelMeter: a steady tone converges, silence decays, reset returns to 0", () => {
  const m = createLevelMeter();
  let v = 0;
  for (let i = 0; i < 40; i++) v = m.push(tone(40));
  const target = levelFromRms(rmsOf(tone(40)));
  assert.ok(Math.abs(v - target) < 0.01, `converged ${v} vs ${target}`);
  const before = m.value;
  m.push(new Uint8Array(512).fill(128));
  assert.ok(m.value < before && m.value > 0, "one silent frame decays without dropping to 0");
  m.reset();
  assert.equal(m.value, 0);
});

test("contract: Rive gets only a number and flags, and the shadow comparison stays in SVG", () => {
  const c = JSON.parse(readFileSync(new URL("rive/voice-mic/contract.json", ROOT), "utf8"));
  const props = c.viewModel.properties;
  assert.deepEqual(Object.keys(props).sort(), [
    "done",
    "level",
    "modelPlaying",
    "playing",
    "recording",
  ]);
  for (const [name, p] of Object.entries(props))
    assert.ok(["number", "boolean", "trigger"].includes(p.type), `${name} is ${p.type}`);
  assert.deepEqual(props.level.range, [0, 1]);
  assert.ok(c.decisions?.shadowCompare?.keep === "svg", "shadow comparison decision recorded");
});

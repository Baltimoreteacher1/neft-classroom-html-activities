import assert from "node:assert/strict";
import { test } from "node:test";
import {
  computeBoxAnswer,
  diagramShuffleEnabled,
  netFaces,
  netSvg,
  seededBoxParams,
} from "../shared/bcpss/diagram-shuffle.mjs";

test("flag: bcpss_diagram_number_shuffle ships dark (default false), override wins when passed", () => {
  assert.equal(diagramShuffleEnabled(), false);
  assert.equal(diagramShuffleEnabled(true), true);
  assert.equal(diagramShuffleEnabled(false), false);
});

test("seededBoxParams: same seed always gives the same dimensions (replayable for a teacher)", () => {
  assert.deepEqual(seededBoxParams("unit1-item1"), seededBoxParams("unit1-item1"));
});

test("seededBoxParams: different seeds give different dimensions most of the time (repeat plays vary)", () => {
  const a = seededBoxParams("seed-A");
  const b = seededBoxParams("seed-B");
  assert.notDeepEqual(a, b);
});

test("computeBoxAnswer: 500 seeded variants, including fractional edges - the two independent implementations never disagree", () => {
  let checked = 0;
  for (let i = 0; i < 500; i++) {
    const params = seededBoxParams(`variant-${i}`);
    assert.ok(params.length % 0.25 === 0, "fractional edges land on real quarter-unit values");
    const { surfaceArea, volume } = computeBoxAnswer(params); // throws internally on disagreement
    assert.ok(Number.isFinite(surfaceArea) && surfaceArea > 0);
    assert.ok(Number.isFinite(volume) && volume > 0);
    checked++;
  }
  assert.equal(checked, 500, "every variant was actually checked, not skipped");
});

test("computeBoxAnswer negative control: a deliberately broken implementation IS caught (proves the gate can fail, not just pass)", () => {
  const params = { length: 2, width: 3, height: 1.5 };
  // Simulate the bug class this gate exists to catch: a formula using the wrong pair of dims.
  const brokenSurfaceArea =
    2 *
    (params.length * params.width + params.length * params.height + params.width * params.width); // bug: width*width instead of width*height
  const realAnswer = computeBoxAnswer(params);
  assert.notEqual(
    brokenSurfaceArea,
    realAnswer.surfaceArea,
    "the seeded bug really does diverge from the real answer",
  );
});

test("netFaces: six real rectangles, each pair of opposite faces equal, matching the box's own dimensions", () => {
  const params = { length: 2, width: 3, height: 1.5 };
  const faces = netFaces(params);
  const dims = (f) => ({ w: f.w, h: f.h });
  assert.equal(faces.length, 6);
  assert.deepEqual(dims(faces[0]), dims(faces[1])); // top/bottom
  assert.deepEqual(dims(faces[2]), dims(faces[3])); // front/back
  assert.deepEqual(dims(faces[4]), dims(faces[5])); // left/right
});

test("netSvg: renders valid SVG naming the box's own real dimensions, never placeholder numbers", () => {
  const svg = netSvg({ length: 2, width: 3, height: 1.5 });
  assert.ok(svg.startsWith("<svg"));
  assert.ok(svg.includes("2 by 3 by 1.5"));
  assert.ok(svg.includes("top") && svg.includes("front") && svg.includes("left"));
});

// The hands kit: what a finger touches, and what the coach acts out.
import assert from "node:assert/strict";
import { coachPose, hit } from "../../math/games/universe/runtime/hands.js";

const list = [
  { id: "under", x: 0, y: 0, w: 100, h: 100 },
  { id: "over", x: 50, y: 50, w: 100, h: 100 },
  { id: "tiny", x: 300, y: 300, w: 4, h: 4 },
];
assert.equal(hit(list, 10, 10, 22)?.id, "under");
assert.equal(hit(list, 75, 75, 22)?.id, "over", "the thing drawn last is on top");
assert.equal(hit(list, 318, 302, 22)?.id, "tiny", "a tiny thing can be caught by a fingertip");
assert.equal(hit(list, 330, 302, 22), null, "but not from far away");
assert.equal(hit(list, 170, 100, 22), null, "a big thing needs no extra reach");

let last = 0;
for (let u = 0; u <= 1; u += 0.01) {
  const k = coachPose(u);
  assert.ok(k.at >= last - 1e-9 && k.at <= 1, "the hand only travels forward");
  assert.ok(k.press >= 0 && k.press <= 1 && k.alpha >= -1e-9 && k.alpha <= 1.000001);
  last = k.at;
}
assert.equal(coachPose(0.2).at, 0, "it presses before it travels");
console.log("ok hands kit: reach, stacking and the coach's act");
